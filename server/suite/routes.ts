import express from 'express';
import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  suiteDb,
  withTransaction,
  sanitizeFtsQuery,
  seedStarterWorkspaceForUser,
} from './db.ts';
import {
  type SuiteAuthenticatedRequest,
  createSuiteToken,
  hashPassword,
  verifyPassword,
  requireSuiteAuth,
  getUserById,
} from './auth.ts';

export const suiteRouter = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 45000,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseGeminiError(err: any): { status: number; message: string; isTransient: boolean } {
  const rawMsg = String(err?.message || '');
  let status = Number(err?.status || err?.code || 0);
  let cleanMessage = rawMsg || 'AI service request failed.';

  if (rawMsg.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMsg);
      const inner = parsed?.error || parsed;
      if (inner?.code && !status) status = Number(inner.code);
      if (inner?.message) cleanMessage = String(inner.message);
    } catch {
      // Keep raw message if not JSON
    }
  }

  if (cleanMessage.includes('not configured')) {
    return { status: 503, message: cleanMessage, isTransient: false };
  }

  const lower = cleanMessage.toLowerCase();
  const is503 = status === 503 || lower.includes('high demand') || lower.includes('unavailable');
  const is504 = status === 504 || lower.includes('deadline');
  const is429 = status === 429 || lower.includes('quota') || lower.includes('rate limit') || lower.includes('resource_exhausted');

  if (is503) {
    return {
      status: 503,
      message: 'AI service is temporarily experiencing high demand. Please retry in a few seconds.',
      isTransient: true,
    };
  }
  if (is504) {
    return {
      status: 504,
      message: 'AI request timed out while generating response. Please retry.',
      isTransient: true,
    };
  }
  if (is429) {
    return {
      status: 429,
      message: 'AI rate limit temporarily reached. Please wait a moment and try again.',
      isTransient: true,
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: cleanMessage,
    isTransient: false,
  };
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxRetries = 1
) {
  let lastError: any;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const requestParams =
        attempt === 0
          ? params
          : {
              ...params,
              model: 'gemini-3.5-flash-lite',
              config: {
                ...(params.config || {}),
                thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              },
            };
      return await ai.models.generateContent(requestParams);
    } catch (err: any) {
      lastError = err;
      const parsed = parseGeminiError(err);
      if (!parsed.isTransient || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  }
  throw lastError;
}

function sanitizeHeaderValue(val: string): string {
  return String(val || '').replace(/[\r\n]+/g, ' ').trim();
}

function encodeMimeEmail(params: { to: string; subject: string; body: string }): string {
  const to = sanitizeHeaderValue(params.to);
  const subject = sanitizeHeaderValue(params.subject);
  const mime = [
    `To: ${to}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject, 'utf8').toString('base64')}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    Buffer.from(params.body, 'utf8').toString('base64'),
  ].join('\r\n');

  return Buffer.from(mime, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

const PRESET_PHOTO_KEYWORDS: Array<{ id: string; title: string; keywords: string[] }> = [
  { id: 'preset-sigiriya', title: 'Sigiriya Lion Rock Fortress', keywords: ['sigiriya', 'dambulla', 'cultural', 'polonnaruwa', 'anuradhapura', 'habarana', 'minneriya'] },
  { id: 'preset-kandy', title: 'Kandy Lake & Sacred Temple', keywords: ['kandy', 'matale', 'peradeniya', 'tooth', 'temple', 'knuckles'] },
  { id: 'preset-ella', title: 'Ella Nine Arches & Tea Valleys', keywords: ['ella', 'nuwara', 'tea', 'haputale', 'rail', 'train', 'highland', 'horton'] },
  { id: 'preset-yala', title: 'Yala National Park Safari', keywords: ['yala', 'safari', 'udawalawe', 'wilpattu', 'leopard', 'wildlife', 'tissamaharama'] },
  { id: 'preset-galle', title: 'Galle Fort Ramparts & Lighthouse', keywords: ['galle', 'fort', 'unawatuna', 'bentota', 'koggala', 'colombo', 'heritage'] },
  { id: 'preset-mirissa', title: 'Mirissa Crescent Bay', keywords: ['mirissa', 'weligama', 'tangalle', 'beach', 'coast', 'whale', 'trincomalee', 'pasikudah'] },
];

function matchPhotoForDestination(destination: string, dayIndex: number): { photoId: string; photoTitle: string } {
  const lower = (destination || '').toLowerCase();
  for (const preset of PRESET_PHOTO_KEYWORDS) {
    if (preset.keywords.some((kw) => lower.includes(kw))) {
      return { photoId: preset.id, photoTitle: preset.title };
    }
  }
  const fallback = PRESET_PHOTO_KEYWORDS[dayIndex % PRESET_PHOTO_KEYWORDS.length];
  return { photoId: fallback.id, photoTitle: fallback.title };
}

// ============================================================================
// 1. AUTHENTICATION (Email/Password + Instant Guest + Upgrade Guest -> Email)
// ============================================================================

suiteRouter.post('/auth/register', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || '').trim() || email.split('@')[0];

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const existing = suiteDb.prepare('SELECT id FROM suite_users WHERE email = ?').get(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const userId = `usr_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    suiteDb
      .prepare(
        `INSERT INTO suite_users (id, email, password_hash, display_name, is_guest, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, ?, ?)`
      )
      .run(userId, email, passwordHash, displayName, now, now);

    seedStarterWorkspaceForUser(userId, displayName);

    const token = createSuiteToken(userId);
    const user = getUserById(userId);
    return res.status(201).json({ token, user });
  } catch (err: any) {
    console.error('Suite register error:', err);
    return res.status(500).json({ error: 'Failed to register account.' });
  }
});

suiteRouter.post('/auth/login', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!EMAIL_RE.test(email) || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const row = suiteDb
      .prepare('SELECT id, password_hash, is_guest FROM suite_users WHERE email = ?')
      .get(email) as { id: string; password_hash: string | null; is_guest: number } | undefined;

    if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = createSuiteToken(row.id);
    const user = getUserById(row.id);
    return res.json({ token, user });
  } catch (err: any) {
    console.error('Suite login error:', err);
    return res.status(500).json({ error: 'Authentication failed.' });
  }
});

suiteRouter.post('/auth/guest', (_req, res) => {
  try {
    const userId = `gst_${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const displayName = 'Guest Explorer';

    suiteDb
      .prepare(
        `INSERT INTO suite_users (id, email, password_hash, display_name, is_guest, created_at, updated_at)
         VALUES (?, NULL, NULL, ?, 1, ?, ?)`
      )
      .run(userId, displayName, now, now);

    seedStarterWorkspaceForUser(userId, displayName);

    const token = createSuiteToken(userId);
    const user = getUserById(userId);
    return res.status(201).json({ token, user });
  } catch (err: any) {
    console.error('Suite guest error:', err);
    return res.status(500).json({ error: 'Failed to create guest session.' });
  }
});

suiteRouter.post('/auth/upgrade', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const currentUser = req.suiteUser!;
    if (!currentUser.isGuest) {
      return res.status(400).json({ error: 'This account is already registered.' });
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.displayName || '').trim() || email.split('@')[0];

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const duplicate = suiteDb
      .prepare('SELECT id FROM suite_users WHERE email = ? AND id != ?')
      .get(email, currentUser.id);
    if (duplicate) {
      return res.status(409).json({ error: 'That email address is already registered to another account.' });
    }

    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    suiteDb
      .prepare(
        `UPDATE suite_users
         SET email = ?, password_hash = ?, display_name = ?, is_guest = 0, updated_at = ?
         WHERE id = ? AND is_guest = 1`
      )
      .run(email, passwordHash, displayName, now, currentUser.id);

    const token = createSuiteToken(currentUser.id);
    const updatedUser = getUserById(currentUser.id);
    return res.json({ token, user: updatedUser });
  } catch (err: any) {
    console.error('Suite upgrade error:', err);
    return res.status(500).json({ error: 'Failed to upgrade guest account.' });
  }
});

suiteRouter.get('/auth/me', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  return res.json({ user: req.suiteUser });
});

// ============================================================================
// 2. ITINERARIES (CRUD + JSON Import, Strictly Scoped to req.suiteUser.id)
// ============================================================================

suiteRouter.get('/itineraries', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const rows = suiteDb
      .prepare(
        `SELECT id, data_json, pinned_offline, updated_at, created_at
         FROM suite_itineraries
         WHERE user_id = ?
         ORDER BY updated_at DESC`
      )
      .all(req.suiteUser!.id) as Array<{
      id: string;
      data_json: string;
      pinned_offline: number;
      updated_at: string;
      created_at: string;
    }>;

    const itineraries = rows.map((row) => {
      const parsed = JSON.parse(row.data_json);
      return {
        ...parsed,
        id: row.id,
        pinnedOffline: Boolean(row.pinned_offline),
        updatedAt: row.updated_at,
        createdAt: row.created_at,
      };
    });

    return res.json({ itineraries });
  } catch (err: any) {
    console.error('List itineraries error:', err);
    return res.status(500).json({ error: 'Failed to load itineraries.' });
  }
});

suiteRouter.post('/itineraries', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const body = req.body || {};
    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `itin_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const title = String(body.title || 'Untitled Circuit').trim();
    const referenceCode = String(body.referenceCode || `HT-${Math.floor(1000 + Math.random() * 9000)}`).trim();
    const clientName = String(body.clientName || 'Valued Guest').trim();
    const clientEmail = String(body.clientEmail || '').trim();
    const pax = Math.max(1, Number(body.pax) || 2);
    const startDate = String(body.startDate || '').trim();
    const endDate = String(body.endDate || '').trim();
    const currency = String(body.currency || 'USD').trim().toUpperCase();
    const taxRate = Math.max(0, Number(body.taxRate ?? 15));
    const status = String(body.status || 'draft').trim();
    const pinnedOffline = body.pinnedOffline ? 1 : 0;

    const payload = {
      ...body,
      id,
      title,
      referenceCode,
      clientName,
      clientEmail,
      pax,
      startDate,
      endDate,
      currency,
      taxRate,
      status,
      days: Array.isArray(body.days) ? body.days : [],
      inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
      routeStops: Array.isArray(body.routeStops) ? body.routeStops : [],
      invoiceLineItems: Array.isArray(body.invoiceLineItems) ? body.invoiceLineItems : [],
      pinnedOffline: Boolean(pinnedOffline),
      updatedAt: now,
      createdAt: body.createdAt || now,
    };

    suiteDb
      .prepare(
        `INSERT INTO suite_itineraries
         (id, user_id, title, reference_code, client_name, client_email, pax, start_date, end_date, currency, tax_rate, status, data_json, pinned_offline, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        req.suiteUser!.id,
        title,
        referenceCode,
        clientName,
        clientEmail,
        pax,
        startDate,
        endDate,
        currency,
        taxRate,
        status,
        JSON.stringify(payload),
        pinnedOffline,
        now,
        payload.createdAt
      );

    return res.status(201).json({ itinerary: payload });
  } catch (err: any) {
    console.error('Create itinerary error:', err);
    return res.status(500).json({ error: 'Failed to save itinerary.' });
  }
});

suiteRouter.put('/itineraries/:id', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const id = req.params.id;
    const existing = suiteDb
      .prepare('SELECT id, created_at FROM suite_itineraries WHERE id = ? AND user_id = ?')
      .get(id, req.suiteUser!.id) as { id: string; created_at: string } | undefined;

    if (!existing) {
      return res.status(404).json({ error: 'Itinerary not found.' });
    }

    const body = req.body || {};
    const now = new Date().toISOString();
    const title = String(body.title || 'Untitled Circuit').trim();
    const referenceCode = String(body.referenceCode || 'HT-CIR').trim();
    const clientName = String(body.clientName || 'Valued Guest').trim();
    const clientEmail = String(body.clientEmail || '').trim();
    const pax = Math.max(1, Number(body.pax) || 2);
    const startDate = String(body.startDate || '').trim();
    const endDate = String(body.endDate || '').trim();
    const currency = String(body.currency || 'USD').trim().toUpperCase();
    const taxRate = Math.max(0, Number(body.taxRate ?? 15));
    const status = String(body.status || 'draft').trim();
    const pinnedOffline = body.pinnedOffline ? 1 : 0;

    const payload = {
      ...body,
      id,
      title,
      referenceCode,
      clientName,
      clientEmail,
      pax,
      startDate,
      endDate,
      currency,
      taxRate,
      status,
      days: Array.isArray(body.days) ? body.days : [],
      inclusions: Array.isArray(body.inclusions) ? body.inclusions : [],
      exclusions: Array.isArray(body.exclusions) ? body.exclusions : [],
      routeStops: Array.isArray(body.routeStops) ? body.routeStops : [],
      invoiceLineItems: Array.isArray(body.invoiceLineItems) ? body.invoiceLineItems : [],
      pinnedOffline: Boolean(pinnedOffline),
      updatedAt: now,
      createdAt: existing.created_at,
    };

    suiteDb
      .prepare(
        `UPDATE suite_itineraries
         SET title = ?, reference_code = ?, client_name = ?, client_email = ?, pax = ?, start_date = ?, end_date = ?, currency = ?, tax_rate = ?, status = ?, data_json = ?, pinned_offline = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      )
      .run(
        title,
        referenceCode,
        clientName,
        clientEmail,
        pax,
        startDate,
        endDate,
        currency,
        taxRate,
        status,
        JSON.stringify(payload),
        pinnedOffline,
        now,
        id,
        req.suiteUser!.id
      );

    return res.json({ itinerary: payload });
  } catch (err: any) {
    console.error('Update itinerary error:', err);
    return res.status(500).json({ error: 'Failed to update itinerary.' });
  }
});

