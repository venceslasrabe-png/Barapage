import {
  DEFAULT_COURSE_AVATAR_URL,
  DEFAULT_IMAGES,
} from '../src/shared/types.ts';
import type {
  AffiliatePartner,
  AffiliateSettings,
  AutomationRule,
  BlogPost,
  CourseItem,
  CouponItem,
  CrmContact,
  CrmTag,
  EmailBroadcast,
  EmailCampaign,
  ProductItem,
} from '../src/shared/types.ts';

const NOW = new Date().toISOString();
const DAYS_AGO = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();

export const SEED_TAGS: CrmTag[] = [
  { id: 'tag-prospect-wa', name: 'Prospect WhatsApp', createdAt: DAYS_AGO(18) },
  { id: 'tag-formation', name: 'Formation', createdAt: DAYS_AGO(15) },
  { id: 'tag-pme', name: 'PME Commerce', createdAt: DAYS_AGO(12) },
  { id: 'tag-devis', name: 'Demande de devis', createdAt: DAYS_AGO(9) },
  { id: 'tag-client-momo', name: 'Client Mobile Money', createdAt: DAYS_AGO(5) },
];

export const SEED_CONTACTS: CrmContact[] = [
  {
    id: 'ctc-101',
    firstName: 'Arsène',
    lastName: 'Mboungou',
    email: 'arsene.mboungou@example.cg',
    phone: '+242 06 814 22 90',
    city: 'Brazzaville',
    source: 'Tunnel Formation Excel',
    tags: ['Formation', 'Client Mobile Money'],
    notes: 'A réglé l’inscription par MTN MoMo.',
    createdAt: DAYS_AGO(2),
  },
  {
    id: 'ctc-102',
    firstName: 'Clarisse',
    lastName: 'Ngoma',
    email: 'clarisse.ngoma@example.cg',
    phone: '+242 05 530 18 44',
    city: 'Pointe-Noire',
    source: 'Boutique Wax & Mode',
    tags: ['PME Commerce', 'Prospect WhatsApp'],
    notes: 'A demandé le catalogue livraison Pointe-Noire.',
    createdAt: DAYS_AGO(4),
  },
  {
    id: 'ctc-103',
    firstName: 'Didier',
    lastName: 'Bantsimba',
    email: 'd.bantsimba@atelier-kongo.cg',
    phone: '+242 06 492 71 03',
    city: 'Brazzaville',
    source: 'Page Devis B2B',
    tags: ['Demande de devis'],
    notes: 'Souhaite un site vitrine + page de capture pour son cabinet.',
    createdAt: DAYS_AGO(6),
  },
  {
    id: 'ctc-104',
    firstName: 'Sonia',
    lastName: 'Tchibinda',
    email: 'sonia.t@example.com',
    phone: '+242 04 412 55 18',
    city: 'Dolisie',
    source: 'Tunnel Formation Excel',
    tags: ['Formation', 'Prospect WhatsApp'],
    notes: 'Intéressée par la session du week-end.',
    createdAt: DAYS_AGO(8),
  },
];

export const SEED_BROADCASTS: EmailBroadcast[] = [
  {
    id: 'brc-01',
    subject: 'Ouverture des inscriptions — Session pratique Excel & Gestion',
    preheader: 'Places limitées à Brazzaville et en ligne, paiement MTN MoMo ou Airtel Money.',
    audienceTag: 'Formation',
    channel: 'email',
    body: 'Bonjour,\n\nLa prochaine session pratique démarre ce lundi. Vous pouvez réserver votre place en moins de deux minutes via MTN MoMo ou Airtel Money.\n\nRépondez à ce message ou écrivez-nous sur WhatsApp si vous avez une question.',
    status: 'envoye',
    recipientsCount: 142,
    sentAt: DAYS_AGO(5),
    createdAt: DAYS_AGO(7),
    updatedAt: DAYS_AGO(5),
  },
  {
    id: 'brc-02',
    subject: 'Relance catalogue PME — Livraison 24h Brazzaville & Pointe-Noire',
    preheader: 'Commandez directement sur WhatsApp avant vendredi.',
    audienceTag: 'PME Commerce',
    channel: 'whatsapp',
    body: 'Bonjour, notre nouvelle collection est disponible. Répondez "CATALOGUE" pour recevoir les prix et commander sur WhatsApp.',
    status: 'brouillon',
    recipientsCount: 68,
    createdAt: DAYS_AGO(1),
    updatedAt: NOW,
  },
];

