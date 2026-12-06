"use client";
import { useEffect, useRef, useState } from "react";
import type { EditorialTranslationClient, TranslationContentType, TranslationLocale } from "../../lib/editorial-translation-client";
import styles from "./EditorialTranslationWidget.module.css";

type Item = { state: "idle" | "waiting" | "loading" | "ready" | "error"; text: string; provider?: string };
const locales: { id: TranslationLocale; label: string }[] = [{ id: "en", label: "English" }, { id: "fr", label: "Français" }];

/** Reusable React widget: the host supplies its auth and backend; this component persists no data. */
export function EditorialTranslationWidget({
  client, contentType = "Body", initialText = "", headlineAr = "", summaryAr = "", debounceMs = 850, onApplyTranslation,
}: {
  client: EditorialTranslationClient; contentType?: TranslationContentType; initialText?: string;
  headlineAr?: string; summaryAr?: string; debounceMs?: number;
  onApplyTranslation?: (locale: TranslationLocale, text: string) => void;
}) {
  const [source, setSource] = useState(initialText);
  const [items, setItems] = useState<Record<TranslationLocale, Item>>({ en: { state: "idle", text: "" }, fr: { state: "idle", text: "" } });
  const revision = useRef(0);
  useEffect(() => {
    const currentRevision = ++revision.current;
    const controllers: Record<TranslationLocale, AbortController> = { en: new AbortController(), fr: new AbortController() };
    if (!source.trim()) {
      setItems({ en: { state: "idle", text: "" }, fr: { state: "idle", text: "" } });
      return () => Object.values(controllers).forEach((controller) => controller.abort());
    }
    setItems({ en: { state: "waiting", text: "" }, fr: { state: "waiting", text: "" } });
    const timeout = window.setTimeout(() => {
      setItems({ en: { state: "loading", text: "" }, fr: { state: "loading", text: "" } });
      locales.forEach(async ({ id }) => {
        try {
          const result = await client.preview({ text: source, targetLocale: id, contentType, headlineAr, summaryAr }, controllers[id].signal);
          if (revision.current === currentRevision) setItems((current) => ({ ...current, [id]: { state: "ready", text: result.text, provider: result.provider } }));
        } catch (error) {
          if (controllers[id].signal.aborted || revision.current !== currentRevision) return;
          setItems((current) => ({ ...current, [id]: { state: "error", text: error instanceof Error ? error.message : "Translation failed." } }));
        }
      });
    }, Math.max(250, Math.min(debounceMs, 5_000)));
    return () => { window.clearTimeout(timeout); Object.values(controllers).forEach((controller) => controller.abort()); };
  }, [client, contentType, source, headlineAr, summaryAr, debounceMs]);

  return <section className={styles.widget} aria-label="Editorial translation widget">
    <label className={styles.source}><span>Arabic source</span><textarea dir="rtl" lang="ar" value={source} onChange={(event) => setSource(event.target.value)} /></label>
    <div className={styles.results} aria-live="polite">{locales.map(({ id, label }) => {
      const item = items[id];
      return <article key={id} lang={id} dir="ltr" className={styles.result}><h3>{label}</h3>
        {item.state === "idle" && <p>Enter Arabic text to preview translations.</p>}
        {item.state === "waiting" && <p>Translation starts when typing pauses…</p>}
        {item.state === "loading" && <p role="status">Translating…</p>}
        {item.state === "error" && <p role="status" className={styles.error}>{item.text}</p>}
        {item.state === "ready" && <><p className={styles.output}>{item.text}</p><small>{item.provider ? "Provider: " + item.provider : "AI draft · review before publication"}</small>
          {onApplyTranslation && <button type="button" onClick={() => onApplyTranslation(id, item.text)}>Use this draft</button>}</>}
      </article>;
    })}</div>
  </section>;
}
