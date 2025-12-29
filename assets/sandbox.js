
// assets/sandbox.js
// Runs in Sandboxed Origin (null/unique).
// Has access to relaxed CSP (blob:, unsafe-eval).

// We need to load FFmpeg.
// Since we are sandboxed, we might not be able to fetch from 'chrome-extension://' directly if CORS blocks it?
// Or if sandbox is 'allow-same-origin', maybe we can.
// But Safest bet is to bundle or just try loading absolute path.

// Let's try loading ffmpeg.min.js via relative path if it's in assets/ffmpeg/
// sandbox.js is in assets/, ffmpeg is in assets/ffmpeg/
// importScripts is NOT needed because we are in a Window context (sandbox.html), 
// and we loaded ffmpeg via <script> tag.

// ffmpeg instance is created per request

const queue = [];
let isProcessing = false;

// Listen for messages from Offscreen Document (Bridge)
window.addEventListener('message', (e) => {
    const msg = e.data;
    if (msg.type === 'START_CONVERSION') {
        queue.push({ data: msg.data, source: e.source });
        processQueue();
    }
});

async function processQueue() {
    if (isProcessing) return;
    if (queue.length === 0) return;

    isProcessing = true;
    const item = queue.shift();

    try {
        const result = await runConversion(item.data);
        item.source.postMessage({ type: 'CONVERT_RESULT', id: item.data.id, dataUrl: result, logs: [] }, '*');
    } catch (err) {
        console.error('Sandbox Conversion Error:', err);
        item.source.postMessage({ type: 'CONVERT_ERROR', id: item.data.id, error: err.toString() }, '*');
    } finally {
        isProcessing = false;
        // Process next item if any
        if (queue.length > 0) {
            processQueue();
        }
    }
}

async function runConversion(data) {
    const { fileDataUrl, settings, width, height } = data;
    const { createFFmpeg } = self.FFmpeg;

    // Create FRESH instance every time to avoid memory leaks/re-entry issues in single-threaded mode
    const ffmpeg = createFFmpeg({
        corePath: data.corePath,
        log: true,
        mainName: 'main'
    });

    await ffmpeg.load();

    try {
        // Convert DataURL to Uint8Array
        const response = await fetch(fileDataUrl);
        const buffer = await response.arrayBuffer();
        const safeName = 'input.png';
        const outName = 'output.mp4';

        ffmpeg.FS('writeFile', safeName, new Uint8Array(buffer));

        const duration = Math.max(0.5, parseFloat(settings.duration) || 0.5);

        const args = [
            '-loop', '1',
            '-i', safeName,
            '-c:v', 'libx264',
            '-t', duration.toString(),
            '-pix_fmt', 'yuv420p',
            '-vf', `scale=${width}:${height}`,
            '-r', '30',
            '-preset', 'veryfast',
            outName
        ];

        await ffmpeg.run(...args);

        const result = ffmpeg.FS('readFile', outName);

        // Cleanup Files
        try {
            ffmpeg.FS('unlink', safeName);
            ffmpeg.FS('unlink', outName);
        } catch (e) { console.warn('File cleanup warning:', e); }

        const blob = new Blob([result.buffer], { type: 'video/mp4' });
        const reader = new FileReader();
        return new Promise((resolve) => {
            reader.onloadend = () => resolve(reader.result);
            reader.readAsDataURL(blob);
        });

    } finally {
        // Always exit to free WASM memory
        try {
            ffmpeg.exit();
        } catch (e) {
            console.error('FFmpeg Exit Error:', e);
        }
    }
}

// initFFmpeg function removed as it is now inline
