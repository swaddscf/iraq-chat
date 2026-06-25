import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      return res.status(200).json(data || {
        user_id: user.id,
        notifications: true,
        sound: true,
        dark_mode: true,
        auto_translate: false,
        show_last_seen: true,
        wallpaper: 'default',
      });
    }

    if (req.method === 'PUT') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const body = req.body || {};
      const settingsData = {
        user_id: user.id,
        notifications: body.notifications !== undefined ? body.notifications : true,
        sound: body.sound !== undefined ? body.sound : true,
        dark_mode: body.dark_mode !== undefined ? body.dark_mode : true,
        auto_translate: body.auto_translate !== undefined ? body.auto_translate : false,
        show_last_seen: body.show_last_seen !== undefined ? body.show_last_seen : true,
        wallpaper: body.wallpaper || 'default',
      };

      const { data, error } = await supabase
        .from('user_settings')
        .upsert(settingsData, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Settings API error:', err);
    res.status(500).json({ error: err.message });
  }
}
