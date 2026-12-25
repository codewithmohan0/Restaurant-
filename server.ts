import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Server-side Gemini client (API key stays strictly on the server)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const brandContextSchema = z.object({
  restaurantId: z.string().max(128),
  name: z.string().max(120),
  cuisineType: z.string().max(100),
  city: z.string().max(80).default('Tokyo'),
  country: z.string().max(80).default('Japan'),
  address: z.string().max(300).optional().default(''),
  openingHours: z.string().max(240).optional().default(''),
  phone: z.string().max(40).optional().default(''),
  description: z.string().max(1200).optional().default(''),
  brandPersonality: z.string().max(60).optional().default('contemporary'),
  designPreference: z.string().max(60).optional().default('modern'),
  primaryColor: z.string().max(20).optional().default('#1E40AF'),
  menuItems: z
    .array(
      z.object({
        name: z.string().max(120),
        price: z.number(),
        currency: z.string().max(10).default('JPY'),
        description: z.string().max(400).optional().default(''),
      })
    )
    .max(60)
    .optional()
    .default([]),
});

function formatBrandSystemPrompt(
  brand: z.infer<typeof brandContextSchema>,
  language: string
): string {
  const langMap: Record<string, string> = {
    en: 'English',
    ja: 'Japanese (natural, polite hospitality register for customers in Japan)',
    ne: 'Nepali (warm, inviting, natural Devanagari script)',
    hi: 'Hindi (clear, appetizing Devanagari script)',
  };
  const targetLang = langMap[language] || 'English';
  const menuList =
    brand.menuItems.length > 0
      ? brand.menuItems
          .map((m) => `- ${m.name}: ${m.currency === 'JPY' ? '¥' : m.currency + ' '}${m.price}${m.description ? ` (${m.description})` : ''}`)
          .join('\n')
      : '(No menu items saved yet — DO NOT invent any dish prices.)';

  return `You are the dedicated AI Marketing Director for "${brand.name}" (Tenant ID: ${brand.restaurantId}).
Cuisine: ${brand.cuisineType}
Location: ${brand.city}, ${brand.country}
Address: ${brand.address || '(Not provided — never invent an address)'}
Opening Hours: ${brand.openingHours || '(Not provided — never invent opening hours)'}
Phone: ${brand.phone || '(Not provided)'}
Brand Personality: ${brand.brandPersonality}, Design Preference: ${brand.designPreference}
Brand Description: ${brand.description || 'Authentic dining experience.'}
Verified Menu Items & Prices:
${menuList}

STRICT TRUTHFULNESS RULES:
1. NEVER invent discounts, percentages, promo codes, dates, prices, opening hours, or addresses that are not explicitly present above or in the user's prompt.
2. If a user asks for a discount or price that isn't provided, omit the fabricated number and include a short warning asking the owner to confirm the missing detail.
3. Always write marketing output in ${targetLang}.
4. Keep copy refined, commercial, appetizing, and free of cliché buzzwords.`;
}

async function runStructuredJson<T>(
  systemInstruction: string,
  prompt: string,
  schema: Record<string, unknown>
): Promise<T> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: systemInstruction,
    input: prompt,
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });
  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('EMPTY_MODEL_RESPONSE');
  }
  return JSON.parse(text) as T;
}

// Health & integration status (never exposes secret values)
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.get('/api/integrations/status', (_req, res) => {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
  const metaConfigured = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  res.json({
    gemini: {
      configured: geminiConfigured,
      label: 'Gemini AI Marketing Engine',
    },
    meta: {
      configured: metaConfigured,
      label: 'Meta Graph API (Instagram & Facebook)',
      redirectUriConfigured: Boolean(process.env.META_REDIRECT_URI),
    },
    stripe: {
      configured: stripeConfigured,
      label: 'Stripe Billing (Japan & International)',
    },
  });
});

// Social Media OAuth Init (honest configuration check; never fakes connection)
const socialInitSchema = z.object({
  platform: z.enum(['instagram', 'facebook']),
  restaurantId: z.string().min(1).max(128),
});

app.post('/api/social/connect/init', (req, res) => {
  const parsed = socialInitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request parameters.' });
  }
  const { platform, restaurantId } = parsed.data;
  const metaAppId = process.env.META_APP_ID;
  const metaSecret = process.env.META_APP_SECRET;
  const redirectUri =
    process.env.META_REDIRECT_URI ||
    (process.env.APP_URL ? `${process.env.APP_URL.replace(/\/$/, '')}/api/social/callback` : '');

  if (!metaAppId || !metaSecret || !redirectUri) {
    return res.status(503).json({
      configured: false,
      platform,
      message:
        'Meta OAuth is not configured on this server yet. Add META_APP_ID, META_APP_SECRET, and META_REDIRECT_URI in Settings > Secrets to enable live Instagram Business and Facebook Page connections.',
      requiredEnvVars: ['META_APP_ID', 'META_APP_SECRET', 'META_REDIRECT_URI'],
    });
  }

  const scopes =
    platform === 'instagram'
      ? 'instagram_basic,instagram_content_publish,pages_show_list,pages_read_engagement'
      : 'pages_show_list,pages_manage_posts,pages_read_engagement';

  const authUrl = new URL('https://www.facebook.com/v20.0/dialog/oauth');
  authUrl.searchParams.set('client_id', metaAppId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', scopes);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('state', `${platform}:${restaurantId}`);

  return res.json({
    configured: true,
    platform,
    authUrl: authUrl.toString(),
  });
});

