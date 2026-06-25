import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url, is_online, last_seen')
      .gt('last_seen', twoMinAgo)
      .order('last_seen', { ascending: false })
      .limit(100);
    if (error) throw error;
    return res.status(200).json(data || []);
  } catch (err) {
    console.error('Online users API error:', err);
    res.status(500).json({ error: err.message });
  }
}
