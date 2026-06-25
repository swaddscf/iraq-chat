import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Heart, MessageCircle, Send, Play, Pause, Volume2, VolumeX, Music, MoreVertical, Loader2, X, Film } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getAvatarColor, getInitials, formatTimestamp } from '../lib/utils';

export default function Reels() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [likes, setLikes] = useState({});
  const [myLikes, setMyLikes] = useState(new Set());
  const [comments, setComments] = useState({});
  const [showComments, setShowComments] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [muted, setMuted] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadCaption, setUploadCaption] = useState('');
  const [uploadPreview, setUploadPreview] = useState(null);
  const [toast, setToast] = useState('');
  const videoRefs = useRef([]);
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);

  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const fetchReels = useCallback(async () => {
    try {
      const res = await fetch('/api/reels');
      const data = await res.json();
      if (Array.isArray(data)) setReels(data);
    } catch (err) {
      console.error('Fetch reels error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchLikes = useCallback(async () => {
    try {
      const res = await fetch('/api/reel-likes');
      const data = await res.json();
      if (Array.isArray(data)) {
        const grouped = {};
        const mySet = new Set();
        data.forEach(l => {
          if (!grouped[l.reel_id]) grouped[l.reel_id] = 0;
          grouped[l.reel_id]++;
          if (l.user_id === user?.id) mySet.add(l.reel_id);
        });
        setLikes(grouped);
        setMyLikes(mySet);
      }
    } catch (err) {
      console.error('Fetch likes error:', err);
    }
  }, [user]);

  useEffect(() => {
    fetchReels();
    fetchLikes();
  }, [fetchReels, fetchLikes]);

  useEffect(() => {
    const reelsChannel = supabase.channel('reels-rt')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reels' }, (payload) => {
        setReels(prev => [payload.new, ...prev]);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'reels' }, (payload) => {
        setReels(prev => prev.filter(r => r.id !== payload.old.id));
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reel_comments' }, (payload) => {
        if (showComments === payload.new.reel_id) {
          setComments(prev => ({
            ...prev,
            [payload.new.reel_id]: [...(prev[payload.new.reel_id] || []), payload.new]
          }));
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reel_likes' }, (payload) => {
        setLikes(prev => ({ ...prev, [payload.new.reel_id]: (prev[payload.new.reel_id] || 0) + 1 }));
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'reel_likes' }, (payload) => {
        setLikes(prev => ({ ...prev, [payload.old.reel_id]: Math.max(0, (prev[payload.old.reel_id] || 1) - 1) }));
      })
      .subscribe();
    return () => supabase.removeChannel(reelsChannel);
  }, [showComments]);

  useEffect(() => {
    videoRefs.current.forEach((video, i) => {
      if (!video) return;
      if (i === currentIndex) {
        video.play().catch(() => {});
      } else {
        video.pause();
        video.currentTime = 0;
      }
    });
  }, [currentIndex, reels]);

  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const idx = Math.round(container.scrollTop / container.clientHeight);
    if (idx !== currentIndex && idx >= 0 && idx < reels.length) {
      setCurrentIndex(idx);
    }
  };

  // Smooth scroll to reel
  const scrollToReel = (index) => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({
      top: index * container.clientHeight,
      behavior: 'smooth'
    });
  };

  const toggleLike = async (reelId) => {
    // Optimistic update
    if (myLikes.has(reelId)) {
      setMyLikes(prev => { const n = new Set(prev); n.delete(reelId); return n; });
      setLikes(prev => ({ ...prev, [reelId]: Math.max(0, (prev[reelId] || 1) - 1) }));
    } else {
      setMyLikes(prev => new Set(prev).add(reelId));
      setLikes(prev => ({ ...prev, [reelId]: (prev[reelId] || 0) + 1 }));
    }

    try {
      const token = await getToken();
      await fetch('/api/reel-likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ reel_id: reelId }),
      });
    } catch (err) {
      console.error('Like error:', err);
      // Revert on error
      if (myLikes.has(reelId)) {
        setMyLikes(prev => new Set(prev).add(reelId));
        setLikes(prev => ({ ...prev, [reelId]: (prev[reelId] || 0) + 1 }));
      } else {
        setMyLikes(prev => { const n = new Set(prev); n.delete(reelId); return n; });
        setLikes(prev => ({ ...prev, [reelId]: Math.max(0, (prev[reelId] || 1) - 1) }));
      }
    }
  };

  const fetchComments = async (reelId) => {
    try {
      const res = await fetch(`/api/reel-comments?reel_id=${reelId}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setComments(prev => ({ ...prev, [reelId]: data }));
      }
    } catch (err) {
      console.error('Fetch comments error:', err);
    }
  };

  const sendComment = async (reelId) => {
    if (!commentText.trim()) return;
    try {
      const token = await getToken();
      await fetch('/api/reel-comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({
          reel_id: reelId,
          text: commentText.trim(),
          username: profile?.username,
          avatar_url: profile?.avatar_url,
        }),
      });
      setCommentText('');
    } catch (err) {
      console.error('Comment error:', err);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      setToast('حجم الفيديو كبير جداً (الحد 50 ميجابايت)');
      setTimeout(() => setToast(''), 3000);
      return;
    }
    setUploadFile(file);
    setUploadPreview(URL.createObjectURL(file));
    setShowUpload(true);
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    setUploading(true);
    try {
      const token = await getToken();
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        const ext = uploadFile.name.split('.').pop();
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            fileName: `reel_${Date.now()}.${ext}`,
            fileBase64: base64,
            contentType: uploadFile.type,
            folder: 'reels',
          }),
        });
        if (!uploadRes.ok) throw new Error('فشل رفع الفيديو');
        const { url } = await uploadRes.json();
        await fetch('/api/reels', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            video_url: url,
            caption: uploadCaption,
            username: profile?.username,
            avatar_url: profile?.avatar_url,
          }),
        });
        setShowUpload(false);
        setUploadFile(null);
        setUploadCaption('');
        setUploadPreview(null);
        setUploading(false);
        setToast('تم نشر الريلز!');
        setTimeout(() => setToast(''), 3000);
      };
      reader.readAsDataURL(uploadFile);
    } catch (err) {
      console.error('Upload error:', err);
      setToast('فشل رفع الفيديو');
      setTimeout(() => setToast(''), 3000);
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-[#0a0e1a] flex items-center justify-center">
        <Loader2 size={32} className="text-emerald-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen bg-black relative overflow-hidden">
      <input ref={fileInputRef} type="file" accept="video/*" onChange={handleFileSelect} className="hidden" />

      <div className="absolute top-0 left-0 right-0 z-30 bg-gradient-to-b from-black/60 to-transparent">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <button onClick={() => navigate('/chat')} className="text-white p-1">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-white font-bold text-lg flex items-center gap-1.5">
            <Film size={18} className="text-emerald-400" /> Reels
          </h1>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-white p-1"
          >
            <Film size={22} />
          </button>
        </div>
      </div>

      {reels.length === 0 ? (
        <div className="h-full flex flex-col items-center justify-center text-center px-6">
          <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mb-4">
            <Film size={36} className="text-emerald-400" />
          </div>
          <h3 className="text-white font-bold text-lg mb-2">لا يوجد ريلز بعد</h3>
          <p className="text-gray-400 text-sm mb-4">كن أول من ينشر فيديو!</p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm"
          >
            نشر ريلز
          </button>
        </div>
      ) : (
        <div
          ref={containerRef}
          onScroll={handleScroll}
          className="h-full overflow-y-scroll snap-y snap-mandatory"
          style={{ scrollbarWidth: 'none' }}
        >
          {reels.map((reel, i) => (
            <div key={reel.id} className="h-screen w-full snap-start relative flex items-center justify-center">
              <video
                ref={el => videoRefs.current[i] = el}
                src={reel.video_url}
                loop
                muted={muted}
                playsInline
                className="h-full w-full object-cover"
                onClick={() => {
                  const v = videoRefs.current[i];
                  if (v.paused) v.play(); else v.pause();
                }}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

              <button
                onClick={() => setMuted(!muted)}
                className="absolute top-16 right-4 w-9 h-9 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white z-20"
              >
                {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>

              <div className="absolute bottom-20 left-0 right-16 p-4 z-20">
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getAvatarColor(reel.username)} flex items-center justify-center text-white font-bold overflow-hidden border-2 border-white/20`}>
                    {reel.avatar_url ? <img src={reel.avatar_url} alt={reel.username} className="w-full h-full object-cover" /> : getInitials(reel.username)}
                  </div>
                  <div>
                    <p className="text-white font-bold text-sm">{reel.username}</p>
                    <p className="text-gray-400 text-xs">{formatTimestamp(reel.created_at)}</p>
                  </div>
                </div>
                {reel.caption && (
                  <p className="text-white text-sm mb-2 line-clamp-2">{reel.caption}</p>
                )}
                {reel.music_name && (
                  <div className="flex items-center gap-1.5 text-gray-300 text-xs">
                    <Music size={12} />
                    <span className="truncate">{reel.music_name}</span>
                  </div>
                )}
              </div>

              <div className="absolute bottom-20 right-2 flex flex-col items-center gap-4 z-20">
                <button onClick={() => toggleLike(reel.id)} className="flex flex-col items-center gap-1">
                  <motion.div whileTap={{ scale: 0.8 }} animate={{ scale: myLikes.has(reel.id) ? [1, 1.3, 1] : 1 }}>
                    <Heart size={28} className={myLikes.has(reel.id) ? 'text-red-500 fill-red-500' : 'text-white'} />
                  </motion.div>
                  <span className="text-white text-xs font-semibold">{(likes[reel.id] || reel.likes_count || 0)}</span>
                </button>
                <button
n                  onClick={() => { setShowComments(reel.id); fetchComments(reel.id); }}
                  className="flex flex-col items-center gap-1"
                >
                  <MessageCircle size={28} className="text-white" />
                  <span className="text-white text-xs font-semibold">{reel.comments_count || 0}</span>
                </button>
                <button className="flex flex-col items-center gap-1">
                  <Send size={26} className="text-white" />
                </button>
                <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getAvatarColor(reel.username)} flex items-center justify-center text-white font-bold text-xs overflow-hidden border border-white/20`}>
                  {reel.avatar_url ? <img src={reel.avatar_url} alt={reel.username} className="w-full h-full object-cover" /> : getInitials(reel.username)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {showComments && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowComments(null)}
              className="fixed inset-0 z-40 bg-black/50"
            />
            <motion.div
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-[#0d1320] border-t border-white/10 rounded-t-2xl max-h-[70vh] flex flex-col"
            >
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <h3 className="text-white font-bold text-sm">التعليقات</h3>
                <button onClick={() => setShowComments(null)} className="text-gray-400">
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {(comments[showComments] || []).length === 0 ? (
                  <p className="text-gray-500 text-sm text-center py-4">لا تعليقات بعد</p>
                ) : (
                  (comments[showComments] || []).map(c => (
                    <div key={c.id} className="flex gap-2">
                      <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getAvatarColor(c.username)} flex items-center justify-center text-white font-bold text-xs overflow-hidden flex-shrink-0`}>
                        {c.avatar_url ? <img src={c.avatar_url} alt={c.username} className="w-full h-full object-cover" /> : getInitials(c.username)}
                      </div>
                      <div className="flex-1">
                        <p className="text-emerald-400 text-xs font-semibold">{c.username}</p>
                        <p className="text-white text-sm">{c.text}</p>
                        <p className="text-gray-500 text-xs">{formatTimestamp(c.created_at)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              <div className="p-3 border-t border-white/10 flex gap-2">
                <input
                  type="text" value={commentText} onChange={e => setCommentText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') sendComment(showComments); }}
                  placeholder="اكتب تعليقاً..."
                  className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-full text-white text-sm outline-none focus:border-emerald-500/50"
                />
                <button
                  onClick={() => sendComment(showComments)}
                  disabled={!commentText.trim()}
                  className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center disabled:opacity-50"
                >
                  <Send size={16} />
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showUpload && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="bg-[#0d1320] border border-white/10 rounded-2xl p-6 w-full max-w-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold">نشر ريلز جديد</h3>
                <button onClick={() => { setShowUpload(false); setUploadFile(null); setUploadPreview(null); }} className="text-gray-400">
                  <X size={18} />
                </button>
              </div>
              {uploadPreview && (
                <video src={uploadPreview} className="w-full rounded-xl max-h-48 object-cover mb-3" muted loop autoPlay />
              )}
              <input
                type="text" value={uploadCaption} onChange={e => setUploadCaption(e.target.value)}
                placeholder="اكتب وصفاً..."
                className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm mb-3 outline-none focus:border-emerald-500/50"
              />
              <button
                onClick={handleUpload} disabled={uploading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {uploading ? <><Loader2 size={16} className="animate-spin" /> جاري الرفع...</> : 'نشر'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
