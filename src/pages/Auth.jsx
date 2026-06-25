import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, User, ArrowLeft, Loader2, AlertCircle, Send, Eye, EyeOff, Check } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { signInWithGoogle, handleGoogleRedirect } from '../lib/googleAuth';

export default function Auth() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [mode, setMode] = useState('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState('');

  useEffect(() => { handleGoogleRedirect(); }, []);
  useEffect(() => { if (!loading && user) navigate('/chat', { replace: true }); }, [user, loading, navigate]);

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!email || !password) { setError('يرجى ملء جميع الحقول'); return; }
    if (!validateEmail(email)) { setError('البريد الإلكتروني غير صالح'); return; }
    if (mode === 'signup' && !username.trim()) { setError('يرجى إدخال اسم المستخدم'); return; }
    if (mode === 'signup' && username.trim().length < 3) { setError('اسم المستخدم يجب أن يكون 3 أحرف على الأقل'); return; }
    if (password.length < 6) { setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل'); return; }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username, full_name: username } } });
        if (error) throw error;
        if (data.user && !data.session) { setSuccess('تم إنشاء الحساب! يمكنك تسجيل الدخول الآن.'); setMode('signin'); setPassword(''); }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) { setError(err.message || 'حدث خطأ ما'); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-[#0a0e1a] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-emerald-500/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[40%] h-[40%] bg-teal-500/10 rounded-full blur-[80px]" />
      </div>
      <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.4, ease: 'easeOut' }} className="relative z-10 w-full max-w-md">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-gray-400 hover:text-emerald-400 mb-4 transition-colors"><ArrowLeft size={18} /> رجوع</button>
        <div className="bg-[#0d1320]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20 mb-3">
              <svg viewBox="0 0 24 24" className="w-9 h-9 text-white" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.39 5.07L2 22l4.93-1.39C8.42 21.5 10.15 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z"/></svg>
            </div>
            <h2 className="text-2xl font-bold text-white mb-1">Iraq Chat</h2>
            <p className="text-sm text-gray-400">{mode === 'signin' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}</p>
          </div>
          <div className="flex bg-white/5 rounded-xl p-1 mb-6">
            <button onClick={() => { setMode('signin'); setError(''); setSuccess(''); }} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${mode === 'signin' ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg' : 'text-gray-400'}`}>دخول</button>
            <button onClick={() => { setMode('signup'); setError(''); setSuccess(''); }} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${mode === 'signup' ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg' : 'text-gray-400'}`}>حساب جديد</button>
          </div>
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2">
                <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" /><span className="text-sm text-red-300">{error}</span>
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {success && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-start gap-2">
                <Check size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" /><span className="text-sm text-emerald-300">{success}</span>
              </motion.div>
            )}
          </AnimatePresence>
          <form onSubmit={handleEmailAuth} className="space-y-3">
            {mode === 'signup' && (
              <div className="relative">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="اسم المستخدم (3 أحرف على الأقل)" className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-sm" />
              </div>
            )}
            <div className="relative">
              <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="البريد الإلكتروني" dir="ltr" className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-sm text-left" />
            </div>
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور (6 أحرف على الأقل)" dir="ltr" className="w-full pl-10 pr-10 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-500 focus:border-emerald-500/50 focus:bg-white/10 outline-none transition-all text-sm text-left" />
              <button type="button" onClick={() => setShowPassword(prev => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
            <button type="submit" disabled={busy} className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-sm">
              {busy ? <Loader2 size={18} className="animate-spin" /> : <>{mode === 'signin' ? 'تسجيل الدخول' : 'إنشاء الحساب'}<Send size={16} /></>}
            </button>
          </form>
          <div className="flex items-center gap-3 my-5"><div className="flex-1 h-px bg-white/10" /><span className="text-xs text-gray-500">أو</span><div className="flex-1 h-px bg-white/10" /></div>
          <button onClick={() => signInWithGoogle('Iraq Chat')} disabled={busy} className="w-full py-3 rounded-xl bg-white text-gray-800 font-semibold flex items-center justify-center gap-3 hover:bg-gray-100 transition-colors disabled:opacity-50 text-sm">
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.98 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.12-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.02 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            الدخول عبر Google
          </button>
          <p className="text-xs text-gray-500 text-center mt-4">بتسجيلك الدخول، أنت توافق على شروط الاستخدام وسياسة الخصوصية</p>
        </div>
      </motion.div>
    </div>
  );
}
