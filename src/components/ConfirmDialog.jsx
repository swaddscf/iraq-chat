import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmDialog({ open, title, message, confirmText, cancelText, onConfirm, onCancel, danger = true }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onCancel}
          className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            onClick={e => e.stopPropagation()}
            className="bg-[#0d1320] border border-white/10 rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl"
          >
            <div className={`w-14 h-14 mx-auto rounded-full flex items-center justify-center mb-4 ${danger ? 'bg-red-500/10' : 'bg-amber-500/10'}`}>
              <AlertTriangle size={28} className={danger ? 'text-red-400' : 'text-amber-400'} />
            </div>
            <h3 className="text-white font-bold text-lg mb-1">{title}</h3>
            <p className="text-gray-400 text-sm mb-5">{message}</p>
            <div className="flex gap-3">
              <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl bg-white/5 text-gray-300 font-medium text-sm hover:bg-white/10 transition-colors">{cancelText || 'إلغاء'}</button>
              <button onClick={onConfirm} className={`flex-1 py-2.5 rounded-xl text-white font-semibold text-sm transition-colors ${danger ? 'bg-red-500 hover:bg-red-600' : 'bg-emerald-500 hover:bg-emerald-600'}`}>{confirmText || 'تأكيد'}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
