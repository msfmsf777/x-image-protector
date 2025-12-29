
// background.js
// Manages the offscreen document for FFmpeg sandboxing.

const OFFSCREEN_PATH = 'assets/offscreen.html';

// Listen for messages from Content Script
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'CONVERT_REQ') {
        handleConvertRequest(msg, sendResponse);
        return true; // async response
    }
});

async function handleConvertRequest(msg, sendResponse) {
    try {
        await setupOffscreenDocument(OFFSCREEN_PATH);

        // Forward to Offscreen
        // We need to send it to the offscreen document specifically.
        // But chrome.runtime.sendMessage goes to all extension pages (including offscreen).
        // We'll tag it so offscreen knows it's for it.

        // Wait for response
        const response = await chrome.runtime.sendMessage({
            type: 'OFFSCREEN_CONVERT_REQ',
            data: msg.data
        });

        sendResponse(response);
    } catch (err) {
        console.error('Background Error:', err);
        sendResponse({ success: false, error: err.toString() });
    }
}

async function setupOffscreenDocument(path) {
    // Check if exists
    const existingContexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
        documentUrls: [chrome.runtime.getURL(path)]
    });

    if (existingContexts.length > 0) {
        return;
    }

    // Create
    await chrome.offscreen.createDocument({
        url: path,
        reasons: ['WORKERS'], // Valid reason for keeping it alive
        justification: 'FFmpeg processing in sandbox'
    });
}
