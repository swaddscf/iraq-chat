# 🗄️ دليل قاعدة البيانات — Iraq Chat

## نظرة عامة

التطبيق يستخدم **Supabase** (PostgreSQL) كقاعدة بيانات سحابية.

```
المشروع:    xaozqvtdakfhqhcxrbhb
الرابط:     https://xaozqvtdakfhqhcxrbhb.supabase.co
المنطقة:    يتم إدارتها تلقائياً
```

---

## بيانات الاتصال

### للمتصفح (Frontend)

ملف `src/lib/supabase.js`:
```javascript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,      // URL عام
  import.meta.env.VITE_SUPABASE_ANON_KEY   // مفتاح عام (آمن للنشر)
);

export default supabase;
```

### للخادم (API Routes)

ملف `api/db-client.js` (لا تعدّله):
```javascript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,       // URL
  process.env.SUPABASE_SERVICE_ROLE_KEY,       // مفتاح الخادم (سري!)
  { /* إعدادات إيقاظ تلقائي */ }
);

export default supabase;
```

### الفرق بين المفتاحين

| المفتاح | يستخدم في | الصلاحيات |
|---------|-----------|-----------|
| `VITE_SUPABASE_ANON_KEY` | المتصفح | محدودة (يحترم RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | الخادم فقط | كاملة (يتجاوز RLS) |

> ⚠️ **لا تضع `SUPABASE_SERVICE_ROLE_KEY` في كود الواجهة أبداً!**

---

## الجداول

### 1. `profiles` — ملفات المستخدمين

```sql
CREATE TABLE profiles (
  id          UUID PRIMARY KEY,          -- من Supabase Auth
  username    TEXT,
  full_name   TEXT,
  avatar_url  TEXT,
  bio         TEXT,
  phone       TEXT,
  telegram_id TEXT,
  is_online   BOOLEAN DEFAULT FALSE,
  last_seen   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

**الاستخدام:**
- يُنشأ تلقائياً عند أول تسجيل دخول
- يُحدّث عبر `PUT /api/profiles`
- `last_seen` يُحدّث كل 30 ثانية عبر `POST /api/presence`

### 2. `chat_messages_v2` — رسائل الدردشة

```sql
CREATE TABLE chat_messages_v2 (
  id                SERIAL PRIMARY KEY,
  user_id           TEXT,
  username          TEXT,
  avatar_url        TEXT,
  text              TEXT,
  voice_url         TEXT,
  voice_duration    INTEGER,
  image_url         TEXT,
  video_url         TEXT,
  video_duration    INTEGER,
  reply_to_id       INTEGER,
  reply_to_username TEXT,
  reply_to_text     TEXT,
  reply_to_voice    BOOLEAN DEFAULT FALSE,
  edited            BOOLEAN DEFAULT FALSE,
  edited_at         TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW()
);
```

**الاستخدام:**
- `GET /api/messages` — جلب كل الرسائل
- `POST /api/messages` — إرسال رسالة
- `PUT /api/messages` — تعديل رسالة (المالك فقط)
- `DELETE /api/messages` — حذف رسالة (المالك فقط)
- Realtime: الاستماع لـ INSERT/UPDATE/DELETE

### 3. `message_reactions` — تفاعلات الإيموجي

```sql
CREATE TABLE message_reactions (
  id          SERIAL PRIMARY KEY,
  message_id  INTEGER,
  user_id     TEXT,
  username    TEXT,
  emoji       VARCHAR(10),
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. `posts` — منشورات المعرض

```sql
CREATE TABLE posts (
  id          SERIAL PRIMARY KEY,
  user_id     TEXT,
  image_url   TEXT,
  caption     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### 5. `user_extras` — بيانات إضافية

```sql
CREATE TABLE user_extras (
  user_id        TEXT PRIMARY KEY,
  cover_url      TEXT,
  blocked_users  JSONB DEFAULT '[]',
  wallpaper      TEXT DEFAULT 'default',
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
```

---

## العمليات الأساسية (CRUD)

### إنشاء (Create)
```javascript
const { data, error } = await supabase
  .from('chat_messages_v2')
  .insert({
    user_id: userId,
    text: 'مرحبا بالجميع',
    username: 'ahmed'
  })
  .select()
  .single();
```

### قراءة (Read)
```javascript
const { data, error } = await supabase
  .from('chat_messages_v2')
  .select('*')
  .order('created_at', { ascending: true })
  .limit(200);
```

### تحديث (Update)
```javascript
const { data, error } = await supabase
  .from('profiles')
  .update({ bio: 'نبذة جديدة', avatar_url: 'https://...' })
  .eq('id', userId)
  .select()
  .single();
```

### حذف (Delete)
```javascript
const { error } = await supabase
  .from('chat_messages_v2')
  .delete()
  .eq('id', messageId)
  .eq('user_id', userId);  // المالك فقط
```

### فلترة (Filter)
```javascript
// رسائل مستخدم معين
const { data } = await supabase
  .from('chat_messages_v2')
  .select('*')
  .eq('user_id', userId);

// المستخدمين المتصلين (آخر دقيقتين)
const twoMinAgo = new Date(Date.now() - 120000).toISOString();
const { data } = await supabase
  .from('profiles')
  .select('*')
  .gt('last_seen', twoMinAgo);
```

---

## Realtime — التحديثات اللحظية

### الاستماع لرسائل جديدة
```javascript
useEffect(() => {
  const channel = supabase
    .channel('messages-rt')
    .on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'chat_messages_v2'
    }, (payload) => {
      // payload.new = الرسالة الجديدة
      setMessages(prev => [...prev, payload.new]);
    })
    .subscribe();

  return () => supabase.removeChannel(channel);
}, []);
```

### الاستماع لكل التغييرات
```javascript
const channel = supabase
  .channel('all-changes')
  .on('postgres_changes',
    { event: '*', schema: 'public', table: 'chat_messages_v2' },
    (payload) => {
      if (payload.eventType === 'INSERT') { /* رسالة جديدة */ }
      if (payload.eventType === 'UPDATE') { /* رسالة معدّلة */ }
      if (payload.eventType === 'DELETE') { /* رسالة محذوفة */ }
    }
  )
  .subscribe();
```

### البث (Broadcast) — مؤشر الكتابة
```javascript
// إرسال
channel.send({
  type: 'broadcast',
  event: 'typing',
  payload: { username: 'ahmed', isTyping: true }
});

// استقبال
const channel = supabase
  .channel('typing-rt')
  .on('broadcast', { event: 'typing' }, (payload) => {
    console.log(`${payload.username} يكتب...`);
  })
  .subscribe();
```

### الحضور (Presence) — من متصل
```javascript
const channel = supabase.channel('online-rt', {
  config: { presence: { key: userId } }
})
  .on('presence', { event: 'sync' }, () => {
    const state = channel.presenceState();
    const onlineCount = Object.keys(state).length;
  })
  .subscribe(async (status) => {
    if (status === 'SUBSCRIBED') {
      await channel.track({ user_id: userId, username: 'ahmed' });
    }
  });
```

---

## التخزين (Storage)

### المجلدات

| المجلد | المحتوى | أنواع الملفات |
|--------|---------|---------------|
| `avatars` | صور الملف الشخصي | image/jpeg, image/png, image/webp |
| `voice-messages` | الرسائل الصوتية | audio/webm, audio/ogg, audio/mpeg |
| `posts` | صور المنشورات والدردشة | image/jpeg, image/png, image/webp, image/gif |

### رفع ملف
```javascript
const buffer = Buffer.from(base64, 'base64');
const { data, error } = await supabase.storage
  .from('avatars')
  .upload(`${userId}/avatar.jpg`, buffer, {
    contentType: 'image/jpeg',
    upsert: true
  });

const { data: urlData } = supabase.storage
  .from('avatars')
  .getPublicUrl(`${userId}/avatar.jpg`);

console.log(urlData.publicUrl); // الرابط العام
```

---

## المصادقة (Auth)

### إنشاء مستخدم
```javascript
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123',
  options: {
    data: { username: 'ahmed', full_name: 'أحمد' }
  }
});
```

### تسجيل الدخول
```javascript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
});
```

### التحقق من التوكن (في API)
```javascript
const token = req.headers.authorization?.replace('Bearer ', '');
const { data: { user }, error } = await supabase.auth.getUser(token);
if (error || !user) return res.status(401).json({ error: 'Unauthorized' });
// user.id, user.email متاحة الآن
```

### تسجيل الخروج
```javascript
await supabase.auth.signOut();
```

### الاستماع لتغييرات المصادقة
```javascript
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_IN') {
    console.log('المستخدم سجّل الدخول:', session.user);
  }
  if (event === 'SIGNED_OUT') {
    console.log('المستخدم سجّل الخروج');
  }
});
```

---

## نصائح مهمة

1. **استخدم دائماً API Routes** للعمليات الحساسة (لا تكتب مباشرة من المتصفح)
2. **تحقق من التوكن** في كل عملية POST/PUT/DELETE
3. **استخدم `.eq('user_id', user.id)`** لضمان أن المستخدم يعدّل بياناته فقط
4. **Realtime** يتطلب تفعيله في إعدادات Supabase
5. **قاعدة البيانات قد تنام** على الـ Free tier — الـ API يوقظها تلقائياً
6. **النسخ الاحتياطي** مهم — صدّ بياناتك بانتظام

---

> **Iraq Chat © 2024 — قاعدة البيانات تعمل بـ Supabase**
