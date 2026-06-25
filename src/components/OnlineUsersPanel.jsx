import { motion, AnimatePresence } from 'framer-motion';
import { X, Wifi, User as UserIcon } from 'lucide-react';
import { getAvatarColor, getInitials, formatLastSeen } from '../lib/utils';

export default function OnlineUsersPanel({ users, open, onClose, currentUser }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-sm bg-[#0d1320] border-l border-white/10 shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/10 flex-shrink-0">
              <div className="flex items-center gap-2"><Wifi size={20} className="text-emerald-400" /><h2 className="text-white font-bold text-base">المتصلون الآن</h2></div>
              <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={20} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3">
              {users.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center"><UserIcon size={40} className="text-gray-600 mb-3" /><p className="text-gray-500 text-sm">لا يوجد مستخدمون متصلون</p></div>
              ) : (
                <div className="space-y-1">
                  {users.map(u => (
                    <div key={u.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-colors">
                      <div className="relative flex-shrink-0">
                        <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${getAvatarColor(u.username)} flex items-center justify-center text-white font-bold overflow-hidden`}>
                          {u.avatar_url ? <img src={u.avatar_url} alt={u.username} className="w-full h-full object-cover" loading="lazy" /> : getInitials(u.username)}
                        </div>
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0d1320]" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-white text-sm font-semibold truncate">{u.full_name || u.username}{u.id === currentUser?.id && <span className="text-emerald-400 text-xs mr-2">(أنت)</span>}</p>
                        <p className="text-emerald-400 text-xs">@{u.username}</p>
                      </div>
                      <span className="text-xs text-gray-500 flex-shrink-0">{formatLastSeen(u.last_seen, u.is_online)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-3 border-t border-white/10 text-center flex-shrink-0"><p className="text-gray-500 text-xs">{users.length} مستخدم متصل الآن</p></div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
