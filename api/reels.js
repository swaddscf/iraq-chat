import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { limit = 50 } = req.query;
      const { data, error } = await supabase
        .from('reels')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(parseInt(limit));
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { video_url, caption, music_name, username, avatar_url } = req.body || {};
      if (!video_url) return res.status(400).json({ error: 'Video URL required' });

      const insertData = {
        user_id: user.id,
        video_url,
        caption: caption || '',
        username: username || user.user_metadata?.username || 'مستخدم',
        avatar_url: avatar_url || user.user_metadata?.avatar_url || null,
      };

      // Try to include music_name if the column exists
      if (music_name) {
        insertData.music_name = music_name;
      }

      const { data, error } = await supabase
        .from('reels')
        .insert(insertData)
        .select()
        .single();
      if (error) {
        // If music_name column doesn't exist, retry without it
        if (error.message && error.message.includes('music_name')) {
          delete insertData.music_name;
          const { data: retryData, error: retryError } = await supabase
            .from('reels')
            .insert(insertData)
            .select()
            .single();
          if (retryError) throw retryError;
          return res.status(201).json(retryData);
        }
        throw error;
      }
      return res.status(201).json(data);
    }

    if (req.method === 'DELETE') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'ID required' });
      await supabase.from('reel_likes').delete().eq('reel_id', id);
      await supabase.from('reel_comments').delete().eq('reel_id', id);
      const { error } = await supabase.from('reels').delete().eq('id', id).eq('user_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Reels API error:', err);
    res.status(500).json({ error: err.message });
  }
}
