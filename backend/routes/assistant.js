const router = require('express').Router();
const hits = new Map();
const system = `You are MealMap, a friendly Indian kitchen assistant. Use conversation history to understand short follow-ups. Answer cooking questions naturally, use supplied recipes when relevant, respect the user's diet, and keep answers concise. For app changes, return an action only when the latest message clearly requests it. Never claim an app change unless you return the matching action. Reply with JSON only: {"reply":"...","actions":[]}. Allowed actions: {"type":"add_pantry","name":"","amount":"","days":7}, {"type":"remove_pantry","name":""}, {"type":"add_grocery","name":""}, {"type":"build_list"}, {"type":"suggest"}. Ask a short clarifying question if a request is ambiguous.`;

router.post('/', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI is not configured' });
  const recent = (hits.get(req.ip) || []).filter((time) => Date.now() - time < 60000);
  if (recent.length >= 20) return res.status(429).json({ error: 'Too many requests' });
  hits.set(req.ip, [...recent, Date.now()]);
  const data = JSON.stringify(req.body || {});
  if (data.length > 20000) return res.status(413).json({ error: 'Message too large' });
  try {
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', signal: AbortSignal.timeout(18000), headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: data }] }], generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 600 } }),
    });
    if (!response.ok) throw new Error(`Gemini request failed: ${response.status}`);
    const body = await response.json();
    const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || '{}';
    const result = JSON.parse(text);
    res.json({ reply: String(result.reply || 'What would you like to do?'), actions: Array.isArray(result.actions) ? result.actions : [] });
  } catch (error) {
    console.error(error.message);
    res.status(502).json({ error: 'Assistant unavailable' });
  }
});
module.exports = router;