suiteRouter.delete('/itineraries/:id', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const result = suiteDb
      .prepare('DELETE FROM suite_itineraries WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.suiteUser!.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Itinerary not found.' });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch (err: any) {
    console.error('Delete itinerary error:', err);
    return res.status(500).json({ error: 'Failed to delete itinerary.' });
  }
});

suiteRouter.post('/itineraries/import', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const raw = req.body?.itinerary ?? req.body;
    if (!raw || typeof raw !== 'object' || !raw.title || !Array.isArray(raw.days)) {
      return res.status(400).json({
        error: 'Invalid itinerary JSON format. Expected object with "title" and "days" array.',
      });
    }

    const newId = `itin_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const referenceCode = String(raw.referenceCode || `HT-IMP-${Math.floor(1000 + Math.random() * 9000)}`);
    const payload = {
      ...raw,
      id: newId,
      referenceCode,
      clientName: String(raw.clientName || 'Imported Client'),
      clientEmail: String(raw.clientEmail || ''),
      pax: Math.max(1, Number(raw.pax) || 2),
      currency: String(raw.currency || 'USD').toUpperCase(),
      taxRate: Math.max(0, Number(raw.taxRate ?? 15)),
      status: String(raw.status || 'draft'),
      days: raw.days.map((d: any, i: number) => ({
        dayNumber: Number(d.dayNumber) || i + 1,
        date: String(d.date || ''),
        destination: String(d.destination || 'Sri Lanka'),
        title: String(d.title || `Day ${i + 1}`),
        morning: String(d.morning || ''),
        afternoon: String(d.afternoon || ''),
        evening: String(d.evening || ''),
        accommodation: String(d.accommodation || ''),
        hotelEmail: String(d.hotelEmail || ''),
        meals: String(d.meals || 'Breakfast'),
        transport: String(d.transport || ''),
        estimatedCost: Number(d.estimatedCost) || 0,
        photoId: d.photoId || matchPhotoForDestination(String(d.destination || ''), i).photoId,
        photoTitle: d.photoTitle || matchPhotoForDestination(String(d.destination || ''), i).photoTitle,
      })),
      inclusions: Array.isArray(raw.inclusions) ? raw.inclusions : [],
      exclusions: Array.isArray(raw.exclusions) ? raw.exclusions : [],
      routeStops: Array.isArray(raw.routeStops) ? raw.routeStops : [],
      invoiceLineItems: Array.isArray(raw.invoiceLineItems) ? raw.invoiceLineItems : [],
      pinnedOffline: true,
      createdAt: now,
      updatedAt: now,
    };

    suiteDb
      .prepare(
        `INSERT INTO suite_itineraries
         (id, user_id, title, reference_code, client_name, client_email, pax, start_date, end_date, currency, tax_rate, status, data_json, pinned_offline, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        newId,
        req.suiteUser!.id,
        payload.title,
        payload.referenceCode,
        payload.clientName,
        payload.clientEmail,
        payload.pax,
        String(payload.startDate || ''),
        String(payload.endDate || ''),
        payload.currency,
        payload.taxRate,
        payload.status,
        JSON.stringify(payload),
        now,
        now
      );

    return res.status(201).json({ itinerary: payload });
  } catch (err: any) {
    console.error('Import itinerary error:', err);
    return res.status(500).json({ error: 'Failed to import itinerary JSON.' });
  }
});

// ============================================================================
// 3. USER-UPLOADED GALLERY PHOTOS (Paired with Frontend Curated Presets)
// ============================================================================

suiteRouter.get('/gallery', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const photos = suiteDb
      .prepare(
        `SELECT id, destination, title, caption, image_url AS imageUrl, tags, created_at AS createdAt
         FROM suite_gallery_photos
         WHERE user_id = ?
         ORDER BY created_at DESC`
      )
      .all(req.suiteUser!.id);

    return res.json({ photos });
  } catch (err: any) {
    console.error('Gallery list error:', err);
    return res.status(500).json({ error: 'Failed to load custom photo gallery.' });
  }
});

suiteRouter.post('/gallery', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const destination = String(req.body?.destination || '').trim();
    const title = String(req.body?.title || '').trim();
    const caption = String(req.body?.caption || '').trim();
    const imageUrl = String(req.body?.imageUrl || '').trim();
    const tags = String(req.body?.tags || '').trim();

    if (!destination || !title || !imageUrl) {
      return res.status(400).json({ error: 'Destination, title, and image data are required.' });
    }
    if (!imageUrl.startsWith('data:image/') && !imageUrl.startsWith('https://')) {
      return res.status(400).json({ error: 'Image must be a valid uploaded image or HTTPS URL.' });
    }

    const id = `photo_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    suiteDb
      .prepare(
        `INSERT INTO suite_gallery_photos (id, user_id, destination, title, caption, image_url, tags, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, req.suiteUser!.id, destination, title, caption, imageUrl, tags, now);

    return res.status(201).json({
      photo: { id, destination, title, caption, imageUrl, tags, createdAt: now, isCustom: true },
    });
  } catch (err: any) {
    console.error('Gallery upload error:', err);
    return res.status(500).json({ error: 'Failed to save gallery photo.' });
  }
});

suiteRouter.delete('/gallery/:id', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const result = suiteDb
      .prepare('DELETE FROM suite_gallery_photos WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.suiteUser!.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Photo not found.' });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch (err: any) {
    console.error('Gallery delete error:', err);
    return res.status(500).json({ error: 'Failed to delete photo.' });
  }
});

// ============================================================================
// 4. SERVER-SIDE AI ITINERARY GENERATOR & LIVE HOTEL RATE LOOKUPS
// ============================================================================

