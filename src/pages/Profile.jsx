import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Camera, Edit2, Image, Trash2, Loader2, Check, X, Lock, Eye, MessageCircle, Calendar, Phone, Maximize2, Send } from 'lucide-react';
import supabase from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import AvatarCropper from '../components/AvatarCropper';
import ImageLightbox from '../components/ImageLightbox';
import ConfirmDialog from '../components/ConfirmDialog';
import { getProfileCompletion, getAvatarColor, getInitials } from '../lib/utils';

export default function Profile() {
  const navigate = useNavigate();
  const { userId: viewUserId } = useParams();
  const { user, profile, setProfile } = useAuth();
  const isOwnProfile = !viewUserId || viewUserId === user?.id;
  const [viewProfile, setViewProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ username: '', full_name: '', bio: '', phone: '' });
  const [saving, setSaving] = useState(false);
  const [avatarSrc, setAvatarSrc] = useState(null);
  const [uploadingAvatar, setAvatarUploading] = useState(false);
  const [creatingPost, setCreatingPost] = useState(false);
  const [postImage, setPostImage] = useState(null);
  const [postCaption, setPostCaption] = useState('');
  const [messageCount, setMessageCount] = useState(0);
  const [coverUrl, setCoverUrl] = useState(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [deletePostConfirm, setDeletePostConfirm] = useState(null);
  const [toast, setToast] = useState('');
  const fileInputRef = useRef(null); const postInputRef = useRef(null); const coverInputRef = useRef(null);

  const getToken = useCallback(async () => { const { data: { session } } = await supabase.auth.getSession(); return session?.access_token || null; }, []);

  const fetchPosts = useCallback(async () => {
    try {
      const token = await getToken();
      const res = await fetch(`/api/posts?user_id=${user.id}`, { headers: token ? { 'Authorization': `Bearer ${token}` } : {} });
      const data = await res.json();
      if (Array.isArray(data)) setPosts(data);
    } catch (err) { console.error('Posts fetch error:', err); } finally { setLoadingPosts(false); }
  }, [user, getToken]);

  const fetchMessageCount = useCallback(async () => {
    try { const res = await fetch('/api/messages'); const data = await res.json(); if (Array.isArray(data)) setMessageCount(data.filter(m => m.user_id === user.id).length); } catch (err) { console.error('Message count error:', err); }
  }, [user]);

  const fetchUserExtras = useCallback(async () => {
    try { const res = await fetch(`/api/user-extras?user_id=${user.id}`); const data = await res.json(); if (data?.cover_url) setCoverUrl(data.cover_url); } catch (err) { console.error('User extras error:', err); }
  }, [user]);

  useEffect(() => { if (profile) { setEditForm({ username: profile.username || '', full_name: profile.full_name || '', bio: profile.bio || '', phone: profile.phone || '' }); } }, [profile]);
  useEffect(() => { if (user && isOwnProfile) { fetchPosts(); fetchMessageCount(); fetchUserExtras(); } }, [user, isOwnProfile, fetchPosts, fetchMessageCount, fetchUserExtras]);

  useEffect(() => {
    if (viewUserId && !isOwnProfile) {
      fetch(`/api/profiles?user_id=${viewUserId}`).then(r => r.json()).then(data => {
        if (Array.isArray(data) && data.length > 0) setViewProfile(data[0]);
      }).catch(() => {});
      fetch(`/api/posts?user_id=${viewUserId}`).then(r => r.json()).then(data => { if (Array.isArray(data)) setPosts(data); }).catch(() => {}).finally(() => setLoadingPosts(false));
    }
  }, [viewUserId, isOwnProfile]);

  const startPrivateChat = async () => {
    if (!viewProfile) return;
    try {
      const token = await getToken();
      const res = await fetch('/api/private-chats', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ other_user_id: viewProfile.id, other_username: viewProfile.username, other_avatar: viewProfile.avatar_url, my_username: profile?.username, my_avatar: profile?.avatar_url }),
      });
      const data = await res.json();
      if (data?.id) navigate(`/chat/private/${data.id}`);
    } catch (err) { showToast('فشل فتح المحادثة'); }
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 2500); };

  const handleSave = async () => {
    if (!editForm.username.trim()) { showToast('اسم المستخدم مطلوب'); return; }
    setSaving(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/profiles', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(editForm) });
      if (!res.ok) throw new Error('فشل الحفظ');
      const updated = await res.json(); setProfile(updated); setEditing(false); showToast('تم حفظ التغييرات');
    } catch (err) { console.error('Save error:', err); showToast('فشل الحفظ'); } finally { setSaving(false); }
  };

  const handleAvatarSelect = (e) => { const file = e.target.files[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { showToast('حجم الصورة كبير جداً'); return; } const reader = new FileReader(); reader.onload = () => setAvatarSrc(reader.result); reader.readAsDataURL(file); };

  const handleAvatarSave = async (blob) => {
    setAvatarUploading(true);
    try {
      const token = await getToken(); const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result.split(',')[1];
        const uploadRes = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ fileName: `avatar_${Date.now()}.jpg`, fileBase64: base64, contentType: 'image/jpeg', folder: 'avatars' }) });
        if (!uploadRes.ok) throw new Error('فشل رفع الصورة');
        const { url } = await uploadRes.json();
        const updateRes = await fetch('/api/profiles', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ avatar_url: url }) });
        if (!updateRes.ok) throw new Error('فشل تحديث الملف');
        const updated = await updateRes.json(); setProfile(updated); setAvatarSrc(null); setAvatarUploading(false); showToast('تم تحديث الصورة');
      };
      reader.readAsDataURL(blob);
    } catch (err) { console.error('Avatar error:', err); setAvatarUploading(false); showToast('فشل رفع الصورة'); }
  };

  const handleCoverSelect = (e) => {
    const file = e.target.files[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { showToast('حجم الصورة كبير جداً'); return; }
    setUploadingCover(true); const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result.split(',')[1];
      try {
        const token = await getToken();
        const uploadRes = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ fileName: `cover_${Date.now()}.jpg`, fileBase64: base64, contentType: 'image/jpeg', folder: 'avatars' }) });
        if (!uploadRes.ok) throw new Error('فشل رفع الغلاف');
        const { url } = await uploadRes.json();
        await fetch('/api/user-extras', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ cover_url: url }) });
        setCoverUrl(url); showToast('تم تحديث الغلاف');
      } catch (err) { console.error('Cover error:', err); showToast('فشل رفع الغلاف'); } finally { setUploadingCover(false); }
    };
    reader.readAsDataURL(file);
  };

  const handlePostSelect = (e) => { const file = e.target.files[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { showToast('حجم الصورة كبير جداً'); return; } const reader = new FileReader(); reader.onload = () => setPostImage(reader.result); reader.readAsDataURL(file); };

  const handleCreatePost = async () => {
    if (!postImage) return; setCreatingPost(true);
    try {
      const token = await getToken(); const base64 = postImage.split(',')[1];
      const uploadRes = await fetch('/api/upload', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ fileName: `post_${Date.now()}.jpg`, fileBase64: base64, contentType: 'image/jpeg', folder: 'posts' }) });
      if (!uploadRes.ok) throw new Error('فشل رفع الصورة');
      const { url } = await uploadRes.json();
      const postRes = await fetch('/api/posts', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ image_url: url, caption: postCaption }) });
      if (!postRes.ok) throw new Error('فشل النشر');
      const newPost = await postRes.json(); setPosts(prev => [newPost, ...prev]); setPostImage(null); setPostCaption(''); showToast('تم النشر بنجاح');
    } catch (err) { console.error('Post error:', err); showToast('فشل النشر'); } finally { setCreatingPost(false); }
  };

  const handleDeletePost = async (postId) => {
    try { const token = await getToken(); await fetch('/api/posts', { method: 'DELETE', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ id: postId }) }); setPosts(prev => prev.filter(p => p.id !== postId)); showToast('تم حذف المنشور'); } catch (err) { console.error('Delete post error:', err); }
    setDeletePostConfirm(null);
  };

  const formatDate = (ts) => { if (!ts) return ''; const d = new Date(ts); const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']; return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`; };
  const displayProfile = isOwnProfile ? profile : viewProfile;
  const completion = getProfileCompletion(displayProfile);
  const avatarColor = getAvatarColor(displayProfile?.username);

  return (
    <div className="min-h-screen bg-[#0a0e1a] relative overflow-hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none"><div className="absolute top-[-10%] left-[-10%] w-[50%] h-[40%] bg-emerald-500/10 rounded-full blur-[100px]" /><div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-teal-500/10 rounded-full blur-[80px]" /></div>
      <AnimatePresence>{avatarSrc && <AvatarCropper imageSrc={avatarSrc} onSave={handleAvatarSave} onCancel={() => setAvatarSrc(null)} />}</AnimatePresence>
      <ImageLightbox src={lightbox?.src} caption={lightbox?.caption} onClose={() => setLightbox(null)} />
      <ConfirmDialog open={!!deletePostConfirm} title="حذف المنشور؟" message="هل تريد حذف هذا المنشور نهائياً؟" confirmText="حذف" onConfirm={() => handleDeletePost(deletePostConfirm)} onCancel={() => setDeletePostConfirm(null)} />
      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarSelect} className="hidden" />
      <input ref={postInputRef} type="file" accept="image/*" onChange={handlePostSelect} className="hidden" />
      <input ref={coverInputRef} type="file" accept="image/*" onChange={handleCoverSelect} className="hidden" />
      <div className="relative z-10 max-w-2xl mx-auto pb-8">
        <div className="sticky top-0 z-20 bg-[#0d1320]/80 backdrop-blur-xl border-b border-white/5 px-4 py-3 flex items-center gap-3"><button onClick={() => navigate(isOwnProfile ? '/chat' : '/friends')} className="text-gray-400 hover:text-emerald-400 transition-colors"><ArrowLeft size={20} /></button><h1 className="text-white font-bold text-lg">{isOwnProfile ? 'الملف الشخصي' : 'ملف المستخدم'}</h1></div>
        <div className="relative">
          <div className="h-32 sm:h-40 relative overflow-hidden bg-gradient-to-br from-emerald-600/30 via-teal-600/20 to-amber-500/10">{coverUrl && isOwnProfile && <img src={coverUrl} alt="cover" className="w-full h-full object-cover" />}{isOwnProfile && <button onClick={() => coverInputRef.current?.click()} disabled={uploadingCover} className="absolute bottom-2 left-2 px-3 py-1.5 rounded-lg bg-black/40 backdrop-blur-sm text-white text-xs flex items-center gap-1.5 hover:bg-black/60 transition-colors disabled:opacity-50">{uploadingCover ? <Loader2 size={12} className="animate-spin" /> : <Camera size={12} />}{coverUrl ? 'تغيير الغلاف' : 'إضافة غلاف'}</button>}</div>
          <div className="absolute -bottom-12 left-1/2 -translate-x-1/2"><div className="relative"><div className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-4 border-[#0a0e1a] bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-bold text-2xl shadow-xl`}>{displayProfile?.avatar_url ? <img src={displayProfile.avatar_url} alt="avatar" className="w-full h-full object-cover" /> : getInitials(displayProfile?.username)}</div>{isOwnProfile && <button onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-emerald-500 hover:bg-emerald-600 flex items-center justify-center shadow-lg border-2 border-[#0a0e1a] transition-colors"><Camera size={14} className="text-white" /></button>}{uploadingAvatar && <div className="absolute inset-0 rounded-full bg-black/50 flex items-center justify-center"><Loader2 size={20} className="text-white animate-spin" /></div>}</div></div>
        </div>
        <div className="mt-16 px-4 text-center">
          <h2 className="text-white font-bold text-xl sm:text-2xl">{displayProfile?.full_name || displayProfile?.username || 'مستخدم'}</h2>
          <p className="text-emerald-400 text-sm font-medium">@{displayProfile?.username || 'username'}</p>
          {displayProfile?.bio && <p className="text-gray-400 text-sm mt-2 max-w-md mx-auto">{displayProfile.bio}</p>}
          <div className="flex justify-center gap-6 mt-4"><div className="flex flex-col items-center"><span className="text-white font-bold text-lg">{messageCount}</span><span className="text-gray-500 text-xs">رسالة</span></div><div className="flex flex-col items-center"><span className="text-white font-bold text-lg">{posts.length}</span><span className="text-gray-500 text-xs">منشور</span></div></div>
          <div className="flex flex-wrap justify-center gap-2 mt-4">{displayProfile?.phone && <div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 rounded-full border border-white/10"><Phone size={12} className="text-gray-400" /><span className="text-xs text-gray-300" dir="ltr">{displayProfile.phone}</span></div>}<div className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 rounded-full border border-white/10"><Calendar size={12} className="text-gray-400" /><span className="text-xs text-gray-300">{formatDate(displayProfile?.created_at)}</span></div></div>
          <div className="mt-4 max-w-xs mx-auto"><div className="flex items-center justify-between mb-1"><span className="text-xs text-gray-500">اكتمال الملف</span><span className="text-xs text-emerald-400 font-semibold">{completion}%</span></div><div className="h-1.5 bg-white/5 rounded-full overflow-hidden"><motion.div initial={{ width: 0 }} animate={{ width: `${completion}%` }} transition={{ duration: 0.8, ease: 'easeOut' }} className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full" /></div></div>
          {isOwnProfile ? (
            <button onClick={() => setEditing(true)} className="mt-5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity text-sm mx-auto"><Edit2 size={16} /> تعديل الملف</button>
          ) : (
            <button onClick={startPrivateChat} className="mt-5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity text-sm mx-auto"><Send size={16} /> محادثة خاصة</button>
          )}
        </div>
        <div className="px-4 mt-8">
          <div className="flex items-center justify-between mb-4"><h3 className="text-white font-bold text-base flex items-center gap-2"><Image size={18} className="text-emerald-400" /> المعرض والمنشورات</h3>{isOwnProfile && <button onClick={() => postInputRef.current?.click()} className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"><Camera size={14} /> نشر</button>}</div>
          <AnimatePresence>{postImage && (<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mb-4 p-3 bg-white/5 rounded-2xl border border-white/10"><img src={postImage} alt="preview" className="w-full rounded-xl max-h-60 object-cover mb-3" /><input type="text" value={postCaption} onChange={e => setPostCaption(e.target.value)} placeholder="اكتب وصف..." className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-sm mb-3 outline-none focus:border-emerald-500/50" /><div className="flex gap-2"><button onClick={() => setPostImage(null)} className="flex-1 py-2 rounded-xl bg-white/5 text-gray-400 text-sm">إلغاء</button><button onClick={handleCreatePost} disabled={creatingPost} className="flex-1 py-2 rounded-xl bg-emerald-500 text-white text-sm font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50">{creatingPost ? <Loader2 size={14} className="animate-spin" /> : <><Check size={14} /> نشر</>}</button></div></motion.div>)}</AnimatePresence>
          {loadingPosts ? (<div className="flex justify-center py-8"><Loader2 size={24} className="text-emerald-500 animate-spin" /></div>) : posts.length === 0 ? (<div className="text-center py-8"><div className="w-16 h-16 mx-auto rounded-full bg-white/5 flex items-center justify-center mb-3"><Image size={28} className="text-gray-500" /></div><p className="text-gray-500 text-sm">لا توجد منشورات بعد</p></div>) : (<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{posts.map(post => (<motion.div key={post.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="group relative aspect-square rounded-xl overflow-hidden bg-white/5"><img src={post.image_url} alt={post.caption} className="w-full h-full object-cover" loading="lazy" /><button onClick={() => setLightbox({ src: post.image_url, caption: post.caption })} className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100"><Maximize2 size={20} className="text-white" /></button><div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">{isOwnProfile && <button onClick={() => setDeletePostConfirm(post.id)} className="w-7 h-7 rounded-full bg-red-500/80 flex items-center justify-center"><Trash2 size={12} className="text-white" /></button>}</div>{post.caption && <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-2"><p className="text-white text-xs truncate">{post.caption}</p></div>}</motion.div>))}</div>)}
        </div>
        {isOwnProfile && <div className="px-4 mt-8"><h3 className="text-white font-bold text-base flex items-center gap-2 mb-3"><Lock size={18} className="text-amber-400" /> الخصوصية</h3><div className="space-y-2">{[{ icon: Eye, label: 'من يمكنه رؤية ملفي', value: 'الجميع' }, { icon: MessageCircle, label: 'من يمكنه مراسلتي', value: 'الجميع' }, { icon: Calendar, label: 'إظهار آخر ظهور', value: 'الجميع' }].map((item, i) => (<div key={i} className="flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10"><div className="flex items-center gap-2.5"><item.icon size={16} className="text-gray-400" /><span className="text-sm text-gray-300">{item.label}</span></div><span className="text-xs text-emerald-400 font-medium">{item.value}</span></div>))}</div></div>}
      </div>
      <AnimatePresence>{editing && (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setEditing(false)}><motion.div initial={{ y: 50, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 50, scale: 0.95 }} onClick={e => e.stopPropagation()} className="bg-[#0d1320] border border-white/10 rounded-t-2xl sm:rounded-2xl p-6 w-full max-w-md shadow-2xl"><div className="flex items-center justify-between mb-4"><h3 className="text-white font-bold">تعديل الملف</h3><button onClick={() => setEditing(false)} className="text-gray-400 hover:text-white"><X size={18} /></button></div><div className="space-y-3">{[{ key: 'username', label: 'اسم المستخدم', ltr: true }, { key: 'full_name', label: 'الاسم الكامل' }, { key: 'phone', label: 'رقم الهاتف', ltr: true }, { key: 'bio', label: 'نبذة عنك', textarea: true }].map(field => (<div key={field.key}><label className="text-xs text-gray-400 mb-1 block">{field.label}</label>{field.textarea ? <textarea value={editForm[field.key]} onChange={e => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))} rows={3} dir={field.ltr ? 'ltr' : 'rtl'} className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm outline-none focus:border-emerald-500/50 resize-none" /> : <input type="text" value={editForm[field.key]} onChange={e => setEditForm(prev => ({ ...prev, [field.key]: e.target.value }))} dir={field.ltr ? 'ltr' : 'rtl'} className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm text-left outline-none focus:border-emerald-500/50" />}</div>))}<button onClick={handleSave} disabled={saving} className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-semibold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity disabled:opacity-50 text-sm">{saving ? <Loader2 size={16} className="animate-spin" /> : <><Check size={16} /> حفظ</>}</button></div></motion.div></motion.div>)}</AnimatePresence>
      <AnimatePresence>{toast && (<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-emerald-500/90 text-white text-sm px-4 py-2 rounded-xl shadow-lg z-50">{toast}</motion.div>)}</AnimatePresence>
    </div>
  );
}
