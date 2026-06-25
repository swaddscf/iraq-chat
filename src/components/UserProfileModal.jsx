import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar } from 'lucide-react';
import { getAvatarColor, getInitials, formatLastSeen, formatDateSeparator } from '../lib/utils';

export default function UserProfileModal({ user, profile, messageCount, onClose }) {
  return (
    <AnimatePresence>
      {user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={e => e.stopPropagation()}
            className="bg-[#0d1320] border border-white/10 rounded-2xl w-full max-w-sm max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="relative h-24 bg-gradient-to-br from-emerald-600/30 via-teal-600/20 to-amber-500/10">
              <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition-colors"><X size={16} /></button>
            </div>
            <div className="px-5 pb-5 -mt-12 text-center">
              <div className={`w-20 h-20 mx-auto rounded-full bg-gradient-to-br ${getAvatarColor(profile?.username)} flex items-center justify-center text-white font-bold text-2xl border-4 border-[#0d1320] overflow-hidden shadow-xl`}>
                {profile?.avatar_url ? <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" /> : getInitials(profile?.username)}
              </div>
              <h2 className="text-white font-bold text-lg mt-3">{profile?.full_name || profile?.username || 'مستخدم'}</h2>
              <p className="text-emerald-400 text-sm">@{profile?.username || 'username'}</p>
              {profile?.bio && <p className="text-gray-400 text-sm mt-2">{profile.bio}</p>}
              <div className="flex items-center justify-center gap-1.5 mt-2">
                <div className={`w-2 h-2 rounded-full ${profile?.is_online ? 'bg-green-500' : 'bg-gray-500'}`} />
                <span className={`text-xs ${profile?.is_online ? 'text-green-400' : 'text-gray-500'}`}>{formatLastSeen(profile?.last_seen, profile?.is_online)}</span>
              </div>
              <div className="flex justify-center gap-6 mt-4 py-3 border-t border-white/5">
                <div className="flex flex-col items-center"><span className="text-white font-bold text-lg">{messageCount}</span><span className="text-gray-500 text-xs">رسالة</span></div>
                <div className="flex flex-col items-center"><Calendar size={20} className="text-gray-500 mb-1" /><span className="text-gray-500 text-xs">{formatDateSeparator(profile?.created_at)}</span></div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