suiteRouter.post('/ai/generate-itinerary', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const {
      brief = '',
      daysCount = 5,
      pax = 2,
      budgetTier = 'Luxury Boutique',
      travelStyle = 'Cultural, Wildlife & Scenic Coast',
      currency = 'USD',
      startDate = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      clientName = 'Valued Guest',
    } = req.body || {};

    if (!String(brief).trim()) {
      return res.status(400).json({ error: 'Please enter a trip brief or plain-text description.' });
    }

    const ai = getGeminiClient();
    const clampedDays = Math.min(14, Math.max(1, Number(daysCount) || 5));

    // Include user's custom gallery titles so AI can reference destination themes
    const customPhotos = suiteDb
      .prepare('SELECT id, destination, title FROM suite_gallery_photos WHERE user_id = ?')
      .all(req.suiteUser!.id) as Array<{ id: string; destination: string; title: string }>;

    const prompt = `You are the Chief Tour Architect for Hansana Tours And Travels PVT LTD (Sri Lanka & Regional Luxury Circuits).
Generate a complete, operationally realistic ${clampedDays}-day travel circuit from this client brief and preferences:

Client Brief: "${String(brief).trim()}"
Client Name: ${clientName}
Travelers (Pax): ${pax}
Start Date: ${startDate}
Budget Tier: ${budgetTier}
Style & Pace: ${travelStyle}
Preferred Currency: ${currency}

Return strictly valid JSON matching the schema with:
- Realistic daily driving legs, times, curated 4-star/5-star hotels, meal plans (BB/HB/FB/AI), and realistic per-day cost estimates in ${currency}.
- Route stops with approximate latitude/longitude coordinates for the circuit map.
- Itemized Commercial Tax Invoice line items totaling the circuit package value.`;

    const response = await generateContentWithRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            overview: { type: Type.STRING },
            vehicleType: { type: Type.STRING },
            guideName: { type: Type.STRING },
            inclusions: { type: Type.ARRAY, items: { type: Type.STRING } },
            exclusions: { type: Type.ARRAY, items: { type: Type.STRING } },
            invoiceNotes: { type: Type.STRING },
            routeStops: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  name: { type: Type.STRING },
                  lat: { type: Type.NUMBER },
                  lng: { type: Type.NUMBER },
                  day: { type: Type.NUMBER },
                },
                required: ['code', 'name', 'lat', 'lng', 'day'],
              },
            },
            days: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayNumber: { type: Type.NUMBER },
                  destination: { type: Type.STRING },
                  title: { type: Type.STRING },
                  morning: { type: Type.STRING },
                  afternoon: { type: Type.STRING },
                  evening: { type: Type.STRING },
                  accommodation: { type: Type.STRING },
                  hotelEmail: { type: Type.STRING },
                  meals: { type: Type.STRING },
                  transport: { type: Type.STRING },
                  estimatedCost: { type: Type.NUMBER },
                },
                required: ['dayNumber', 'destination', 'title', 'morning', 'afternoon', 'evening', 'accommodation', 'meals', 'transport', 'estimatedCost'],
              },
            },
            invoiceLineItems: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  description: { type: Type.STRING },
                  quantity: { type: Type.NUMBER },
                  unitPrice: { type: Type.NUMBER },
                },
                required: ['description', 'quantity', 'unitPrice'],
              },
            },
          },
          required: ['title', 'overview', 'days', 'inclusions', 'exclusions', 'routeStops', 'invoiceLineItems'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    if (!parsed.title || !Array.isArray(parsed.days) || parsed.days.length === 0) {
      return res.status(502).json({ error: 'AI returned an incomplete itinerary payload. Please retry.' });
    }

    const startMs = Date.parse(startDate) || Date.now();
    const enrichedDays = parsed.days.map((d: any, idx: number) => {
      const destLower = String(d.destination || '').toLowerCase();
      const customMatch = customPhotos.find(
        (cp) =>
          destLower.includes(cp.destination.toLowerCase()) ||
          cp.destination.toLowerCase().includes(destLower)
      );
      const photoMatch = customMatch
        ? { photoId: customMatch.id, photoTitle: customMatch.title }
        : matchPhotoForDestination(String(d.destination || ''), idx);

      return {
        ...d,
        dayNumber: idx + 1,
        date: new Date(startMs + idx * 86400000).toISOString().split('T')[0],
        hotelEmail: d.hotelEmail || `reservations@${String(d.accommodation || 'hotel').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18)}.example.com`,
        photoId: photoMatch.photoId,
        photoTitle: photoMatch.photoTitle,
      };
    });

    const endDate =
      enrichedDays[enrichedDays.length - 1]?.date ||
      new Date(startMs + (enrichedDays.length - 1) * 86400000).toISOString().split('T')[0];

    const now = new Date().toISOString();
    const newId = `itin_${crypto.randomUUID().slice(0, 8)}`;
    const itinerary = {
      id: newId,
      title: parsed.title,
      referenceCode: `HT-AI-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName,
      clientEmail: '',
      pax: Math.max(1, Number(pax) || 2),
      startDate,
      endDate,
      currency: String(currency).toUpperCase(),
      taxRate: 15,
      status: 'draft',
      overview: parsed.overview,
      vehicleType: parsed.vehicleType || 'Private Luxury Touring Van with Chauffeur-Guide',
      guideName: parsed.guideName || 'SLTDA Licensed National Chauffeur-Guide',
      inclusions: parsed.inclusions || [],
      exclusions: parsed.exclusions || [],
      routeStops: parsed.routeStops || [],
      days: enrichedDays,
      invoiceLineItems: parsed.invoiceLineItems || [],
      invoiceNotes:
        parsed.invoiceNotes ||
        'Commercial Tax Invoice generated by Hansana Tours And Travels PVT LTD. Rates valid for 14 days subject to hotel allotment confirmation.',
      pinnedOffline: true,
      createdAt: now,
      updatedAt: now,
    };

    suiteDb
      .prepare(
        `INSERT INTO suite_itineraries
         (id, user_id, title, reference_code, client_name, client_email, pax, start_date, end_date, currency, tax_rate, status, data_json, pinned_offline, updated_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(
        newId,
        req.suiteUser!.id,
        itinerary.title,
        itinerary.referenceCode,
        itinerary.clientName,
        itinerary.clientEmail,
        itinerary.pax,
        itinerary.startDate,
        itinerary.endDate,
        itinerary.currency,
        itinerary.taxRate,
        itinerary.status,
        JSON.stringify(itinerary),
        now,
        now
      );

    return res.status(201).json({ itinerary });
  } catch (err: any) {
    const parsed = parseGeminiError(err);
    if (parsed.isTransient || parsed.status === 503 || parsed.status === 504 || parsed.status === 429) {
      const {
        brief = '',
        daysCount = 5,
        pax = 2,
        budgetTier = 'Luxury Boutique',
        currency = 'USD',
        startDate = new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        clientName = 'Valued Guest',
      } = req.body || {};

      const clampedDays = Math.min(14, Math.max(1, Number(daysCount) || 5));
      const startMs = Date.parse(startDate) || Date.now();
      const defaultHubs = [
        { name: 'Sigiriya', code: 'SIG', lat: 7.957, lng: 80.7603, hotel: 'Water Garden Sigiriya' },
        { name: 'Kandy', code: 'KDY', lat: 7.2906, lng: 80.6337, hotel: 'Kings Pavilion Kandy' },
        { name: 'Ella', code: 'ELL', lat: 6.8667, lng: 81.0466, hotel: '98 Acres Resort & Spa' },
        { name: 'Yala', code: 'YAL', lat: 6.3716, lng: 81.5168, hotel: 'Wild Coast Tented Lodge' },
        { name: 'Galle', code: 'GAL', lat: 6.0535, lng: 80.221, hotel: 'Amangalla Galle Fort' },
        { name: 'Mirissa', code: 'MIR', lat: 5.9483, lng: 80.4716, hotel: 'Cape Weligama' },
      ];
      const days = Array.from({ length: clampedDays }, (_, idx) => {
        const hub = defaultHubs[idx % defaultHubs.length];
        const photoMatch = matchPhotoForDestination(hub.name, idx);
        return {
          dayNumber: idx + 1,
          date: new Date(startMs + idx * 86400000).toISOString().split('T')[0],
          destination: hub.name,
          title: `Day ${idx + 1}: ${hub.name} Private Discovery`,
          morning: `Private chauffeur-guided morning exploration of ${hub.name} highlights tailored to your ${budgetTier} pace.`,
          afternoon: `Curated cultural and scenic experiences around ${hub.name} with boutique dining recommendations.`,
          evening: `Leisurely check-in and curated Sri Lankan dining experience at ${hub.hotel}.`,
          accommodation: hub.hotel,
          hotelEmail: '',
          meals: 'Half Board (BB + Dinner)',
          transport: 'Private Luxury Touring Van with Chauffeur-Guide',
          estimatedCost: 420,
          photoId: photoMatch.photoId,
          photoTitle: photoMatch.photoTitle,
        };
      });

      const endDate = days[days.length - 1]?.date || startDate;
      const now = new Date().toISOString();
      const newId = `itin_${crypto.randomUUID().slice(0, 8)}`;
      const itinerary = {
        id: newId,
        title: `${clampedDays}-Day Sri Lanka Bespoke Circuit`,
        referenceCode: `HT-AI-${Math.floor(1000 + Math.random() * 9000)}`,
        clientName,
        clientEmail: '',
        pax: Math.max(1, Number(pax) || 2),
        startDate,
        endDate,
        currency: String(currency).toUpperCase(),
        taxRate: 15,
        status: 'draft',
        overview: String(brief).trim() || 'Private luxury chauffeur-guided circuit across Sri Lanka.',
        vehicleType: 'Private Luxury Touring Van with Chauffeur-Guide',
        guideName: 'SLTDA Licensed National Chauffeur-Guide',
        inclusions: ['Private A/C touring vehicle with chauffeur-guide', 'Boutique accommodations on Half Board', 'All highway tolls and parking'],
        exclusions: ['International airfares', 'Personal expenses & gratuities'],
        routeStops: defaultHubs.slice(0, Math.min(clampedDays, defaultHubs.length)).map((h, idx) => ({
          code: h.code,
          name: h.name,
          lat: h.lat,
          lng: h.lng,
          day: idx + 1,
        })),
        days,
        invoiceLineItems: [{ description: `${clampedDays}-Day Private Sri Lanka Circuit (${pax} Pax)`, quantity: 1, unitPrice: clampedDays * 420 }],
        invoiceNotes: 'Generated using Hansana Tours fallback circuit template. Customize hotels and net rates directly.',
        pinnedOffline: true,
        createdAt: now,
        updatedAt: now,
      };

      suiteDb
        .prepare(
          `INSERT INTO suite_itineraries
           (id, user_id, title, reference_code, client_name, client_email, pax, start_date, end_date, currency, tax_rate, status, data_json, pinned_offline, updated_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`
        )
        .run(
          newId,
          req.suiteUser!.id,
          itinerary.title,
          itinerary.referenceCode,
          itinerary.clientName,
          itinerary.clientEmail,
          itinerary.pax,
          itinerary.startDate,
          itinerary.endDate,
          itinerary.currency,
          itinerary.taxRate,
          itinerary.status,
          JSON.stringify(itinerary),
          now,
          now
        );

      return res.status(201).json({ itinerary, source: 'fallback' });
    }
    console.warn(`AI generate itinerary unavailable (${parsed.status}): ${parsed.message}`);
    return res.status(parsed.status).json({ error: parsed.message });
  }
});

const hotelRatesCache = new Map<string, { expiresAt: number; data: any }>();

suiteRouter.post('/ai/hotel-rates', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const {
      destination = 'Sigiriya',
      checkIn = '',
      checkOut = '',
      guests = 2,
      tier = '5-Star Luxury Boutique',
      currency = 'USD',
      preferredHotel = '',
    } = req.body || {};

    if (!String(destination).trim()) {
      return res.status(400).json({ error: 'Destination is required for hotel rate lookup.' });
    }

    const cacheKey = JSON.stringify({
      destination: String(destination).trim().toLowerCase(),
      checkIn,
      checkOut,
      guests: Number(guests) || 2,
      tier,
      currency,
      preferredHotel: String(preferredHotel).trim().toLowerCase(),
    });
    const cached = hotelRatesCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.data);
    }

    const ai = getGeminiClient();

    const prompt = `You are a hospitality contracting director for Hansana Tours And Travels PVT LTD.
Provide 3 realistic hotel contracting rate estimates for:
- Destination: ${destination}
- Preferred Hotel: ${preferredHotel || 'Top matching properties'}
- Dates: ${checkIn || 'Next month'} to ${checkOut || '2 nights'}
- Guests: ${guests}
- Tier: ${tier}
- Currency: ${currency}

Return compact, strictly valid JSON with realistic properties in ${destination}, indicative tour-operator contract nightly rate vs public rack rate, room category, board basis (BB/HB/FB/AI), one short seasonal advisory sentence, 1-sentence highlights, and reservations email placeholder.`;

    const response = await generateContentWithRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            destination: { type: Type.STRING },
            seasonAdvisory: { type: Type.STRING },
            currency: { type: Type.STRING },
            hotels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  hotelName: { type: Type.STRING },
                  starRating: { type: Type.NUMBER },
                  roomCategory: { type: Type.STRING },
                  boardBasis: { type: Type.STRING },
                  contractRatePerNight: { type: Type.NUMBER },
                  rackRatePerNight: { type: Type.NUMBER },
                  reservationsEmail: { type: Type.STRING },
                  highlights: { type: Type.STRING },
                },
                required: [
                  'hotelName',
                  'starRating',
                  'roomCategory',
                  'boardBasis',
                  'contractRatePerNight',
                  'rackRatePerNight',
                  'reservationsEmail',
                ],
              },
            },
          },
          required: ['destination', 'seasonAdvisory', 'currency', 'hotels'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    if (!Array.isArray(parsed.hotels)) {
      return res.status(502).json({ error: 'AI hotel rate lookup returned an invalid response.' });
    }

    const periodLabel = checkIn && checkOut ? `${checkIn} to ${checkOut}` : checkIn || 'Upcoming dates';
    const enrichedHotels = parsed.hotels.map((h: any) => ({
      ...h,
      inquirySubject: `Tour Operator Contract Rate Inquiry — ${h.hotelName} (${periodLabel})`,
      inquiryBody:
        `Dear Reservations Team at ${h.hotelName},\n\n` +
        `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
        `Please share your best tour-operator net contract rate and room availability for:\n` +
        `- Check-in / Check-out: ${periodLabel}\n` +
        `- Guests: ${guests} Pax\n` +
        `- Room Category: ${h.roomCategory} (${h.boardBasis})\n` +
        `- Target Currency: ${currency}\n\n` +
        `Kindly advise applicable meal supplements and booking cut-off terms.\n\n` +
        `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
    }));

    const resultPayload = {
      destination: parsed.destination || destination,
      seasonAdvisory: parsed.seasonAdvisory || '',
      currency: parsed.currency || currency,
      hotels: enrichedHotels,
    };
    hotelRatesCache.set(cacheKey, { expiresAt: Date.now() + 300_000, data: resultPayload });
    return res.json(resultPayload);
  } catch (err: any) {
    const parsed = parseGeminiError(err);
    console.warn(`AI hotel rate lookup fallback active (${parsed.status}): ${parsed.message}`);

    if (parsed.isTransient || parsed.status === 503 || parsed.status === 504 || parsed.status === 429) {
      const {
        destination = 'Sigiriya',
        checkIn = '',
        checkOut = '',
        guests = 2,
        tier = '5-Star Luxury Boutique',
        currency = 'USD',
        preferredHotel = '',
      } = req.body || {};

      const destClean = String(destination || 'Sri Lanka').trim();
      const curr = String(currency || 'USD').toUpperCase();
      const fxFactor = curr === 'LKR' ? 300 : curr === 'EUR' ? 0.92 : curr === 'GBP' ? 0.78 : 1;
      const periodLabel = checkIn && checkOut ? `${checkIn} to ${checkOut}` : checkIn || 'Upcoming dates';

      const savedRates = suiteDb
        .prepare(
          `SELECT hotel_name AS hotelName, destination, room_category AS roomCategory,
                  board_basis AS boardBasis, contract_rate AS contractRate, rack_rate AS rackRate,
                  currency, reservations_email AS reservationsEmail, notes
           FROM suite_hotel_rates
           WHERE user_id = ?
           ORDER BY updated_at DESC`
        )
        .all(req.suiteUser!.id) as Array<any>;

      const destLower = destClean.toLowerCase();
      const prefLower = String(preferredHotel || '').trim().toLowerCase();
      const matchedSaved = savedRates.filter(
        (r) =>
          String(r.destination || '').toLowerCase().includes(destLower) ||
          (prefLower && String(r.hotelName || '').toLowerCase().includes(prefLower))
      );

      const baseTemplates = [
        {
          hotelName: preferredHotel.trim() || `${destClean} Heritage Sanctuary & Spa`,
          starRating: tier.includes('4-Star') ? 4 : 5,
          roomCategory: 'Deluxe Suite',
          boardBasis: 'HB',
          contractUsd: tier.includes('Mid-Range') ? 115 : tier.includes('4-Star') ? 165 : 245,
          rackUsd: tier.includes('Mid-Range') ? 155 : tier.includes('4-Star') ? 225 : 330,
          reservationsEmail: '',
          highlights: `Preferred tour-operator partner property in ${destClean} with private transfers and flexible meal plans.`,
        },
        {
          hotelName: `Grand ${destClean} Boutique Villas`,
          starRating: 5,
          roomCategory: 'Garden Pool Villa',
          boardBasis: 'HB',
          contractUsd: 290,
          rackUsd: 395,
          reservationsEmail: '',
          highlights: `Spacious boutique villas in ${destClean} ideal for private luxury circuits.`,
        },
        {
          hotelName: `${destClean} Resort & Retreat`,
          starRating: 4,
          roomCategory: 'Superior Double Room',
          boardBasis: 'BB',
          contractUsd: 145,
          rackUsd: 195,
          reservationsEmail: '',
          highlights: `Well-located 4-star comfort property with strong tour-operator allocation availability.`,
        },
      ];

      const mergedHotels = [
        ...matchedSaved.slice(0, 3).map((r) => ({
          hotelName: r.hotelName,
          starRating: 5,
          roomCategory: r.roomCategory || 'Deluxe Room',
          boardBasis: r.boardBasis || 'HB',
          contractRatePerNight: Math.round((Number(r.contractRate) || 180) * 100) / 100,
          rackRatePerNight: Math.round((Number(r.rackRate) || Number(r.contractRate) * 1.3 || 240) * 100) / 100,
          reservationsEmail: EMAIL_RE.test(String(r.reservationsEmail || '').trim())
            ? String(r.reservationsEmail).trim()
            : '',
          highlights: r.notes || `From your curated Admin Hotel Contract directory (${r.currency}).`,
        })),
        ...baseTemplates.slice(0, Math.max(0, 3 - matchedSaved.length)).map((t) => ({
          hotelName: t.hotelName,
          starRating: t.starRating,
          roomCategory: t.roomCategory,
          boardBasis: t.boardBasis,
          contractRatePerNight: Math.round(t.contractUsd * fxFactor),
          rackRatePerNight: Math.round(t.rackUsd * fxFactor),
          reservationsEmail: t.reservationsEmail,
          highlights: t.highlights,
        })),
      ].map((h) => ({
        ...h,
        inquirySubject: `Tour Operator Contract Rate Inquiry — ${h.hotelName} (${periodLabel})`,
        inquiryBody:
          `Dear Reservations Team at ${h.hotelName},\n\n` +
          `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
          `Please share your best tour-operator net contract rate and room availability for:\n` +
          `- Check-in / Check-out: ${periodLabel}\n` +
          `- Guests: ${guests} Pax\n` +
          `- Room Category: ${h.roomCategory} (${h.boardBasis})\n` +
          `- Target Currency: ${curr}\n\n` +
          `Kindly advise applicable meal supplements and booking cut-off terms.\n\n` +
          `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
      }));

      return res.json({
        destination: destClean,
        seasonAdvisory: `Indicative benchmark estimates shown while live AI is busy (${matchedSaved.length > 0 ? 'including your saved Admin Contract Rates' : 'confirm net tariff via Booking.com or Gmail inquiry'}).`,
        currency: curr,
        hotels: mergedHotels,
        source: 'fallback',
      });
    }

    return res.status(parsed.status).json({ error: parsed.message });
  }
});

