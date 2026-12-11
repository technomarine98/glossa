import { translateText } from "../providers";
import { AZURE_TRANSLATOR_ORIGIN } from "../providers/azure";
import { deepLOrigin } from "../providers/deepl";
import { DEFAULT_SETTINGS, getSettings, saveSettings } from "../shared/settings";
import type { ProviderSettings, TranslationSettings } from "../shared/types";

const form = document.querySelector<HTMLFormElement>("#settings-form")!;
const status = document.querySelector<HTMLSpanElement>("#status")!;
const provider = document.querySelector<HTMLSelectElement>("#provider")!;
const providerSection = document.querySelector<HTMLElement>("#provider-settings")!;
const deepLKey = document.querySelector<HTMLInputElement>("#deepLApiKey")!;
const requireModifier = document.querySelector<HTMLInputElement>("#requireModifier")!;
const libreUrl = document.querySelector<HTMLInputElement>("#libreTranslateUrl")!;
const libreKey = document.querySelector<HTMLInputElement>("#libreTranslateApiKey")!;
const googleKey = document.querySelector<HTMLInputElement>("#googleApiKey")!;
const myMemoryEmail = document.querySelector<HTMLInputElement>("#myMemoryEmail")!;
const lingvaUrl = document.querySelector<HTMLInputElement>("#lingvaUrl")!;

function checkbox(id: string): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`#${id}`)!;
}

function input(id: string): HTMLInputElement {
  return document.querySelector<HTMLInputElement>(`#${id}`)!;
}

function select(id: string): HTMLSelectElement {
  return document.querySelector<HTMLSelectElement>(`#${id}`)!;
}

function updateVisibility(): void {
  for (const section of providerSection.querySelectorAll<HTMLElement>("[data-provider]")) {
    section.hidden = section.dataset.provider !== provider.value;
    for (const field of section.querySelectorAll("input")) field.disabled = section.hidden;
  }
  document.querySelector<HTMLElement>("#modifier-row")!.hidden = !requireModifier.checked;
  document.querySelector<HTMLElement>("#fallback-settings")!.hidden = !checkbox("fallbackEnabled").checked;
}

function fillForm(settings: TranslationSettings): void {
  checkbox("enabled").checked = settings.enabled;
  checkbox("autoTranslate").checked = settings.autoTranslate;
  select("defaultDirection").value = settings.defaultDirection;
  input("translationDelay").value = String(settings.translationDelay);
  requireModifier.checked = settings.requireModifier;
  select("modifierKey").value = settings.modifierKey;
  provider.value = settings.provider;
  input("azureApiKey").value = settings.azureApiKey;
  input("azureRegion").value = settings.azureRegion;
  deepLKey.value = settings.deepLApiKey;
  libreUrl.value = settings.libreTranslateUrl;
  libreKey.value = settings.libreTranslateApiKey;
  googleKey.value = settings.googleApiKey;
  myMemoryEmail.value = settings.myMemoryEmail;
  lingvaUrl.value = settings.lingvaUrl;
  checkbox("fallbackEnabled").checked = settings.fallbackEnabled;
  document.querySelector<HTMLTextAreaElement>("#fallbackLingvaUrls")!.value = settings.fallbackLingvaUrls.join("\n");
  document.querySelector<HTMLTextAreaElement>("#fallbackLibreTranslateUrls")!.value = settings.fallbackLibreTranslateUrls.join("\n");
  document.querySelector<HTMLTextAreaElement>("#disabledSites")!.value = settings.disabledSites.join("\n");
  updateVisibility();
}

function readProviderForm(): ProviderSettings {
  return {
    provider: provider.value as ProviderSettings["provider"],
    azureApiKey: input("azureApiKey").value.trim(),
    azureRegion: input("azureRegion").value.trim().toLowerCase(),
    deepLApiKey: deepLKey.value.trim(),
    myMemoryEmail: myMemoryEmail.value.trim(),
    libreTranslateUrl: libreUrl.value.trim(),
    libreTranslateApiKey: libreKey.value.trim(),
    googleApiKey: googleKey.value.trim(),
    lingvaUrl: lingvaUrl.value.trim(),
  };
}

function readForm(): TranslationSettings {
  return {
    ...readProviderForm(),
    enabled: checkbox("enabled").checked,
    autoTranslate: checkbox("autoTranslate").checked,
    defaultDirection: select("defaultDirection").value as TranslationSettings["defaultDirection"],
    translationDelay: Math.min(2000, Math.max(0, Number(input("translationDelay").value))),
    requireModifier: requireModifier.checked,
    modifierKey: select("modifierKey").value as TranslationSettings["modifierKey"],
    disabledSites: document.querySelector<HTMLTextAreaElement>("#disabledSites")!.value
      .split(/\s+/)
      .map((site) => site.trim().toLowerCase())
      .filter(Boolean),
    fallbackEnabled: checkbox("fallbackEnabled").checked,
    fallbackLingvaUrls: readServerUrls("fallbackLingvaUrls"),
    fallbackLibreTranslateUrls: readServerUrls("fallbackLibreTranslateUrls"),
  };
}

