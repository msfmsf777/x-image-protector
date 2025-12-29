/**
 * Anti-AI-X Content Script
 * Phase 3: Shield Icon & Stub Workflow
 */

(async () => {
  const srcStorage = chrome.runtime.getURL('shared/storage.js');
  const srcI18n = chrome.runtime.getURL('shared/i18n.js');

  // Shield Icon - Fetched from assets
  let SHIELD_SVG = '';

  const { getSettings, setSettings, subscribeSettings, DEFAULT_SETTINGS } = await import(srcStorage);
  // Added setLocalLanguage to imports
  const { initI18n, t, setLocalLanguage } = await import(srcI18n);

  const srcConverter = chrome.runtime.getURL('modules/converter.js');
  const { Converter } = await import(srcConverter);

  const converter = new Converter();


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

        /* Disabled State */
        .shield-btn.disabled {
            opacity: 0.5;
            cursor: not-allowed;
            pointer-events: none;
        }
        
        /* Hide tooltip when disabled */
        .shield-btn.disabled + .tooltip {
            display: none !important;
            opacity: 0 !important;
            visibility: hidden;
        }

        /* --- Visual Feedback States --- */
        
        .progress-ring__bg {
            transition: stroke 0.3s;
            opacity: 0; /* Hidden by default */
        }
        
        /* Pulse Animation (Processing) */
        @keyframes ringPulse {
            0% { opacity: 0.1; }
            50% { opacity: 0.5; }
            100% { opacity: 0.1; }
        }
        
        .ring-pulse {
            animation: ringPulse 1.5s infinite ease-in-out;
            stroke: #1d9bf0;
        }
        
        /* Success State (Green) */
        .finish-green .progress-ring__circle {
            stroke: #00ba7c !important; /* X Green */
        }
        .finish-green .progress-ring__bg {
            stroke: #00ba7c !important;
            opacity: 0; /* Ensure hidden */
        }
        
        /* Error State (Red) */
        .finish-red .progress-ring__circle {
            stroke: #f91880 !important; /* X Red */
        }
        .finish-red .progress-ring__bg {
            stroke: #f91880 !important;
            opacity: 0.2;
        }

        /* Fade Out (Disappear) */
        .fade-out {
            opacity: 0;
            pointer-events: none;
            transition: opacity 1s ease-out;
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

      // Sync native state
      this.nativeObserver = null;
      this.initNativeSync();

      this.updateTooltip(t('clickToConvert'));
    }

    destroy() {
      if (this.stateInterval) clearInterval(this.stateInterval);
      if (this.stateObserver) this.stateObserver.disconnect();
      this.hostContainer.remove();
    }

    buildUI() {
      const shadow = this.hostContainer.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
            <style>${STYLES}</style>
            <div class="wrapper">
                <button class="shield-btn" id="shield">
                    <div class="shield-icon">${SHIELD_SVG}</div>
                    <svg class="progress-ring" width="${RING_SIZE}" height="${RING_SIZE}">
                        <!-- Background Ring (Dimmed) -->
                        <circle
                            class="progress-ring__bg"
                            stroke="#1d9bf0"
                            stroke-width="2.5"
                            fill="transparent"
                            r="${RING_RADIUS}"
                            cx="${RING_SIZE / 2}"
                            cy="${RING_SIZE / 2}"
                        />
                        <!-- Foreground Ring (Progress) -->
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
        progressBg: shadow.querySelector('.progress-ring__bg'),
        progressCircle: shadow.querySelector('.progress-ring__circle'),
        tooltip: shadow.getElementById('tooltip'),
        filePicker: shadow.getElementById('file-picker')
      };

      // Bind Events
      this.elements.shield.addEventListener('click', (e) => {
        if (this.elements.shield.classList.contains('disabled')) return;
        this.elements.filePicker.click();
      });
      this.elements.filePicker.addEventListener('change', (e) => this.handleFileSelect(e));

      return shadow;
    }

    initNativeSync() {
      // Logic-based State Sync: Disable if (MediaCount >= 4) OR (Poll is Active)
      // Implementation: Polling + Mutation + Event-based

      const checkState = () => {
        // Safety check: if host is removed, stop
        if (!this.hostContainer.isConnected) return;

        const mediaCount = this.countExistingMedia();
        if (mediaCount >= 4) {
          this.elements.shield.classList.add('disabled');
        } else {
          this.elements.shield.classList.remove('disabled');
        }
      };

      // 1. Initial Check
      checkState();

      // 2. High-Frequency Polling (1s) - Low cost backup
      this.stateInterval = setInterval(checkState, 1000);

      // 3. User Interaction Trigger (Mouseover) - Instant check before click
      this.hostContainer.addEventListener('mouseenter', checkState);

      // 4. Mutation Observer (Best effort for responsiveness)
      const composerRoot = this.findComposerRoot();
      if (composerRoot) {
        this.stateObserver = new MutationObserver(() => checkState());
        // Observe subtree for added/removed nodes
        this.stateObserver.observe(composerRoot, { childList: true, subtree: true });
      }
    }

    findComposerRoot() {
      // Traverse up to find the common wrapper for textarea and toolbar
      let current = this.hostContainer.parentElement;
      for (let i = 0; i < 6; i++) {
        if (!current) break;
        if (current.querySelector('[data-testid="tweetTextarea_0"]')) {
          // Usually the textarea is inside the root, or sibling to attachments
          // We want the parent of textarea usually, or parent of that.
          // X structure: Root > (Textarea + Attachments) > Toolbar
          // Toolbar is sibling to Textarea wrapper usually?
          // Let's go up one more from the textarea container.
          return current.parentElement || current;
        }
        current = current.parentElement;
      }
      return null;
    }

    // checkPollActive removed by request

    syncState(nativeBtn) {
      // Deprecated
    }

    syncState(nativeBtn) {
      const isDisabled = nativeBtn.getAttribute('aria-disabled') === 'true' || nativeBtn.disabled;
      if (isDisabled) {
        this.elements.shield.classList.add('disabled');
      } else {
        this.elements.shield.classList.remove('disabled');
      }
    }

    updateSettings(newSettings) {
      this.currentSettings = { ...this.currentSettings, ...newSettings };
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

      // 1. Check Limits (Strict 4 Item Limit)
      const MAX_ITEMS = 4;
      const existingCount = this.countExistingMedia();
      const newCount = validFiles.length;

      if (existingCount + newCount > MAX_ITEMS) {
        console.warn(`${LOG_PREFIX} Limit Reached: Existing(${existingCount}) + New(${newCount}) > ${MAX_ITEMS}`);
        this.showTempTooltip(t('errormax') || 'Max 4 media files allowed', 3000);
        this.elements.filePicker.value = ''; // Reset
        return;
      }

      console.log(`${LOG_PREFIX} Files selected`, validFiles);

      // Reset input value so same files can be selected again
      this.elements.filePicker.value = '';

      // Add to queue
      validFiles.forEach(f => this.queue.push(new QueueItem(f)));

      this.processQueue();
    }

    countExistingMedia() {
      try {
        const root = this.findComposerRoot();
        if (!root) return 0;

        const attachmentContainer = root.querySelector('[data-testid="attachments"]');
        if (attachmentContainer) {
          const mediaItems = attachmentContainer.querySelectorAll('img[src*="blob:"], video');
          return mediaItems.length;
        }
      } catch (e) { console.warn('AntiAI-X Count Error', e); }
      return 0;
    }

    showTempTooltip(msg, duration) {
      const original = this.elements.tooltip.textContent;
      this.updateTooltip(msg);
      this.elements.tooltip.style.opacity = '1'; // Force show
      setTimeout(() => {
        this.updateTooltip(original);
        this.elements.tooltip.style.opacity = ''; // Revert to hover behavior
      }, duration);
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

        // Start Pulse
        this.elements.progressBg.classList.add('ring-pulse');
        this.elements.shield.classList.remove('finish-green', 'finish-red', 'fade-out');
        this.elements.shield.style.opacity = '1';
        this.elements.shield.style.pointerEvents = 'auto';

        // Animate progress for current item? No, user wants total progress ring.
        // We update ring based on "Done" items? Or linear?
        // "reflecting total progress"

        const doneSoFar = this.queue.filter(i => i.status === 'done').length;
        const pctStart = Math.round((doneSoFar / total) * 100);
        this.setProgress(pctStart);

        // Conversion
        console.log(`${LOG_PREFIX} Converting: ${item.file.name}`);

        let mp4Blob = null;
        try {
          // Lazy init on first use
          if (!converter.isReady) {
            this.updateTooltip(t('initializing') || 'Initializing...');
            await converter.init((p) => {
              // FFmpeg load progress (ratio 0-1) could go here if we want detailed init progress
            });
          }

          // Actual conversion
          const onLog = (msg) => {
            // We show this in tooltip? maybe too fast.
            // Or "Converting 2/5 (45%)"
            // Let's rely on queue index mostly but if we could update with %...
            // The ffmpeg wrapper log provides raw text, we might just stick to item index for now to be safe/clean
          };

          // To support granular progress we'd need to parse ffmpeg stderr logs which is tricky.
          // For now, let's stick to "Converting X/Y" but update the tooltip immediately.

          if (window.ANTIAI_DEBUG_FORCE_ERROR) {
            throw new Error('Simulated Conversion Error');
          }

          mp4Blob = await converter.convert(item.file, this.currentSettings, onLog);

        } catch (e) {
          console.error(`${LOG_PREFIX} Conversion Failed`, e);
          item.status = 'error';
          this.updateTooltip(`${t('error') || 'Error'}: ${e.message}`);
          this.isProcessing = false;

          // ERROR STATE
          this.elements.progressBg.classList.remove('ring-pulse');
          this.elements.shield.classList.add('finish-red');
          this.setProgress(100); // Fill ring to show error full circle

          return;
        }

        // Handoff
        const mp4File = new File([mp4Blob], item.file.name.replace(/\.[^/.]+$/, "") + ".mp4", { type: 'video/mp4' });
        await this.handoffToX(mp4File);


        item.status = 'done';

        // Update after done
        const doneAfter = this.queue.filter(i => i.status === 'done').length;
        const pctEnd = Math.round((doneAfter / total) * 100);
        this.setProgress(pctEnd);
        this.refreshTooltip();
      }

      this.isProcessing = false;
      this.updateTooltip(t('processingComplete'));
      this.setProgress(100);

      // SUCCESS STATE
      this.elements.progressBg.classList.remove('ring-pulse');
      this.elements.shield.classList.add('finish-green');

      // Clear queue after a moment so user sees 100%
      setTimeout(() => {
        // Fade out
        this.elements.shield.classList.add('fade-out');

        // Reset internal state after fade
        setTimeout(() => {
          if (!this.isProcessing) { // Access check
            this.queue = [];

            // Disable transition to prevent "rewind" animation
            this.elements.progressCircle.style.transition = 'none';
            this.setProgress(0);

            // Restore transition in next frame
            requestAnimationFrame(() => {
              this.elements.progressCircle.style.transition = '';
            });

            this.elements.shield.classList.remove('finish-green', 'fade-out');
            this.elements.shield.style.opacity = '1';
            this.elements.shield.style.pointerEvents = 'auto';
            this.updateTooltip(t('clickToConvert'));
          }
        }, 1000); // Wait for fade out
      }, 1500); // Show green for 1.5s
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

      console.log(`${LOG_PREFIX} Handoff: Handing ${file.name} (${file.size} bytes) to input found at level ${attempts}`, fileInput);

      // GUARD: Prevent recursion if we (or X) listen to change elsewhere.
      // We tag the input momentarily.
      if (fileInput.dataset.antiaiHandingOff === 'true') {
        console.warn(`${LOG_PREFIX} Recursion guard hit.`);
        return;
      }
      fileInput.dataset.antiaiHandingOff = 'true';

      const dt = new DataTransfer();
      dt.items.add(file);
      fileInput.files = dt.files;

      const event = new Event('change', { bubbles: true });
      fileInput.dispatchEvent(event);

      // Release guard
      setTimeout(() => {
        fileInput.dataset.antiaiHandingOff = 'false';
      }, 100);

      console.log(`${LOG_PREFIX} Handoff complete for ${file.name}`);
    }

    // destroy method moved up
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

      // Heartbeat: Check every 1s to ensure icons are matched and injected
      // This covers cases where mutation observer might miss something or X re-renders deeply.
      this.pulse = setInterval(() => this.scanAll(), 1000);
    }

    stop() {
      this.observer.disconnect();
      if (this.pulse) clearInterval(this.pulse);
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

      // Visibility Check: X often keeps hidden buttons in the DOM
      if (btn.offsetParent === null) return;

      // Find injection point: parent container
      const container = btn.parentElement;
      if (!container) return;

      // Find Composer Root for broad deduplication
      // We want ONLY ONE shield per composer interaction area
      let composerRoot = null;
      try {
        // Re-use logic from findComposerRoot but starting from btn
        let current = container;
        for (let i = 0; i < 6; i++) {
          if (!current) break;
          if (current.querySelector('[data-testid="tweetTextarea_0"]')) {
            composerRoot = current.parentElement || current;
            break;
          }
          current = current.parentElement;
        }
      } catch (e) { }

      // Deduplication Scope: 
      // If we found a root, remove ANY shield within that root.
      // If no root found (fallback), remove from immediate container.
      const searchScope = composerRoot || container;

      // Duplicate Check: "Keep the more recent icon"
      const existingHost = searchScope.querySelector('.anti-ai-shield-host');
      if (existingHost) {
        existingHost.remove();

        // Locate the instance in activeShields to .destroy() it
        for (const [key, shield] of activeShields.entries()) {
          if (shield.hostContainer === existingHost) {
            shield.destroy();
            activeShields.delete(key);
          }
        }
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
    // Load static assets
    SHIELD_SVG = await (await fetch(chrome.runtime.getURL('assets/shield.svg'))).text();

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
          shield.updateSettings(state.settings); // Propagate new settings
          shield.refreshTooltip();
        });
      }
    });

  } catch (e) {
    console.error(`${LOG_PREFIX} Init error`, e);
  }

})();