export const SEED_CAMPAIGNS: EmailCampaign[] = [
  {
    id: 'cmp-01',
    name: 'Séquence de bienvenue prospects formation',
    description: 'Trois messages automatiques après inscription sur la page Capture.',
    active: true,
    subscribersCount: 84,
    createdAt: DAYS_AGO(14),
    updatedAt: DAYS_AGO(2),
    steps: [
      {
        id: 'stp-1',
        delayDays: 0,
        subject: 'Votre guide offert est prêt',
        body: 'Merci pour votre inscription. Voici le lien vers votre ressource pratique et la présentation du programme complet.',
      },
      {
        id: 'stp-2',
        delayDays: 2,
        subject: 'Comment structurer votre tableau de suivi en 30 minutes',
        body: 'La plupart des équipes perdent du temps sur des fichiers dispersés. Voici les 3 règles simples à appliquer dès aujourd’hui.',
      },
      {
        id: 'stp-3',
        delayDays: 4,
        subject: 'Dernières places pour la session accompagnée',
        body: 'Les inscriptions ferment demain. Vous pouvez régler directement par MTN MoMo ou Airtel Money.',
      },
    ],
  },
];

export const SEED_PRODUCTS: ProductItem[] = [
  {
    id: 'prd-01',
    name: 'Formation Excel & Gestion PME',
    kind: 'formation',
    priceAmount: 25000,
    currency: 'XAF',
    billing: 'unique',
    paymentMode: 'paiement',
    description: 'Programme vidéo complet + modèles de tableaux financiers adaptés aux PME d’Afrique centrale.',
    coverUrl: '/src/assets/images/product_excel_formation_1798340603694.jpg',
    active: true,
    salesCount: 19,
    createdAt: DAYS_AGO(20),
    updatedAt: DAYS_AGO(3),
  },
  {
    id: 'prd-02',
    name: 'Pack Création Tunnel WhatsApp Clé en Main',
    kind: 'service',
    priceAmount: 45000,
    currency: 'XAF',
    billing: 'unique',
    paymentMode: 'whatsapp',
    description: 'Mise en ligne de 3 pages optimisées (Capture, Remerciement, Vente) reliées à votre numéro WhatsApp.',
    coverUrl: DEFAULT_IMAGES.pme,
    active: true,
    salesCount: 8,
    createdAt: DAYS_AGO(16),
    updatedAt: DAYS_AGO(4),
  },
  {
    id: 'prd-03',
    name: 'Guide PDF : Vendre via Mobile Money au Congo',
    kind: 'numerique',
    priceAmount: 5000,
    currency: 'XAF',
    billing: 'unique',
    paymentMode: 'paiement',
    description: 'Check-list pratique pour encaisser avec MTN MoMo et Airtel Money sans site complexe.',
    coverUrl: '/src/assets/images/product_mobile_money_guide_1798340603532.jpg',
    active: true,
    salesCount: 41,
    createdAt: DAYS_AGO(11),
    updatedAt: DAYS_AGO(1),
  },
];

export const SEED_COUPONS: CouponItem[] = [
  {
    id: 'cpn-01',
    code: 'BZV2026',
    discountType: 'pourcentage',
    discountValue: 15,
    currency: 'XAF',
    maxUses: 50,
    usedCount: 9,
    expiresAt: '2026-12-31',
    active: true,
    createdAt: DAYS_AGO(10),
  },
  {
    id: 'cpn-02',
    code: 'PNR5000',
    discountType: 'montant',
    discountValue: 5000,
    currency: 'XAF',
    maxUses: 20,
    usedCount: 3,
    expiresAt: '2026-11-30',
    active: true,
    createdAt: DAYS_AGO(6),
  },
];

export const SEED_COURSES: CourseItem[] = [
  {
    id: 'crs-01',
    title: 'Lancer et vendre une formation en ligne depuis le Congo',
    subtitle: 'Du premier prospect WhatsApp au premier encaissement Mobile Money.',
    instructorName: 'Gael Ossete',
    instructorAvatarUrl: DEFAULT_COURSE_AVATAR_URL,
    coverUrl: DEFAULT_IMAGES.formateur,
    priceAmount: 25000,
    currency: 'XAF',
    status: 'publie',
    studentsCount: 32,
    createdAt: DAYS_AGO(19),
    updatedAt: DAYS_AGO(2),
    modules: [
      {
        id: 'mod-1',
        title: 'Module 1 — Structurer son offre et sa promesse',
        lessons: [
          {
            id: 'les-1',
            title: 'Définir une cible précise et un résultat concret',
            duration: '12 min',
            summary: 'Comment formuler une offre claire qui répond à un besoin urgent des apprenants.',
            isPreview: true,
          },
          {
            id: 'les-2',
            title: 'Fixer un tarif adapté en FCFA',
            duration: '9 min',
            summary: 'Choisir entre offre d’entrée, formation complète et accompagnement.',
          },
        ],
      },
      {
        id: 'mod-2',
        title: 'Module 2 — Mettre en place le tunnel et l’encaissement',
        lessons: [
          {
            id: 'les-3',
            title: 'Relier Capture, Remerciement et Vente',
            duration: '15 min',
            summary: 'Tester le parcours complet sur mobile avant de partager le lien.',
          },
          {
            id: 'les-4',
            title: 'Activer MTN MoMo, Airtel Money et le suivi WhatsApp',
            duration: '11 min',
            summary: 'Vérifier les confirmations de paiement et livrer les accès rapidement.',
          },
        ],
      },
    ],
  },
];

