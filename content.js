/**
 * Anti-AI-X Content Script
 * Phase 2: Composer UI Injection & State Management
 */

(async () => {
  const srcStorage = chrome.runtime.getURL('shared/storage.js');
  const srcI18n = chrome.runtime.getURL('shared/i18n.js');

  const LOGO_SVG = `data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgdmlld0JveD0iMCAwIDEyOCAxMjgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjEyOCIgaGVpZ2h0PSIxMjgiIHJ4PSIyMCIgZmlsbD0iIzQyODVmNCIvPjxwYXRoIGQ9Ik02NCAyMEwyMCA0MFY3MEMyMCA5NSA2NCAxMTAgNjQgMTEwQzY0IDExMCAxMDggOTUgMTA4IDcwVjQwTDY0IDIwWiIgZmlsbD0id2hpdGUiLz48dGV4dCB4PSI2NCIgeT0iODUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSI2MCIgZmlsbD0iIzQyODVmNCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+WDwvdGV4dD48L3N2Zz4=`;

  const { getSettings, setSettings, subscribeSettings, DEFAULT_SETTINGS } = await import(srcStorage);
  const { initI18n, t } = await import(srcI18n);

  const LOG_PREFIX = '[AntiAI-X]';
  const TESTID_SELECTOR = '[data-testid="tweetButtonInline"], [data-testid="tweetButton"]';

  const STYLES = `
      .anti-ai-toolbar-host {
        display: inline-flex;
        align-items: center;
        margin-right: 12px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        color: #0f1419;
      }

      .anti-ai-container {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(255,255,255, 0.85);
        backdrop-filter: blur(4px);
        padding: 3px 6px;
        border-radius: 999px;
        border: 1px solid rgba(0,0,0,0.1);
        height: 24px;
      }
      @media (prefers-color-scheme: dark) {
        .anti-ai-toolbar-host { color: #e7e9ea; }
        .anti-ai-container { background: rgba(21,32,43, 0.85); border-color: rgba(255,255,255,0.2); }
      }
  
      /* Toggle Switch */
      .switch {
        position: relative;
        display: flex;
        align-items: center;
        width: 28px;
        height: 16px;
        margin: 0;
      }
      .switch input { opacity: 0; width: 0; height: 0; }
      .slider {
        position: absolute;
        cursor: pointer;
        top: 0; left: 0; right: 0; bottom: 0;
        background-color: #ccc;
        transition: .4s;
        border-radius: 34px;
      }
      .slider:before {
        position: absolute;
        content: "";
        height: 12px;
        width: 12px;
        left: 2px;
        bottom: 2px;
        background-color: white;
        transition: .4s;
        border-radius: 50%;
        background-image: url('${LOGO_SVG}');
        background-size: cover;
      }
      input:checked + .slider { background-color: #1d9bf0; }
      input:checked + .slider:before { transform: translateX(12px); }
  
      /* Settings Button */
      .settings-btn {
        background: none;
        border: none;
        cursor: pointer;
        font-size: 14px;
        padding: 0;
        margin: 0;
        opacity: 0.6;
        transition: opacity 0.2s;
        display: flex;
        align-items: center;
        justify-content: center;
        height: 16px; 
        line-height: 1;
      }
      .settings-btn:hover { opacity: 1; }
  
      /* Dropdown - Positioning handled by classes */
      .dropdown {
        position: absolute;
        right: 0;
        width: 180px;
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 14px rgba(0,0,0,0.2);
        padding: 10px;
        z-index: 9999;
        display: none;
        flex-direction: column;
        gap: 8px;
        border: 1px solid #eee;
        color: #0f1419;
        font-size: 12px;
        text-align: left;
      }
      
      .dropdown.pos-up { bottom: 140%; top: auto; }
      .dropdown.pos-down { top: 140%; bottom: auto; }

      @media (prefers-color-scheme: dark) {
        .dropdown {
           background: #000;
           border-color: #333;
           color: #e7e9ea;
        }
      }

      .dropdown.visible { display: flex; }
      
      .row { display: flex; flex-direction: column; gap: 4px; }
      .label-row { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 11px; }

      .label-left { display: flex; align-items: center; gap: 4px; }
      .label-right { display: flex; align-items: center; gap: 6px; }

      .val { color: #1d9bf0; }
      
      input[type=range] { width: 100%; margin: 4px 0 0 0; cursor: pointer; }
      select { width: 100%; padding: 4px; border: 1px solid #ddd; border-radius: 4px; background: transparent; color: inherit; }
      
      .limit-row { flex-direction: row; justify-content: space-between; align-items: center; }
      .limit-label { font-size: 11px; font-weight: 700; display: flex; align-items: center; gap: 6px; }

      /* Tooltip */
      .tooltip {
        position: relative;
        display: inline-flex;
        align-items: center;
        margin-left: 2px;
      }
      .info-icon {
        width: 12px;
        height: 12px;
        background-color: #ccc;
        color: white;
        border-radius: 50%;
        font-size: 9px;
        font-weight: bold;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: help;
        font-family: serif;
      }
      .tooltip .tooltip-text {
        visibility: hidden;
        width: 150px;
        background-color: #555;
        color: #fff;
        text-align: center;
        border-radius: 6px;
        padding: 6px;
        position: absolute;
        z-index: 10;
        bottom: 135%; 
        left: 50%;
        margin-left: -75px;
        opacity: 0;
        transition: opacity 0.2s;
        font-size: 10px;
        font-weight: normal;
        pointer-events: none;
      }
      .tooltip .tooltip-text::after {
        content: "";
        position: absolute;
        top: 100%;
        left: 50%;
        margin-left: -4px;
        border-width: 4px;
        border-style: solid;
        border-color: #555 transparent transparent transparent;
      }
      .tooltip:hover .tooltip-text {
        visibility: visible;
        opacity: 1;
      }

      /* Reset Button */
      .reset-btn {
        font-size: 9px;
        color: #888;
        background: none;
        border: 1px solid #ddd;
        border-radius: 3px;
        padding: 1px 4px;
        cursor: pointer;
        display: none; 
      }
      .reset-btn:hover {
        background: #eee;
        color: #555;
      }
    `;

  // --- State Manager (Modified to use persistent global toolbarEnabled) ---
  class StateMgr {
    constructor() {
      this.globalEnabled = true;
      this.toolbarEnabled = true; // Use persistent setting instead of session
      this.settings = { ...DEFAULT_SETTINGS };
    }

    async init() {
      const s = await getSettings();
      this.settings = s;
      this.globalEnabled = s.enabled;
      this.toolbarEnabled = s.toolbarEnabled;
    }

    setToolbarEnabled(val) {
      this.toolbarEnabled = val;
      // Persist to sync storage
      setSettings({ toolbarEnabled: val });
      console.log(`${LOG_PREFIX} Toolbar Enabled:`, val);
    }

    updateSettings(newSettings) {
      this.settings = { ...this.settings, ...newSettings };
      if (newSettings.enabled !== undefined) {
        this.globalEnabled = newSettings.enabled;
      }
      // Update local state if storage changed (e.g. from another tab)
      if (newSettings.toolbarEnabled !== undefined) {
        this.toolbarEnabled = newSettings.toolbarEnabled;
      }
    }
  }

  const state = new StateMgr();

  // --- UI Factory ---
  function createAntiAiToolbar() {
    const host = document.createElement('div');
    host.classList.add('anti-ai-toolbar-host');
    host.dataset.antiAiToolbar = "true";

    const shadow = host.attachShadow({ mode: 'open' });

    const render = () => {
      const { scale, duration, limitMaxSide, maxSide } = state.settings;

      // Note: toolbarEnabled state is now used for the toggle

      shadow.innerHTML = `
        <style>${STYLES}</style>
        <div class="anti-ai-container">
          <div class="toggle-wrapper" title="${t('globalToggleLabel')}">
            <label class="switch">
              <input type="checkbox" id="tab-toggle" ${state.toolbarEnabled ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
          
          <button class="settings-btn" id="settings-trigger" title="${t('settings')}">⚙️</button>

          <div class="dropdown" id="dropdown">
            <div class="row">
              <div class="label-row">
                <div class="label-left">
                    <span id="lbl-scale">${t('scale')}</span>
                    <div class="tooltip">
                        <span class="info-icon">i</span>
                        <span class="tooltip-text" id="tip-scale"></span>
                    </div>
                </div>
                <div class="label-right">
                    <button class="reset-btn" id="reset-scale">${t('reset')}</button>
                    <span class="val" id="val-scale"></span>
                </div>
              </div>
              <input type="range" id="inp-scale" min="50" max="100">
            </div>

            <div class="row">
              <div class="label-row">
                <div class="label-left">
                    <span id="lbl-duration">${t('duration')}</span>
                    <div class="tooltip">
                        <span class="info-icon">i</span>
                        <span class="tooltip-text" id="tip-duration"></span>
                    </div>
                </div>
                <div class="label-right">
                    <button class="reset-btn" id="reset-duration">${t('reset')}</button>
                    <span class="val" id="val-duration"></span>
                </div>
              </div>
              <input type="range" id="inp-duration" min="0.5" max="3.0" step="0.1">
            </div>

            <div class="row limit-row">
              <div class="limit-label">
                <div class="label-left">
                    <input type="checkbox" id="inp-limit-toggle">
                    <span id="lbl-limit">${t('limitMaxSide')}</span>
                    <div class="tooltip">
                        <span class="info-icon">i</span>
                        <span class="tooltip-text" id="tip-limit"></span>
                    </div>
                </div>
                <button class="reset-btn" id="reset-limit">${t('reset')}</button>
              </div>
            </div>
            
            <div class="row" id="limit-select-row" style="display: none">
              <select id="inp-max-side">
                <option value="2048">2048px</option>
                <option value="1440">1440px</option>
                <option value="1080">1080px</option>
              </select>
            </div>
          </div>
        </div>
      `;
      bindEvents();
      updateValues();
    };

    const bindEvents = () => {
      const get = (id) => shadow.getElementById(id);
      const drop = get('dropdown');

      // Updates persistent toolbarEnabled setting
      get('tab-toggle').addEventListener('change', (e) => state.setToolbarEnabled(e.target.checked));

      get('settings-trigger').addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const rect = host.getBoundingClientRect();
        const spaceAbove = rect.top;
        const spaceBelow = window.innerHeight - rect.bottom;

        drop.classList.remove('pos-up', 'pos-down');

        if (spaceAbove > spaceBelow) {
          drop.classList.add('pos-up');
        } else {
          drop.classList.add('pos-down');
        }

        drop.classList.toggle('visible');
      });

      const stop = (e) => e.stopPropagation();
      drop.addEventListener('click', stop);
      drop.addEventListener('mousedown', stop);
      drop.addEventListener('mouseup', stop);

      get('inp-scale').addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        get('val-scale').textContent = val + '%';
        setSettings({ scale: parseFloat((val / 100).toFixed(2)) });
      });

      get('inp-duration').addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        get('val-duration').textContent = val + 's';
        setSettings({ duration: val });
      });

      get('inp-limit-toggle').addEventListener('change', (e) => {
        const checked = e.target.checked;
        get('limit-select-row').style.display = checked ? 'flex' : 'none';
        setSettings({ limitMaxSide: checked });
      });

      get('inp-max-side').addEventListener('change', (e) => {
        setSettings({ maxSide: parseInt(e.target.value) });
      });

      get('reset-scale').addEventListener('click', () => {
        setSettings({ scale: DEFAULT_SETTINGS.scale });
      });
      get('reset-duration').addEventListener('click', () => {
        setSettings({ duration: DEFAULT_SETTINGS.duration });
      });
      get('reset-limit').addEventListener('click', () => {
        setSettings({
          limitMaxSide: DEFAULT_SETTINGS.limitMaxSide,
          maxSide: DEFAULT_SETTINGS.maxSide
        });
      });
    };

    const updateValues = () => {
      const { scale, duration, limitMaxSide, maxSide } = state.settings;
      const get = (id) => shadow.getElementById(id);
      if (!get('inp-scale')) return;

      const active = shadow.activeElement;

      if (active !== get('inp-scale')) {
        get('inp-scale').value = Math.round(scale * 100);
      }
      get('val-scale').textContent = Math.round(scale * 100) + '%';

      if (active !== get('inp-duration')) {
        get('inp-duration').value = duration;
      }
      get('val-duration').textContent = duration + 's';

      get('inp-limit-toggle').checked = limitMaxSide;
      get('limit-select-row').style.display = limitMaxSide ? 'flex' : 'none';

      get('inp-max-side').value = maxSide;
      // Update persistent state to UI
      get('tab-toggle').checked = state.toolbarEnabled;

      // i18n
      get('lbl-scale').textContent = t('scale');
      get('lbl-duration').textContent = t('duration');
      get('lbl-limit').textContent = t('limitMaxSide');

      get('tip-scale').textContent = t('tipScale');
      get('tip-duration').textContent = t('tipDuration');
      get('tip-limit').textContent = t('tipLimit');

      get('reset-scale').textContent = t('reset');
      get('reset-duration').textContent = t('reset');
      get('reset-limit').textContent = t('reset');

      get('reset-scale').style.display = (scale !== DEFAULT_SETTINGS.scale) ? 'inline-block' : 'none';
      get('reset-duration').style.display = (duration !== DEFAULT_SETTINGS.duration) ? 'inline-block' : 'none';

      const isLimitChanged = (limitMaxSide !== DEFAULT_SETTINGS.limitMaxSide) || (maxSide !== DEFAULT_SETTINGS.maxSide);
      get('reset-limit').style.display = isLimitChanged ? 'inline-block' : 'none';

      get('settings-trigger').title = t('settings');
      shadow.querySelector('.toggle-wrapper').title = t('globalToggleLabel');
    };

    host.updateLabels = () => {
      updateValues();
    };

    render();
    return host;
  }

  // Global listener: Close all dropdowns
  document.addEventListener('click', (e) => {
    const clickedHost = e.target.closest ? e.target.closest('[data-anti-ai-toolbar]') : null;

    document.querySelectorAll('[data-anti-ai-toolbar]').forEach(host => {
      if (host === clickedHost) return;

      if (host.shadowRoot) {
        const drop = host.shadowRoot.getElementById('dropdown');
        if (drop && drop.classList.contains('visible')) {
          drop.classList.remove('visible');
        }
      }
    });
  });

  // Global Focus Tracking
  document.addEventListener('focusin', (e) => {
    if (!state.globalEnabled) return;
    const target = e.target;
    const composerBtn = findComposerBtnForInput(target);
    if (composerBtn) {
      injectSingleton(composerBtn);
    }
  }, true);

  function findComposerBtnForInput(target) {
    const container = target.closest('[data-testid="playstation_composer"], [class*="DraftEditor"]')?.parentElement?.parentElement;
    if (container) {
      return container.querySelector(TESTID_SELECTOR);
    }
    return null;
  }

  // --- Composer Observer ---
  class ComposerObserver {
    constructor() {
      this.observer = new MutationObserver(this.handleMutations.bind(this));
    }

    start() {
      console.log(`${LOG_PREFIX} Observer started`);
      this.observer.observe(document.body, { childList: true, subtree: true });
      this.scanAll();
    }

    stop() {
      this.observer.disconnect();
    }

    handleMutations(mutations) {
      if (!state.globalEnabled) return;

      for (const m of mutations) {
        if (m.addedNodes.length) {
          this.scanNode(m.target);
        }
      }
    }

    scanAll() {
      document.querySelectorAll(TESTID_SELECTOR).forEach(btn => this.inject(btn));
    }

    scanNode(node) {
      if (node.nodeType !== 1) return;
      if (node.dataset && node.dataset.antiAiToolbar) return;

      const btns = node.querySelectorAll ? node.querySelectorAll(TESTID_SELECTOR) : [];
      btns.forEach(btn => this.inject(btn));
    }

    inject(btn) {
      injectSingleton(btn);
    }

    clearAll() {
      document.querySelectorAll('[data-anti-ai-toolbar]').forEach(el => el.remove());
    }
  }

  function injectSingleton(btn) {
    const container = btn.parentElement;
    if (!container) return;

    let existing = null;
    const check = container.querySelector('[data-anti-ai-toolbar]');
    if (check) existing = check;

    document.querySelectorAll('[data-anti-ai-toolbar]').forEach(el => {
      if (el !== existing) {
        el.remove();
      }
    });

    if (!existing) {
      const ui = createAntiAiToolbar();
      container.insertBefore(ui, btn);
    }
  }

  // --- Initialization ---
  try {
    // Start init
    await state.init();
    await initI18n();

    const observer = new ComposerObserver();

    if (state.globalEnabled) {
      observer.start();
    }

    subscribeSettings((newSettings) => {
      const wasEnabled = state.globalEnabled;
      state.updateSettings(newSettings);

      if (state.globalEnabled && !wasEnabled) {
        observer.start();
      } else if (!state.globalEnabled && wasEnabled) {
        observer.stop();
        observer.clearAll();
      }

      document.querySelectorAll('[data-anti-ai-toolbar]').forEach(el => {
        if (el.updateLabels) el.updateLabels();
      });
    });

  } catch (e) {
    console.error(`${LOG_PREFIX} Init error`, e);
  }

})();
