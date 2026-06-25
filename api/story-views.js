import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

    const { story_id } = req.body || {};
    if (!story_id) return res.status(400).json({ error: 'story_id required' });

    const { data: existing } = await supabase
      .from('story_views')
      .select('*')
      .eq('story_id', parseInt(story_id))
      .eq('user_id', user.id)
      .single();

    if (existing) return res.status(200).json({ already_viewed: true });

    await supabase.from('story_views').insert({ story_id: parseInt(story_id), user_id: user.id });
    const { data: story } = await supabase.from('stories').select('views_count').eq('id', story_id).single();
    await supabase.from('stories').update({ views_count: (story?.views_count || 0) + 1 }).eq('id', story_id);

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Story views API error:', err);
    res.status(500).json({ error: err.message });
  }
}
