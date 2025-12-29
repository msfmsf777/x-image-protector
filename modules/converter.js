
const LOG_PREFIX = '[AntiAI-X]';

export class Converter {
    constructor() {
        this.isReady = true; // No local init needed anymore, init happens in sandbox
    }

    async init(onProgress) {
        // No-op for client
        return Promise.resolve();
    }

    async convert(file, settings, onLog) {
        // 1. Calculate Dimensions (Main thread has access to Image/DOM)
        const { w, h } = await this.calcDimensions(file, settings.scale, settings.limitMaxSide, settings.maxSide);
        console.log(`${LOG_PREFIX} [${file.name}] Dim: ${w}x${h} (Evens enforced)`);

        // 2. Read File as DataURL to pass to Background -> Offscreen -> Sandbox
        const fileDataUrl = await this.readFileAsDataURL(file);

        // 3. Send Request to Background
        return new Promise((resolve, reject) => {
            chrome.runtime.sendMessage({
                type: 'CONVERT_REQ',
                data: {
                    id: crypto.randomUUID(),
                    fileDataUrl: fileDataUrl,
                    settings: settings,
                    width: w,
                    height: h,
                    // Pass absolute paths for sandbox to use
                    corePath: chrome.runtime.getURL('assets/ffmpeg/ffmpeg-core.js'),
                    wasmPath: chrome.runtime.getURL('assets/ffmpeg/ffmpeg-core.wasm'),
                    workerPath: chrome.runtime.getURL('assets/ffmpeg/ffmpeg-core.worker.js')
                }
            }, async (response) => {
                if (chrome.runtime.lastError) {
                    console.error('Runtime Error:', chrome.runtime.lastError);
                    reject(new Error(chrome.runtime.lastError.message));
                    return;
                }

                if (response && response.success) {
                    if (response.dataUrl) {
                        try {
                            // Convert Base64 DataURL back to Blob
                            const res = await fetch(response.dataUrl);
                            const blob = await res.blob();
                            console.log(`${LOG_PREFIX} Blob reconstructed. Size: ${blob.size} bytes`);
                            resolve(blob);
                        } catch (e) {
                            console.error('DataURL conv error:', e);
                            reject(new Error('Failed to reconstruct Blob from DataURL'));
                        }
                    } else if (response.blob && response.blob.size > 0) {
                        // Fallback if blob actually worked (unlikely for cross-process)
                        resolve(response.blob);
                    } else {
                        reject(new Error('Empty response from converter'));
                    }
                } else {
                    const errMsg = response && response.error
                        ? (typeof response.error === 'object' ? JSON.stringify(response.error) : response.error)
                        : 'Unknown error';
                    reject(new Error(errMsg));
                }
            });
        });
    }

    readFileAsDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async calcDimensions(file, scale, limitMaxSide, maxSide) {
        const img = new Image();
        const url = URL.createObjectURL(file);

        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = url;
        });

        let w = img.naturalWidth;
        let h = img.naturalHeight;
        URL.revokeObjectURL(url);

        const s = Math.max(0.1, Math.min(1.0, parseFloat(scale) || 1.0));
        w = w * s;
        h = h * s;

        if (limitMaxSide) {
            const max = parseInt(maxSide) || 2048;
            if (w > max || h > max) {
                const ratio = w / h;
                if (w > h) {
                    w = max;
                    h = max / ratio;
                } else {
                    h = max;
                    w = max * ratio;
                }
            }
        } else {
            // Implicit Safety Cap for X compatibility (Max 4K usually)
            // Even if user disables limit, we shouldn't actulaly exceed ~4096 or X might reject it.
            // 5120x2880 is likely too big. Let's cap at 4096 safety.
            const SAFE_MAX = 4096;
            if (w > SAFE_MAX || h > SAFE_MAX) {
                console.warn(`${LOG_PREFIX} Image exceeds safe resolution (${w}x${h}). Downscaling to ${SAFE_MAX} for X compat.`);
                const ratio = w / h;
                if (w > h) {
                    w = SAFE_MAX;
                    h = SAFE_MAX / ratio;
                } else {
                    h = SAFE_MAX;
                    w = SAFE_MAX * ratio;
                }
            }
        }

        w = Math.round(w);
        h = Math.round(h);

        if (w % 2 !== 0) w += 1;
        if (h % 2 !== 0) h += 1;

        return { w, h };
    }
}
