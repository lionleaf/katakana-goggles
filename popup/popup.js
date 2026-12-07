const DEFAULTS = { mode: 'hover', romaji: true, vStyle: 'b', markGuesses: true, autoSites: [] };
const $ = (id) => document.getElementById(id);

let tab = null;
let host = '';

async function send(msg) {
  return chrome.tabs.sendMessage(tab.id, msg);
}

// Tabs opened before the extension was installed have no content script yet.
async function connect() {
  try {
    return await send({ type: 'getState' });
  } catch {
    await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['src/content.css'] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['src/engine.js', 'src/content.js'] });
    return send({ type: 'getState' });
  }
}

function showState(s) {
  $('enabled').checked = s.enabled;
  $('stats').textContent = s.enabled
    ? s.words
      ? `${s.words.toLocaleString()} words in katakana` + (s.guessed ? ` · ${s.guessed.toLocaleString()} guessed` : '')
      : 'Converting…'
    : '';
}

async function refreshSoon() {
  // Big pages convert in the background; update the count a few times.
  for (let i = 0; i < 6; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try { showState(await send({ type: 'getState' })); } catch { return; }
  }
}

async function init() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const settings = await chrome.storage.sync.get(DEFAULTS);

  let state;
  try {
    state = await connect();
  } catch {
    $('main').hidden = true;
    $('unavailable').hidden = false;
    $('host').textContent = '';
    return;
  }
  host = state.host;
  $('host').textContent = host || 'this page';
  $('host2').textContent = host || 'this site';
  showState(state);
  if (state.enabled) refreshSoon();

  $('auto').checked = settings.autoSites.includes(host);
  $(settings.mode === 'ruby' ? 'm-ruby' : 'm-hover').checked = true;
  $('romaji').checked = settings.romaji;
  $('markGuesses').checked = settings.markGuesses;
  $('vStyle').checked = settings.vStyle === 'v';

  $('enabled').addEventListener('change', async (e) => {
    showState(await send({ type: 'setEnabled', enabled: e.target.checked }));
    if (e.target.checked) refreshSoon();
  });

  $('auto').addEventListener('change', async (e) => {
    const { autoSites } = await chrome.storage.sync.get(DEFAULTS);
    const set = new Set(autoSites);
    e.target.checked ? set.add(host) : set.delete(host);
    await chrome.storage.sync.set({ autoSites: [...set] });
    if (e.target.checked && !$('enabled').checked) {
      showState(await send({ type: 'setEnabled', enabled: true }));
      refreshSoon();
    }
  });

  for (const r of document.querySelectorAll('input[name=mode]')) {
    r.addEventListener('change', () => chrome.storage.sync.set({ mode: r.value }));
  }
  $('romaji').addEventListener('change', (e) => chrome.storage.sync.set({ romaji: e.target.checked }));
  $('markGuesses').addEventListener('change', (e) => chrome.storage.sync.set({ markGuesses: e.target.checked }));
  $('vStyle').addEventListener('change', (e) => chrome.storage.sync.set({ vStyle: e.target.checked ? 'v' : 'b' }));
}

init();
