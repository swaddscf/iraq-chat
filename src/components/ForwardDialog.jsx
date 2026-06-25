import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Send, CornerUpRight, Bookmark } from 'lucide-react';
import { getAvatarColor, getInitials } from '../lib/utils';

export default function ForwardDialog({ open, onClose, onForward, privateChats, currentUser }) {
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/user-search?q=${encodeURIComponent(search)}`);
        const data = await res.json();
        setSearchResults(Array.isArray(data) ? data : []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const handleSelect = (user) => {
    onForward(user);
    onClose();
  };

  const handleSelfChat = () => {
    onForward({ id: currentUser?.id, username: currentUser?.user_metadata?.username || 'me', full_name: 'الرسائل المحفوظة', is_self: true });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: 50, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 50, scale: 0.95 }}
            onClick={e => e.stopPropagation()}
            className="bg-[#0d1320] border border-white/10 rounded-t-2xl sm:rounded-2xl w-full max-w-md shadow-2xl flex flex-col max-h-[80vh]"
          >
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="text-white font-bold flex items-center gap-2">
                <CornerUpRight size={18} className="text-emerald-400" /> توجيه الرسالة
              </h3>
              <button onClick={onClose} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            <div className="p-3">
              <button
                onClick={handleSelfChat}
                className="w-full flex items-center gap-3 p-3 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl transition-colors mb-2"
              >
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
                  <Bookmark size={18} className="text-white" />
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold text-sm">الرسائل المحفوظة</p>
                  <p className="text-gray-500 text-xs">حفظ الرسالة لديك</p>
                </div>
              </button>

              <div className="relative">
                <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="ابحث عن مستخدم بالاسم أو المعرف..."
                  autoFocus
                  className="w-full pr-9 pl-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 pb-3">
              {searching && <p className="text-center text-gray-500 text-sm py-4">جاري البحث...</p>}
              {!searching && search.trim() && searchResults.length === 0 && (
                <p className="text-center text-gray-500 text-sm py-4">لا توجد نتائج</p>
              )}
              {!searching && searchResults.map(u => (
                <button
                  key={u.id}
                  onClick={() => handleSelect(u)}
                  className="w-full flex items-center gap-3 p-2.5 hover:bg-white/5 rounded-xl transition-colors text-right"
                >
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(u.username)} flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0`}>
                    {u.avatar_url ? <img src={u.avatar_url} alt={u.username} className="w-full h-full object-cover" /> : getInitials(u.username)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm font-semibold truncate">{u.full_name || u.username}</p>
                    <p className="text-emerald-400 text-xs">@{u.username}</p>
                  </div>
                  <Send size={16} className="text-gray-500 flex-shrink-0" />
                </button>
              ))}
              {!search.trim() && privateChats.length > 0 && (
                <div className="space-y-1">
                  <p className="text-gray-500 text-xs px-2 py-1">المحادثات الأخيرة</p>
                  {privateChats.map(c => (
                    <button
                      key={c.id}
                      onClick={() => handleSelect({ id: c.other_user.id, username: c.other_user.username, full_name: c.other_user.username, avatar_url: c.other_user.avatar })}
                      className="w-full flex items-center gap-3 p-2.5 hover:bg-white/5 rounded-xl transition-colors text-right"
                    >
                      <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(c.other_user.username)} flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0`}>
                        {c.other_user.avatar ? <img src={c.other_user.avatar} alt="" className="w-full h-full object-cover" /> : getInitials(c.other_user.username)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-white text-sm font-semibold truncate">{c.other_user.username}</p>
                        <p className="text-gray-500 text-xs truncate">{c.last_message || 'لا توجد رسائل'}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
