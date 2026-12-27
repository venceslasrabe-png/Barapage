import React, { useState } from 'react';
import { ArrowRight, Loader2, MessageCircle, Upload, Video } from 'lucide-react';
import {
  DEFAULT_IMAGES,
  FULL_TUNNEL_STEPS,
  FunnelTarget,
} from '../shared/types';
import { uploadDesktopMedia } from '../shared/mediaUpload';
import { SafeImage } from './SafeImage';
import { WhatsAppConfigField } from './WhatsAppConfigField';
import type { AppView } from './TopBar';

interface OverviewPageProps {
  onStartWithTarget: (target?: FunnelTarget) => void;
  onNavigate: (view: AppView) => void;
  funnelsCount: number;
  logoUrl?: string;
  heroVideoUrl?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  onUpdateBrandAssets: (patch: {
    logoUrl?: string | null;
    heroVideoUrl?: string | null;
    whatsappNumber?: string | null;
    whatsappMessage?: string | null;
  }) => Promise<void>;
}

const TARGET_CARDS: Array<{
  id: FunnelTarget;
  title: string;
  subtitle: string;
  outcome: string;
  image: string;
  alt: string;
}> = [
  {
    id: 'formateur',
    title: 'Formateurs',
    subtitle: 'Tunnel complet · Inscription et paiement',
    outcome:
      'Présentez votre programme avec une page de capture, un écran de confirmation et une page de vente prête à encaisser par Mobile Money ou carte.',
    image: DEFAULT_IMAGES.formateur,
    alt: 'Formatrice francophone enregistrant une formation dans un studio lumineux',
  },
  {
    id: 'pme',
    title: 'PME & commerces',
    subtitle: 'Page de vente · Commande sur WhatsApp',
    outcome:
      'Remplacez les explications répétitives en message privé par une page claire où le client comprend l’offre et clique directement sur WhatsApp pour commander.',
    image: DEFAULT_IMAGES.pme,
    alt: 'Dirigeante de PME préparant ses commandes client avec smartphone',
  },
  {
    id: 'entreprise',
    title: 'Entreprises',
    subtitle: 'Site vitrine · Capture et demande de devis',
    outcome:
      'Structurez votre proposition B2B autour d’arguments vérifiables, d’une ressource à télécharger et d’un formulaire de devis qualifié.',
    image: DEFAULT_IMAGES.entreprise,
    alt: 'Équipe de conseil en réunion dans un bureau vitré lumineux',
  },
];

