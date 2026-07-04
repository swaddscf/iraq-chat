import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause } from 'lucide-react';
import { formatTimestamp, getAvatarColor, getInitials, formatTime, getNameColor, QUICK_REACTIONS } from '../lib/utils';
import TextFormatter from './TextFormatter';

function VoicePlayer({ url, duration, isOwn }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [dur, setDur] = useState(duration || 0);
  const audioRef = useRef(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTimeUpdate = () => { 
      setCurrentTime(audio.currentTime); 
      setProgress((audio.currentTime / (audio.duration || 1)) * 100); 
    };
    const onLoaded = () => setDur(audio.duration || duration || 0);
    const onEnd = () => { 
      setPlaying(false); 
      setProgress(0); 
      setCurrentTime(0); 
    };
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('ended', onEnd);
    return () => { 
      audio.removeEventListener('timeupdate', onTimeUpdate); 
      audio.removeEventListener('loadedmetadata', onLoaded); 
      audio.removeEventListener('ended', onEnd); 
    };
  }, [duration]);

  const toggle = (e) => { 
    e.stopPropagation(); 
    const audio = audioRef.current; 
    if (!audio) return; 
    if (playing) { 
      audio.pause(); 
      setPlaying(false); 
    } else { 
      audio.play(); 
      setPlaying(true); 
    } 
  };

  const bars = Array.from({ length: 24 }, (_, i) => {
    const seed = (i * 37) % 100; 
    const height = 20 + (seed % 60) * 0.5; 
    const active = (i / 24) * 100 < progress;
    return (
      <div 
        key={i} 
        className={`w-0.5 rounded-full transition-colors ${active ? (isOwn ? 'bg-white' : 'bg-emerald-400') : (isOwn ? 'bg-white/40' : 'bg-gray-500/40')}`} 
        style={{ height: `${height}px` }} 
      />
    );
  });

  return (
    <div className="flex items-center gap-2 py-1 min-w-[160px] sm:min-w-[200px]">
      <button 
        onClick={toggle} 
        className={`flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center transition-all ${isOwn ? 'bg-white/20 hover:bg-white/30' : 'bg-emerald-500 hover:bg-emerald-600'}`}
      >
        {playing ? <Pause size={16} className="text-white" /> : <Play size={16} className="text-white ml-0.5" />}
      </button>
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-center h-8 gap-0.5">{bars}</div>
        <div className={`text-[10px] ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>{formatTime(currentTime)} / {formatTime(dur)}</div>
      </div>
      <audio ref={audioRef} src={url} preload="metadata" />
    </div>
  );
}

function ReactionBar({ reactions, currentUserId, onReact }) {
  if (!reactions || reactions.length === 0) return null;
  const grouped = {};
  reactions.forEach(r => { 
    if (!grouped[r.emoji]) grouped[r.emoji] = []; 
    grouped[r.emoji].push(r); 
  });
  return (
    <div className="flex flex-wrap gap-1 mt-1">
      {Object.entries(grouped).map(([emoji, users]) => {
        const hasReacted = users.some(r => r.user_id === currentUserId);
        return (
          <button 
            key={emoji} 
            onClick={(e) => { 
              e.stopPropagation(); 
              onReact?.(emoji); 
            }} 
            className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs transition-colors ${hasReacted ? 'bg-emerald-500/30 text-emerald-300' : 'bg-white/10 hover:bg-white/20'}`}
          >
            <span>{emoji}</span>
            <span className={hasReacted ? 'text-emerald-300' : 'text-gray-400'}>{users.length}</span>
          </button>
        );
      })}
    </div>
  );
}

function QuickReactions({ onSelect, isOwn }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 10, scale: 0.9 }}
      className={`absolute z-30 bg-[#1a2332] border border-white/10 rounded-full px-2 py-1 flex items-center gap-0.5 shadow-xl ${isOwn ? 'bottom-full right-0 mb-1' : 'bottom-full left-0 mb-1'}`}
    >
      {QUICK_REACTIONS.map(emoji => (
        <button 
          key={emoji} 
          onClick={(e) => { 
            e.stopPropagation(); 
            onSelect(emoji); 
          }} 
          className="w-7 h-7 flex items-center justify-center text-base hover:bg-white/10 rounded-full transition-colors"
        >
          {emoji}
        </button>
      ))}
    </motion.div>
  );
}

