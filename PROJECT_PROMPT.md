# 📝 البرومبت الشامل — Iraq Chat

## انسخ هذا البرومبت لإعادة بناء أو تطوير التطبيق

---

## وصف المشروع

تطبيق دردشة عصري باسم **Iraq Chat** مخصص للعراق، يتميز بـ:
- شاشة ترحيب متحركة خرافية مع خلفية متدرجة ورسائل عائمة
- نظام مصادقة كامل (بريد إلكتروني + Google + Telegram)
- دردشة عامة لحظية مع رسائل نصية وصوتية وصور
- تصميم يشبه Telegram مع فقاعات رسائل جذابة
- ملف شخصي كامل مع معرض منشورات وقص صورة
- إعدادات شاملة مع حذف الحساب

---

## التقنيات المستخدمة

```
Frontend:  React 19 + TypeScript + Vite + Tailwind CSS v4
Animations: Framer Motion
Icons:      lucide-react
Routing:    react-router-dom
Backend:    Vercel Serverless Functions (api/)
Database:   Supabase (PostgreSQL + Auth + Storage + Realtime)
Hosting:    Vercel
```

---

## قاعدة البيانات

### الجداول

1. **profiles** (id, username, full_name, avatar_url, bio, phone, telegram_id, is_online, last_seen, created_at)
2. **chat_messages_v2** (id, user_id, username, avatar_url, text, voice_url, voice_duration, image_url, video_url, video_duration, reply_to_id, reply_to_username, reply_to_text, reply_to_voice, edited, edited_at, created_at)
3. **message_reactions** (id, message_id, user_id, username, emoji, created_at)
4. **posts** (id, user_id, image_url, caption, created_at)
5. **user_extras** (user_id, cover_url, blocked_users, wallpaper, created_at)

### Storage Buckets
- avatars (صور الملف الشخصي)
- voice-messages (الرسائل الصوتية)
- posts (صور المنشورات والدردشة)

---

## API Routes

```
GET    /api/messages          — جلب الرسائل
POST   /api/messages          — إرسال رسالة
PUT    /api/messages          — تعديل رسالة
DELETE /api/messages          — حذف رسالة

GET    /api/profiles          — جلب ملف
POST   /api/profiles          — إنشاء ملف
PUT    /api/profiles          — تعديل ملف

GET    /api/posts             — جلب المنشورات
POST   /api/posts             — نشر منشور
DELETE /api/posts             — حذف منشور

GET    /api/reactions         — جلب التفاعلات
POST   /api/reactions         — إضافة/إزالة تفاعل

POST   /api/upload            — رفع ملف
POST   /api/translate         — ترجمة نص
GET    /api/stats             — إحصائيات
POST   /api/presence          — تحديث الاتصال
GET    /api/online-users      — المتصلون
GET/PUT /api/user-extras      — بيانات إضافية
DELETE /api/account           — حذف الحساب
POST   /api/telegram-auth     — مصادقة Telegram
```

---

## الصفحات

### 1. Welcome (`/`)
- شاشة ترحيب مع خلفية متحركة
- شعار Iraq Chat بتدرج لوني
- رسائل عائمة (مرحبا، السلام عليكم، إلخ)
- زر "ابدأ الدردشة" ينتقل لصفحة المصادقة
- شاشة "مرحباً بعودتك" للمستخدمين العائدين

### 2. Auth (`/auth`)
- تبديل بين تسجيل الدخول وإنشاء حساب
- حقول: اسم المستخدم، البريد، كلمة المرور
- إظهار/إخفاء كلمة المرور
- التحقق من المدخلات (بريد صالح، كلمة مرور 6+ أحرف)
- أزرار: Google، Telegram
- رسائل خطأ ونجاح

### 3. Chat (`/chat`) — محمية
- شريط علوي: اسم الشات، عدد المستخدمين، المتصلون، بحث، ملف شخصي، إعدادات
- عداد رسائل غير مقروءة + زر تمرير للأسفل
- رسائل لحظية (Realtime) مع فقاعات (مرسل يميناً، مستلم يساراً)
- فواصل التاريخ (اليوم، أمس، التاريخ)
- أسماء ملونة + صور رمزية
- مؤشر الكتابة "يكتب..."
- تسجيل صوتي مع استماع قبل الإرسال
- إرسال صور مع نص
- منتقي إيموجي كامل (9 فئات + بحث)
- الضغط المطول على رسالة → قائمة إدارة (رد، نسخ، ترجمة، تعديل، إعادة توجيه، حظر، حذف)
- تفاعلات سريعة بالنقر المزدوج
- الرد على الرسائل مع اقتباس
- تعديل الرسائل مع علامة "تم التعديل"
- بحث في الرسائل
- لوحة المستخدمين المتصلين
- نافذة ملف مستخدم مصغرة
- عارض صور fullscreen
- نوافذ تأكيد للحذف والحظر

### 4. Profile (`/profile`) — محمية
- صورة غلاف قابلة للتغيير
- صورة شخصية مع قص (react-easy-crop)
- معلومات: اسم، اسم مستخدم، نبذة، هاتف
- إحصائيات: عدد الرسائل والمنشورات
- مؤشر اكتمال الملف الشخصي
- معرض منشورات (نشر + حذف + عرض fullscreen)
- قسم الخصوصية
- تعديل الملف في نافذة منبثقة

### 5. Settings (`/settings`) — محمية
- معلومات الحساب
- مفاتيح تبديل: إشعارات، أصوات، وضع ليلي، ترجمة تلقائية، آخر ظهور
- قائمة المحظورين مع إلغاء الحظر
- معلومات حول التطبيق
- حذف الحساب نهائياً
- تسجيل الخروج

---

## المكونات

- **ChatHeader** — شريط علوي مع إحصائيات وأزرار
- **MessageBubble** — فقاعة رسالة مع صوت وصور وردود وتفاعلات
- **MessageActions** — قائمة إدارة الرسالة (sheet من الأسفل)
- **VoiceRecorder** — مسجل صوت مع موجات وتشغيل قبلي
- **EmojiPicker** — منتقي إيموجي بفئات وبحث
- **OnlineUsersPanel** — لوحة منزلقة بالمستخدمين المتصلين
- **UserProfileModal** — نافذة ملف مستخدم مصغرة
- **ImageLightbox** — عارض صور بملء الشاشة
- **ConfirmDialog** — نافذة تأكيد قابلة لإعادة الاستخدام
- **AvatarCropper** — قاص الصورة الدائرية
- **ErrorBoundary** — معالج أخطاء يمنع الشاشة السوداء
- **ProtectedRoute** — حماية الصفحات (يتطلب تسجيل دخول)

---

## التصميم

- **الثيم:** داكن (#0a0e1a خلفية)
- **الألوان:** Emerald/Teal أساسي، Amber للتمييز
- **الخط:** Cairo (عربي)
- **اللغة:** العربية (RTL)
- **التجاوب:** يعمل على الجوال والكمبيوتر
- **الحركات:** Framer Motion للانتقالات السلسة
- **الزجاج:** تأثيرات backdrop-blur

---

## الحساب التجريبي

```
البريد:      demo@iraqchat.app
كلمة المرور: password123
```

---

## كيفية التطوير

1. أخبر المساعد بالتعديل المطلوب
2. المساعد يعدّل الملفات
3. `npm run build` للبناء
4. `deploy_to_vercel` للنشر
5. الموقع يتحدث فوراً

---

> **Iraq Chat © 2024 — صُنع بحب للعراق 🇮🇶**
