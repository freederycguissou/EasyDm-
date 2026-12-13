export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { systemPrompt, userPrompt, image } = req.body || {};
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) return res.status(500).json({ error: 'Pas de clé sur Vercel' });
  try {
    let parts = [{ text: (systemPrompt || "") + "\n\n" + (userPrompt || "") }];
    if (image) {
      const base64 = image.split(',')[1];
      parts = [
        { text: (systemPrompt || "") + "\n\nLis cette capture et " + (userPrompt || "") },
        { inlineData: { mimeType: "image/jpeg", data: base64 } }
      ];
    }
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    });
    const data = await response.json();
    if (!data.candidates) return res.status(500).json({ error: 'Erreur Gemini', details: data });
    const texte = data.candidates[0].content.parts[0].text;
    const reponses = texte.split('\n').filter(l => l.trim().match(/^\d+\./)).map(l => l.replace(/^\d+\.\s*/, '').trim()).filter(l => l.length > 0);
    return res.json({ reponses });
  } catch (e) { return res.status(500).json({ error: e.message }); }
}
