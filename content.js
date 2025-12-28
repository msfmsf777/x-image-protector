/**
 * Anti-AI-X Content Script
 * Placeholder for Phase 1.
 */

(async () => {
    try {
        const src = chrome.runtime.getURL('shared/storage.js');
        const { getSettings } = await import(src);

        const settings = await getSettings();
        console.log('[AntiAI-X] Content script loaded', {
            enabled: settings.enabled,
            lang: settings.lang
        });

    } catch (err) {
        console.error('[AntiAI-X] Failed to load shared modules in content script', err);
    }
})();
