/** Provider-neutral client for a host site's translation adapter. Never put an AI provider key here. */
export type TranslationLocale = "en" | "fr";
export type TranslationContentType = "Headline" | "Summary" | "Body";
export interface EditorialTranslationInput { text: string; targetLocale: TranslationLocale; contentType: TranslationContentType; headlineAr?: string; summaryAr?: string; }
export interface EditorialTranslationResult { text: string; provider?: string; promptVersion?: string; }
export interface EditorialTranslationClient { preview(input: EditorialTranslationInput, signal?: AbortSignal): Promise<EditorialTranslationResult>; }

export class EditorialTranslationClientError extends Error {
  constructor(message: string, public readonly status: number) { super(message); this.name = "EditorialTranslationClientError"; }
}

/** Uses a host-owned backend adapter and a short-lived, translation-scoped token. */
export function createEditorialTranslationClient(options: { endpoint: string; getAccessToken: () => Promise<string>; fetcher?: typeof fetch }): EditorialTranslationClient {
  const endpoint = new URL(options.endpoint);
  if (endpoint.protocol !== "https:" && endpoint.hostname !== "localhost" && endpoint.hostname !== "127.0.0.1") throw new Error("Editorial translation endpoint must use HTTPS.");
  if (endpoint.username || endpoint.password) throw new Error("Credentials must not be embedded in the endpoint URL.");
  const fetcher = options.fetcher ?? fetch;
  return {
    async preview(input, signal) {
      const token = await options.getAccessToken();
      if (!token.trim()) throw new EditorialTranslationClientError("Translation access is not configured.", 401);
      const response = await fetcher(endpoint, {
        method: "POST", mode: "cors", credentials: "omit", cache: "no-store", signal,
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(input),
      });
      let payload: Partial<EditorialTranslationResult> & { message?: string } = {};
      try { payload = await response.json() as typeof payload; } catch { /* Use a generic message for non-JSON host errors. */ }
      if (!response.ok) throw new EditorialTranslationClientError(payload.message || "Translation preview failed.", response.status);
      if (typeof payload.text !== "string") throw new EditorialTranslationClientError("Translation adapter returned an invalid response.", 502);
      return { text: payload.text, provider: payload.provider, promptVersion: payload.promptVersion };
    },
  };
}
