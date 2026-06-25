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

    const { subject, message, type } = req.body;
    if (!subject || !message) return res.status(400).json({ error: 'subject and message required' });

    const { data, error } = await supabase
      .from('support_tickets')
      .insert({
        user_id: user.id,
        user_email: user.email || '',
        username: user.user_metadata?.username || 'مستخدم',
        subject, message, type: type || 'support',
        status: 'open',
      })
      .select().single();
    if (error) throw error;
    return res.status(201).json(data);
  } catch (err) {
    console.error('Support API error:', err);
    res.status(500).json({ error: err.message });
  }
}
