import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

    const { data: announcements, error } = await supabase
      .from('announcements')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false })
      .limit(5);
    if (error) throw error;

    const { data: settings } = await supabase
      .from('app_settings')
      .select('*');
    const settingsMap = {};
    (settings || []).forEach(s => { settingsMap[s.key] = s.value; });

    return res.status(200).json({ announcements: announcements || [], settings: settingsMap });
  } catch (err) {
    console.error('Announcements API error:', err);
    res.status(500).json({ error: err.message });
  }
}
