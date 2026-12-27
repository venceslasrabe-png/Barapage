import {
  CANONICAL_PAGE_ORDER,
  DEFAULT_IMAGES,
  THEME_PRESETS,
} from './types.ts';
import type { FunnelProject } from './types.ts';

export const SEED_FUNNELS: FunnelProject[] = [
  {
    id: 'tpl-formateur-abidjan',
    slug: 'formation-marketing-whatsapp',
    title: 'Formation Vendre avec WhatsApp Business',
    brandName: 'Académie Kora',
    target: 'formateur',
    tone: 'direct',
    status: 'publie',
    publishedAt: '2026-12-20T10:30:00.000Z',
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '2026-12-20T10:30:00.000Z',
    offerSummary: 'Formation vidéo pratique de 4 semaines pour transformer les messages WhatsApp en ventes régulières.',
    audienceSummary: 'Commerçants, coachs et indépendants en République du Congo et dans toute la zone francophone.',
    promiseSummary: 'Structurer un catalogue, répondre en 2 minutes et doubler vos commandes confirmées sur WhatsApp.',
    pageOrder: CANONICAL_PAGE_ORDER,
    theme: THEME_PRESETS[0],
    contact: {
      mode: 'paiement',
      whatsappNumber: '+242060000000',
      whatsappMessage: 'Bonjour Académie Kora, je souhaite m’inscrire à la formation Vendre avec WhatsApp Business.',
      paymentUrl: 'https://pay.exemple-bara.com/kora-whatsapp',
      quoteEmail: 'bonjour@academiekora.example',
      currency: 'FCFA',
      priceAmount: '35 000',
    },
    pages: {
      capture: {
        kicker: 'Guide gratuit · Téléchargement immédiat',
        headline: 'Les 7 scripts WhatsApp qui concluent une vente sans forcer',
        subheadline:
          'Recevez la fiche pratique issue de nos sessions avec 120 entrepreneurs francophones pour répondre aux objections prix et livraison.',
        bullets: [
          'Le message d’accueil qui filtre les curieux dès la première minute',
          'La relance courtoise à 24 heures qui récupère les paniers en attente',
          'La réponse claire pour confirmer une commande avec paiement à la livraison ou Mobile Money',
        ],
        formTitle: 'Recevoir le guide par WhatsApp ou e-mail',
        namePlaceholder: 'Votre prénom',
        contactPlaceholder: 'Numéro WhatsApp ou adresse e-mail',
        ctaLabel: 'Recevoir les 7 scripts',
        reassurance: 'Accès immédiat. Vous pouvez vous désinscrire à tout moment.',
        imageUrl: DEFAULT_IMAGES.formateur,
        imageAlt: 'Formatrice présentant un atelier en ligne depuis un studio lumineux',
      },
      remerciement: {
        kicker: 'Inscription confirmée',
        headline: 'Votre guide est en route',
        message:
          'Merci pour votre inscription. Nous avons préparé vos 7 scripts prêts à copier-coller. Avant de partir, découvrez le programme complet pour structurer toute votre machine de vente en 4 semaines.',
        nextSteps: [
          'Vérifiez votre boîte de réception ou vos messages WhatsApp d’ici 2 minutes.',
          'Testez le script d’accueil dès votre prochaine demande client.',
          'Consultez la présentation du programme intensif ci-dessous.',
        ],
        ctaLabel: 'Voir le programme complet',
        secondaryNote: 'Session suivante ouverte — places limitées à 40 participants.',
        imageUrl: DEFAULT_IMAGES.demo,
        imageAlt: 'Carnet, smartphone et ordinateur sur un bureau minimaliste',
      },
      vente: {
        kicker: 'Formation pratique · 4 semaines',
        headline: 'Passez de réponses improvisées à un processus de vente WhatsApp qui encaisse chaque jour',
        subheadline:
          'Une méthode directe en 12 leçons vidéo, modèles de messages prêts à l’emploi et suivi hebdomadaire pour transformer vos conversations en commandes confirmées.',
        primaryCtaLabel: 'Valider mon inscription',
        priceLabel: '35 000 FCFA',
        priceNote: 'Paiement unique par Mobile Money ou carte · Accès à vie',
        problemTitle: 'Ce qui bloque vos ventes aujourd’hui',
        problemText:
          'Vous recevez des messages tous les jours, mais la majorité s’arrêtent après « c’est combien ? ». Sans structure claire ni relance organisée, vous perdez du temps et des clients prêts à acheter.',
        solutionTitle: 'Un système simple que votre équipe peut appliquer dès demain',
        solutionText:
          'Chaque module montre l’écran pas à pas : organiser les étiquettes, rédiger un catalogue lisible, qualifier le besoin en deux questions et conclure par Mobile Money sans friction.',
        featuresTitle: 'Ce qui est inclus dans votre accès',
        features: [
          {
            title: '12 leçons vidéo courtes',
            description: 'Des tutoriels directs de 10 à 15 minutes à regarder sur téléphone.',
          },
          {
            title: 'Bibliothèque de 25 réponses',
            description: 'Modèles pour le prix, la livraison, les délais et les relances.',
          },
          {
            title: 'Modèle de suivi quotidien',
            description: 'Tableau simple pour ne plus oublier aucun prospect en cours.',
          },
          {
            title: 'Atelier de correction en direct',
            description: 'Relecture de vos messages réels et ajustements avec le formateur.',
          },
        ],
        testimonial: {
          name: 'Awa Diallo',
          role: 'Fondatrice, Atelier Karité Brazzaville',
          quote:
            'Avant la formation, je passais 3 heures par soir à répondre au hasard. En mettant les étiquettes et la relance du lendemain, nos commandes confirmées ont augmenté nettement dès le premier mois.',
        },
        guaranteeTitle: 'Garantie satisfaction 14 jours',
        guaranteeText:
          'Si le programme ne vous apporte aucune amélioration concrète après avoir suivi les deux premiers modules, écrivez-nous sous 14 jours pour un remboursement intégral.',
        faqTitle: 'Questions fréquentes',
        faq: [
          {
            question: 'Puis-je suivre la formation uniquement depuis mon téléphone ?',
            answer: 'Oui. Toutes les vidéos et les fiches PDF sont pensées pour une lecture fluide sur mobile.',
          },
          {
            question: 'Quels moyens de paiement sont acceptés ?',
            answer: 'MTN MoMo, Airtel Money en République du Congo, ainsi que Orange Money, Wave, Moov Money et carte bancaire selon votre pays francophone.',
          },
          {
            question: 'Combien de temps ai-je accès aux cours ?',
            answer: 'L’accès aux leçons et aux mises à jour est inclus sans abonnement mensuel.',
          },
        ],
        closingHeadline: 'Prêt à professionnaliser vos ventes sur WhatsApp ?',
        closingText: 'Rejoignez la cohorte actuelle et appliquez votre premier tunnel de conversation cette semaine.',
        imageUrl: DEFAULT_IMAGES.formateur,
        imageAlt: 'Atelier vidéo en studio clair pour la formation WhatsApp Business',
      },
    },
    viewsCount: 148,
  },
  {
    id: 'tpl-pme-cosmetique',
    slug: 'maison-solene-coffret-eclat',
    title: 'Coffret Éclat Karité & Hibiscus',
    brandName: 'Maison Solène',
    target: 'pme',
    tone: 'chaleureux',
    status: 'publie',
    publishedAt: '2026-12-22T14:15:00.000Z',
    createdAt: '2026-12-21T11:00:00.000Z',
    updatedAt: '2026-12-22T14:15:00.000Z',
    offerSummary: 'Routine naturelle en 3 soins fabriquée en petite série, commandée directement sur WhatsApp.',
    audienceSummary: 'Femmes actives cherchant des soins naturels doux et efficaces avec livraison express.',
    promiseSummary: 'Une peau nourrie et lumineuse dès 14 jours, livrée à domicile en 24 heures.',
    pageOrder: CANONICAL_PAGE_ORDER,
    theme: THEME_PRESETS[1],
    contact: {
      mode: 'whatsapp',
      whatsappNumber: '+242050000000',
      whatsappMessage: 'Bonjour Maison Solène, je souhaite commander le Coffret Éclat Karité & Hibiscus (18 500 FCFA).',
      paymentUrl: '',
      quoteEmail: 'commandes@maisonsolene.example',
      currency: 'FCFA',
      priceAmount: '18 500',
    },
    pages: {
      capture: {
        kicker: 'Diagnostic offert',
        headline: 'Trouvez la routine naturelle adaptée à votre peau en 60 secondes',
        subheadline:
          'Laissez votre prénom et votre WhatsApp pour recevoir notre guide des 3 gestes du matin et un bon de livraison offerte sur votre première commande.',
        bullets: [
          'Conseils personnalisés pour peaux mixtes, sèches ou sensibles',
          'Composition complète transparente sans parfum de synthèse',
          'Livraison offerte à Brazzaville et Pointe-Noire, expédition dans la zone francophone',
        ],
        formTitle: 'Recevoir mon guide et la livraison offerte',
        namePlaceholder: 'Prénom',
        contactPlaceholder: 'Numéro WhatsApp',
        ctaLabel: 'Recevoir mon diagnostic',
        reassurance: 'Réponse humaine sous 15 minutes aux heures d’ouverture.',
        imageUrl: DEFAULT_IMAGES.pme,
        imageAlt: 'Créatrice de soins naturels préparant un coffret dans sa boutique lumineuse',
      },
      remerciement: {
        kicker: 'Merci pour votre confiance',
        headline: 'Votre avantage livraison offerte est réservé',
        message:
          'Notre conseillère vous envoie votre fiche routine par WhatsApp. Si vous souhaitez commander dès aujourd’hui, consultez le détail du Coffret Éclat ci-dessous.',
        nextSteps: [
          'Gardez votre téléphone à portée de main pour le message de confirmation.',
          'Choisissez votre créneau de livraison directement sur WhatsApp.',
          'Payez par MTN MoMo, Airtel Money ou à la réception.',
        ],
        ctaLabel: 'Découvrir le coffret',
        secondaryNote: 'Stock artisanal préparé chaque mardi et vendredi.',
        imageUrl: DEFAULT_IMAGES.pme,
        imageAlt: 'Flacons en verre ambré et coffrets en papier naturel sur un comptoir clair',
      },
      vente: {
        kicker: 'Édition artisanale · 3 soins complets',
        headline: 'Le coffret quotidien qui nourrit sans alourdir, livré chez vous en 24h',
        subheadline:
          'Huile d’hibiscus pressée à froid, baume au karité fouetté et savon doux à l’avoine. Une routine courte, propre et pensée pour le climat chaud.',
        primaryCtaLabel: 'Commander sur WhatsApp',
        priceLabel: '18 500 FCFA',
        priceNote: 'Coffret complet 3 formats · Paiement MTN MoMo, Airtel Money ou livraison',
        problemTitle: 'Trop de produits compliqués pour un résultat décevant',
        problemText:
          'Accumuler cinq flacons agressifs finit souvent par irriter la peau ou laisser un fini brillant inconfortable en milieu de journée.',
        solutionTitle: 'Trois formules courtes qui respectent l’équilibre cutané',
        solutionText:
          'Chaque ingrédient est choisi pour sa pureté et sa légèreté. Deux minutes le matin, deux minutes le soir, avec un accompagnement direct par message si vous avez une question.',
        featuresTitle: 'Contenu du coffret',
        features: [
          {
            title: 'Savon surgras à l’avoine (100 g)',
            description: 'Nettoie sans tirailler et prépare la peau au soin.',
          },
          {
            title: 'Sérum huile d’hibiscus (30 ml)',
            description: 'Texture sèche rapide pour un teint reposé et souple.',
          },
          {
            title: 'Baume karité fouetté (60 g)',
            description: 'Protection nocturne légère pour les zones sèches.',
          },
          {
            title: 'Fiche rituel imprimée',
            description: 'Dosages exacts et ordre d’application matin et soir.',
          },
        ],
        testimonial: {
          name: 'Mariam Sarr',
          role: 'Cliente vérifiée, Pointe-Noire',
          quote:
            'Commande passée sur WhatsApp à 10h, reçue le jour même à 16h. L’huile pénètre vite sans laisser de film gras, et ma peau est nettement plus douce.',
        },
        guaranteeTitle: 'Remplacement garanti en cas de flacon abîmé',
        guaranteeText:
          'Si un article arrive endommagé lors de la livraison, envoyez une simple photo sur WhatsApp et nous vous expédions un remplacement sans frais.',
        faqTitle: 'Questions fréquentes',
        faq: [
          {
            question: 'Comment se passe la commande sur WhatsApp ?',
            answer: 'Cliquez sur le bouton, confirmez votre quartier et votre créneau. Aucun compte n’est nécessaire.',
          },
          {
            question: 'Combien de temps dure le coffret ?',
            answer: 'Environ 6 à 8 semaines avec une utilisation quotidienne matin et soir.',
          },
          {
            question: 'Livrez-vous hors de la capitale ?',
            answer: 'Oui, par transporteur partenaire sous 48 à 72 heures avec suivi par message.',
          },
        ],
        closingHeadline: 'Commandez votre coffret directement par message',
        closingText: 'Notre équipe vous confirme la disponibilité et le passage du livreur en quelques minutes.',
        imageUrl: DEFAULT_IMAGES.pme,
        imageAlt: 'Préparation de coffrets botaniques sur un comptoir en pierre claire',
      },
    },
    viewsCount: 92,
  },
  {
    id: 'tpl-entreprise-conseil',
    slug: 'cabinet-bassin-audit-digital',
    title: 'Audit digital & acquisition B2B',
    brandName: 'Cabinet Bassin',
    target: 'entreprise',
    tone: 'professionnel',
    status: 'brouillon',
    createdAt: '2026-12-24T16:00:00.000Z',
    updatedAt: '2026-12-24T16:00:00.000Z',
    offerSummary: 'Diagnostic complet de présence web et plan d’acquisition qualifiée pour PME et ETI.',
    audienceSummary: 'Directeurs généraux, responsables commerciaux et directions marketing.',
    promiseSummary: 'Identifier en 10 jours les leviers concrets qui freinent vos demandes de devis en ligne.',
    pageOrder: CANONICAL_PAGE_ORDER,
    theme: THEME_PRESETS[2],
    contact: {
      mode: 'devis',
      whatsappNumber: '+242061000000',
      whatsappMessage: 'Bonjour Cabinet Bassin, nous souhaitons échanger sur un audit digital.',
      paymentUrl: '',
      quoteEmail: 'direction@cabinetbassin.example',
      currency: 'EUR',
      priceAmount: '1 800',
    },
    pages: {
      capture: {
        kicker: 'Checklist dirigeant · Format PDF',
        headline: 'Évaluez la maturité digitale de votre acquisition en 15 points',
        subheadline:
          'Recevez la grille utilisée par nos consultants avant chaque audit B2B pour repérer les fuites de prospects sur votre site.',
        bullets: [
          'Lisibilité de l’offre et clarté des formulaires de devis',
          'Vitesse mobile et parcours de conversion depuis les réseaux',
          'Mesure fiable des demandes commerciales générées',
        ],
        formTitle: 'Télécharger la grille d’évaluation',
        namePlaceholder: 'Nom complet',
        contactPlaceholder: 'Adresse e-mail professionnelle',
        ctaLabel: 'Recevoir la grille',
        reassurance: 'Envoi immédiat sans démarchage automatisé.',
        imageUrl: DEFAULT_IMAGES.entreprise,
        imageAlt: 'Équipe de consultants autour d’une table de réunion lumineuse',
      },
      remerciement: {
        kicker: 'Document envoyé',
        headline: 'Votre grille est disponible',
        message:
          'Merci pour votre demande. Vous pouvez consulter dès maintenant la présentation détaillée de notre mission Audit & Plan d’action 90 jours.',
        nextSteps: [
          'Parcourez les 15 critères avec votre responsable commercial.',
          'Notez les trois points qui génèrent le plus de friction.',
          'Demandez un chiffrage si vous souhaitez un diagnostic accompagné.',
        ],
        ctaLabel: 'Voir la mission d’audit',
        secondaryNote: 'Intervention à distance ou dans vos locaux.',
        imageUrl: DEFAULT_IMAGES.entreprise,
        imageAlt: 'Réunion de travail dans un cabinet de conseil vitré',
      },
      vente: {
        kicker: 'Mission B2B · 10 jours ouvrés',
        headline: 'Transformez votre site vitrine en source mesurable de demandes de devis',
        subheadline:
          'Un audit opérationnel livré avec un plan priorisé par impact commercial, sans jargon technique ni recommandations génériques.',
        primaryCtaLabel: 'Demander un devis',
        priceLabel: 'À partir de 1 800 EUR',
        priceNote: 'Livrable complet + restitution en comité de direction',
        problemTitle: 'Un site présent, mais peu de rendez-vous qualifiés',
        problemText:
          'De nombreuses entreprises investissent dans un site vitrine sans jamais relier les pages aux questions réelles des acheteurs ni suivre précisément l’origine des devis signés.',
        solutionTitle: 'Un diagnostic chiffré et immédiatement exécutable',
        solutionText:
          'Nos consultants analysent vos parcours actuels, vos pages concurrentes et vos formulaires pour produire une feuille de route concrète sur 90 jours.',
        featuresTitle: 'Livrables de la mission',
        features: [
          {
            title: 'Audit des parcours clés',
            description: 'Analyse desktop et mobile de chaque page stratégique.',
          },
          {
            title: 'Refonte des messages',
            description: 'Propositions de titres, arguments et preuves pour vos offres.',
          },
          {
            title: 'Feuille de route 90 jours',
            description: 'Priorités classées par effort et retour commercial attendu.',
          },
          {
            title: 'Restitution dirigeant',
            description: 'Session de 60 minutes avec vos équipes pour valider les actions.',
          },
        ],
        testimonial: {
          name: 'Jean-Luc Kouassi',
          role: 'Directeur commercial, LogisPro Services',
          quote:
            'Le rapport nous a permis de simplifier notre page devis en deux semaines. Nous avons gagné en clarté auprès de nos prospects grands comptes.',
        },
        guaranteeTitle: 'Livrable actionnable ou séance supplémentaire offerte',
        guaranteeText:
          'Si une recommandation ne vous semble pas claire pour vos équipes techniques, nous ajoutons un atelier de cadrage sans facturation complémentaire.',
        faqTitle: 'Questions fréquentes',
        faq: [
          {
            question: 'Quelles informations devons-nous fournir ?',
            answer: 'L’adresse du site, vos deux offres prioritaires et, si disponible, vos statistiques mensuelles.',
          },
          {
            question: 'Pouvez-vous également réaliser les pages ensuite ?',
            answer: 'Oui, un devis séparé peut être proposé une fois le plan validé.',
          },
          {
            question: 'Quel est le délai de remise ?',
            answer: '10 jours ouvrés à compter de la réunion de lancement.',
          },
        ],
        closingHeadline: 'Obtenez une proposition adaptée à votre contexte',
        closingText: 'Précisez votre besoin et recevez un devis structuré sous 24 heures ouvrées.',
        imageUrl: DEFAULT_IMAGES.entreprise,
        imageAlt: 'Direction et consultants en réunion de cadrage stratégique',
      },
    },
    viewsCount: 24,
  },
];
