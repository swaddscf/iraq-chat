import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Bell, Moon, Globe, Lock, Info, LogOut, Volume2, User,
  Loader2, Trash2, Eye, UserX, LifeBuoy, Flag
} from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { getSettings, saveSettings } from '../lib/utils';

export default function Settings() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [settings, setSettings] = useState({
    notifications: true, sound: true, darkMode: true, autoTranslate: false, showLastSeen: true,
  });
  const [loggingOut, setLoggingOut] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [toast, setToast] = useState('');

  useEffect(() => {
    const saved = getSettings();
    setSettings(prev => ({ ...prev, ...saved }));
    setBlockedUsers(JSON.parse(localStorage.getItem('iraqchat_blocked') || '[]'));
    // Also fetch from DB
    fetchBlockedFromDB();
  }, []);

  const fetchBlockedFromDB = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch('/api/moderation?type=blocked', {
        headers: { 'Authorization': `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        const ids = data.map(b => b.blocked_user_id);
        setBlockedUsers(ids);
      }
    } catch {}
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const toggleSetting = (key) => {
    setSettings(prev => {
      const next = { ...prev, [key]: !prev[key] };
      saveSettings(next);
      return next;
    });
    showToast('تم تحديث الإعداد');
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
      navigate('/auth', { replace: true });
    } catch (err) { console.error('Logout error:', err); }
    finally { setLoggingOut(false); }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await fetch('/api/account', { method: 'DELETE', headers: { 'Authorization': `Bearer ${session.access_token}` } });
      if (!res.ok) throw new Error('فشل حذف الحساب');
      await supabase.auth.signOut();
      navigate('/', { replace: true });
    } catch (err) { showToast('فشل حذف الحساب'); }
    finally { setDeleting(false); setShowDeleteConfirm(false); }
  };

  const handleUnblock = async (userId) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await fetch('/api/moderation', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` }, body: JSON.stringify({ target_id: userId, action: 'unblock' }) });
      setBlockedUsers(prev => prev.filter(id => id !== userId));
      showToast('تم إلغاء الحظر');
    } catch { showToast('فشل إلغاء الحظر'); }
  };

  const sections = [
    {
      title: 'الحساب', items: [
        { icon: User, label: 'اسم المستخدم', value: `@${profile?.username || 'username'}` },
        { icon: User, label: 'البريد', value: user?.email || '', ltr: true },
        { icon: Info, label: 'معرّف المستخدم', value: user?.id?.substring(0, 8) || '', ltr: true },
      ]
    },
    {
      title: 'الإعدادات', items: [
        { icon: Bell, label: 'الإشعارات', toggle: 'notifications' },
        { icon: Volume2, label: 'أصوات الإشعارات', toggle: 'sound' },
        { icon: Moon, label: 'الوضع الليلي', toggle: 'darkMode' },
        { icon: Globe, label: 'ترجمة تلقائية', toggle: 'autoTranslate' },
        { icon: Eye, label: 'إظهار آخر ظهور', toggle: 'showLastSeen' },
      ]
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/10 rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto pb-8">
        <div className="sticky top-0 z-20 bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center gap-3">
          <button onClick={() => navigate('/chat')} className="text-gray-400 hover:text-emerald-400 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-white font-bold text-lg">الإعدادات</h1>
        </div>

        {sections.map((section, si) => (
          <div key={si} className="px-4 mt-6">
            <h3 className="text-gray-500 text-xs font-semibold uppercase mb-2 px-1">{section.title}</h3>
            <div className="space-y-1 bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
              {section.items.map((item, ii) => (
                <div key={ii} className="flex items-center justify-between px-4 py-3 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <item.icon size={18} className="text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-200">{item.label}</span>
                  </div>
                  {item.toggle !== undefined ? (
                    <button onClick={() => toggleSetting(item.toggle)} className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${settings[item.toggle] ? 'bg-emerald-500' : 'bg-white/10'}`}>
                      <motion.div animate={{ x: settings[item.toggle] ? 22 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-md" />
                    </button>
                  ) : (
                    <span className="text-xs text-gray-400 truncate max-w-[50%]" dir={item.ltr ? 'ltr' : 'rtl'}>{item.value}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className="px-4 mt-6">
          <h3 className="text-gray-500 text-xs font-semibold uppercase mb-2 px-1">الدعم والبلاغات</h3>
          <div className="space-y-1 bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
            <button onClick={() => navigate('/support')} className="w-full flex items-center gap-3 px-4 py-3 border-b border-white/5 hover:bg-white/5 transition-colors">
              <LifeBuoy size={18} className="text-emerald-400 flex-shrink-0" />
              <span className="text-sm text-gray-200 flex-1 text-right">الدعم الفني</span>
              <span className="text-xs text-gray-500">تواصل معنا</span>
            </button>
            <button onClick={() => navigate('/support')} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
              <Flag size={18} className="text-amber-400 flex-shrink-0" />
              <span className="text-sm text-gray-200 flex-1 text-right">تقديم بلاغ</span>
              <span className="text-xs text-gray-500">إبلاغ عن مشكلة</span>
            </button>
          </div>
        </div>

        <div className="px-4 mt-6">
          <h3 className="text-gray-500 text-xs font-semibold uppercase mb-2 px-1">المستخدمون المحظورون</h3>
          <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden">
            {blockedUsers.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <UserX size={24} className="text-gray-600 mx-auto mb-2" />
                <p className="text-gray-500 text-xs">لا يوجد مستخدمون محظورون</p>
              </div>
            ) : (
              blockedUsers.map((userId, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-3 border-b border-white/5 last:border-0">
                  <span className="text-sm text-gray-300 truncate" dir="ltr">{userId.substring(0, 16)}...</span>
                  <button onClick={() => handleUnblock(userId)} className="text-xs text-emerald-400 font-medium hover:text-emerald-300">إلغاء الحظر</button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="px-4 mt-6">
          <h3 className="text-gray-500 text-xs font-semibold uppercase mb-2 px-1">حول</h3>
          <div className="bg-white/5 rounded-2xl border border-white/10 p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-7 h-7 text-white" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12c0 1.85.5 3.58 1.39 5.07L2 22l4.93-1.39C8.42 21.5 10.15 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2z"/></svg>
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Iraq Chat</h4>
                <p className="text-gray-500 text-xs">الإصدار 3.0.0</p>
              </div>
            </div>
            <p className="text-gray-400 text-xs leading-relaxed">
              تطبيق دردشة عصري للعراق — رسائل نصية وصوتية، محادثات خاصة، ريلز، ترجمة فورية، نظام بلاغات وحماية كاملة للخصوصية.
            </p>
          </div>
        </div>

        <div className="px-4 mt-6 space-y-3">
          <button onClick={() => setShowDeleteConfirm(true)} className="w-full py-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 font-semibold flex items-center justify-center gap-2 hover:bg-red-500/20 transition-colors text-sm">
            <Trash2 size={18} /> حذف الحساب نهائياً
          </button>
          <button onClick={() => setShowLogoutConfirm(true)} className="w-full py-3 rounded-xl bg-white/5 border border-white/10 text-gray-300 font-semibold flex items-center justify-center gap-2 hover:bg-white/10 transition-colors text-sm">
            <LogOut size={18} /> تسجيل الخروج
          </button>
        </div>

        <p className="text-center text-xs text-gray-600 mt-6">Iraq Chat © 2024 — صُنع بحب للعراق 🇮🇶</p>
      </div>

      <ConfirmDialog open={showLogoutConfirm} title="تسجيل الخروج؟" message="هل أنت متأكد من رغبتك في تسجيل الخروج؟" confirmText="خروج" cancelText="إلغاء" onConfirm={handleLogout} onCancel={() => setShowLogoutConfirm(false)} />
      <ConfirmDialog open={showDeleteConfirm} title="حذف الحساب؟" message="سيتم حذف حسابك وكل بياناتك نهائياً. لا يمكن التراجع." confirmText="حذف نهائي" cancelText="إلغاء" onConfirm={handleDeleteAccount} onCancel={() => setShowDeleteConfirm(false)} />

      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">{toast}</motion.div>
        )}
      </AnimatePresence>

      {deleting && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={32} className="text-red-500 animate-spin" />
            <p className="text-white text-sm">جاري حذف الحساب...</p>
          </div>
        </div>
      )}
    </div>
  );
}
