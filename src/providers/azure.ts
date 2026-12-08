import type { Language, TargetLanguage } from "../shared/types";
import { rateLimitError, readProviderJson } from "./http";
import { ProviderError, type TranslationProvider, type TranslationResult } from "./types";

export const AZURE_TRANSLATOR_ORIGIN = "https://api.cognitive.microsofttranslator.com";
const provider = "Azure Translator";

interface AzureTranslation {
  detectedLanguage?: { language?: string };
  translations?: Array<{ text?: string }>;
}

export class AzureProvider implements TranslationProvider {
  readonly id = "azure";

  constructor(private readonly apiKey: string, private readonly region: string) {}

  async translate(text: string, source: Language, target: TargetLanguage, signal?: AbortSignal): Promise<TranslationResult> {
    if (!this.apiKey) throw new ProviderError("Add an Azure Translator API key in the extension settings.");

    const url = new URL("/translate", AZURE_TRANSLATOR_ORIGIN);
    url.searchParams.set("api-version", "3.0");
    url.searchParams.set("to", target);
    if (source !== "auto") url.searchParams.set("from", source);

    const headers: Record<string, string> = {
      "Content-Type": "application/json; charset=UTF-8",
      "Ocp-Apim-Subscription-Key": this.apiKey,
    };
    if (this.region && this.region !== "global") headers["Ocp-Apim-Subscription-Region"] = this.region;
    const response = await fetch(url, {
      method: "POST",
      headers,
      body: JSON.stringify([{ Text: text }]),
      redirect: "error",
      signal,
    });

    if (response.status === 429) throw rateLimitError(response, provider);
    if (response.status === 401) {
      throw new ProviderError("Azure Translator rejected the credentials. Check the API key and resource region in settings.");
    }
    if (response.status === 403) {
      const data = await response.json().catch(() => undefined) as { error?: { code?: number } } | undefined;
      if (data?.error?.code === 403001) {
        throw new ProviderError("Azure Translator's free quota is exhausted. Check usage and pricing tier in Azure.");
      }
      throw new ProviderError("Azure Translator denied access. Check the resource's permissions and network settings in Azure.");
    }
    if (!response.ok) {
      throw new ProviderError(`${provider} returned HTTP ${response.status}.`, response.status >= 500 || response.status === 408);
    }

    const [result] = await readProviderJson<AzureTranslation[]>(response, provider, true);
    const translation = result?.translations?.[0]?.text;
    if (!translation?.trim()) throw new ProviderError(`${provider} did not return a translation.`, true);
    return { text: translation, detectedLanguage: source === "auto" ? result?.detectedLanguage?.language : source };
  }
}
