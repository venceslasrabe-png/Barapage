import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  CANONICAL_PAGE_ORDER,
  DEFAULT_COURSE_AVATAR_URL,
  DEFAULT_IMAGES,
  DEFAULT_LOGO_URL,
  THEME_PRESETS,
  slugify,
} from './src/shared/types.ts';
import type {
  AffiliatePartner,
  AffiliateSettings,
  AutomationRule,
  BlogPost,
  CouponItem,
  CourseItem,
  CrmContact,
  CrmTag,
  EmailBroadcast,
  EmailCampaign,
  FunnelBriefInput,
  FunnelLead,
  FunnelProject,
  InterviewNote,
  MobileMoneyProviderId,
  MobileMoneyTransaction,
  ProductItem,
} from './src/shared/types.ts';
import { SEED_FUNNELS } from './src/shared/seedData.ts';
import {
  SEED_AFFILIATES,
  SEED_AFFILIATE_SETTINGS,
  SEED_AUTOMATIONS,
  SEED_BLOG_POSTS,
  SEED_BROADCASTS,
  SEED_CAMPAIGNS,
  SEED_CONTACTS,
  SEED_COUPONS,
  SEED_COURSES,
  SEED_PRODUCTS,
  SEED_TAGS,
} from './server/workspaceSeed.ts';
import {
  ALLOWED_PROVIDER_IDS,
  ProviderNotConfiguredError,
  checkMobileMoneyPaymentStatus,
  getProvidersStatus,
  initiateMobileMoneyPayment,
  normalizeMsisdn,
  verifyWaveWebhookSignature,
} from './server/mobileMoney.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

const ALLOWED_MEDIA_MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/x-png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/pjpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
  'image/bmp': 'bmp',
  'image/x-ms-bmp': 'bmp',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/tiff': 'tiff',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/x-m4v': 'm4v',
};

const SAFE_MEDIA_FILENAME = /^[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif|svg|avif|bmp|heic|heif|tiff|mp4|webm|mov|m4v)$/;

interface BrandAssets {
  logoUrl?: string;
  heroVideoUrl?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
}

interface StoreData {
  funnels: FunnelProject[];
  leads: FunnelLead[];
  interviews: InterviewNote[];
  brandAssets: BrandAssets;
  transactions: MobileMoneyTransaction[];
  contacts: CrmContact[];
  tags: CrmTag[];
  broadcasts: EmailBroadcast[];
  campaigns: EmailCampaign[];
  products: ProductItem[];
  coupons: CouponItem[];
  courses: CourseItem[];
  blogPosts: BlogPost[];
  automations: AutomationRule[];
  affiliates: AffiliatePartner[];
  affiliateSettings: AffiliateSettings;
}

function defaultStore(): StoreData {
  return {
    funnels: [...SEED_FUNNELS],
    leads: [],
    interviews: [],
    brandAssets: { logoUrl: DEFAULT_LOGO_URL },
    transactions: [],
    contacts: [...SEED_CONTACTS],
    tags: [...SEED_TAGS],
    broadcasts: [...SEED_BROADCASTS],
    campaigns: [...SEED_CAMPAIGNS],
    products: [...SEED_PRODUCTS],
    coupons: [...SEED_COUPONS],
    courses: [...SEED_COURSES],
    blogPosts: [...SEED_BLOG_POSTS],
    automations: [...SEED_AUTOMATIONS],
    affiliates: [...SEED_AFFILIATES],
    affiliateSettings: { ...SEED_AFFILIATE_SETTINGS },
  };
}

function ensureStore(): StoreData {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      const initial = defaultStore();
      fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf-8')
      .replaceAll('/src/assets/images/target_entreprise_1798335307192.jpg', DEFAULT_IMAGES.entreprise)
      .replaceAll('/src/assets/images/target_pme_1798335306940.jpg', DEFAULT_IMAGES.pme);
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    const hydrated: StoreData = {
      funnels: Array.isArray(parsed.funnels) && parsed.funnels.length > 0 ? parsed.funnels : [...SEED_FUNNELS],
      leads: Array.isArray(parsed.leads) ? parsed.leads : [],
      interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
      brandAssets:
        parsed.brandAssets && typeof parsed.brandAssets === 'object'
          ? { ...parsed.brandAssets, logoUrl: parsed.brandAssets.logoUrl || DEFAULT_LOGO_URL }
          : { logoUrl: DEFAULT_LOGO_URL },
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [...SEED_CONTACTS],
      tags: Array.isArray(parsed.tags) ? parsed.tags : [...SEED_TAGS],
      broadcasts: Array.isArray(parsed.broadcasts) ? parsed.broadcasts : [...SEED_BROADCASTS],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [...SEED_CAMPAIGNS],
      products: Array.isArray(parsed.products)
        ? parsed.products.map((p) => {
            if (p.coverUrl) return p;
            const seed = SEED_PRODUCTS.find((s) => s.id === p.id);
            return { ...p, coverUrl: seed?.coverUrl || DEFAULT_IMAGES.demo };
          })
        : [...SEED_PRODUCTS],
      coupons: Array.isArray(parsed.coupons) ? parsed.coupons : [...SEED_COUPONS],
      courses: Array.isArray(parsed.courses)
        ? parsed.courses.map((c) => {
            if (c.instructorAvatarUrl) return c;
            const seed = SEED_COURSES.find((s) => s.id === c.id);
            return {
              ...c,
              instructorAvatarUrl: seed?.instructorAvatarUrl || DEFAULT_COURSE_AVATAR_URL,
            };
          })
        : [...SEED_COURSES],
      blogPosts: Array.isArray(parsed.blogPosts) ? parsed.blogPosts : [...SEED_BLOG_POSTS],
      automations: Array.isArray(parsed.automations) ? parsed.automations : [...SEED_AUTOMATIONS],
      affiliates: Array.isArray(parsed.affiliates) ? parsed.affiliates : [...SEED_AFFILIATES],
      affiliateSettings:
        parsed.affiliateSettings && typeof parsed.affiliateSettings === 'object'
          ? { ...SEED_AFFILIATE_SETTINGS, ...parsed.affiliateSettings }
          : { ...SEED_AFFILIATE_SETTINGS },
    };
    return hydrated;
  } catch (err) {
    console.error('Erreur lors du chargement du store JSON:', err);
    return defaultStore();
  }
}

function persistStore(store: StoreData): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Erreur lors de la sauvegarde du store JSON:', err);
  }
}

let store = ensureStore();

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('La clé API Gemini n’est pas configurée sur le serveur.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function parseModelJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText || '').trim();
  if (!cleaned) {
    throw new Error('Réponse vide reçue du modèle IA.');
  }
  const withoutFence = cleaned
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(withoutFence) as T;
  } catch {
    const firstBrace = withoutFence.indexOf('{');
    const lastBrace = withoutFence.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(withoutFence.slice(firstBrace, lastBrace + 1)) as T;
      } catch {
        // fall through to clear French error
      }
    }
    throw new Error('Le modèle IA a renvoyé une réponse incomplète. Veuillez réessayer.');
  }
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('non configurée')) {
    return {
      status: 400,
      message:
        'Vérifiez que la clé API Gemini est bien définie dans Settings > Secrets puis réessayez.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Le quota de génération IA est momentanément atteint. Veuillez patienter quelques secondes et réessayer.',
    };
  }
  return {
    status: 500,
    message: `La génération IA a échoué : ${raw}`,
  };
}

