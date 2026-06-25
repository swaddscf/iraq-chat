import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { count: totalUsers } = await supabase
      .from('profiles').select('*', { count: 'exact', head: true });

    const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { count: onlineUsers } = await supabase
      .from('profiles').select('*', { count: 'exact', head: true }).gt('last_seen', twoMinAgo);

    const { count: totalMessages } = await supabase
      .from('chat_messages').select('*', { count: 'exact', head: true });

    const { count: totalPosts } = await supabase
      .from('posts').select('*', { count: 'exact', head: true });

    const { count: bannedUsers } = await supabase
      .from('admin_users').select('*', { count: 'exact', head: true }).eq('banned', true);

    const { count: pendingReports } = await supabase
      .from('reports').select('*', { count: 'exact', head: true }).eq('status', 'pending');

    const { count: openTickets } = await supabase
      .from('support_tickets').select('*', { count: 'exact', head: true }).eq('status', 'open');

    const { count: bannedWordsCount } = await supabase
      .from('banned_words').select('*', { count: 'exact', head: true }).eq('active', true);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const { count: messagesToday } = await supabase
      .from('chat_messages').select('*', { count: 'exact', head: true }).gt('created_at', today.toISOString());

    return res.status(200).json({
      totalUsers: totalUsers || 0,
      onlineUsers: onlineUsers || 0,
      totalMessages: totalMessages || 0,
      totalPosts: totalPosts || 0,
      bannedUsers: bannedUsers || 0,
      pendingReports: pendingReports || 0,
      openTickets: openTickets || 0,
      bannedWordsCount: bannedWordsCount || 0,
      messagesToday: messagesToday || 0,
    });
  } catch (err) {
    console.error('Admin stats API error:', err);
    res.status(500).json({ error: err.message });
  }
}
