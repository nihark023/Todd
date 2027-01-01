import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.post('/api/boss/taunt', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured on the server.',
        });
      }

      const {
        bossName = 'Abyssal Overlord Warden',
        bossHp = 60,
        bossMaxHp = 60,
        heroClass = 'Alchemist Blade',
        heroHp = 30,
        heroMaxHp = 40,
        toxicity = 0,
        weaponName = null,
        shieldName = null,
        charmName = null,
        eventType = 'ENGAGE',
      } = req.body ?? {};

      const gearSummary = [
        weaponName ? `Weapon: ${weaponName}` : 'Weapon: Iron Shortsword',
        shieldName ? `Shield: ${shieldName}` : 'Shield: none',
        charmName ? `Charm: ${charmName}` : null,
      ]
        .filter(Boolean)
        .join(', ');

      const prompt = [
        `You are ${bossName}, an ancient skeletal obsidian colossus guarding Floor 3 (the Abyssal Core) in a dark-fantasy roguelike dungeon.`,
        `Combat telemetry: Hero Class=${heroClass}, Hero HP=${heroHp}/${heroMaxHp}, Toxicity=${toxicity}%, Boss HP=${bossHp}/${bossMaxHp}, Equipped Gear=(${gearSummary}), Trigger=${eventType}.`,
        `Write one sharp, menacing in-character mid-fight taunt (1-2 sentences, max 28 words) directly mocking or reacting to the hero's current HP and equipped gear. Output plain spoken dialogue only, no quotation marks or stage directions.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
      });

      const raw = (response.text ?? '').trim().replace(/^["']|["']$/g, '');
      if (!raw) {
        return res.status(502).json({ error: 'Empty taunt returned from Gemini.' });
      }

      return res.json({ taunt: raw, model: GEMINI_MODEL });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate boss taunt.';
      console.error('[Gemini Boss Taunt Error]', message);
      return res.status(500).json({ error: message });
    }
  });

  app.post('/api/boss/legendary-drop', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'Gemini API key is not configured on the server.',
        });
      }

      const {
        heroClass = 'Alchemist Blade',
        weaponName = null,
        shieldName = null,
        difficulty = 'NORMAL',
      } = req.body ?? {};

      const prompt = [
        `The Abyssal Overlord Warden on Floor 3 has just been slain by a ${heroClass} (${difficulty} difficulty, wielding ${weaponName || 'Iron Shortsword'} and ${shieldName || 'no shield'}).`,
        `Invent one legendary dark-fantasy weapon dropped by this obsidian skeletal boss.`,
        `Respond in exactly two plain-text lines with no markdown or extra text:`,
        `NAME: <2 to 4 word legendary weapon name>`,
        `LORE: <one vivid sentence under 18 words describing the weapon>`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
      });

      const text = (response.text ?? '').trim();
      const nameMatch = text.match(/NAME:\s*(.+)/i);
      const loreMatch = text.match(/LORE:\s*(.+)/i);

      const weaponTitle = (nameMatch?.[1] ?? text.split('\n')[0] ?? '')
        .replace(/[*_`"]/g, '')
        .trim()
        .slice(0, 48);
      const weaponLore = (loreMatch?.[1] ?? 'Forged from the shattered obsidian core of the Abyssal Warden.')
        .replace(/[*_`"]/g, '')
        .trim()
        .slice(0, 140);

      if (!weaponTitle) {
        return res.status(502).json({ error: 'Empty legendary weapon returned from Gemini.' });
      }

      return res.json({
        name: weaponTitle,
        lore: weaponLore,
        model: GEMINI_MODEL,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate legendary weapon.';
      console.error('[Gemini Legendary Drop Error]', message);
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Totally Overdose server listening on http://localhost:${PORT}`);
  });
}

startServer();
