"use client";
import { useCallback, useEffect, useState } from "react";
import { cms, type CmsArticleTranslation } from "@/lib/cms-client";
import { RichTextEditor } from "@/components/cms/RichTextEditor";
import { useUiLocale } from "@/lib/use-ui-locale";
const locales = [{ id: "en", label: "English" }, { id: "fr", label: "Français" }] as const;
export function ArticleTranslationsPanel({ articleId, canReview }: { articleId: string; canReview: boolean }) {
 const [locale,setLocale]=useState<"en"|"fr">("en"), [items,setItems]=useState<CmsArticleTranslation[]>([]), [title,setTitle]=useState(""), [summary,setSummary]=useState(""), [body,setBody]=useState(""), [busy,setBusy]=useState(false), [message,setMessage]=useState("");
 const { t } = useUiLocale();
 const current=items.find(x=>x.locale===locale);
 function selectVersion(rows:CmsArticleTranslation[], selected=locale){setItems(rows);const v=rows.find(x=>x.locale===selected);setTitle(v?.title??"");setSummary(v?.summary??"");setBody(v?.body??"");}
 const refresh=useCallback(async()=>{const rows=await cms.translations(articleId);setItems(rows);const v=rows.find(x=>x.locale===locale);setTitle(v?.title??"");setSummary(v?.summary??"");setBody(v?.body??"");},[articleId,locale]);
 useEffect(()=>{void refresh().catch(()=>setMessage(t("تعذر تحميل الترجمات.")));},[refresh,t]);
 function changeLocale(next:"en"|"fr"){setLocale(next);selectVersion(items,next);setMessage("");}
 async function generate(){setBusy(true);setMessage("");try{const rows=await cms.generateTranslations(articleId);selectVersion(rows);const byLocale=new Map(rows.map(row=>[row.locale,row]));const current=( ["en","fr"] as const).filter(code=>byLocale.has(code)&&!byLocale.get(code)!.isStale);const missing=( ["en","fr"] as const).filter(code=>!byLocale.has(code));const staleProtected=( ["en","fr"] as const).filter(code=>{const row=byLocale.get(code);return !!row?.isStale&&row.status!=="MachineDraft";});if(missing.length||staleProtected.length){const names=(codes:readonly ("en"|"fr")[])=>codes.map(code=>code==="en"?"الإنجليزية":"الفرنسية").join(" و");setMessage((current.length?"تم تحديث "+names(current)+". ":"")+(missing.length?"تعذّر إنشاء "+names(missing)+"؛ أعد المحاولة. ":"")+(staleProtected.length?"بقيت النسخة اليدوية/المعتمدة القديمة لـ"+names(staleProtected)+" كما هي؛ حدّثها يدويًا قبل الاعتماد.":""));}else{setMessage(t("تم تحديث المسودات الآلية. النسخ اليدوية والمعتمدة لم تُستبدل."));}}catch(e){setMessage(e instanceof Error?e.message:t("تعذّر إنشاء الترجمات."));}finally{setBusy(false);}}
 async function saveAndApprove(){setBusy(true);setMessage("");try{const saved=await cms.saveTranslation(articleId,locale,{title,summary:summary||null,body});if(canReview){const reviewed=await cms.reviewTranslation(articleId,locale);setItems(old=>[...old.filter(x=>x.locale!==locale),reviewed]);setMessage(t("تم حفظ واعتماد النسخة لتظهر للقراء."));}else{setItems(old=>[...old.filter(x=>x.locale!==locale),saved]);setMessage(t("تم حفظ النسخة التحريرية."));}}catch(e){setMessage(e instanceof Error?e.message:t("تعذّر حفظ أو اعتماد الترجمة."));}finally{setBusy(false);}}
 return <section className="cms-card article-translations" aria-labelledby="article-translations-title">
  <header className="cms-card-header"><div><h2 id="article-translations-title">{t("النسخ اللغوية")}</h2><p>{t("تُنشأ الإنجليزية والفرنسية آليًا كمسودات. راجع النص قبل اعتماده للقراء.")}</p></div><button type="button" className="cms-btn" disabled={busy} onClick={()=>void generate()}>{busy?t("جارٍ العمل…"):t("إنشاء / تحديث الترجمتين")}</button></header>
  <div className="article-translation-tabs" role="tablist" aria-label={t("لغة الترجمة")}>{locales.map(x=><button type="button" key={x.id} role="tab" aria-selected={locale===x.id} onClick={()=>changeLocale(x.id)}>{x.label}</button>)}</div>
  {!current&&<p className="cms-hint">{t("لا توجد نسخة لهذه اللغة بعد. يمكنك كتابة ترجمة مباشرة أو توليدها آليًا.")}</p>}
  {current?.isStale&&<p className="cms-error">{t("تغير المقال الأصلي؛ حدّث هذه الترجمة قبل اعتمادها.")}</p>}
  <label className="cms-field"><span>{t("العنوان")}</span><input maxLength={300} value={title} onChange={e=>setTitle(e.target.value)} dir="auto"/></label>
  <label className="cms-field"><span>{t("الملخص")}</span><textarea maxLength={500} rows={3} value={summary} onChange={e=>setSummary(e.target.value)} dir="auto"/></label>
  <div className="cms-field"><span>{t("نص الخبر")}</span><RichTextEditor id="translation-body" value={body} onChange={setBody}/></div>
  <div className="article-translation-actions"><button type="button" className="cms-btn primary" disabled={busy||!title.trim()||!body.trim()} onClick={()=>void saveAndApprove()}>{busy?t("جارٍ الحفظ…"):canReview?t("حفظ واعتماد"):t("حفظ النسخة للمراجعة")}</button><span className="cms-hint">{current?"الحالة: "+(current.status==="MachineDraft"?t("مسودة آلية"):current.status==="Reviewed"?t("معتمدة"):t("تحرير يدوي"))+(current.provider==="azure-translator"?" · Microsoft Translator":current.provider.startsWith("openai-responses:")?" · OpenAI · "+current.provider.split(":")[1]:""):t("يمكنك كتابة هذه اللغة مباشرة.")}</span></div>
  {message&&<p role="status" className="cms-hint">{message}</p>}
 </section>;
}


