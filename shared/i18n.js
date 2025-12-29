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
        devTitle: '開發者: @msfmsf777',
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
        errormax: '最多只能選擇 4 個媒體檔案',
        reportIssue: '回報問題'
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
        devTitle: 'Developer: @msfmsf777',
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
        error: 'Error',
        errormax: 'Max 4 media files allowed',
        reportIssue: 'Report Issue'
    },
    'zh-CN': {
        appName: 'X 图片保护器',
        appDesc: '将图片转换为短视频以防止 Grok AI 编辑',
        enabled: '已启用',
        disabled: '已禁用',
        settings: '设置',
        scale: '缩放比例',
        duration: '处理时长',
        limitMaxSide: '限制长边',
        limitMaxSideDesc: '将图片缩小至指定尺寸',
        devTitle: '开发者: @msfmsf777',
        donate: '捐赠',
        seconds: '秒',
        globalToggleLabel: 'x.com 防 AI 模式',
        selectLanguage: '选择语言',
        back: '返回',
        reset: '重置',
        tipScale: '调整图片缩放比例 (50% - 100%)',
        tipDuration: '处理每一张图片的持续时间 (秒)',
        tipLimit: '如果图片大于指定像素，将其缩小以加快处理速度 (自动限制上限为 4K)',
        clickToConvert: '图片（防AI模式）',
        processingComplete: '处理完成',
        converting: '转换中',
        initializing: '初始化中...',
        processing: '处理中...',
        error: '错误',
        error: '错误',
        errormax: '最多只能选择 4 个媒体文件',
        reportIssue: '反馈问题'
    },
    'ja': {
        appName: 'X 画像保護ツール',
        appDesc: '画像がGrok AIに編集されないように短い動画に変換します',
        enabled: '有効',
        disabled: '無効',
        settings: '設定',
        scale: 'スケール',
        duration: '処理時間',
        limitMaxSide: '長辺を制限',
        limitMaxSideDesc: '指定したサイズに縮小',
        devTitle: '開発者: @msfmsf777',
        donate: '寄付',
        seconds: '秒',
        globalToggleLabel: 'x.com AI防止モード',
        selectLanguage: '言語を選択',
        back: '戻る',
        reset: 'リセット',
        tipScale: '画像のスケール率を調整 (50% - 100%)',
        tipDuration: '各画像の処理時間 (秒)',
        tipLimit: '指定したピクセルより大きい場合、速度向上のために縮小します (4K上限)',
        clickToConvert: '画像 (AI防止モード)',
        processingComplete: '処理完了',
        converting: '変換中',
        initializing: '初期化中...',
        processing: '処理中...',
        error: 'エラー',
        error: 'エラー',
        errormax: '最大4つのメディアを選択可能',
        reportIssue: '問題を報告'
    },
    'ko': {
        appName: 'X 이미지 보호기',
        appDesc: 'Grok AI가 편집하지 못하도록 이미지를 짧은 동영상으로 변환합니다',
        enabled: '활성화됨',
        disabled: '비활성화됨',
        settings: '설정',
        scale: '비율',
        duration: '처리 시간',
        limitMaxSide: '긴 변 제한',
        limitMaxSideDesc: '이미지를 지정된 크기로 축소',
        devTitle: '개발자: @msfmsf777',
        donate: '후원',
        seconds: '초',
        globalToggleLabel: 'x.com AI 방지 모드',
        selectLanguage: '언어 선택',
        back: '뒤로',
        reset: '초기화',
        tipScale: '이미지 비율 조정 (50% - 100%)',
        tipDuration: '각 이미지 처리 시간 (초)',
        tipLimit: '이미지가 지정된 픽셀보다 크면 처리 속도를 위해 축소 (자동 4K 제한)',
        clickToConvert: '이미지 (AI 방지 모드)',
        processingComplete: '처리 완료',
        converting: '변환 중',
        initializing: '초기화 중...',
        processing: '처리 중...',
        error: '오류',
        error: '오류',
        errormax: '최대 4개의 미디어 파일 선택 가능',
        reportIssue: '문제 신고'
    }
};

export const SUPPORTED_LANGS = ['en', 'zh-TW', 'zh-CN', 'ja', 'ko'];

export const LANG_NAMES = {
    'en': '🇺🇸 English',
    'zh-TW': '🇹🇼 繁體中文',
    'zh-CN': '🇨🇳 简体中文',
    'ja': '🇯🇵 日本語',
    'ko': '🇰🇷 한국어'
};

let currentLang = 'zh-TW';

// Initialize language from settings
export async function initI18n() {
    const settings = await getSettings();
    if (SUPPORTED_LANGS.includes(settings.lang)) {
        currentLang = settings.lang;
    }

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
