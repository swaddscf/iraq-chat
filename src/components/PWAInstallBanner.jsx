import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Smartphone } from 'lucide-react';
import { isPWAInstalled, promptPWAInstall, hasInstallPrompt } from '../lib/notifications';

export default function PWAInstallBanner() {
  const [show, setShow] = useState(false);
  const dismissedRef = useRef(false);

  useEffect(() => {
    if (isPWAInstalled()) return;

    const dismissedAt = sessionStorage.getItem('pwa_banner_dismissed');
    if (dismissedAt && Date.now() - parseInt(dismissedAt) < 30 * 60 * 1000) return;

    const timer = setTimeout(() => {
      if (!dismissedRef.current) setShow(true);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  const handleInstall = async () => {
    const success = await promptPWAInstall();
    if (success) {
      setShow(false);
    } else {
      handleDismiss();
    }
  };

  const handleDismiss = () => {
    dismissedRef.current = true;
    setShow(false);
    sessionStorage.setItem('pwa_banner_dismissed', String(Date.now()));
  };

  if (!show) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -80, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed top-0 left-0 right-0 z-[100] bg-gradient-to-r from-emerald-600 to-teal-600 shadow-lg"
      >
        <div className="max-w-4xl mx-auto px-4 py-2.5 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
            <Smartphone size={18} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-bold text-sm">ثبّت Iraq Chat على جهازك</p>
            <p className="text-white/80 text-xs">وصول أسرع وتجربة أفضل</p>
          </div>
          <button
            onClick={handleInstall}
            className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-white text-emerald-700 font-bold text-xs flex items-center gap-1.5 hover:bg-gray-100 transition-colors"
          >
            <Download size={14} /> تثبيت
          </button>
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