// Billing configuration preview (never charges without real Stripe)
app.post('/api/billing/checkout-preview', (req, res) => {
  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);
  const plan = typeof req.body?.plan === 'string' ? req.body.plan : 'starter';
  if (!stripeConfigured) {
    return res.status(503).json({
      configured: false,
      plan,
      message:
        'Live payment collection is paused until Stripe is configured (STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET). No card was charged.',
    });
  }
  return res.json({
    configured: true,
    plan,
    message: 'Stripe environment is detected. Complete webhook verification before enabling live production charges.',
  });
});

// AI: Poster copy & layout JSON
const posterRequestSchema = z.object({
  brand: brandContextSchema,
  prompt: z.string().min(3).max(800),
  format: z.enum(['ig_square', 'ig_portrait', 'ig_story', 'fb_post', 'fb_cover', 'a4_flyer', 'digital_ad']),
  language: z.enum(['en', 'ja', 'ne', 'hi']).default('en'),
  selectedDish: z.string().max(120).optional(),
});

app.post('/api/ai/poster-copy', async (req, res) => {
  const parsed = posterRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid poster generation input.', details: parsed.error.flatten() });
  }
  const { brand, prompt, format, language, selectedDish } = parsed.data;
  try {
    const data = await runStructuredJson<{
      headline: string;
      subheadline: string;
      offerText: string;
      ctaText: string;
      caption: string;
      hashtags: string;
      suggestedLayout: string;
      warnings: string[];
    }>(
      formatBrandSystemPrompt(brand, language),
      `Create structured poster copy for format "${format}"${selectedDish ? ` featuring "${selectedDish}"` : ''}.
Owner request: "${prompt}"
Return concise poster headline (max 8 words), short subheadline (max 16 words), offerText (ONLY if explicitly stated or matching a verified menu item price, otherwise empty string), ctaText (max 4 words), social media caption, hashtags (space-separated), suggestedLayout (one of: full-bleed, editorial-split, framed-card, minimal-top, bold-bottom), and warnings array for any missing essential promo details (like discount %, dates, or price).`,
      {
        type: 'object',
        properties: {
          headline: { type: 'string' },
          subheadline: { type: 'string' },
          offerText: { type: 'string' },
          ctaText: { type: 'string' },
          caption: { type: 'string' },
          hashtags: { type: 'string' },
          suggestedLayout: { type: 'string' },
          warnings: { type: 'array', items: { type: 'string' } },
        },
        required: ['headline', 'subheadline', 'offerText', 'ctaText', 'caption', 'hashtags', 'suggestedLayout', 'warnings'],
      }
    );
    res.json({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Generation failed';
    if (msg === 'GEMINI_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    res.status(502).json({ error: `AI generation error: ${msg}` });
  }
});

// AI: Caption Generator
const captionRequestSchema = z.object({
  brand: brandContextSchema,
  prompt: z.string().min(3).max(800),
  platform: z.enum(['instagram', 'facebook', 'announcement', 'story']),
  language: z.enum(['en', 'ja', 'ne', 'hi']).default('en'),
  tone: z.enum(['warm', 'refined', 'direct', 'festive']).default('warm'),
});

app.post('/api/ai/caption', async (req, res) => {
  const parsed = captionRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid caption request.' });
  }
  const { brand, prompt, platform, language, tone } = parsed.data;
  try {
    const data = await runStructuredJson<{
      variants: { title: string; caption: string; cta: string; hashtags: string }[];
      warnings: string[];
    }>(
      formatBrandSystemPrompt(brand, language),
      `Generate 3 distinct ${platform} caption variations with a ${tone} tone for: "${prompt}". Do not invent prices or discounts.`,
      {
        type: 'object',
        properties: {
          variants: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                caption: { type: 'string' },
                cta: { type: 'string' },
                hashtags: { type: 'string' },
              },
              required: ['title', 'caption', 'cta', 'hashtags'],
            },
          },
          warnings: { type: 'array', items: { type: 'string' } },
        },
        required: ['variants', 'warnings'],
      }
    );
    res.json({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Generation failed';
    if (msg === 'GEMINI_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    res.status(502).json({ error: `AI caption error: ${msg}` });
  }
});

// AI: Campaign Generator
const campaignRequestSchema = z.object({
  brand: brandContextSchema,
  campaignType: z.string().min(2).max(100),
  goal: z.string().min(3).max(600),
  language: z.enum(['en', 'ja', 'ne', 'hi']).default('en'),
  postCount: z.number().int().min(2).max(12).default(5),
});

app.post('/api/ai/campaign', async (req, res) => {
  const parsed = campaignRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid campaign request.' });
  }
  const { brand, campaignType, goal, language, postCount } = parsed.data;
  try {
    const data = await runStructuredJson<{
      campaignName: string;
      summary: string;
      posts: { dayOffset: number; title: string; platform: string; hook: string; caption: string; cta: string }[];
      warnings: string[];
    }>(
      formatBrandSystemPrompt(brand, language),
      `Design a ${postCount}-post "${campaignType}" marketing campaign. Goal: "${goal}". Keep copy realistic and never invent discounts or unverified prices.`,
      {
        type: 'object',
        properties: {
          campaignName: { type: 'string' },
          summary: { type: 'string' },
          posts: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dayOffset: { type: 'integer' },
                title: { type: 'string' },
                platform: { type: 'string' },
                hook: { type: 'string' },
                caption: { type: 'string' },
                cta: { type: 'string' },
              },
              required: ['dayOffset', 'title', 'platform', 'hook', 'caption', 'cta'],
            },
          },
          warnings: { type: 'array', items: { type: 'string' } },
        },
        required: ['campaignName', 'summary', 'posts', 'warnings'],
      }
    );
    res.json({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Generation failed';
    if (msg === 'GEMINI_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    res.status(502).json({ error: `AI campaign error: ${msg}` });
  }
});

