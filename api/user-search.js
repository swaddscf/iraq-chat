import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    const { q } = req.query;
    if (!q || q.trim().length < 1) return res.status(200).json([]);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_url, bio, is_online, last_seen, created_at')
      .or(`username.ilike.%${q}%,full_name.ilike.%${q}%`)
      .limit(20);
    if (error) throw error;
    return res.status(200).json(data || []);
  } catch (err) {
    console.error('User search error:', err);
    res.status(500).json({ error: err.message });
  }
}
