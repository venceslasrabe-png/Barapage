import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Trash2, Upload, Video } from 'lucide-react';
import {
  ConversionMode,
  FunnelBriefInput,
  FunnelProject,
  FunnelTarget,
  FunnelTone,
  MODE_LABELS,
  TARGET_LABELS,
  THEME_PRESETS,
} from '../shared/types';
import { formatFileSize, uploadDesktopMedia } from '../shared/mediaUpload';
import { readJsonResponse } from '../shared/safeFetch';
import { WhatsAppConfigField } from './WhatsAppConfigField';

interface GuidedGeneratorProps {
  initialTarget?: FunnelTarget;
  defaultWhatsAppNumber?: string;
  defaultWhatsAppMessage?: string;
  onCancel: () => void;
  onGenerated: (funnel: FunnelProject) => void;
}

const DEFAULT_MODE_BY_TARGET: Record<FunnelTarget, ConversionMode> = {
  formateur: 'paiement',
  pme: 'whatsapp',
  entreprise: 'devis',
};

const TONE_OPTIONS: Array<{ id: FunnelTone; label: string; desc: string }> = [
  { id: 'direct', label: 'Direct & clair', desc: 'Phrases courtes, orientées action.' },
  { id: 'professionnel', label: 'Professionnel', desc: 'Ton sobre et rassurant pour le B2B.' },
  { id: 'chaleureux', label: 'Chaleureux', desc: 'Proche du client, idéal commerce & WhatsApp.' },
  { id: 'premium', label: 'Haut de gamme', desc: 'Style épuré et posé pour offres sélectives.' },
];