const funnelContentSchema = {
  type: 'object',
  properties: {
    capture: {
      type: 'object',
      properties: {
        kicker: { type: 'string' },
        headline: { type: 'string' },
        subheadline: { type: 'string' },
        bullets: { type: 'array', items: { type: 'string' } },
        formTitle: { type: 'string' },
        namePlaceholder: { type: 'string' },
        contactPlaceholder: { type: 'string' },
        ctaLabel: { type: 'string' },
        reassurance: { type: 'string' },
      },
      required: [
        'kicker',
        'headline',
        'subheadline',
        'bullets',
        'formTitle',
        'namePlaceholder',
        'contactPlaceholder',
        'ctaLabel',
        'reassurance',
      ],
    },
    remerciement: {
      type: 'object',
      properties: {
        kicker: { type: 'string' },
        headline: { type: 'string' },
        message: { type: 'string' },
        nextSteps: { type: 'array', items: { type: 'string' } },
        ctaLabel: { type: 'string' },
        secondaryNote: { type: 'string' },
      },
      required: ['kicker', 'headline', 'message', 'nextSteps', 'ctaLabel', 'secondaryNote'],
    },
    vente: {
      type: 'object',
      properties: {
        kicker: { type: 'string' },
        headline: { type: 'string' },
        subheadline: { type: 'string' },
        primaryCtaLabel: { type: 'string' },
        priceLabel: { type: 'string' },
        priceNote: { type: 'string' },
        problemTitle: { type: 'string' },
        problemText: { type: 'string' },
        solutionTitle: { type: 'string' },
        solutionText: { type: 'string' },
        featuresTitle: { type: 'string' },
        features: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              description: { type: 'string' },
            },
            required: ['title', 'description'],
          },
        },
        testimonial: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            role: { type: 'string' },
            quote: { type: 'string' },
          },
          required: ['name', 'role', 'quote'],
        },
        guaranteeTitle: { type: 'string' },
        guaranteeText: { type: 'string' },
        faqTitle: { type: 'string' },
        faq: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              answer: { type: 'string' },
            },
            required: ['question', 'answer'],
          },
        },
        closingHeadline: { type: 'string' },
        closingText: { type: 'string' },
      },
      required: [
        'kicker',
        'headline',
        'subheadline',
        'primaryCtaLabel',
        'priceLabel',
        'priceNote',
        'problemTitle',
        'problemText',
        'solutionTitle',
        'solutionText',
        'featuresTitle',
        'features',
        'testimonial',
        'guaranteeTitle',
        'guaranteeText',
        'faqTitle',
        'faq',
        'closingHeadline',
        'closingText',
      ],
    },
  },
  required: ['capture', 'remerciement', 'vente'],
};

function makeUniqueSlug(base: string, existingId?: string): string {
  const root = slugify(base);
  let candidate = root;
  let counter = 2;
  while (store.funnels.some((f) => f.slug === candidate && f.id !== existingId)) {
    candidate = `${root}-${counter}`;
    counter += 1;
  }
  return candidate;
}

const app = express();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// Routes accessibles aux visiteurs ; tout le reste de /api est réservé
const PUBLIC_API: Array<[string, RegExp]> = [
  ['GET', /^\/api\/funnels\/[^/]+$/],
  ['POST', /^\/api\/funnels\/[^/]+\/view$/],
  ['POST', /^\/api\/leads$/],
  ['GET', /^\/api\/brand$/],
  ['GET', /^\/api\/media\/[^/]+$/],
  ['GET', /^\/api\/payments\/providers$/],
  ['POST', /^\/api\/payments\/initiate$/],
  ['GET', /^\/api\/payments\/status\/[^/]+$/],
  ['POST', /^\/api\/payments\/webhooks\/[^/]+$/],
];

function isAdmin(req: express.Request): boolean {
  if (!ADMIN_PASSWORD) return false;
  const expected = 'Basic ' + Buffer.from(`admin:${ADMIN_PASSWORD}`).toString('base64');
  return req.headers.authorization === expected;
}

app.get('/admin', (req, res) => {
  if (isAdmin(req)) return res.redirect('/');
  res.set('WWW-Authenticate', 'Basic realm="Bara Page"').status(401).send('Accès réservé');
});

app.use((req, res, next) => {
  if (process.env.NODE_ENV !== 'production') return next();
  const p = req.path.toLowerCase().replace(/\/+$/, '');
  if (!p.startsWith('/api')) return next();
  if (isAdmin(req) || PUBLIC_API.some(([m, r]) => m === req.method && r.test(p))) return next();
  res.status(401).json({ error: 'Accès réservé.' });
});
app.use(
  express.json({
    limit: '6mb',
    verify: (req, _res, buf) => {
      if (String(req.url || '').startsWith('/api/payments/webhooks/')) {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      }
    },
  })
);

// JSON base64 image upload (avoids proxy/WAF issues with raw image/* binary request bodies)
app.post('/api/upload-media-json', (req, res) => {
  try {
    const rawType = String(req.body?.mimeType || '').split(';')[0].trim().toLowerCase();
    const rawBase64 = String(req.body?.dataBase64 || '').trim();
    const ext = ALLOWED_MEDIA_MIME_EXT[rawType];
    if (!ext || rawType.startsWith('video/')) {
      res.status(400).json({
        error: 'Format d’image non pris en charge. Utilisez PNG, JPG, WebP, GIF, SVG, AVIF ou BMP.',
      });
      return;
    }
    const cleanBase64 = rawBase64.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
    if (!cleanBase64) {
      res.status(400).json({ error: 'Fichier image vide ou illisible.' });
      return;
    }
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0) {
      res.status(400).json({ error: 'Contenu image invalide.' });
      return;
    }
    if (buffer.length > 5 * 1024 * 1024) {
      res.status(413).json({ error: 'Image trop volumineuse après compression (max 5 Mo).' });
      return;
    }
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const filename = `media-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({
      url: `/api/media/${filename}`,
      mimeType: rawType,
      size: buffer.length,
      kind: 'image',
    });
  } catch (err) {
    console.error('Erreur upload-media-json:', err);
    res.status(500).json({ error: 'Impossible d’enregistrer l’image sur le serveur.' });
  }
});

// Binary desktop media upload for logos, images, and videos (MP4/WebM/MOV up to 60 MB)
app.post(
  '/api/upload-media',
  express.raw({
    type: Object.keys(ALLOWED_MEDIA_MIME_EXT),
    limit: '60mb',
  }),
  (req, res) => {
    const rawType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const ext = ALLOWED_MEDIA_MIME_EXT[rawType];
    if (!ext) {
      res.status(400).json({
        error: 'Format non pris en charge. Utilisez PNG, JPG, WebP, SVG, GIF, MP4, WebM ou MOV.',
      });
      return;
    }
    const body = req.body as Buffer;
    if (!Buffer.isBuffer(body) || body.length === 0) {
      res.status(400).json({ error: 'Fichier vide ou illisible.' });
      return;
    }
    try {
      if (!fs.existsSync(UPLOADS_DIR)) {
        fs.mkdirSync(UPLOADS_DIR, { recursive: true });
      }
      const filename = `media-${crypto.randomUUID()}.${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, filename);
      fs.writeFileSync(targetPath, body);
      res.status(201).json({
        url: `/api/media/${filename}`,
        mimeType: rawType,
        size: body.length,
        kind: rawType.startsWith('video/') ? 'video' : 'image',
      });
    } catch (err) {
      console.error('Erreur upload-media:', err);
      res.status(500).json({ error: 'Impossible d’enregistrer le fichier sur le serveur.' });
    }
  }
);

app.get('/api/media/:filename', (req, res) => {
  const filename = req.params.filename;
  if (!SAFE_MEDIA_FILENAME.test(filename)) {
    res.status(400).json({ error: 'Nom de fichier invalide.' });
    return;
  }
  const filePath = path.resolve(UPLOADS_DIR, filename);
  if (!filePath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Média introuvable.' });
    return;
  }
  // Security headers for uploaded SVGs
  if (filename.endsWith('.svg')) {
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src data:; style-src 'unsafe-inline'");
    res.setHeader('X-Content-Type-Options', 'nosniff');
  }
  res.sendFile(filePath);
});

app.get('/api/brand', (_req, res) => {
  res.json({ brandAssets: store.brandAssets || {} });
});

app.post('/api/brand', (req, res) => {
  const { logoUrl, heroVideoUrl, whatsappNumber, whatsappMessage } = (req.body || {}) as BrandAssets;
  const next: BrandAssets = { ...store.brandAssets };
  if (logoUrl !== undefined) {
    next.logoUrl = typeof logoUrl === 'string' && logoUrl.trim() ? logoUrl.trim() : undefined;
  }
  if (heroVideoUrl !== undefined) {
    next.heroVideoUrl =
      typeof heroVideoUrl === 'string' && heroVideoUrl.trim() ? heroVideoUrl.trim() : undefined;
  }
  if (whatsappNumber !== undefined) {
    next.whatsappNumber =
      typeof whatsappNumber === 'string' && whatsappNumber.trim() ? whatsappNumber.trim() : undefined;
  }
  if (whatsappMessage !== undefined) {
    next.whatsappMessage =
      typeof whatsappMessage === 'string' && whatsappMessage.trim()
        ? whatsappMessage.trim()
        : undefined;
  }
  store.brandAssets = next;
  persistStore(store);
  res.json({ brandAssets: store.brandAssets });
});

