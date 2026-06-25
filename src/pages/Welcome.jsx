import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { MessageCircle, Sparkles, Shield, Globe, Mic, Image as ImageIcon, Heart, Video } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const floatingMessages = [
  { text: 'مرحبا', x: '10%', y: '15%', delay: 0, size: 'text-2xl' },
  { text: 'السلام عليكم', x: '75%', y: '20%', delay: 0.5, size: 'text-xl' },
  { text: 'كيف الحال؟', x: '15%', y: '60%', delay: 1, size: 'text-lg' },
  { text: '✨', x: '80%', y: '70%', delay: 1.5, size: 'text-3xl' },
  { text: 'اهلا', x: '50%', y: '10%', delay: 2, size: 'text-xl' },
  { text: '💬', x: '30%', y: '80%', delay: 2.5, size: 'text-2xl' },
  { text: 'تسلم', x: '65%', y: '45%', delay: 3, size: 'text-lg' },
  { text: '🎉', x: '5%', y: '40%', delay: 3.5, size: 'text-2xl' },
];

export default function Welcome() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [entered, setEntered] = useState(false);
  const [isReturning, setIsReturning] = useState(false);

  useEffect(() => { if (!loading && user) navigate('/chat', { replace: true }); }, [user, loading, navigate]);
  useEffect(() => { const visited = localStorage.getItem('iraqchat_visited'); if (visited) setIsReturning(true); localStorage.setItem('iraqchat_visited', 'true'); }, []);

  const handleEnter = () => {
    setEntered(true);
    // Add haptic feedback if available
    if (navigator.vibrate) navigator.vibrate(50);
    setTimeout(() => navigate('/auth'), 600);
  };

  return (
    <div className="min-h-screen bg-[#0a0e1a] relative overflow-hidden flex flex-col items-center justify-center">
      <div className="absolute inset-0 overflow-hidden"><div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-emerald-500/15 rounded-full blur-[100px] animate-float-slow" /><div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-teal-500/15 rounded-full blur-[100px] animate-float-slower" /><div className="absolute top-[30%] right-[20%] w-[40%] h-[40%] bg-amber-500/10 rounded-full blur-[80px] animate-float-medium" /></div>
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
      <div className="absolute inset-0 pointer-events-none">
        {floatingMessages.map((msg, i) => (
          <motion.div key={i} initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 0.6, scale: 1, y: [0, -20, 0] }} transition={{ opacity: { duration: 1, delay: msg.delay }, scale: { duration: 0.5, delay: msg.delay }, y: { duration: 4, repeat: Infinity, delay: msg.delay, ease: 'easeInOut' } }} className={`absolute ${msg.size} text-white/40 font-bold`} style={{ left: msg.x, top: msg.y }}>{msg.text}</motion.div>
        ))}
      </div>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: entered ? 0 : 1, y: entered ? -50 : 0 }} transition={{ duration: 0.5, ease: 'easeOut' }} className="relative z-10 flex flex-col items-center text-center px-6">
        <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', delay: 0.2, stiffness: 200, damping: 15 }} className="relative mb-8">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-emerald-400 via-teal-500 to-emerald-700 flex items-center justify-center shadow-2xl shadow-emerald-500/30 relative"><MessageCircle size={52} className="text-white" strokeWidth={2.5} /><div className="absolute -top-2 -right-2 bg-amber-400 rounded-full p-1.5 shadow-lg"><Sparkles size={14} className="text-amber-900" /></div></div>
          <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }} transition={{ duration: 2, repeat: Infinity }} className="absolute inset-0 rounded-3xl bg-emerald-500/30 blur-xl -z-10" />
        </motion.div>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="text-5xl sm:text-6xl font-black mb-3"><span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">Iraq Chat</span></motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }} className="text-lg sm:text-xl text-gray-400 font-semibold mb-2">{isReturning ? 'مرحباً بعودتك!' : 'دردشة العراق'}</motion.p>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="text-sm text-gray-500 mb-12 max-w-xs">تواصل مع أصدقائك في العراق والعالم — رسائل نصية وصوتية وصور وفيديو بتصميم عصري جذاب</motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="flex flex-wrap justify-center gap-3 mb-10">
          {[{ icon: MessageCircle, label: 'دردشة عامة' }, { icon: Mic, label: 'رسائل صوتية' }, { icon: ImageIcon, label: 'مشاركة الصور' }, { icon: Video, label: 'مشاركة الفيديو' }, { icon: Globe, label: 'ترجمة فورية' }, { icon: Shield, label: 'أمان وخصوصية' }, { icon: Heart, label: 'تفاعلات' }].map((f, i) => (
            <div key={i} className="flex items-center gap-2 px-4 py-2 bg-white/5 backdrop-blur-sm rounded-full border border-white/10"><f.icon size={14} className="text-emerald-400" /><span className="text-xs text-gray-300 font-medium">{f.label}</span></div>
          ))}
        </motion.div>
        <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1, type: 'spring' }} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={handleEnter} className="group relative px-10 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-lg shadow-xl shadow-emerald-500/30 overflow-hidden"><span className="relative z-10 flex items-center gap-2">{isReturning ? 'متابعة الدردشة' : 'ابدأ الدردشة'}<motion.span animate={{ x: [0, 5, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>←</motion.span></span><div className="absolute inset-0 bg-gradient-to-r from-teal-400 to-emerald-500 opacity-0 group-hover:opacity-100 transition-opacity" /></motion.button>
      </motion.div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.4 }} transition={{ delay: 1.5 }} className="absolute bottom-6 text-xs text-gray-600">Iraq Chat © 2024 — صُنع بحب للعراق 🇮🇶</motion.p>
    </div>
  );
}