export function GuidedGenerator({
  initialTarget = 'pme',
  defaultWhatsAppNumber,
  defaultWhatsAppMessage,
  onCancel,
  onGenerated,
}: GuidedGeneratorProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [target, setTarget] = useState<FunnelTarget>(initialTarget);
  const [mode, setMode] = useState<ConversionMode>(DEFAULT_MODE_BY_TARGET[initialTarget]);
  const [brandName, setBrandName] = useState('');
  const [title, setTitle] = useState('');
  const [offerSummary, setOfferSummary] = useState('');
  const [audienceSummary, setAudienceSummary] = useState('');
  const [promiseSummary, setPromiseSummary] = useState('');
  const [priceAmount, setPriceAmount] = useState('');
  const [currency, setCurrency] = useState<'FCFA' | 'EUR'>('FCFA');
  const [whatsappNumber, setWhatsappNumber] = useState(defaultWhatsAppNumber || '+242');
  const [whatsappMessage, setWhatsappMessage] = useState(defaultWhatsAppMessage || '');
  const [paymentUrl, setPaymentUrl] = useState('');
  const [quoteEmail, setQuoteEmail] = useState('');
  const [tone, setTone] = useState<FunnelTone>('direct');
  const [themeId, setThemeId] = useState<string>(
    initialTarget === 'pme'
      ? THEME_PRESETS[1].id
      : initialTarget === 'entreprise'
        ? THEME_PRESETS[2].id
        : THEME_PRESETS[0].id
  );
  const [customPrimaryColor, setCustomPrimaryColor] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [introVideoUrl, setIntroVideoUrl] = useState('');
  const [introVideoLabel, setIntroVideoLabel] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploadingLogo(true);
    try {
      const res = await uploadDesktopMedia(file, 'image');
      setLogoUrl(res.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’importer le logo.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploadingVideo(true);
    try {
      const res = await uploadDesktopMedia(file, 'video');
      setIntroVideoUrl(res.url);
      setIntroVideoLabel(`${file.name} (${formatFileSize(res.size)})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’importer la vidéo.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSelectTarget = (next: FunnelTarget) => {
    setTarget(next);
    setMode(DEFAULT_MODE_BY_TARGET[next]);
    if (next === 'pme') setThemeId(THEME_PRESETS[1].id);
    else if (next === 'entreprise') setThemeId(THEME_PRESETS[2].id);
    else setThemeId(THEME_PRESETS[0].id);
    setCustomPrimaryColor('');
  };

  const canProceedStep2 =
    title.trim().length >= 3 && offerSummary.trim().length >= 10 && promiseSummary.trim().length >= 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!canProceedStep2) {
      setError('Complète le titre, l’offre et la promesse principale avant de générer.');
      setStep(2);
      return;
    }

    const payload: FunnelBriefInput = {
      brandName: brandName.trim() || title.trim(),
      title: title.trim(),
      logoUrl: logoUrl || undefined,
      introVideoUrl: introVideoUrl || undefined,
      target,
      offerSummary: offerSummary.trim(),
      audienceSummary: audienceSummary.trim(),
      promiseSummary: promiseSummary.trim(),
      priceAmount: priceAmount.trim(),
      currency,
      mode,
      whatsappNumber: whatsappNumber.trim(),
      whatsappMessage: whatsappMessage.trim(),
      paymentUrl: paymentUrl.trim(),
      quoteEmail: quoteEmail.trim(),
      tone,
      themeId,
      customPrimaryColor: customPrimaryColor || undefined,
    };

    setLoading(true);
    try {
      const startResponse = await fetch('/api/generate-funnel/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const startResult = await readJsonResponse<{ jobId?: string; error?: string }>(
        startResponse,
        'Impossible de démarrer la génération IA.'
      );
      if (startResult.error || !startResult.data?.jobId) {
        throw new Error(startResult.error || 'La génération IA n’a pas pu démarrer.');
      }

      const jobId = startResult.data.jobId;
      const deadline = Date.now() + 180_000;
      let generatedFunnel: FunnelProject | null = null;

      while (Date.now() < deadline) {
        await new Promise((resolve) => window.setTimeout(resolve, 1800));
        const statusResponse = await fetch(`/api/generate-funnel/status/${encodeURIComponent(jobId)}`);
        const statusResult = await readJsonResponse<{
          status?: 'pending' | 'done' | 'error';
          funnel?: FunnelProject;
          error?: string;
        }>(statusResponse, 'Impossible de suivre l’avancement de la génération IA.');

        if (statusResult.error) {
          throw new Error(statusResult.error);
        }
        if (statusResult.data?.status === 'error') {
          throw new Error(statusResult.data.error || 'La génération IA a échoué.');
        }
        if (statusResult.data?.status === 'done' && statusResult.data.funnel) {
          generatedFunnel = statusResult.data.funnel;
          break;
        }
      }

      if (!generatedFunnel) {
        throw new Error('La génération prend plus de temps que prévu. Merci de réessayer.');
      }

      onGenerated(generatedFunnel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur réseau lors de la génération.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onCancel}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F1F38] mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Retour</span>
      </button>

      <div className="mb-8">
        <p className="text-xs font-semibold text-[#C2410C] mb-1.5">
          Formulaire guidé · Pages Capture, Remerciement et Vente
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
          Créer un nouveau tunnel
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Réponds en quelques lignes : l’IA rédige tes trois pages dans un ordre garanti, puis tu peux tout ajuster en direct.
        </p>
      </div>

      {/* Clean step indicator */}
      <div className="mb-8 grid grid-cols-3 border-b border-slate-200">
        {[
          { num: 1, label: '01. Cible & action' },
          { num: 2, label: '02. Offre & promesse' },
          { num: 3, label: '03. Prix, contact & style' },
        ].map((item) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num <= 2 || canProceedStep2) setStep(item.num as 1 | 2 | 3);
              }}
              className={`pb-3 text-left text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap truncate pr-2 ${
                active
                  ? 'border-[#EA580C] text-[#0F1F38] font-semibold'
                  : done
                    ? 'border-slate-300 text-slate-700 hover:text-[#0F1F38]'
                    : 'border-transparent text-slate-400'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <label className="block font-display text-base font-semibold text-[#0F1F38] mb-3">
                Pour quel profil crées-tu ce tunnel ?
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                {(['formateur', 'pme', 'entreprise'] as FunnelTarget[]).map((id) => {
                  const selected = target === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectTarget(id)}
                      className={`rounded-xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-[#EA580C] bg-[#EA580C]/5'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#0F1F38]">
                          {TARGET_LABELS[id].title}
                        </span>
                        {selected && <Check className="h-4 w-4 text-[#C2410C] shrink-0" />}
                      </div>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                        {TARGET_LABELS[id].outcome}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-display text-base font-semibold text-[#0F1F38] mb-3">
                Que doit faire le client à la fin de la page de vente ?
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                {(['whatsapp', 'paiement', 'devis'] as ConversionMode[]).map((id) => {
                  const selected = mode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMode(id)}
                      className={`rounded-xl border p-3.5 text-left transition-colors ${
                        selected
                          ? 'border-[#EA580C] bg-[#EA580C]/5 text-[#0F1F38]'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span className="block text-sm font-semibold">{MODE_LABELS[id].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
              >
                <span>Continuer</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="brandName" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Nom de ta marque ou activité
                </label>
                <input
                  id="brandName"
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Ex. Atelier Baobab"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
                />
              </div>
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Titre du projet / de l’offre *
                </label>
                <input
                  id="title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex. Pack lancement Instagram 30 jours"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
                />
              </div>
            </div>

            <div>
              <label htmlFor="offerSummary" className="block text-sm font-medium text-slate-800 mb-1.5">
                Que vends-tu exactement ? *
              </label>
              <textarea
                id="offerSummary"
                rows={3}
                required
                value={offerSummary}
                onChange={(e) => setOfferSummary(e.target.value)}
                placeholder="Décris ton produit, ta formation ou ta prestation en 2 ou 3 phrases simples."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <div>
              <label htmlFor="promiseSummary" className="block text-sm font-medium text-slate-800 mb-1.5">
                Quelle est ta promesse concrète pour le client ? *
              </label>
              <textarea
                id="promiseSummary"
                rows={2}
                required
                value={promiseSummary}
                onChange={(e) => setPromiseSummary(e.target.value)}
                placeholder="Ex. Obtenir tes 10 premiers devis qualifiés en ligne sans dépendre du bouche-à-oreille."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <div>
              <label htmlFor="audienceSummary" className="block text-sm font-medium text-slate-800 mb-1.5">
                À qui s’adresse cette offre ?
              </label>
              <input
                id="audienceSummary"
                type="text"
                value={audienceSummary}
                onChange={(e) => setAudienceSummary(e.target.value)}
                placeholder="Ex. Commerçants indépendants à Brazzaville, Pointe-Noire ou en zone francophone"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            {error && <p className="text-sm font-medium text-red-700">{error}</p>}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Précédent</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!canProceedStep2) {
                    setError('Merci de renseigner le titre, l’offre et la promesse principale.');
                    return;
                  }
                  setError('');
                  setStep(3);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
              >
                <span>Continuer</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="priceAmount" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Prix affiché {mode === 'devis' ? '(optionnel)' : ''}
                </label>
                <input
                  id="priceAmount"
                  type="text"
                  value={priceAmount}
                  onChange={(e) => setPriceAmount(e.target.value)}
                  placeholder={mode === 'devis' ? 'Sur devis' : 'Ex. 25 000'}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0F1F38] focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
                />
              </div>
              <div>
                <label htmlFor="currency" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Devise
                </label>
                <select
                  id="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as 'FCFA' | 'EUR')}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm bg-white text-[#0F1F38] focus:border-[#EA580C] focus:outline-none"
                >
                  <option value="FCFA">FCFA</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <WhatsAppConfigField
                phoneNumber={whatsappNumber}
                message={whatsappMessage}
                offerTitle={title.trim() || undefined}
                onPhoneChange={setWhatsappNumber}
                onMessageChange={setWhatsappMessage}
              />
            </div>

            {mode === 'paiement' && (
              <div>
                <label htmlFor="paymentUrl" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Lien de paiement existant (optionnel)
                </label>
                <input
                  id="paymentUrl"
                  type="url"
                  value={paymentUrl}
                  onChange={(e) => setPaymentUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38]"
                />
              </div>
            )}

            {mode === 'devis' && (
              <div>
                <label htmlFor="quoteEmail" className="block text-sm font-medium text-slate-800 mb-1.5">
                  Adresse e-mail de réception des devis
                </label>
                <input
                  id="quoteEmail"
                  type="email"
                  value={quoteEmail}
                  onChange={(e) => setQuoteEmail(e.target.value)}
                  placeholder="contact@entreprise.com"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-[#0F1F38]"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-800 mb-2">
                Ton éditorial
              </label>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {TONE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTone(opt.id)}
                    className={`rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      tone === opt.id
                        ? 'border-[#EA580C] bg-[#EA580C]/5'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-sm font-semibold text-[#0F1F38]">{opt.label}</span>
                    <span className="block text-xs text-slate-500 mt-0.5">{opt.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-800">
                  Palette de couleurs
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  <span>Couleur libre</span>
                  <input
                    type="color"
                    value={
                      customPrimaryColor ||
                      THEME_PRESETS.find((t) => t.id === themeId)?.primaryColor ||
                      '#EA580C'
                    }
                    onChange={(e) => setCustomPrimaryColor(e.target.value)}
                    className="h-6 w-8 cursor-pointer rounded border border-slate-300"
                  />
                </label>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {THEME_PRESETS.map((preset) => {
                  const selected = themeId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setThemeId(preset.id);
                        setCustomPrimaryColor('');
                      }}
                      className={`flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                        selected
                          ? 'border-slate-900 bg-slate-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="h-5 w-5 rounded border border-black/10 shrink-0"
                        style={{ backgroundColor: preset.primaryColor }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium text-slate-800">{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 border-t border-slate-100 pt-5">
              <div>
                <span className="block text-sm font-medium text-slate-800 mb-2">
                  Logo de la marque (optionnel)
                </span>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  {uploadingLogo ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
                  ) : (
                    <Upload className="h-4 w-4 text-slate-500" />
                  )}
                  <span>
                    {uploadingLogo
                      ? 'Import en cours...'
                      : logoUrl
                        ? 'Remplacer le logo'
                        : 'Importer depuis le bureau'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                    onChange={handleUploadLogo}
                    disabled={uploadingLogo}
                    className="sr-only"
                  />
                </label>
                {logoUrl && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <img
                      src={logoUrl}
                      alt="Logo importé"
                      referrerPolicy="no-referrer"
                      className="h-7 w-auto max-w-[120px] object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Retirer</span>
                    </button>
                  </div>
                )}
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-800 mb-2">
                  Vidéo de présentation (optionnel)
                </span>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-xs font-medium text-slate-700 hover:bg-slate-100">
                  {uploadingVideo ? (
                    <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
                  ) : (
                    <Video className="h-4 w-4 text-slate-500" />
                  )}
                  <span>
                    {uploadingVideo
                      ? 'Import en cours...'
                      : introVideoUrl
                        ? 'Remplacer la vidéo'
                        : 'Importer une vidéo (MP4, WebM, MOV)'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                    onChange={handleUploadVideo}
                    disabled={uploadingVideo}
                    className="sr-only"
                  />
                </label>
                {introVideoUrl && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                    <span className="truncate">{introVideoLabel || 'Vidéo importée'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setIntroVideoUrl('');
                        setIntroVideoLabel('');
                      }}
                      className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-700 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Retirer</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {error}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Précédent</span>
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-6 py-3 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-70"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Rédaction des 3 pages en cours...</span>
                  </>
                ) : (
                  <>
                    <span>Générer le tunnel avec l’IA</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>
    </main>
  );
}
