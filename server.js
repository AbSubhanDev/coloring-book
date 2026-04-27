// server.js — Simple Proxy for Render.com
// npm install express node-fetch cors

const express  = require('express');
const cors     = require('cors');
const app      = express();
const PORT     = process.env.PORT || 3000;

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '20mb' }));

app.get('/', (req, res) => {
  res.json({ status: 'Coloring Book Proxy running ✅' });
});

app.post('/api/generate', async (req, res) => {
  const { prompt, mediaB64, mediaMime, apiKey } = req.body;

  if (!apiKey || !prompt) {
    return res.status(400).json({ error: 'apiKey aur prompt required hain' });
  }

  try {
    const parts = [];
    if (mediaB64) {
      parts.push({ inlineData: { mimeType: mediaMime || 'image/jpeg', data: mediaB64 } });
    }
    parts.push({ text: prompt });

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { maxOutputTokens: 8192, temperature: 0.7 },
        }),
      }
    );

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({
        error: data?.error?.message || `Gemini error ${geminiRes.status}`
      });
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return res.json({ text });

  } catch (err) {
    console.error('Proxy error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Proxy running on port ${PORT}`);
});
