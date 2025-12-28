/**
 * Anti-AI-X Storage Module
 * Handles chrome.storage.local operations with defaults and subscriptions.
 */

const LOG_PREFIX = '[AntiAI-X]';

export const DEFAULT_SETTINGS = {
  enabled: true,
  toolbarEnabled: true, // Global toolbar toggle state
  scale: 1.0,           // stored as float 0.5 - 1.0
  duration: 0.5,        // seconds, float 0.5 - 3.0
  limitMaxSide: false,
  maxSide: 2048,
  lang: 'zh-TW'
};

// Deep merge defaults (simple version for flat object)
function applyDefaults(items) {
  const merged = { ...DEFAULT_SETTINGS, ...items };
  // Ensure we don't accidentally keep explicit undefined values if any
  for (const key in DEFAULT_SETTINGS) {
    if (merged[key] === undefined) {
      merged[key] = DEFAULT_SETTINGS[key];
    }
  }
  return merged;
}

/**
 * Retrieves settings from storage, applying defaults.
 * @returns {Promise<Object>}
 */
export async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (items) => {
      const settings = applyDefaults(items);
      console.log(`${LOG_PREFIX} getSettings`, settings);
      resolve(settings);
    });
  });
}

/**
 * Updates settings (merge).
 * @param {Object} partialSettings
 * @returns {Promise<void>}
 */
export async function setSettings(partialSettings) {
  return new Promise((resolve) => {
    console.log(`${LOG_PREFIX} setSettings`, partialSettings);
    chrome.storage.local.set(partialSettings, () => {
      if (chrome.runtime.lastError) {
        console.error(`${LOG_PREFIX} setSettings Error:`, chrome.runtime.lastError);
      }
      resolve();
    });
  });
}

/**
 * Subscribes to settings changes.
 * @param {Function} callback - called with full merged new settings object
 */
export function subscribeSettings(callback) {
  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local') {
      console.log(`${LOG_PREFIX} Settings changed`, changes);
      // We re-fetch full settings to ensure we have a consistent state with defaults
      // Optimization: we could just merge `changes` but `getSettings` is safer for ensuring defaults.
      getSettings().then(settings => {
        callback(settings);
      });
    }
  });
}
