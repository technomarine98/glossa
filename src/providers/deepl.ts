import type { Language, TargetLanguage } from "../shared/types";
import { rateLimitError, readProviderJson } from "./http";
import { ProviderError, RateLimitError, type TranslationProvider, type TranslationResult } from "./types";

const provider = "DeepL";
const quotaRecheckMs = 60 * 60_000;

export function deepLOrigin(apiKey: string): string {
  return apiKey.endsWith(":fx") ? "https://api-free.deepl.com" : "https://api.deepl.com";
}

interface DeepLResponse {
  translations?: Array<{ text?: string; detected_source_language?: string }>;
}

export class DeepLProvider implements TranslationProvider {
  readonly id = "deepl";

  constructor(private readonly apiKey: string) {}

  async translate(text: string, source: Language, target: TargetLanguage, signal?: AbortSignal): Promise<TranslationResult> {
    if (!this.apiKey) throw new ProviderError("Enter a DeepL API key to test this backup.");

    const response = await fetch(new URL("/v2/translate", deepLOrigin(this.apiKey)), {
      method: "POST",
      headers: {
        Authorization: `DeepL-Auth-Key ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: [text],
        target_lang: target === "en" ? "EN-US" : "RU",
        source_lang: source === "auto" ? undefined : source.toUpperCase(),
      }),
      credentials: "omit",
      redirect: "error",
      signal,
    });

    if (response.status === 429) throw rateLimitError(response, provider);
    if (response.status === 456) {
      // DeepL doesn't report when the account quota will reset.
      throw new RateLimitError(provider, Date.now() + quotaRecheckMs, false,
        "DeepL's API quota is exhausted. Check the usage and limits in your DeepL account.");
    }
    if (response.status === 401 || response.status === 403) {
      throw new ProviderError("DeepL denied access. Check your DeepL API key and account permissions.");
    }
    if (!response.ok) {
      throw new ProviderError(`${provider} returned HTTP ${response.status}.`, response.status >= 500 || response.status === 408);
    }

    const data = await readProviderJson<DeepLResponse>(response, provider);
    const result = data.translations?.[0];
    if (!result?.text?.trim()) throw new ProviderError("DeepL did not return a translation.", true);
    return { text: result.text, detectedLanguage: result.detected_source_language?.toLowerCase() };
  }
}
