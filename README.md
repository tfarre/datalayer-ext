# DataLayer Viewer — extension

Small Chrome extension to inspect window.dataLayer quickly and copy it.

## What it does
- Shows your page's `window.dataLayer` in a collapsible JSON tree in the popup
- One-click "Full" button opens a full page viewer that shows a pretty-printed snapshot, allows searching/filtering, copying, and downloading the JSON
- Copy button in the popup copies the snapshot from the popup to clipboard

## Files added / changed
- `manifest.json` — added `storage` permission and switched to SVG icons
- `popup.html`, `popup.js`, `popup.css` — popup UI + copy/refresh + Full button
- `fullview.html`, `fullview.js` — full-screen inspector, filter, copy and download
- `icons/icon16.svg`, `icons/icon48.svg`, `icons/icon128.svg` — simple placeholder SVG icons

## Load & test locally
1. Open Chrome and navigate to chrome://extensions
2. Enable Developer mode (toggle in top-right)
3. Click "Load unpacked" and select the project folder (`datalayer-ext`)
4. Open any site which has `window.dataLayer` (for example a page with Google Tag Manager)
5. Click the extension icon (DataLayer Viewer) to open the popup. Use `Refresh` to fetch, `Full` to open the full view, and `Copy` to copy JSON to the clipboard.

Note: The popup uses `chrome.scripting.executeScript` and executes in the page's main world to read `window.dataLayer`. If the page CSP or other constraints block injection you may see an error. Open the console and check any errors for troubleshooting.
