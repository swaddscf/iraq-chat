import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Megaphone, Info, AlertTriangle, CheckCircle } from 'lucide-react';

export default function AnnouncementBanner() {
  const [announcement, setAnnouncement] = useState(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/announcements')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (cancelled || !data || !data.announcements || !Array.isArray(data.announcements)) return;
        if (data.announcements.length === 0) return;
        try {
          const dismissedIds = JSON.parse(localStorage.getItem('iraqchat_dismissed_announcements') || '[]');
          const visible = data.announcements.find(a => !dismissedIds.includes(a.id));
          if (visible && !cancelled) setAnnouncement(visible);
        } catch {}
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const handleDismiss = () => {
    if (!announcement?.dismissible) return;
    try {
      const dismissedIds = JSON.parse(localStorage.getItem('iraqchat_dismissed_announcements') || '[]');
      if (!dismissedIds.includes(announcement.id)) {
        dismissedIds.push(announcement.id);
        localStorage.setItem('iraqchat_dismissed_announcements', JSON.stringify(dismissedIds));
      }
    } catch {}
    setDismissed(true);
  };

  if (!announcement || dismissed) return null;

  const icons = { info: Info, warning: AlertTriangle, success: CheckCircle, announcement: Megaphone };
  const colors = {
    info: 'from-sky-500/20 to-blue-500/10 border-sky-500/30',
    warning: 'from-amber-500/20 to-orange-500/10 border-amber-500/30',
    success: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30',
    announcement: 'from-purple-500/20 to-fuchsia-500/10 border-purple-500/30',
  };
  const iconColors = { info: 'text-sky-400', warning: 'text-amber-400', success: 'text-emerald-400', announcement: 'text-purple-400' };
  const Icon = icons[announcement.type] || Megaphone;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{ opacity: 0, height: 0 }}
        className={`bg-gradient-to-r ${colors[announcement.type] || colors.info} border-b backdrop-blur-sm px-4 py-2 flex items-center gap-3 overflow-hidden`}
      >
        <Icon size={16} className={`flex-shrink-0 ${iconColors[announcement.type] || 'text-sky-400'}`} />
        <div className="flex-1 min-w-0">
          {announcement.title && <p className="text-white font-semibold text-xs">{announcement.title}</p>}
          <p className="text-gray-300 text-xs truncate">{announcement.content}</p>
        </div>
        {announcement.dismissible && (
          <button onClick={handleDismiss} className="flex-shrink-0 text-gray-400 hover:text-white transition-colors">
            <X size={14} />
          </button>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
