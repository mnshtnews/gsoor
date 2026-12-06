"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArticleHistory } from "@/components/cms/ArticleHistory";
import { ArticleTranslationsPanel } from "@/components/cms/ArticleTranslationsPanel";
import { LiveTranslationPreview } from "@/components/cms/LiveTranslationPreview";
import { useImageCropper } from "@/components/cms/ImageCropper";
import { BODY_HTML_MAX, RichTextEditor } from "@/components/cms/RichTextEditor";
import { cms, workflowHints, STATUS_META, CmsError, PRESENTATION_DESKS, type CmsArticle, type WorkflowAction } from "@/lib/cms-client";
import { cmsMedia, type CmsMediaAsset } from "@/lib/cms-media-client";
import { cairoDateTimeInput, cairoDateTimeToIso } from "@/lib/format";

const TITLE_MAX = 300;
const SUMMARY_MAX = 500;
const videoMediaIds = (html: string) => Array.from(
  html.matchAll(/<video\b[^>]*\bdata-media-id="([0-9a-f-]{36})"/gi),
  (match) => match[1],
);
const embeddedVideoUrls = (html: string) => Array.from(
  html.matchAll(/<iframe\b[^>]*\bsrc="([^"]+)"/gi),
  (match) => match[1].replaceAll("&amp;", "&"),
);

