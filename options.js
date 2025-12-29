import { getSettings, setSettings, subscribeSettings, DEFAULT_SETTINGS } from './shared/storage.js';
import { initI18n, applyTranslations, setLocalLanguage, t } from './shared/i18n.js';

const ui = {
    scaleSlider: document.getElementById('scale-slider'),
    scaleVal: document.getElementById('scale-val'),
    resetScale: document.getElementById('reset-scale'),

    durationSlider: document.getElementById('duration-slider'),
    durationVal: document.getElementById('duration-val'),
    resetDuration: document.getElementById('reset-duration'),

    limitToggle: document.getElementById('limit-toggle'),
    resetLimit: document.getElementById('reset-limit'),
    maxSideContainer: document.getElementById('max-side-container'),
    maxSideContainer: document.getElementById('max-side-container'),
    maxSideSelect: document.getElementById('max-side-select'),
    btnReportIssue: document.getElementById('btn-report-issue')
};

async function init() {


    await initI18n();
    applyTranslations();

    const settings = await getSettings();
    updateUI(settings);

    // Event Listeners for Live Saving

    // Scale
    ui.scaleSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        ui.scaleVal.textContent = `${val}%`;
        setSettings({ scale: parseFloat((val / 100).toFixed(2)) });
    });

    // Duration
    ui.durationSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        ui.durationVal.textContent = `${val}${t('seconds')}`;
        setSettings({ duration: val });
    });

    // Limit Toggle
    ui.limitToggle.addEventListener('change', (e) => {
        const checked = e.target.checked;
        // UI update handled by subscription
        setSettings({ limitMaxSide: checked });
    });

    // Max Side Select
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
    const REPORT_URL = 'https://forms.gle/LxUJD7hMLxwJUQ2u7';
    if (ui.btnReportIssue) {
        ui.btnReportIssue.addEventListener('click', (e) => {
            e.preventDefault();
            chrome.tabs.create({ url: REPORT_URL });
        });
    }

    // Listener for external changes
    subscribeSettings((newSettings) => {
        setLocalLanguage(newSettings.lang);
        applyTranslations();
        updateUI(newSettings);
    });
}

function updateUI(settings) {
    // Scale
    const scalePercent = Math.round(settings.scale * 100);
    ui.scaleSlider.value = scalePercent;
    ui.scaleVal.textContent = `${scalePercent}%`;

    // Duration
    ui.durationSlider.value = settings.duration;
    ui.durationVal.textContent = `${settings.duration}${t('seconds')}`;

    // Limit Max Side
    ui.limitToggle.checked = settings.limitMaxSide;
    ui.maxSideContainer.style.display = settings.limitMaxSide ? 'block' : 'none';
    ui.maxSideSelect.value = settings.maxSide;

    // Reset Button Visibility
    ui.resetScale.style.display =
        (settings.scale !== DEFAULT_SETTINGS.scale) ? 'inline-block' : 'none';

    ui.resetDuration.style.display =
        (settings.duration !== DEFAULT_SETTINGS.duration) ? 'inline-block' : 'none';

    const isLimitChanged = (settings.limitMaxSide !== DEFAULT_SETTINGS.limitMaxSide) ||
        (settings.maxSide !== DEFAULT_SETTINGS.maxSide);
    ui.resetLimit.style.display = isLimitChanged ? 'inline-block' : 'none';
}

document.addEventListener('DOMContentLoaded', init);
