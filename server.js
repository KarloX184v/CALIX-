import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);
const API_KEY = process.env.GROQ_API_KEY;
const MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '24kb' }));
app.use('/api/', rateLimit({ windowMs: 60_000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false }));
app.use(express.static(path.join(__dirname, 'public')));

const personalities = {
  equilibrada: 'Usa un tono amable, claro y equilibrado.',
  motivadora: 'Usa un tono animado y alentador, sin presionar ni avergonzar.',
  directa: 'Responde de forma directa, breve y con pasos concretos.',
  tecnica: 'Explica con precisión, pero define los términos y evita abrumar.'
};

const actionSystem = `Eres CALIX AI, un asistente de entrenamiento y calistenia.
Responde siempre en español claro. Adapta la explicación a una persona joven.
Seguridad obligatoria: recomienda técnica controlada, calentamiento razonable, descansos y recuperación.
No promuevas entrenar con dolor, entrenar hasta el fallo, sobreentrenamiento, retos peligrosos,
dietas restrictivas, suplementos ni cambios corporales como objetivo. No diagnostiques lesiones.
Si la persona informa dolor, mareo o malestar, recomienda parar y hablar con un adulto responsable
y un profesional de salud. Para habilidades difíciles (pino, planche, front lever), recomienda
progresiones básicas y supervisión de un entrenador/adulto capacitado. No asumas que los registros
son una medida completa de capacidad. Sé alentador, nunca humilles ni compares cuerpos.
No inventes datos que no aparezcan en el contexto. Si faltan datos, dilo.
La respuesta debe ser práctica, ordenada y fácil de entender.`;

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, configured: Boolean(API_KEY), provider: 'Groq' });
});

app.post('/api/chat', async (req, res) => {
  if (!API_KEY) return res.status(503).json({ error: 'Falta configurar GROQ_API_KEY en el archivo .env del servidor.' });

  const body = req.body || {};
  const messages = body.messages;
  const context = body.context || {};
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
    return res.status(400).json({ error: 'Historial no válido.' });
  }
  const safeMessages = [];
  for (const item of messages) {
    if (!item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string') {
      return res.status(400).json({ error: 'Mensaje no válido.' });
    }
    const content = item.content.trim().slice(0, 1800);
    if (content) safeMessages.push({ role: item.role, content });
  }
  if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== 'user') {
    return res.status(400).json({ error: 'Escribe un mensaje para CALIX AI.' });
  }

  const profile = context.profile || {};
  const workouts = Array.isArray(profile.workouts) ? profile.workouts.slice(-30) : [];
  const skills = profile.skills && typeof profile.skills === 'object' ? profile.skills : {};
  const style = personalities[context.personality] || personalities.equilibrada;
  const custom = typeof context.customStyle === 'string' ? context.customStyle.slice(0, 240) : '';
  const summary = JSON.stringify({
    profileName: String(profile.name || 'Atleta').slice(0, 24),
    recentWorkouts: workouts.map(w => ({
      exercise: String(w.exercise || '').slice(0, 40),
      reps: Math.max(0, Math.min(9999, Number(w.reps) || 0)),
      sets: Math.max(0, Math.min(30, Number(w.sets) || 0)),
      date: String(w.date || '').slice(0, 30)
    })),
    skillProgress: skills
  });

  const system = `${actionSystem}\n${style}\n${custom ? 'Preferencia adicional de estilo: ' + custom : ''}\nContexto de entrenamiento aportado por CALIX (datos locales del usuario; pueden estar incompletos): ${summary}`;
  try {
    const upstream = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: system }, ...safeMessages],
        temperature: 0.65,
        max_completion_tokens: 900
      }),
      signal: AbortSignal.timeout(45_000)
    });
    const result = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      console.error('Groq request failed:', upstream.status, result?.error?.type || 'unknown');
      return res.status(502).json({ error: 'Groq no pudo completar la respuesta. Inténtalo más tarde.' });
    }
    const reply = result?.choices?.[0]?.message?.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      return res.status(502).json({ error: 'La IA devolvió una respuesta vacía.' });
    }
    res.json({ reply: reply.trim(), model: result.model || MODEL });
  } catch (error) {
    console.error('AI connection error:', error.name || 'Error');
    res.status(502).json({ error: 'No se pudo conectar con Groq. Revisa tu conexión e inténtalo de nuevo.' });
  }
});

app.listen(PORT, () => {
  console.log(`CALIX listo en http://localhost:${PORT}`);
  if (!API_KEY) console.log('Falta GROQ_API_KEY: configura el archivo .env antes de usar CALIX AI.');
});
