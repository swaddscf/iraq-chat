import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { message_id } = req.query;
      let query = supabase.from('read_status').select('*');
      if (message_id) query = query.eq('message_id', parseInt(message_id));
      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const token = req.headers.authorization?.replace('Bearer ', '');
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const { data: { user }, error: authError } = await supabase.auth.getUser(token);
      if (authError || !user) return res.status(401).json({ error: 'Invalid token' });

      const { message_id } = req.body || {};
      if (!message_id) return res.status(400).json({ error: 'message_id required' });

      const { data, error } = await supabase
        .from('read_status')
        .upsert({
          message_id: parseInt(message_id),
          user_id: user.id,
          read_at: new Date().toISOString(),
        }, { onConflict: 'message_id,user_id' })
        .select()
        .single();
      if (error) {
        // Try without onConflict if the constraint doesn't exist
        const { data: retryData, error: retryError } = await supabase
          .from('read_status')
          .insert({
            message_id: parseInt(message_id),
            user_id: user.id,
            read_at: new Date().toISOString(),
          })
          .select()
          .single();
        if (retryError) throw retryError;
        return res.status(201).json(retryData);
      }
      return res.status(201).json(data);
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Read status API error:', err);
    res.status(500).json({ error: err.message });
  }
}