export default function MessageBubble({ message, isOwn, showAvatar, showName, onLongPress, onReact, onReply, onViewProfile, translatedText, reactions, currentUserId, onImageClick, onVideoClick, searchQuery }) {
  const [showTranslation, setShowTranslation] = useState(!!translatedText);
  const [showQuickReactions, setShowQuickReactions] = useState(false);
  const quickReactionsTimerRef = useRef(null);

  useEffect(() => { 
    if (translatedText) setShowTranslation(true); 
  }, [translatedText]);

  useEffect(() => () => { 
    if (quickReactionsTimerRef.current) clearTimeout(quickReactionsTimerRef.current); 
  }, []);

  const handlePressStart = (e) => {
    if (e.button === 2) return;
    const timer = setTimeout(() => { 
      onLongPress?.(message); 
    }, 500);
    const cancel = () => clearTimeout(timer);
    document.addEventListener('mouseup', cancel, { once: true });
    document.addEventListener('touchend', cancel, { once: true });
    document.addEventListener('mousemove', cancel, { once: true });
    document.addEventListener('touchmove', cancel, { once: true });
  };

  const handleDoubleClick = (e) => {
    e.stopPropagation();
    setShowQuickReactions(prev => !prev);
    if (quickReactionsTimerRef.current) clearTimeout(quickReactionsTimerRef.current);
    quickReactionsTimerRef.current = setTimeout(() => setShowQuickReactions(false), 4000);
  };

  const avatarColor = getAvatarColor(message.username);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`flex gap-2 sm:gap-3 px-2 sm:px-4 py-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
      onContextMenu={(e) => { 
        e.preventDefault(); 
        onLongPress?.(message); 
      }}
    >
      <div className="flex-shrink-0 w-9 sm:w-10">
        {showAvatar && !isOwn && (
          <button 
            onClick={() => onViewProfile?.(message)} 
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-bold hover:shadow-lg transition-all`}
          >
            {message.avatar_url ? (
              <img src={message.avatar_url} alt={message.username} className="w-full h-full object-cover rounded-full" loading="lazy" />
            ) : (
              getInitials(message.username)
            )}
          </button>
        )}
      </div>
      <div className={`flex flex-col max-w-[78%] sm:max-w-[65%] ${isOwn ? 'items-end' : 'items-start'}`}>
        {showName && !isOwn && (
          <button 
            onClick={() => onViewProfile?.(message)} 
            className="text-xs font-semibold mb-0.5 px-1 truncate max-w-full hover:underline" 
            style={{ color: getNameColor(message.username) }}
          >
            {message.username || 'مستخدم'}
          </button>
        )}
        <div className="relative">
          <AnimatePresence>
            {showQuickReactions && (
              <QuickReactions 
                isOwn={isOwn} 
                onSelect={(emoji) => { 
                  onReact?.(message, emoji); 
                  setShowQuickReactions(false); 
                }} 
              />
            )}
          </AnimatePresence>
          <div
            onMouseDown={handlePressStart}
            onTouchStart={handlePressStart}
            onDoubleClick={handleDoubleClick}
            className={`relative rounded-2xl px-3 py-2 shadow-lg cursor-pointer select-none ${isOwn ? 'bg-gradient-to-br from-emerald-600 to-teal-700 text-white rounded-tr-md' : 'bg-[#1a2332] text-white rounded-tl-md'}`}
          >
            {message.reply_to_id && (
              <div className={`mb-2 p-2 rounded-lg border-r-2 ${isOwn ? 'bg-black/20 border-white/50' : 'bg-black/20 border-emerald-400'}`}>
                <p className={`text-xs font-semibold ${isOwn ? 'text-emerald-200' : 'text-emerald-400'}`}>
                  {message.reply_to_username || 'مستخدم'}
                </p>
                <p className={`text-xs truncate ${isOwn ? 'text-white/70' : 'text-gray-400'}`}>
                  {message.reply_to_voice ? '🎤 رسالة صوتية' : (message.reply_to_text || 'رسالة')}
                </p>
              </div>
            )}
            {message.video_url ? (
              <div className="flex flex-col gap-1">
                <div 
                  className="relative rounded-xl overflow-hidden cursor-pointer" 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    onVideoClick?.(message.video_url); 
                  }}
                >
                  <video src={message.video_url} className="w-full max-h-60 object-cover" preload="metadata" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                      <Play size={24} className="text-white ml-1" />
                    </div>
                  </div>
                  {message.video_duration > 0 && (
                    <div className="absolute bottom-1 right-1 px-1.5 py-0.5 bg-black/60 rounded text-white text-[10px]">
                      {formatTime(message.video_duration)}
                    </div>
                  )}
                </div>
                {message.text && <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>}
              </div>
            ) : message.image_url ? (
              <div className="flex flex-col gap-1">
                <img 
                  src={message.image_url} 
                  alt="صورة" 
                  className="rounded-xl max-w-full max-h-60 object-cover cursor-pointer" 
                  loading="lazy" 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    onImageClick?.(message.image_url, message.text); 
                  }}
                />
                {message.text && <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.text}</p>}
              </div>
            ) : message.voice_url ? (
              <VoicePlayer url={message.voice_url} duration={message.voice_duration} isOwn={isOwn} />
            ) : (
              <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                <TextFormatter text={message.text} />
              </p>
            )}
            {showTranslation && translatedText && (
              <div className={`mt-2 pt-2 border-t ${isOwn ? 'border-white/20' : 'border-white/10'}`}>
                <div className={`text-[10px] mb-0.5 ${isOwn ? 'text-white/60' : 'text-gray-500'}`}>الترجمة:</div>
                <p className="text-sm leading-relaxed">{translatedText}</p>
              </div>
            )}
            <div className={`text-[10px] mt-1 flex items-center gap-1 ${isOwn ? 'text-white/60 justify-end' : 'text-gray-500'}`}>
              {message.edited && <span className="italic">تم التعديل</span>}
              {formatTimestamp(message.created_at)}
              {isOwn && <span className="text-sky-300">{message.isOptimistic ? '⏱' : '✓'}</span>}
            </div>
          </div>
          <ReactionBar 
            reactions={reactions} 
            currentUserId={currentUserId} 
            onReact={(emoji) => onReact?.(message, emoji)} 
          />
        </div>
      </div>
    </motion.div>
  );
}
