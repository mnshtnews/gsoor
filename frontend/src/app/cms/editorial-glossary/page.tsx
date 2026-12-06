"use client";

import { LocalizedContent } from "@/components/LocalizedContent";
import { useCallback, useEffect, useMemo, useState } from "react";
import { cms, type CmsSession } from "@/lib/cms-client";

type TermStatus = "Draft" | "Approved" | "Retired";
type GlossaryTerm = {
  id: string;
  sourceTermAr: string;
  preferredEnglish: string;
  preferredFrench: string;
  domain: string;
  contextNoteAr: string | null;
  englishAlternatives: string | null;
  frenchAlternatives: string | null;
  englishAvoid: string | null;
  frenchAvoid: string | null;
  editorialNoteAr: string | null;
  status: TermStatus;
  approvedAtUtc: string | null;
};
type GlossaryInput = Omit<GlossaryTerm, "id" | "status" | "approvedAtUtc">;
type Notice = { kind: "error" | "ok"; text: string };

const EMPTY: GlossaryInput = {
  sourceTermAr: "", preferredEnglish: "", preferredFrench: "", domain: "general",
  contextNoteAr: "", englishAlternatives: "", frenchAlternatives: "", englishAvoid: "", frenchAvoid: "", editorialNoteAr: "",
};
const STATUS_LABEL: Record<TermStatus, string> = { Draft: "مسودة تحتاج اعتمادًا", Approved: "معتمد للاستخدام", Retired: "متقاعد" };
const DOMAIN_LABEL: Record<string, string> = {
  general: "عام", consular: "قنصلي", immigration: "هجرة وإقامة", labor: "عمل", legal: "قانوني", citizenship: "جنسية وهوية",
};

