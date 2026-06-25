// Browser Push Notifications & Background Sync

let permissionRequested = false;

export function getNotificationPermission() {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  if (permissionRequested) return Notification.permission === 'granted';
  permissionRequested = true;
  try { return (await Notification.requestPermission()) === 'granted'; } catch { return false; }
}

export function showBrowserNotification(title, body, options = {}) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible' && !options.force) return;
  try {
    const n = new Notification(title, { body, icon: '/favicon.svg', badge: '/favicon.svg', tag: options.tag || 'iraqchat', dir: 'rtl', lang: 'ar', ...options });
    n.onclick = () => { window.focus(); options.onClick?.(); n.close(); };
    setTimeout(() => { try { n.close(); } catch {} }, 8000);
  } catch {}
}

export function isTabVisible() { return document.visibilityState === 'visible'; }

export function onVisibilityChange(callback) {
  const handler = () => callback(document.visibilityState === 'visible');
  document.addEventListener('visibilitychange', handler);
  return () => document.removeEventListener('visibilitychange', handler);
}

export function extractMentions(text) {
  if (!text) return [];
  return (text.match(/@([\w\u0600-\u06FF]+)/g) || []).map(m => m.substring(1));
}
export function isMentioned(text, username) {
  if (!text || !username) return false;
  return extractMentions(text).some(m => m.toLowerCase() === username.toLowerCase());
}
export function parseTextWithMentions(text) {
  if (!text) return [{ type: 'text', value: '' }];
  const parts = []; const regex = /@([\w\u0600-\u06FF]+)|([^@]+|@(?![\w\u0600-\u06FF]))/g; let m;
  while ((m = regex.exec(text)) !== null) {
    if (m[1]) parts.push({ type: 'mention', value: m[1] });
    else if (m[2]) parts.push({ type: 'text', value: m[2] });
  }
  return parts;
}

export function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 B';
  const units = ['B','KB','MB','GB']; const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const h = Math.floor(seconds / 3600); const m = Math.floor((seconds % 3600) / 60); const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
  return `${m}:${s.toString().padStart(2,'0')}`;
}

export function validateMediaFile(file, type = 'image') {
  const limits = {
    image: { maxSize: 10*1024*1024, types: ['image/jpeg','image/png','image/webp','image/gif'] },
    video: { maxSize: 100*1024*1024, types: ['video/mp4','video/webm','video/ogg','video/quicktime'] },
    voice: { maxSize: 20*1024*1024, types: ['audio/webm','audio/ogg','audio/mpeg','audio/wav'] },
  };
  const config = limits[type] || limits.image;
  if (file.size > config.maxSize) return { valid: false, error: `حجم الملف كبير جداً (الحد ${formatFileSize(config.maxSize)})` };
  if (!config.types.includes(file.type)) return { valid: false, error: 'نوع الملف غير مدعوم' };
  return { valid: true };
}

export async function copyToClipboard(text) {
  try { if (navigator.clipboard) { await navigator.clipboard.writeText(text); return true; } } catch {}
  try {
    const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); return true;
  } catch { return false; }
}

export function vibrate(pattern = 50) { try { if ('vibrate' in navigator) navigator.vibrate(pattern); } catch {} }

// PWA Install detection
let deferredPrompt = null;

export function initPWAInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    window.dispatchEvent(new CustomEvent('pwa-install-available'));
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    window.dispatchEvent(new CustomEvent('pwa-installed'));
  });
}

export function isPWAInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches ||
         window.navigator.standalone === true ||
         localStorage.getItem('pwa_installed') === 'true';
}

export async function promptPWAInstall() {
  if (!deferredPrompt) return false;
  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  deferredPrompt = null;
  if (outcome === 'accepted') {
    localStorage.setItem('pwa_installed', 'true');
    return true;
  }
  return false;
}

export function hasInstallPrompt() { return !!deferredPrompt; }
