const AVATAR_COLORS = [
  'from-rose-400 to-pink-600', 'from-orange-400 to-red-600', 'from-amber-400 to-orange-600',
  'from-lime-400 to-green-600', 'from-emerald-400 to-teal-600', 'from-cyan-400 to-blue-600',
  'from-sky-400 to-indigo-600', 'from-violet-400 to-purple-600', 'from-fuchsia-400 to-pink-600',
  'from-indigo-400 to-blue-600',
];
const NAME_COLORS = ['#f43f5e','#f97316','#eab308','#84cc16','#10b981','#06b6d4','#0ea5e9','#8b5cf6','#d946ef','#6366f1'];

export function getAvatarColor(username) {
  if (!username) return AVATAR_COLORS[5];
  let hash = 0;
  for (let i = 0; i < username.length; i++) hash = username.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
export function getNameColor(username) {
  if (!username) return NAME_COLORS[4];
  let hash = 0;
  for (let i = 0; i < username.length; i++) hash = username.charCodeAt(i) + ((hash << 5) - hash);
  return NAME_COLORS[Math.abs(hash) % NAME_COLORS.length];
}
export function getInitials(name) { return name ? name.charAt(0).toUpperCase() : '?'; }
export function formatTimestamp(ts) {
  if (!ts) return '';
  const d = new Date(ts); const h = d.getHours(); const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'م' : 'ص'; const h12 = h % 12 || 12;
  return `${h12}:${m} ${ampm}`;
}
export function formatDateSeparator(ts) {
  if (!ts) return '';
  const d = new Date(ts); const today = new Date(); const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'اليوم';
  if (d.toDateString() === yesterday.toDateString()) return 'أمس';
  const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}
export function formatLastSeen(ts, isOnline) {
  if (isOnline) return 'متصل الآن'; if (!ts) return 'غير متصل';
  const d = new Date(ts); const now = new Date(); const diffMin = Math.floor((now - d) / 60000);
  const diffHr = Math.floor(diffMin / 60); const diffDay = Math.floor(diffHr / 24);
  if (diffMin < 1) return 'قبل لحظات'; if (diffMin < 60) return `قبل ${diffMin} دقيقة`;
  if (diffHr < 24) return `قبل ${diffHr} ساعة`; if (diffDay < 7) return `قبل ${diffDay} يوم`;
  const months = ['ينا','فبر','مار','أبر','ماي','يون','يول','أغس','سبت','أكت','نوف','ديس'];
  return `${d.getDate()} ${months[d.getMonth()]}`;
}
export function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const m = Math.floor(seconds / 60); const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}
export function playNotificationSound() {
  try {
    const settings = getSettings();
    if (settings.sound === false) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.15);
  } catch {}
}
export function getProfileCompletion(profile) {
  if (!profile) return 0;
  const fields = ['username','full_name','bio','phone','avatar_url'];
  const filled = fields.filter(f => profile[f] && String(profile[f]).trim().length > 0).length;
  return Math.round((filled / fields.length) * 100);
}
export function shouldShowDateSeparator(currentMsg, prevMsg) {
  if (!prevMsg) return true;
  return new Date(currentMsg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
}
export function getSettings() {
  try { return JSON.parse(localStorage.getItem('iraqchat_settings') || '{}'); } catch { return {}; }
}
export function saveSettings(settings) { localStorage.setItem('iraqchat_settings', JSON.stringify(settings)); }
export function getBlockedUsers() {
  try { return JSON.parse(localStorage.getItem('iraqchat_blocked') || '[]'); } catch { return []; }
}
export function blockUser(userId) {
  const blocked = getBlockedUsers(); if (!blocked.includes(userId)) { blocked.push(userId); localStorage.setItem('iraqchat_blocked', JSON.stringify(blocked)); }
}
export function unblockUser(userId) {
  localStorage.setItem('iraqchat_blocked', JSON.stringify(getBlockedUsers().filter(id => id !== userId)));
}
export function isUserBlocked(userId) { return getBlockedUsers().includes(userId); }
export const QUICK_REACTIONS = ['❤️','👍','😂','🔥','🎉','🙏','😍','😮'];
export const EMOJI_CATEGORIES = {
  'الابتسامات': ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩','😘','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒','🙄','😬'],
  'الإيماءات': ['👍','👎','👌','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇','☝️','✋','🤚','🖐️','🖖','👋','🤝','🙏','✍️','💪','👀','👁️','👅','👄'],
  'القلوب': ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟','♥️','💌','💋','💍','💎'],
  'الحيوانات': ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦆','🦅','🦉','🐺','🐴','🦄','🐝','🦋','🐢','🐍'],
  'الطعام': ['🍏','🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🍆','🥑','🥦','🥕','🌽','🥔','🍞','🧀','🍳','🍔','🍟','🍕','🌮','🍰','🎂','🍦','☕','🍺'],
  'النشاطات': ['⚽','🏀','🏈','⚾','🎾','🏐','🏉','🎱','🏓','🏸','🏒','🥅','⛳','🏹','🎣','🥊','🥋','🎽','🛹','⛸️','🥌','🎿','🏂','🏆','🥇','🥈','🥉','🎖️','🏅','🎫','🎮','🎲','🎵','🎶','🎤'],
  'الأماكن': ['🌍','🌎','🌏','🌐','🗺️','🏔️','⛰️','🌋','🏕️','🏖️','🏝️','🏞️','🏟️','🏛️','🏠','🏡','🏢','🏥','🏦','🏨','🏫','🏭','🏯','🏰','🗼','🗽','⛪','🕌','🛕','🕍'],
  'الرموز': ['✅','❌','❎','✔️','✖️','➕','➖','➗','💯','🔴','🟠','🟡','🟢','🔵','🟣','⚫','⚪','🔺','🔻','🔶','🔷','💎','⚙️','🔧','🔨','✨','🌟','⭐','🔥','💥','💢','💧','⚡','🎉','🎊'],
};