export const SEED_BLOG_POSTS: BlogPost[] = [
  {
    id: 'blg-01',
    slug: 'vendre-sur-whatsapp-brazzaville-pointe-noire',
    title: 'Comment transformer vos visites Facebook en commandes WhatsApp',
    category: 'Vente & PME',
    excerpt: 'Trois pages simples suffisent pour qualifier un prospect avant de démarrer la discussion sur WhatsApp.',
    content:
      'La plupart des commerces en République du Congo répondent encore aux mêmes questions toute la journée sur WhatsApp. En ajoutant une page de vente claire avant le bouton de discussion, vos clients arrivent avec le prix, les modalités de livraison et les délais déjà lus.\n\nCommencez par une promesse directe, trois preuves concrètes et un bouton WhatsApp avec message pré-rempli. Le temps de traitement par commande diminue immédiatement.',
    coverUrl: DEFAULT_IMAGES.pme,
    author: 'Équipe Bara Page',
    status: 'publie',
    publishedAt: DAYS_AGO(7),
    createdAt: DAYS_AGO(8),
    updatedAt: DAYS_AGO(7),
  },
  {
    id: 'blg-02',
    slug: 'encaisser-mobile-money-sans-site-complexe',
    title: 'Encaisser par MTN MoMo et Airtel Money sans boutique lourde',
    category: 'Mobile Money',
    excerpt: 'Pourquoi un tunnel court convertit mieux qu’un catalogue à vingt étapes sur mobile.',
    content:
      'Sur une connexion mobile, chaque chargement supplémentaire coûte des ventes. Un tunnel Capture → Remerciement → Vente relié à Mobile Money permet au client de comprendre l’offre et de régler sans créer de compte.',
    coverUrl: DEFAULT_IMAGES.demo,
    author: 'Équipe Bara Page',
    status: 'brouillon',
    createdAt: DAYS_AGO(2),
    updatedAt: NOW,
  },
];

export const SEED_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'aut-01',
    name: 'Taguer chaque nouvel inscrit tunnel',
    triggerType: 'inscription_tunnel',
    triggerLabel: 'Inscription sur un tunnel Capture',
    actionType: 'ajouter_tag',
    actionLabel: 'Ajouter le tag « Prospect WhatsApp »',
    active: true,
    executionsCount: 128,
    createdAt: DAYS_AGO(15),
    updatedAt: DAYS_AGO(1),
  },
  {
    id: 'aut-02',
    name: 'Inscrire les prospects formation à la séquence de bienvenue',
    triggerType: 'tag_ajoute',
    triggerLabel: 'Tag « Formation » ajouté',
    actionType: 'inscrire_campagne',
    actionLabel: 'Inscrire à « Séquence de bienvenue prospects formation »',
    active: true,
    executionsCount: 64,
    createdAt: DAYS_AGO(12),
    updatedAt: DAYS_AGO(2),
  },
  {
    id: 'aut-03',
    name: 'Donner accès à la formation après paiement Mobile Money',
    triggerType: 'paiement_confirme',
    triggerLabel: 'Paiement Mobile Money confirmé',
    actionType: 'donner_acces_formation',
    actionLabel: 'Ouvrir l’accès à « Lancer et vendre une formation en ligne »',
    active: true,
    executionsCount: 19,
    createdAt: DAYS_AGO(9),
    updatedAt: DAYS_AGO(3),
  },
];

export const SEED_AFFILIATE_SETTINGS: AffiliateSettings = {
  programEnabled: true,
  commissionRate: 25,
  cookieDays: 30,
  payoutThresholdXaf: 15000,
  payoutMethod: 'MTN MoMo ou Airtel Money',
  programDescription:
    'Recommandez Bara Page et vos formations auprès de votre réseau en République du Congo et dans toute la zone francophone. Commission versée mensuellement dès 15 000 FCFA cumulés.',
};

export const SEED_AFFILIATES: AffiliatePartner[] = [
  {
    id: 'aff-01',
    name: 'Patrick Loundou',
    email: 'patrick.loundou@example.cg',
    phone: '+242 06 701 34 88',
    referralCode: 'PATRICK25',
    clicks: 214,
    salesCount: 6,
    commissionEarnedXaf: 37500,
    payoutStatus: 'en_attente',
    createdAt: DAYS_AGO(21),
  },
  {
    id: 'aff-02',
    name: 'Mireille Kodia',
    email: 'mireille.kodia@example.cg',
    phone: '+242 05 219 40 12',
    referralCode: 'MIREILLE25',
    clicks: 148,
    salesCount: 4,
    commissionEarnedXaf: 25000,
    payoutStatus: 'paye',
    createdAt: DAYS_AGO(17),
  },
];
