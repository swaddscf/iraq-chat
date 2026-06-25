import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'GET') {
      const { user_id, username } = req.query;
      let query = supabase.from('profiles').select('*');
      if (user_id) query = query.eq('id', user_id);
      if (username) query = query.eq('username', username);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data || []);
    }
    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });
      const body = req.body || {};
      const profileData = {
        id: user.id,
        username: body.username || (user.user_metadata?.username || user.email?.split('@')[0] || 'مستخدم'),
        full_name: body.full_name || (user.user_metadata?.full_name || user.user_metadata?.name || body.username || 'مستخدم جديد'),
        avatar_url: body.avatar_url || user.user_metadata?.avatar_url || null,
        bio: body.bio || '',
        phone: body.phone || '',
        telegram_id: body.telegram_id || null,
        is_online: true,
        last_seen: new Date().toISOString(),
      };
      const { data, error } = await supabase.from('profiles').upsert(profileData, { onConflict: 'id' }).select().single();
      if (error) throw error;
      return res.status(201).json(data);
    }
    if (req.method === 'PUT') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });
      const updates = req.body || {};
      delete updates.id; delete updates.user_id;
      const { data, error } = await supabase.from('profiles').update(updates).eq('id', user.id).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Profiles API error:', err);
    res.status(500).json({ error: err.message });
  }
}
