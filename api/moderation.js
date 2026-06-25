import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

    if (req.method === 'GET') {
      const { type } = req.query;
      const table = type === 'muted' ? 'muted_users' : 'blocked_users';
      const idCol = type === 'muted' ? 'muted_user_id' : 'blocked_user_id';
      const nameCol = type === 'muted' ? 'muted_username' : 'blocked_username';
      const { data, error } = await supabase
        .from(table)
        .select(`id, ${idCol}, ${nameCol}, created_at`)
        .eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { target_id, target_username, action } = req.body;
      if (!target_id || !action) return res.status(400).json({ error: 'target_id and action required' });

      if (action === 'block') {
        const { data: existing } = await supabase
          .from('blocked_users')
          .select('*').eq('user_id', user.id).eq('blocked_user_id', target_id).single();
        if (!existing) {
          await supabase.from('blocked_users').insert({
            user_id: user.id, blocked_user_id: target_id, blocked_username: target_username || 'مستخدم',
          });
        }
        return res.status(200).json({ ok: true, action: 'blocked' });
      }
      if (action === 'mute') {
        const { data: existing } = await supabase
          .from('muted_users')
          .select('*').eq('user_id', user.id).eq('muted_user_id', target_id).single();
        if (!existing) {
          await supabase.from('muted_users').insert({
            user_id: user.id, muted_user_id: target_id, muted_username: target_username || 'مستخدم',
          });
        }
        return res.status(200).json({ ok: true, action: 'muted' });
      }
      if (action === 'unblock') {
        await supabase.from('blocked_users').delete().eq('user_id', user.id).eq('blocked_user_id', target_id);
        return res.status(200).json({ ok: true, action: 'unblocked' });
      }
      if (action === 'unmute') {
        await supabase.from('muted_users').delete().eq('user_id', user.id).eq('muted_user_id', target_id);
        return res.status(200).json({ ok: true, action: 'unmuted' });
      }
      return res.status(400).json({ error: 'Invalid action' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Moderation API error:', err);
    res.status(500).json({ error: err.message });
  }
}