function serverUrl(value: string): URL {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("Server addresses must be HTTP or HTTPS URLs without credentials, query parameters, or fragments.");
  }
  return url;
}

function readServerUrls(id: string): string[] {
  const lines = document.querySelector<HTMLTextAreaElement>(`#${id}`)!.value.split(/\s+/).filter(Boolean);
  // Turning off automatic switching must work even if an edited backup URL is invalid.
  if (!checkbox("fallbackEnabled").checked) return [...new Set(lines)];
  if (lines.length > 2) throw new Error("Enter at most two backup servers for each service.");
  return [...new Set(lines.map((line) => serverUrl(line).href.replace(/\/$/, "")))];
}

async function requestProviderPermissions(settings: ProviderSettings, backupServers: string[] = []): Promise<boolean> {
  const server = settings.provider === "libretranslate" ? settings.libreTranslateUrl
    : settings.provider === "lingva" ? settings.lingvaUrl
      : settings.provider === "azure" ? AZURE_TRANSLATOR_ORIGIN
        : settings.provider === "deepl" && settings.deepLApiKey ? deepLOrigin(settings.deepLApiKey) : undefined;
  const origins = [...new Set((server ? [server, ...backupServers] : backupServers)
    .map((url) => `${serverUrl(url).origin}/*`))];
  return origins.length === 0 || browser.permissions.request({ origins });
}

function setupConnectionTest(
  buttonId: string,
  statusId: string,
  fields: HTMLElement,
  readSettings: () => ProviderSettings | undefined,
): () => void {
  const button = document.querySelector<HTMLButtonElement>(`#${buttonId}`)!;
  const output = document.querySelector<HTMLElement>(`#${statusId}`)!;
  let connectionTest: AbortController | undefined;

  function clear(): void {
    connectionTest?.abort();
    connectionTest = undefined;
    button.disabled = false;
    output.textContent = "";
  }

  fields.addEventListener("input", clear);
  button.addEventListener("click", async () => {
    const settings = readSettings();
    if (!settings) return;
    const controller = new AbortController();
    connectionTest = controller;
    button.disabled = true;
    output.textContent = "Testing…";
    try {
      const permitted = await requestProviderPermissions(settings);
      controller.signal.throwIfAborted();
      if (!permitted) {
        output.textContent = "Allow access to the selected provider to test the connection.";
        return;
      }
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]);
      const result = await translateText("Hello", "en", "ru", settings, signal);
      controller.signal.throwIfAborted();
      output.textContent = `Translation received: “${result.text}” — save settings to use this provider.`;
    } catch (error) {
      if (controller.signal.aborted) return;
      output.textContent = error instanceof DOMException && error.name === "TimeoutError"
        ? "The translation test timed out. Try again."
        : error instanceof TypeError ? "Could not reach the selected provider. Check the connection and provider settings."
          : error instanceof Error ? error.message : "The translation test failed.";
    } finally {
      if (connectionTest === controller) {
        connectionTest = undefined;
        button.disabled = false;
      }
    }
  });
  return clear;
}

const clearProviderTest = setupConnectionTest("test-provider", "test-status", providerSection, () => {
  for (const field of providerSection.querySelectorAll<HTMLInputElement>("input:enabled")) {
    if (!field.reportValidity()) return undefined;
  }
  return readProviderForm();
});
const clearDeepLTest = setupConnectionTest("test-deepl", "test-deepl-status", deepLKey,
  () => ({ ...readProviderForm(), provider: "deepl" }));

provider.addEventListener("change", updateVisibility);
requireModifier.addEventListener("change", updateVisibility);
checkbox("fallbackEnabled").addEventListener("change", () => {
  clearDeepLTest();
  updateVisibility();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  void (async () => {
    try {
      status.textContent = "Saving…";
      const settings = readForm();
      const backupServers = settings.fallbackEnabled ? [...settings.fallbackLingvaUrls, ...settings.fallbackLibreTranslateUrls] : [];
      if (settings.fallbackEnabled && settings.deepLApiKey) backupServers.push(deepLOrigin(settings.deepLApiKey));
      const permitted = await requestProviderPermissions(settings, backupServers);
      if (!permitted) {
        status.textContent = "Permission to contact the selected translation servers is required.";
        return;
      }
      await saveSettings(settings);
      status.textContent = "Settings saved.";
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : "Could not save settings.";
    }
  })();
});

document.querySelector("#reset")!.addEventListener("click", () => {
  clearProviderTest();
  clearDeepLTest();
  fillForm(DEFAULT_SETTINGS);
  status.textContent = "Defaults restored. Save to apply them.";
});

updateVisibility();
void getSettings().then((settings) => fillForm(settings)).catch((error: unknown) => {
  status.textContent = error instanceof Error ? error.message : "Could not load settings.";
});
