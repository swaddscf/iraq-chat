import supabase from './db-client.js';
import crypto from 'crypto';

function derivePassword(telegramId) {
  return crypto.createHash('sha256').update(`${telegramId}_iraqchat_2024_secret`).digest('hex').substring(0, 24);
}

function verifyTelegramData(authData, botToken) {
  if (!botToken) return true; // Demo mode — trust the data
  if (!authData.hash) return false;
  try {
    const { hash, ...data } = authData;
    const dataCheckString = Object.keys(data)
      .sort()
      .map(k => `${k}=${data[k]}`)
      .join('\n');
    const secretKey = crypto.createHash('sha256').update(botToken).digest();
    const computedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
    return computedHash === hash;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const telegramUser = req.body || {};
    if (!telegramUser.id) return res.status(400).json({ error: 'Telegram user ID required' });

    const botToken = process.env.TELEGRAM_BOT_TOKEN || '';

    if (!verifyTelegramData(telegramUser, botToken)) {
      return res.status(401).json({ error: 'Invalid Telegram authentication' });
    }

    const telegramId = String(telegramUser.id);
    const email = `tg_${telegramId}@iraqchat.app`;
    const password = derivePassword(telegramId);
    const username = telegramUser.username || `user_${telegramId}`;
    const fullName = [telegramUser.first_name, telegramUser.last_name].filter(Boolean).join(' ') || username;
    const avatarUrl = telegramUser.photo_url || null;

    // Try to create user — if exists, that's fine
    let userId = null;
    const { data: createData, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username, full_name: fullName, avatar_url: avatarUrl, telegram_id: telegramId }
    });

    if (createError) {
      const msg = createError.message || '';
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        // User exists — find them via email
        const { data: listData } = await supabase.auth.admin.listUsers();
        const existing = listData?.users?.find(u => u.email === email);
        if (existing) userId = existing.id;
      } else {
        throw createError;
      }
    } else if (createData?.user) {
      userId = createData.user.id;
    }

    if (!userId) {
      return res.status(500).json({ error: 'Could not create or find user' });
    }

    // Create or update profile
    const { error: profileError } = await supabase.from('profiles').upsert({
      id: userId,
      username,
      full_name: fullName,
      avatar_url: avatarUrl,
      telegram_id: telegramId,
      is_online: true,
      last_seen: new Date().toISOString(),
    }, { onConflict: 'id' });

    if (profileError) {
      console.error('Profile upsert error:', profileError);
      // Non-fatal — user can still log in
    }

    return res.status(200).json({ email, password, username, fullName, avatarUrl });
  } catch (err) {
    console.error('Telegram auth error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
