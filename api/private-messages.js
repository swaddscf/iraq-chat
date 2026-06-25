import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

    if (req.method === 'GET') {
      const { chat_id } = req.query;
      if (!chat_id) return res.status(400).json({ error: 'chat_id required' });
      const { data: chat } = await supabase.from('private_chats').select('*').eq('id', chat_id).single();
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (chat.user1_id !== user.id && chat.user2_id !== user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      const { data, error } = await supabase
        .from('private_messages')
        .select('*')
        .eq('chat_id', chat_id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      await supabase.from('private_messages')
        .update({ read_at: new Date().toISOString() })
        .eq('chat_id', chat_id)
        .neq('sender_id', user.id)
        .is('read_at', null);
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { chat_id, text, voice_url, voice_duration, image_url, my_username, my_avatar,
        reply_to_id, reply_to_text, reply_to_voice, forwarded_from, forwarded_hidden } = req.body;
      if (!chat_id) return res.status(400).json({ error: 'chat_id required' });
      if (!text && !voice_url && !image_url) return res.status(400).json({ error: 'Message cannot be empty' });

      const { data: chat } = await supabase.from('private_chats').select('*').eq('id', chat_id).single();
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (chat.user1_id !== user.id && chat.user2_id !== user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const { data, error } = await supabase
        .from('private_messages')
        .insert({
          chat_id, sender_id: user.id,
          sender_username: my_username || user.user_metadata?.username || 'مستخدم',
          sender_avatar: my_avatar || user.user_metadata?.avatar_url || null,
          text: text || null, voice_url: voice_url || null, voice_duration: voice_duration || null,
          image_url: image_url || null,
          reply_to_id: reply_to_id || null, reply_to_text: reply_to_text || null, reply_to_voice: reply_to_voice || false,
          forwarded_from: forwarded_from || null, forwarded_hidden: forwarded_hidden || false,
        })
        .select().single();
      if (error) throw error;

      const lastMsg = voice_url ? '🎤 رسالة صوتية' : (image_url ? '📷 صورة' : (text || '').substring(0, 100));
      await supabase.from('private_chats')
        .update({ last_message: lastMsg, last_message_at: new Date().toISOString() })
        .eq('id', chat_id);

      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, text } = req.body;
      if (!id || !text) return res.status(400).json({ error: 'id and text required' });
      const { data, error } = await supabase
        .from('private_messages')
        .update({ text: text.trim(), edited: true, edited_at: new Date().toISOString() })
        .eq('id', id).eq('sender_id', user.id)
        .select().single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { error } = await supabase.from('private_messages').delete().eq('id', id).eq('sender_id', user.id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Private messages API error:', err);
    res.status(500).json({ error: err.message });
  }
}
