import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('banned_words')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { word, category, severity, replacement, active } = req.body;
      if (!word) return res.status(400).json({ error: 'Word required' });
      const { data, error } = await supabase
        .from('banned_words')
        .insert({
          word: word.toLowerCase().trim(),
          category: category || 'general',
          severity: severity || 'block',
          replacement: replacement || '***',
          active: active !== false,
        })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Banned words API error:', err);
    res.status(500).json({ error: err.message });
  }
}