const hotelContactsCache = new Map<string, { expiresAt: number; data: any }>();

suiteRouter.post('/ai/find-hotel-contacts', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const {
      query = '',
      destination = 'Sigiriya',
      checkIn = '',
      checkOut = '',
      guests = 2,
      currency = 'USD',
    } = req.body || {};

    const searchTarget = String(query || '').trim() || String(destination || '').trim();
    if (!searchTarget) {
      return res.status(400).json({ error: 'Please enter a hotel name or destination to search.' });
    }

    const cacheKey = JSON.stringify({
      q: searchTarget.toLowerCase(),
      d: String(destination).trim().toLowerCase(),
    });
    const cached = hotelContactsCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.data);
    }

    const ai = getGeminiClient();

    let parsedHotels: any[] = [];
    let sources: Array<{ title: string; uri: string }> = [];
    let rawText = '';
    let grounded = false;

    try {
      const searchPrompt = `Search the live web for official reservations contact details for hotels matching "${searchTarget}"${
        destination && !searchTarget.toLowerCase().includes(String(destination).toLowerCase())
          ? ` in ${destination}, Sri Lanka`
          : ''
      }.
Find up to 4 real hotels with their official reservations email address (ONLY include an email address if found in search results — leave reservationsEmail as "" if not publicly listed, never invent or guess an email), phone number, and official website URL.

Return ONLY a raw JSON array where each object has:
{
  "hotelName": "...",
  "location": "...",
  "reservationsEmail": "...",
  "phone": "...",
  "websiteUrl": "...",
  "notes": "Brief note on property or booking desk"
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: searchPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools: [{ googleSearch: {} }],
        },
      });

      rawText = String(response.text || '').trim();
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          const arr = JSON.parse(jsonMatch[0]);
          if (Array.isArray(arr)) parsedHotels = arr;
        } catch {
          parsedHotels = [];
        }
      }

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      sources = chunks
        .map((c: any) => ({
          title: String(c?.web?.title || 'Official Source').trim(),
          uri: String(c?.web?.uri || '').trim(),
        }))
        .filter((s: { title: string; uri: string }) => s.uri.startsWith('http'))
        .slice(0, 8);
      grounded = true;
    } catch (searchErr: any) {
      const searchParsed = parseGeminiError(searchErr);
      console.warn(`Google Search grounding skipped (${searchParsed.status}), using structured contact lookup.`);

      const structuredPrompt = `List up to 4 real hotels matching "${searchTarget}"${
        destination && !searchTarget.toLowerCase().includes(String(destination).toLowerCase())
          ? ` in ${destination}, Sri Lanka`
          : ''
      }.
Provide their official hotel name, location, official reservations email address if well-known (otherwise leave reservationsEmail empty string ""), phone if known, official website URL, and brief property notes.`;

      const fallbackRes = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: structuredPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hotels: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    hotelName: { type: Type.STRING },
                    location: { type: Type.STRING },
                    reservationsEmail: { type: Type.STRING },
                    phone: { type: Type.STRING },
                    websiteUrl: { type: Type.STRING },
                    notes: { type: Type.STRING },
                  },
                  required: ['hotelName', 'location', 'reservationsEmail', 'websiteUrl'],
                },
              },
            },
            required: ['hotels'],
          },
        },
      });

      const structuredData = JSON.parse(fallbackRes.text || '{}');
      if (Array.isArray(structuredData.hotels)) {
        parsedHotels = structuredData.hotels;
      }
    }

    const periodLabel = checkIn && checkOut ? `${checkIn} to ${checkOut}` : checkIn || 'Upcoming dates';
    const contacts = parsedHotels.map((item: any) => {
      const cleanEmail = String(item?.reservationsEmail || '').trim();
      const validEmail = EMAIL_RE.test(cleanEmail) ? cleanEmail : '';
      const hotelName = String(item?.hotelName || searchTarget).trim();
      return {
        hotelName,
        location: String(item?.location || destination || '').trim(),
        reservationsEmail: validEmail,
        phone: String(item?.phone || '').trim(),
        websiteUrl: String(item?.websiteUrl || '').trim(),
        notes: String(item?.notes || '').trim(),
        emailFound: Boolean(validEmail),
        inquirySubject: `Tour Operator Contract Rate Inquiry — ${hotelName} (${periodLabel})`,
        inquiryBody:
          `Dear Reservations Team at ${hotelName},\n\n` +
          `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
          `We would like to request your best tour-operator contract / net rates and room availability for:\n` +
          `- Dates: ${periodLabel}\n` +
          `- Guests: ${guests} Pax\n` +
          `- Preferred Currency: ${currency}\n\n` +
          `Kindly reply with available room categories, meal plan options (BB/HB/FB), and payment/release terms.\n\n` +
          `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
      };
    });

    const payload = {
      contacts,
      sources,
      grounded,
      rawSummary: parsedHotels.length === 0 ? rawText.slice(0, 600) : '',
    };
    hotelContactsCache.set(cacheKey, { expiresAt: Date.now() + 600_000, data: payload });
    return res.json(payload);
  } catch (err: any) {
    const parsed = parseGeminiError(err);
    console.warn(`AI hotel contact search fallback active (${parsed.status}): ${parsed.message}`);
    if (parsed.isTransient || parsed.status === 503 || parsed.status === 504 || parsed.status === 429) {
      const {
        query = '',
        destination = 'Sigiriya',
        checkIn = '',
        checkOut = '',
        guests = 2,
        currency = 'USD',
      } = req.body || {};
      const searchTarget = String(query || '').trim() || String(destination || '').trim();
      const periodLabel = checkIn && checkOut ? `${checkIn} to ${checkOut}` : checkIn || 'Upcoming dates';
      const savedRates = suiteDb
        .prepare(
          `SELECT hotel_name AS hotelName, destination, reservations_email AS reservationsEmail, phone, website_url AS websiteUrl, notes
           FROM suite_hotel_rates
           WHERE user_id = ?
           ORDER BY updated_at DESC`
        )
        .all(req.suiteUser!.id) as Array<any>;
      const qLower = searchTarget.toLowerCase();
      const matches = savedRates.filter(
        (r) =>
          String(r.hotelName || '').toLowerCase().includes(qLower) ||
          String(r.destination || '').toLowerCase().includes(qLower)
      );
      const list = matches.length > 0 ? matches.slice(0, 4) : [{ hotelName: searchTarget, destination, reservationsEmail: '', phone: '', websiteUrl: '', notes: 'Enter official reservations email before dispatching inquiry.' }];
      const contacts = list.map((item: any) => {
        const cleanEmail = String(item?.reservationsEmail || '').trim();
        const validEmail = EMAIL_RE.test(cleanEmail) ? cleanEmail : '';
        const hotelName = String(item?.hotelName || searchTarget).trim();
        return {
          hotelName,
          location: String(item?.destination || destination || '').trim(),
          reservationsEmail: validEmail,
          phone: String(item?.phone || '').trim(),
          websiteUrl: String(item?.websiteUrl || '').trim(),
          notes: String(item?.notes || '').trim(),
          emailFound: Boolean(validEmail),
          inquirySubject: `Tour Operator Contract Rate Inquiry — ${hotelName} (${periodLabel})`,
          inquiryBody:
            `Dear Reservations Team at ${hotelName},\n\n` +
            `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
            `We would like to request your best tour-operator contract / net rates and room availability for:\n` +
            `- Dates: ${periodLabel}\n` +
            `- Guests: ${guests} Pax\n` +
            `- Preferred Currency: ${currency}\n\n` +
            `Kindly reply with available room categories, meal plan options (BB/HB/FB), and payment/release terms.\n\n` +
            `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
        };
      });
      return res.json({ contacts, sources: [], grounded: false, fallback: true, rawSummary: '' });
    }
    return res.status(parsed.status).json({ error: parsed.message });
  }
});

// ============================================================================
// 4B. BOOKING.COM LIVE RATES & OFFICIAL HOTEL EMAIL CONNECTOR
// ============================================================================

const bookingComSearchCache = new Map<string, { expiresAt: number; data: any }>();

function buildBookingSearchUrl(params: {
  query: string;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
  currency?: string;
}): string {
  const url = new URL('https://www.booking.com/searchresults.html');
  url.searchParams.set('ss', params.query.trim() || 'Sri Lanka');
  if (params.checkIn) url.searchParams.set('checkin', params.checkIn);
  if (params.checkOut) url.searchParams.set('checkout', params.checkOut);
  url.searchParams.set('group_adults', String(Math.max(1, Number(params.guests) || 2)));
  url.searchParams.set('no_rooms', '1');
  if (params.currency) url.searchParams.set('selected_currency', params.currency.toUpperCase());
  return url.toString();
}

function sanitizeBookingUrl(rawUrl: string, fallbackQuery: string, checkIn: string, checkOut: string, guests: number, currency: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (trimmed.startsWith('https://') && trimmed.toLowerCase().includes('booking.com/')) {
    return trimmed;
  }
  return buildBookingSearchUrl({ query: fallbackQuery, checkIn, checkOut, guests, currency });
}

suiteRouter.get('/booking-com/status', requireSuiteAuth, (_req: SuiteAuthenticatedRequest, res) => {
  const demandApiConfigured = Boolean(String(process.env.BOOKING_DEMAND_API_KEY || '').trim());
  return res.json({
    connected: true,
    demandApiConfigured,
    mode: demandApiConfigured ? 'booking_demand_api' : 'booking_web_grounded',
    label: demandApiConfigured
      ? 'Booking.com Demand API v3 Connected'
      : 'Booking.com Live Search + Official Hotel Email Finder Connected',
  });
});

suiteRouter.post('/booking-com/search', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const {
      query = '',
      destination = 'Sigiriya',
      checkIn = '',
      checkOut = '',
      guests = 2,
      currency = 'USD',
    } = req.body || {};

    const searchTarget = String(query || '').trim() || String(destination || '').trim();
    if (!searchTarget) {
      return res.status(400).json({ error: 'Please enter a hotel name or destination to search on Booking.com.' });
    }

    const pax = Math.max(1, Number(guests) || 2);
    const curr = String(currency || 'USD').toUpperCase();
    const checkInStr = String(checkIn || '').trim();
    const checkOutStr = String(checkOut || '').trim();
    const fullQuery =
      destination && !searchTarget.toLowerCase().includes(String(destination).toLowerCase())
        ? `${searchTarget}, ${destination}`
        : searchTarget;

    const bookingSearchUrl = buildBookingSearchUrl({
      query: fullQuery,
      checkIn: checkInStr,
      checkOut: checkOutStr,
      guests: pax,
      currency: curr,
    });

    const cacheKey = JSON.stringify({
      q: fullQuery.toLowerCase(),
      ci: checkInStr,
      co: checkOutStr,
      pax,
      curr,
    });
    const cached = bookingComSearchCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return res.json(cached.data);
    }

    const demandApiKey = String(process.env.BOOKING_DEMAND_API_KEY || '').trim();
    const affiliateId = String(process.env.BOOKING_AFFILIATE_ID || '').trim();
    let demandProperties: any[] = [];
    let demandApiUsed = false;

    if (demandApiKey && checkInStr && checkOutStr) {
      try {
        const demandRes = await fetch('https://demandapi.booking.com/3.1/accommodations/search', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${demandApiKey}`,
            ...(affiliateId ? { 'X-Affiliate-Id': affiliateId } : {}),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            checkin: checkInStr,
            checkout: checkOutStr,
            guests: { number_of_adults: pax, number_of_rooms: 1 },
            currency: curr,
            rows: 5,
            extras: ['products'],
          }),
        });
        if (demandRes.ok) {
          const demandData = (await demandRes.json().catch(() => ({}))) as any;
          if (Array.isArray(demandData?.data) && demandData.data.length > 0) {
            demandProperties = demandData.data.slice(0, 5);
            demandApiUsed = true;
          }
        }
      } catch (demandErr) {
        console.warn('Booking.com Demand API request failed, falling back to live grounded search:', demandErr);
      }
    }

    const ai = getGeminiClient();
    let rawItems: any[] = [];
    let sources: Array<{ title: string; uri: string }> = [];
    let sourceMode: 'booking_demand_api' | 'booking_web_grounded' | 'directory_fallback' = demandApiUsed
      ? 'booking_demand_api'
      : 'booking_web_grounded';
    let rawSummary = '';

    const periodLabel = checkInStr && checkOutStr ? `${checkInStr} to ${checkOutStr}` : checkInStr || 'Upcoming dates';

    try {
      const searchPrompt = demandApiUsed
        ? `Find the official reservations email addresses, phone numbers, and official websites for these Booking.com properties: ${demandProperties
            .map((p: any) => p?.name || p?.id)
            .filter(Boolean)
            .join(', ')}.
Return ONLY a raw JSON array where each object has: hotelName, location, reservationsEmail (ONLY if verified publicly, else ""), phone, websiteUrl.`
        : `Search Booking.com (site:booking.com) and official hotel websites for "${fullQuery}" for ${pax} guests (${periodLabel}) in ${curr}.
Find up to 4 real hotels listed on Booking.com. For each hotel find:
1. hotelName (exact property name)
2. location (city/area)
3. bookingComUrl (exact https://www.booking.com/hotel/... URL from search results if found, otherwise "")
4. reviewScore (Booking.com guest rating like "9.1/10" if found, otherwise "")
5. roomType (typical room category shown, e.g. "Deluxe Double Room")
6. nightlyRate (ONLY a numeric nightly rate in ${curr} if actually observed on Booking.com search results; otherwise null — NEVER guess or invent a rate)
7. rateNote (short note explaining whether rate was observed on Booking.com or needs exact-date check on Booking.com)
8. reservationsEmail (ONLY a real reservations/info email found on the hotel's official website or hospitality directory; otherwise "" — NEVER invent an email)
9. phone (hotel phone if found)
10. websiteUrl (official hotel website URL if found)

Return ONLY a raw JSON array of objects with those keys.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: searchPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = String(response.text || '').trim();
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        try {
          const arr = JSON.parse(jsonMatch[0]);
          if (Array.isArray(arr)) rawItems = arr;
        } catch {
          rawItems = [];
        }
      }
      if (rawItems.length === 0) {
        rawSummary = rawText.slice(0, 500);
      }

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      sources = chunks
        .map((c: any) => ({
          title: String(c?.web?.title || 'Booking.com / Web Source').trim(),
          uri: String(c?.web?.uri || '').trim(),
        }))
        .filter((s: { title: string; uri: string }) => s.uri.startsWith('http'))
        .slice(0, 8);
    } catch (searchErr: any) {
      const searchParsed = parseGeminiError(searchErr);
      console.warn(`Booking.com Google Search grounding skipped (${searchParsed.status}), using directory fallback.`);
      sourceMode = demandApiUsed ? 'booking_demand_api' : 'directory_fallback';

      const fallbackPrompt = `List up to 4 real hotels matching "${fullQuery}" that are listed on Booking.com.
Provide hotelName, location, roomType, official reservationsEmail if publicly well-known (leave "" if unsure, never invent), phone if known, and official websiteUrl. Set nightlyRate to 0.`;

      const fallbackRes = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: fallbackPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              hotels: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    hotelName: { type: Type.STRING },
                    location: { type: Type.STRING },
                    roomType: { type: Type.STRING },
                    reservationsEmail: { type: Type.STRING },
                    phone: { type: Type.STRING },
                    websiteUrl: { type: Type.STRING },
                  },
                  required: ['hotelName', 'location', 'reservationsEmail', 'websiteUrl'],
                },
              },
            },
            required: ['hotels'],
          },
        },
      });

      const structured = JSON.parse(fallbackRes.text || '{}');
      if (Array.isArray(structured.hotels)) {
        rawItems = structured.hotels;
      }
    }

    const baseList = demandApiUsed
      ? demandProperties.map((prop: any, idx: number) => {
          const contactMatch = rawItems[idx] || {};
          const priceVal = Number(prop?.price?.total || prop?.products?.[0]?.price?.total || 0);
          return {
            hotelName: prop?.name || contactMatch.hotelName || `Property ${prop?.id || idx + 1}`,
            location: contactMatch.location || destination,
            bookingComUrl: prop?.url || '',
            reviewScore: prop?.review_score ? `${prop.review_score}/10` : '',
            roomType: prop?.products?.[0]?.room_name || 'Standard Room',
            nightlyRate: priceVal > 0 ? priceVal : null,
            rateNote: 'Live rate from Booking.com Demand API v3',
            reservationsEmail: contactMatch.reservationsEmail || '',
            phone: contactMatch.phone || '',
            websiteUrl: contactMatch.websiteUrl || '',
          };
        })
      : rawItems;

    const hotels = baseList.map((item: any) => {
      const hotelName = String(item?.hotelName || searchTarget).trim();
      const location = String(item?.location || destination || '').trim();
      const cleanEmail = String(item?.reservationsEmail || '').trim();
      const validEmail = EMAIL_RE.test(cleanEmail) ? cleanEmail : '';
      const rawRate = item?.nightlyRate === null || item?.nightlyRate === undefined ? NaN : Number(item.nightlyRate);
      const nightlyRate =
        sourceMode === 'directory_fallback' || !Number.isFinite(rawRate) || rawRate <= 0
          ? null
          : Math.round(rawRate * 100) / 100;
      const bookingComUrl = sanitizeBookingUrl(
        item?.bookingComUrl || '',
        `${hotelName} ${location}`.trim(),
        checkInStr,
        checkOutStr,
        pax,
        curr
      );

      const rateBenchmarkLine = nightlyRate
        ? `- Public Booking.com Benchmark Observed: ${curr} ${nightlyRate} / night\n`
        : '';

      return {
        hotelName,
        location,
        bookingComUrl,
        reviewScore: String(item?.reviewScore || '').trim(),
        roomType: String(item?.roomType || 'Deluxe Room').trim(),
        nightlyRate,
        currency: curr,
        rateNote:
          String(item?.rateNote || '').trim() ||
          (nightlyRate
            ? 'Observed from live Booking.com web search — click View on Booking.com to confirm exact room availability.'
            : 'Open Booking.com link to inspect live room inventory for your exact check-in/out dates.'),
        reservationsEmail: validEmail,
        emailFound: Boolean(validEmail),
        phone: String(item?.phone || '').trim(),
        websiteUrl: String(item?.websiteUrl || '').trim(),
        sourceMode,
        inquirySubject: `Tour Operator Contract Rate Request — ${hotelName} (${periodLabel})`,
        inquiryBody:
          `Dear Reservations Team at ${hotelName},\n\n` +
          `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
          `We are preparing an itinerary for our guests and would appreciate your best tour-operator contract / net rates and room availability:\n` +
          `- Check-in / Check-out: ${periodLabel}\n` +
          `- Guests: ${pax} Pax\n` +
          `- Room Category: ${String(item?.roomType || 'Deluxe Room').trim()}\n` +
          `- Preferred Currency: ${curr}\n` +
          rateBenchmarkLine +
          `\nKindly share your net B2B rates across meal plans (BB / HB / FB) along with release and payment terms.\n\n` +
          `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
      };
    });

    const payload = {
      hotels,
      bookingSearchUrl,
      sources,
      sourceMode,
      demandApiConfigured: Boolean(demandApiKey),
      rawSummary,
    };
    bookingComSearchCache.set(cacheKey, { expiresAt: Date.now() + 600_000, data: payload });
    return res.json(payload);
  } catch (err: any) {
    const parsed = parseGeminiError(err);
    console.warn(`Booking.com search fallback active (${parsed.status}): ${parsed.message}`);
    if (parsed.isTransient || parsed.status === 503 || parsed.status === 504 || parsed.status === 429) {
      const {
        query = '',
        destination = 'Sigiriya',
        checkIn = '',
        checkOut = '',
        guests = 2,
        currency = 'USD',
      } = req.body || {};
      const searchTarget = String(query || '').trim() || String(destination || '').trim() || 'Sri Lanka';
      const pax = Math.max(1, Number(guests) || 2);
      const curr = String(currency || 'USD').toUpperCase();
      const checkInStr = String(checkIn || '').trim();
      const checkOutStr = String(checkOut || '').trim();
      const fullQuery =
        destination && !searchTarget.toLowerCase().includes(String(destination).toLowerCase())
          ? `${searchTarget}, ${destination}`
          : searchTarget;
      const bookingSearchUrl = buildBookingSearchUrl({
        query: fullQuery,
        checkIn: checkInStr,
        checkOut: checkOutStr,
        guests: pax,
        currency: curr,
      });
      const periodLabel = checkInStr && checkOutStr ? `${checkInStr} to ${checkOutStr}` : checkInStr || 'Upcoming dates';
      const savedRates = suiteDb
        .prepare(
          `SELECT hotel_name AS hotelName, destination, room_category AS roomCategory,
                  contract_rate AS contractRate, reservations_email AS reservationsEmail,
                  phone, website_url AS websiteUrl, booking_com_url AS bookingComUrl
           FROM suite_hotel_rates
           WHERE user_id = ?
           ORDER BY updated_at DESC`
        )
        .all(req.suiteUser!.id) as Array<any>;
      const qLower = searchTarget.toLowerCase();
      const matches = savedRates.filter(
        (r) =>
          String(r.hotelName || '').toLowerCase().includes(qLower) ||
          String(r.destination || '').toLowerCase().includes(qLower)
      );
      const baseList =
        matches.length > 0
          ? matches.slice(0, 4)
          : [
              {
                hotelName: searchTarget,
                destination,
                roomCategory: 'Deluxe Room',
                contractRate: null,
                reservationsEmail: '',
                phone: '',
                websiteUrl: '',
                bookingComUrl: bookingSearchUrl,
              },
            ];
      const hotels = baseList.map((item: any) => {
        const hotelName = String(item?.hotelName || searchTarget).trim();
        const location = String(item?.destination || destination || '').trim();
        const cleanEmail = String(item?.reservationsEmail || '').trim();
        const validEmail = EMAIL_RE.test(cleanEmail) ? cleanEmail : '';
        const bookingComUrl = sanitizeBookingUrl(
          item?.bookingComUrl || '',
          `${hotelName} ${location}`.trim(),
          checkInStr,
          checkOutStr,
          pax,
          curr
        );
        return {
          hotelName,
          location,
          bookingComUrl,
          reviewScore: '',
          roomType: String(item?.roomCategory || 'Deluxe Room').trim(),
          nightlyRate: null,
          currency: curr,
          rateNote: 'Live search temporarily busy — open Booking.com link directly to inspect real-time inventory & rates.',
          reservationsEmail: validEmail,
          emailFound: Boolean(validEmail),
          phone: String(item?.phone || '').trim(),
          websiteUrl: String(item?.websiteUrl || '').trim(),
          sourceMode: 'directory_fallback' as const,
          inquirySubject: `Tour Operator Contract Rate Request — ${hotelName} (${periodLabel})`,
          inquiryBody:
            `Dear Reservations Team at ${hotelName},\n\n` +
            `Greetings from Hansana Tours And Travels PVT LTD.\n\n` +
            `We are preparing an itinerary for our guests and would appreciate your best tour-operator contract / net rates and room availability:\n` +
            `- Check-in / Check-out: ${periodLabel}\n` +
            `- Guests: ${pax} Pax\n` +
            `- Room Category: ${String(item?.roomCategory || 'Deluxe Room').trim()}\n` +
            `- Preferred Currency: ${curr}\n\n` +
            `Kindly share your net B2B rates across meal plans (BB / HB / FB) along with release and payment terms.\n\n` +
            `Warm regards,\nContracting Desk · Hansana Tours And Travels PVT LTD`,
        };
      });
      return res.json({
        hotels,
        bookingSearchUrl,
        sources: [],
        sourceMode: 'directory_fallback',
        demandApiConfigured: Boolean(String(process.env.BOOKING_DEMAND_API_KEY || '').trim()),
        rawSummary: '',
      });
    }
    return res.status(parsed.status).json({ error: parsed.message });
  }
});

// ============================================================================
// 5. SERVER-SIDE GMAIL DISPATCH & INBOX CONFIRMATION SYNC
// ============================================================================

suiteRouter.get('/gmail/inquiries', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const inquiries = suiteDb
      .prepare(
        `SELECT id, itinerary_id AS itineraryId, hotel_name AS hotelName, hotel_email AS hotelEmail,
                destination, check_in AS checkIn, check_out AS checkOut, room_type AS roomType,
                estimated_rate AS estimatedRate, currency, inquiry_type AS inquiryType, status,
                gmail_message_id AS gmailMessageId, gmail_thread_id AS gmailThreadId,
                subject, body_preview AS bodyPreview, reply_snippet AS replySnippet, created_at AS createdAt
         FROM suite_hotel_inquiries
         WHERE user_id = ?
         ORDER BY created_at DESC`
      )
      .all(req.suiteUser!.id);

    return res.json({ inquiries });
  } catch (err: any) {
    console.error('List inquiries error:', err);
    return res.status(500).json({ error: 'Failed to load hotel inquiries.' });
  }
});

suiteRouter.post('/gmail/send', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const gmailToken = String(req.headers['x-gmail-token'] || '').trim();
    if (!gmailToken) {
      return res.status(401).json({ error: 'Gmail connection required. Connect your Gmail account first.' });
    }

    const {
      to,
      subject,
      body,
      hotelName = '',
      destination = '',
      checkIn = '',
      checkOut = '',
      roomType = '',
      estimatedRate = 0,
      currency = 'USD',
      inquiryType = 'rate_inquiry',
      itineraryId = '',
      threadId = '',
    } = req.body || {};

    const recipient = String(to || '').trim();
    if (!EMAIL_RE.test(recipient)) {
      return res.status(400).json({ error: 'Valid recipient email address is required.' });
    }
    if (!String(subject || '').trim() || !String(body || '').trim()) {
      return res.status(400).json({ error: 'Email subject and body are required.' });
    }

    const raw = encodeMimeEmail({
      to: recipient,
      subject: String(subject),
      body: String(body),
    });

    const gmailSendPayload: Record<string, string> = { raw };
    if (String(threadId || '').trim()) {
      gmailSendPayload.threadId = String(threadId).trim();
    }

    const gmailRes = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${gmailToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(gmailSendPayload),
    });

    const gmailData = (await gmailRes.json().catch(() => ({}))) as any;
    if (!gmailRes.ok) {
      const msg = gmailData?.error?.message || `Gmail API error (${gmailRes.status})`;
      return res.status(gmailRes.status).json({ error: msg });
    }

    const inquiryId = `inq_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const status = inquiryType === 'booking_confirmation' ? 'confirmed_sent' : 'dispatched';

    suiteDb
      .prepare(
        `INSERT INTO suite_hotel_inquiries
         (id, user_id, itinerary_id, hotel_name, hotel_email, destination, check_in, check_out, room_type, estimated_rate, currency, inquiry_type, status, gmail_message_id, gmail_thread_id, subject, body_preview, reply_snippet, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)`
      )
      .run(
        inquiryId,
        req.suiteUser!.id,
        String(itineraryId || ''),
        String(hotelName || recipient),
        recipient,
        String(destination || ''),
        String(checkIn || ''),
        String(checkOut || ''),
        String(roomType || ''),
        Number(estimatedRate) || 0,
        String(currency || 'USD'),
        String(inquiryType),
        status,
        String(gmailData.id || ''),
        String(gmailData.threadId || ''),
        sanitizeHeaderValue(String(subject)),
        String(body).slice(0, 220),
        now
      );

    return res.status(201).json({
      sent: true,
      inquiry: {
        id: inquiryId,
        itineraryId,
        hotelName: hotelName || recipient,
        hotelEmail: recipient,
        destination,
        checkIn,
        checkOut,
        roomType,
        estimatedRate: Number(estimatedRate) || 0,
        currency,
        inquiryType,
        status,
        gmailMessageId: gmailData.id || '',
        gmailThreadId: gmailData.threadId || '',
        subject: sanitizeHeaderValue(String(subject)),
        bodyPreview: String(body).slice(0, 220),
        replySnippet: '',
        createdAt: now,
      },
    });
  } catch (err: any) {
    console.error('Gmail send error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to dispatch Gmail message.' });
  }
});

