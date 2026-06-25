import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export default function ImageLightbox({ src, caption, isVideo, onClose }) {
  return (
    <AnimatePresence>
      {src && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4"
        >
          <button onClick={onClose} className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-10">
            <X size={24} />
          </button>
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.8 }}
            onClick={e => e.stopPropagation()}
            className="max-w-full max-h-full flex flex-col items-center"
          >
            {isVideo ? (
              <video src={src} controls autoPlay className="max-w-full max-h-[85vh] rounded-xl" />
            ) : (
              <img src={src} alt={caption || ''} className="max-w-full max-h-[85vh] rounded-xl object-contain" />
            )}
            {caption && !isVideo && <p className="text-white text-sm mt-4 text-center max-w-lg">{caption}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
