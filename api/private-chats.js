import supabase from './db-client.js';

function getOtherUser(chat, userId) {
  if (chat.user1_id === userId) return { id: chat.user2_id, username: chat.user2_username, avatar: chat.user2_avatar };
  return { id: chat.user1_id, username: chat.user1_username, avatar: chat.user1_avatar };
}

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
      const { data, error } = await supabase
        .from('private_chats')
        .select('*')
        .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
        .order('last_message_at', { ascending: false, nullsFirst: false });
      if (error) throw error;
      const chats = (data || []).map(c => ({
        ...c,
        other_user: getOtherUser(c, user.id),
      }));
      return res.status(200).json(chats);
    }

    if (req.method === 'POST') {
      const { other_user_id, other_username, other_avatar } = req.body;
      if (!other_user_id) return res.status(400).json({ error: 'other_user_id required' });

      if (other_user_id === user.id) {
        const { data: existing } = await supabase
          .from('private_chats')
          .select('*')
          .eq('user1_id', user.id)
          .eq('user2_id', user.id)
          .single();
        if (existing) return res.status(200).json({ ...existing, other_user: { id: user.id, username: other_username, avatar: other_avatar } });
      }

      const { data: existing } = await supabase
        .from('private_chats')
        .select('*')
        .or(`and(user1_id.eq.${user.id},user2_id.eq.${other_user_id}),and(user1_id.eq.${other_user_id},user2_id.eq.${user.id})`)
        .single();
      if (existing) return res.status(200).json({ ...existing, other_user: getOtherUser(existing, user.id) });

      const { data, error } = await supabase
        .from('private_chats')
        .insert({
          user1_id: user.id,
          user2_id: other_user_id,
          user1_username: req.body.my_username || user.user_metadata?.username || 'مستخدم',
          user2_username: other_username || 'مستخدم',
          user1_avatar: req.body.my_avatar || user.user_metadata?.avatar_url || null,
          user2_avatar: other_avatar || null,
        })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json({ ...data, other_user: getOtherUser(data, user.id) });
    }

    if (req.method === 'DELETE') {
      const { chat_id } = req.body;
      if (!chat_id) return res.status(400).json({ error: 'chat_id required' });
      const { data: chat } = await supabase
        .from('private_chats')
        .select('*')
        .eq('id', chat_id)
        .single();
      if (!chat) return res.status(404).json({ error: 'Chat not found' });
      if (chat.user1_id !== user.id && chat.user2_id !== user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }
      await supabase.from('private_messages').delete().eq('chat_id', chat_id);
      const { error } = await supabase.from('private_chats').delete().eq('id', chat_id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Private chats API error:', err);
    res.status(500).json({ error: err.message });
  }
}
