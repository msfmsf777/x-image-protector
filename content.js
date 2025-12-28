/**
 * Anti-AI-X Content Script
 * Phase 3: Shield Icon & Stub Workflow
 */

(async () => {
  const srcStorage = chrome.runtime.getURL('shared/storage.js');
  const srcI18n = chrome.runtime.getURL('shared/i18n.js');

  // Shield Icon SVG - Filled, X Blue style
  const SHIELD_SVG = `
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 1L3 5V11C3 16.55 6.4 21.74 11 23H13C17.6 21.74 21 16.55 21 11V5L12 1Z" fill="currentColor"/>
        <path d="M12 6C13.66 6 15 7.34 15 9C15 10.66 13.66 12 12 12C10.34 12 9 10.66 9 9C9 7.34 10.34 6 12 6ZM12 18C9.33 18 7 16.99 7 15.2C7 13.57 9.33 13 12 13C14.67 13 17 13.57 17 15.2C17 16.99 14.67 18 12 18Z" fill="white"/>
      </svg>
    `;

  const { getSettings, setSettings, subscribeSettings, DEFAULT_SETTINGS } = await import(srcStorage);
  // Added setLocalLanguage to imports
  const { initI18n, t, setLocalLanguage } = await import(srcI18n);

  const LOG_PREFIX = '[AntiAI-X]';
  // Robust selector for all "Post/Reply/Quote" buttons
  const TESTID_SELECTOR = '[data-testid="tweetButtonInline"], [data-testid="tweetButton"]';

  // UI Constants
  const RING_SIZE = 34; // Reduced from 40
  const RING_RADIUS = 15; // Fitting inside 34px
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  const STYLES = `
        .anti-ai-shield-host {
          display: inline-flex;
          align-items: center;
          margin-right: 8px; /* Slightly tighter spacing */
          position: relative;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          z-index: 90; 
        }
  
        .wrapper {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .shield-btn {
          width: ${RING_SIZE}px;
          height: ${RING_SIZE}px;
          border-radius: 50%;
          border: none;
          background: rgba(0, 0, 0, 0);
          color: #1d9bf0; /* Text color for currentColor */
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          transition: transform 0.1s;
          padding: 0;
        }
        .shield-btn:hover {
          transform: scale(1.05);
        }
        .shield-btn:active {
          transform: scale(0.95);
        }
        
        .shield-icon {
          width: 20px;
          height: 20px;
          color: inherit;
          z-index: 2;
          display: flex;
        }
        .shield-icon svg { width: 100%; height: 100%; }
  
        /* Progress Ring */
        .progress-ring {
          position: absolute;
          top: 0;
          left: 0;
          width: ${RING_SIZE}px;
          height: ${RING_SIZE}px;
          transform: rotate(-90deg);
          pointer-events: none;
        }
        .progress-ring__circle {
          transition: stroke-dashoffset 0.3s;
          transform-origin: 50% 50%;
          stroke: #1d9bf0; 
        }
        
        /* Tooltip */
        .tooltip {
            position: absolute;
            background: #000;
            color: #fff;
            padding: 4px 8px;
            font-size: 11px;
            border-radius: 4px;
            bottom: 115%;
            left: 50%;
            transform: translateX(-50%);
            white-space: nowrap;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s;
            z-index: 1000;
            box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        }
        /* Fix: Hover wrapper triggers tooltip opacity */
        .wrapper:hover .tooltip {
            opacity: 1;
        }
        .tooltip::after {
            content: '';
            position: absolute;
            top: 100%;
            left: 50%;
            margin-left: -4px;
            border-width: 4px;
            border-style: solid;
            border-color: #000 transparent transparent transparent;
        }
  
        /* Dark mode adj */
        @media (prefers-color-scheme: dark) {
            .shield-btn { color: #1d9bf0; /* Keep blue even in dark mode for identity */ }
            .tooltip { background: #333; }
            .tooltip::after { border-color: #333 transparent transparent transparent; }
        }
    `;

  // --- State & Queue Classes ---

  class QueueItem {
    constructor(file) {
      this.file = file;
      this.status = 'pending'; // pending, processing, done
    }
  }

  class ComposerShield {
    constructor(hostContainer, composerBtn) {
      this.hostContainer = hostContainer;
      this.composerBtn = composerBtn;
      this.queue = [];
      this.isProcessing = false;
      this.fileInput = null;

      // Settings snapshot for the stub logic
      this.currentSettings = { ...state.settings };

      this.ui = this.buildUI();
      this.updateTooltip(t('clickToConvert'));
    }

    buildUI() {
      const shadow = this.hostContainer.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
            <style>${STYLES}</style>
            <div class="wrapper">
                <button class="shield-btn" id="shield">
                    <div class="shield-icon">${SHIELD_SVG}</div>
                    <svg class="progress-ring" width="${RING_SIZE}" height="${RING_SIZE}">
                        <circle
                            class="progress-ring__circle"
                            stroke-width="2.5"
                            fill="transparent"
                            r="${RING_RADIUS}"
                            cx="${RING_SIZE / 2}"
                            cy="${RING_SIZE / 2}"
                            stroke-dasharray="${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}"
                            stroke-dashoffset="${RING_CIRCUMFERENCE}"
                        />
                    </svg>
                </button>
                <div class="tooltip" id="tooltip"></div>
            </div>
            <!-- Hidden Input -->
            <input type="file" id="file-picker" multiple accept="image/png, image/jpeg, image/jpg, image/webp" style="display: none;" />
        `;

      this.elements = {
        shield: shadow.getElementById('shield'),
        progressCircle: shadow.querySelector('.progress-ring__circle'),
        tooltip: shadow.getElementById('tooltip'),
        filePicker: shadow.getElementById('file-picker')
      };

      // Bind Events
      this.elements.shield.addEventListener('click', () => this.elements.filePicker.click());
      this.elements.filePicker.addEventListener('change', (e) => this.handleFileSelect(e));

      return shadow;
    }

    updateTooltip(text) {
      this.elements.tooltip.textContent = text;
    }

    refreshTooltip() {
      if (!this.isProcessing && this.queue.length === 0) {
        this.updateTooltip(t('clickToConvert'));
      } else if (this.isProcessing) {
        const doneNow = this.queue.filter(i => i.status === 'done').length;
        const totalNum = this.queue.length;
        const currentNum = doneNow + 1; // Approx for "converting X/Y"
        const pct = Math.round((doneNow / totalNum) * 100);
        const cappedPct = pct > 100 ? 100 : pct;

        if (doneNow < totalNum) {
          this.updateTooltip(`${t('converting')} ${doneNow}/${totalNum} (${cappedPct}%)`);
        } else {
          this.updateTooltip(t('processingComplete'));
        }
      }
    }

    setProgress(percent) {
      const offset = RING_CIRCUMFERENCE - (percent / 100) * RING_CIRCUMFERENCE;
      this.elements.progressCircle.style.strokeDashoffset = offset;
    }

    handleFileSelect(e) {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      // Filter images again just in case
      const validFiles = files.filter(f => f.type.startsWith('image/'));
      if (validFiles.length === 0) return;

      console.log(`${LOG_PREFIX} Files selected`, validFiles);

      // Reset input value so same files can be selected again
      this.elements.filePicker.value = '';

      // Add to queue
      validFiles.forEach(f => this.queue.push(new QueueItem(f)));

      this.processQueue();
    }

    async processQueue() {
      if (this.isProcessing) return;
      this.isProcessing = true;

      console.log(`${LOG_PREFIX} Starting queue processing. Total: ${this.queue.length}`);

      let total = this.queue.length;

      while (true) {
        const nextIdx = this.queue.findIndex(item => item.status === 'pending');
        if (nextIdx === -1) break; // All done

        const item = this.queue[nextIdx];
        item.status = 'processing';

        this.refreshTooltip(); // Update to "Converting..."
        // Animate progress for current item? No, user wants total progress ring.
        // We update ring based on "Done" items? Or linear?
        // "reflecting total progress"

        const doneSoFar = this.queue.filter(i => i.status === 'done').length;
        const pctStart = Math.round((doneSoFar / total) * 100);
        this.setProgress(pctStart);

        // Stub Conversion
        console.log(`${LOG_PREFIX} Stub converting: ${item.file.name} with settings`, this.currentSettings);
        await new Promise(r => setTimeout(r, 800)); // slightly faster stub

        // Handoff
        await this.handoffToX(item.file);

        item.status = 'done';

        // Update after done
        const doneAfter = this.queue.filter(i => i.status === 'done').length;
        const pctEnd = Math.round((doneAfter / total) * 100);
        this.setProgress(pctEnd);
        this.refreshTooltip();
      }

      this.isProcessing = false;
      this.updateTooltip(t('processingComplete'));

      // Clear queue after a moment so user sees 100%
      setTimeout(() => {
        if (!this.isProcessing) {
          this.queue = [];
          this.setProgress(0);
          this.updateTooltip(t('clickToConvert'));
        }
      }, 2000);
    }

    async handoffToX(file) {
      // Robust search for X file input relative to the shield (composerBtn)
      // Search strategy: Traverse up the DOM tree from composerBtn and look for fileInput
      // at each level. Prefer the closest one (lowest in tree).

      const findInput = (root) => root.querySelector('input[data-testid="fileInput"]');

      let fileInput = null;
      let current = this.composerBtn.parentElement;
      let attempts = 0;
      const MAX_LEVELS = 7; // Main feed composer might be quite high up

      while (current && attempts < MAX_LEVELS) {
        const input = findInput(current);
        if (input) {
          fileInput = input;
          break;
        }
        current = current.parentElement;
        attempts++;
      }

      if (!fileInput) {
        // Last resort fallback: Check for any open modal/dialog first
        const modal = document.querySelector('[role="dialog"]');
        if (modal) {
          fileInput = findInput(modal);
        }
      }

      if (!fileInput) {
        console.error(`${LOG_PREFIX} Failed to find X input after ${attempts} levels.`);
        return;
      }

      console.log(`${LOG_PREFIX} Handoff: Handing ${file.name} to input found at level ${attempts}`, fileInput);

      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;

      const event = new Event('change', { bubbles: true });
      fileInput.dispatchEvent(event);

      console.log(`${LOG_PREFIX} Handoff complete for ${file.name}`);
    }

    destroy() {
      this.hostContainer.remove();
    }
  }

  // --- State Manager ---
  class StateMgr {
    constructor() {
      this.globalEnabled = true;
      this.settings = { ...DEFAULT_SETTINGS };
    }

    async init() {
      const s = await getSettings();
      this.settings = s;
      this.globalEnabled = s.enabled;
      console.log(`${LOG_PREFIX} Init state. Enabled: ${this.globalEnabled}`);
    }

    updateSettings(newSettings) {
      this.settings = { ...this.settings, ...newSettings };
      if (newSettings.enabled !== undefined) {
        this.globalEnabled = newSettings.enabled;
      }
    }
  }

  const state = new StateMgr();
  const activeShields = new Map(); // Map<HTMLElement(ComposerBtn), ComposerShield>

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

      let shouldScan = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          shouldScan = true; // Simple debounce trigger
          break;
        }
      }
      if (shouldScan) this.scanAll();
    }

    scanAll() {
      // Broad scan for any tweet button
      const btns = document.querySelectorAll(TESTID_SELECTOR);
      btns.forEach(btn => this.inject(btn));
    }

    inject(btn) {
      if (activeShields.has(btn)) return;

      // Validation: Verify this is indeed a composer "Post" button
      // and not some other button stealing the ID (unlikely)

      // Find injection point: parent container
      const container = btn.parentElement;
      if (!container) return;

      // Check if we already have a shield here (via class)
      const existing = container.querySelector('.anti-ai-shield-host');
      if (existing) {
        // We might assume it's set up, but let's be sure we track it.
        // If we don't track it in `activeShields`, we might lose control (garbage collection?)
        // But map uses btn as key.
        return;
      }

      const host = document.createElement('div');
      host.className = 'anti-ai-shield-host';

      const shield = new ComposerShield(host, btn);
      activeShields.set(btn, shield);

      // Insert left of button
      container.insertBefore(host, btn);
      console.log(`${LOG_PREFIX} Injected shield.`);
    }

    clearAll() {
      activeShields.forEach(shield => shield.destroy());
      activeShields.clear();
    }
  }

  // --- Initialization ---
  try {
    await state.init();
    await initI18n();

    const observer = new ComposerObserver();

    if (state.globalEnabled) {
      observer.start();
    }

    subscribeSettings((newSettings) => {
      const wasEnabled = state.globalEnabled;
      state.updateSettings(newSettings);

      // Update local language if changed
      if (newSettings.lang) {
        setLocalLanguage(newSettings.lang);
      }

      // Handle Global Toggle
      if (state.globalEnabled && !wasEnabled) {
        observer.start();
      } else if (!state.globalEnabled && wasEnabled) {
        observer.stop();
        observer.clearAll();
        console.log(`${LOG_PREFIX} Disabled: Shields removed, queue stopped`);
      }

      // Update functionality for all shields (e.g. refresh tooltips in new lang)
      if (state.globalEnabled) {
        activeShields.forEach(shield => {
          shield.refreshTooltip();
        });
      }
    });

  } catch (e) {
    console.error(`${LOG_PREFIX} Init error`, e);
  }

})();