function decodeBase64UrlUtf8(data: string): string {
  try {
    const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(normalized, 'base64').toString('utf8');
  } catch {
    return '';
  }
}

function extractGmailBodyText(payload: any): string {
  if (!payload) return '';
  const collectParts = (node: any, out: { plain: string[]; html: string[] }) => {
    if (!node) return;
    const mime = String(node.mimeType || '').toLowerCase();
    if (node.body?.data) {
      const decoded = decodeBase64UrlUtf8(String(node.body.data));
      if (mime === 'text/plain') out.plain.push(decoded);
      else if (mime === 'text/html') out.html.push(decoded);
      else if (!node.parts && decoded) out.plain.push(decoded);
    }
    if (Array.isArray(node.parts)) {
      for (const child of node.parts) collectParts(child, out);
    }
  };

  const found = { plain: [] as string[], html: [] as string[] };
  collectParts(payload, found);
  if (found.plain.length > 0) {
    return found.plain.join('\n').trim().slice(0, 6000);
  }
  if (found.html.length > 0) {
    return found.html
      .join('\n')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
      .slice(0, 6000);
  }
  return '';
}

suiteRouter.get('/gmail/inbox-confirmations', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const gmailToken = String(req.headers['x-gmail-token'] || '').trim();
    if (!gmailToken) {
      return res.status(401).json({ error: 'Gmail connection required to read received emails.' });
    }

    const scope = String(req.query.scope || 'all').trim();
    const customQ = String(req.query.q || '').trim();
    const searchQ = customQ
      ? `in:inbox ${customQ}`
      : scope === 'hotel'
      ? 'in:inbox (hotel OR rate OR quote OR availability OR tariff OR booking OR reservation OR confirmation OR Hansana OR itinerary)'
      : 'in:inbox';

    const listUrl = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages');
    listUrl.searchParams.set('maxResults', '15');
    listUrl.searchParams.set('q', searchQ);

    const listRes = await fetch(listUrl.toString(), {
      headers: { Authorization: `Bearer ${gmailToken}` },
    });
    const listData = (await listRes.json().catch(() => ({}))) as any;

    if (!listRes.ok) {
      return res.status(listRes.status).json({
        error: listData?.error?.message || `Gmail inbox lookup failed (${listRes.status})`,
      });
    }

    const messageRefs: Array<{ id: string; threadId: string }> = Array.isArray(listData.messages)
      ? listData.messages.slice(0, 12)
      : [];

    const messages = await Promise.all(
      messageRefs.map(async (ref) => {
        const msgUrl = new URL(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(ref.id)}`);
        msgUrl.searchParams.set('format', 'full');

        const detailRes = await fetch(msgUrl.toString(), {
          headers: { Authorization: `Bearer ${gmailToken}` },
        });
        const detail = (await detailRes.json().catch(() => ({}))) as any;
        const headers: Array<{ name: string; value: string }> = detail?.payload?.headers || [];
        const getHeader = (name: string) =>
          headers.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value || '';

        const bodyText = extractGmailBodyText(detail?.payload) || detail?.snippet || '';
        const labelIds: string[] = Array.isArray(detail?.labelIds) ? detail.labelIds : [];

        return {
          id: ref.id,
          threadId: ref.threadId,
          subject: getHeader('Subject') || '(No Subject)',
          from: getHeader('From') || 'Unknown Sender',
          replyTo: getHeader('Reply-To') || '',
          date: getHeader('Date') || '',
          snippet: detail?.snippet || '',
          bodyText,
          isUnread: labelIds.includes('UNREAD'),
        };
      })
    );

    // Update any matching inquiry threads with latest reply snippet
    for (const msg of messages) {
      suiteDb
        .prepare(
          `UPDATE suite_hotel_inquiries
           SET reply_snippet = ?, status = CASE WHEN status = 'dispatched' THEN 'replied' ELSE status END
           WHERE user_id = ? AND gmail_thread_id = ? AND gmail_message_id != ?`
        )
        .run((msg.snippet || msg.bodyText).slice(0, 240), req.suiteUser!.id, msg.threadId, msg.id);
    }

    return res.json({ messages });
  } catch (err: any) {
    console.error('Gmail inbox read error:', err);
    return res.status(500).json({ error: err?.message || 'Failed to fetch received Gmail messages.' });
  }
});

// ============================================================================
// 6. INDEXED FULL-TEXT TRAVEL DOCUMENT VAULT (SQLite FTS5 Scoped by user_id)
// ============================================================================

suiteRouter.get('/vault', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const docs = suiteDb
      .prepare(
        `SELECT id, itinerary_id AS itineraryId, doc_type AS docType, title,
                reference_no AS referenceNo, holder_name AS holderName,
                issue_date AS issueDate, expiry_date AS expiryDate,
                tags, content_text AS contentText, attachment_data AS attachmentData,
                attachment_mime AS attachmentMime, pinned_offline AS pinnedOffline,
                updated_at AS updatedAt, created_at AS createdAt
         FROM suite_vault_docs
         WHERE user_id = ?
         ORDER BY pinned_offline DESC, updated_at DESC`
      )
      .all(req.suiteUser!.id)
      .map((row: any) => ({ ...row, pinnedOffline: Boolean(row.pinnedOffline) }));

    return res.json({ docs });
  } catch (err: any) {
    console.error('Vault list error:', err);
    return res.status(500).json({ error: 'Failed to load travel document vault.' });
  }
});

suiteRouter.get('/vault/search', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const rawQ = String(req.query.q || '').trim();
    if (!rawQ) {
      const docs = suiteDb
        .prepare(
          `SELECT id, itinerary_id AS itineraryId, doc_type AS docType, title,
                  reference_no AS referenceNo, holder_name AS holderName,
                  issue_date AS issueDate, expiry_date AS expiryDate,
                  tags, content_text AS contentText, attachment_data AS attachmentData,
                  attachment_mime AS attachmentMime, pinned_offline AS pinnedOffline,
                  updated_at AS updatedAt, created_at AS createdAt
           FROM suite_vault_docs
           WHERE user_id = ?
           ORDER BY pinned_offline DESC, updated_at DESC`
        )
        .all(req.suiteUser!.id)
        .map((row: any) => ({ ...row, pinnedOffline: Boolean(row.pinnedOffline) }));
      return res.json({ docs, query: '' });
    }

    const ftsQuery = sanitizeFtsQuery(rawQ);
    if (!ftsQuery) {
      return res.json({ docs: [], query: rawQ });
    }

    const docs = suiteDb
      .prepare(
        `SELECT d.id, d.itinerary_id AS itineraryId, d.doc_type AS docType, d.title,
                d.reference_no AS referenceNo, d.holder_name AS holderName,
                d.issue_date AS issueDate, d.expiry_date AS expiryDate,
                d.tags, d.content_text AS contentText, d.attachment_data AS attachmentData,
                d.attachment_mime AS attachmentMime, d.pinned_offline AS pinnedOffline,
                d.updated_at AS updatedAt, d.created_at AS createdAt,
                snippet(suite_vault_fts, 7, '[', ']', '...', 18) AS matchSnippet,
                bm25(suite_vault_fts) AS rankScore
         FROM suite_vault_fts
         JOIN suite_vault_docs d ON d.id = suite_vault_fts.doc_id
         WHERE suite_vault_fts MATCH ? AND suite_vault_fts.user_id = ? AND d.user_id = ?
         ORDER BY rankScore ASC, d.updated_at DESC
         LIMIT 50`
      )
      .all(ftsQuery, req.suiteUser!.id, req.suiteUser!.id)
      .map((row: any) => ({ ...row, pinnedOffline: Boolean(row.pinnedOffline) }));

    return res.json({ docs, query: rawQ });
  } catch (err: any) {
    console.error('Vault FTS5 search error:', err);
    return res.status(500).json({ error: 'Full-text vault search failed.' });
  }
});

suiteRouter.post('/vault', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const body = req.body || {};
    const title = String(body.title || '').trim();
    const docType = String(body.docType || 'Travel Document').trim();
    const contentText = String(body.contentText || '').trim();

    if (!title || !contentText) {
      return res.status(400).json({ error: 'Document title and searchable text content are required.' });
    }

    const id = `doc_${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const itineraryId = String(body.itineraryId || '').trim();
    const referenceNo = String(body.referenceNo || '').trim();
    const holderName = String(body.holderName || '').trim();
    const issueDate = String(body.issueDate || now.split('T')[0]).trim();
    const expiryDate = String(body.expiryDate || '').trim();
    const tags = String(body.tags || '').trim();
    const attachmentData = String(body.attachmentData || '').trim();
    const attachmentMime = String(body.attachmentMime || '').trim();
    const pinnedOffline = body.pinnedOffline ? 1 : 0;

    withTransaction(() => {
      suiteDb
        .prepare(
          `INSERT INTO suite_vault_docs
           (id, user_id, itinerary_id, doc_type, title, reference_no, holder_name, issue_date, expiry_date, tags, content_text, attachment_data, attachment_mime, pinned_offline, updated_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          id,
          req.suiteUser!.id,
          itineraryId,
          docType,
          title,
          referenceNo,
          holderName,
          issueDate,
          expiryDate,
          tags,
          contentText,
          attachmentData,
          attachmentMime,
          pinnedOffline,
          now,
          now
        );

      suiteDb
        .prepare(
          `INSERT INTO suite_vault_fts (doc_id, user_id, title, doc_type, reference_no, holder_name, tags, content_text)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(id, req.suiteUser!.id, title, docType, referenceNo, holderName, tags, contentText);
    });

    return res.status(201).json({
      doc: {
        id,
        itineraryId,
        docType,
        title,
        referenceNo,
        holderName,
        issueDate,
        expiryDate,
        tags,
        contentText,
        attachmentData,
        attachmentMime,
        pinnedOffline: Boolean(pinnedOffline),
        updatedAt: now,
        createdAt: now,
      },
    });
  } catch (err: any) {
    console.error('Vault create error:', err);
    return res.status(500).json({ error: 'Failed to store travel document.' });
  }
});

suiteRouter.patch('/vault/:id/pin', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const pinned = req.body?.pinnedOffline ? 1 : 0;
    const now = new Date().toISOString();
    const result = suiteDb
      .prepare('UPDATE suite_vault_docs SET pinned_offline = ?, updated_at = ? WHERE id = ? AND user_id = ?')
      .run(pinned, now, req.params.id, req.suiteUser!.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Travel document not found.' });
    }
    return res.json({ id: req.params.id, pinnedOffline: Boolean(pinned), updatedAt: now });
  } catch (err: any) {
    console.error('Vault pin error:', err);
    return res.status(500).json({ error: 'Failed to update offline pin state.' });
  }
});

suiteRouter.delete('/vault/:id', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const deleted = withTransaction(() => {
      const r = suiteDb
        .prepare('DELETE FROM suite_vault_docs WHERE id = ? AND user_id = ?')
        .run(req.params.id, req.suiteUser!.id);
      if (r.changes > 0) {
        suiteDb
          .prepare('DELETE FROM suite_vault_fts WHERE doc_id = ? AND user_id = ?')
          .run(req.params.id, req.suiteUser!.id);
      }
      return r.changes;
    });

    if (deleted === 0) {
      return res.status(404).json({ error: 'Travel document not found.' });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch (err: any) {
    console.error('Vault delete error:', err);
    return res.status(500).json({ error: 'Failed to delete travel document.' });
  }
});

// ============================================================================
// 7. ADMINISTRATOR STUDIO — HOTEL TARIFF DIRECTORY & FULL SUITE BUNDLE EXPORT
// ============================================================================

suiteRouter.get('/admin/hotel-rates', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const rates = suiteDb
      .prepare(
        `SELECT id, hotel_name AS hotelName, destination, room_category AS roomCategory,
                board_basis AS boardBasis, contract_rate AS contractRate, rack_rate AS rackRate,
                currency, reservations_email AS reservationsEmail, phone,
                website_url AS websiteUrl, booking_com_url AS bookingComUrl,
                valid_until AS validUntil, notes, updated_at AS updatedAt, created_at AS createdAt
         FROM suite_hotel_rates
         WHERE user_id = ?
         ORDER BY updated_at DESC`
      )
      .all(req.suiteUser!.id);

    return res.json({ rates });
  } catch (err: any) {
    console.error('List admin hotel rates error:', err);
    return res.status(500).json({ error: 'Failed to load hotel contract rates.' });
  }
});