// --- Mobile Money API routes ---
const ALLOWED_CURRENCIES = new Set(['XAF', 'XOF', 'CDF', 'EUR']);
const SERVER_PLAN_PRICES: Record<'pro' | 'agence', { XAF: number; XOF: number; CDF: number; EUR: number }> = {
  pro: { XAF: 9500, XOF: 9500, CDF: 42000, EUR: 15 },
  agence: { XAF: 29000, XOF: 29000, CDF: 130000, EUR: 45 },
};

app.get('/api/payments/providers', (_req, res) => {
  res.json({ providers: getProvidersStatus() });
});

app.get('/api/payments/transactions', (req, res) => {
  const funnelId = typeof req.query.funnelId === 'string' ? req.query.funnelId.trim() : '';
  const list = funnelId
    ? store.transactions.filter((t) => t.funnelId === funnelId)
    : store.transactions;
  res.json({ transactions: list.slice(0, 50) });
});

app.post('/api/payments/initiate', async (req, res) => {
  const body = (req.body || {}) as {
    provider?: string;
    phoneNumber?: string;
    amount?: number;
    currency?: string;
    purpose?: string;
    planId?: string;
    funnelId?: string;
    customerName?: string;
    description?: string;
  };

  const provider = String(body.provider || '') as MobileMoneyProviderId;
  if (!ALLOWED_PROVIDER_IDS.has(provider)) {
    res.status(400).json({ error: 'Opérateur Mobile Money non reconnu.' });
    return;
  }

  const msisdn = normalizeMsisdn(String(body.phoneNumber || ''));
  if (msisdn.length < 8 || msisdn.length > 15) {
    res.status(400).json({ error: 'Saisissez un numéro Mobile Money complet avec indicatif pays.' });
    return;
  }

  const currencyRaw = String(body.currency || 'XAF').toUpperCase();
  const currency = (ALLOWED_CURRENCIES.has(currencyRaw) ? currencyRaw : 'XAF') as
    | 'XAF'
    | 'XOF'
    | 'CDF'
    | 'EUR';
  const purpose = body.purpose === 'subscription' ? 'subscription' : 'funnel_order';

  let amount = Number(body.amount);
  let planId: 'pro' | 'agence' | undefined;
  let description = String(body.description || 'Paiement Bara Page').trim().slice(0, 120);

  if (purpose === 'subscription') {
    if (body.planId !== 'pro' && body.planId !== 'agence') {
      res.status(400).json({ error: 'Formule d’abonnement invalide.' });
      return;
    }
    planId = body.planId;
    // Server-authoritative plan pricing prevents client-side amount tampering
    amount = SERVER_PLAN_PRICES[planId][currency];
    description = `Abonnement Bara Page ${planId === 'pro' ? 'Pro' : 'Agence'}`;
  } else {
    if (!Number.isFinite(amount) || amount <= 0 || amount > 50_000_000) {
      res.status(400).json({ error: 'Montant de commande invalide.' });
      return;
    }
    if (body.funnelId && !store.funnels.some((f) => f.id === body.funnelId)) {
      res.status(404).json({ error: 'Tunnel associé introuvable.' });
      return;
    }
  }

  const referenceId = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const result = await initiateMobileMoneyPayment({
      referenceId,
      provider,
      amount,
      currency,
      phoneNumber: `+${msisdn}`,
      description,
      customerName: body.customerName ? String(body.customerName).trim().slice(0, 120) : undefined,
    });

    const tx: MobileMoneyTransaction = {
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      referenceId,
      provider,
      providerTransactionId: result.providerTransactionId,
      checkoutUrl: result.checkoutUrl,
      amount,
      currency,
      phoneNumber: `+${msisdn}`,
      purpose,
      planId,
      funnelId: body.funnelId ? String(body.funnelId) : undefined,
      customerName: body.customerName ? String(body.customerName).trim().slice(0, 120) : undefined,
      description,
      status: result.status,
      mode: result.mode,
      statusMessage: result.statusMessage,
      createdAt: now,
      updatedAt: now,
    };

    store.transactions.unshift(tx);
    persistStore(store);
    res.status(201).json({ transaction: tx });
  } catch (err) {
    if (err instanceof ProviderNotConfiguredError) {
      res.status(503).json({
        error: err.message,
        code: 'PROVIDER_NOT_CONFIGURED',
        missingEnvVars: err.missingEnvVars,
      });
      return;
    }
    console.error('Erreur initiate payment:', err);
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Erreur de communication avec l’opérateur Mobile Money.',
    });
  }
});

app.get('/api/payments/status/:referenceId', async (req, res) => {
  const ref = String(req.params.referenceId || '').trim();
  const tx = store.transactions.find((t) => t.referenceId === ref);
  if (!tx) {
    res.status(404).json({ error: 'Transaction introuvable.' });
    return;
  }

  if (tx.status === 'pending') {
    try {
      const updated = await checkMobileMoneyPaymentStatus(tx);
      tx.status = updated.status;
      tx.statusMessage = updated.statusMessage;
      tx.updatedAt = new Date().toISOString();
      persistStore(store);
    } catch (err) {
      console.error('Erreur check payment status:', err);
    }
  }

  res.json({ transaction: tx });
});

app.post('/api/payments/webhooks/:provider', async (req, res) => {
  const provider = String(req.params.provider || '') as MobileMoneyProviderId;
  if (!ALLOWED_PROVIDER_IDS.has(provider)) {
    res.status(400).json({ error: 'Opérateur invalide.' });
    return;
  }

  // Verify Wave HMAC signature when WAVE_WEBHOOK_SECRET is configured
  if (provider === 'wave') {
    const rawBody = (req as express.Request & { rawBody?: string }).rawBody || '';
    const sigHeader = req.headers['wave-signature'];
    const ok = verifyWaveWebhookSignature(rawBody, typeof sigHeader === 'string' ? sigHeader : undefined);
    if (!ok) {
      res.status(401).json({ error: 'Signature webhook invalide.' });
      return;
    }
  }

  const payload = (req.body || {}) as Record<string, unknown>;
  const dataObj = (payload.data as Record<string, unknown>) || {};
  const referenceId = String(
    payload.externalId ||
      payload.order_id ||
      payload.cpm_trans_id ||
      payload.client_reference ||
      dataObj.client_reference ||
      (dataObj.transaction as Record<string, unknown> | undefined)?.id ||
      ''
  ).trim();

  if (!referenceId) {
    res.status(200).json({ received: true, matched: false });
    return;
  }

  const tx = store.transactions.find((t) => t.referenceId === referenceId && t.provider === provider);
  if (!tx) {
    res.status(200).json({ received: true, matched: false });
    return;
  }

  // Always re-verify authoritative status directly with the provider API
  try {
    const check = await checkMobileMoneyPaymentStatus(tx);
    tx.status = check.status;
    tx.statusMessage = check.statusMessage;
    tx.updatedAt = new Date().toISOString();
    persistStore(store);
  } catch (err) {
    console.error('Webhook status verification error:', err);
  }

  res.status(200).json({ received: true, matched: true, status: tx.status });
});

app.get('/api/funnels', (_req, res) => {
  res.json({ funnels: store.funnels });
});

app.get('/api/funnels/:idOrSlug', (req, res) => {
  const key = req.params.idOrSlug;
  const funnel = store.funnels.find((f) => f.id === key || f.slug === key);
  if (!funnel) {
    res.status(404).json({ error: 'Tunnel introuvable.' });
    return;
  }
  const leadsCount = store.leads.filter((l) => l.funnelId === funnel.id).length;
  res.json({ funnel, leadsCount });
});

app.post('/api/funnels/:idOrSlug/view', (req, res) => {
  const key = req.params.idOrSlug;
  const funnel = store.funnels.find((f) => f.id === key || f.slug === key);
  if (!funnel) {
    res.status(404).json({ error: 'Tunnel introuvable.' });
    return;
  }
  funnel.viewsCount = (funnel.viewsCount || 0) + 1;
  persistStore(store);
  res.json({ viewsCount: funnel.viewsCount });
});

