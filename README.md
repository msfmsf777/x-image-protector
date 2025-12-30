# X Image Protector (Anti-AI-X)

A Chrome extension that protects your artwork on X (formerly Twitter) by automatically converting images into short MP4 videos before uploading. This prevents Grok AI and other scrapers from easily using your art for training, as they typically scrape static images.

## Features
*   **Auto-Conversion**: Converts selected images (PNG/JPG) to MP4 videos client-side.
*   **Privacy First**: All processing happens locally in your browser using `ffmpeg.wasm`. No images are ever uploaded to a 3rd party server.
*   **Customizable**: Adjust output resolution, duration (0.5s - 3s), and scaling.
*   **Seamless Integration**: Adds a "Shield" button directly to the X composer.
*   **Multi-Language**: Supports English, Traditional/Simplified Chinese, Japanese, and Korean.

## Installation
1.  **From Chrome Web Store**: [Link Pending]
2.  **Manual Installation (Developer Mode)**:
    *   Clone this repository.
    *   Open Chrome and navigate to `chrome://extensions/`.
    *   Enable **Developer mode** (top right).
    *   Click **Load unpacked**.
    *   Select the folder containing `manifest.json`.

## Usage
1.  Go to `x.com` and open the post composer.
2.  Click the **Shield Icon** (🛡️) instead of the standard image button.
3.  Select your image(s).
4.  Wait for the conversion to finish (the ring will turn green).
5.  Your images are now attached as video loops!

## Development
This project uses vanilla JS, HTML, and CSS with `ffmpeg.wasm` for media processing.

*   `content.js`: Handles DOM injection and UI on X.
*   `modules/converter.js`: Orchestrates the conversion pipeline.
*   `assets/sandbox.js`: Host for the FFmpeg WASM instance (sandboxed for security).
*   `assets/ffmpeg/`: Contains the FFmpeg WASM binaries.

### Building
No build step required. The project structure is ready to load as an unpacked extension.

## Privacy Policy
**X Image Protector** does not collect, store, or transmit any personal data.
*   **Local Processing**: All image conversion is performed locally within your browser's sandbox environment.
*   **No Analytics**: The extension does not contain any tracking or analytics scripts.
*   **Permissions**:
    *   `storage`: To save your local preferences (e.g., duration, language).
    *   `offscreen`: To run the conversion worker in the background.

## License
MIT License