suiteRouter.post('/admin/hotel-rates', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const body = req.body || {};
    const rowsInput = Array.isArray(body.rates) ? body.rates : [body];
    if (rowsInput.length === 0) {
      return res.status(400).json({ error: 'At least one hotel rate record is required.' });
    }

    const now = new Date().toISOString();
    const inserted: any[] = [];

    const insertStmt = suiteDb.prepare(
      `INSERT INTO suite_hotel_rates
       (id, user_id, hotel_name, destination, room_category, board_basis, contract_rate, rack_rate, currency, reservations_email, phone, website_url, booking_com_url, valid_until, notes, updated_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    withTransaction(() => {
      for (const item of rowsInput.slice(0, 100)) {
        const hotelName = String(item?.hotelName || '').trim();
        const destination = String(item?.destination || '').trim();
        if (!hotelName || !destination) continue;

        const id = `hrate_${crypto.randomUUID().slice(0, 8)}`;
        const roomCategory = String(item?.roomCategory || 'Deluxe Room').trim();
        const boardBasis = String(item?.boardBasis || 'HB').trim();
        const contractRate = Math.max(0, Number(item?.contractRate) || 0);
        const rackRate = Math.max(0, Number(item?.rackRate) || 0);
        const currency = String(item?.currency || 'USD').trim().toUpperCase() || 'USD';
        const reservationsEmail = String(item?.reservationsEmail || '').trim();
        const phone = String(item?.phone || '').trim();
        const websiteUrl = String(item?.websiteUrl || '').trim();
        const bookingComUrl = String(item?.bookingComUrl || '').trim();
        const validUntil = String(item?.validUntil || '').trim();
        const notes = String(item?.notes || '').trim();

        insertStmt.run(
          id,
          req.suiteUser!.id,
          hotelName,
          destination,
          roomCategory,
          boardBasis,
          contractRate,
          rackRate,
          currency,
          reservationsEmail,
          phone,
          websiteUrl,
          bookingComUrl,
          validUntil,
          notes,
          now,
          now
        );

        inserted.push({
          id,
          hotelName,
          destination,
          roomCategory,
          boardBasis,
          contractRate,
          rackRate,
          currency,
          reservationsEmail,
          phone,
          websiteUrl,
          bookingComUrl,
          validUntil,
          notes,
          updatedAt: now,
          createdAt: now,
        });
      }
    });

    if (inserted.length === 0) {
      return res.status(400).json({ error: 'Hotel name and destination are required.' });
    }

    return res.status(201).json({
      rate: inserted[0],
      rates: inserted,
      importedCount: inserted.length,
    });
  } catch (err: any) {
    console.error('Create admin hotel rate error:', err);
    return res.status(500).json({ error: 'Failed to save hotel rate record.' });
  }
});

suiteRouter.put('/admin/hotel-rates/:id', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const body = req.body || {};
    const hotelName = String(body.hotelName || '').trim();
    const destination = String(body.destination || '').trim();
    if (!hotelName || !destination) {
      return res.status(400).json({ error: 'Hotel name and destination are required.' });
    }

    const now = new Date().toISOString();
    const result = suiteDb
      .prepare(
        `UPDATE suite_hotel_rates
         SET hotel_name = ?, destination = ?, room_category = ?, board_basis = ?,
             contract_rate = ?, rack_rate = ?, currency = ?, reservations_email = ?,
             phone = ?, website_url = ?, booking_com_url = ?, valid_until = ?,
             notes = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      )
      .run(
        hotelName,
        destination,
        String(body.roomCategory || 'Deluxe Room').trim(),
        String(body.boardBasis || 'HB').trim(),
        Math.max(0, Number(body.contractRate) || 0),
        Math.max(0, Number(body.rackRate) || 0),
        String(body.currency || 'USD').trim().toUpperCase() || 'USD',
        String(body.reservationsEmail || '').trim(),
        String(body.phone || '').trim(),
        String(body.websiteUrl || '').trim(),
        String(body.bookingComUrl || '').trim(),
        String(body.validUntil || '').trim(),
        String(body.notes || '').trim(),
        now,
        req.params.id,
        req.suiteUser!.id
      );

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Hotel rate record not found.' });
    }

    return res.json({
      rate: {
        id: req.params.id,
        hotelName,
        destination,
        roomCategory: String(body.roomCategory || 'Deluxe Room').trim(),
        boardBasis: String(body.boardBasis || 'HB').trim(),
        contractRate: Math.max(0, Number(body.contractRate) || 0),
        rackRate: Math.max(0, Number(body.rackRate) || 0),
        currency: String(body.currency || 'USD').trim().toUpperCase() || 'USD',
        reservationsEmail: String(body.reservationsEmail || '').trim(),
        phone: String(body.phone || '').trim(),
        websiteUrl: String(body.websiteUrl || '').trim(),
        bookingComUrl: String(body.bookingComUrl || '').trim(),
        validUntil: String(body.validUntil || '').trim(),
        notes: String(body.notes || '').trim(),
        updatedAt: now,
      },
    });
  } catch (err: any) {
    console.error('Update admin hotel rate error:', err);
    return res.status(500).json({ error: 'Failed to update hotel rate.' });
  }
});

