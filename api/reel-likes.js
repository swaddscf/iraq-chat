import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { reel_id, user_id } = req.query;
      let query = supabase.from('reel_likes').select('*');
      if (reel_id) query = query.eq('reel_id', parseInt(reel_id));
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

      const { reel_id } = req.body || {};
      if (!reel_id) return res.status(400).json({ error: 'reel_id required' });

      const { data: existing } = await supabase
        .from('reel_likes')
        .select('*')
        .eq('reel_id', parseInt(reel_id))
        .eq('user_id', user.id)
        .single();

      if (existing) {
        await supabase.from('reel_likes').delete().eq('id', existing.id);
        await supabase.from('reels').update({ likes_count: Math.max(0, (await supabase.from('reels').select('likes_count').eq('id', reel_id).single()).data?.likes_count || 1) - 1 }).eq('id', reel_id);
        return res.status(200).json({ action: 'unliked' });
      }

      const { data, error } = await supabase
        .from('reel_likes')
        .insert({ reel_id: parseInt(reel_id), user_id: user.id })
        .select()
        .single();
      if (error) throw error;

      const { data: reel } = await supabase.from('reels').select('likes_count').eq('id', reel_id).single();
      await supabase.from('reels').update({ likes_count: (reel?.likes_count || 0) + 1 }).eq('id', reel_id);

      return res.status(201).json({ action: 'liked', like: data });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Likes API error:', err);
    res.status(500).json({ error: err.message });
  }
}
