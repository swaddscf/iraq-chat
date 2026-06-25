import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { message_id, user_id } = req.query;
      let query = supabase.from('message_flags').select('*');
      if (message_id) query = query.eq('message_id', parseInt(message_id));
      if (user_id) query = query.eq('user_id', user_id);
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { message_id, action, username } = req.body || {};
      if (!message_id || !action) return res.status(400).json({ error: 'message_id and action required' });

      // Check if flag exists
      const { data: existing } = await supabase
        .from('message_flags')
        .select('*')
        .eq('message_id', message_id)
        .eq('user_id', user.id)
        .single();

      if (action === 'pin') {
        if (existing) {
          const { data, error } = await supabase
            .from('message_flags')
            .update({ pinned: !existing.pinned })
            .eq('id', existing.id)
            .select()
            .single();
          if (error) throw error;
          return res.status(200).json(data);
        } else {
          const { data, error } = await supabase
            .from('message_flags')
            .insert({ message_id, user_id: user.id, username: username || 'مستخدم', pinned: true })
            .select()
            .single();
          if (error) throw error;
          return res.status(201).json(data);
        }
      }

      if (action === 'star') {
        if (existing) {
          const { data, error } = await supabase
            .from('message_flags')
            .update({ starred: !existing.starred })
            .eq('id', existing.id)
            .select()
            .single();
          if (error) throw error;
          return res.status(200).json(data);
        } else {
          const { data, error } = await supabase
            .from('message_flags')
            .insert({ message_id, user_id: user.id, username: username || 'مستخدم', starred: true })
            .select()
            .single();
          if (error) throw error;
          return res.status(201).json(data);
        }
      }

      res.status(400).json({ error: 'Invalid action' });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Message flags API error:', err);
    res.status(500).json({ error: err.message });
  }
}