suiteRouter.delete('/admin/hotel-rates/:id', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const result = suiteDb
      .prepare('DELETE FROM suite_hotel_rates WHERE id = ? AND user_id = ?')
      .run(req.params.id, req.suiteUser!.id);

    if (result.changes === 0) {
      return res.status(404).json({ error: 'Hotel rate record not found.' });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch (err: any) {
    console.error('Delete admin hotel rate error:', err);
    return res.status(500).json({ error: 'Failed to delete hotel rate.' });
  }
});

suiteRouter.get('/admin/export-bundle', requireSuiteAuth, (req: SuiteAuthenticatedRequest, res) => {
  try {
    const itineraries = suiteDb
      .prepare('SELECT data_json FROM suite_itineraries WHERE user_id = ? ORDER BY updated_at DESC')
      .all(req.suiteUser!.id)
      .map((r: any) => JSON.parse(r.data_json));

    const photos = suiteDb
      .prepare(
        `SELECT id, destination, title, caption, image_url AS imageUrl, tags, created_at AS createdAt
         FROM suite_gallery_photos WHERE user_id = ? ORDER BY created_at DESC`
      )
      .all(req.suiteUser!.id);

    const hotelRates = suiteDb
      .prepare(
        `SELECT id, hotel_name AS hotelName, destination, room_category AS roomCategory,
                board_basis AS boardBasis, contract_rate AS contractRate, rack_rate AS rackRate,
                currency, reservations_email AS reservationsEmail, phone,
                website_url AS websiteUrl, booking_com_url AS bookingComUrl,
                valid_until AS validUntil, notes, updated_at AS updatedAt, created_at AS createdAt
         FROM suite_hotel_rates WHERE user_id = ? ORDER BY updated_at DESC`
      )
      .all(req.suiteUser!.id);

    return res.json({
      exportedAt: new Date().toISOString(),
      suite: 'Hansana Tours Itinerary Suite',
      itineraries,
      photos,
      hotelRates,
    });
  } catch (err: any) {
    console.error('Export suite bundle error:', err);
    return res.status(500).json({ error: 'Failed to export suite backup.' });
  }
});

