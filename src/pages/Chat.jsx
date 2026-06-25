import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Loader2, AlertCircle, X, Search, Image as ImageIcon, Video, Reply, Edit2, Smile, Paperclip, Pin, Star, Flag, Wifi, WifiOff } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import ChatHeader from '../components/ChatHeader';
import MessageBubble from '../components/MessageBubble';
import VoiceRecorder from '../components/VoiceRecorder';
import MessageActions from '../components/MessageActions';
import EmojiPicker from '../components/EmojiPicker';
import OnlineUsersPanel from '../components/OnlineUsersPanel';
import UserProfileModal from '../components/UserProfileModal';
import ImageLightbox from '../components/ImageLightbox';
import ConfirmDialog from '../components/ConfirmDialog';
import StoriesViewer from '../components/Stories';
import { StoriesBar } from '../components/Stories';
import {
  playNotificationSound, shouldShowDateSeparator, formatDateSeparator,
  getSettings, blockUser, formatLastSeen
} from '../lib/utils';

export default function Chat() {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [reactions, setReactions] = useState({});
  const [flags, setFlags] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [totalUsers, setTotalUsers] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [onlineUsersList, setOnlineUsersList] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [actionMsg, setActionMsg] = useState(null);
  const [translations, setTranslations] = useState({});
  const [toast, setToast] = useState('');
  const [showOnlinePanel, setShowOnlinePanel] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [replyTo, setReplyTo] = useState(null);
  const [editingMsg, setEditingMsg] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [viewProfile, setViewProfile] = useState(null);
  const [viewProfileData, setViewProfileData] = useState(null);
  const [viewProfileMsgCount, setViewProfileMsgCount] = useState(0);
  const [lightbox, setLightbox] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [blockConfirm, setBlockConfirm] = useState(null);
  const [reportConfirm, setReportConfirm] = useState(null);
  const [stories, setStories] = useState([]);
  const [viewingStories, setViewingStories] = useState(null);
  const [showMediaMenu, setShowMediaMenu] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('connected');
  const [pinnedMessages, setPinnedMessages] = useState([]);

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const channelRef = useRef(null);
  const typingChannelRef = useRef(null);
  const presenceChannelRef = useRef(null);
  const heartbeatRef = useRef(null);
  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const prevMessagesLenRef = useRef(0);
  const draftRef = useRef('');

  const getToken = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token || null;
    } catch {
      return null;
    }
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }, []);

  // Draft auto-save
  useEffect(() => {
    const savedDraft = localStorage.getItem('iraqchat_draft');
    if (savedDraft) setInput(savedDraft);
  }, []);

  useEffect(() => {
    draftRef.current = input;
    const timer = setTimeout(() => {
      localStorage.setItem('iraqchat_draft', input);
    }, 500);
    return () => clearTimeout(timer);
  }, [input]);

  // --- Data fetching ---
  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch('/api/messages');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (Array.isArray(data)) setMessages(data);
    } catch (err) {
      console.error('Fetch messages error:', err);
      setConnectionStatus('error');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchReactions = useCallback(async () => {
    try {
      const res = await fetch('/api/reactions');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        const grouped = {};
        data.forEach(r => {
          if (!grouped[r.message_id]) grouped[r.message_id] = [];
          grouped[r.message_id].push(r);
        });
        setReactions(grouped);
      }
    } catch (err) {
      console.error('Fetch reactions error:', err);
    }
  }, []);

  const fetchFlags = useCallback(async () => {
    try {
      const res = await fetch('/api/message-flags');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) {
        const grouped = {};
        data.forEach(f => {
          if (!grouped[f.message_id]) grouped[f.message_id] = [];
          grouped[f.message_id].push(f);
        });
        setFlags(grouped);
        const pinned = data.filter(f => f.pinned);
        setPinnedMessages(pinned);
      }
    } catch (err) {
      console.error('Fetch flags error:', err);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/stats');
      if (!res.ok) return;
      const data = await res.json();
      setTotalUsers(data.total || 0);
      setOnlineUsers(data.online || 0);
    } catch (err) {
      console.error('Stats error:', err);
    }
  }, []);

  const fetchOnlineUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/online-users');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setOnlineUsersList(data);
    } catch (err) {
      console.error('Online users error:', err);
    }
  }, []);

  const fetchStories = useCallback(async () => {
    try {
      const res = await fetch('/api/stories');
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data)) setStories(data);
    } catch (err) {
      console.error('Stories error:', err);
    }
  }, []);

  const updatePresence = useCallback(async () => {
    try {
      const token = await getToken();
      if (!token) return;
      await fetch('/api/presence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      });
    } catch (err) {
      // Silent fail
    }
  }, [getToken]);

  // --- Initial load ---
  useEffect(() => {
    fetchMessages();
    fetchReactions();
    fetchFlags();
    fetchStats();
    fetchOnlineUsers();
    fetchStories();
    updatePresence();
  }, [fetchMessages, fetchReactions, fetchFlags, fetchStats, fetchOnlineUsers, fetchStories, updatePresence]);

  // --- Realtime subscriptions ---
  useEffect(() => {
    if (!user) return;

    setConnectionStatus('connected');

    const msgChannel = supabase.channel('messages-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        setMessages(prev => {
          if (prev.some(m => m.id === payload.new.id)) return prev;
          return [...prev, payload.new];
        });
        if (payload.new.user_id !== user.id) {
          const settings = getSettings();
          if (settings.sound !== false) playNotificationSound();
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chat_messages' }, (payload) => {
        setMessages(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'chat_messages' }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== payload.old.id));
        setTranslations(prev => { const n = { ...prev }; delete n[payload.old.id]; return n; });
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setConnectionStatus('connected');
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') setConnectionStatus('reconnecting');
      });
    channelRef.current = msgChannel;

    const reactChannel = supabase.channel('reactions-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'message_reactions' }, (payload) => {
        setReactions(prev => ({
          ...prev,
          [payload.new.message_id]: [...(prev[payload.new.message_id] || []), payload.new]
        }));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'message_reactions' }, (payload) => {
        setReactions(prev => ({
          ...prev,
          [payload.old.message_id]: (prev[payload.old.message_id] || []).filter(r => r.id !== payload.old.id)
        }));
      })
      .subscribe();

    const flagsChannel = supabase.channel('flags-rt')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_flags' }, () => {
        fetchFlags();
      })
      .subscribe();

    const typingChannel = supabase.channel('typing-rt')
      .on('broadcast', { event: 'typing' }, (payload) => {
        const { username, isTyping, userId } = payload;
        if (userId === user.id) return;
        setTypingUsers(prev => {
          if (isTyping) {
            if (prev.includes(username)) return prev;
            return [...prev, username];
          }
          return prev.filter(u => u !== username);
        });
      })
      .subscribe();
    typingChannelRef.current = typingChannel;

    const presenceChannel = supabase.channel('online-rt', {
      config: { presence: { key: user.id } }
    })
      .on('presence', { event: 'sync' }, () => {
        const count = Object.keys(presenceChannel.presenceState()).length;
        setOnlineUsers(prev => Math.max(prev, count));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await presenceChannel.track({ user_id: user.id, username: profile?.username || user.email?.split('@')[0] });
          } catch {}
        }
      });
    presenceChannelRef.current = presenceChannel;

    heartbeatRef.current = setInterval(() => {
      updatePresence();
      fetchStats();
      fetchOnlineUsers();
    }, 30000);

    const typingCleanup = setInterval(() => {
      setTypingUsers(prev => prev.length > 0 ? [] : prev);
    }, 5000);

    // Online/offline detection
    const handleOnline = () => setConnectionStatus('connected');
    const handleOffline = () => setConnectionStatus('offline');
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      supabase.removeChannel(msgChannel);
      supabase.removeChannel(reactChannel);
      supabase.removeChannel(flagsChannel);
      supabase.removeChannel(typingChannel);
      supabase.removeChannel(presenceChannel);
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
      if (typingCleanup) clearInterval(typingCleanup);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [user, profile, updatePresence, fetchStats, fetchOnlineUsers, fetchFlags]);

  // --- Auto scroll ---
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const isNear = container.scrollHeight - container.scrollTop - container.clientHeight < 200;
    if (isNear || messages.length <= 3) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setUnreadCount(0);
    } else {
      const newCount = messages.length - prevMessagesLenRef.current;
      if (newCount > 0 && prevMessagesLenRef.current > 0) {
        setUnreadCount(prev => prev + newCount);
      }
    }
    prevMessagesLenRef.current = messages.length;
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setUnreadCount(0);
  };

  // --- Typing ---
  const sendTyping = useCallback((isTyping) => {
    if (!typingChannelRef.current || !profile) return;
    const now = Date.now();
    if (isTyping && now - lastTypingSentRef.current < 2000) return;
    lastTypingSentRef.current = now;
    try {
      typingChannelRef.current.send({
        type: 'broadcast',
        event: 'typing',
        payload: { username: profile.username, isTyping, userId: user.id }
      });
    } catch {}
  }, [profile, user]);

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (e.target.value && !typingTimeoutRef.current) {
      sendTyping(true);
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false);
      typingTimeoutRef.current = null;
    }, 2000);
  };

  // --- Send message ---
  const sendMessage = async (text) => {
    if (!text.trim() || sending) return;
    if (editingMsg) {
      await editMessage(editingMsg, text);
      return;
    }
    setSending(true);
    setError('');

    // Optimistic update - show message immediately
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage = {
      id: tempId,
      user_id: user.id,
      username: profile?.username || user.email?.split('@')[0],
      avatar_url: profile?.avatar_url,
      text: text.trim(),
      created_at: new Date().toISOString(),
      reply_to_id: replyTo?.id,
      reply_to_username: replyTo?.username,
      reply_to_text: replyTo?.text,
      reply_to_voice: replyTo?.voice_url ? true : false,
    };

    setMessages(prev => [...prev, optimisticMessage]);
    setInput('');
    localStorage.removeItem('iraqchat_draft');
    sendTyping(false);
    setReplyTo(null);
    setShowEmoji(false);

    try {
      const token = await getToken();
      if (!token) { 
        setError('يرجى تسجيل الدخول');
        setMessages(prev => prev.filter(m => m.id !== tempId));
        return;
      }
      const body = {
        text: text.trim(),
        username: profile?.username,
        avatar_url: profile?.avatar_url,
      };
      if (replyTo) {
        body.reply_to_id = replyTo.id;
        body.reply_to_username = replyTo.username;
        body.reply_to_text = replyTo.text;
        body.reply_to_voice = !!replyTo.voice_url;
      }
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error('فشل الإرسال');
      // Realtime will handle the actual message update
    } catch (err) {
      setError(err.message || 'فشل الإرسال');
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setInput(text.trim());
    } finally {
      setSending(false);
    }
  };

  const editMessage = async (msg, newText) => {
    if (!newText.trim()) return;
    setSending(true);
    setError('');
    try {
      const token = await getToken();
      const res = await fetch('/api/messages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: msg.id, text: newText.trim() }),
      });
      if (!res.ok) throw new Error('فشل التعديل');
      setInput('');
      setEditingMsg(null);
      showToast('تم تعديل الرسالة');
    } catch (err) {
      setError(err.message || 'فشل التعديل');
    } finally {
      setSending(false);
    }
  };

  const sendVoice = async (blob, duration) => {
    setSending(true);
    setError('');
    try {
      const token = await getToken();
      if (!token) { setError('يرجى تسجيل الدخول'); return; }
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = reader.result.split(',')[1];
          const uploadRes = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
              fileName: `voice_${Date.now()}.webm`,
              fileBase64: base64,
              contentType: 'audio/webm',
              folder: 'voice-messages',
            }),
          });
          if (!uploadRes.ok) throw new Error('فشل رفع الصوت');
          const { url } = await uploadRes.json();
          const body = {
            voice_url: url,
            voice_duration: duration,
            username: profile?.username,
            avatar_url: profile?.avatar_url,
          };
          if (replyTo) {
            body.reply_to_id = replyTo.id;
            body.reply_to_username = replyTo.username;
            body.reply_to_text = replyTo.text;
            body.reply_to_voice = !!replyTo.voice_url;
          }
          const msgRes = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(body),
          });
          if (!msgRes.ok) throw new Error('فشل إرسال الصوت');
          setReplyTo(null);
        } catch (err) {
          setError(err.message || 'فشل الإرسال');
        } finally {
          setSending(false);
        }
      };
      reader.onerror = () => { setError('فشل قراءة الملف'); setSending(false); };
      reader.readAsDataURL(blob);
    } catch (err) {
      setError(err.message || 'فشل الإرسال');
      setSending(false);
    }
  };

  const sendMedia = async (file) => {
    if (!file) return;
    const isVideo = file.type.startsWith('video/');
    if (isVideo && file.size > 50 * 1024 * 1024) {
      setError('حجم الفيديو كبير جداً (الحد 50 ميجابايت)');
      return;
    }
    if (!isVideo && file.size > 10 * 1024 * 1024) {
      setError('حجم الصورة كبير جداً (الحد 10 ميجابايت)');
      return;
    }
    setSending(true);
    setError('');
    setShowMediaMenu(false);
    try {
      const token = await getToken();
      if (!token) { setError('يرجى تسجيل الدخول'); return; }
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = reader.result.split(',')[1];
          const ext = file.name.split('.').pop();
          const fileName = isVideo ? `video_${Date.now()}.${ext}` : `image_${Date.now()}.${ext}`;
          const folder = isVideo ? 'reels' : 'posts';
          const uploadRes = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({
              fileName,
              fileBase64: base64,
              contentType: file.type,
              folder,
            }),
          });
          if (!uploadRes.ok) throw new Error(isVideo ? 'فشل رفع الفيديو' : 'فشل رفع الصورة');
          const { url } = await uploadRes.json();
          const body = {
            image_url: url,
            text: input.trim() || null,
            username: profile?.username,
            avatar_url: profile?.avatar_url,
          };
          if (replyTo) {
            body.reply_to_id = replyTo.id;
            body.reply_to_username = replyTo.username;
            body.reply_to_text = replyTo.text;
            body.reply_to_voice = !!replyTo.voice_url;
          }
          const msgRes = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify(body),
          });
          if (!msgRes.ok) throw new Error('فشل الإرسال');
          setInput('');
          setReplyTo(null);
        } catch (err) {
          setError(err.message || 'فشل الإرسال');
        } finally {
          setSending(false);
        }
      };
      reader.onerror = () => { setError('فشل قراءة الملف'); setSending(false); };
      reader.readAsDataURL(file);
    } catch (err) {
      setError(err.message || 'فشل الإرسال');
      setSending(false);
    }
  };

  const deleteMessage = async (msg) => {
    try {
      const token = await getToken();
      const res = await fetch('/api/messages', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ id: msg.id }),
      });
      if (!res.ok) throw new Error('فشل الحذف');
      showToast('تم حذف الرسالة');
    } catch (err) {
      setError(err.message || 'فشل الحذف');
    }
  };

  const translateMessage = async (msg) => {
    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.text, targetLang: 'ar' }),
      });
      if (!res.ok) throw new Error('فشل الترجمة');
      const data = await res.json();
      setTranslations(prev => ({ ...prev, [msg.id]: data.translatedText }));
    } catch (err) {
      setError(err.message || 'فشل الترجمة');
    }
  };

  const handleReact = async (msg, emoji) => {
    try {
      const token = await getToken();
      await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ message_id: msg.id, emoji, username: profile?.username }),
      });
    } catch (err) {
      console.error('Reaction error:', err);
    }
  };

  const handleFlag = async (msg, action) => {
    try {
      const token = await getToken();
      await fetch('/api/message-flags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ message_id: msg.id, action, username: profile?.username }),
      });
      showToast(action === 'pin' ? 'تم التثبيت' : 'تم الحفظ');
    } catch (err) {
      console.error('Flag error:', err);
    }
  };

  const handleReport = async (msg, reason) => {
    try {
      const token = await getToken();
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ message_id: msg.id, reason }),
      });
      showToast('تم الإبلاغ عن الرسالة');
    } catch (err) {
      console.error('Report error:', err);
    }
  };

  const handleViewProfile = async (msg) => {
    if (msg.user_id === user?.id) return;
    setViewProfile(msg);
    setViewProfileData(null);
    setViewProfileMsgCount(0);
    try {
      const res = await fetch(`/api/profiles?user_id=${msg.user_id}`);
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.length > 0) {
        setViewProfileData(data[0]);
      }
      const msgRes = await fetch('/api/messages');
      if (!msgRes.ok) return;
      const msgData = await msgRes.json();
      if (Array.isArray(msgData)) {
        setViewProfileMsgCount(msgData.filter(m => m.user_id === msg.user_id).length);
      }
    } catch (err) {
      console.error('View profile error:', err);
    }
  };

  const handleForward = (msg) => {
    if (msg.text) {
      setInput(msg.text);
      showToast('تم لصق الرسالة - اضغط إرسال');
    }
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    sendMedia(file);
    e.target.value = '';
  };

  const handleVideoSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    sendMedia(file);
    e.target.value = '';
  };

  // --- Keyboard shortcuts ---
  useEffect(() => {
    const handleKeydown = (e) => {
      if (e.key === 'Escape') {
        setActionMsg(null);
        setShowEmoji(false);
        setReplyTo(null);
        setEditingMsg(null);
        setSearchOpen(false);
        setShowMediaMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, []);

  // --- Filter and group messages ---
  const filteredMessages = searchQuery
    ? messages.filter(m =>
        (m.text && m.text.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (m.username && m.username.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : messages;

  const groupedMessages = filteredMessages.map((msg, i) => {
    const prev = filteredMessages[i - 1];
    const isOwn = msg.user_id === user?.id;
    const showDate = shouldShowDateSeparator(msg, prev);
    const showAvatar = !prev || prev.user_id !== msg.user_id || showDate ||
      (new Date(msg.created_at) - new Date(prev.created_at) > 5 * 60 * 1000);
    const showName = showAvatar && !isOwn;
    return { ...msg, isOwn, showAvatar, showName, showDate };
  });

  return (
    <div className="flex flex-col h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{
        backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(16,185,129,0.3) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(6,182,212,0.2) 0%, transparent 50%)',
      }} />

      <ChatHeader
        totalUsers={totalUsers}
        onlineUsers={onlineUsers}
        typingUsers={typingUsers}
        onShowOnlineUsers={() => { setShowOnlinePanel(true); fetchOnlineUsers(); }}
        onToggleSearch={() => setSearchOpen(prev => !prev)}
        searchOpen={searchOpen}
        unreadCount={unreadCount}
        onScrollToBottom={scrollToBottom}
      />

      {/* Connection status bar */}
      <AnimatePresence>
        {connectionStatus === 'offline' && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
            className="bg-red-500/20 border-b border-red-500/30 px-4 py-1.5 flex items-center justify-center gap-2 text-red-300 text-xs"
          >
            <WifiOff size={12} /> لا يوجد اتصال بالإنترنت
          </motion.div>
        )}
        {connectionStatus === 'reconnecting' && (
          <motion.div
            initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }}
            className="bg-amber-500/20 border-b border-amber-500/30 px-4 py-1.5 flex items-center justify-center gap-2 text-amber-300 text-xs"
          >
            <Loader2 size={12} className="animate-spin" /> جاري إعادة الاتصال...
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pinned messages bar */}
      {pinnedMessages.length > 0 && (
        <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-4 py-1.5 flex items-center gap-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          <Pin size={12} className="text-emerald-400 flex-shrink-0" />
          <span className="text-emerald-300 text-xs flex-shrink-0">مثبت:</span>
          {pinnedMessages.slice(0, 3).map(p => {
            const msg = messages.find(m => m.id === p.message_id);
            if (!msg) return null;
            return (
              <button
                key={p.id}
                onClick={() => messagesContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                className="text-xs text-gray-300 truncate max-w-[200px] hover:text-white transition-colors"
              >
                {msg.text?.substring(0, 40) || 'رسالة'}...
              </button>
            );
          })}
        </div>
      )}

      <StoriesBar
        stories={stories}
        onView={(s) => setViewingStories(s)}
        onAdd={() => fetchStories()}
      />

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-4 py-2 overflow-hidden"
          >
            <div className="relative max-w-4xl mx-auto">
              <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="ابحث في الرسائل..."
                autoFocus
                className="w-full pr-9 pl-4 py-2 bg-white/5 border border-white/10 rounded-full text-white text-sm outline-none focus:border-emerald-500/50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
            className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-red-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg flex items-center gap-2"
          >
            <AlertCircle size={14} />
            {error}
            <button onClick={() => setError('')} className="ml-1"><X size={14} /></button>
          </motion.div>
        )}
      </AnimatePresence>

      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden py-4 relative z-10"
      >
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="flex flex-col items-center gap-3">
              <Loader2 size={32} className="text-emerald-500 animate-spin" />
              <p className="text-gray-500 text-sm">جاري تحميل الرسائل...</p>
            </div>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-6">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
              <svg viewBox="0 0 24 24" className="w-10 h-10 text-emerald-400" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.39 5.07L2 22l4.93-1.39C8.42 21.5 10.15 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z"/></svg>
            </div>
            <h3 className="text-white font-bold text-lg mb-2">
              {searchQuery ? 'لا توجد نتائج' : 'مرحباً في Iraq Chat!'}
            </h3>
            <p className="text-gray-400 text-sm">
              {searchQuery ? 'جرب كلمات بحث أخرى' : 'لا توجد رسائل بعد. كن أول من يبدأ الدردشة!'}
            </p>
          </div>
        ) : (
          <>
            {groupedMessages.map(msg => (
              <div key={msg.id}>
                {msg.showDate && (
                  <div className="flex justify-center my-3">
                    <span className="px-3 py-1 bg-white/5 backdrop-blur-sm rounded-full text-xs text-gray-400 border border-white/10">
                      {formatDateSeparator(msg.created_at)}
                    </span>
                  </div>
                )}
                <MessageBubble
                  message={msg}
                  isOwn={msg.isOwn}
                  showAvatar={msg.showAvatar}
                  showName={msg.showName}
                  onLongPress={(m) => setActionMsg(m)}
                  onReact={handleReact}
                  onReply={(m) => setReplyTo(m)}
                  onViewProfile={handleViewProfile}
                  translatedText={translations[msg.id]}
                  reactions={reactions[msg.id]}
                  currentUserId={user?.id}
                  onImageClick={(url, caption) => setLightbox({ src: url, caption })}
                  onVideoClick={(url) => setLightbox({ src: url })}
                  searchQuery={searchQuery}
                />
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <MessageActions
        message={actionMsg}
        isOwn={actionMsg?.user_id === user?.id}
        onClose={() => setActionMsg(null)}
        onDelete={(msg) => setDeleteConfirm(msg)}
        onTranslate={translateMessage}
        onCopy={() => showToast('تم نسخ النص')}
        onReply={(msg) => setReplyTo(msg)}
        onEdit={(msg) => { setEditingMsg(msg); setInput(msg.text || ''); }}
        onForward={handleForward}
        onReact={handleReact}
        onBlock={(msg) => setBlockConfirm(msg)}
        onPin={(msg) => handleFlag(msg, 'pin')}
        onStar={(msg) => handleFlag(msg, 'star')}
        onReport={(msg) => setReportConfirm(msg)}
      />

      <ConfirmDialog
        open={!!deleteConfirm}
        title="حذف الرسالة؟"
        message="هل أنت متأكد من حذف هذه الرسالة؟ لا يمكن التراجع."
        confirmText="حذف"
        onConfirm={() => { deleteMessage(deleteConfirm); setDeleteConfirm(null); }}
        onCancel={() => setDeleteConfirm(null)}
      />

      <ConfirmDialog
        open={!!blockConfirm}
        title="حظر المستخدم؟"
        message={`سيتم حظر ${blockConfirm?.username || 'هذا المستخدم'} وعدم عرض رسائله.`}
        confirmText="حظر"
        onConfirm={() => {
          if (blockConfirm) {
            blockUser(blockConfirm.user_id);
            showToast('تم حظر المستخدم');
          }
          setBlockConfirm(null);
        }}
        onCancel={() => setBlockConfirm(null)}
        danger={false}
      />

      <ConfirmDialog
        open={!!reportConfirm}
        title="الإبلاغ عن الرسالة؟"
        message="سيتم إرسال بلاغ للإدارة لمراجعة هذه الرسالة."
        confirmText="إبلاغ"
        onConfirm={() => { if (reportConfirm) handleReport(reportConfirm, 'inappropriate'); setReportConfirm(null); }}
        onCancel={() => setReportConfirm(null)}
        danger={false}
      />

      <OnlineUsersPanel
        users={onlineUsersList}
        open={showOnlinePanel}
        onClose={() => setShowOnlinePanel(false)}
        currentUser={user}
      />

      <UserProfileModal
        user={viewProfile}
        profile={viewProfileData}
        messageCount={viewProfileMsgCount}
        onClose={() => { setViewProfile(null); setViewProfileData(null); }}
      />

      <ImageLightbox
        src={lightbox?.src}
        caption={lightbox?.caption}
        onClose={() => setLightbox(null)}
      />

      <AnimatePresence>
        {showEmoji && (
          <EmojiPicker
            onSelect={(emoji) => setInput(prev => prev + emoji)}
            onClose={() => setShowEmoji(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {replyTo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-[#0d1320] border-t border-white/5 px-4 py-2 overflow-hidden"
          >
            <div className="flex items-center gap-2 max-w-4xl mx-auto">
              <Reply size={16} className="text-emerald-400 flex-shrink-0" />
              <div className="flex-1 min-w-0 border-r-2 border-emerald-400 pr-2">
                <p className="text-xs text-emerald-400 font-semibold">{replyTo.username}</p>
                <p className="text-xs text-gray-400 truncate">
                  {replyTo.voice_url ? '🎤 رسالة صوتية' : (replyTo.text || 'صورة')}
                </p>
              </div>
              <button onClick={() => setReplyTo(null)} className="text-gray-400 hover:text-white flex-shrink-0">
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editingMsg && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-[#0d1320] border-t border-white/5 px-4 py-2 overflow-hidden"
          >
            <div className="flex items-center gap-2 max-w-4xl mx-auto">
              <Edit2 size={16} className="text-amber-400 flex-shrink-0" />
              <div className="flex-1 min-w-0 border-r-2 border-amber-400 pr-2">
                <p className="text-xs text-amber-400 font-semibold">تعديل الرسالة</p>
                <p className="text-xs text-gray-400 truncate">{editingMsg.text}</p>
              </div>
              <button onClick={() => { setEditingMsg(null); setInput(''); }} className="text-gray-400 hover:text-white flex-shrink-0">
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-[#0d1320]/80 backdrop-blur-xl border-t border-white/5 px-3 py-3 z-10 relative">
        <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
        <input ref={videoInputRef} type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
        <div className="flex items-center gap-2 max-w-4xl mx-auto">
          <VoiceRecorder onSend={sendVoice} onError={(e) => setError(e)} />
          <div className="relative">
            <button
              onClick={() => setShowMediaMenu(prev => !prev)}
              disabled={sending}
              className={`flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all disabled:opacity-50 ${
                showMediaMenu ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 hover:bg-emerald-500/20 text-gray-400 hover:text-emerald-400'
              }`}
              title="إرسال وسائط"
            >
              <Paperclip size={20} />
            </button>
            <AnimatePresence>
              {showMediaMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="absolute bottom-12 right-0 bg-[#1a2332] border border-white/10 rounded-2xl p-2 shadow-2xl flex flex-col gap-1 min-w-[140px] z-30"
                >
                  <button
                    onClick={() => { fileInputRef.current?.click(); setShowMediaMenu(false); }}
                    className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/5 rounded-xl transition-colors text-right"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                      <ImageIcon size={16} className="text-emerald-400" />
                    </div>
                    <span className="text-sm text-gray-200">صورة</span>
                  </button>
                  <button
                    onClick={() => { videoInputRef.current?.click(); setShowMediaMenu(false); }}
                    className="flex items-center gap-2.5 px-3 py-2.5 hover:bg-white/5 rounded-xl transition-colors text-right"
                  >
                    <div className="w-8 h-8 rounded-lg bg-rose-500/20 flex items-center justify-center">
                      <Video size={16} className="text-rose-400" />
                    </div>
                    <span className="text-sm text-gray-200">فيديو</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <input
            type="text"
            value={input}
            onChange={handleInputChange}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(input); }
            }}
            placeholder={editingMsg ? 'تعديل الرسالة...' : 'اكتب رسالة...'}
            className="flex-1 px-4 py-2.5 bg-white/5 border border-white/10 rounded-full text-white placeholder-gray-500 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-sm"
          />
          <button
            onClick={() => setShowEmoji(prev => !prev)}
            className={`flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all ${
              showEmoji ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/5 hover:bg-emerald-500/20 text-gray-400 hover:text-emerald-400'
            }`}
            title="إيموجي"
          >
            <Smile size={20} />
          </button>
          <button
            onClick={() => sendMessage(input)}
            disabled={sending || !input.trim()}
            className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 hover:scale-105 transition-all disabled:opacity-50 disabled:hover:scale-100"
          >
            {sending ? <Loader2 size={18} className="animate-spin" /> : (editingMsg ? <Edit2 size={16} /> : <Send size={18} />)}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-emerald-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-30"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewingStories && (
          <StoriesViewer stories={viewingStories} onClose={() => setViewingStories(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
