import { getSettings, setSettings, subscribeSettings, DEFAULT_SETTINGS } from './shared/storage.js';
import { initI18n, applyTranslations, setLocalLanguage, t, SUPPORTED_LANGS, LANG_NAMES } from './shared/i18n.js';

// Elements
const views = {
    main: document.getElementById('view-main'),
    lang: document.getElementById('view-lang'),
    settings: document.getElementById('view-settings')
};

const ui = {
    // Main
    globalToggle: document.getElementById('global-toggle'),
    statusLabel: document.getElementById('status-label'),
    btnOpenLang: document.getElementById('btn-open-lang'),
    btnOpenSettings: document.getElementById('btn-open-settings'),

    // Lang
    langList: document.getElementById('lang-list'),

    // Settings
    scaleSlider: document.getElementById('scale-slider'),
    scaleVal: document.getElementById('scale-val'),
    resetScale: document.getElementById('reset-scale'),

    durationSlider: document.getElementById('duration-slider'),
    durationVal: document.getElementById('duration-val'),
    resetDuration: document.getElementById('reset-duration'),

    limitToggle: document.getElementById('limit-toggle'),
    resetLimit: document.getElementById('reset-limit'),
    maxSideContainer: document.getElementById('max-side-container'),
    maxSideSelect: document.getElementById('max-side-select'),
    btnReportIssue: document.getElementById('btn-report-issue')
};

async function init() {


    await initI18n();
    applyTranslations();

    const settings = await getSettings();
    updateUI(settings);
    renderLangList(settings.lang);

    // Navigation Handlers
    ui.btnOpenLang.addEventListener('click', () => switchView('lang'));
    ui.btnOpenSettings.addEventListener('click', (e) => {
        e.preventDefault();
        switchView('settings');
    });

    document.querySelectorAll('.back-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const target = e.target.closest('.back-btn').dataset.target;
            switchView(target || 'main'); // Default to main if undefined but it should be view-main
        });
    });

    // --- Main Actions ---
    ui.globalToggle.addEventListener('change', async (e) => {
        const enabled = e.target.checked;
        await setSettings({ enabled });
        updateStatusLabel(enabled);
    });

    // --- Settings Actions ---
    ui.scaleSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        ui.scaleVal.textContent = `${val}%`;
        setSettings({ scale: parseFloat((val / 100).toFixed(2)) });
    });

    ui.durationSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        ui.durationVal.textContent = `${val}${t('seconds')}`;
        setSettings({ duration: val });
    });

    ui.limitToggle.addEventListener('change', (e) => {
        const checked = e.target.checked;
        // Don't modify UI directly here, let updateUI handle it via setSettings promise or subscription
        // But for responsiveness, we can toggle local state if needed. Stick to setSettings.
        setSettings({ limitMaxSide: checked });
    });

    ui.maxSideSelect.addEventListener('change', (e) => {
        const val = parseInt(e.target.value, 10);
        setSettings({ maxSide: val });
    });

    // --- Reset Actions ---
    ui.resetScale.addEventListener('click', () => {
        setSettings({ scale: DEFAULT_SETTINGS.scale });
    });

    ui.resetDuration.addEventListener('click', () => {
        setSettings({ duration: DEFAULT_SETTINGS.duration });
    });

    ui.resetLimit.addEventListener('click', () => {
        setSettings({
            limitMaxSide: DEFAULT_SETTINGS.limitMaxSide,
            maxSide: DEFAULT_SETTINGS.maxSide
        });
    });

    // --- Report Issue ---
    // Placeholder URL - User will replace this.
    const REPORT_URL = 'https://forms.gle/LxUJD7hMLxwJUQ2u7';
    if (ui.btnReportIssue) {
        ui.btnReportIssue.addEventListener('click', (e) => {
            e.preventDefault();
            chrome.tabs.create({ url: REPORT_URL });
        });
    }

    // Subscription
    subscribeSettings((newSettings) => {
        setLocalLanguage(newSettings.lang);
        applyTranslations();
        updateUI(newSettings);
        renderLangList(newSettings.lang); // Refresh selection highlight
    });
}

// Navigation Logic
function switchView(viewName) {
    // Hide all
    Object.values(views).forEach(el => {
        el.classList.remove('active');
        // small timeout to allow display:none to take effect if we were doing fancy transitions, 
        // but here we just rely on CSS .active overriding display:none
    });

    // Show target
    const targetId = viewName.startsWith('view-') ? viewName : `view-${viewName}`;
    const target = document.getElementById(targetId);
    if (target) {
        target.classList.add('active');
    }
}

// UI Update Logic
function updateUI(settings) {
    // Main
    ui.globalToggle.checked = settings.enabled;
    updateStatusLabel(settings.enabled);

    // Settings Values
    const scalePercent = Math.round(settings.scale * 100);
    ui.scaleSlider.value = scalePercent;
    ui.scaleVal.textContent = `${scalePercent}%`;

    ui.durationSlider.value = settings.duration;
    ui.durationVal.textContent = `${settings.duration}${t('seconds')}`;

    ui.limitToggle.checked = settings.limitMaxSide;
    ui.maxSideContainer.style.display = settings.limitMaxSide ? 'block' : 'none';
    ui.maxSideSelect.value = settings.maxSide;

    // Reset Button Visibility
    ui.resetScale.style.display =
        (settings.scale !== DEFAULT_SETTINGS.scale) ? 'inline-block' : 'none';

    ui.resetDuration.style.display =
        (settings.duration !== DEFAULT_SETTINGS.duration) ? 'inline-block' : 'none';

    // For limit, strictly checking limitMaxSide or maxSide changes vs default
    // Default: limit=false, max=2048.
    // If limit is true OR (limit is false but max changed? technically if limit false, max doesn't matter, but simpler to check exact match)
    // Let's check both for cleaner reset to "factory state"
    const isLimitChanged = (settings.limitMaxSide !== DEFAULT_SETTINGS.limitMaxSide) ||
        (settings.maxSide !== DEFAULT_SETTINGS.maxSide);
    ui.resetLimit.style.display = isLimitChanged ? 'inline-block' : 'none';
}

function updateStatusLabel(enabled) {
    ui.statusLabel.textContent = enabled ? t('enabled') : t('disabled');
}

// Language List Logic
function renderLangList(currentLang) {
    ui.langList.innerHTML = '';
    SUPPORTED_LANGS.forEach(langCode => {
        const item = document.createElement('div');
        item.className = `lang-item ${langCode === currentLang ? 'selected' : ''}`;
        item.textContent = LANG_NAMES[langCode] || langCode;

        item.addEventListener('click', async () => {
            if (langCode !== currentLang) {
                await setSettings({ lang: langCode }); // This will trigger subscription -> updateUI -> re-render list
            }
            switchView('main');
        });

        ui.langList.appendChild(item);
    });
}

document.addEventListener('DOMContentLoaded', init);
