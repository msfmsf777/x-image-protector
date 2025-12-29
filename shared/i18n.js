/**
 * Anti-AI-X i18n Module
 * Custom runtime internationalization.
 */

import { getSettings, setSettings } from './storage.js';

const DICTIONARIES = {
    'zh-TW': {
        appName: 'X 圖片保護器',
        appDesc: '將圖片轉換為短影片以防止 Grok AI 編輯',
        enabled: '已啟用',
        disabled: '已停用',
        settings: '設定',
        scale: '縮放比例',
        duration: '處理時長',
        limitMaxSide: '限制長邊',
        limitMaxSideDesc: '將圖片縮小至指定尺寸',
        devTitle: '開發者: AntiGravity',
        donate: '贊助',
        seconds: '秒',
        globalToggleLabel: 'x.com 防 AI 模式',
        selectLanguage: '選擇語言',
        back: '返回',
        reset: '重置',
        tipScale: '調整圖片縮放比例 (50% - 100%)',
        tipDuration: '處理每一張圖片的持續時間 (秒)',
        tipLimit: '如果圖片大於指定像素，將其縮小以加快處理速度 (自動限制上限為 4K)',
        clickToConvert: '圖片（防AI模式）',
        processingComplete: '處理完成',
        converting: '轉換中',
        initializing: '初始化中...',
        processing: '處理中...',
        error: '錯誤',
        errormax: '最多只能選擇 4 個媒體檔案'
    },
    'en': {
        appName: 'X Image Protector',
        appDesc: 'Convert images to short videos to prevent Grok AI editing',
        enabled: 'Enabled',
        disabled: 'Disabled',
        settings: 'Settings',
        scale: 'Scale',
        duration: 'Duration',
        limitMaxSide: 'Limit Max Side',
        limitMaxSideDesc: 'Resize image to specific max dimension',
        devTitle: 'Developer: AntiGravity',
        donate: 'Donate',
        seconds: 's',
        globalToggleLabel: 'x.com Anti-AI Mode',
        selectLanguage: 'Select Language',
        back: 'Back',
        reset: 'Reset',
        tipScale: 'Adjust image scaling percentage (50% - 100%)',
        tipDuration: 'Duration for processing each image (seconds)',
        tipLimit: 'Downscale image if larger than specific pixel size for speed (Auto-capped at 4K)',
        clickToConvert: 'Images (Anti-AI Mode)',
        processingComplete: 'Processing Complete',
        converting: 'Converting',
        initializing: 'Initializing...',
        processing: 'Processing...',
        error: 'Error',
        errormax: 'Max 4 media files allowed'
    }
};

export const SUPPORTED_LANGS = ['zh-TW', 'en'];

export const LANG_NAMES = {
    'zh-TW': '繁體中文',
    'en': 'English'
};

let currentLang = 'zh-TW';

// Initialize language from settings
export async function initI18n() {
    const settings = await getSettings();
    if (SUPPORTED_LANGS.includes(settings.lang)) {
        currentLang = settings.lang;
    }
    console.log(`[AntiAI-X] i18n init: ${currentLang}`);
}

/**
 * Translates a key. Fallback to en, then key itself.
 * @param {string} key
 * @returns {string}
 */
export function t(key) {
    const dict = DICTIONARIES[currentLang] || DICTIONARIES['en'];
    return dict[key] || DICTIONARIES['en'][key] || key;
}

/**
 * Apply translations to DOM elements with data-i18n attribute.
 * Updates textContent or attributes (e.g., [placeholder]key).
 * @param {HTMLElement} root
 */
export function applyTranslations(root = document) {
    const elements = root.querySelectorAll('[data-i18n]');
    elements.forEach(el => {
        const key = el.dataset.i18n;
        if (key) {
            el.textContent = t(key);
        }
    });

    // Handle attributes if needed (simple version: data-i18n-attr="placeholder:key")
    const attrElements = root.querySelectorAll('[data-i18n-attr]');
    attrElements.forEach(el => {
        const attrMap = el.dataset.i18nAttr.split(';');
        attrMap.forEach(mapping => {
            const [attr, key] = mapping.split(':');
            if (attr && key) {
                el.setAttribute(attr.trim(), t(key.trim()));
            }
        });
    });
}

/**
 * Cycles to the next language and saves to storage.
 * @returns {Promise<string>} new language code
 */
export async function toggleLanguage() {
    const currentIndex = SUPPORTED_LANGS.indexOf(currentLang);
    const nextIndex = (currentIndex + 1) % SUPPORTED_LANGS.length;
    currentLang = SUPPORTED_LANGS[nextIndex];

    await setSettings({ lang: currentLang });
    console.log(`[AntiAI-X] Language switched to: ${currentLang}`);
    return currentLang;
}

/**
 * Updates internal language state without saving (used when storage changes externally).
 * @param {string} lang 
 */
export function setLocalLanguage(lang) {
    if (SUPPORTED_LANGS.includes(lang)) {
        currentLang = lang;
    }
}
