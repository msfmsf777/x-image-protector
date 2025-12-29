
// assets/offscreen.js
// Bridges Background Service Worker <-> Sandbox Iframe

const sandbox = document.getElementById('sandbox');
let pendingResponse = null;

// Listen for messages from Background
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'OFFSCREEN_CONVERT_REQ') {

        // Pass to Sandbox
        // We use a Promise wrapping because sendMessage expects a response
        // But postMessage is one-way. We need to wait for 'message' from iframe.

        // NOTE: This simple single-request logic assumes one conversion at a time.
        // For queue processing, we need IDs.

        convertInSandbox(msg.data).then(result => {
            if (result.success) {
                sendResponse({ success: true, dataUrl: result.dataUrl, logs: result.logs });
            } else {
                sendResponse({ success: false, error: result.error });
            }
        });

        return true; // async
    }
});

function convertInSandbox(data) {
    return new Promise((resolve) => {
        const reqId = data.id;

        // Setup one-time listener for this SPECIFIC request ID
        const handleMessage = (e) => {
            if (e.source !== sandbox.contentWindow) return;
            const msg = e.data;

            // Filter by ID
            if (msg.id !== reqId) return;

            if (msg.type === 'CONVERT_RESULT') {
                window.removeEventListener('message', handleMessage);
                resolve({ success: true, dataUrl: msg.dataUrl, logs: msg.logs });
            } else if (msg.type === 'CONVERT_ERROR') {
                window.removeEventListener('message', handleMessage);
                resolve({ success: false, error: msg.error });
            }
            // Ignore progress for now or forward it via runtime?
            // Progress might be hard to forward via 'sendResponse' since it's one-shot.
            // We could use runtime.sendMessage to broadcast progress.
        };

        window.addEventListener('message', handleMessage);

        // Send to sandbox
        sandbox.contentWindow.postMessage({
            type: 'START_CONVERSION',
            data: data
        }, '*');
    });
}
