import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Languages, Trash2, X, Check, Reply, Edit2, Forward, UserX, Image as ImageIcon, Pin, Star, Flag } from 'lucide-react';
import { useState } from 'react';
import { QUICK_REACTIONS } from '../lib/utils';

export default function MessageActions({
  message, isOwn, onClose, onDelete, onTranslate, onCopy,
  onReply, onEdit, onForward, onReact, onBlock, onPin, onStar, onReport
}) {
  const [copied, setCopied] = useState(false);
  const [translating, setTranslating] = useState(false);

  const handleCopy = () => {
    if (message?.text) {
      navigator.clipboard.writeText(message.text).catch(() => {});
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
    onCopy?.(message);
  };

  const handleTranslate = async () => {
    setTranslating(true);
    try { await onTranslate(message); } finally { setTranslating(false); }
    onClose();
  };

  const actions = [
    { icon: Reply, label: 'رد', onClick: () => { onReply?.(message); onClose(); }, show: true, color: 'text-sky-400' },
    { icon: copied ? Check : Copy, label: copied ? 'تم النسخ' : 'نسخ', onClick: handleCopy, show: !!message?.text, color: 'text-cyan-400' },
    { icon: Languages, label: translating ? '...' : 'ترجمة', onClick: handleTranslate, show: !!message?.text, color: 'text-amber-400' },
    { icon: Pin, label: 'تثبيت', onClick: () => { onPin?.(message); onClose(); }, show: true, color: 'text-emerald-400' },
    { icon: Star, label: 'تمييز', onClick: () => { onStar?.(message); onClose(); }, show: true, color: 'text-yellow-400' },
    { icon: Edit2, label: 'تعديل', onClick: () => { onEdit?.(message); onClose(); }, show: isOwn && !!message?.text, color: 'text-emerald-400' },
    { icon: Forward, label: 'توجيه', onClick: () => { onForward?.(message); onClose(); }, show: !!message?.text, color: 'text-indigo-400' },
    { icon: Flag, label: 'إبلاغ', onClick: () => { onReport?.(message); onClose(); }, show: !isOwn, color: 'text-orange-400' },
    { icon: UserX, label: 'حظر', onClick: () => { onBlock?.(message); onClose(); }, show: !isOwn, color: 'text-orange-400' },
    { icon: Trash2, label: 'حذف', onClick: () => { onDelete?.(message); onClose(); }, show: isOwn, color: 'text-red-400' },
  ].filter(a => a.show);

  return (
    <AnimatePresence>
      {message && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[#0d1320] border-t border-white/10 rounded-t-2xl p-4 pb-6 sm:pb-4 shadow-2xl"
          >
            <div className="max-w-md mx-auto">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white font-semibold text-sm">إدارة الرسالة</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-white">
                  <X size={18} />
                </button>
              </div>

              <div className="mb-3 flex justify-center gap-1">
                {QUICK_REACTIONS.map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => { onReact?.(message, emoji); onClose(); }}
                    className="w-10 h-10 flex items-center justify-center text-xl hover:bg-white/10 rounded-full transition-colors hover:scale-125"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {message.text && (
                <div className="mb-3 p-3 bg-white/5 rounded-xl text-sm text-gray-300 max-h-24 overflow-y-auto">
                  {message.text}
                </div>
              )}
              {message.image_url && (
                <div className="mb-3 flex items-center gap-2 p-2 bg-white/5 rounded-xl">
                  <ImageIcon size={16} className="text-gray-400" />
                  <span className="text-sm text-gray-300">صورة</span>
                </div>
              )}
              <div className="grid grid-cols-5 gap-2">
                {actions.map((action, i) => (
                  <button
                    key={i}
                    onClick={action.onClick}
                    className="flex flex-col items-center gap-1.5 p-2.5 bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
                  >
                    <action.icon size={20} className={action.color} />
                    <span className="text-[10px] text-gray-300">{action.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