// AI: Monthly Content Calendar Generator
const calendarRequestSchema = z.object({
  brand: brandContextSchema,
  month: z.string().regex(/^\d{4}-\d{2}$/),
  language: z.enum(['en', 'ja', 'ne', 'hi']).default('en'),
  includeJapanHolidays: z.boolean().default(true),
  includeNepaliFestivals: z.boolean().default(true),
  includeIndianFestivals: z.boolean().default(false),
  focusNote: z.string().max(400).optional().default(''),
});

app.post('/api/ai/calendar', async (req, res) => {
  const parsed = calendarRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid calendar request.' });
  }
  const { brand, month, language, includeJapanHolidays, includeNepaliFestivals, includeIndianFestivals, focusNote } = parsed.data;
  const prefs = [
    includeJapanHolidays ? 'Japanese national holidays / seasonal moments' : null,
    includeNepaliFestivals ? 'Nepali festivals (only when relevant to the month)' : null,
    includeIndianFestivals ? 'Indian festivals (only when relevant to the month)' : null,
  ]
    .filter(Boolean)
    .join(', ');

  try {
    const data = await runStructuredJson<{
      monthSummary: string;
      entries: {
        day: number;
        title: string;
        pillar: string;
        platform: string;
        occasion: string;
        captionDraft: string;
      }[];
    }>(
      formatBrandSystemPrompt(brand, language),
      `Generate a balanced monthly social media content plan with 12 posts spread across month ${month} (days 1 to 28).
Consider these opt-in cultural preferences: ${prefs || 'General dining calendar only'}.
Focus note: "${focusNote || 'Balanced mix of signature dishes, story, engagement, and weekend hospitality.'}".
platform must be one of: instagram, facebook, both. Never invent discounts or unverified prices.`,
      {
        type: 'object',
        properties: {
          monthSummary: { type: 'string' },
          entries: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                day: { type: 'integer' },
                title: { type: 'string' },
                pillar: { type: 'string' },
                platform: { type: 'string' },
                occasion: { type: 'string' },
                captionDraft: { type: 'string' },
              },
              required: ['day', 'title', 'pillar', 'platform', 'occasion', 'captionDraft'],
            },
          },
        },
        required: ['monthSummary', 'entries'],
      }
    );
    res.json({ ok: true, data });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Generation failed';
    if (msg === 'GEMINI_NOT_CONFIGURED') {
      return res.status(503).json({
        error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    res.status(502).json({ error: `AI calendar error: ${msg}` });
  }
});

// AI: Multilingual Chat Assistant
const chatRequestSchema = z.object({
  brand: brandContextSchema,
  language: z.enum(['en', 'ja', 'ne', 'hi']).default('en'),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .min(1)
    .max(20),
});

app.post('/api/ai/chat', async (req, res) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid chat request.' });
  }
  const { brand, language, messages } = parsed.data;
  const ai = getGeminiClient();
  if (!ai) {
    return res.status(503).json({
      error: 'Gemini API key is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets.',
    });
  }

  try {
    const conversationText = messages
      .map((m) => `${m.role === 'user' ? 'Owner' : 'Marketing Director'}: ${m.content}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `${formatBrandSystemPrompt(brand, language)}\nRespond concisely with actionable marketing copy, ideas, or structured guidance tailored directly to this restaurant.`,
      input: conversationText,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'The assistant returned an empty response.' });
    }
    res.json({ ok: true, reply });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Assistant error';
    res.status(502).json({ error: `AI assistant error: ${msg}` });
  }
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tablecraft server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
