import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
    const { count: total, error: totalError } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
    if (totalError) throw totalError;
    const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { count: online, error: onlineError } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).gt('last_seen', twoMinAgo);
    if (onlineError) throw onlineError;
    return res.status(200).json({ total: total || 0, online: online || 0 });
  } catch (err) {
    console.error('Stats API error:', err);
    res.status(500).json({ error: err.message });
  }
}
