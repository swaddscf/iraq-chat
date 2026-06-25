import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'DELETE') return res.status(405).json({ error: 'Method not allowed' });
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' });
    await supabase.from('chat_messages').delete().eq('user_id', user.id);
    await supabase.from('message_reactions').delete().eq('user_id', user.id);
    await supabase.from('posts').delete().eq('user_id', user.id);
    await supabase.from('user_extras').delete().eq('user_id', user.id);
    await supabase.from('profiles').delete().eq('id', user.id);
    const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Account deletion error:', err);
    res.status(500).json({ error: err.message });
  }
}