app.post('/api/funnels', (req, res) => {
  const body = req.body as Partial<FunnelProject>;
  if (!body || !body.title || !body.pages || !body.theme || !body.contact) {
    res.status(400).json({ error: 'Données de tunnel incomplètes.' });
    return;
  }

  const now = new Date().toISOString();
  const existingIdx = body.id ? store.funnels.findIndex((f) => f.id === body.id) : -1;

  if (existingIdx >= 0) {
    const existing = store.funnels[existingIdx];
    const updated: FunnelProject = {
      ...existing,
      ...body,
      id: existing.id,
      slug: body.slug ? makeUniqueSlug(body.slug, existing.id) : existing.slug,
      pageOrder: CANONICAL_PAGE_ORDER,
      updatedAt: now,
    };
    store.funnels[existingIdx] = updated;
    persistStore(store);
    res.json({ funnel: updated });
    return;
  }

  const id = `fnl-${crypto.randomUUID().slice(0, 8)}`;
  const created: FunnelProject = {
    ...(body as FunnelProject),
    id,
    slug: makeUniqueSlug(body.slug || body.title),
    status: body.status === 'publie' ? 'publie' : 'brouillon',
    pageOrder: CANONICAL_PAGE_ORDER,
    createdAt: now,
    updatedAt: now,
    viewsCount: 0,
  };
  store.funnels.unshift(created);
  persistStore(store);
  res.status(201).json({ funnel: created });
});

app.post('/api/funnels/:id/publish', (req, res) => {
  const funnel = store.funnels.find((f) => f.id === req.params.id);
  if (!funnel) {
    res.status(404).json({ error: 'Tunnel introuvable.' });
    return;
  }
  const requestedSlug = typeof req.body?.slug === 'string' && req.body.slug.trim() ? req.body.slug : funnel.title;
  funnel.slug = makeUniqueSlug(funnel.status === 'publie' && !req.body?.slug ? funnel.slug : requestedSlug, funnel.id);
  funnel.status = 'publie';
  funnel.publishedAt = new Date().toISOString();
  funnel.updatedAt = funnel.publishedAt;
  funnel.pageOrder = CANONICAL_PAGE_ORDER;
  persistStore(store);
  res.json({ funnel, publicPath: `?p=${funnel.slug}` });
});

