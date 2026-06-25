import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { limit = 200 } = req.query;
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(parseInt(limit));
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const body = req.body || {};
      const { text, voice_url, voice_duration, image_url, username, avatar_url,
              reply_to_id, reply_to_username, reply_to_text, reply_to_voice } = body;
      if (!text && !voice_url && !image_url) return res.status(400).json({ error: 'Message cannot be empty' });

      const { data, error } = await supabase
        .from('chat_messages')
        .insert({
          user_id: user.id,
          text: text || null,
          voice_url: voice_url || null,
          voice_duration: voice_duration || null,
          image_url: image_url || null,
          username: username || (user.user_metadata?.username || user.email?.split('@')[0] || 'مستخدم'),
          avatar_url: avatar_url || user.user_metadata?.avatar_url || null,
          reply_to_id: reply_to_id || null,
          reply_to_username: reply_to_username || null,
          reply_to_text: reply_to_text || null,
          reply_to_voice: reply_to_voice || false,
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

      const { id, text } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Message ID required' });
      if (!text || !text.trim()) return res.status(400).json({ error: 'Text cannot be empty' });

      const { data, error } = await supabase
        .from('chat_messages')
        .update({ text: text.trim(), edited: true, edited_at: new Date().toISOString() })
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { id } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Message ID required' });
      const { error } = await supabase
        .from('chat_messages')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      if (error) throw error;

      try { await supabase.from('message_reactions').delete().eq('message_id', id); } catch {}
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Messages API error:', err);
    res.status(500).json({ error: err.message });
  }
}
