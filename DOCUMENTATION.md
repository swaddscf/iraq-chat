# 🇮🇶 Iraq Chat — دليل كامل للمشروع

> تطبيق دردشة عصري للعراق — رسائل نصية وصوتية وصور وترجمة فورية

---

## 📋 جدول المحتويات

1. [نظرة عامة](#1-نظرة-عامة)
2. [رابط الموقع](#2-رابط-الموقع)
3. [هيكل المشروع](#3-هيكل-المشروع)
4. [قاعدة البيانات (Supabase)](#4-قاعدة-البيانات-supabase)
5. [الاتصال بقاعدة البيانات](#5-الاتصال-بقاعدة-البيانات)
6. [جميع جداول قاعدة البيانات](#6-جميع-جداول-قاعدة-البيانات)
7. [جميع API Routes](#7-جميع-api-routes)
8. [مجلدات التخزين (Storage)](#8-مجلدات-التخزين-storage)
9. [المصادقة (Authentication)](#9-المصادقة-authentication)
10. [كيفية تحديث الموقع بعد التعديل](#10-كيفية-تحديث-الموقع-بعد-التعديل)
11. [كيفية إضافة ميزات جديدة](#11-كيفية-إضافة-ميزات-جديدة)
12. [حساب تجريبي](#12-حساب-تجريبي)
13. [حل المشاكل الشائعة](#13-حل-المشاكل-الشائعة)

---

## 1. نظرة عامة

**Iraq Chat** هو تطبيق دردشة كامل مبني بـ:

| التقنية | الاستخدام |
|---------|----------|
| **React 19 + TypeScript** | واجهة المستخدم |
| **Vite** | أداة البناء |
| **Tailwind CSS v4** | التنسيق |
| **Framer Motion** | الحركات والانتقالات |
| **Supabase** | قاعدة البيانات + المصادقة + التخزين + Realtime |
| **Vercel** | الاستضافة (Serverless Functions) |
| **lucide-react** | الأيقونات |
| **react-easy-crop** | قص الصور |

### الميزات الرئيسية
- ✅ شاشة ترحيب متحركة جذابة
- ✅ تسجيل دخول وإنشاء حساب (بريد + Google + Telegram)
- ✅ دردشة عامة لحظية (Realtime)
- ✅ رسائل نصية + صوتية + صور
- ✅ تسجيل صوتي مع استماع قبل الإرسال
- ✅ نظام ترجمة فورية
- ✅ تفاعلات بالإيموجي (Reactions)
- ✅ رد على الرسائل + تعديل + حذف
- ✅ منتقي إيموجي كامل
- ✅ لوحة المستخدمين المتصلين
- ✅ بحث في الرسائل
- ✅ ملف شخصي مع معرض منشورات
- ✅ قص صورة الملف الشخصي
- ✅ إعدادات كاملة + حذف الحساب
- ✅ حظر المستخدمين
- ✅ مؤشر الكتابة اللحظي
- ✅ عداد المستخدمين المتصلين
- ✅ تصميم متجاوب لكل الأجهزة

---

## 2. رابط الموقع

الموقع منشور على Vercel ويتم تحديثه تلقائياً عند كل تعديل.

> الرابط يظهر في لوحة المعاينة بعد كل عملية نشر.

---

## 3. هيكل المشروع

```
iraq-chat/
├── api/                          # خادم API (Vercel Serverless)
│   ├── db-client.js             # ★ اتصال Supabase (لا تعدّله)
│   ├── db-wake.js               # ★ إيقاظ قاعدة البيانات (لا تعدّله)
│   ├── messages.js              # رسائل الدردشة (GET/POST/PUT/DELETE)
│   ├── profiles.js              # ملفات المستخدمين (GET/POST/PUT)
│   ├── posts.js                 # المنشورات (GET/POST/DELETE)
│   ├── reactions.js             # تفاعلات الإيموجي (GET/POST)
│   ├── upload.js                # رفع الملفات (POST)
│   ├── translate.js             # الترجمة الفورية (POST)
│   ├── stats.js                 # إحصائيات المستخدمين (GET)
│   ├── presence.js              # حالة الاتصال (POST)
│   ├── online-users.js          # قائمة المتصلين (GET)
│   ├── user-extras.js           # بيانات إضافية (GET/PUT)
│   ├── account.js               # حذف الحساب (DELETE)
│   └── telegram-auth.js         # مصادقة Telegram (POST)
│
├── src/                          # واجهة المستخدم
│   ├── App.tsx                  # ★ التطبيق الرئيسي + التوجيه
│   ├── main.tsx                 # نقطة الدخول
│   ├── index.css                # ★ الأنماط العامة + الخطوط
│   ├── contexts/
│   │   └── AuthContext.jsx      # ★ حالة المصادقة العامة
│   ├── components/               # مكونات قابلة لإعادة الاستخدام
│   │   ├── ChatHeader.jsx       # شريط الدردشة العلوي
│   │   ├── MessageBubble.jsx    # فقاعة الرسالة
│   │   ├── MessageActions.jsx   # قائمة إدارة الرسالة
│   │   ├── VoiceRecorder.jsx    # مسجل الصوت
│   │   ├── EmojiPicker.jsx      # منتقي الإيموجي
│   │   ├── OnlineUsersPanel.jsx # لوحة المتصلين
│   │   ├── UserProfileModal.jsx # نافذة ملف المستخدم
│   │   ├── ImageLightbox.jsx    # عارض الصور
│   │   ├── ConfirmDialog.jsx    # نافذة التأكيد
│   │   ├── AvatarCropper.jsx    # قاص الصورة
│   │   ├── ErrorBoundary.jsx    # معالج الأخطاء
│   │   ├── ProtectedRoute.jsx   # حماية الصفحات
│   │   └── ...
│   ├── pages/                    # صفحات التطبيق
│   │   ├── Welcome.jsx          # شاشة الترحيب
│   │   ├── Auth.jsx             # تسجيل الدخول/إنشاء حساب
│   │   ├── Chat.jsx             # ★ صفحة الدردشة الرئيسية
│   │   ├── Profile.jsx          # الملف الشخصي
│   │   └── Settings.jsx         # الإعدادات
│   └── lib/                      # أدوات مساعدة
│       ├── supabase.js          # ★ اتصال Supabase للواجهة
│       ├── googleAuth.js        # تسجيل الدخول بـ Google
│       ├── utils.js             # ★ دوال مساعدة مشتركة
│       ├── config.js            # إعدادات التطبيق
│       └── telegram.js          # مساعد Telegram
│
├── public/                       # ملفات ثابتة
│   ├── favicon.svg              # أيقونة الموقع
│   └── images/                  # صور
│
├── .env                          # ★ متغيرات البيئة (لا تعدّله)
├── vercel.json                   # ★ إعدادات Vercel (لا تعدّله)
├── package.json                  # حزم المشروع
├── index.html                    # ★ صفحة HTML الرئيسية
├── DOCUMENTATION.md              # ★ هذا الملف
├── DATABASE_GUIDE.md             # ★ دليل قاعدة البيانات
├── DEPLOYMENT_GUIDE.md           # ★ دليل النشر والتحديث
└── PROJECT_PROMPT.md             # ★ برومبت شامل عن المشروع
```

> ★ = ملفات مهمة، احذر عند تعديلها

---

## 4. قاعدة البيانات (Supabase)

التطبيق يستخدم **Supabase** كقاعدة بيانات (PostgreSQL) مع:
- **Auth** للمصادقة
- **Storage** لتخزين الملفات
- **Realtime** للتحديثات اللحظية
- **Row Level Security** للحماية

### بيانات الاتصال

```
URL:     https://xaozqvtdakfhqhcxrbhb.supabase.co
Project: xaozqvtdakfhqhcxrbhb
```

> المفاتيح موجودة في ملف `.env` — لا تشاركها ولا تعدّلها

---

## 5. الاتصال بقاعدة البيانات

### من الخادم (API Routes)

ملف `api/db-client.js` ينشئ اتصال واحد مشترك:

```javascript
import supabase from './db-client.js';

// قراءة
const { data, error } = await supabase
  .from('chat_messages_v2')
  .select('*')
  .order('created_at', { ascending: true });

// إضافة
const { data, error } = await supabase
  .from('chat_messages_v2')
  .insert({ text: 'مرحبا', user_id: '...' })
  .select()
  .single();

// تعديل
const { data, error } = await supabase
  .from('profiles')
  .update({ bio: 'نبذة جديدة' })
  .eq('id', userId);

// حذف
const { error } = await supabase
  .from('chat_messages_v2')
  .delete()
  .eq('id', messageId);
```

### من الواجهة (Frontend)

ملف `src/lib/supabase.js` ينشئ اتصال للواجهة:

```javascript
import supabase from '../lib/supabase';

// المصادقة
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
});

// الاستماع للتحديثات اللحظية
const channel = supabase
  .channel('messages-rt')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'chat_messages_v2'
  }, (payload) => {
    console.log('رسالة جديدة:', payload.new);
  })
  .subscribe();
```

### من الواجهة عبر API Routes (الطريقة المفضلة)

```javascript
// قراءة الرسائل
const res = await fetch('/api/messages');
const messages = await res.json();

// إرسال رسالة
const token = session.access_token;
const res = await fetch('/api/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({ text: 'مرحبا بالجميع' })
});
```

---

## 6. جميع جداول قاعدة البيانات

### جدول `profiles` — ملفات المستخدمين

| العمود | النوع | الوصف |
|--------|------|-------|
| `id` | uuid (PK) | معرّف المستخدم (من Auth) |
| `username` | text | اسم المستخدم |
| `full_name` | text | الاسم الكامل |
| `avatar_url` | text | رابط الصورة الشخصية |
| `bio` | text | نبذة عن المستخدم |
| `phone` | text | رقم الهاتف |
| `telegram_id` | text | معرّف Telegram |
| `is_online` | boolean | حالة الاتصال |
| `last_seen` | timestamptz | آخر ظهور |
| `created_at` | timestamptz | تاريخ الإنشاء |

### جدول `chat_messages_v2` — رسائل الدردشة

| العمود | النوع | الوصف |
|--------|------|-------|
| `id` | serial (PK) | معرّف الرسالة |
| `user_id` | text | معرّف المرسل |
| `username` | text | اسم المرسل |
| `avatar_url` | text | صورة المرسل |
| `text` | text | نص الرسالة |
| `voice_url` | text | رابط الرسالة الصوتية |
| `voice_duration` | integer | مدة الصوت (ثواني) |
| `image_url` | text | رابط الصورة |
| `video_url` | text | رابط الفيديو |
| `video_duration` | integer | مدة الفيديو |
| `reply_to_id` | integer | معرّف الرسالة المردود عليها |
| `reply_to_username` | text | اسم المردود عليه |
| `reply_to_text` | text | نص الرسالة المردود عليها |
| `reply_to_voice` | boolean | هل الرد على رسالة صوتية |
| `edited` | boolean | هل تم تعديل الرسالة |
| `edited_at` | timestamptz | تاريخ التعديل |
| `created_at` | timestamptz | تاريخ الإرسال |

### جدول `message_reactions` — تفاعلات الإيموجي

| العمود | النوع | الوصف |
|--------|------|-------|
| `id` | serial (PK) | معرّف التفاعل |
| `message_id` | integer | معرّف الرسالة |
| `user_id` | text | معرّف المستخدم |
| `username` | text | اسم المستخدم |
| `emoji` | varchar(10) | رمز الإيموجي |
| `created_at` | timestamptz | تاريخ التفاعل |

### جدول `posts` — منشورات المعرض

| العمود | النوع | الوصف |
|--------|------|-------|
| `id` | serial (PK) | معرّف المنشور |
| `user_id` | text | معرّف الناشر |
| `image_url` | text | رابط الصورة |
| `caption` | text | وصف المنشور |
| `created_at` | timestamptz | تاريخ النشر |

### جدول `user_extras` — بيانات إضافية

| العمود | النوع | الوصف |
|--------|------|-------|
| `user_id` | text (PK) | معرّف المستخدم |
| `cover_url` | text | رابط صورة الغلاف |
| `blocked_users` | jsonb | قائمة المحظورين |
| `wallpaper` | text | خلفية الدردشة |
| `created_at` | timestamptz | تاريخ الإنشاء |

---

## 7. جميع API Routes

كل ملف في مجلد `api/` يصبح دالة Serverless على Vercel.

### `GET /api/messages`
جلب الرسائل
- **Query:** `?limit=200&before=50`
- **Response:** مصفوفة رسائل

### `POST /api/messages`
إرسال رسالة (يتطلب توكن)
- **Body:** `{ text, voice_url, voice_duration, image_url, reply_to_id, ... }`

### `PUT /api/messages`
تعديل رسالة (يتطلب توكن، المالك فقط)
- **Body:** `{ id, text }`

### `DELETE /api/messages`
حذف رسالة (يتطلب توكن، المالك فقط)
- **Body:** `{ id }`

### `GET /api/profiles`
جلب ملف مستخدم
- **Query:** `?user_id=xxx` أو `?username=xxx`

### `POST /api/profiles`
إنشاء ملف (يتطلب توكن)

### `PUT /api/profiles`
تعديل الملف (يتطلب توكن)

### `GET /api/posts`
جلب المنشورات
- **Query:** `?user_id=xxx`

### `POST /api/posts`
نشر منشور (يتطلب توكن)
- **Body:** `{ image_url, caption }`

### `DELETE /api/posts`
حذف منشور (يتطلب توكن)
- **Body:** `{ id }`

### `GET /api/reactions`
جلب التفاعلات
- **Query:** `?message_id=xxx`

### `POST /api/reactions`
إضافة/إزالة تفاعل (يتطلب توكن)
- **Body:** `{ message_id, emoji, username }`

### `POST /api/upload`
رفع ملف (يتطلب توكن)
- **Body:** `{ fileName, fileBase64, contentType, folder }`
- **Response:** `{ url }`

### `POST /api/translate`
ترجمة نص
- **Body:** `{ text, targetLang }`
- **Response:** `{ translatedText, detectedLang }`

### `GET /api/stats`
إحصائيات
- **Response:** `{ total, online }`

### `POST /api/presence`
تحديث حالة الاتصال (يتطلب توكن)

### `GET /api/online-users`
قائمة المستخدمين المتصلين

### `GET/PUT /api/user-extras`
بيانات إضافية (غلاف، محظورون)

### `DELETE /api/account`
حذف الحساب نهائياً (يتطلب توكن)

### `POST /api/telegram-auth`
مصادقة Telegram

---

## 8. مجلدات التخزين (Storage)

| المجلد | المحتوى | عام |
|--------|---------|-----|
| `avatars` | صور الملف الشخصي | ✅ |
| `voice-messages` | الرسائل الصوتية | ✅ |
| `posts` | صور المنشورات والدردشة | ✅ |

### رفع ملف من الواجهة

```javascript
const reader = new FileReader();
reader.onload = async () => {
  const base64 = reader.result.split(',')[1];
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      fileName: `photo_${Date.now()}.jpg`,
      fileBase64: base64,
      contentType: 'image/jpeg',
      folder: 'posts'
    })
  });
  const { url } = await res.json();
  // استخدم url لعرض الصورة أو حفظها في قاعدة البيانات
};
reader.readAsDataURL(file);
```

---

## 9. المصادقة (Authentication)

### طرق تسجيل الدخول
1. **البريد الإلكتروني + كلمة المرور**
2. **Google** (عبر OAuth proxy)
3. **Telegram** (يتطلب إعداد بوت)

### الحساب التجريبي
```
البريد: demo@iraqchat.app
كلمة المرور: password123
```

### كيف تعمل المصادقة

1. المستخدم يسجل → Supabase Auth ينشئ مستخدم
2. يتم حفظ التوكين في الجلسة
3. كل طلب للـ API يرسل التوكن في الهيدر:
   `Authorization: Bearer <token>`
4. الـ API يتحقق من التوكن عبر `supabase.auth.getUser(token)`
5. إذا صحيح، ينفذ العملية؛ وإلا يرجع `401 Unauthorized`

---

## 10. كيفية تحديث الموقع بعد التعديل

### الطريقة الأولى: عبر الذكاء الاصطناعي (الأسهل)

1. أخبر المساعد بما تريد تعديله
2. المساعد يعدّل الملفات
3. المساعد يبني المشروع: `npm run build`
4. المساعد ينشر: `deploy_to_vercel`
5. الموقع يتحدث فوراً

### الطريقة الثانية: تعديل يدوي ثم نشر

```bash
# 1. عدّل الملفات المطلوبة

# 2. ابنِ المشروع
npm run build

# 3. إذا نجح البناء، اطلب النشر
deploy_to_vercel
```

### ماذا يحدث عند النشر؟

1. Vercel يأخذ الكود من المشروع
2. يبني الواجهة (`vite build`)
3. ينشر دوال الـ API من مجلد `api/`
4. يعطيك رابطاً جديداً (أو يحدّث القديم)

### ملفات مهمة لا تعدّلها

- `.env` — متغيرات البيئة
- `vercel.json` — إعدادات النشر
- `api/db-client.js` — اتصال قاعدة البيانات
- `api/db-wake.js` — إيقاظ قاعدة البيانات
- `package.json` — الحزم (يمكن تعديلها بحذر)

---

## 11. كيفية إضافة ميزات جديدة

### إضافة API Route جديد

1. أنشئ ملفاً في `api/` مثل `api/notifications.js`:

```javascript
import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('notifications')
        .select('*');
      if (error) throw error;
      return res.status(200).json(data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
```

2. أنشئ الجدول في Supabase
3. استدعِ الـ API من الواجهة:

```javascript
const res = await fetch('/api/notifications');
const data = await res.json();
```

### إضافة صفحة جديدة

1. أنشئ ملفاً في `src/pages/` مثل `src/pages/Notifications.jsx`
2. أضف المسار في `src/App.tsx`:

```tsx
<Route path="/notifications" element={
  <ProtectedRoute><Notifications /></ProtectedRoute>
} />
```

### إضافة مكون جديد

1. أنشئ ملفاً في `src/components/`
2. استورده في الصفحة المطلوبة

---

## 12. حساب تجريبي

```
البريد:      demo@iraqchat.app
كلمة المرور: password123
```

هذا الحساب جاهز للاختبار الفوري.

---

## 13. حل المشاكل الشائعة

### الشاشة سوداء بعد تسجيل الدخول
- تأكد أن `ErrorBoundary` موجود في `App.tsx`
- تحقق من Console في المتصفح (F12)
- تأكد أن `AuthContext` يعمل بشكل صحيح
- تأكد أن API Routes تستجيب

### الرسائل لا تظهر
- تحقق من اتصال الإنترنت
- تأكد أن جدول `chat_messages_v2` موجود
- تحقق من Console للأخطاء

### الصوت لا يعمل
- اسمح للمتصفح بالوصول للميكروفون
- استخدم HTTPS (مطلوب لـ getUserMedia)
- تحقق أن مجلد `voice-messages` موجود

### الصور لا ترفع
- تحقق من حجم الصورة (الحد 5-10 ميجابايت)
- تأكد أن المجلد موجود في Storage
- تحقق من التوكن

### قاعدة البيانات لا تستجيب
- قد تكون نائمة (Free tier)
- الـ API يستخدم `db-wake.js` لإيقاظها تلقائياً
- انتظر 30 ثانية وحاول مرة أخرى

---

> **Iraq Chat © 2024 — صُنع بحب للعراق 🇮🇶**
