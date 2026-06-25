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
    const { fileName, fileBase64, contentType, folder } = req.body || {};
    if (!fileBase64 || !fileName) return res.status(400).json({ error: 'Missing file data' });
    const bucket = folder || 'media';
    const buffer = Buffer.from(fileBase64, 'base64');
    const uniqueName = `${user.id}/${Date.now()}-${fileName}`;
    const { error } = await supabase.storage.from(bucket).upload(uniqueName, buffer, { contentType: contentType || 'application/octet-stream', upsert: true });
    if (error) throw error;
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(uniqueName);
    return res.status(200).json({ url: urlData.publicUrl });
  } catch (err) {
    console.error('Upload API error:', err);
    res.status(500).json({ error: err.message });
  }
}
