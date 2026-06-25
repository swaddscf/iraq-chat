// Local Storage Manager - Complete settings persistence

const STORAGE_KEYS = {
  SETTINGS: 'iraqchat_settings',
  BLOCKED: 'iraqchat_blocked',
  DRAFTS: 'iraqchat_drafts',
  CACHE: 'iraqchat_cache',
  PWA: 'pwa_installed',
  VISITED: 'iraqchat_visited',
  RECENT_EMOJIS: 'iraqchat_recent_emojis',
  THEME: 'iraqchat_theme',
};

const DEFAULT_SETTINGS = {
  notifications: true,
  sound: true,
  darkMode: true,
  autoTranslate: false,
  showLastSeen: true,
  backgroundSync: true,
  sendOnEnter: true,
  compactMessages: false,
  wallpaper: 'default',
  fontSize: 'medium',
};

export function getSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SETTINGS) || '{}');
    return { ...DEFAULT_SETTINGS, ...saved };
  } catch { return { ...DEFAULT_SETTINGS }; }
}

export function saveSettings(settings) {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify({ ...getSettings(), ...settings }));
}

export function resetSettings() {
  localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
  return DEFAULT_SETTINGS;
}

export function getDraft(chatId = 'general') {
  try {
    const drafts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAFTS) || '{}');
    return drafts[chatId] || '';
  } catch { return ''; }
}

export function saveDraft(chatId = 'general', text) {
  try {
    const drafts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DRAFTS) || '{}');
    if (text && text.trim()) drafts[chatId] = text;
    else delete drafts[chatId];
    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));
  } catch {}
}

export function clearDraft(chatId = 'general') {
  saveDraft(chatId, '');
}

export function getBlockedUsers() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.BLOCKED) || '[]'); } catch { return []; }
}

export function blockUser(userId) {
  const blocked = getBlockedUsers();
  if (!blocked.includes(userId)) { blocked.push(userId); localStorage.setItem(STORAGE_KEYS.BLOCKED, JSON.stringify(blocked)); }
}

export function unblockUser(userId) {
  localStorage.setItem(STORAGE_KEYS.BLOCKED, JSON.stringify(getBlockedUsers().filter(id => id !== userId)));
}

export function isUserBlocked(userId) { return getBlockedUsers().includes(userId); }

export function getRecentEmojis() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEYS.RECENT_EMOJIS) || '[]'); } catch { return []; }
}

export function addRecentEmoji(emoji) {
  const recent = getRecentEmojis().filter(e => e !== emoji);
  recent.unshift(emoji);
  localStorage.setItem(STORAGE_KEYS.RECENT_EMOJIS, JSON.stringify(recent.slice(0, 24)));
}

export function getCache(key) {
  try {
    const cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.CACHE) || '{}');
    const item = cache[key];
    if (!item) return null;
    if (item.expiry && Date.now() > item.expiry) { delete cache[key]; localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(cache)); return null; }
    return item.value;
  } catch { return null; }
}

export function setCache(key, value, ttlMs = 60000) {
  try {
    const cache = JSON.parse(localStorage.getItem(STORAGE_KEYS.CACHE) || '{}');
    cache[key] = { value, expiry: ttlMs ? Date.now() + ttlMs : null };
    localStorage.setItem(STORAGE_KEYS.CACHE, JSON.stringify(cache));
  } catch {}
}

export function clearCache() { localStorage.removeItem(STORAGE_KEYS.CACHE); }

export function getStorageInfo() {
  let total = 0;
  try {
    for (let key in localStorage) {
      if (localStorage.hasOwnProperty(key)) {
        total += (localStorage[key].length + key.length) * 2;
      }
    }
  } catch {}
  return { used: total, usedFormatted: formatBytes(total) };
}

export function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B','KB','MB','GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function clearAllAppData() {
  Object.values(STORAGE_KEYS).forEach(key => {
    if (key !== STORAGE_KEYS.VISITED) localStorage.removeItem(key);
  });
}

export { STORAGE_KEYS, DEFAULT_SETTINGS };
