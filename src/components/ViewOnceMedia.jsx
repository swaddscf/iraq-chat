import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Eye, Timer, Lock, AlertTriangle } from 'lucide-react';
import { formatDuration, getRemainingTime, isMediaExpired } from '../lib/notifications';

export default function ViewOnceMedia({ media, isOwn, onViewed }) {
  const [state, setState] = useState('locked'); // locked, viewing, viewed, expired
  const [countdown, setCountdown] = useState(null);
  const [showVideo, setShowVideo] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!media) return;
    if (media.viewed && !isOwn) {
      setState('viewed');
    } else if (media.expires_at && isMediaExpired(media.expires_at)) {
      setState('expired');
    } else {
      setState('locked');
    }
  }, [media, isOwn]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleView = () => {
    if (state !== 'locked') return;
    setState('viewing');
    setShowVideo(true);
    onViewed?.();

    if (media.expires_at) {
      setCountdown(getRemainingTime(media.expires_at));
      timerRef.current = setInterval(() => {
        const remaining = getRemainingTime(media.expires_at);
        if (remaining <= 0) {
          clearInterval(timerRef.current);
          setState('expired');
          setShowVideo(false);
        } else {
          setCountdown(remaining);
        }
      }, 1000);
    }
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (playing) { v.pause(); setPlaying(false); }
    else { v.play(); setPlaying(true); }
  };

  if (state === 'expired') {
    return (
      <div className="flex flex-col items-center justify-center py-6 px-4 min-w-[200px]">
        <AlertTriangle size={28} className="text-gray-500 mb-2" />
        <p className="text-xs text-gray-500">انتهت صلاحية هذه الوسائط</p>
      </div>
    );
  }

  if (state === 'viewed' && !isOwn) {
    return (
      <div className="flex flex-col items-center justify-center py-6 px-4 min-w-[200px]">
        <Eye size={28} className="text-gray-500 mb-2" />
        <p className="text-xs text-gray-500">تمت مشاهدة هذه الوسائط</p>
      </div>
    );
  }

  if (state === 'locked') {
    return (
      <button
        onClick={handleView}
        className="flex flex-col items-center justify-center py-6 px-4 min-w-[200px] bg-black/20 rounded-xl hover:bg-black/30 transition-colors"
      >
        {media.media_type === 'video' ? (
          <Play size={32} className="text-white mb-2" />
        ) : (
          <Eye size={32} className="text-white mb-2" />
        )}
        <p className="text-xs text-white/80">اضغط للمشاهدة</p>
        {media.is_view_once && (
          <div className="flex items-center gap-1 mt-1">
            <Lock size={10} className="text-amber-400" />
            <span className="text-[10px] text-amber-400">مشاهدة مرة واحدة</span>
          </div>
        )}
      </button>
    );
  }

  // Viewing state
  return (
    <div className="flex flex-col gap-1 min-w-[200px]">
      {media.media_type === 'video' ? (
        <div className="relative rounded-xl overflow-hidden">
          <video
            ref={videoRef}
            src={media.media_url}
            className="max-w-full max-h-64 rounded-xl"
            onClick={togglePlay}
            onEnded={() => setPlaying(false)}
            autoPlay
            controls={false}
          />
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/30"
          >
            {playing ? (
              <Pause size={32} className="text-white" />
            ) : (
              <Play size={32} className="text-white" />
            )}
          </button>
          {countdown !== null && (
            <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 rounded-full flex items-center gap-1">
              <Timer size={12} className="text-amber-400" />
              <span className="text-xs text-white font-mono">{formatDuration(countdown)}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="relative rounded-xl overflow-hidden">
          <img src={media.media_url} alt="media" className="max-w-full max-h-64 rounded-xl" />
          {countdown !== null && (
            <div className="absolute top-2 right-2 px-2 py-1 bg-black/60 rounded-full flex items-center gap-1">
              <Timer size={12} className="text-amber-400" />
              <span className="text-xs text-white font-mono">{formatDuration(countdown)}</span>
            </div>
          )}
        </div>
      )}
      {media.media_caption && (
        <p className="text-sm leading-relaxed">{media.media_caption}</p>
      )}
    </div>
  );
}
