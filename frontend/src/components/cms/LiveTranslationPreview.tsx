"use client";

import { useEffect, useRef, useState } from "react";
import { htmlToPlainText } from "@/lib/html";

type Locale = "en" | "fr";
type Preview = { status: "idle" | "waiting" | "loading" | "ready" | "error"; text: string; provider?: string };
const labels: Record<Locale, string> = { en: "English", fr: "Français" };

export function LiveTranslationPreview({
  contentType, text, headlineAr, summaryAr,
}: { contentType: "Headline" | "Summary" | "Body"; text: string; headlineAr: string; summaryAr: string }) {
  const [items, setItems] = useState<Record<Locale, Preview>>({ en: { status: "idle", text: "" }, fr: { status: "idle", text: "" } });
  const revision = useRef(0);

  useEffect(() => {
    const currentRevision = ++revision.current;
    const controllers = [new AbortController(), new AbortController()];
    const visibleSource = contentType === "Body" ? htmlToPlainText(text) : text.trim();
    if (!visibleSource) {
      setItems({ en: { status: "idle", text: "" }, fr: { status: "idle", text: "" } });
      return () => controllers.forEach((controller) => controller.abort());
    }
    setItems({ en: { status: "waiting", text: "" }, fr: { status: "waiting", text: "" } });
    const timer = window.setTimeout(() => {
      setItems({ en: { status: "loading", text: "" }, fr: { status: "loading", text: "" } });
      ( ["en", "fr"] as Locale[]).forEach(async (locale, index) => {
        try {
          const response = await fetch("/cms-api/editorial-translation-preview", {
            method: "POST", credentials: "same-origin", cache: "no-store", signal: controllers[index].signal,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contentType, text, targetLocale: locale, headlineAr, summaryAr }),
          });
          const payload = await response.json() as { text?: string; provider?: string; message?: string };
          if (!response.ok) throw new Error(payload.message || "تعذّرت المعاينة.");
          if (revision.current === currentRevision) setItems((current) => ({ ...current, [locale]: { status: "ready", text: payload.text ?? "", provider: payload.provider } }));
        } catch (error) {
          if (controllers[index].signal.aborted || revision.current !== currentRevision) return;
          setItems((current) => ({ ...current, [locale]: { status: "error", text: error instanceof Error ? error.message : "تعذّرت المعاينة." } }));
        }
      });
    }, 850);
    return () => { window.clearTimeout(timer); controllers.forEach((controller) => controller.abort()); };
  }, [contentType, text, headlineAr, summaryAr]);

  return <section className="live-translation-preview" aria-label="معاينة الترجمة المباشرة" aria-live="polite">
    <div className="live-translation-heading"><strong>معاينة مباشرة</strong><span>مسودة آلية غير محفوظة · راجع المصطلحات قبل الاعتماد</span></div>
    <div className="live-translation-grid">{(["en", "fr"] as Locale[]).map((locale) => {
      const item = items[locale];
      const output = contentType === "Body" ? htmlToPlainText(item.text) : item.text;
      return <article className="live-translation-card" key={locale} lang={locale} dir="auto">
        <h3>{labels[locale]}</h3>
        {item.status === "idle" && <p className="cms-hint">اكتب النص العربي لبدء الترجمة.</p>}
        {item.status === "waiting" && <p className="cms-hint">ستظهر المعاينة بعد توقفك عن الكتابة…</p>}
        {item.status === "loading" && <p className="cms-hint" role="status">جارٍ إعداد الترجمة…</p>}
        {item.status === "error" && <p className="live-translation-error" role="status">{item.text}</p>}
        {item.status === "ready" && <><p className="live-translation-text">{output || "—"}</p><small>{item.provider ? "المزوّد: " + item.provider : ""}</small></>}
      </article>;
    })}</div>
  </section>;
}
