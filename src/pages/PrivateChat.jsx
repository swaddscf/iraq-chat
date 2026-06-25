import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Send, Loader2, AlertCircle, X, Image as ImageIcon, Reply, Edit2, Smile, Mic, Play, Pause, Trash2, MoreVertical, Flag, Ban, VolumeX, Bookmark, MessageCircle, CornerUpRight } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import VoiceRecorder from '../components/VoiceRecorder';
import EmojiPicker from '../components/EmojiPicker';
import ConfirmDialog from '../components/ConfirmDialog';
import TextFormatter from '../components/TextFormatter';
import { formatTimestamp, getAvatarColor, getInitials, formatTime, formatDateSeparator, shouldShowDateSeparator, playNotificationSound } from '../lib/utils';

export default function PrivateChat() {
  const { id: chatId } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [chat, setChat] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [actionMsg, setActionMsg] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [toast, setToast] = useState('');
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const channelRef = useRef(null);

  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const fetchMessages = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetch(`/api/private-messages?chat_id=${chatId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data)) setMessages(data);
      else if (data.error) setError(data.error);
    } catch (err) { console.error('Fetch error:', err); }
    finally { setLoading(false); }
  }, [chatId, getToken]);

  const fetchChat = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetch('/api/private-chats', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        const c = data.find(c => c.id === parseInt(chatId));
        if (c) setChat(c);
      }
    } catch (err) { console.error('Fetch chat error:', err); }
  }, [chatId, getToken]);

  useEffect(() => { fetchChat(); fetchMessages(); }, [fetchChat, fetchMessages]);

  useEffect(() => {
    if (!user || !chatId) return;
    const channel = supabase.channel(`private-chat-${chatId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'private_messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
        setMessages(prev => prev.some(m => m.id === payload.new.id) ? prev : [...prev, payload.new]);
        if (payload.new.sender_id !== user.id) playNotificationSound();
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'private_messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
        setMessages(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'private_messages', filter: `chat_id=eq.${chatId}` }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== payload.old.id));
      })
      .subscribe();
    channelRef.current = channel;
    return () => { supabase.removeChannel(channel); };
  }, [user, chatId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const sendMessage = async (text) => {
    if (!text.trim() || sending) return;
    if (editingMsg) { await editMessage(editingMsg, text); return; }
    setSending(true); setError('');
    try {
      const token = await getToken();
      const body = { chat_id: parseInt(chatId), text: text.trim(), my_username: profile?.username, my_avatar: profile?.avatar_url };
      if (replyTo) { body.reply_to_id = replyTo.id; body.reply_to_text = replyTo.text; body.reply_to_voice = !!replyTo.voice_url; }
      const res = await fetch('/api/private-messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('فشل الإرسال');
      setInput(''); setReplyTo(null); setShowEmoji(false);
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  };

  const editMessage = async (msg, newText) => {
    if (!newText.trim()) return;
    setSending(true);
    try {
      const token = await getToken();
      await fetch('/api/private-messages', {
        method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: msg.id, text: newText.trim() }),
      });
      setInput(''); setEditingMsg(null); showToast('تم التعديل');
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  };

  const sendVoice = async (blob, duration) => {
    setSending(true); setError('');
    try {
      const token = await getToken();
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        const uploadRes = await fetch('/api/upload', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ fileName: `voice_${Date.now()}.webm`, fileBase64: base64, contentType: 'audio/webm', folder: 'voice-messages' }),
        });
        if (!uploadRes.ok) throw new Error('فشل رفع الصوت');
        const { url } = await uploadRes.json();
        const body = { chat_id: parseInt(chatId), voice_url: url, voice_duration: duration, my_username: profile?.username, my_avatar: profile?.avatar_url };
        if (replyTo) { body.reply_to_id = replyTo.id; body.reply_to_text = replyTo.text; body.reply_to_voice = !!replyTo.voice_url; }
        await fetch('/api/private-messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) });
        setReplyTo(null); setSending(false);
      };
      reader.readAsDataURL(blob);
    } catch (err) { setError(err.message); setSending(false); }
  };

  const sendImage = async (file) => {
    setSending(true); setError('');
    try {
      const token = await getToken();
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        const uploadRes = await fetch('/api/upload', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ fileName: `img_${Date.now()}.${file.name.split('.').pop()}`, fileBase64: base64, contentType: file.type, folder: 'posts' }),
        });
        if (!uploadRes.ok) throw new Error('فشل رفع الصورة');
        const { url } = await uploadRes.json();
        const body = { chat_id: parseInt(chatId), image_url: url, text: input.trim() || null, my_username: profile?.username, my_avatar: profile?.avatar_url };
        await fetch('/api/private-messages', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) });
        setInput(''); setSending(false);
      };
      reader.readAsDataURL(file);
    } catch (err) { setError(err.message); setSending(false); }
  };

  const deleteMessage = async (msg) => {
    try {
      const token = await getToken();
      await fetch('/api/private-messages', { method: 'DELETE', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ id: msg.id }) });
      showToast('تم حذف الرسالة');
    } catch (err) { setError(err.message); }
    setDeleteConfirm(null);
  };

  const handleReport = async (msg, reason) => {
    try {
      const token = await getToken();
      await fetch('/api/reports', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ reported_id: msg.sender_id, reported_username: msg.sender_username, reason, message_text: msg.text, chat_type: 'private' }) });
      showToast('تم إرسال البلاغ');
    } catch (err) { showToast('فشل إرسال البلاغ'); }
    setReportOpen(false); setActionMsg(null);
  };

  const handleBlock = async (msg) => {
    try {
      const token = await getToken();
      await fetch('/api/moderation', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ target_id: msg.sender_id, target_username: msg.sender_username, action: 'block' }) });
      showToast('تم حظر المستخدم');
    } catch (err) { showToast('فشل الحظر'); }
    setActionMsg(null);
  };

  const handleMute = async (msg) => {
    try {
      const token = await getToken();
      await fetch('/api/moderation', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ target_id: msg.sender_id, target_username: msg.sender_username, action: 'mute' }) });
      showToast('تم كتم المستخدم');
    } catch (err) { showToast('فشل الكتم'); }
    setActionMsg(null);
  };

  const isSelfChat = chat?.user1_id === chat?.user2_id;
  const otherUser = chat?.other_user || {};

  const groupedMessages = messages.map((msg, i) => {
    const prev = messages[i - 1];
    const isOwn = msg.sender_id === user?.id;
    const showDate = shouldShowDateSeparator(msg, prev);
    const showAvatar = !prev || prev.sender_id !== msg.sender_id || showDate || (new Date(msg.created_at) - new Date(prev.created_at) > 5 * 60 * 1000);
    return { ...msg, isOwn, showAvatar, showDate };
  });

  return (
    <div className="flex flex-col h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(16,185,129,0.3) 0%, transparent 50%)' }} />

      <div className="bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-3 py-2.5 flex items-center gap-2 z-20">
        <button onClick={() => navigate('/friends')} className="text-gray-400 hover:text-emerald-400 transition-colors flex-shrink-0">
          <ArrowLeft size={20} />
        </button>
        <button onClick={() => otherUser.id && navigate(`/profile/${otherUser.id}`)} className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(otherUser.username)} flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0`}>
            {isSelfChat ? <Bookmark size={18} /> : (otherUser.avatar ? <img src={otherUser.avatar} alt="" className="w-full h-full object-cover" /> : getInitials(otherUser.username))}
          </div>
          <div className="min-w-0 text-right">
            <h1 className="text-white font-bold text-sm truncate">{isSelfChat ? 'الرسائل المحفوظة' : (otherUser.username || 'مستخدم')}</h1>
            <p className="text-[11px] text-gray-400">{isSelfChat ? 'محادثتك مع نفسك' : 'محادثة خاصة'}</p>
          </div>
        </button>
        {!isSelfChat && (
          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-gray-300 transition-colors">
              <MoreVertical size={18} />
            </button>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setShowMenu(false)} />
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="absolute left-0 top-11 z-40 bg-[#1a2332] border border-white/10 rounded-xl shadow-xl py-1 w-40">
                  <button onClick={() => { setShowMenu(false); navigate(`/profile/${otherUser.id}`); }} className="w-full px-3 py-2 text-right text-sm text-gray-300 hover:bg-white/5">عرض الملف</button>
                  <button onClick={() => { setShowMenu(false); handleMute({ sender_id: otherUser.id, sender_username: otherUser.username }); }} className="w-full px-3 py-2 text-right text-sm text-orange-400 hover:bg-white/5 flex items-center gap-2"><VolumeX size={14} /> كتم</button>
                  <button onClick={() => { setShowMenu(false); handleBlock({ sender_id: otherUser.id, sender_username: otherUser.username }); }} className="w-full px-3 py-2 text-right text-sm text-red-400 hover:bg-white/5 flex items-center gap-2"><Ban size={14} /> حظر</button>
                </motion.div>
              </>
            )}
          </div>
        )}
      </div>

      <AnimatePresence>{error && (<motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="absolute top-14 left-1/2 -translate-x-1/2 z-30 bg-red-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg flex items-center gap-2"><AlertCircle size={14} />{error}<button onClick={() => setError('')}><X size={14} /></button></motion.div>)}</AnimatePresence>

      <div className="flex-1 overflow-y-auto py-4 relative z-10">
        {loading ? (
          <div className="flex items-center justify-center h-full"><Loader2 size={32} className="text-emerald-500 animate-spin" /></div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4"><MessageCircle size={36} className="text-emerald-400" /></div>
            <p className="text-gray-400 text-sm">لا توجد رسائل بعد. ابدأ المحادثة!</p>
          </div>
        ) : (
          <>
            {groupedMessages.map(msg => (
              <div key={msg.id}>
                {msg.showDate && (<div className="flex justify-center my-3"><span className="px-3 py-1 bg-white/5 rounded-full text-xs text-gray-400 border border-white/10">{formatDateSeparator(msg.created_at)}</span></div>)}
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-2 px-2 sm:px-4 py-1 ${msg.isOwn ? 'flex-row-reverse' : 'flex-row'}`} onContextMenu={e => { e.preventDefault(); setActionMsg(msg); }}>
                  <div className="flex-shrink-0 w-8">{msg.showAvatar && !msg.isOwn && (<div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getAvatarColor(msg.sender_username)} flex items-center justify-center text-white font-bold text-xs overflow-hidden`}>{msg.sender_avatar ? <img src={msg.sender_avatar} alt="" className="w-full h-full object-cover" /> : getInitials(msg.sender_username)}</div>)}</div>
                  <div className={`flex flex-col max-w-[75%] sm:max-w-[65%] ${msg.isOwn ? 'items-end' : 'items-start'}`}>
                    <div onMouseDown={e => { const t = setTimeout(() => setActionMsg(msg), 500); const c = () => clearTimeout(t); document.addEventListener('mouseup', c, { once: true }); document.addEventListener('touchend', c, { once: true }); document.addEventListener('mousemove', c, { once: true }); }} className={`relative rounded-2xl px-3 py-2 shadow-lg cursor-pointer select-none ${msg.isOwn ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-tr-md' : 'bg-[#1a2332] text-gray-100 rounded-tl-md border border-white/5'}`}>
                      {msg.forwarded_from && !msg.forwarded_hidden && (<div className={`mb-1 text-[10px] flex items-center gap-1 ${msg.isOwn ? 'text-white/60' : 'text-gray-500'}`}><CornerUpRight size={10} /> تم تحويله من {msg.forwarded_from}</div>)}
                      {msg.reply_to_id && (<div className={`mb-2 p-2 rounded-lg border-r-2 ${msg.isOwn ? 'bg-black/20 border-white/50' : 'bg-black/20 border-emerald-400'}`}><p className={`text-xs font-semibold ${msg.isOwn ? 'text-emerald-200' : 'text-emerald-400'}`}>{msg.sender_username}</p><p className={`text-xs truncate ${msg.isOwn ? 'text-white/70' : 'text-gray-400'}`}>{msg.reply_to_voice ? '🎤 صوت' : (msg.reply_to_text || 'صورة')}</p></div>)}
                      {msg.image_url ? (<img src={msg.image_url} alt="" className="rounded-xl max-w-full max-h-60 object-cover" />) : msg.voice_url ? (<VoicePlayer url={msg.voice_url} duration={msg.voice_duration} isOwn={msg.isOwn} />) : (<p className="text-sm leading-relaxed whitespace-pre-wrap break-words"><TextFormatter text={msg.text} /></p>)}
                      <div className={`text-[10px] mt-1 flex items-center gap-1 ${msg.isOwn ? 'text-white/60 justify-end' : 'text-gray-500'}`}>{msg.edited && <span className="italic">تم التعديل</span>}{formatTimestamp(msg.created_at)}{msg.isOwn && <span className="text-sky-300">✓✓</span>}</div>
                    </div>
                  </div>
                </motion.div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <AnimatePresence>{actionMsg && (<><motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setActionMsg(null)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" /><motion.div initial={{ y: 50, scale: 0.9 }} animate={{ y: 0, scale: 1 }} exit={{ y: 50, scale: 0.9 }} className="fixed bottom-0 left-0 right-0 z-50 bg-[#0d1320] border-t border-white/10 rounded-t-2xl p-4 pb-6 shadow-2xl"><div className="max-w-md mx-auto"><div className="flex items-center justify-between mb-3"><h3 className="text-white font-semibold text-sm">إدارة الرسالة</h3><button onClick={() => setActionMsg(null)} className="text-gray-400 hover:text-white"><X size={18} /></button></div>{actionMsg.text && (<div className="mb-3 p-3 bg-white/5 rounded-xl text-sm text-gray-300 max-h-24 overflow-y-auto">{actionMsg.text}</div>)}<div className="grid grid-cols-3 gap-2">
                    <button onClick={() => { setReplyTo(actionMsg); setActionMsg(null); }} className="flex flex-col items-center gap-1.5 p-3 bg-white/5 hover:bg-white/10 rounded-xl"><Reply size={20} className="text-sky-400" /><span className="text-[10px] text-gray-300">رد</span></button>
                    {actionMsg.sender_id === user?.id && actionMsg.text && (<button onClick={() => { setEditingMsg(actionMsg); setInput(actionMsg.text); setActionMsg(null); }} className="flex flex-col items-center gap-1.5 p-3 bg-white/5 hover:bg-white/10 rounded-xl"><Edit2 size={20} className="text-emerald-400" /><span className="text-[10px] text-gray-300">تعديل</span></button>)}
                    {actionMsg.sender_id === user?.id && (<button onClick={() => { setDeleteConfirm(actionMsg); setActionMsg(null); }} className="flex flex-col items-center gap-1.5 p-3 bg-white/5 hover:bg-white/10 rounded-xl"><Trash2 size={20} className="text-red-400" /><span className="text-[10px] text-gray-300">حذف</span></button>)}
                    {actionMsg.sender_id !== user?.id && (<button onClick={() => handleReport(actionMsg, 'harassment')} className="flex flex-col items-center gap-1.5 p-3 bg-white/5 hover:bg-white/10 rounded-xl"><Flag size={20} className="text-amber-400" /><span className="text-[10px] text-gray-300">بلاغ</span></button>)}
                    {actionMsg.sender_id !== user?.id && (<button onClick={() => handleBlock(actionMsg)} className="flex flex-col items-center gap-1.5 p-3 bg-white/5 hover:bg-white/10 rounded-xl"><Ban size={20} className="text-red-400" /><span className="text-[10px] text-gray-300">حظر</span></button>)}
                    {actionMsg.sender_id !== user?.id && (<button onClick={() => handleMute(actionMsg)} className="flex flex-col items-center gap-1.5 p-3 bg-white/5 hover:bg-white/10 rounded-xl"><VolumeX size={20} className="text-orange-400" /><span className="text-[10px] text-gray-300">كتم</span></button>)}
                  </div></div></motion.div></>)}</AnimatePresence>

      <ConfirmDialog open={!!deleteConfirm} title="حذف الرسالة؟" message="لا يمكن التراجع عن هذا الإجراء." confirmText="حذف" onConfirm={() => deleteMessage(deleteConfirm)} onCancel={() => setDeleteConfirm(null)} />

      <AnimatePresence>{showEmoji && (<EmojiPicker onSelect={e => setInput(p => p + e)} onClose={() => setShowEmoji(false)} />)}</AnimatePresence>
      <AnimatePresence>{replyTo && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="bg-[#0d1320] border-t border-white/5 px-4 py-2 overflow-hidden"><div className="flex items-center gap-2 max-w-4xl mx-auto"><Reply size={16} className="text-emerald-400 flex-shrink-0" /><div className="flex-1 min-w-0 border-r-2 border-emerald-400 pr-2"><p className="text-xs text-emerald-400 font-semibold">{replyTo.sender_username}</p><p className="text-xs text-gray-400 truncate">{replyTo.voice_url ? '🎤 صوت' : (replyTo.text || 'صورة')}</p></div><button onClick={() => setReplyTo(null)} className="text-gray-400 hover:text-white"><X size={16} /></button></div></motion.div>)}</AnimatePresence>
      <AnimatePresence>{editingMsg && (<motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="bg-[#0d1320] border-t border-white/5 px-4 py-2 overflow-hidden"><div className="flex items-center gap-2 max-w-4xl mx-auto"><Edit2 size={16} className="text-amber-400 flex-shrink-0" /><div className="flex-1 min-w-0 border-r-2 border-amber-400 pr-2"><p className="text-xs text-amber-400 font-semibold">تعديل</p><p className="text-xs text-gray-400 truncate">{editingMsg.text}</p></div><button onClick={() => { setEditingMsg(null); setInput(''); }} className="text-gray-400 hover:text-white"><X size={16} /></button></div></motion.div>)}</AnimatePresence>

      <div className="bg-[#0d1320]/80 backdrop-blur-xl border-t border-white/5 px-3 py-3 z-10">
        <div className="flex items-center gap-2 max-w-4xl mx-auto">
          <input ref={fileInputRef} type="file" accept="image/*" onChange={e => { if (e.target.files[0]) sendImage(e.target.files[0]); e.target.value = ''; }} className="hidden" />
          <VoiceRecorder onSend={sendVoice} onError={e => setError(e)} />
          <button onClick={() => fileInputRef.current?.click()} disabled={sending} className="flex-shrink-0 w-10 h-10 rounded-full bg-white/5 hover:bg-emerald-500/20 text-gray-400 hover:text-emerald-400 flex items-center justify-center transition-all disabled:opacity-50"><ImageIcon size={20} /></button>
          <input type="text" value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }} placeholder={editingMsg ? 'تعديل...' : 'اكتب رسالة...'} className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-full text-white placeholder-gray-500 focus:border-emerald-500/50 outline-none text-sm" />
          <button onClick={() => setShowEmoji(p => !p)} className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all ${showEmoji ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 text-gray-400'}`}><Smile size={20} /></button>
          <button onClick={() => sendMessage(input)} disabled={sending || !input.trim()} className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 hover:scale-105 transition-all disabled:opacity-50">{sending ? <Loader2 size={18} className="animate-spin" /> : (editingMsg ? <Edit2 size={16} /> : <Send size={18} />)}</button>
        </div>
      </div>

      {toast && (<div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-emerald-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-30">{toast}</div>)}
    </div>
  );
}

function VoicePlayer({ url, duration, isOwn }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [dur, setDur] = useState(duration || 0);
  const audioRef = useRef(null);
  useEffect(() => {
    const audio = audioRef.current; if (!audio) return;
    const onT = () => { setCurrentTime(audio.currentTime); setProgress((audio.currentTime / (audio.duration || 1)) * 100); };
    const onL = () => setDur(audio.duration || duration || 0);
    const onE = () => { setPlaying(false); setProgress(0); setCurrentTime(0); };
    audio.addEventListener('timeupdate', onT); audio.addEventListener('loadedmetadata', onL); audio.addEventListener('ended', onE);
    return () => { audio.removeEventListener('timeupdate', onT); audio.removeEventListener('loadedmetadata', onL); audio.removeEventListener('ended', onE); };
  }, [duration]);
  const toggle = () => { const a = audioRef.current; if (!a) return; if (playing) { a.pause(); setPlaying(false); } else { a.play(); setPlaying(true); } };
  return (
    <div className="flex items-center gap-2 py-1 min-w-[180px]">
      <button onClick={toggle} className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${isOwn ? 'bg-white/20' : 'bg-emerald-500'}`}>{playing ? <Pause size={16} className="text-white" /> : <Play size={16} className="text-white ml-0.5" />}</button>
      <div className="flex-1 flex flex-col gap-1"><div className="flex items-center h-8 gap-0.5">{Array.from({ length: 24 }, (_, i) => { const h = 20 + ((i * 37) % 60) * 0.5; const a = (i / 24) * 100 < progress; return <div key={i} className={`w-0.5 rounded-full ${a ? (isOwn ? 'bg-white' : 'bg-emerald-400') : (isOwn ? 'bg-white/40' : 'bg-gray-500/40')}`} style={{ height: `${h}%` }} />; })}</div><div className={`text-[10px] ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>{formatTime(currentTime)} / {formatTime(dur)}</div></div>
      <audio ref={audioRef} src={url} preload="metadata" />
    </div>
  );
}
