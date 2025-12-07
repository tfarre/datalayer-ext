let currentDataLayer = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  fetchDataLayer();

  document.getElementById('refresh-btn').addEventListener('click', fetchDataLayer);
  document.getElementById('open-btn').addEventListener('click', openFullView);
  document.getElementById('copy-btn').addEventListener('click', copyDataLayer);
});

async function fetchDataLayer() {
  const contentEl = document.getElementById('content');
  contentEl.innerHTML = '<div class="loading">Loading dataLayer...</div>';
  hideStatus();

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // Access window.dataLayer from page context
        if (typeof window.dataLayer !== 'undefined') {
          return JSON.parse(JSON.stringify(window.dataLayer));
        }
        return null;
      },
      world: 'MAIN' // Execute in the page's context to access window.dataLayer
    });

    const dataLayer = results[0]?.result;
    currentDataLayer = dataLayer;

    if (dataLayer && dataLayer.length > 0) {
      renderDataLayer(dataLayer);
    } else {
      contentEl.innerHTML = `
        <div class="empty-state">
          <div class="icon">📭</div>
          <div>No dataLayer found on this page</div>
          <div style="margin-top: 8px; font-size: 11px;">
            Make sure the page has Google Tag Manager or a dataLayer initialized.
          </div>
        </div>
      `;
    }
  } catch (error) {
    contentEl.innerHTML = `
      <div class="empty-state">
        <div class="icon">⚠️</div>
        <div>Could not access dataLayer</div>
        <div style="margin-top: 8px; font-size: 11px;">
          ${error.message || 'This page may not allow script injection.'}
        </div>
      </div>
    `;
  }
}

function renderDataLayer(dataLayer) {
  const contentEl = document.getElementById('content');
  contentEl.innerHTML = '';

  const treeEl = document.createElement('div');
  treeEl.className = 'json-tree';
  treeEl.appendChild(renderValue(dataLayer, 'dataLayer', true));
  contentEl.appendChild(treeEl);
}

function renderValue(value, key = null, isRoot = false) {
  const container = document.createElement('div');

  if (value === null) {
    container.innerHTML = formatKey(key) + '<span class="json-null">null</span>';
    return container;
  }

  if (Array.isArray(value)) {
    return renderArray(value, key, isRoot);
  }

  if (typeof value === 'object') {
    return renderObject(value, key, isRoot);
  }

  if (typeof value === 'string') {
    container.innerHTML = formatKey(key) + `<span class="json-string">"${escapeHtml(value)}"</span>`;
    return container;
  }

  if (typeof value === 'number') {
    container.innerHTML = formatKey(key) + `<span class="json-number">${value}</span>`;
    return container;
  }

  if (typeof value === 'boolean') {
    container.innerHTML = formatKey(key) + `<span class="json-boolean">${value}</span>`;
    return container;
  }

  container.innerHTML = formatKey(key) + `<span>${escapeHtml(String(value))}</span>`;
  return container;
}

function renderArray(arr, key, isRoot) {
  const container = document.createElement('div');

  const header = document.createElement('span');
  header.className = 'collapsible';
  header.innerHTML = formatKey(key) + `<span class="json-array-bracket">[</span><span class="preview"> ${arr.length} items </span><span class="json-array-bracket">]</span>`;
  header.addEventListener('click', (e) => {
    e.stopPropagation();
    header.classList.toggle('collapsed');
  });

  container.appendChild(header);

  const children = document.createElement('div');
  children.className = 'json-children';

  arr.forEach((item, index) => {
    const itemContainer = document.createElement('div');
    itemContainer.className = 'json-item';

    const indexSpan = document.createElement('span');
    indexSpan.className = 'array-index';
    indexSpan.textContent = `[${index}]`;

    const valueEl = renderValue(item);

    // Prepend index to the value
    if (valueEl.firstChild && valueEl.firstChild.classList?.contains('collapsible')) {
      const existingHeader = valueEl.firstChild;
      const newHeader = document.createElement('span');
      newHeader.className = 'collapsible';
      newHeader.innerHTML = `<span class="array-index">[${index}]</span> ${existingHeader.innerHTML}`;
      newHeader.addEventListener('click', (e) => {
        e.stopPropagation();
        newHeader.classList.toggle('collapsed');
      });
      valueEl.replaceChild(newHeader, existingHeader);
      itemContainer.appendChild(valueEl);
    } else {
      itemContainer.appendChild(indexSpan);
      itemContainer.appendChild(valueEl);
    }

    children.appendChild(itemContainer);
  });

  container.appendChild(children);

  return container;
}

function renderObject(obj, key, isRoot) {
  const container = document.createElement('div');
  const keys = Object.keys(obj);

  const header = document.createElement('span');
  header.className = 'collapsible';
  header.innerHTML = formatKey(key) + `<span class="json-bracket">{</span><span class="preview"> ${keys.length} properties </span><span class="json-bracket">}</span>`;
  header.addEventListener('click', (e) => {
    e.stopPropagation();
    header.classList.toggle('collapsed');
  });

  container.appendChild(header);

  const children = document.createElement('div');
  children.className = 'json-children';

  keys.forEach((k) => {
    const itemContainer = document.createElement('div');
    itemContainer.className = 'json-item';
    itemContainer.appendChild(renderValue(obj[k], k));
    children.appendChild(itemContainer);
  });

  container.appendChild(children);

  return container;
}

function formatKey(key) {
  if (key === null || key === undefined) return '';
  return `<span class="json-key">${escapeHtml(key)}</span>: `;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function copyDataLayer() {
  if (!currentDataLayer) {
    showStatus('No dataLayer to copy', 'error');
    return;
  }

  try {
    const jsonStr = JSON.stringify(currentDataLayer, null, 2);
    await navigator.clipboard.writeText(jsonStr);
    showStatus('Copied to clipboard!', 'success');
  } catch (error) {
    showStatus('Failed to copy: ' + error.message, 'error');
  }
}

async function openFullView() {
  if (!currentDataLayer) {
    showStatus('No dataLayer to open', 'error');
    return;
  }

  try {
    // store snapshot to storage so the fullview page can read it
    await chrome.storage.local.set({ lastDataLayerForFullview: currentDataLayer });

    // open a new tab showing the fullviewer page
    await chrome.tabs.create({ url: chrome.runtime.getURL('fullview.html') });
  } catch (err) {
    showStatus('Failed to open full view: ' + (err?.message || err), 'error');
  }
}

function showStatus(message, type) {
  const statusEl = document.getElementById('status');
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;

  setTimeout(() => {
    hideStatus();
  }, 2500);
}

function hideStatus() {
  const statusEl = document.getElementById('status');
  statusEl.className = 'status hidden';
}
