import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, Loader2, Check, LifeBuoy, Flag } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function Support() {
  const navigate = useNavigate();
const { user, profile } = useAuth();
  const [type, setType] = useState('support');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!subject.trim() || !message.trim()) { setError('يرجى ملء جميع الحقول'); return; }
    setSending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) { setError('يرجى تسجيل الدخول'); return; }
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ subject, message, type }),
      });
      if (!res.ok) throw new Error('فشل الإرسال');
      setSuccess(true);
      setSubject(''); setMessage('');
      setTimeout(() => navigate('/settings'), 2000);
    } catch (err) { setError(err.message); }
    finally { setSending(false); }
  };

  return (
    <div className="min-h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[100px]" />
      </div>
      <div className="relative z-10 max-w-lg mx-auto pb-8">
        <div className="sticky top-0 z-20 bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate('/settings')} className="text-gray-400 hover:text-emerald-400"><ArrowLeft size={20} /></button>
          <h1 className="text-white font-bold text-lg">{type === 'support' ? 'الدعم الفني' : 'البلاغات'}</h1>
        </div>

        <div className="p-4">
          <div className="flex bg-white/5 rounded-xl p-1 mb-6">
            <button onClick={() => setType('support')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${type === 'support' ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white' : 'text-gray-400'}`}><LifeBuoy size={14} className="inline ml-1" /> الدعم</button>
            <button onClick={() => setType('report')} className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${type === 'report' ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white' : 'text-gray-400'}`}><Flag size={14} className="inline ml-1" /> بلاغ</button>
          </div>

          {success ? (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-12">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-500/10 flex items-center justify-center mb-4"><Check size={32} className="text-emerald-400" /></div>
              <h2 className="text-white font-bold text-lg mb-1">تم الإرسال بنجاح!</h2>
              <p className="text-gray-400 text-sm">{type === 'support' ? 'سيتم الرد عليك في أقرب وقت' : 'تم استلام بلاغك وسيتم مراجعته'}</p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              {error && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm">{error}</div>}
              <div>
                <label className="text-xs text-gray-400 mb-1 block">{type === 'support' ? 'الموضوع' : 'سبب البلاغ'}</label>
                <input type="text" value={subject} onChange={e => setSubject(e.target.value)} placeholder={type === 'support' ? 'مثال: مشكلة في تسجيل الدخول' : 'مثال: مستخدم مزعج'} className="w-full px-3 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50" />
              </div>
              <div>
                <label className="text-xs text-gray-400 mb-1 block">{type === 'support' ? 'تفاصيل المشكلة' : 'تفاصيل البلاغ'}</label>
                <textarea value={message} onChange={e => setMessage(e.target.value)} rows={5} placeholder={type === 'support' ? 'اشرح المشكلة بالتفصيل...' : 'اشرح ما حدث...'} className="w-full px-3 py-3 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50 resize-none" />
              </div>
              <button type="submit" disabled={sending} className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50 text-sm">{sending ? <Loader2 size={18} className="animate-spin" /> : <><Send size={16} /> إرسال</>}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
