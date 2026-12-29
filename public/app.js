const form = document.querySelector('#convert-form');
const source = document.querySelector('#source');
const file = document.querySelector('#file');
const status = document.querySelector('#status');
const download = document.querySelector('#download');
const button = document.querySelector('#convert');
const dropZone = document.querySelector('#drop-zone');
let downloadUrl;
const browserMode = document.documentElement.dataset.converter === 'browser';

function showStatus(message, type = '') {
  status.hidden = false;
  status.className = type;
  status.textContent = message;
}
function updateFile() {
  const selected = file.files[0];
  document.querySelector('#file-name').textContent = selected?.name || 'Choose a video or audio file';
  document.querySelector('#file-detail').textContent = selected ? (selected.size / 1024 / 1024).toFixed(1) + ' MB' : 'or drag and drop here · up to 250 MB';
}
file.addEventListener('change', updateFile);
dropZone.addEventListener('dragover', event => {
  event.preventDefault();
  dropZone.classList.add('dragging');
});
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragging'));
dropZone.addEventListener('drop', event => {
  event.preventDefault();
  dropZone.classList.remove('dragging');
  if (event.dataTransfer.files.length) {
    file.files = event.dataTransfer.files;
    updateFile();
  }
});
document.querySelector('#paste').addEventListener('click', async () => {
  try { source.value = await navigator.clipboard.readText(); }
  catch { source.focus(); showStatus('Paste your link using Ctrl+V or Command+V.'); }
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  const selected = file.files[0];
  if (!selected) return;
  if (source.value) {
    const url = new URL(source.value);
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname) || !['https:', 'http:'].includes(url.protocol)) {
      showStatus('Enter a valid YouTube link or leave the reference blank.', 'error');
      return;
    }
  }
  if (selected.size > 250 * 1024 * 1024) {
    showStatus('Choose a file smaller than 250 MB.', 'error');
    return;
  }
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  download.hidden = true;
  button.disabled = true;
  button.textContent = 'Converting…';
  showStatus(browserMode ? 'Preparing your browser converter. Please keep this page open.' : 'Uploading and converting your media. Please keep this page open.');
  const format = new FormData(form).get('format');
  try {
    let converted;
    if (browserMode) {
      const { convertInBrowser } = await import('./browser-convert.js');
      converted = await convertInBrowser(selected, format, showStatus);
    } else {
      const response = await fetch('/api/convert?format=' + format, { method: 'POST', body: selected });
      if (!response.ok) throw new Error((await response.json()).error);
      converted = await response.blob();
    }
    downloadUrl = URL.createObjectURL(converted);
    download.href = downloadUrl;
    download.download = selected.name.replace(/\.[^.]+$/, '') + '.' + format;
    download.hidden = false;
    showStatus('Your ' + format.toUpperCase() + ' file is ready to download.', 'success');
  } catch (error) {
    showStatus(error.message || 'Conversion failed. Try again.', 'error');
  } finally {
    button.disabled = false;
    button.textContent = 'Convert file →';
  }
});