async function call<T>(path = "", init?: RequestInit): Promise<T> {
  const response = await fetch(`/cms-api/editorial-glossary${path}`, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as { message?: string };
    throw new Error(payload.message || `تعذّر إتمام الطلب (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

export default function EditorialGlossaryPage() {
  const [session, setSession] = useState<CmsSession | null>(null);
  const [terms, setTerms] = useState<GlossaryTerm[]>([]);
  const [form, setForm] = useState<GlossaryInput>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [current, rows] = await Promise.all([cms.session(), call<GlossaryTerm[]>()]);
      setSession(current);
      setTerms(rows);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "تعذّر تحميل المعجم." });
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const canManage = !!session?.roles?.some(role => ["ManagingEditor", "EditorInChief"].includes(role));
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return terms;
    return terms.filter(term => [term.sourceTermAr, term.preferredEnglish, term.preferredFrench, term.domain, term.contextNoteAr]
      .some(value => value?.toLocaleLowerCase().includes(query)));
  }, [terms, search]);

  function edit(term: GlossaryTerm) {
    setEditingId(term.id);
    setForm({
      sourceTermAr: term.sourceTermAr,
      preferredEnglish: term.preferredEnglish,
      preferredFrench: term.preferredFrench,
      domain: term.domain,
      contextNoteAr: term.contextNoteAr ?? "",
      englishAlternatives: term.englishAlternatives ?? "",
      frenchAlternatives: term.frenchAlternatives ?? "",
      englishAvoid: term.englishAvoid ?? "",
      frenchAvoid: term.frenchAvoid ?? "",
      editorialNoteAr: term.editorialNoteAr ?? "",
    });
    setNotice(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() { setForm(EMPTY); setEditingId(null); }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setNotice(null);
    try {
      const payload = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value?.trim() || null]));
      const saved = await call<GlossaryTerm>(editingId ? `/${editingId}` : "", {
        method: editingId ? "PUT" : "POST", body: JSON.stringify(payload),
      });
      setNotice({ kind: "ok", text: editingId && terms.find(term => term.id === editingId)?.status === "Approved"
        ? "حُفظ التعديل كمسودة؛ أعد مراجعته واعتماده ليستخدم في الترجمات القادمة."
        : editingId ? "حُفظت التعديلات كمسودة للمراجعة." : "أُضيف المصطلح كمسودة. راجعه ثم اعتمده لاستخدامه." });
      resetForm();
      setTerms(current => [saved, ...current.filter(term => term.id !== saved.id)]);
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "تعذّر حفظ المصطلح." });
    } finally { setSaving(false); }
  }

  async function changeStatus(term: GlossaryTerm, action: "approve" | "retire") {
    if (action === "retire" && !window.confirm(`سيُستبعد «${term.sourceTermAr}» من الترجمات الجديدة. هل تريد تقاعده؟`)) return;
    setSaving(true); setNotice(null);
    try {
      const updated = await call<GlossaryTerm>(`/${term.id}/${action}`, { method: "POST" });
      setTerms(current => current.map(row => row.id === updated.id ? updated : row));
      setNotice({ kind: "ok", text: action === "approve" ? "اعتُمد المصطلح وسيُستخدم في الترجمات الجديدة." : "تقاعد المصطلح ولن يدخل في الترجمات الجديدة." });
    } catch (error) {
      setNotice({ kind: "error", text: error instanceof Error ? error.message : "تعذّر تحديث حالة المصطلح." });
    } finally { setSaving(false); }
  }

  return <LocalizedContent>{<div className="cms-page-stack cms-glossary-page" dir="rtl">
    <section className="cms-page-heading">
      <div><span className="cms-eyebrow">جودة الترجمة والتحرير</span><h1>معجم المصطلحات الدبلوماسية</h1><p>ثبّت المقابل التحريري للإنجليزية والفرنسية، ووضّح سياق المصطلح وما يجب تجنبه.</p></div>
      <button className="cms-btn" type="button" disabled={loading} onClick={() => void load()}>تحديث المعجم</button>
    </section>
    {notice && <div className={`cms-msg ${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>{notice.text}</div>}
    {!loading && !canManage && <div className="cms-msg error" role="alert">إدارة المعجم متاحة لمدير التحرير ورئيس التحرير فقط.</div>}

    <section className="cms-card">
      <div className="cms-section-title"><div><h2>{editingId ? "تعديل مصطلح" : "إضافة مصطلح"}</h2><p className="cms-hint">كل إضافة أو تعديل يبدأ كمسودة. المصطلحات المعتمدة فقط تدخل في موجه الترجمة.</p></div></div>
      <form className="cms-geo-form cms-glossary-form" onSubmit={event => void save(event)}>
        <label className="cms-field"><span>المصطلح بالعربية</span><input required maxLength={200} value={form.sourceTermAr} onChange={event => setForm({ ...form, sourceTermAr: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>المقابل المعتمد بالإنجليزية</span><input required maxLength={300} dir="ltr" value={form.preferredEnglish} onChange={event => setForm({ ...form, preferredEnglish: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>المقابل المعتمد بالفرنسية</span><input required maxLength={300} dir="ltr" value={form.preferredFrench} onChange={event => setForm({ ...form, preferredFrench: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>المجال</span><select value={form.domain} onChange={event => setForm({ ...form, domain: event.target.value })} disabled={!canManage || saving}>{Object.entries(DOMAIN_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label className="cms-field"><span>سياق الاستخدام (عربي)</span><textarea maxLength={1200} rows={2} value={form.contextNoteAr ?? ""} onChange={event => setForm({ ...form, contextNoteAr: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>بدائل مقبولة بالإنجليزية (كل بديل في سطر)</span><textarea maxLength={1200} rows={2} dir="ltr" value={form.englishAlternatives ?? ""} onChange={event => setForm({ ...form, englishAlternatives: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>بدائل مقبولة بالفرنسية (كل بديل في سطر)</span><textarea maxLength={1200} rows={2} dir="ltr" value={form.frenchAlternatives ?? ""} onChange={event => setForm({ ...form, frenchAlternatives: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>ترجمات يجب تجنبها بالإنجليزية</span><textarea maxLength={1200} rows={2} dir="ltr" value={form.englishAvoid ?? ""} onChange={event => setForm({ ...form, englishAvoid: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>ترجمات يجب تجنبها بالفرنسية</span><textarea maxLength={1200} rows={2} dir="ltr" value={form.frenchAvoid ?? ""} onChange={event => setForm({ ...form, frenchAvoid: event.target.value })} disabled={!canManage || saving} /></label>
        <label className="cms-field"><span>ملاحظة للمراجعين (عربي)</span><textarea maxLength={1200} rows={2} value={form.editorialNoteAr ?? ""} onChange={event => setForm({ ...form, editorialNoteAr: event.target.value })} disabled={!canManage || saving} /></label>
        <div className="cms-actions"><button className="cms-btn primary" disabled={!canManage || saving}>{saving ? "جارٍ الحفظ…" : editingId ? "حفظ كمسودة" : "إضافة مسودة"}</button>{editingId && <button className="cms-btn" type="button" disabled={saving} onClick={resetForm}>إلغاء التعديل</button>}</div>
      </form>
    </section>

    <section className="cms-card">
      <div className="cms-section-title"><div><h2>المصطلحات</h2><p className="cms-hint">اعتماد المصطلح يسمح باستخدامه في الترجمات اللاحقة فقط، ولا يغيّر المقالات السابقة.</p></div><span className="cms-count-pill">{terms.length} مصطلح</span></div>
      <label className="cms-field cms-glossary-search"><span>بحث</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث بالعربية أو الإنجليزية أو الفرنسية" /></label>
      {loading ? <p>جارٍ تحميل المعجم…</p> : filtered.length ? <div className="cms-table-scroll"><table className="cms-table"><thead><tr><th>المصطلح العربي</th><th>English</th><th>Français</th><th>المجال</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>
        {filtered.map(term => <tr key={term.id}>
          <td data-label="المصطلح العربي"><strong>{term.sourceTermAr}</strong>{term.contextNoteAr && <small>{term.contextNoteAr}</small>}</td>
          <td data-label="English" dir="ltr">{term.preferredEnglish}</td>
          <td data-label="Français" dir="ltr">{term.preferredFrench}</td>
          <td data-label="المجال">{DOMAIN_LABEL[term.domain] ?? term.domain}</td>
          <td data-label="الحالة"><span className={`cms-badge ${term.status === "Approved" ? "approved" : term.status === "Retired" ? "archived" : "draft"}`}>{STATUS_LABEL[term.status]}</span></td>
          <td data-label="الإجراءات"><div className="cms-actions cms-glossary-actions">
            {term.status !== "Retired" && <button className="cms-btn" type="button" disabled={!canManage || saving} onClick={() => edit(term)}>تعديل</button>}
            {term.status === "Draft" && <button className="cms-btn primary" type="button" disabled={!canManage || saving} onClick={() => void changeStatus(term, "approve")}>اعتماد</button>}
            {term.status !== "Retired" && <button className="cms-btn danger" type="button" disabled={!canManage || saving} onClick={() => void changeStatus(term, "retire")}>تقاعد</button>}
          </div></td>
        </tr>)}
      </tbody></table></div> : <div className="cms-news-empty">{search ? "لا توجد مصطلحات تطابق البحث." : "المعجم فارغ. أضف المصطلحات المعتمدة تحريريًا لبدء استخدامه."}</div>}
    </section>
  </div>}</LocalizedContent>;
}
