import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { user_id } = req.query;
    if (!user_id) return res.status(400).json({ error: 'user_id required' });

    const { count: messages, error: msgError } = await supabase
      .from('chat_messages')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user_id);
    if (msgError) throw msgError;

    const { count: posts, error: postError } = await supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user_id);
    if (postError) throw postError;

    const { count: reactions, error: reactError } = await supabase
      .from('message_reactions')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user_id);
    if (reactError) throw reactError;

    return res.status(200).json({
      messages: messages || 0,
      posts: posts || 0,
      reactions: reactions || 0,
    });
  } catch (err) {
    console.error('User stats API error:', err);
    res.status(500).json({ error: err.message });
  }
}