// ============================================================================
// 8. AI GOOGLE VIDS & GOOGLE FLOW VIDEO STORYBOARD GENERATOR
// ============================================================================

suiteRouter.post('/ai/video-storyboard', requireSuiteAuth, async (req: SuiteAuthenticatedRequest, res) => {
  try {
    const {
      title = 'Sri Lanka Luxury Private Circuit',
      overview = '',
      clientName = '',
      days = [],
      aspectRatio = '16:9',
      style = 'Cinematic Luxury Travel Documentary',
      musicMood = 'Warm Tropical Acoustic & Strings',
    } = req.body || {};

    if (!Array.isArray(days) || days.length === 0) {
      return res.status(400).json({ error: 'Select an itinerary with at least one day to generate a video storyboard.' });
    }

    const ai = getGeminiClient();
    const daySummaries = days
      .slice(0, 12)
      .map(
        (d: any) =>
          `Day ${d.dayNumber} (${d.destination}): ${d.title}. Morning: ${d.morning}. Afternoon: ${d.afternoon}. Evening: ${d.evening}. Hotel: ${d.accommodation}.`
      )
      .join('\n');

    const prompt = `You are an executive travel film director for Hansana Tours And Travels PVT LTD creating a video package for both Google Vids (storyboard + AI voiceover script) and Google Flow / Veo (cinematic AI video clip prompts).

Itinerary Title: ${title}
Client: ${clientName || 'VIP Guests'}
Overview: ${overview}
Aspect Ratio: ${aspectRatio}
Visual Style: ${style}
Music Mood: ${musicMood}

Day-by-Day Schedule:
${daySummaries}

Return compact, strictly valid JSON with:
1. videoTitle: Compelling luxury film title
2. tagline: 1-line subtitle for opening title card
3. musicMood: Suggested soundtrack style
4. narrationScript: Complete continuous voiceover script ready to paste into Google Vids
5. googleVidsOutline: Concise scene-by-scene production outline for Google Vids (intro, transitions, CTA)
6. scenes: Array matching each itinerary day with dayNumber, headline, durationSec (4-8), narration (1-2 sentences), onScreenCaption (short overlay text), googleFlowPrompt (detailed cinematic prompt for Google Flow / Veo describing subject, Sri Lankan scenery, camera movement like aerial drone or slow gimbal push, golden hour lighting, ${aspectRatio} framing), and googleVidsCue (matching B-roll & transition suggestion).`;

    const response = await generateContentWithRetry(ai, {
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            videoTitle: { type: Type.STRING },
            tagline: { type: Type.STRING },
            musicMood: { type: Type.STRING },
            narrationScript: { type: Type.STRING },
            googleVidsOutline: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  dayNumber: { type: Type.NUMBER },
                  headline: { type: Type.STRING },
                  durationSec: { type: Type.NUMBER },
                  narration: { type: Type.STRING },
                  onScreenCaption: { type: Type.STRING },
                  googleFlowPrompt: { type: Type.STRING },
                  googleVidsCue: { type: Type.STRING },
                },
                required: [
                  'dayNumber',
                  'headline',
                  'durationSec',
                  'narration',
                  'onScreenCaption',
                  'googleFlowPrompt',
                  'googleVidsCue',
                ],
              },
            },
          },
          required: ['videoTitle', 'tagline', 'musicMood', 'narrationScript', 'googleVidsOutline', 'scenes'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    if (!parsed.videoTitle || !Array.isArray(parsed.scenes)) {
      return res.status(502).json({ error: 'AI returned an incomplete video storyboard. Please retry.' });
    }

    return res.json({ storyboard: parsed });
  } catch (err: any) {
    const parsed = parseGeminiError(err);
    console.warn(`AI video storyboard fallback active (${parsed.status}): ${parsed.message}`);
    if (parsed.isTransient || parsed.status === 503 || parsed.status === 504 || parsed.status === 429) {
      const {
        title = 'Sri Lanka Luxury Private Circuit',
        overview = '',
        clientName = '',
        days = [],
        aspectRatio = '16:9',
        style = 'Cinematic Luxury Travel Documentary',
        musicMood = 'Warm Tropical Acoustic & Strings',
      } = req.body || {};

      const scenes = (Array.isArray(days) ? days : []).slice(0, 12).map((d: any, idx: number) => ({
        dayNumber: Number(d.dayNumber) || idx + 1,
        headline: d.title || `Day ${idx + 1}: ${d.destination || 'Sri Lanka'}`,
        durationSec: 5,
        narration: `Welcome to ${d.destination || 'Sri Lanka'}, where ${String(d.morning || 'private cultural and scenic discoveries await').slice(0, 120)} before unwinding at ${d.accommodation || 'your boutique retreat'}.`,
        onScreenCaption: `${d.destination || 'Sri Lanka'} · ${d.accommodation || 'Boutique Luxury'}`,
        googleFlowPrompt: `${style} shot in ${aspectRatio} framing of ${d.destination || 'Sri Lanka'} (${d.title || ''}). Golden-hour light, slow aerial drone reveal transitioning to stabilized gimbal tracking across iconic scenery near ${d.accommodation || 'luxury resort'}. Crisp 4K cinema color grade.`,
        googleVidsCue: `Fade in destination photo (${d.destination || 'Sri Lanka'}) with gentle zoom, lower-third title card, smooth cross-dissolve.`,
      }));

      const narrationScript = [
        `Prepared exclusively for ${clientName || 'our VIP guests'} by Hansana Tours And Travels PVT LTD.`,
        overview || `Discover ${title} across ${scenes.length} unforgettable days.`,
        ...scenes.map((s) => `Day ${s.dayNumber}: ${s.narration}`),
        `Begin your private Sri Lanka journey with Hansana Tours And Travels PVT LTD.`,
      ].join('\n\n');

      const googleVidsOutline = [
        `1. Opening Title (3s): "${title}" — Client: ${clientName || 'VIP Guests'} | Soundtrack: ${musicMood}`,
        ...scenes.map((s) => `2.${s.dayNumber}. Scene ${s.dayNumber} (${s.durationSec}s): ${s.headline} — ${s.googleVidsCue}`),
        `3. Closing Card (3s): Hansana Tours And Travels PVT LTD · Bespoke Private Chauffeur-Guided Luxury`,
      ].join('\n');

      return res.json({
        storyboard: {
          videoTitle: title,
          tagline: `A Bespoke ${scenes.length}-Day Private Journey for ${clientName || 'VIP Guests'}`,
          musicMood,
          narrationScript,
          googleVidsOutline,
          scenes,
          fallback: true,
        },
      });
    }
    return res.status(parsed.status).json({ error: parsed.message });
  }
});

