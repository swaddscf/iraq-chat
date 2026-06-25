import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { message_id } = req.query;
      let query = supabase.from('message_reactions').select('*');
      if (message_id) query = query.eq('message_id', parseInt(message_id));
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { message_id, emoji, username } = req.body || {};
      if (!message_id || !emoji) return res.status(400).json({ error: 'message_id and emoji required' });

      const { data: existing } = await supabase
        .from('message_reactions')
        .select('*')
        .eq('message_id', message_id)
        .eq('user_id', user.id)
        .eq('emoji', emoji)
        .single();

      if (existing) {
        await supabase.from('message_reactions').delete().eq('id', existing.id);
        return res.status(200).json({ action: 'removed' });
      }

      const { data, error } = await supabase
        .from('message_reactions')
        .insert({ message_id: parseInt(message_id), user_id: user.id, username: username || 'مستخدم', emoji })
        .select().single();
      if (error) throw error;
      return res.status(201).json({ action: 'added', reaction: data });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Reactions API error:', err);
    res.status(500).json({ error: err.message });
  }
}
