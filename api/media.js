import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { message_id } = req.query;
      if (!message_id) return res.status(400).json({ error: 'message_id required' });
      const { data, error } = await supabase
        .from('message_media')
        .select('*')
        .eq('message_id', parseInt(message_id))
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return res.status(200).json(data || null);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { message_id, media_url, media_type, media_caption, is_view_once, expires_in_seconds, duration } = req.body;
      if (!message_id || !media_url) return res.status(400).json({ error: 'message_id and media_url required' });

      let expires_at = null;
      if (is_view_once && expires_in_seconds) {
        expires_at = new Date(Date.now() + expires_in_seconds * 1000).toISOString();
      } else if (is_view_once) {
        expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      }

      const { data, error } = await supabase
        .from('message_media')
        .insert({
          message_id: parseInt(message_id),
          media_url,
          media_type: media_type || 'image',
          media_caption: media_caption || null,
          is_view_once: is_view_once || false,
          expires_at,
          duration: duration || null,
        })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { id, viewed } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });

      const { data, error } = await supabase
        .from('message_media')
        .update({ viewed: viewed !== undefined ? viewed : true })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;

      // Log the view
      await supabase.from('view_once_logs').insert({
        message_id: data.message_id,
        viewed_by: user.id,
      });

      return res.status(200).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Media API error:', err);
    res.status(500).json({ error: err.message });
  }
}
