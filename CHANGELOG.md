# Changelog

## 1.3.2

- Add a custom extension icon for Zen’s add-ons manager.

## 1.3.1

- Send selections over MyMemory's 500-byte per-request limit to the configured backups. If none can translate the selection, explain how to shorten it or choose another provider.

## 1.3.0

- Add DeepL as the first automatic backup when MyMemory or another main provider reaches a limit or is unavailable.
- Save and test a DeepL API Free or Pro key in Backup translation services without changing your main provider.

## 1.2.1

- Dismiss the translation popup when you click another control, even if the page keeps the previous text selected.

## 1.2.0

- Add Azure Translator with a personal API key and support for Azure’s free F0 and paid S1 tiers.
- Test the chosen provider and credentials in settings before saving, without contacting backup services.
- Package matching build and source ZIPs for Mozilla signing.

## 1.1.0

- Add a keyless Lingva provider and automatic fallback to configurable Lingva and public LibreTranslate servers.
- Bound request times, retain cooldowns separately for each endpoint, and retry the main provider after it recovers.
- Show the actual provider and mark backup translations in the popup.
- Add controls to disable fallback or change the backup server lists, with disclosure of where selected text is sent.
- Keep primary API keys and contact email out of backup requests, and stop the fallback chain when the user cancels.
- Synchronize package, lockfile, and extension manifest versions and provide an unsigned installation ZIP.
- Add regression coverage for fallback order, opt-out, timeouts, cancellation, credentials, caching, and version/permission consistency.

The default community endpoints returned errors or timeouts during live checks. Their current availability depends on their operators; users can replace the server URLs in settings.
