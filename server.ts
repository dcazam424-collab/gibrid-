import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const STUDENT_CODE = (process.env.STUDENT_ENTRY_CODE || 'wildflover').trim().toLowerCase();
const ADMIN_CODE = (process.env.ADMIN_ENTRY_CODE || 'azam4596').trim();

// Active admin session tokens stored server-side
const adminTokens = new Set<string>();

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function requireAdmin(req: Request, res: Response): boolean {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token || !adminTokens.has(token)) {
    res.status(401).json({ error: 'Ruxsat rad etildi. Qaytadan admin kodi bilan kiring.' });
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Access code verification (student vs admin)
  app.post('/api/auth/verify', (req: Request, res: Response) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
    if (!rawCode) {
      return res.status(400).json({ error: 'Kirish kodini kiriting.' });
    }

    if (rawCode === ADMIN_CODE) {
      const token = crypto.randomUUID();
      adminTokens.add(token);
      return res.json({ role: 'admin', token });
    }

    if (rawCode.toLowerCase() === STUDENT_CODE) {
      return res.json({ role: 'student' });
    }

    return res.status(401).json({ error: "Kirish kodi noto'g'ri. Qaytadan tekshirib ko'ring." });
  });

  // Logout invalidates admin token
  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (token) {
      adminTokens.delete(token);
    }
    res.json({ ok: true });
  });

  // Admin AI parser: turns pasted chemistry text/questions into structured MCQ or 20-item reaction items
  app.post('/api/ai/parse-questions', async (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;

    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim() : '';
    const mode = req.body?.mode === 'reaction' ? 'reaction' : 'mcq';
    const track = typeof req.body?.track === 'string' ? req.body.track : 'umumiy';

    if (!rawText || rawText.length < 10) {
      return res.status(400).json({ error: "Tahlil qilish uchun kamida bitta savol matnini kiriting." });
    }

    const ai = createAiClient();
    if (!ai) {
      return res.status(503).json({
        error: "GEMINI_API_KEY sozlanmagan. AI Studio > Settings > Secrets bo'limida kalitni tekshiring.",
      });
    }

    try {
      if (mode === 'reaction') {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            "Sen kimyo o'qituvchisiga yordam beruvchi mutaxassissan. Berilgan o'zbek tilidagi matndan kimyoviy reaksiyalarni ajratib ber. Har bir elementda chap qism (prompt, masalan 'NaOH + HCl ->'), to'g'ri o'ng qism (answer, masalan 'NaCl + H2O', oddiy ASCII formatda) va qisqa tushuntirish (explanation) bo'lsin.",
          input: `Track: ${track}\nMatn:\n${rawText}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                topicTitle: { type: 'string' },
                items: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      prompt: { type: 'string' },
                      answer: { type: 'string' },
                      explanation: { type: 'string' },
                    },
                    required: ['prompt', 'answer', 'explanation'],
                  },
                },
              },
              required: ['topicTitle', 'items'],
            },
          },
        });

        const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
        return res.json(parsed);
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          "Sen kimyo o'qituvchisiga yordam beruvchi mutaxassissan. Berilgan o'zbek tilidagi kitob yoki test matnidan 4 variantli (A, B, C, D) test savollarini aniq va to'liq holda ajratib ber. correctIndex 0 dan 3 gacha butun son bo'lsin. Agar matnda variantlar to'liq bo'lmasa, kimyo qonuniyatlariga mos to'g'ri va chalg'ituvchi variantlar tuz. explanation qismida qisqa o'zbekcha izoh yoz.",
        input: `Track: ${track}\nMatn:\n${rawText}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              topicTitle: { type: 'string' },
              questions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    text: { type: 'string' },
                    options: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    correctIndex: { type: 'integer' },
                    explanation: { type: 'string' },
                  },
                  required: ['text', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['topicTitle', 'questions'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      return res.json(parsed);
    } catch (err: any) {
      const msg = err?.message || 'AI tahlilida xatolik yuz berdi.';
      return res.status(502).json({
        error: `AI xizmatida xatolik: ${msg}. Agar kalit bilan muammo bo'lsa, Settings > Secrets bo'limini tekshiring.`,
      });
    }
  });

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Mount Vite in dev or static build in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gibrid kimyo server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
