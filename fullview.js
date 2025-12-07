const statusEl = document.getElementById('status');
const outputEl = document.getElementById('json-output');
const filterEl = document.getElementById('filter');

function showStatus(message, type = 'success') {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
  setTimeout(() => (statusEl.className = 'status hidden'), 2000);
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlight(text, query) {
  if (!query) return escapeHtml(text);
  // simple case-insensitive highlight
  const re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig');
  return escapeHtml(text).replace(re, (m) => `<mark style="background: #444; color: #fff;">${m}</mark>`);
}

async function renderStored() {
  outputEl.textContent = 'Loading…';

  const { lastDataLayerForFullview } = await chrome.storage.local.get('lastDataLayerForFullview');

  if (!lastDataLayerForFullview) {
    outputEl.textContent = 'No saved dataLayer snapshot — open one from the popup and try again.';
    return;
  }

  const pretty = JSON.stringify(lastDataLayerForFullview, null, 2);
  outputEl.innerHTML = highlight(pretty, filterEl.value.trim());
}

document.addEventListener('DOMContentLoaded', async () => {
  await renderStored();

  document.getElementById('copy-btn').addEventListener('click', async () => {
    const text = outputEl.textContent; // textContent will give un-HTML-ized text
    try {
      await navigator.clipboard.writeText(text);
      showStatus('Copied to clipboard!', 'success');
    } catch (err) {
      showStatus('Copy failed: ' + (err?.message || err), 'error');
    }
  });

  document.getElementById('download-btn').addEventListener('click', async () => {
    const { lastDataLayerForFullview } = await chrome.storage.local.get('lastDataLayerForFullview');
    if (!lastDataLayerForFullview) return showStatus('Nothing to download', 'error');
    const data = JSON.stringify(lastDataLayerForFullview, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dataLayer.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  document.getElementById('clear-btn').addEventListener('click', async () => {
    await chrome.storage.local.remove('lastDataLayerForFullview');
    showStatus('Snapshot cleared', 'success');
    outputEl.textContent = 'Snapshot cleared — return to the page and open a new snapshot via popup.';
  });

  filterEl.addEventListener('input', () => {
    // re-render with highlight using the latest snapshot
    chrome.storage.local.get('lastDataLayerForFullview', (res) => {
      if (!res?.lastDataLayerForFullview) return;
      const pretty = JSON.stringify(res.lastDataLayerForFullview, null, 2);
      outputEl.innerHTML = highlight(pretty, filterEl.value.trim());
    });
  });
});
