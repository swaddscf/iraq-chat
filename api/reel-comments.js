import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { reel_id } = req.query;
      if (!reel_id) return res.status(400).json({ error: 'reel_id required' });
      const { data, error } = await supabase
        .from('reel_comments')
        .select('*')
        .eq('reel_id', parseInt(reel_id))
        .order('created_at', { ascending: true });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { reel_id, text, username, avatar_url } = req.body || {};
      if (!reel_id || !text) return res.status(400).json({ error: 'reel_id and text required' });

      const { data, error } = await supabase
        .from('reel_comments')
        .insert({
          reel_id: parseInt(reel_id),
          user_id: user.id,
          text: text.trim(),
          username: username || 'مستخدم',
          avatar_url: avatar_url || null,
        })
        .select()
        .single();
      if (error) throw error;

      await supabase.rpc('increment_comments', { reel_id: parseInt(reel_id) }).catch(() => {
        supabase.from('reels').update({ comments_count: supabase.raw('comments_count + 1') }).eq('id', reel_id);
      });

      return res.status(201).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Comments API error:', err);
    res.status(500).json({ error: err.message });
  }
}
