// Format date in Arabic
export const formatDateAr = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  const diffTime = Math.abs(now - d);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    // Today
    return d.toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' });
  } else if (diffDays === 1) {
    return 'أمس';
  } else if (diffDays < 7) {
    return `${diffDays} أيام`;
  }
  return d.toLocaleDateString('ar-IQ');
};

// Validate email
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Truncate text
export const truncate = (text, length = 50) => {
  if (!text) return '';
  return text.length > length ? text.substring(0, length) + '...' : text;
};

// Format number
export const formatNumber = (num) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

// Debounce function
export const debounce = (func, delay = 300) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

// Quick reactions
export const QUICK_REACTIONS = ['❤️', '👍', '😂', '🔥', '🎉', '🙏', '😍', '😮'];

// Message type detection
export const getMessageType = (message) => {
  if (message.voice_url) return 'voice';
  if (message.video_url) return 'video';
  if (message.image_url) return 'image';
  return 'text';
};

// Safe JSON parse
export const safeParse = (json, defaultValue = null) => {
  try {
    return JSON.parse(json);
  } catch {
    return defaultValue;
  }
};

// Generate unique ID
export const generateId = () => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Check if user is online
export const isUserOnline = (lastSeen) => {
  if (!lastSeen) return false;
  const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000);
  return new Date(lastSeen) > twoMinAgo;
};
