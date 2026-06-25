export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
    const { text, targetLang = 'ar' } = req.body || {};
    if (!text) return res.status(400).json({ error: 'Text required' });
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const response = await fetch(url);
    const data = await response.json();
    const translatedText = data[0]?.map(item => item[0]).join('') || '';
    const detectedLang = data[2] || 'unknown';
    return res.status(200).json({ translatedText, detectedLang, targetLang });
  } catch (err) {
    console.error('Translate API error:', err);
    res.status(500).json({ error: err.message });
  }
}
