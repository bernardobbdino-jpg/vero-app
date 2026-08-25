require('dotenv').config();
const express = require('express');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const app = express();

const AI_API_KEY = process.env.AI_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'gemini-3.6-flash';
const PORT = process.env.PORT || 3000;

const ai = AI_API_KEY
  ? new GoogleGenAI({ apiKey: AI_API_KEY })
  : null;

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Rate limit simples
const RATE_LIMIT = 30;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const entry = hits.get(ip) || {
    count: 0,
    resetAt: now + RATE_WINDOW_MS
  };

  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_WINDOW_MS;
  }

  entry.count += 1;
  hits.set(ip, entry);

  return entry.count > RATE_LIMIT;
}

// Status
app.get('/api/status', (req, res) => {
  res.json({
    configured: Boolean(AI_API_KEY),
    model: AI_MODEL
  });
});

// Chat
app.post('/api/chat', async (req, res) => {
  const ip = req.ip || 'unknown';

  if (rateLimited(ip)) {
    return res.status(429).json({
      error: 'Limite de mensagens atingido. Aguarde alguns minutos e tente novamente.'
    });
  }

  if (!AI_API_KEY || !ai) {
    return res.status(503).json({
      error: 'Serviço de IA não configurado. Adicione sua chave Gemini no arquivo .env.'
    });
  }

  const { system, messages } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      error: 'Nenhuma mensagem foi enviada.'
    });
  }

  const cleanMessages = messages
    .filter(
      m =>
        m &&
        typeof m.content === 'string' &&
        (m.role === 'user' || m.role === 'assistant')
    )
    .map(m => ({
      role: m.role,
      content: m.content.slice(0, 20000)
    }));

  if (!cleanMessages.length) {
    return res.status(400).json({
      error: 'Mensagens inválidas.'
    });
  }

  try {
    const contents = cleanMessages.map(message => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [
        {
          text: message.content
        }
      ]
    }));

    const config = {};

    if (typeof system === 'string' && system.trim()) {
      config.systemInstruction = system.slice(0, 4000);
    }

    const response = await ai.models.generateContent({
      model: AI_MODEL,
      contents,
      config
    });

    const text = response.text || '';

    res.json({
      text
    });
  } catch (err) {
    console.error('Erro do Gemini:', err);

    res.status(502).json({
      error: 'Não foi possível conectar ao serviço de IA. Tente novamente.'
    });
  }
});

app.listen(PORT, () => {
  console.log(`\nVero rodando em http://localhost:${PORT}`);

  if (AI_API_KEY) {
    console.log(`✓ Gemini configurado: ${AI_MODEL}`);
  } else {
    console.log('⚠ AI_API_KEY ausente — configure o arquivo .env.');
  }
});