import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, ChevronLeft, ChevronRight, Eye, Loader2, Camera } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { getAvatarColor, getInitials, formatTimestamp } from '../lib/utils';

export default function StoriesViewer({ stories, onClose }) {
  const { user, profile } = useAuth();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);
  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const current = stories[currentIdx];

  const markViewed = useCallback(async (storyId) => {
    try {
      const token = await getToken();
      await fetch('/api/story-views', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ story_id: storyId }),
      });
    } catch {}
  }, [getToken]);

  useEffect(() => {
    if (current) markViewed(current.id);
  }, [current, markViewed]);

  useEffect(() => {
    if (!current || paused) return;
    setProgress(0);
    const duration = current.media_type === 'video' ? 15000 : 5000;
    const interval = 50;
    const step = (interval / duration) * 100;
    timerRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(timerRef.current);
          if (currentIdx < stories.length - 1) {
            setCurrentIdx(prev => prev + 1);
          } else {
            onClose();
          }
          return 0;
        }
        return prev + step;
      });
    }, interval);
    return () => clearInterval(timerRef.current);
  }, [current, paused, currentIdx, stories.length, onClose]);

  const goNext = () => {
    if (currentIdx < stories.length - 1) setCurrentIdx(prev => prev + 1);
    else onClose();
  };

  const goPrev = () => {
    if (currentIdx > 0) { setCurrentIdx(prev => prev - 1); setProgress(0); }
  };

  if (!current) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-black flex items-center justify-center"
    >
      <div className="relative w-full h-full max-w-md mx-auto">
        <div className="absolute top-0 left-0 right-0 z-30 p-3">
          <div className="flex gap-1 mb-2">
            {stories.map((_, i) => (
              <div key={i} className="flex-1 h-0.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all"
                  style={{ width: i < currentIdx ? '100%' : i === currentIdx ? `${progress}%` : '0%' }}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getAvatarColor(current.username)} flex items-center justify-center text-white font-bold text-xs overflow-hidden`}>
                {current.avatar_url ? <img src={current.avatar_url} alt={current.username} className="w-full h-full object-cover" /> : getInitials(current.username)}
              </div>
              <div>
                <p className="text-white text-xs font-bold">{current.username}</p>
                <p className="text-gray-400 text-[10px]">{formatTimestamp(current.created_at)}</p>
              </div>
            </div>
            <button onClick={onClose} className="text-white p-1">
              <X size={20} />
            </button>
          </div>
        </div>

        {current.media_type === 'video' ? (
          <video
            src={current.media_url}
            className="w-full h-full object-contain"
            autoPlay
            loop
            muted
            playsInline
          />
        ) : (
          <img src={current.media_url} alt={current.caption || ''} className="w-full h-full object-contain" />
        )}

        {current.caption && (
          <div className="absolute bottom-20 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent">
            <p className="text-white text-sm">{current.caption}</p>
          </div>
        )}

        <div className="absolute bottom-4 left-4 flex items-center gap-1 text-white/70 text-xs">
          <Eye size={12} />
          <span>{current.views_count || 0} مشاهدة</span>
        </div>

        <button
          onClick={goPrev}
          className="absolute left-0 top-0 bottom-0 w-1/3 z-20"
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        />
        <button
          onClick={goNext}
          className="absolute right-0 top-0 bottom-0 w-2/3 z-20"
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
        />

        {currentIdx > 0 && (
          <button onClick={goPrev} className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white z-30">
            <ChevronLeft size={18} />
          </button>
        )}
        {currentIdx < stories.length - 1 && (
          <button onClick={goNext} className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 flex items-center justify-center text-white z-30">
            <ChevronRight size={18} />
          </button>
        )}
      </div>
    </motion.div>
  );
}

export function StoriesBar({ stories, onView, onAdd }) {
  const { user, profile } = useAuth();
  const [showAdd, setShowAdd] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const fileInputRef = useRef(null);
  const getToken = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  }, []);

  const myStories = stories.filter(s => s.user_id === user?.id);
  const otherStories = stories.filter(s => s.user_id !== user?.id);
  const uniqueUsers = {};
  otherStories.forEach(s => { if (!uniqueUsers[s.user_id]) uniqueUsers[s.user_id] = []; uniqueUsers[s.user_id].push(s); });

  const handleFileSelect = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setShowAdd(true);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const token = await getToken();
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        const isVideo = file.type.startsWith('video/');
        const ext = file.name.split('.').pop();
        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            fileName: `story_${Date.now()}.${ext}`,
            fileBase64: base64,
            contentType: file.type,
            folder: 'stories',
          }),
        });
        if (!uploadRes.ok) throw new Error('فشل الرفع');
        const { url } = await uploadRes.json();
        await fetch('/api/stories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({
            media_url: url,
            media_type: isVideo ? 'video' : 'image',
            caption,
            username: profile?.username,
            avatar_url: profile?.avatar_url,
          }),
        });
        setShowAdd(false);
        setFile(null);
        setPreview(null);
        setCaption('');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error('Story upload error:', err);
      setUploading(false);
    }
  };

  return (
    <>
      <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleFileSelect} className="hidden" />
      <div className="flex gap-3 px-4 py-3 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="flex-shrink-0 flex flex-col items-center gap-1"
        >
          <div className="relative w-14 h-14 rounded-full border-2 border-dashed border-emerald-500/50 flex items-center justify-center bg-white/5">
            <Plus size={20} className="text-emerald-400" />
            {profile?.avatar_url && (
              <img src={profile.avatar_url} alt="me" className="absolute inset-0 w-full h-full rounded-full object-cover opacity-40" />
            )}
          </div>
          <span className="text-[10px] text-gray-400">قصتك</span>
        </button>

        {Object.entries(uniqueUsers).map(([userId, userStories]) => (
          <button
            key={userId}
            onClick={() => onView(userStories)}
            className="flex-shrink-0 flex flex-col items-center gap-1"
          >
            <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-emerald-400 via-teal-500 to-amber-400">
              <div className="w-full h-full rounded-full p-0.5 bg-[#0a0e1a]">
                <div className={`w-full h-full rounded-full bg-gradient-to-br ${getAvatarColor(userStories[0].username)} flex items-center justify-center text-white font-bold text-sm overflow-hidden`}>
                  {userStories[0].avatar_url ? <img src={userStories[0].avatar_url} alt={userStories[0].username} className="w-full h-full object-cover" /> : getInitials(userStories[0].username)}
                </div>
              </div>
            </div>
            <span className="text-[10px] text-gray-400 truncate max-w-[56px]">{userStories[0].username}</span>
          </button>
        ))}
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              className="bg-[#0d1320] border border-white/10 rounded-2xl p-6 w-full max-w-sm"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-bold">إضافة قصة</h3>
                <button onClick={() => { setShowAdd(false); setFile(null); setPreview(null); }} className="text-gray-400">
                  <X size={18} />
                </button>
              </div>
              {preview && (
                file?.type.startsWith('video/') ? (
                  <video src={preview} className="w-full rounded-xl max-h-48 object-cover mb-3" muted loop autoPlay />
                ) : (
                  <img src={preview} alt="preview" className="w-full rounded-xl max-h-48 object-cover mb-3" />
                )
              )}
              <input
                type="text" value={caption} onChange={e => setCaption(e.target.value)}
                placeholder="اكتب وصفاً..."
                className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm mb-3 outline-none focus:border-emerald-500/50"
              />
              <button
                onClick={handleUpload} disabled={uploading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {uploading ? <><Loader2 size={16} className="animate-spin" /> جاري الرفع...</> : 'نشر القصة'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
