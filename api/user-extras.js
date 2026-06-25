import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { user_id } = req.query;
      if (!user_id) return res.status(400).json({ error: 'user_id required' });
      const { data, error } = await supabase.from('user_extras').select('*').eq('user_id', user_id).single();
      if (error && error.code !== 'PGRST116') throw error;
      return res.status(200).json(data || { user_id, cover_url: null, blocked_users: [], wallpaper: 'default' });
    }
    if (req.method === 'PUT') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });
      const updates = req.body || {};
      delete updates.user_id; delete updates.created_at;
      const { data, error } = await supabase.from('user_extras').upsert({ user_id: user.id, ...updates }, { onConflict: 'user_id' }).select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('User extras API error:', err);
    res.status(500).json({ error: err.message });
  }
}