app.delete('/api/funnels/:id', (req, res) => {
  const idx = store.funnels.findIndex((f) => f.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Tunnel introuvable.' });
    return;
  }
  store.funnels.splice(idx, 1);
  store.leads = store.leads.filter((l) => l.funnelId !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

app.post('/api/leads', (req, res) => {
  const { funnelId, name, contact, sourcePage, note } = req.body as Partial<FunnelLead>;
  if (!funnelId || !name || !contact) {
    res.status(400).json({ error: 'Veuillez renseigner votre nom et votre contact.' });
    return;
  }
  const matchedFunnel = store.funnels.find((f) => f.id === funnelId);
  if (!matchedFunnel) {
    res.status(404).json({ error: 'Tunnel associé introuvable.' });
    return;
  }
  const cleanName = String(name).trim().slice(0, 120);
  const cleanContact = String(contact).trim().slice(0, 160);
  const lead: FunnelLead = {
    id: `lead-${crypto.randomUUID().slice(0, 8)}`,
    funnelId,
    name: cleanName,
    contact: cleanContact,
    sourcePage: sourcePage === 'vente' || sourcePage === 'remerciement' ? sourcePage : 'capture',
    note: note ? String(note).trim().slice(0, 500) : undefined,
    createdAt: new Date().toISOString(),
  };
  store.leads.unshift(lead);

  // Sync funnel lead into the CRM Contacts directory automatically
  const isEmail = cleanContact.includes('@');
  const [firstName, ...rest] = cleanName.split(/\s+/);
  const autoTag = lead.sourcePage === 'vente' ? 'Demande de devis' : 'Prospect WhatsApp';
  if (!store.tags.some((t) => t.name === autoTag)) {
    store.tags.push({ id: `tag-${crypto.randomUUID().slice(0, 8)}`, name: autoTag, createdAt: lead.createdAt });
  }
  store.contacts.unshift({
    id: `ctc-${crypto.randomUUID().slice(0, 8)}`,
    firstName: firstName || cleanName,
    lastName: rest.join(' '),
    email: isEmail ? cleanContact : '',
    phone: isEmail ? '' : cleanContact,
    source: matchedFunnel.title,
    funnelId: matchedFunnel.id,
    tags: [autoTag],
    notes: lead.note,
    createdAt: lead.createdAt,
  });

  // Trigger counters for active automations matching this event
  store.automations.forEach((rule) => {
    if (!rule.active) return;
    if (
      (lead.sourcePage === 'capture' && rule.triggerType === 'inscription_tunnel') ||
      (lead.sourcePage === 'vente' && rule.triggerType === 'demande_devis')
    ) {
      rule.executionsCount += 1;
      rule.updatedAt = lead.createdAt;
    }
  });

  persistStore(store);
  res.status(201).json({ lead });
});

app.get('/api/leads/:funnelId', (req, res) => {
  const leads = store.leads.filter((l) => l.funnelId === req.params.funnelId);
  res.json({ leads });
});

app.get('/api/interviews', (_req, res) => {
  res.json({ interviews: store.interviews });
});

app.post('/api/interviews', (req, res) => {
  const { target, personName, businessContext, mainPain, paymentPreference, keyTakeaway } =
    req.body as Partial<InterviewNote>;
  if (!target || !personName || !mainPain) {
    res.status(400).json({ error: 'Renseignez la cible, le prénom et le problème principal.' });
    return;
  }
  const item: InterviewNote = {
    id: `itv-${crypto.randomUUID().slice(0, 8)}`,
    target,
    personName: String(personName).trim().slice(0, 120),
    businessContext: String(businessContext || '').trim().slice(0, 200),
    mainPain: String(mainPain).trim().slice(0, 500),
    paymentPreference: String(paymentPreference || '').trim().slice(0, 120),
    keyTakeaway: String(keyTakeaway || '').trim().slice(0, 400),
    createdAt: new Date().toISOString(),
  };
  store.interviews.unshift(item);
  persistStore(store);
  res.status(201).json({ interview: item });
});

app.delete('/api/interviews/:id', (req, res) => {
  store.interviews = store.interviews.filter((i) => i.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

// --- Systeme.io-style workspace API routes ---

app.get('/api/workspace', (_req, res) => {
  res.json({
    contacts: store.contacts,
    tags: store.tags,
    broadcasts: store.broadcasts,
    campaigns: store.campaigns,
    products: store.products,
    coupons: store.coupons,
    courses: store.courses,
    blogPosts: store.blogPosts,
    automations: store.automations,
    affiliates: store.affiliates,
    affiliateSettings: store.affiliateSettings,
  });
});

// Contacts & Tags
app.get('/api/contacts', (_req, res) => {
  res.json({ contacts: store.contacts, tags: store.tags });
});

app.post('/api/contacts', (req, res) => {
  const b = (req.body || {}) as Partial<CrmContact>;
  const firstName = String(b.firstName || '').trim().slice(0, 80);
  const email = String(b.email || '').trim().slice(0, 160);
  const phone = String(b.phone || '').trim().slice(0, 40);
  if (!firstName || (!email && !phone)) {
    res.status(400).json({ error: 'Renseignez le prénom ainsi qu’un e-mail ou numéro WhatsApp.' });
    return;
  }
  const now = new Date().toISOString();
  const tags = Array.isArray(b.tags)
    ? b.tags.map((t) => String(t).trim().slice(0, 48)).filter(Boolean)
    : [];
  tags.forEach((name) => {
    if (!store.tags.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      store.tags.push({ id: `tag-${crypto.randomUUID().slice(0, 8)}`, name, createdAt: now });
    }
  });
  const created: CrmContact = {
    id: `ctc-${crypto.randomUUID().slice(0, 8)}`,
    firstName,
    lastName: String(b.lastName || '').trim().slice(0, 80),
    email,
    phone,
    city: b.city ? String(b.city).trim().slice(0, 80) : undefined,
    source: String(b.source || 'Ajout manuel').trim().slice(0, 120),
    tags,
    notes: b.notes ? String(b.notes).trim().slice(0, 500) : undefined,
    createdAt: now,
  };
  store.contacts.unshift(created);
  persistStore(store);
  res.status(201).json({ contact: created, tags: store.tags });
});

app.put('/api/contacts/:id', (req, res) => {
  const idx = store.contacts.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Contact introuvable.' });
    return;
  }
  const b = (req.body || {}) as Partial<CrmContact>;
  const existing = store.contacts[idx];
  store.contacts[idx] = {
    ...existing,
    firstName: b.firstName !== undefined ? String(b.firstName).trim().slice(0, 80) : existing.firstName,
    lastName: b.lastName !== undefined ? String(b.lastName).trim().slice(0, 80) : existing.lastName,
    email: b.email !== undefined ? String(b.email).trim().slice(0, 160) : existing.email,
    phone: b.phone !== undefined ? String(b.phone).trim().slice(0, 40) : existing.phone,
    city: b.city !== undefined ? String(b.city).trim().slice(0, 80) : existing.city,
    tags: Array.isArray(b.tags) ? b.tags.map((t) => String(t).trim().slice(0, 48)).filter(Boolean) : existing.tags,
    notes: b.notes !== undefined ? String(b.notes).trim().slice(0, 500) : existing.notes,
  };
  persistStore(store);
  res.json({ contact: store.contacts[idx] });
});

app.delete('/api/contacts/:id', (req, res) => {
  store.contacts = store.contacts.filter((c) => c.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

app.post('/api/tags', (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 48);
  if (!name) {
    res.status(400).json({ error: 'Indiquez un nom de tag.' });
    return;
  }
  const exists = store.tags.find((t) => t.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    res.json({ tag: exists });
    return;
  }
  const created: CrmTag = {
    id: `tag-${crypto.randomUUID().slice(0, 8)}`,
    name,
    createdAt: new Date().toISOString(),
  };
  store.tags.push(created);
  persistStore(store);
  res.status(201).json({ tag: created });
});

app.delete('/api/tags/:id', (req, res) => {
  const target = store.tags.find((t) => t.id === req.params.id);
  store.tags = store.tags.filter((t) => t.id !== req.params.id);
  if (target) {
    store.contacts = store.contacts.map((c) => ({
      ...c,
      tags: c.tags.filter((name) => name !== target.name),
    }));
  }
  persistStore(store);
  res.json({ ok: true });
});

// Emails: Broadcasts & Campaigns
app.post('/api/emails/broadcasts', (req, res) => {
  const b = (req.body || {}) as Partial<EmailBroadcast>;
  const subject = String(b.subject || '').trim().slice(0, 180);
  if (!subject) {
    res.status(400).json({ error: 'L’objet du message est requis.' });
    return;
  }
  const audienceTag = String(b.audienceTag || 'Tous').trim().slice(0, 60);
  const matching =
    audienceTag === 'Tous'
      ? store.contacts.length
      : store.contacts.filter((c) => c.tags.includes(audienceTag)).length;
  const now = new Date().toISOString();
  const status = b.status === 'envoye' || b.status === 'programme' ? b.status : 'brouillon';
  const created: EmailBroadcast = {
    id: `brc-${crypto.randomUUID().slice(0, 8)}`,
    subject,
    preheader: String(b.preheader || '').trim().slice(0, 220),
    audienceTag,
    channel: b.channel === 'whatsapp' ? 'whatsapp' : 'email',
    body: String(b.body || '').trim().slice(0, 6000),
    status,
    recipientsCount: Math.max(matching, Number(b.recipientsCount) || 0),
    scheduledAt: status === 'programme' ? b.scheduledAt : undefined,
    sentAt: status === 'envoye' ? now : undefined,
    createdAt: now,
    updatedAt: now,
  };
  store.broadcasts.unshift(created);
  persistStore(store);
  res.status(201).json({ broadcast: created });
});

app.put('/api/emails/broadcasts/:id', (req, res) => {
  const idx = store.broadcasts.findIndex((x) => x.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Message introuvable.' });
    return;
  }
  const b = (req.body || {}) as Partial<EmailBroadcast>;
  const existing = store.broadcasts[idx];
  const nextStatus = b.status === 'envoye' || b.status === 'programme' || b.status === 'brouillon' ? b.status : existing.status;
  const now = new Date().toISOString();
  store.broadcasts[idx] = {
    ...existing,
    subject: b.subject !== undefined ? String(b.subject).trim().slice(0, 180) : existing.subject,
    preheader: b.preheader !== undefined ? String(b.preheader).trim().slice(0, 220) : existing.preheader,
    audienceTag: b.audienceTag !== undefined ? String(b.audienceTag).trim().slice(0, 60) : existing.audienceTag,
    channel: b.channel === 'whatsapp' || b.channel === 'email' ? b.channel : existing.channel,
    body: b.body !== undefined ? String(b.body).trim().slice(0, 6000) : existing.body,
    status: nextStatus,
    sentAt: nextStatus === 'envoye' ? existing.sentAt || now : existing.sentAt,
    updatedAt: now,
  };
  persistStore(store);
  res.json({ broadcast: store.broadcasts[idx] });
});

app.delete('/api/emails/broadcasts/:id', (req, res) => {
  store.broadcasts = store.broadcasts.filter((x) => x.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

app.post('/api/emails/campaigns', (req, res) => {
  const b = (req.body || {}) as Partial<EmailCampaign>;
  const name = String(b.name || '').trim().slice(0, 140);
  if (!name) {
    res.status(400).json({ error: 'Indiquez un nom de campagne.' });
    return;
  }
  const now = new Date().toISOString();
  const created: EmailCampaign = {
    id: `cmp-${crypto.randomUUID().slice(0, 8)}`,
    name,
    description: String(b.description || '').trim().slice(0, 300),
    active: Boolean(b.active ?? true),
    steps: Array.isArray(b.steps) && b.steps.length > 0
      ? b.steps.map((s) => ({
          id: s.id || `stp-${crypto.randomUUID().slice(0, 6)}`,
          delayDays: Math.max(0, Number(s.delayDays) || 0),
          subject: String(s.subject || '').trim().slice(0, 180),
          body: String(s.body || '').trim().slice(0, 4000),
        }))
      : [
          {
            id: `stp-${crypto.randomUUID().slice(0, 6)}`,
            delayDays: 0,
            subject: 'Bienvenue — votre accès',
            body: 'Merci pour votre inscription. Voici les informations promises.',
          },
        ],
    subscribersCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  store.campaigns.unshift(created);
  persistStore(store);
  res.status(201).json({ campaign: created });
});

app.put('/api/emails/campaigns/:id', (req, res) => {
  const idx = store.campaigns.findIndex((x) => x.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Campagne introuvable.' });
    return;
  }
  const b = (req.body || {}) as Partial<EmailCampaign>;
  const existing = store.campaigns[idx];
  store.campaigns[idx] = {
    ...existing,
    name: b.name !== undefined ? String(b.name).trim().slice(0, 140) : existing.name,
    description: b.description !== undefined ? String(b.description).trim().slice(0, 300) : existing.description,
    active: b.active !== undefined ? Boolean(b.active) : existing.active,
    steps: Array.isArray(b.steps)
      ? b.steps.map((s) => ({
          id: s.id || `stp-${crypto.randomUUID().slice(0, 6)}`,
          delayDays: Math.max(0, Number(s.delayDays) || 0),
          subject: String(s.subject || '').trim().slice(0, 180),
          body: String(s.body || '').trim().slice(0, 4000),
        }))
      : existing.steps,
    updatedAt: new Date().toISOString(),
  };
  persistStore(store);
  res.json({ campaign: store.campaigns[idx] });
});

app.delete('/api/emails/campaigns/:id', (req, res) => {
  store.campaigns = store.campaigns.filter((x) => x.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

app.post('/api/emails/draft-ai', async (req, res) => {
  try {
    const topic = String(req.body?.topic || '').trim();
    const channel = req.body?.channel === 'whatsapp' ? 'whatsapp' : 'email';
    if (!topic) {
      res.status(400).json({ error: 'Précisez le sujet du message à rédiger.' });
      return;
    }
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      generation_config: { thinking_level: 'minimal' },
      system_instruction:
        'Tu es un rédacteur commercial francophone basé en République du Congo. Rédige des messages courts, naturels et sans buzzwords. Réponds uniquement avec le JSON demandé.',
      input: `Rédige un ${channel === 'whatsapp' ? 'message WhatsApp court' : 'e-mail newsletter clair'} sur : "${topic}". Mentionne un appel à l'action concret (WhatsApp ou paiement Mobile Money MTN MoMo / Airtel Money selon le sujet).`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            subject: { type: 'string' },
            preheader: { type: 'string' },
            body: { type: 'string' },
          },
          required: ['subject', 'preheader', 'body'],
        },
      },
    });
    const parsed = parseModelJson<Record<string, unknown>>(interaction.output_text);
    res.json({ draft: parsed });
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Products & Coupons
app.post('/api/products', (req, res) => {
  const b = (req.body || {}) as Partial<ProductItem>;
  const name = String(b.name || '').trim().slice(0, 140);
  if (!name) {
    res.status(400).json({ error: 'Indiquez un nom de produit.' });
    return;
  }
  const now = new Date().toISOString();
  const created: ProductItem = {
    id: `prd-${crypto.randomUUID().slice(0, 8)}`,
    name,
    kind: b.kind === 'formation' || b.kind === 'service' || b.kind === 'physique' ? b.kind : 'numerique',
    priceAmount: Math.max(0, Number(b.priceAmount) || 0),
    currency: b.currency === 'EUR' || b.currency === 'XOF' || b.currency === 'CDF' ? b.currency : 'XAF',
    billing: b.billing === 'mensuel' ? 'mensuel' : 'unique',
    paymentMode: b.paymentMode === 'whatsapp' || b.paymentMode === 'devis' ? b.paymentMode : 'paiement',
    description: String(b.description || '').trim().slice(0, 600),
    coverUrl:
      typeof b.coverUrl === 'string' && b.coverUrl.trim()
        ? b.coverUrl.trim().slice(0, 500)
        : DEFAULT_IMAGES.demo,
    active: b.active !== false,
    salesCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  store.products.unshift(created);
  persistStore(store);
  res.status(201).json({ product: created });
});

app.put('/api/products/:id', (req, res) => {
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Produit introuvable.' });
    return;
  }
  const b = (req.body || {}) as Partial<ProductItem>;
  const existing = store.products[idx];
  store.products[idx] = {
    ...existing,
    name: b.name !== undefined ? String(b.name).trim().slice(0, 140) : existing.name,
    kind: b.kind || existing.kind,
    priceAmount: b.priceAmount !== undefined ? Math.max(0, Number(b.priceAmount) || 0) : existing.priceAmount,
    currency: b.currency || existing.currency,
    billing: b.billing || existing.billing,
    paymentMode: b.paymentMode || existing.paymentMode,
    description: b.description !== undefined ? String(b.description).trim().slice(0, 600) : existing.description,
    coverUrl:
      b.coverUrl !== undefined
        ? typeof b.coverUrl === 'string' && b.coverUrl.trim()
          ? b.coverUrl.trim().slice(0, 500)
          : undefined
        : existing.coverUrl,
    active: b.active !== undefined ? Boolean(b.active) : existing.active,
    updatedAt: new Date().toISOString(),
  };
  persistStore(store);
  res.json({ product: store.products[idx] });
});

app.delete('/api/products/:id', (req, res) => {
  store.products = store.products.filter((p) => p.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

app.post('/api/coupons', (req, res) => {
  const b = (req.body || {}) as Partial<CouponItem>;
  const code = String(b.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
  if (!code) {
    res.status(400).json({ error: 'Saisissez un code promo valide.' });
    return;
  }
  const created: CouponItem = {
    id: `cpn-${crypto.randomUUID().slice(0, 8)}`,
    code,
    discountType: b.discountType === 'montant' ? 'montant' : 'pourcentage',
    discountValue: Math.max(1, Number(b.discountValue) || 10),
    currency: b.currency === 'EUR' ? 'EUR' : 'XAF',
    maxUses: Math.max(1, Number(b.maxUses) || 100),
    usedCount: 0,
    expiresAt: b.expiresAt ? String(b.expiresAt).slice(0, 16) : undefined,
    active: true,
    createdAt: new Date().toISOString(),
  };
  store.coupons.unshift(created);
  persistStore(store);
  res.status(201).json({ coupon: created });
});

app.put('/api/coupons/:id', (req, res) => {
  const idx = store.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Code promo introuvable.' });
    return;
  }
  store.coupons[idx] = {
    ...store.coupons[idx],
    active: req.body?.active !== undefined ? Boolean(req.body.active) : store.coupons[idx].active,
  };
  persistStore(store);
  res.json({ coupon: store.coupons[idx] });
});

app.delete('/api/coupons/:id', (req, res) => {
  store.coupons = store.coupons.filter((c) => c.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

// Courses
app.post('/api/courses', (req, res) => {
  const b = (req.body || {}) as Partial<CourseItem>;
  const title = String(b.title || '').trim().slice(0, 160);
  if (!title) {
    res.status(400).json({ error: 'Indiquez un titre de formation.' });
    return;
  }
  const now = new Date().toISOString();
  const created: CourseItem = {
    id: `crs-${crypto.randomUUID().slice(0, 8)}`,
    title,
    subtitle: String(b.subtitle || '').trim().slice(0, 260),
    instructorName: String(b.instructorName || 'Formateur Bara Page').trim().slice(0, 100),
    instructorAvatarUrl:
      typeof b.instructorAvatarUrl === 'string' && b.instructorAvatarUrl.trim()
        ? b.instructorAvatarUrl.trim().slice(0, 500)
        : DEFAULT_COURSE_AVATAR_URL,
    coverUrl:
      typeof b.coverUrl === 'string' && b.coverUrl.trim()
        ? b.coverUrl.trim().slice(0, 500)
        : DEFAULT_IMAGES.formateur,
    priceAmount: Math.max(0, Number(b.priceAmount) || 0),
    currency: b.currency === 'EUR' ? 'EUR' : 'XAF',
    status: b.status === 'publie' ? 'publie' : 'brouillon',
    studentsCount: 0,
    modules: Array.isArray(b.modules) ? b.modules : [],
    createdAt: now,
    updatedAt: now,
  };
  store.courses.unshift(created);
  persistStore(store);
  res.status(201).json({ course: created });
});

app.put('/api/courses/:id', (req, res) => {
  const idx = store.courses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Formation introuvable.' });
    return;
  }
  const b = (req.body || {}) as Partial<CourseItem>;
  const existing = store.courses[idx];
  store.courses[idx] = {
    ...existing,
    ...b,
    id: existing.id,
    title: b.title !== undefined ? String(b.title).trim().slice(0, 160) : existing.title,
    subtitle: b.subtitle !== undefined ? String(b.subtitle).trim().slice(0, 260) : existing.subtitle,
    instructorName:
      b.instructorName !== undefined
        ? String(b.instructorName).trim().slice(0, 100)
        : existing.instructorName,
    instructorAvatarUrl:
      b.instructorAvatarUrl !== undefined
        ? typeof b.instructorAvatarUrl === 'string' && b.instructorAvatarUrl.trim()
          ? b.instructorAvatarUrl.trim().slice(0, 500)
          : DEFAULT_COURSE_AVATAR_URL
        : existing.instructorAvatarUrl || DEFAULT_COURSE_AVATAR_URL,
    coverUrl:
      b.coverUrl !== undefined
        ? typeof b.coverUrl === 'string' && b.coverUrl.trim()
          ? b.coverUrl.trim().slice(0, 500)
          : DEFAULT_IMAGES.formateur
        : existing.coverUrl,
    modules: Array.isArray(b.modules) ? b.modules : existing.modules,
    updatedAt: new Date().toISOString(),
  };
  persistStore(store);
  res.json({ course: store.courses[idx] });
});

app.delete('/api/courses/:id', (req, res) => {
  store.courses = store.courses.filter((c) => c.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

// Blog
app.post('/api/blog', (req, res) => {
  const b = (req.body || {}) as Partial<BlogPost>;
  const title = String(b.title || '').trim().slice(0, 180);
  if (!title) {
    res.status(400).json({ error: 'Indiquez un titre d’article.' });
    return;
  }
  const now = new Date().toISOString();
  const status = b.status === 'publie' ? 'publie' : 'brouillon';
  const created: BlogPost = {
    id: `blg-${crypto.randomUUID().slice(0, 8)}`,
    slug: slugify(title),
    title,
    category: String(b.category || 'Conseils').trim().slice(0, 60),
    excerpt: String(b.excerpt || '').trim().slice(0, 320),
    content: String(b.content || '').trim().slice(0, 12000),
    coverUrl: String(b.coverUrl || DEFAULT_IMAGES.demo),
    author: String(b.author || 'Équipe Bara Page').trim().slice(0, 80),
    status,
    publishedAt: status === 'publie' ? now : undefined,
    createdAt: now,
    updatedAt: now,
  };
  store.blogPosts.unshift(created);
  persistStore(store);
  res.status(201).json({ post: created });
});

app.put('/api/blog/:id', (req, res) => {
  const idx = store.blogPosts.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Article introuvable.' });
    return;
  }
  const b = (req.body || {}) as Partial<BlogPost>;
  const existing = store.blogPosts[idx];
  const nextStatus = b.status === 'publie' || b.status === 'brouillon' ? b.status : existing.status;
  const now = new Date().toISOString();
  store.blogPosts[idx] = {
    ...existing,
    title: b.title !== undefined ? String(b.title).trim().slice(0, 180) : existing.title,
    slug: b.title !== undefined ? slugify(String(b.title)) : existing.slug,
    category: b.category !== undefined ? String(b.category).trim().slice(0, 60) : existing.category,
    excerpt: b.excerpt !== undefined ? String(b.excerpt).trim().slice(0, 320) : existing.excerpt,
    content: b.content !== undefined ? String(b.content).trim().slice(0, 12000) : existing.content,
    coverUrl: b.coverUrl !== undefined ? String(b.coverUrl) : existing.coverUrl,
    status: nextStatus,
    publishedAt: nextStatus === 'publie' ? existing.publishedAt || now : existing.publishedAt,
    updatedAt: now,
  };
  persistStore(store);
  res.json({ post: store.blogPosts[idx] });
});

app.delete('/api/blog/:id', (req, res) => {
  store.blogPosts = store.blogPosts.filter((p) => p.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

// Automations
app.post('/api/automations', (req, res) => {
  const b = (req.body || {}) as Partial<AutomationRule>;
  const name = String(b.name || '').trim().slice(0, 160);
  if (!name || !b.triggerLabel || !b.actionLabel) {
    res.status(400).json({ error: 'Renseignez le nom, le déclencheur et l’action.' });
    return;
  }
  const now = new Date().toISOString();
  const created: AutomationRule = {
    id: `aut-${crypto.randomUUID().slice(0, 8)}`,
    name,
    triggerType: b.triggerType || 'inscription_tunnel',
    triggerLabel: String(b.triggerLabel).trim().slice(0, 160),
    actionType: b.actionType || 'ajouter_tag',
    actionLabel: String(b.actionLabel).trim().slice(0, 160),
    active: b.active !== false,
    executionsCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  store.automations.unshift(created);
  persistStore(store);
  res.status(201).json({ automation: created });
});

app.put('/api/automations/:id', (req, res) => {
  const idx = store.automations.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Règle introuvable.' });
    return;
  }
  const existing = store.automations[idx];
  store.automations[idx] = {
    ...existing,
    active: req.body?.active !== undefined ? Boolean(req.body.active) : existing.active,
    updatedAt: new Date().toISOString(),
  };
  persistStore(store);
  res.json({ automation: store.automations[idx] });
});

app.delete('/api/automations/:id', (req, res) => {
  store.automations = store.automations.filter((a) => a.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

// Affiliates
app.post('/api/affiliates/settings', (req, res) => {
  const b = (req.body || {}) as Partial<AffiliateSettings>;
  store.affiliateSettings = {
    ...store.affiliateSettings,
    programEnabled: b.programEnabled !== undefined ? Boolean(b.programEnabled) : store.affiliateSettings.programEnabled,
    commissionRate:
      b.commissionRate !== undefined
        ? Math.min(80, Math.max(1, Number(b.commissionRate) || 20))
        : store.affiliateSettings.commissionRate,
    cookieDays:
      b.cookieDays !== undefined
        ? Math.min(365, Math.max(1, Number(b.cookieDays) || 30))
        : store.affiliateSettings.cookieDays,
    payoutThresholdXaf:
      b.payoutThresholdXaf !== undefined
        ? Math.max(1000, Number(b.payoutThresholdXaf) || 15000)
        : store.affiliateSettings.payoutThresholdXaf,
    payoutMethod:
      b.payoutMethod !== undefined
        ? String(b.payoutMethod).trim().slice(0, 120)
        : store.affiliateSettings.payoutMethod,
    programDescription:
      b.programDescription !== undefined
        ? String(b.programDescription).trim().slice(0, 500)
        : store.affiliateSettings.programDescription,
  };
  persistStore(store);
  res.json({ affiliateSettings: store.affiliateSettings });
});

app.post('/api/affiliates', (req, res) => {
  const b = (req.body || {}) as Partial<AffiliatePartner>;
  const name = String(b.name || '').trim().slice(0, 120);
  if (!name) {
    res.status(400).json({ error: 'Renseignez le nom du partenaire.' });
    return;
  }
  const baseCode = (b.referralCode || name.split(' ')[0] || 'BARA')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 10);
  const referralCode = `${baseCode}${store.affiliateSettings.commissionRate}`;
  const created: AffiliatePartner = {
    id: `aff-${crypto.randomUUID().slice(0, 8)}`,
    name,
    email: String(b.email || '').trim().slice(0, 160),
    phone: String(b.phone || '').trim().slice(0, 40),
    referralCode,
    clicks: 0,
    salesCount: 0,
    commissionEarnedXaf: 0,
    payoutStatus: 'en_attente',
    createdAt: new Date().toISOString(),
  };
  store.affiliates.unshift(created);
  persistStore(store);
  res.status(201).json({ affiliate: created });
});

app.put('/api/affiliates/:id', (req, res) => {
  const idx = store.affiliates.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Partenaire introuvable.' });
    return;
  }
  const status = req.body?.payoutStatus === 'paye' ? 'paye' : 'en_attente';
  store.affiliates[idx] = { ...store.affiliates[idx], payoutStatus: status };
  persistStore(store);
  res.json({ affiliate: store.affiliates[idx] });
});

app.delete('/api/affiliates/:id', (req, res) => {
  store.affiliates = store.affiliates.filter((a) => a.id !== req.params.id);
  persistStore(store);
  res.json({ ok: true });
});

interface FunnelGenerationJob {
  id: string;
  status: 'pending' | 'done' | 'error';
  funnel?: FunnelProject;
  error?: string;
  createdAt: number;
}

const funnelJobs = new Map<string, FunnelGenerationJob>();

function pruneOldFunnelJobs() {
  const cutoff = Date.now() - 15 * 60 * 1000;
  for (const [id, job] of funnelJobs.entries()) {
    if (job.createdAt < cutoff) funnelJobs.delete(id);
  }
}

async function generateFunnelFromBrief(brief: FunnelBriefInput): Promise<FunnelProject> {
  const ai = getGeminiClient();
  const targetDesc =
    brief.target === 'formateur'
      ? 'Formateur / coach (objectif : tunnel complet, inscription et paiement Mobile Money ou carte)'
      : brief.target === 'pme'
        ? 'PME / commerce (objectif : page de vente et commande directe sur WhatsApp)'
        : 'Entreprise B2B (objectif : page de capture et demande de devis qualifiée)';

  const modeDesc =
    brief.mode === 'whatsapp'
      ? 'Commande sur WhatsApp'
      : brief.mode === 'paiement'
        ? 'Paiement en ligne / Mobile Money'
        : 'Demande de devis';

  const priceContext = brief.priceAmount?.trim()
    ? `${brief.priceAmount.trim()} ${brief.currency}`
    : brief.mode === 'devis'
      ? 'Sur devis'
      : `Prix à définir (${brief.currency})`;

  const prompt = [
    `Rédige en français naturel, clair et convaincant le contenu complet des 3 pages d'un tunnel de vente pour la plateforme Bara Page.`,
    `Cible : ${targetDesc}`,
    `Marque : ${brief.brandName || brief.title}`,
    `Titre du projet : ${brief.title}`,
    `Offre : ${brief.offerSummary}`,
    `Client visé : ${brief.audienceSummary || 'Public francophone intéressé par cette offre'}`,
    `Promesse principale : ${brief.promiseSummary}`,
    `Action finale : ${modeDesc}`,
    `Tarif affiché : ${priceContext}`,
    `Ton souhaité : ${brief.tone || 'direct'}`,
    `Contraintes éditoriales :`,
    `- Zéro jargon marketing vide (évite "propulsez", "révolutionnez", "libérez votre potentiel", "boostez", "incontournable").`,
    `- Phrases courtes, concrètes, orientées résultat vérifiable et adaptées aux réalités de la République du Congo (Brazzaville, Pointe-Noire) et du reste de la zone francophone.`,
    `- Sur la page capture : 3 puces précises (bullets), kicker concis sans guillemets.`,
    `- Sur la page remerciement : 3 étapes suivantes (nextSteps) claires.`,
    `- Sur la page vente : exactement 4 éléments dans features, 1 témoignage réaliste et sobre (prénom et nom francophones crédibles, sans exagération chiffrée inventée), exactement 3 questions dans faq.`,
    `- Ne mentionne jamais de chiffres ou statistiques fabriqués dans le témoignage.`,
    `- Le texte du bouton principal de la page vente doit correspondre à "${modeDesc}".`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-3.5-flash-lite',
    system_instruction:
      'Tu es un rédacteur commercial francophone senior basé en République du Congo, expert des marchés d’Afrique centrale (CEMAC), de la RDC, de l’Afrique de l’Ouest et de la francophonie. Tu conçois des tunnels de vente sobres, crédibles et orientés conversion WhatsApp, Mobile Money (MTN MoMo, Airtel Money, Orange Money, Wave) et demande de devis. Réponds uniquement avec le JSON demandé.',
    input: prompt,
    generation_config: { thinking_level: 'minimal' },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: funnelContentSchema,
    },
  });

  const generated = parseModelJson<{
    capture: Omit<FunnelProject['pages']['capture'], 'imageUrl' | 'imageAlt'>;
    remerciement: Omit<FunnelProject['pages']['remerciement'], 'imageUrl' | 'imageAlt'>;
    vente: Omit<FunnelProject['pages']['vente'], 'imageUrl' | 'imageAlt'>;
  }>(interaction.output_text);

  const baseTheme = THEME_PRESETS.find((t) => t.id === brief.themeId) || THEME_PRESETS[0];
  const theme = brief.customPrimaryColor
    ? { ...baseTheme, primaryColor: brief.customPrimaryColor }
    : { ...baseTheme };

  const defaultImg =
    brief.target === 'formateur'
      ? DEFAULT_IMAGES.formateur
      : brief.target === 'pme'
        ? DEFAULT_IMAGES.pme
        : DEFAULT_IMAGES.entreprise;

  const now = new Date().toISOString();
  const id = `fnl-${crypto.randomUUID().slice(0, 8)}`;
  const funnel: FunnelProject = {
    id,
    slug: makeUniqueSlug(brief.title),
    title: brief.title.trim(),
    brandName: (brief.brandName || brief.title).trim(),
    logoUrl: brief.logoUrl?.trim() || undefined,
    showBrandNameWithLogo: false,
    target: brief.target,
    tone: brief.tone || 'direct',
    status: 'brouillon',
    createdAt: now,
    updatedAt: now,
    offerSummary: brief.offerSummary.trim(),
    audienceSummary: (brief.audienceSummary || '').trim(),
    promiseSummary: brief.promiseSummary.trim(),
    pageOrder: CANONICAL_PAGE_ORDER,
    theme,
    contact: {
      mode: brief.mode,
      whatsappNumber: brief.whatsappNumber?.trim() || '+242060000000',
      whatsappMessage:
        brief.whatsappMessage?.trim() ||
        `Bonjour ${brief.brandName || brief.title}, je souhaite en savoir plus sur ${brief.title}.`,
      paymentUrl: brief.paymentUrl?.trim() || '',
      quoteEmail: brief.quoteEmail?.trim() || '',
      currency: brief.currency || 'FCFA',
      priceAmount: brief.priceAmount?.trim() || '',
    },
    pages: {
      capture: {
        ...generated.capture,
        bullets: (generated.capture.bullets || []).slice(0, 4),
        imageUrl: defaultImg,
        imageAlt: `Illustration pour ${brief.title}`,
        videoUrl: brief.introVideoUrl?.trim() || undefined,
        mediaType: brief.introVideoUrl?.trim() ? 'video' : 'image',
      },
      remerciement: {
        ...generated.remerciement,
        nextSteps: (generated.remerciement.nextSteps || []).slice(0, 4),
        imageUrl: DEFAULT_IMAGES.demo,
        imageAlt: 'Espace de travail préparant les prochaines étapes',
        mediaType: 'image',
      },
      vente: {
        ...generated.vente,
        features: (generated.vente.features || []).slice(0, 4),
        faq: (generated.vente.faq || []).slice(0, 4),
        imageUrl: defaultImg,
        imageAlt: `Présentation de ${brief.title}`,
        videoUrl: brief.introVideoUrl?.trim() || undefined,
        mediaType: brief.introVideoUrl?.trim() ? 'video' : 'image',
      },
    },
    viewsCount: 0,
  };

  store.funnels.unshift(funnel);
  persistStore(store);
  return funnel;
}

app.post('/api/generate-funnel/start', (req, res) => {
  const brief = req.body as FunnelBriefInput;
  if (!brief || !brief.title?.trim() || !brief.offerSummary?.trim() || !brief.promiseSummary?.trim()) {
    res.status(400).json({
      error: 'Merci de compléter le titre, la description de l’offre et la promesse principale.',
    });
    return;
  }

  pruneOldFunnelJobs();
  const jobId = `job-${crypto.randomUUID().slice(0, 12)}`;
  const job: FunnelGenerationJob = {
    id: jobId,
    status: 'pending',
    createdAt: Date.now(),
  };
  funnelJobs.set(jobId, job);

  void generateFunnelFromBrief(brief)
    .then((funnel) => {
      job.status = 'done';
      job.funnel = funnel;
    })
    .catch((err) => {
      console.error('Erreur generate-funnel (async job):', err);
      const info = extractGeminiError(err);
      job.status = 'error';
      job.error = info.message;
    });

  res.status(202).json({ jobId, status: 'pending' });
});

app.get('/api/generate-funnel/status/:jobId', (req, res) => {
  const job = funnelJobs.get(req.params.jobId);
  if (!job) {
    res.status(404).json({ error: 'Tâche de génération introuvable ou expirée.' });
    return;
  }
  if (job.status === 'done') {
    res.json({ status: 'done', funnel: job.funnel });
    return;
  }
  if (job.status === 'error') {
    res.json({ status: 'error', error: job.error || 'La génération IA a échoué.' });
    return;
  }
  res.json({ status: 'pending' });
});

app.post('/api/generate-funnel', async (req, res) => {
  try {
    const brief = req.body as FunnelBriefInput;
    if (!brief || !brief.title?.trim() || !brief.offerSummary?.trim() || !brief.promiseSummary?.trim()) {
      res.status(400).json({
        error: 'Merci de compléter le titre, la description de l’offre et la promesse principale.',
      });
      return;
    }

    const funnel = await generateFunnelFromBrief(brief);
    res.status(201).json({ funnel });
  } catch (err) {
    console.error('Erreur generate-funnel:', err);
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

app.post('/api/regenerate-page', async (req, res) => {
  try {
    const { funnel, pageKey, instruction } = req.body as {
      funnel: FunnelProject;
      pageKey: 'capture' | 'remerciement' | 'vente';
      instruction?: string;
    };
    if (!funnel || !pageKey || !['capture', 'remerciement', 'vente'].includes(pageKey)) {
      res.status(400).json({ error: 'Paramètres invalides pour la réécriture.' });
      return;
    }

    const ai = getGeminiClient();
    const sectionSchema = (funnelContentSchema.properties as Record<string, unknown>)[pageKey];

    const prompt = [
      `Réécris uniquement la page "${pageKey}" du tunnel de vente ci-dessous en français naturel, sobre et concret.`,
      `Marque : ${funnel.brandName}`,
      `Offre : ${funnel.offerSummary}`,
      `Promesse : ${funnel.promiseSummary}`,
      `Public : ${funnel.audienceSummary}`,
      `Action finale : ${funnel.contact.mode}`,
      `Tarif : ${funnel.contact.priceAmount ? `${funnel.contact.priceAmount} ${funnel.contact.currency}` : 'Sur devis'}`,
      instruction?.trim()
        ? `Consigne précise de l’utilisateur : ${instruction.trim()}`
        : `Consigne : propose une version plus claire, directe et convaincante sans buzzwords.`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction:
        'Tu es un rédacteur commercial francophone senior. Réponds strictement avec le JSON demandé, sans markdown ni texte autour.',
      input: prompt,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: sectionSchema as Record<string, unknown>,
      },
    });

    const updatedContent = parseModelJson<Record<string, unknown>>(interaction.output_text);
    res.json({ pageKey, content: updatedContent });
  } catch (err) {
    console.error('Erreur regenerate-page:', err);
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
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
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Bara Page server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
