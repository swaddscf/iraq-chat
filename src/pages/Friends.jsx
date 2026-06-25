import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Search, MessageCircle, Bookmark, Loader2, UserPlus, Trash2 } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { getAvatarColor, getInitials, formatLastSeen } from '../lib/utils';

export default function Friends() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [toast, setToast] = useState('');

  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const fetchChats = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetch('/api/private-chats', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) setChats(data);
    } catch (err) {
      console.error('Fetch chats error:', err);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { fetchChats(); }, [fetchChats]);

  useEffect(() => {
    if (!search.trim()) { setSearchResults([]); return; }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/user-search?q=${encodeURIComponent(search)}`);
        const data = await res.json();
        setSearchResults(Array.isArray(data) ? data : []);
      } catch { setSearchResults([]); }
      finally { setSearching(false); }
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const openChat = async (otherUser) => {
    try {
      const token = await getToken();
      const res = await fetch('/api/private-chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          other_user_id: otherUser.id,
          other_username: otherUser.username,
          other_avatar: otherUser.avatar_url,
          my_username: profile?.username,
          my_avatar: profile?.avatar_url,
        }),
      });
      const data = await res.json();
      if (data?.id) navigate(`/chat/private/${data.id}`);
    } catch (err) { console.error('Open chat error:', err); showToast('فشل فتح المحادثة'); }
  };

  const openSelfChat = async () => {
    try {
      const token = await getToken();
      const res = await fetch('/api/private-chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          other_user_id: user.id,
          other_username: profile?.username,
          other_avatar: profile?.avatar_url,
          my_username: profile?.username,
          my_avatar: profile?.avatar_url,
        }),
      });
      const data = await res.json();
      if (data?.id) navigate(`/chat/private/${data.id}`);
    } catch (err) { console.error('Self chat error:', err); }
  };

  const deleteChat = async (chatId) => {
    try {
      const token = await getToken();
      await fetch('/api/private-chats', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ chat_id: chatId }),
      });
      setChats(prev => prev.filter(c => c.id !== chatId));
      showToast('تم حذف المحادثة');
    } catch (err) { console.error('Delete chat error:', err); }
    setDeleteConfirm(null);
  };

  return (
    <div className="min-h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto pb-8">
        <div className="sticky top-0 z-20 bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate('/chat')} className="text-gray-400 hover:text-emerald-400 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-white font-bold text-lg flex-1">المحادثات الخاصة</h1>
        </div>

        <div className="p-4">
          <div className="relative mb-4">
            <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="ابحث عن مستخدم بالاسم أو المعرف..."
              className="w-full pr-10 pl-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500/50 outline-none text-sm"
            />
          </div>

          <button
            onClick={openSelfChat}
            className="w-full flex items-center gap-3 p-3 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-xl transition-colors mb-4"
          >
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center flex-shrink-0">
              <Bookmark size={22} className="text-white" />
            </div>
            <div className="text-right">
              <p className="text-white font-semibold text-sm">الرسائل المحفوظة</p>
              <p className="text-gray-500 text-xs">محادثتك مع نفسك - احفظ الرسائل المهمة</p>
            </div>
          </button>

          {searching && <div className="flex justify-center py-6"><Loader2 size={24} className="text-emerald-500 animate-spin" /></div>}

          {!searching && search.trim() && (
            <div className="space-y-1 mb-4">
              <p className="text-gray-500 text-xs px-2 py-1">نتائج البحث</p>
              {searchResults.length === 0 ? (
                <p className="text-center text-gray-500 text-sm py-6">لا توجد نتائج</p>
              ) : searchResults.map(u => (
                <motion.div
                  key={u.id}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-3 p-2.5 hover:bg-white/5 rounded-xl transition-colors"
                >
                  <button
                    onClick={() => navigate(`/profile/${u.id}`)}
                    className={`w-11 h-11 rounded-full bg-gradient-to-br ${getAvatarColor(u.username)} flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0`}
                  >
                    {u.avatar_url ? <img src={u.avatar_url} alt={u.username} className="w-full h-full object-cover" /> : getInitials(u.username)}
                  </button>
                  <button onClick={() => navigate(`/profile/${u.id}`)} className="min-w-0 flex-1 text-right">
                    <p className="text-white text-sm font-semibold truncate">{u.full_name || u.username}</p>
                    <p className="text-emerald-400 text-xs">@{u.username}</p>
                  </button>
                  {u.id !== user?.id && (
                    <button
                      onClick={() => openChat(u)}
                      className="flex-shrink-0 w-9 h-9 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 flex items-center justify-center transition-colors"
                      title="محادثة"
                    >
                      <MessageCircle size={18} />
                    </button>
                  )}
                </motion.div>
              ))}
            </div>
          )}

          {!search.trim() && (
            <div>
              <p className="text-gray-500 text-xs px-2 py-1 mb-1">المحادثات</p>
              {loading ? (
                <div className="flex justify-center py-8"><Loader2 size={24} className="text-emerald-500 animate-spin" /></div>
              ) : chats.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto rounded-full bg-white/5 flex items-center justify-center mb-3">
                    <MessageCircle size={28} className="text-gray-500" />
                  </div>
                  <p className="text-gray-500 text-sm mb-1">لا توجد محادثات بعد</p>
                  <p className="text-gray-600 text-xs">ابحث عن مستخدم وابدأ محادثة خاصة!</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {chats.map(c => (
                    <motion.div
                      key={c.id}
                      initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                      className="flex items-center gap-3 p-2.5 hover:bg-white/5 rounded-xl transition-colors group"
                    >
                      <button
                        onClick={() => navigate(`/chat/private/${c.id}`)}
                        className={`w-12 h-12 rounded-full bg-gradient-to-br ${getAvatarColor(c.other_user?.username)} flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0`}
                      >
                        {c.other_user?.avatar ? <img src={c.other_user.avatar} alt="" className="w-full h-full object-cover" /> : getInitials(c.other_user?.username)}
                      </button>
                      <button onClick={() => navigate(`/chat/private/${c.id}`)} className="min-w-0 flex-1 text-right">
                        <p className="text-white text-sm font-semibold truncate">
                          {c.user1_id === c.user2_id ? 'الرسائل المحفوظة' : (c.other_user?.username || 'مستخدم')}
                        </p>
                        <p className="text-gray-500 text-xs truncate">{c.last_message || 'لا توجد رسائل بعد'}</p>
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(c.id)}
                        className="flex-shrink-0 w-9 h-9 rounded-full bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400 flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteConfirm}
        title="حذف المحادثة؟"
        message="سيتم حذف جميع الرسائل في هذه المحادثة نهائياً."
        confirmText="حذف"
        onConfirm={() => deleteChat(deleteConfirm)}
        onCancel={() => setDeleteConfirm(null)}
      />

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">{toast}</div>
      )}
    </div>
  );
}
