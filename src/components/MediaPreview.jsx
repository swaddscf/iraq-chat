import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Send, Image as ImageIcon, Video, Type } from 'lucide-react';
import { formatFileSize, validateMediaFile } from '../lib/notifications';

export default function MediaPreview({ file, type, onSend, onCancel }) {
  const [preview, setPreview] = useState(null);
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);

  useEffect(() => {
    if (!file) return;
    const validation = validateMediaFile(file, type);
    if (!validation.valid) { setError(validation.error); return; }
    const reader = new FileReader();
    reader.onload = () => setPreview(reader.result);
    reader.readAsDataURL(file);
  }, [file, type]);

  const handleSend = () => { if (error) return; setSending(true); onSend({ file, caption: caption.trim(), type, duration: videoDuration }); };

  if (!file) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} className="bg-[#0d1320] border border-white/10 rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-[#0d1320] border-b border-white/10 px-4 py-3 flex items-center justify-between z-10">
          <h3 className="text-white font-bold text-sm flex items-center gap-2">
            {type === 'video' ? <Video size={16} className="text-emerald-400" /> : <ImageIcon size={16} className="text-emerald-400" />}
            {type === 'video' ? 'معاينة الفيديو' : 'معاينة الصورة'}
          </h3>
          <button onClick={onCancel} className="text-gray-400 hover:text-white"><X size={20} /></button>
        </div>
        <div className="p-4">
          {error ? (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm text-center">{error}</div>
          ) : (
            <>
              <div className="relative rounded-xl overflow-hidden mb-3 bg-black/30">
                {type === 'video' ? (
                  <video src={preview} className="w-full max-h-60 object-contain" controls onLoadedMetadata={e => setVideoDuration(e.target.duration)} />
                ) : (
                  <img src={preview} alt="preview" className="w-full max-h-60 object-contain" />
                )}
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/50 rounded-lg text-white text-xs">{formatFileSize(file.size)}{videoDuration > 0 && ` • ${Math.round(videoDuration)}s`}</div>
              </div>
              <div className="relative mb-3">
                <Type size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input type="text" value={caption} onChange={e => setCaption(e.target.value)} placeholder="أضف نصاً..." className="w-full pr-9 pl-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50" />
              </div>
              <button onClick={handleSend} disabled={sending} className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-sm">
                <Send size={16} /> إرسال
              </button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
