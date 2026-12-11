export type Language = "auto" | "en" | "ru";
export type TargetLanguage = Exclude<Language, "auto">;
export type ProviderId = "azure" | "deepl" | "google" | "libretranslate" | "lingva" | "mymemory";
export type LanguageDirection = "auto" | "en-ru" | "ru-en";
export type ModifierKey = "Alt" | "Control" | "Meta" | "Shift";

export interface ProviderSettings {
  provider: ProviderId;
  azureApiKey: string;
  azureRegion: string;
  deepLApiKey: string;
  myMemoryEmail: string;
  libreTranslateUrl: string;
  libreTranslateApiKey: string;
  googleApiKey: string;
  lingvaUrl: string;
}

export interface TranslationSettings extends ProviderSettings {
  enabled: boolean;
  autoTranslate: boolean;
  defaultDirection: LanguageDirection;
  translationDelay: number;
  requireModifier: boolean;
  modifierKey: ModifierKey;
  disabledSites: string[];
  fallbackEnabled: boolean;
  fallbackLingvaUrls: string[];
  fallbackLibreTranslateUrls: string[];
}

export interface TranslateMessage {
  type: "translate";
  requestId: string;
  text: string;
  source: Language;
  target: TargetLanguage;
}

export interface CancelMessage {
  type: "cancel";
  requestId: string;
}

export type BackgroundMessage = TranslateMessage | CancelMessage;

export interface TranslationSuccess {
  ok: true;
  requestId: string;
  result: {
    text: string;
    detectedLanguage?: string;
    provider?: string;
    fallback?: boolean;
  };
  source: TargetLanguage;
  target: TargetLanguage;
  cached: boolean;
}

export interface TranslationFailure {
  ok: false;
  requestId: string;
  error: string;
  aborted?: boolean;
  retryAt?: number;
}

export type TranslationResponse = TranslationSuccess | TranslationFailure;