export function ArticleEditor({ articleId }: { articleId: string | null }) {
  const { cropImage, cropper } = useImageCropper();
  const router = useRouter();
  const [article, setArticle] = useState<CmsArticle | null>(null);
  const [roles, setRoles] = useState<string[] | undefined>(undefined);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [postPublicationAction, setPostPublicationAction] = useState<"retract" | "archive" | "restoreArchive" | "reinstate" | null>(null);
  const [breakGlassAction, setBreakGlassAction] = useState<"publish" | "unpublish" | null>(null);
  const [breakGlassReason, setBreakGlassReason] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState(() => cairoDateTimeInput(new Date(Date.now() + 10 * 60_000)));
  const [scheduleReason, setScheduleReason] = useState("");
  const [publicNotice, setPublicNotice] = useState("");
  const [transitionReason, setTransitionReason] = useState("");
  const [reason, setReason] = useState("");
  const [ready, setReady] = useState(articleId === null);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [authorImageUrl, setAuthorImageUrl] = useState("");
  const [authorImageUploadBusy, setAuthorImageUploadBusy] = useState(false);
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [presentationDesks, setPresentationDesks] = useState<string[]>([]);
  const [sportsCoverageType, setSportsCoverageType] = useState("");
  const [sportsPlayerNames, setSportsPlayerNames] = useState("");
  const [sportsTeamName, setSportsTeamName] = useState("");
  const [sportsCompetitionName, setSportsCompetitionName] = useState("");
  const [sportsCountryName, setSportsCountryName] = useState("");
  const [featuredVideoMediaAssetId, setFeaturedVideoMediaAssetId] = useState("");
  const [featuredVideoEmbedUrl, setFeaturedVideoEmbedUrl] = useState("");
  const [coverImageUrl, setCoverImageUrl] = useState("");
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [coverAssets, setCoverAssets] = useState<CmsMediaAsset[]>([]);
  const [coverLibraryExpanded, setCoverLibraryExpanded] = useState(false);
  const [coverPage, setCoverPage] = useState(1);
  const [coverTotalCount, setCoverTotalCount] = useState(0);
  const [coverLoading, setCoverLoading] = useState(false);
  const [coverUploadBusy, setCoverUploadBusy] = useState(false);
  const [coverUploadProgress, setCoverUploadProgress] = useState<number | null>(null);
  const [coverAltText, setCoverAltText] = useState("");
  const [coverCredit, setCoverCredit] = useState("");
  const [editReason, setEditReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const draftKey = `cms-article-draft:${articleId ?? "new"}`;
  const loginHref = `/cms/login?returnTo=${encodeURIComponent(`/cms/articles/${articleId ?? "new"}`)}`;

  function fill(a: CmsArticle) {
    setArticle(a);
    setTitle(a.title);
    setAuthorName(a.authorName ?? "");
    setAuthorImageUrl(a.authorImageUrl ?? "");
    setSummary(a.summary ?? "");
    setBody(a.body);
    setPresentationDesks(a.presentationDesks ?? []);
    setSportsCoverageType(a.sportsCoverageType ?? "");
    setSportsPlayerNames((a.sportsPlayerNames ?? []).join("، "));
    setSportsTeamName(a.sportsTeamName ?? "");
    setSportsCompetitionName(a.sportsCompetitionName ?? "");
    setSportsCountryName(a.sportsCountryName ?? "");
    setFeaturedVideoMediaAssetId(a.featuredVideoMediaAssetId ?? "");
    setFeaturedVideoEmbedUrl(a.featuredVideoEmbedUrl ?? "");
    setCoverImageUrl(a.socialImageUrl ?? "");
    setEditReason("");
  }

  useEffect(() => {
    void (async () => {
      let savedDraft: Record<string, unknown> | null = null;
      try {
        const rawDraft = sessionStorage.getItem(draftKey);
        savedDraft = rawDraft ? JSON.parse(rawDraft) as Record<string, unknown> : null;
      } catch {
        // A malformed or unavailable local draft must never block the editor.
      }
      const restoreDraft = (draft: Record<string, unknown> | null) => {
        if (!draft) return;
        if (typeof draft.title === "string") setTitle(draft.title);
        if (typeof draft.authorName === "string") setAuthorName(draft.authorName);
        if (typeof draft.authorImageUrl === "string") setAuthorImageUrl(draft.authorImageUrl);
        if (typeof draft.summary === "string") setSummary(draft.summary);
        if (typeof draft.body === "string") setBody(draft.body);
        if (Array.isArray(draft.presentationDesks) && draft.presentationDesks.every((item) => typeof item === "string")) setPresentationDesks(draft.presentationDesks as string[]);
        if (typeof draft.sportsCoverageType === "string") setSportsCoverageType(draft.sportsCoverageType);
        if (typeof draft.sportsPlayerNames === "string") setSportsPlayerNames(draft.sportsPlayerNames);
        if (typeof draft.sportsTeamName === "string") setSportsTeamName(draft.sportsTeamName);
        if (typeof draft.sportsCompetitionName === "string") setSportsCompetitionName(draft.sportsCompetitionName);
        if (typeof draft.sportsCountryName === "string") setSportsCountryName(draft.sportsCountryName);
        if (typeof draft.featuredVideoMediaAssetId === "string") setFeaturedVideoMediaAssetId(draft.featuredVideoMediaAssetId);
        if (typeof draft.featuredVideoEmbedUrl === "string") setFeaturedVideoEmbedUrl(draft.featuredVideoEmbedUrl);
        if (typeof draft.coverImageUrl === "string") setCoverImageUrl(draft.coverImageUrl);
      };
      const session = await cms.session();
      if (!session.authenticated) {
        router.replace(loginHref);
        return;
      }
      setRoles(session.roles);

      if (articleId) {
        try {
          fill(await cms.get(articleId));
          restoreDraft(savedDraft);
        } catch (e) {
          if (e instanceof CmsError && e.status === 401) {
            router.replace(loginHref);
            return;
          }
          setError(e instanceof CmsError ? e.message : "تعذّر تحميل المقال.");
        }
      }
      if (!articleId) restoreDraft(savedDraft);
      setReady(true);
      setDraftHydrated(true);
    })();
  }, [articleId, draftKey, loginHref, router]);

  useEffect(() => {
    if (!draftHydrated) return;
    try {
      const draft = { title, authorName, authorImageUrl, summary, body, presentationDesks, sportsCoverageType, sportsPlayerNames, sportsTeamName, sportsCompetitionName, sportsCountryName, featuredVideoMediaAssetId, featuredVideoEmbedUrl, coverImageUrl };
      if (title || authorName || authorImageUrl || summary || body || coverImageUrl || presentationDesks.length || sportsCoverageType || sportsPlayerNames || sportsTeamName || sportsCompetitionName || sportsCountryName || featuredVideoMediaAssetId || featuredVideoEmbedUrl) sessionStorage.setItem(draftKey, JSON.stringify(draft));
      else sessionStorage.removeItem(draftKey);
    } catch {
      // Storage can be disabled or full; editing and server-side saves still work.
    }
  }, [draftHydrated, draftKey, title, authorName, authorImageUrl, summary, body, presentationDesks, sportsCoverageType, sportsPlayerNames, sportsTeamName, sportsCompetitionName, sportsCountryName, featuredVideoMediaAssetId, featuredVideoEmbedUrl, coverImageUrl]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setNotice(null);
    setSessionExpired(false);
    try {
      await action();
    } catch (e) {
      if (e instanceof CmsError && e.status === 401) {
        setSessionExpired(true);
        setError("انتهت جلسة الدخول. احتفظنا بمسودتك على هذا الجهاز؛ سجّل الدخول للمتابعة.");
        return;
      }
      setError(e instanceof CmsError ? e.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  }

  const input = () => ({
    title: title.trim(),
    authorName: authorName.trim() || null,
    authorImageUrl: authorImageUrl.trim() || null,
    summary: summary.trim() || null,
    body: body.trim(),
    // Country/city pickers arrive with the geography admin API; the API accepts null.
    countryId: article?.countryId ?? null,
    cityId: article?.cityId ?? null,
    // Decision D4: recorded with the revision, only meaningful while the article is live.
    editReason: article?.status === "Published" ? editReason.trim() || null : null,
    presentationDesks,
    sportsCoverageType: presentationDesks.includes("sports") ? sportsCoverageType || null : null,
    sportsPlayerNames: presentationDesks.includes("sports") ? sportsPlayerNames.split(/[،,\n]/).map((name) => name.trim()).filter(Boolean) : [],
    sportsTeamName: presentationDesks.includes("sports") ? sportsTeamName.trim() || null : null,
    sportsCompetitionName: presentationDesks.includes("sports") ? sportsCompetitionName.trim() || null : null,
    sportsCountryName: presentationDesks.includes("sports") ? sportsCountryName.trim() || null : null,
    featuredVideoMediaAssetId: featuredVideoMediaAssetId || null,
    featuredVideoEmbedUrl: featuredVideoEmbedUrl || null,
    // Saved together with the article so the cover can never be lost to a separate (SEO) call.
    coverImageUrl: coverImageUrl.trim(),
  });

  function updateBody(nextBody: string) {
    const ids = videoMediaIds(nextBody);
    const embeds = embeddedVideoUrls(nextBody);
    setBody(nextBody);
    if (featuredVideoMediaAssetId && ids.includes(featuredVideoMediaAssetId)) {
      setFeaturedVideoEmbedUrl("");
    } else if (featuredVideoEmbedUrl && embeds.includes(featuredVideoEmbedUrl)) {
      setFeaturedVideoMediaAssetId("");
    } else if (ids.length) {
      setFeaturedVideoMediaAssetId(ids[0]);
      setFeaturedVideoEmbedUrl("");
    } else {
      setFeaturedVideoMediaAssetId("");
      setFeaturedVideoEmbedUrl(embeds[0] ?? "");
    }
  }

  async function uploadAuthorPhoto(file?: File) {
    if (!file) return;
    setAuthorImageUploadBusy(true);
    setError(null);
    try {
      const cropped = await cropImage(file, 1);
      if (!cropped) return;
      const asset = await cmsMedia.upload(cropped, {
        altText: `صورة الكاتب ${authorName.trim() || "كاتب جسور"}`,
        credit: authorName.trim() || "جسور",
        caption: "",
        focalPointX: null,
        focalPointY: null,
      });
      setAuthorImageUrl(asset.publicUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر رفع صورة الكاتب.");
    } finally {
      setAuthorImageUploadBusy(false);
    }
  }

  const canEditSeo = roles?.some((role) => ["SeoEditor", "SeniorEditor", "ManagingEditor", "EditorInChief"].includes(role)) ?? false;
  const save = (openSeoAfterSave = false) =>
    run(async () => {
      const saved: CmsArticle = article
        ? await cms.update(article.id, input())
        : await cms.create(input());
      // fill() re-reads the cover from what the server actually stored, so the preview
      // can never show a cover that was not really saved.
      fill(saved);
      let translationNotice = "";
      try { await cms.generateTranslations(saved.id); translationNotice = " وتم إنشاء مسودتي الإنجليزية والفرنسية."; }
      catch { translationNotice = " تعذر إنشاء الترجمة الآن؛ أعد المحاولة من قسم النسخ اللغوية."; }
      if (!article) {
        setDraftHydrated(false);
        try { sessionStorage.removeItem(draftKey); } catch { /* Best-effort cleanup. */ }
        router.replace(openSeoAfterSave && canEditSeo ? `/cms/seo/articles/${saved.id}` : `/cms/articles/${saved.id}`);
      }
      else if (article.status === "Published") router.replace("/cms");
      else setNotice("تم حفظ التعديلات." + translationNotice);
      if (!article) setNotice("تم حفظ المسودة." + translationNotice);
    });

  async function ensureArticleExists(): Promise<CmsArticle> {
    if (article) return article;
    const created = await cms.create(input());
    fill(created);
    setDraftHydrated(false);
    try { sessionStorage.removeItem(draftKey); } catch { /* Best-effort cleanup. */ }
    router.replace(`/cms/articles/${created.id}`);
    return created;
  }

  async function openCoverPicker() {
    setCoverPickerOpen(true);
    setCoverLoading(true);
    setCoverLibraryExpanded(false);
    setCoverPage(1);
    try {
      const page = await cmsMedia.list(1, 24, "Image");
      setCoverAssets(page.items);
      setCoverTotalCount(page.totalCount);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحميل مكتبة الصور.");
    } finally {
      setCoverLoading(false);
    }
  }

  function expandCoverLibrary() {
    setCoverLibraryExpanded(true);
  }

  async function loadMoreCoverImages() {
    const nextPage = coverPage + 1;
    setCoverLoading(true);
    try {
      const page = await cmsMedia.list(nextPage, 24, "Image");
      setCoverAssets((current) => [...current, ...page.items]);
      setCoverPage(nextPage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تحميل المزيد من الصور.");
    } finally {
      setCoverLoading(false);
    }
  }

  async function uploadCover(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("اختر ملف صورة لاستخدامه كغلاف.");
      return;
    }
    if (!coverAltText.trim() || !coverCredit.trim()) {
      setError("اكتب وصفًا بديلًا للصورة واسم المصدر/المصور قبل الرفع.");
      return;
    }
    setCoverUploadBusy(true);
    setError(null);
    setCoverUploadProgress(0);
    try {
      const cropped = await cropImage(file, 16 / 9);
      if (!cropped) return;
      const asset = await cmsMedia.upload(cropped, {
        altText: coverAltText.trim(), credit: coverCredit.trim(), caption: "",
        focalPointX: null, focalPointY: null,
      }, setCoverUploadProgress);
      setCoverAssets((current) => [asset, ...current.filter((item) => item.id !== asset.id)]);
      setCoverImageUrl(asset.publicUrl);
      setCoverPickerOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر رفع صورة الغلاف.");
    } finally {
      setCoverUploadBusy(false);
      setCoverUploadProgress(null);
    }
  }

  const submit = () =>
    run(async () => {
      const target = await ensureArticleExists();
      fill(await cms.submit(target.id));
      setNotice("أُرسل المقال للمراجعة التحريرية. لا يمكن تعديله من كاتبه حتى تتم مراجعته.");
    });

  const approve = () =>
    run(async () => {
      if (!article) return;
      fill(await cms.approve(article.id));
      setNotice("تم اعتماد المقال. بإمكان المحرر المسؤول نشره الآن.");
    });

  const requestRevision = () =>
    run(async () => {
      if (!article || !reason.trim()) return;
      fill(await cms.requestRevision(article.id, reason.trim()));
      setReason("");
      setRevisionOpen(false);
      setNotice("أُعيد المقال إلى كاتبه كمسودة مع سبب الإعادة.");
    });

  const publish = (reason?: string) =>
    run(async () => {
      const target = await ensureArticleExists();
      fill(await cms.publish(target.id, reason));
      setNotice("تم نشر المقال ويظهر الآن على الموقع.");
    });

  const schedulePublication = () =>
    run(async () => {
      if (!article || !scheduleAt) return;
      const when = cairoDateTimeToIso(scheduleAt);
      if (!when || Date.parse(when) <= Date.now()) {
        setError("اختر وقتًا مستقبليًا للنشر.");
        return;
      }
      fill(await cms.schedule(article.id, when, scheduleReason.trim() || undefined));
      setScheduleOpen(false);
      setScheduleReason("");
      setNotice("تمت جدولة المقال. سيُنشر تلقائيًا في الموعد المحدد بتوقيت القاهرة.");
    });

  const cancelSchedule = () =>
    run(async () => {
      if (!article) return;
      fill(await cms.cancelSchedule(article.id));
      setNotice("أُلغيت الجدولة وعاد المقال إلى حالة «معتمد».");
    });

  const unpublish = (reason?: string) =>
    run(async () => {
      if (!article) return;
      fill(await cms.unpublish(article.id, reason));
      setNotice("تم إلغاء النشر. عاد المقال إلى المسودات.");
    });

  const runPostPublicationAction = () =>
    run(async () => {
      if (!article || !postPublicationAction) return;
      const result = postPublicationAction === "retract"
        ? await cms.retract(article.id, publicNotice.trim(), transitionReason.trim())
        : postPublicationAction === "archive"
          ? await cms.archive(article.id, transitionReason.trim())
          : postPublicationAction === "restoreArchive"
            ? await cms.restoreArchive(article.id, transitionReason.trim())
            : await cms.reinstate(article.id, transitionReason.trim());
      fill(result);
      setPostPublicationAction(null);
      setPublicNotice("");
      setTransitionReason("");
      setNotice("تم تحديث حالة المقال وتسجيل الإجراء في السجل التحريري.");
    });

  if (!ready) {
    return <p>جارٍ التحميل…</p>;
  }

  const isPublished = article?.status === "Published";
  const canEditContent = !article || (article.status !== "Archived" && article.status !== "Retracted" && article.status !== "Scheduled");
  const missing = !title.trim() || !body.trim() || body.length > BODY_HTML_MAX;
  const canSave = canEditContent && !missing && (!isPublished || editReason.trim().length >= 5);
  const hints: WorkflowAction[] = roles?.length ? workflowHints(roles, article?.status ?? "Draft") : [];
  const meta = article ? STATUS_META[article.status] : null;

  return (
    <div className="cms-card">
      <div className="cms-head">
        <h1>{article ? "تحرير مقال" : "مقال جديد"}</h1>
        <div className="cms-actions">
          {article && meta && <span className={`cms-badge ${meta.badge}`}>{meta.label}</span>}
          {article && isPublished && (
            <Link className="cms-btn" href={`/article/${article.id}`} target="_blank">
              عرض على الموقع
            </Link>
          )}
          {article && canEditSeo && (
            <Link className="cms-btn" href={`/cms/seo/articles/${article.id}`}>{article.status === "Published" ? "إعدادات SEO" : "إعداد SEO قبل النشر"}</Link>
          )}
          <Link className="cms-btn" href="/cms">
            العودة للقائمة
          </Link>
        </div>
      </div>

      {error && (
        <div className="cms-msg error" role="alert">
          {error}
          {sessionExpired && <p><Link href={loginHref}>تسجيل الدخول والعودة للمقال</Link></p>}
        </div>
      )}
      {notice && (
        <div className="cms-msg ok" role="status">
          {notice}
        </div>
      )}

      <div className="cms-field">
        <label htmlFor="title">العنوان</label>
        <input id="title" value={title} maxLength={TITLE_MAX} disabled={!canEditContent || busy} onChange={(e) => setTitle(e.target.value)} />
        {canEditContent && <LiveTranslationPreview contentType="Headline" text={title} headlineAr={title} summaryAr={summary} />}
        <span className="cms-hint">
          {title.length} / {TITLE_MAX}
        </span>
      </div>

      <div className="cms-field">
        <label htmlFor="author-name">اسم الكاتب (اختياري)</label>
        <input id="author-name" value={authorName} maxLength={120} disabled={!canEditContent || busy} onChange={(event) => setAuthorName(event.target.value)} placeholder="اتركه فارغًا لعرض هيئة تحرير جسور" />
      </div>

      <div className="cms-field">
        <label htmlFor="author-image">الصورة الشخصية للكاتب (اختياري)</label>
        <input id="author-image" type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={!canEditContent || busy || authorImageUploadBusy} onChange={(event) => { void uploadAuthorPhoto(event.target.files?.[0]); event.currentTarget.value = ""; }} />
        <span className="cms-hint">ارفع صورة مربعة أو صورة شخصية واضحة؛ ستُستخدم في بطاقة مقالات الرأي.</span>
        {authorImageUploadBusy && <span className="cms-hint">جارٍ رفع الصورة…</span>}
        {authorImageUrl && <div className="cms-actions">
          <Image src={authorImageUrl} alt={`صورة ${authorName || "الكاتب"}`} width={72} height={72} unoptimized style={{ objectFit: "cover", borderRadius: "50%" }} />
          <button className="cms-btn" type="button" disabled={!canEditContent || busy} onClick={() => setAuthorImageUrl("")}>إزالة الصورة</button>
        </div>}
      </div>

      <div className="cms-field">
        <label htmlFor="summary">ملخص قصير (اختياري)</label>
        <textarea id="summary" rows={3} value={summary} maxLength={SUMMARY_MAX} disabled={!canEditContent || busy} onChange={(e) => setSummary(e.target.value)} />
        {canEditContent && <LiveTranslationPreview contentType="Summary" text={summary} headlineAr={title} summaryAr={summary} />}
        <span className="cms-hint">
          {summary.length} / {SUMMARY_MAX}
        </span>
      </div>

      <fieldset className="cms-field" disabled={!canEditContent || busy}>
        <legend>أماكن ظهور الخبر</legend>
        <p className="cms-hint">اختر مكتبًا أو أكثر قبل النشر. هذا الاختيار مستقل عن التصنيف الموضوعي ووسوم SEO.</p>
        {articleId && <p className="cms-hint"><Link href={`/cms/seo/articles/${articleId}`}>تعديل التصنيف والكلمات المفتاحية وبيانات SEO ←</Link></p>}
      <div className="cms-desk-options">
          {PRESENTATION_DESKS.map((desk) => (
            <label key={desk.slug}>
              <input
                type="checkbox"
                checked={presentationDesks.includes(desk.slug)}
                onChange={(event) => setPresentationDesks((current) => event.target.checked
                  ? [...current, desk.slug]
                  : current.filter((slug) => slug !== desk.slug))}
              />
              {desk.label}
            </label>
          ))}
        </div>
      </fieldset>

      {presentationDesks.includes("sports") && <fieldset className="cms-field cms-sports-fields" disabled={!canEditContent || busy}>
        <legend>بيانات التغطية الرياضية</legend>
        <p className="cms-hint">حقول تحريرية خاصة باهتمامات جسور: المحترفون المصريون بالخارج، اللاعبون المجنسون، والدوري المصري.</p>
        <label className="cms-field"><span>مسار التغطية</span><select value={sportsCoverageType} onChange={(event) => setSportsCoverageType(event.target.value)}><option value="">غير محدد</option><option value="EgyptianProfessionalsAbroad">محترفون مصريون بالخارج</option><option value="NaturalizedEgyptians">لاعبون مصريون مجنسون</option><option value="EgyptianLeague">الدوري المصري</option><option value="EgyptNationalTeam">المنتخب المصري</option><option value="General">رياضة عامة</option></select></label>
        <label className="cms-field"><span>أسماء اللاعبين</span><input value={sportsPlayerNames} maxLength={1000} onChange={(event) => setSportsPlayerNames(event.target.value)} placeholder="افصل بين الأسماء بفاصلة" /><small>حتى 10 أسماء، تفصل بينها فاصلة عربية أو إنجليزية.</small></label>
        <div className="cms-sports-grid"><label className="cms-field"><span>النادي أو الفريق</span><input value={sportsTeamName} maxLength={120} onChange={(event) => setSportsTeamName(event.target.value)} /></label><label className="cms-field"><span>الدوري أو البطولة</span><input value={sportsCompetitionName} maxLength={120} onChange={(event) => setSportsCompetitionName(event.target.value)} /></label><label className="cms-field"><span>الدولة / وجهة الاحتراف</span><input value={sportsCountryName} maxLength={120} onChange={(event) => setSportsCountryName(event.target.value)} /></label></div>
      </fieldset>}

      {roles?.some((role) => ["SeoEditor", "SeniorEditor", "ManagingEditor", "EditorInChief"].includes(role)) && (
        <section className="cms-field" aria-labelledby="cover-image-label">
          <label id="cover-image-label">صورة غلاف الخبر</label>
          <p className="cms-hint">هذه صورة مستقلة تظهر أعلى صفحة الخبر وفي بطاقات الموقع. اختيارها لا يضيفها إلى نص الخبر.</p>
          {coverImageUrl && <Image src={coverImageUrl} alt="معاينة غلاف الخبر" width={960} height={480} unoptimized style={{ display: "block", width: "min(100%, 520px)", height: "auto", maxHeight: 260, objectFit: "cover", borderRadius: 10, marginBlock: 10 }} />}
          <div className="cms-actions">
            <button className="cms-btn" type="button" disabled={!canEditContent || busy} onClick={() => void openCoverPicker()}>اختيار من مكتبة الوسائط</button>
            {coverImageUrl && <button className="cms-btn" type="button" disabled={!canEditContent || busy} onClick={() => setCoverImageUrl("")}>إزالة صورة الغلاف</button>}
          </div>
          {coverPickerOpen && <div className="cms-revision" role="dialog" aria-modal="true" aria-label="اختيار صورة الغلاف">
            <h2>اختر صورة غلاف</h2>
            <div className="cms-field">
              <label htmlFor="cover-alt">الوصف البديل</label>
              <input id="cover-alt" value={coverAltText} disabled={coverUploadBusy || busy} onChange={(event) => setCoverAltText(event.target.value)} />
              <label htmlFor="cover-credit">المصدر / المصور</label>
              <input id="cover-credit" value={coverCredit} disabled={coverUploadBusy || busy} onChange={(event) => setCoverCredit(event.target.value)} />
              <label htmlFor="cover-file">رفع صورة غلاف جديدة</label>
              <input id="cover-file" type="file" accept="image/*" disabled={coverUploadBusy || busy} onChange={(event) => { void uploadCover(event.target.files?.[0]); event.currentTarget.value = ""; }} />
              {coverUploadProgress !== null && <progress max={100} value={coverUploadProgress} aria-label="تقدم رفع صورة الغلاف" />}
            </div>
            {coverUploadBusy ? <p role="status">جارٍ رفع الغلاف…</p> : null}
            {coverLoading && !coverAssets.length ? <p>جارٍ تحميل الصور…</p> : coverAssets.length ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
              {(coverLibraryExpanded ? coverAssets : coverAssets.slice(0, 6)).map((asset) => <button key={asset.id} type="button" className="cms-btn" onClick={() => { setCoverImageUrl(asset.publicUrl); setCoverPickerOpen(false); }} style={{ padding: 8 }}>
                <Image src={asset.publicUrl} alt={asset.altText || asset.fileName} width={300} height={220} unoptimized style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 6 }} />
                <span>{asset.caption || asset.fileName}</span>
              </button>)}
            </div> : !coverLoading ? <p>لا توجد صور في المكتبة. ارفع صورة أولًا من محرر النص ثم اخترها هنا كغلاف.</p> : null}
            {!coverLibraryExpanded && coverTotalCount > 6 && <button className="cms-btn" type="button" disabled={coverLoading} onClick={expandCoverLibrary}>عرض مكتبة الصور كاملة ({coverTotalCount.toLocaleString("ar-EG")})</button>}
            {coverLibraryExpanded && coverAssets.length < coverTotalCount && <button className="cms-btn" type="button" disabled={coverLoading} onClick={() => void loadMoreCoverImages()}>{coverLoading ? "جارٍ تحميل الصور…" : "تحميل المزيد من الصور"}</button>}
            <div className="cms-actions"><button className="cms-btn" type="button" disabled={coverUploadBusy} onClick={() => setCoverPickerOpen(false)}>إغلاق</button></div>
          </div>}
        </section>
      )}

      <div className="cms-field">
        <label id="body-label" htmlFor="body">
          نص الخبر
        </label>
        <RichTextEditor id="body" value={body} onChange={updateBody} disabled={busy || !canEditContent} />
        {canEditContent && <LiveTranslationPreview contentType="Body" text={body} headlineAr={title} summaryAr={summary} />}
        <span className="cms-hint">يُنظَّف التنسيق على الخادم عند الحفظ: لا يُحفظ إلا العناوين والقوائم والاقتباس والروابط والتنسيق الأساسي.</span>
      </div>

      <div className="cms-field">
        <label htmlFor="featured-video">عرض فيديو من هذا الخبر في قسم الفيديوهات</label>
        <select id="featured-video" value={featuredVideoMediaAssetId ? `asset:${featuredVideoMediaAssetId}` : featuredVideoEmbedUrl ? `embed:${featuredVideoEmbedUrl}` : ""}
          disabled={!canEditContent || isPublished || busy || (videoMediaIds(body).length === 0 && embeddedVideoUrls(body).length === 0)}
          onChange={(event) => {
            const value = event.target.value;
            if (value.startsWith("embed:")) {
              setFeaturedVideoEmbedUrl(value.slice("embed:".length));
              setFeaturedVideoMediaAssetId("");
            } else {
              setFeaturedVideoMediaAssetId(value.startsWith("asset:") ? value.slice("asset:".length) : "");
              setFeaturedVideoEmbedUrl("");
            }
          }}>
          <option value="">عدم إدراجه في قسم الفيديوهات</option>
          {videoMediaIds(body).map((id, index) => <option key={id} value={`asset:${id}`}>ملف فيديو مرفوع {index + 1}</option>)}
          {embeddedVideoUrls(body).map((url, index) => <option key={url} value={`embed:${url}`}>فيديو من مصدر خارجي {index + 1}</option>)}
        </select>
        <span className="cms-hint">يمكنك اختيار ملف مرفوع أو فيديو مضمّن داخل الخبر. يظهر في قسم الفيديوهات بعد اعتماد الخبر ونشره.</span>
      </div>

      {isPublished && (
        <div className="cms-field">
        <label htmlFor="edit-reason">سبب التعديل (مطلوب، 5 أحرف على الأقل)</label>
          <input id="edit-reason" value={editReason} minLength={5} maxLength={1000} required onChange={(e) => setEditReason(e.target.value)} />
          <span className="cms-hint">
            اكتب سببًا مختصرًا من 5 أحرف على الأقل. تُحفَظ النسخة السابقة مع اسم المحرر ووقت التعديل في السجل الداخلي. يظل تاريخ النشر الأصلي كما هو.
          </span>
        </div>
      )}

      {revisionOpen && (
        <div className="cms-revision">
          <label htmlFor="reason">سبب الإعادة إلى الكاتب (إلزامي — يظهر في سجل المقال)</label>
          <textarea id="reason" rows={3} value={reason} maxLength={1000} onChange={(e) => setReason(e.target.value)} />
          <div className="cms-actions">
            <button className="cms-btn danger" type="button" disabled={busy || !reason.trim()} onClick={requestRevision}>
              تأكيد الإعادة
            </button>
            <button className="cms-btn" type="button" disabled={busy} onClick={() => setRevisionOpen(false)}>
              إلغاء
            </button>
          </div>
        </div>
      )}

      {article && canEditContent && <ArticleTranslationsPanel articleId={article.id} canReview={roles?.some((role) => ["SeniorEditor", "ManagingEditor", "EditorInChief", "SystemAdmin"].includes(role)) ?? false} />}

      <div className="cms-actions">
        {canEditContent && <button className="cms-btn primary" type="button" disabled={busy || !canSave} onClick={() => save()}>
          {article?.status === "Published" ? "حفظ ونشر" : article ? "حفظ التعديلات" : "حفظ كمسودة"}
        </button>}
        {!article && canEditSeo && <button className="cms-btn" type="button" disabled={busy || !canSave} onClick={() => save(true)}>حفظ المسودة وضبط SEO قبل النشر</button>}
        {hints.includes("submit") && (
          <button className="cms-btn" type="button" disabled={busy} onClick={submit}>
            إرسال للمراجعة
          </button>
        )}
        {hints.includes("requestRevision") && (
          <button className="cms-btn" type="button" disabled={busy} onClick={() => setRevisionOpen((open) => !open)}>
            إعادة للكاتب
          </button>
        )}
        {hints.includes("approve") && (
          <button className="cms-btn success" type="button" disabled={busy} onClick={approve}>
            اعتماد
          </button>
        )}
        {hints.includes("publish") && (
          <button className="cms-btn success" type="button" disabled={busy} onClick={() =>
            roles?.includes("SystemAdmin") ? setBreakGlassAction("publish") : void publish()}>
            نشر المقال
          </button>
        )}
        {hints.includes("schedule") && (
          <button className="cms-btn" type="button" disabled={busy} onClick={() => setScheduleOpen((open) => !open)}>
            جدولة النشر
          </button>
        )}
        {hints.includes("cancelSchedule") && (
          <button className="cms-btn danger" type="button" disabled={busy} onClick={cancelSchedule}>
            إلغاء الجدولة
          </button>
        )}
        {hints.includes("unpublish") && (
          <button className="cms-btn danger" type="button" disabled={busy} onClick={() =>
            roles?.includes("SystemAdmin") ? setBreakGlassAction("unpublish") : void unpublish()}>
            إلغاء النشر
          </button>
        )}
        {hints.includes("retract") && <button className="cms-btn danger" type="button" disabled={busy} onClick={() => setPostPublicationAction("retract")}>سحب الخبر</button>}
        {hints.includes("archive") && <button className="cms-btn" type="button" disabled={busy} onClick={() => setPostPublicationAction("archive")}>أرشفة</button>}
        {hints.includes("restoreArchive") && <button className="cms-btn success" type="button" disabled={busy} onClick={() => setPostPublicationAction("restoreArchive")}>إعادة إلى المنشور</button>}
        {hints.includes("reinstate") && <button className="cms-btn success" type="button" disabled={busy} onClick={() => setPostPublicationAction("reinstate")}>إعادة كمسودة</button>}
      </div>

      {article?.status === "Scheduled" && article.scheduledPublishAtUtc && (
        <p className="cms-msg" role="status">
          موعد النشر: {new Intl.DateTimeFormat("ar-EG-u-nu-latn", { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Cairo" }).format(new Date(article.scheduledPublishAtUtc))} بتوقيت القاهرة
        </p>
      )}

      {scheduleOpen && hints.includes("schedule") && (
        <section className="cms-revision" aria-labelledby="schedule-publication-title">
          <h2 id="schedule-publication-title">جدولة النشر</h2>
          <p>لا يمكن جدولة المقال قبل اعتماده. أدخل الموعد بتوقيت القاهرة، ويُحفظ داخليًا بالتوقيت العالمي.</p>
          <div className="cms-field">
            <label htmlFor="scheduled-publish-at">موعد النشر</label>
            <input id="scheduled-publish-at" type="datetime-local" required min={cairoDateTimeInput(new Date(Date.now() + 60_000))} value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
          </div>
          <div className="cms-field">
            <label htmlFor="scheduled-publish-reason">ملاحظة تحريرية (اختياري)</label>
            <textarea id="scheduled-publish-reason" rows={2} maxLength={1000} value={scheduleReason} onChange={(e) => setScheduleReason(e.target.value)} />
          </div>
          <div className="cms-actions">
            <button className="cms-btn success" type="button" disabled={busy || !scheduleAt || !cairoDateTimeToIso(scheduleAt) || Date.parse(cairoDateTimeToIso(scheduleAt) ?? "") <= Date.now()} onClick={schedulePublication}>تأكيد الجدولة</button>
            <button className="cms-btn" type="button" disabled={busy} onClick={() => setScheduleOpen(false)}>إلغاء</button>
          </div>
        </section>
      )}

      {postPublicationAction && (
        <section className="cms-revision" aria-labelledby="publication-action-title">
          <h2 id="publication-action-title">
            {postPublicationAction === "retract" ? "سحب الخبر وإظهار إشعار للقراء" :
              postPublicationAction === "archive" ? "أرشفة الخبر" :
                postPublicationAction === "restoreArchive" ? "إعادة الخبر المؤرشف إلى النشر" : "إعادة الخبر المسحوب إلى المسودات"}
          </h2>
          {postPublicationAction === "retract" && (
            <div className="cms-field">
              <label htmlFor="public-retraction-notice">الإشعار العام (10–1000 حرف، يظهر للقراء)</label>
              <textarea id="public-retraction-notice" rows={4} maxLength={1000} value={publicNotice} onChange={(e) => setPublicNotice(e.target.value)} />
            </div>
          )}
          <div className="cms-field">
            <label htmlFor="publication-action-reason">{postPublicationAction === "retract" || postPublicationAction === "reinstate" ? "السبب التحريري (إلزامي)" : "السبب (اختياري)"}</label>
            <textarea id="publication-action-reason" rows={3} maxLength={1000} value={transitionReason} onChange={(e) => setTransitionReason(e.target.value)} />
          </div>
          <div className="cms-actions">
            <button className="cms-btn danger" type="button" disabled={busy ||
              ((postPublicationAction === "retract" || postPublicationAction === "reinstate") && transitionReason.trim().length === 0) ||
              (postPublicationAction === "retract" && publicNotice.trim().length < 10)} onClick={runPostPublicationAction}>
              تأكيد وتسجيل في السجل
            </button>
            <button className="cms-btn" type="button" disabled={busy} onClick={() => setPostPublicationAction(null)}>إلغاء</button>
          </div>
        </section>
      )}

      {breakGlassAction && (
        <section className="cms-revision" aria-labelledby="break-glass-title">
          <h2 id="break-glass-title">إجراء طارئ لمدير النظام</h2>
          <p>يُسجَّل هذا الإجراء مع سبب لا يقل عن 10 أحرف في سجل المقال.</p>
          <div className="cms-field">
            <label htmlFor="break-glass-reason">السبب (10–1000 أحرف)</label>
            <textarea id="break-glass-reason" rows={3} maxLength={1000} value={breakGlassReason} onChange={(e) => setBreakGlassReason(e.target.value)} />
          </div>
          <div className="cms-actions">
            <button className="cms-btn danger" type="button" disabled={busy || breakGlassReason.trim().length < 10} onClick={async () => {
              const action = breakGlassAction;
              await (action === "publish" ? publish(breakGlassReason.trim()) : unpublish(breakGlassReason.trim()));
              setBreakGlassAction(null);
              setBreakGlassReason("");
            }}>تأكيد الإجراء الطارئ</button>
            <button className="cms-btn" type="button" disabled={busy} onClick={() => setBreakGlassAction(null)}>إلغاء</button>
          </div>
        </section>
      )}

      {article && (
        <ArticleHistory
          articleId={article.id}
          status={article.status}
          roles={roles}
          version={`${article.status}|${article.lastModifiedAtUtc ?? ""}`}
        />
      )}
      {cropper}
    </div>
  );
}
