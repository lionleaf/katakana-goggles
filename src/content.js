// Rewrites English words on the page as katakana.
//
// The page's own text nodes are never removed (that would break React & co.):
// each one is emptied and a <span class="kk-wrap"> with the katakana is placed
// right after it (so el.firstChild is still the page's own text node). Turning off puts the original text back.
(() => {
  if (window.__katakanaGoggles) return;
  window.__katakanaGoggles = true;

  const E = globalThis.KatakanaEngine;
  const DEFAULTS = { mode: 'hover', romaji: true, vStyle: 'b', markGuesses: true, autoSites: [] };
  const WORD_RE = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;
  const SKIP_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'KBD', 'SAMP',
    'VAR', 'SVG', 'MATH', 'CANVAS', 'IFRAME', 'TITLE', 'RUBY', 'RT', 'RP', 'TEMPLATE',
  ]);
  const SKIP_SELECTOR = 'script,style,noscript,textarea,code,pre,kbd,samp,svg,math,template,[contenteditable],.kk-wrap,.kk-tip';

  let settings = { ...DEFAULTS };
  let enabled = false;
  let converter = null;
  let converterPromise = null;

  const tracked = new Map(); // emptied text node → wrapper span
  const original = new WeakMap(); // wrapper span → original text
  const queue = [];
  let working = false;
  let observer = null;
  const pending = new Set();
  let flushTimer = 0;

  // ------------------------------------------------------------ settings
  chrome.storage.sync.get(DEFAULTS, (s) => {
    settings = { ...DEFAULTS, ...s };
    applyClasses();
    if (settings.autoSites.includes(location.hostname)) enable();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'sync') return;
    const vBefore = settings.vStyle;
    for (const k in changes) settings[k] = changes[k].newValue ?? DEFAULTS[k];
    applyClasses();
    if (changes.autoSites && !enabled && settings.autoSites.includes(location.hostname)) enable();
    if (enabled && converter && settings.vStyle !== vBefore) {
      converter.setOptions({ vStyle: settings.vStyle });
      disable(true);
      enable();
    }
  });

  function applyClasses() {
    const cl = document.documentElement.classList;
    cl.toggle('kk-mode-ruby', enabled && settings.mode === 'ruby');
    cl.toggle('kk-mode-hover', enabled && settings.mode !== 'ruby');
    cl.toggle('kk-mark-guess', enabled && settings.markGuesses);
  }

  // ------------------------------------------------------------ on / off
  function loadConverter() {
    if (!converterPromise) {
      converterPromise = fetch(chrome.runtime.getURL('data/cmudict.txt'))
        .then((r) => r.text())
        .then((text) => (converter = new E.Converter(text, { vStyle: settings.vStyle })));
    }
    return converterPromise;
  }

  async function enable() {
    if (enabled) return;
    enabled = true;
    applyClasses();
    report();
    await loadConverter();
    if (!enabled) return;
    if (!document.body) return;
    enqueue(document.body);
    observer = new MutationObserver(onMutations);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function disable(quiet) {
    if (!enabled) return;
    enabled = false;
    observer?.disconnect();
    observer = null;
    queue.length = 0;
    pending.clear();
    for (const [node, wrap] of tracked) {
      if (node.data === '') node.data = original.get(wrap) ?? '';
      wrap.remove();
    }
    tracked.clear();
    document.querySelectorAll('.kk-wrap').forEach((w) => w.remove());
    hideTip();
    applyClasses();
    if (!quiet) report();
  }

  function report() {
    chrome.runtime.sendMessage({ type: 'status', enabled }).catch(() => {});
  }

  // ------------------------------------------------------------ conversion
  function skippable(el) {
    return !el || SKIP_TAGS.has(el.tagName) || el.isContentEditable || el.classList.contains('kk-wrap');
  }

  function enqueue(root) {
    if (root.nodeType === Node.TEXT_NODE) {
      const parent = root.parentElement;
      if (parent && !parent.closest(SKIP_SELECTOR)) queue.push(root);
    } else if (root.nodeType === Node.ELEMENT_NODE) {
      if (root.closest(SKIP_SELECTOR)) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(n) {
          if (n.nodeType === Node.ELEMENT_NODE) return skippable(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
          return /[A-Za-z]/.test(n.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
        },
      });
      let n;
      while ((n = walker.nextNode())) queue.push(n);
    }
    if (!working && queue.length) {
      working = true;
      setTimeout(work, 0);
    }
  }

  // Convert in small time slices so big pages stay responsive.
  function work() {
    const until = performance.now() + 12;
    while (queue.length && performance.now() < until) convertTextNode(queue.shift());
    if (queue.length && enabled) setTimeout(work, 0);
    else working = false;
  }

  function convertTextNode(node) {
    if (!enabled || !node.isConnected || tracked.has(node) || !/[A-Za-z]/.test(node.data)) return;
    const wrap = document.createElement('span');
    wrap.className = 'kk-wrap';
    fill(wrap, node.data);
    node.after(wrap);
    tracked.set(node, wrap);
    node.data = '';
  }

  function fill(wrap, text) {
    original.set(wrap, text);
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const m of text.matchAll(WORD_RE)) {
      if (m.index > last) frag.append(text.slice(last, m.index));
      frag.append(makeWord(m[0]));
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.append(text.slice(last));
    wrap.replaceChildren(frag);
  }

  function makeWord(word) {
    const { kana, guessed } = converter.convert(word);
    const ruby = document.createElement('ruby');
    ruby.className = guessed ? 'kk-w kk-guess' : 'kk-w';
    ruby.append(kana);
    const rt = document.createElement('rt');
    rt.textContent = word;
    ruby.append(rt);
    return ruby;
  }

  // ------------------------------------------------------------ page changes
  function onMutations(records) {
    let removedElements = false;
    for (const r of records) {
      if (r.type === 'characterData') {
        if (r.target.data !== '') pending.add(r.target); // page changed text (ours sets it to '')
        continue;
      }
      for (const n of r.addedNodes) {
        if (n.nodeType === Node.ELEMENT_NODE && n.classList.contains('kk-wrap')) continue;
        pending.add(n);
      }
      for (const n of r.removedNodes) {
        if (n.nodeType === Node.TEXT_NODE && tracked.has(n)) {
          tracked.get(n).remove();
          tracked.delete(n);
        } else if (n.nodeType === Node.ELEMENT_NODE) removedElements = true;
      }
    }
    if (removedElements) sweep();
    if (pending.size && !flushTimer) flushTimer = setTimeout(flush, 150);
  }

  function sweep() {
    for (const [node, wrap] of tracked) {
      if (!node.isConnected) {
        if (wrap.isConnected) wrap.remove();
        tracked.delete(node);
      }
    }
  }

  function flush() {
    flushTimer = 0;
    if (!enabled) return;
    for (const n of pending) {
      if (!n.isConnected) continue;
      const wrap = tracked.get(n);
      if (wrap) {
        if (n.data === '') continue;
        if (wrap.isConnected && wrap.previousSibling === n) {
          fill(wrap, n.data); // page updated its text: re-render
          n.data = '';
          continue;
        }
        wrap.remove();
        tracked.delete(n);
      }
      enqueue(n);
    }
    pending.clear();
  }

  // ------------------------------------------------------------ hover tip
  let tip = null;
  let tipFor = null;

  function showTip(w) {
    if (tipFor === w) return;
    tipFor = w;
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'kk-tip';
      tip.setAttribute('aria-hidden', 'true');
    }
    if (!tip.isConnected) document.documentElement.append(tip);
    const en = w.querySelector('rt')?.textContent || '';
    const kana = w.firstChild?.nodeValue || '';
    const enEl = document.createElement('span');
    enEl.className = 'kk-tip-en';
    enEl.textContent = en;
    tip.replaceChildren(enEl);
    if (settings.romaji) {
      const ro = document.createElement('span');
      ro.className = 'kk-tip-ro';
      ro.textContent = E.toRomaji(kana) + (w.classList.contains('kk-guess') ? '  · guessed' : '');
      tip.append(ro);
    }
    const r = w.getBoundingClientRect();
    const below = r.top < 64;
    tip.classList.toggle('kk-below', below);
    tip.style.left = `${Math.min(Math.max(r.left + r.width / 2, 60), innerWidth - 60)}px`;
    tip.style.top = `${below ? r.bottom : r.top}px`;
    tip.classList.add('kk-show');
  }

  function hideTip() {
    tipFor = null;
    tip?.classList.remove('kk-show');
  }

  document.addEventListener(
    'mouseover',
    (e) => {
      if (!enabled) return;
      const w = e.target.closest?.('ruby.kk-w');
      if (w) showTip(w);
      else hideTip();
    },
    true,
  );
  addEventListener('scroll', hideTip, { passive: true, capture: true });

  // ------------------------------------------------------------ messages
  function state() {
    return {
      enabled,
      host: location.hostname,
      words: enabled ? document.querySelectorAll('ruby.kk-w').length : 0,
      guessed: enabled ? document.querySelectorAll('ruby.kk-w.kk-guess').length : 0,
    };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
    if (msg.type === 'ping') respond(true);
    else if (msg.type === 'getState') respond(state());
    else if (msg.type === 'toggle') {
      enabled ? disable() : enable();
      respond(state());
    } else if (msg.type === 'setEnabled') {
      msg.enabled ? enable() : disable();
      respond(state());
    }
  });
})();
