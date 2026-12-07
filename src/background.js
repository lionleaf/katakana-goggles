// Keyboard shortcut + toolbar badge.

async function ensureContentScript(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'ping' });
  } catch {
    // Tab was open before the extension was installed/reloaded.
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['src/content.css'] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['src/engine.js', 'src/content.js'] });
  }
}

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'toggle-katakana') return;
  if (!tab) [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  try {
    await ensureContentScript(tab.id);
    await chrome.tabs.sendMessage(tab.id, { type: 'toggle' });
  } catch {
    // chrome:// pages, the Web Store, etc. can't be scripted.
  }
});

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === 'status' && sender.tab && sender.frameId === 0) {
    const tabId = sender.tab.id;
    chrome.action.setBadgeText({ tabId, text: msg.enabled ? 'カ' : '' });
    chrome.action.setBadgeBackgroundColor({ tabId, color: '#c8414f' });
  }
});
