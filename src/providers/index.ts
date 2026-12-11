import { detectLanguage } from "../shared/settings";
import type { Language, ProviderSettings, TargetLanguage } from "../shared/types";
import { AzureProvider } from "./azure";
import { DeepLProvider } from "./deepl";
import { GoogleProvider } from "./google";
import { LibreTranslateProvider } from "./libretranslate";
import { LingvaProvider } from "./lingva";
import { MyMemoryProvider } from "./mymemory";
import type { TranslationProvider, TranslationResult } from "./types";

const providerNames = {
  azure: "Azure Translator",
  deepl: "DeepL",
  google: "Google Cloud",
  libretranslate: "LibreTranslate",
  lingva: "Lingva",
  mymemory: "MyMemory",
};

export function providerName(settings: ProviderSettings): string {
  return providerNames[settings.provider];
}

function createProvider(settings: ProviderSettings): TranslationProvider {
  switch (settings.provider) {
    case "azure": return new AzureProvider(settings.azureApiKey, settings.azureRegion);
    case "deepl": return new DeepLProvider(settings.deepLApiKey);
    case "google": return new GoogleProvider(settings.googleApiKey);
    case "libretranslate": return new LibreTranslateProvider(settings.libreTranslateUrl, settings.libreTranslateApiKey);
    case "lingva": return new LingvaProvider(settings.lingvaUrl);
    case "mymemory": return new MyMemoryProvider(settings.myMemoryEmail);
  }
}

export async function translateText(
  text: string,
  source: Language,
  target: TargetLanguage,
  settings: ProviderSettings,
  signal: AbortSignal,
): Promise<TranslationResult> {
  const result = await createProvider(settings).translate(text, source, target, signal);
  return {
    ...result,
    detectedLanguage: result.detectedLanguage === "en" || result.detectedLanguage === "ru"
      ? result.detectedLanguage
      : source === "auto" ? detectLanguage(text) : source,
  };
}
