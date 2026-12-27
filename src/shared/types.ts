export type FunnelTarget = 'formateur' | 'pme' | 'entreprise';

export type ConversionMode = 'whatsapp' | 'paiement' | 'devis';

export type FunnelPageKey = 'capture' | 'remerciement' | 'vente';

export type FunnelTone = 'direct' | 'professionnel' | 'chaleureux' | 'premium';

export interface FunnelTheme {
  id: string;
  name: string;
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor: string;
  textColor: string;
  mutedTextColor: string;
  borderColor: string;
  ctaTextColor: string;
}

export interface CapturePageContent {
  kicker: string;
  headline: string;
  subheadline: string;
  bullets: string[];
  formTitle: string;
  namePlaceholder: string;
  contactPlaceholder: string;
  ctaLabel: string;
  reassurance: string;
  imageUrl: string;
  imageAlt: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
}

export interface ThankYouPageContent {
  kicker: string;
  headline: string;
  message: string;
  nextSteps: string[];
  ctaLabel: string;
  secondaryNote: string;
  imageUrl: string;
  imageAlt: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
}

export interface OfferFeature {
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface TestimonialItem {
  name: string;
  role: string;
  quote: string;
}

export interface SalesPageContent {
  kicker: string;
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  priceLabel: string;
  priceNote: string;
  problemTitle: string;
  problemText: string;
  solutionTitle: string;
  solutionText: string;
  featuresTitle: string;
  features: OfferFeature[];
  testimonial: TestimonialItem;
  guaranteeTitle: string;
  guaranteeText: string;
  faqTitle: string;
  faq: FaqItem[];
  closingHeadline: string;
  closingText: string;
  imageUrl: string;
  imageAlt: string;
  videoUrl?: string;
  mediaType?: 'image' | 'video';
}

export interface FunnelContactConfig {
  mode: ConversionMode;
  whatsappNumber: string;
  whatsappMessage: string;
  paymentUrl: string;
  quoteEmail: string;
  currency: 'FCFA' | 'EUR';
  priceAmount: string;
}

export interface FunnelProject {
  id: string;
  slug: string;
  title: string;
  brandName: string;
  logoUrl?: string;
  showBrandNameWithLogo?: boolean;
  target: FunnelTarget;
  tone: FunnelTone;
  status: 'brouillon' | 'publie';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  offerSummary: string;
  audienceSummary: string;
  promiseSummary: string;
  pageOrder: FunnelPageKey[];
  theme: FunnelTheme;
  contact: FunnelContactConfig;
  pages: {
    capture: CapturePageContent;
    remerciement: ThankYouPageContent;
    vente: SalesPageContent;
  };
  viewsCount: number;
}

export interface FunnelBriefInput {
  brandName: string;
  title: string;
  logoUrl?: string;
  introVideoUrl?: string;
  target: FunnelTarget;
  offerSummary: string;
  audienceSummary: string;
  promiseSummary: string;
  priceAmount: string;
  currency: 'FCFA' | 'EUR';
  mode: ConversionMode;
  whatsappNumber: string;
  whatsappMessage: string;
  paymentUrl: string;
  quoteEmail: string;
  tone: FunnelTone;
  themeId: string;
  customPrimaryColor?: string;
}

export interface FunnelLead {
  id: string;
  funnelId: string;
  name: string;
  contact: string;
  sourcePage: FunnelPageKey;
  note?: string;
  createdAt: string;
}

export interface InterviewNote {
  id: string;
  target: FunnelTarget;
  personName: string;
  businessContext: string;
  mainPain: string;
  paymentPreference: string;
  keyTakeaway: string;
  createdAt: string;
}

export const CANONICAL_PAGE_ORDER: FunnelPageKey[] = ['capture', 'remerciement', 'vente'];

export const DEFAULT_LOGO_URL = '/assets/aistudio/Capture_d__cran_2026-12-27_040718_bd52c9a7.png';

export const DEFAULT_IMAGES = {
  hero: '/src/assets/images/hero_studio_preview_1798335306509.jpg',
  formateur: '/src/assets/images/target_formateur_1798335306469.jpg',
  pme: '/src/assets/images/target_pme_africa_1798365069438.jpg',
  entreprise: '/src/assets/images/target_entreprise_africa_1798365068663.jpg',
  demo: '/src/assets/images/funnel_product_demo_1798335306878.jpg',
} as const;

export const IMAGE_LIBRARY = [
  {
    id: 'formateur',
    label: 'Studio formation & coaching',
    url: DEFAULT_IMAGES.formateur,
  },
  {
    id: 'pme',
    label: 'Boutique & produit PME',
    url: DEFAULT_IMAGES.pme,
  },
  {
    id: 'entreprise',
    label: 'Réunion conseil entreprise',
    url: DEFAULT_IMAGES.entreprise,
  },
  {
    id: 'hero',
    label: 'Entrepreneur au bureau',
    url: DEFAULT_IMAGES.hero,
  },
  {
    id: 'demo',
    label: 'Espace de travail minimaliste',
    url: DEFAULT_IMAGES.demo,
  },
  {
    id: 'product-excel',
    label: 'Formation & gestion PME',
    url: '/src/assets/images/product_excel_formation_1798340603694.jpg',
  },
  {
    id: 'product-guide',
    label: 'Guide Mobile Money',
    url: '/src/assets/images/product_mobile_money_guide_1798340603532.jpg',
  },
] as const;

export const DEFAULT_COURSE_AVATAR_URL =
  '/src/assets/images/course_instructor_gael_1798362665691.jpg';

export const COURSE_AVATAR_LIBRARY = [
  {
    id: 'avatar-gael',
    label: 'Portrait formateur (costume marine)',
    url: '/src/assets/images/course_instructor_gael_1798362665691.jpg',
  },
  {
    id: 'avatar-clarisse',
    label: 'Portrait formatrice (studio clair)',
    url: '/src/assets/images/course_instructor_clarisse_1798362665856.jpg',
  },
] as const;

export const THEME_PRESETS: FunnelTheme[] = [
  {
    id: 'barapage-officiel',
    name: 'Barapage (Marine & Orange)',
    primaryColor: '#EA580C',
    accentColor: '#0F1F38',
    backgroundColor: '#FFFFFF',
    surfaceColor: '#F8FAFC',
    textColor: '#0F1F38',
    mutedTextColor: '#475569',
    borderColor: '#E2E8F0',
    ctaTextColor: '#FFFFFF',
  },
  {
    id: 'emeraude-commerce',
    name: 'Émeraude WhatsApp',
    primaryColor: '#047857',
    accentColor: '#064E3B',
    backgroundColor: '#FFFFFF',
    surfaceColor: '#F3F7F5',
    textColor: '#0F1F18',
    mutedTextColor: '#425A4F',
    borderColor: '#D6E3DC',
    ctaTextColor: '#FFFFFF',
  },
  {
    id: 'ardoise-cabinet',
    name: 'Ardoise entreprise',
    primaryColor: '#0F172A',
    accentColor: '#334155',
    backgroundColor: '#FFFFFF',
    surfaceColor: '#F5F6F8',
    textColor: '#0F172A',
    mutedTextColor: '#475569',
    borderColor: '#E2E5EA',
    ctaTextColor: '#FFFFFF',
  },
  {
    id: 'ambre-atelier',
    name: 'Ocre & encre',
    primaryColor: '#B45309',
    accentColor: '#1C1917',
    backgroundColor: '#FFFFFF',
    surfaceColor: '#FAF7F2',
    textColor: '#1C1917',
    mutedTextColor: '#57534E',
    borderColor: '#E7E2DA',
    ctaTextColor: '#FFFFFF',
  },
];

export const TARGET_LABELS: Record<FunnelTarget, { title: string; short: string; outcome: string }> = {
  formateur: {
    title: 'Formateurs',
    short: 'Formateur',
    outcome: 'Tunnel complet, inscription et paiement.',
  },
  pme: {
    title: 'PME & commerces',
    short: 'PME',
    outcome: 'Page de vente, commande directe sur WhatsApp.',
  },
  entreprise: {
    title: 'Entreprises',
    short: 'Entreprise',
    outcome: 'Site vitrine, page de capture et demande de devis.',
  },
};

export const MODE_LABELS: Record<ConversionMode, { label: string; ctaDefault: string }> = {
  whatsapp: {
    label: 'Commande sur WhatsApp',
    ctaDefault: 'Commander sur WhatsApp',
  },
  paiement: {
    label: 'Paiement en ligne / Mobile Money',
    ctaDefault: 'Valider mon inscription',
  },
  devis: {
    label: 'Demande de devis',
    ctaDefault: 'Demander un devis',
  },
};

export const FULL_TUNNEL_STEPS = [
  {
    order: '01',
    key: 'capture',
    title: 'Capture',
    role: 'Récupérer le nom, l’e-mail ou le WhatsApp d’un prospect qualifié.',
    v1: true,
  },
  {
    order: '02',
    key: 'remerciement',
    title: 'Remerciement',
    role: 'Confirmer l’inscription et orienter immédiatement vers l’offre.',
    v1: true,
  },
  {
    order: '03',
    key: 'vente',
    title: 'Vente',
    role: 'Convaincre avec une structure claire : problème, solution, preuve, garantie et FAQ.',
    v1: true,
  },
  {
    order: '04',
    key: 'commande',
    title: 'Commande',
    role: 'Formulaire d’encaissement Mobile Money ou récapitulatif WhatsApp.',
    v1: false,
  },
  {
    order: '05',
    key: 'upsell',
    title: 'Upsell',
    role: 'Proposer une offre complémentaire juste après la commande.',
    v1: false,
  },
  {
    order: '06',
    key: 'downsell',
    title: 'Downsell',
    role: 'Proposer une alternative plus légère si l’upsell est refusé.',
    v1: false,
  },
  {
    order: '07',
    key: 'confirmation',
    title: 'Confirmation',
    role: 'Livrer les accès, le reçu ou le lien de suivi client.',
    v1: false,
  },
] as const;

export function buildWhatsAppHref(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '#';
  const encoded = encodeURIComponent(message || 'Bonjour, je souhaite en savoir plus sur votre offre.');
  return `https://wa.me/${digits}?text=${encoded}`;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'mon-tunnel';
}

export type MobileMoneyProviderId =
  | 'mtn_momo'
  | 'airtel_money'
  | 'orange_money'
  | 'wave'
  | 'moov_money';

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'expired' | 'unconfigured';

export interface MobileMoneyProviderInfo {
  id: MobileMoneyProviderId;
  label: string;
  region: string;
  currencies: string[];
  configured: boolean;
  missingEnvVars: string[];
  mode: 'live' | 'sandbox';
}

export interface MobileMoneyTransaction {
  id: string;
  referenceId: string;
  provider: MobileMoneyProviderId;
  providerTransactionId?: string;
  checkoutUrl?: string;
  amount: number;
  currency: 'XAF' | 'XOF' | 'CDF' | 'EUR';
  phoneNumber: string;
  purpose: 'subscription' | 'funnel_order';
  planId?: 'pro' | 'agence';
  funnelId?: string;
  customerName?: string;
  description: string;
  status: PaymentStatus;
  mode: 'live' | 'sandbox';
  statusMessage: string;
  createdAt: string;
  updatedAt: string;
}

export function parseNumericPrice(raw: string): number {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  const parsed = Number(digits);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

// --- Workspace suite modules (Contacts, Emails, Ventes, Formations, Blog, Automatisations, Affiliation) ---

export interface CrmTag {
  id: string;
  name: string;
  createdAt: string;
}

export interface CrmContact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city?: string;
  source: string;
  funnelId?: string;
  tags: string[];
  notes?: string;
  createdAt: string;
}

export interface EmailBroadcast {
  id: string;
  subject: string;
  preheader: string;
  audienceTag: string;
  channel: 'email' | 'whatsapp';
  body: string;
  status: 'brouillon' | 'programme' | 'envoye';
  recipientsCount: number;
  scheduledAt?: string;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailCampaignStep {
  id: string;
  delayDays: number;
  subject: string;
  body: string;
}

export interface EmailCampaign {
  id: string;
  name: string;
  description: string;
  active: boolean;
  steps: EmailCampaignStep[];
  subscribersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductItem {
  id: string;
  name: string;
  kind: 'numerique' | 'formation' | 'service' | 'physique';
  priceAmount: number;
  currency: 'XAF' | 'XOF' | 'CDF' | 'EUR';
  billing: 'unique' | 'mensuel';
  paymentMode: ConversionMode;
  description: string;
  coverUrl?: string;
  active: boolean;
  salesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CouponItem {
  id: string;
  code: string;
  discountType: 'pourcentage' | 'montant';
  discountValue: number;
  currency: 'XAF' | 'EUR';
  maxUses: number;
  usedCount: number;
  expiresAt?: string;
  active: boolean;
  createdAt: string;
}

export interface CourseLesson {
  id: string;
  title: string;
  duration: string;
  videoUrl?: string;
  summary: string;
  isPreview?: boolean;
}

export interface CourseModule {
  id: string;
  title: string;
  lessons: CourseLesson[];
}

export interface CourseItem {
  id: string;
  title: string;
  subtitle: string;
  instructorName: string;
  instructorAvatarUrl?: string;
  coverUrl: string;
  priceAmount: number;
  currency: 'XAF' | 'EUR';
  status: 'brouillon' | 'publie';
  studentsCount: number;
  modules: CourseModule[];
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  content: string;
  coverUrl: string;
  author: string;
  status: 'brouillon' | 'publie';
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  triggerType: 'inscription_tunnel' | 'tag_ajoute' | 'paiement_confirme' | 'nouvelle_vente' | 'demande_devis';
  triggerLabel: string;
  actionType: 'ajouter_tag' | 'inscrire_campagne' | 'ouvrir_whatsapp' | 'envoyer_email' | 'donner_acces_formation';
  actionLabel: string;
  active: boolean;
  executionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AffiliateSettings {
  programEnabled: boolean;
  commissionRate: number;
  cookieDays: number;
  payoutThresholdXaf: number;
  payoutMethod: string;
  programDescription: string;
}

export interface AffiliatePartner {
  id: string;
  name: string;
  email: string;
  phone: string;
  referralCode: string;
  clicks: number;
  salesCount: number;
  commissionEarnedXaf: number;
  payoutStatus: 'en_attente' | 'paye';
  createdAt: string;
}

export interface WorkspaceSummaryData {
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