export function OverviewPage({
  onStartWithTarget,
  onNavigate,
  funnelsCount,
  logoUrl,
  heroVideoUrl,
  whatsappNumber,
  whatsappMessage,
  onUpdateBrandAssets,
}: OverviewPageProps) {
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [waModalOpen, setWaModalOpen] = useState(false);
  const [waDraftNumber, setWaDraftNumber] = useState(whatsappNumber || '+242');
  const [waDraftMessage, setWaDraftMessage] = useState(
    whatsappMessage || 'Bonjour Bara Page, je souhaite créer un tunnel de vente pour mon activité.'
  );
  const [savingWa, setSavingWa] = useState(false);

  const openWaModal = () => {
    setWaDraftNumber(whatsappNumber || '+242');
    setWaDraftMessage(
      whatsappMessage || 'Bonjour Bara Page, je souhaite créer un tunnel de vente pour mon activité.'
    );
    setWaModalOpen(true);
  };

  const handleSaveWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingWa(true);
    try {
      await onUpdateBrandAssets({
        whatsappNumber: waDraftNumber.trim() || null,
        whatsappMessage: waDraftMessage.trim() || null,
      });
      setWaModalOpen(false);
    } finally {
      setSavingWa(false);
    }
  };

  const handleBrandLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaError('');
    setUploadingLogo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      await onUpdateBrandAssets({ logoUrl: uploaded.url });
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Import du logo impossible.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleHeroVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaError('');
    setUploadingVideo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'video');
      await onUpdateBrandAssets({ heroVideoUrl: uploaded.url });
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Import de la vidéo impossible.');
    } finally {
      setUploadingVideo(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      {/* Hero section */}
      <section className="py-12 sm:py-16 lg:py-20 border-b border-slate-200">
        <div className="grid gap-10 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#C2410C] mb-3">
              Bara Page · République du Congo & zone francophone
            </p>
            <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight leading-[1.07] text-[#0F1F38] text-balance">
              Ton tunnel de vente prêt en 10 minutes, qui encaisse ou envoie sur WhatsApp.
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
              Remplis un formulaire guidé : l’IA rédige tes pages Capture, Remerciement et Vente pendant que la structure reste garantie. Modifie les textes, les images et les couleurs, puis publie un lien immédiatement partageable.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onStartWithTarget()}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-6 py-3 text-sm sm:text-base font-semibold text-white transition-colors duration-150 hover:bg-[#C2410C] whitespace-nowrap shrink-0"
              >
                <span>Créer mon premier tunnel</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tunnels')}
                className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Voir mes tunnels ({funnelsCount})
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 flex-1 min-h-[300px]">
              {heroVideoUrl ? (
                <video
                  src={heroVideoUrl}
                  poster={DEFAULT_IMAGES.hero}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                >
                  Votre navigateur ne prend pas en charge la lecture vidéo.
                </video>
              ) : (
                <SafeImage
                  src={DEFAULT_IMAGES.hero}
                  alt="Entrepreneur francophone concevant son tunnel de vente sur ordinateur"
                  className="h-full w-full object-cover"
                  fallbackLabel="Bara Page — Studio de création"
                />
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-600">
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 hover:text-[#C2410C]">
                  {uploadingLogo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{logoUrl ? 'Remplacer le logo' : 'Importer un logo'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                    onChange={handleBrandLogo}
                    disabled={uploadingLogo}
                    className="sr-only"
                  />
                </label>

                <span aria-hidden="true" className="text-slate-300">·</span>

                <label className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-slate-700 hover:text-[#C2410C]">
                  {uploadingVideo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Video className="h-3.5 w-3.5" />
                  )}
                  <span>{heroVideoUrl ? 'Remplacer la vidéo' : 'Importer une vidéo'}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                    onChange={handleHeroVideo}
                    disabled={uploadingVideo}
                    className="sr-only"
                  />
                </label>

                <span aria-hidden="true" className="text-slate-300">·</span>

                <button
                  type="button"
                  onClick={openWaModal}
                  className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>
                    {whatsappNumber ? `WhatsApp (${whatsappNumber})` : 'Configurer WhatsApp'}
                  </span>
                </button>
              </div>

              {(logoUrl || heroVideoUrl) && (
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateBrandAssets({ logoUrl: null })}
                      className="hover:text-red-700"
                    >
                      Retirer logo
                    </button>
                  )}
                  {heroVideoUrl && (
                    <button
                      type="button"
                      onClick={() => onUpdateBrandAssets({ heroVideoUrl: null })}
                      className="hover:text-red-700"
                    >
                      Retirer vidéo
                    </button>
                  )}
                </div>
              )}
            </div>

            {mediaError && (
              <p className="mt-2 text-xs font-medium text-red-700">{mediaError}</p>
            )}
          </div>
        </div>
      </section>

      {/* 3 Cibles */}
      <section className="py-14 sm:py-20 border-b border-slate-200">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Trois profils, trois parcours pensés pour convertir
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Choisis ton activité : Bara Page adapte automatiquement le ton, les rubriques et le bouton d’action final.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {TARGET_CARDS.map((card) => (
            <article key={card.id} className="flex flex-col border-b md:border-b-0 pb-6 md:pb-0 border-slate-200">
              <div className="overflow-hidden rounded-xl border border-slate-200 aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={card.image}
                  alt={card.alt}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                  fallbackLabel={card.title}
                />
              </div>
              <p className="mt-4 text-xs font-medium text-slate-500">
                {card.subtitle}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-[#0F1F38]">
                {card.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                {card.outcome}
              </p>
              <button
                type="button"
                onClick={() => onStartWithTarget(card.id)}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C2410C] hover:text-[#9A3412] self-start whitespace-nowrap"
              >
                <span>Générer un modèle {card.title.split(' ')[0]}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Canonical 7-step tunnel strip */}
      <section className="py-14 sm:py-20 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
              L’IA rédige le fond. Le code garantit l’ordre.
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Le parcours complet suit sept étapes éprouvées. La version 1 active immédiatement les trois premières pages essentielles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('architecture')}
            className="text-sm font-semibold text-[#0F1F38] underline underline-offset-4 hover:text-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Explorer l’architecture
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
          {FULL_TUNNEL_STEPS.map((step) => (
            <div
              key={step.key}
              className={`rounded-xl border p-4 flex flex-col justify-between ${
                step.v1
                  ? 'border-slate-900 bg-white'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className={step.v1 ? 'text-[#C2410C] font-semibold' : 'text-slate-400'}>
                    {step.order}.
                  </span>
                  <span className={step.v1 ? 'text-slate-700 font-sans font-medium' : 'text-slate-400 font-sans'}>
                    {step.v1 ? 'V1' : 'À venir'}
                  </span>
                </div>
                <h3 className={`mt-2 font-display text-base font-bold ${step.v1 ? 'text-[#0F1F38]' : 'text-slate-500'}`}>
                  {step.title}
                </h3>
              </div>
              <p className={`mt-2 text-xs leading-relaxed ${step.v1 ? 'text-slate-600' : 'text-slate-500'}`}>
                {step.role}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* How V1 works */}
      <section className="py-14 sm:py-20">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="border-t border-slate-300 pt-5">
            <p className="font-mono text-xs text-[#C2410C] font-medium tabular-nums">01.</p>
            <h3 className="mt-2 font-display text-lg font-bold text-[#0F1F38]">
              Formulaire guidé
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Décris ton offre, ta promesse, ton prix et ton mode d’encaissement (WhatsApp, Mobile Money ou devis).
            </p>
          </div>
          <div className="border-t border-slate-300 pt-5">
            <p className="font-mono text-xs text-[#C2410C] font-medium tabular-nums">02.</p>
            <h3 className="mt-2 font-display text-lg font-bold text-[#0F1F38]">
              Retouche en direct
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Modifie librement chaque texte, change tes images ou tes couleurs, et demande à l’IA de réécrire une page précise.
            </p>
          </div>
          <div className="border-t border-slate-300 pt-5">
            <p className="font-mono text-xs text-[#C2410C] font-medium tabular-nums">03.</p>
            <h3 className="mt-2 font-display text-lg font-bold text-[#0F1F38]">
              Lien publié immédiatement
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Publie ton tunnel en un clic, partage l’adresse et retrouve les contacts inscrits directement dans ton espace.
            </p>
          </div>
        </div>
      </section>

      {waModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <form
            onSubmit={handleSaveWhatsApp}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-5 text-[#0F1F38]"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">
                Configuration du numéro WhatsApp
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                Ce numéro sera enregistré pour Bara Page et pré-rempli automatiquement dans tes nouveaux tunnels.
              </p>
            </div>

            <WhatsAppConfigField
              phoneNumber={waDraftNumber}
              message={waDraftMessage}
              onPhoneChange={setWaDraftNumber}
              onMessageChange={setWaDraftMessage}
            />

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
              {whatsappNumber ? (
                <button
                  type="button"
                  onClick={async () => {
                    await onUpdateBrandAssets({ whatsappNumber: null, whatsappMessage: null });
                    setWaModalOpen(false);
                  }}
                  className="text-xs font-medium text-red-700 hover:underline"
                >
                  Retirer le numéro
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setWaModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingWa}
                  className="rounded-lg bg-[#EA580C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
                >
                  {savingWa ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
