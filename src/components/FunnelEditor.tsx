import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Monitor,
  RefreshCw,
  Save,
  Smartphone,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  CANONICAL_PAGE_ORDER,
  ConversionMode,
  FunnelLead,
  FunnelPageKey,
  FunnelProject,
  IMAGE_LIBRARY,
  MODE_LABELS,
  MobileMoneyProviderId,
  MobileMoneyTransaction,
  PaymentStatus,
  THEME_PRESETS,
} from '../shared/types';
import { formatFileSize, uploadDesktopMedia } from '../shared/mediaUpload';
import { readJsonResponse } from '../shared/safeFetch';
import { FunnelPageRenderer } from './FunnelPageRenderer';
import { WhatsAppConfigField } from './WhatsAppConfigField';

interface FunnelEditorProps {
  initialFunnel: FunnelProject;
  onBack: () => void;
  onFunnelUpdated: (funnel: FunnelProject) => void;
  onOpenPublished: (slug: string) => void;
}

type InspectorTab = 'textes' | 'images' | 'couleurs' | 'contacts';

export function FunnelEditor({
  initialFunnel,
  onBack,
  onFunnelUpdated,
  onOpenPublished,
}: FunnelEditorProps) {
  const [funnel, setFunnel] = useState<FunnelProject>(initialFunnel);
  const [activePage, setActivePage] = useState<FunnelPageKey>('capture');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('textes');
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenInstruction, setRegenInstruction] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [leads, setLeads] = useState<FunnelLead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [transactions, setTransactions] = useState<MobileMoneyTransaction[]>([]);
  const [transactionsLoading, setTransactionsLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [lastVideoSize, setLastVideoSize] = useState<number | null>(null);

  useEffect(() => {
    setFunnel(initialFunnel);
  }, [initialFunnel.id]);

  useEffect(() => {
    if (inspectorTab !== 'contacts') return;
    setLeadsLoading(true);
    setTransactionsLoading(true);
    fetch(`/api/leads/${funnel.id}`)
      .then((res) => res.json())
      .then((data) => setLeads(Array.isArray(data.leads) ? data.leads : []))
      .catch(() => setLeads([]))
      .finally(() => setLeadsLoading(false));

    fetch(`/api/payments/transactions?funnelId=${encodeURIComponent(funnel.id)}`)
      .then((res) => res.json())
      .then((data) =>
        setTransactions(Array.isArray(data.transactions) ? data.transactions : [])
      )
      .catch(() => setTransactions([]))
      .finally(() => setTransactionsLoading(false));
  }, [inspectorTab, funnel.id]);

  const providerLabel = (id: MobileMoneyProviderId): string => {
    const map: Record<MobileMoneyProviderId, string> = {
      mtn_momo: 'MTN MoMo',
      airtel_money: 'Airtel Money',
      orange_money: 'Orange Money',
      wave: 'Wave',
      moov_money: 'Moov Money',
    };
    return map[id] || id;
  };

  const statusMeta = (status: PaymentStatus): { label: string; cls: string } => {
    if (status === 'succeeded') return { label: 'Confirmé', cls: 'text-emerald-700' };
    if (status === 'pending') return { label: 'En attente', cls: 'text-amber-700' };
    if (status === 'expired') return { label: 'Expiré', cls: 'text-slate-500' };
    if (status === 'failed') return { label: 'Échoué', cls: 'text-red-700' };
    return { label: 'Non configuré', cls: 'text-slate-500' };
  };

  const showToast = (type: 'ok' | 'error', text: string) => {
    setFeedback({ type, text });
    if (type === 'ok') {
      window.setTimeout(() => setFeedback(null), 3200);
    }
  };

  const saveFunnel = async (draft: FunnelProject = funnel): Promise<FunnelProject | null> => {
    setSaving(true);
    try {
      const response = await fetch('/api/funnels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Sauvegarde impossible.');
      setFunnel(data.funnel);
      onFunnelUpdated(data.funnel);
      showToast('ok', 'Modifications enregistrées.');
      return data.funnel as FunnelProject;
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setPublishing(true);
    setFeedback(null);
    try {
      const saved = await saveFunnel(funnel);
      if (!saved) return;
      const response = await fetch(`/api/funnels/${saved.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: saved.slug }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Publication impossible.');
      setFunnel(data.funnel);
      onFunnelUpdated(data.funnel);
      showToast('ok', 'Tunnel publié. Le lien public est prêt.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Erreur lors de la publication.');
    } finally {
      setPublishing(false);
    }
  };

  const handleRegeneratePage = async () => {
    setRegenerating(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/regenerate-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          funnel,
          pageKey: activePage,
          instruction: regenInstruction.trim() || undefined,
        }),
      });
      const parsed = await readJsonResponse<{ content?: Record<string, unknown>; error?: string }>(
        response,
        'La réécriture IA a pris trop de temps ou n’a pas renvoyé de résultat.'
      );
      if (parsed.error || !parsed.data?.content) {
        throw new Error(parsed.error || 'La réécriture IA a échoué.');
      }
      const data = parsed.data;

      const next: FunnelProject = {
        ...funnel,
        pages: {
          ...funnel.pages,
          [activePage]: {
            ...funnel.pages[activePage],
            ...data.content,
          },
        },
      };
      setFunnel(next);
      setRegenInstruction('');
      showToast('ok', `Page ${activePage} réécrite. Pense à enregistrer.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Impossible de réécrire cette page.');
    } finally {
      setRegenerating(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      setFunnel((prev) => ({ ...prev, logoUrl: uploaded.url }));
      showToast('ok', 'Logo importé. Clique sur Enregistrer pour le conserver.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Import du logo impossible.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImage(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      updateActivePageField('imageUrl', uploaded.url);
      updateActivePageField('mediaType', 'image');
      showToast('ok', 'Image importée. Clique sur Enregistrer pour la conserver.');
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Import de l’image impossible.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingVideo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'video');
      setLastVideoSize(uploaded.size);
      setFunnel((prev) => ({
        ...prev,
        pages: {
          ...prev.pages,
          [activePage]: {
            ...prev.pages[activePage],
            videoUrl: uploaded.url,
            mediaType: 'video',
          },
        },
      }));
      showToast('ok', `Vidéo importée (${formatFileSize(uploaded.size)}). Clique sur Enregistrer pour la conserver.`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Import de la vidéo impossible.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const updateActivePageField = (field: string, value: unknown) => {
    setFunnel((prev) => ({
      ...prev,
      pages: {
        ...prev.pages,
        [activePage]: {
          ...prev.pages[activePage],
          [field]: value,
        },
      },
    }));
  };

  const publicUrl = `${window.location.origin}/?p=${funnel.slug}`;

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(publicUrl).catch(() => undefined);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const pageLabels: Record<FunnelPageKey, string> = {
    capture: '01. Capture',
    remerciement: '02. Remerciement',
    vente: '03. Vente',
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-4rem)] bg-[#F4F5F7]">
      {/* Studio Toolbar */}
      <div className="border-b border-slate-200 bg-white px-4 sm:px-6 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Tunnels</span>
            </button>
            <input
              type="text"
              value={funnel.title}
              onChange={(e) => setFunnel((p) => ({ ...p, title: e.target.value }))}
              aria-label="Titre du tunnel"
              className="font-display text-sm sm:text-base font-bold text-[#0F1F38] bg-transparent border-b border-transparent hover:border-slate-300 focus:border-[#EA580C] focus:outline-none px-1 py-0.5 truncate max-w-[200px] sm:max-w-[280px]"
            />
            <span className="hidden lg:inline text-xs text-slate-500 whitespace-nowrap">
              · {funnel.status === 'publie' ? 'Publié' : 'Brouillon'}
            </span>
          </div>

          {/* Page switcher */}
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
            {CANONICAL_PAGE_ORDER.map((key) => {
              const active = activePage === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActivePage(key)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
                      : 'text-slate-600 hover:text-[#0F1F38]'
                  }`}
                >
                  {pageLabels[key]}
                </button>
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setDevice('desktop')}
                aria-label="Aperçu ordinateur"
                className={`rounded-md p-1.5 transition-colors ${
                  device === 'desktop' ? 'bg-white text-[#0F1F38] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDevice('mobile')}
                aria-label="Aperçu mobile"
                className={`rounded-md p-1.5 transition-colors ${
                  device === 'mobile' ? 'bg-white text-[#0F1F38] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => saveFunnel(funnel)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>Enregistrer</span>
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {publishing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{funnel.status === 'publie' ? 'Mettre à jour' : 'Publier'}</span>
            </button>
          </div>
        </div>

        {/* Published URL bar */}
        {funnel.status === 'publie' && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium text-emerald-700 shrink-0">Lien publié :</span>
              <span className="font-mono text-slate-700 truncate">{publicUrl}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#0F1F38]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Copié' : 'Copier'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPublished(funnel.slug)}
                className="inline-flex items-center gap-1 font-semibold text-[#C2410C] hover:text-[#9A3412]"
              >
                <span>Ouvrir la page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-2.5 rounded-md border px-3 py-2 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* Main split workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Left Inspector */}
        <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white flex flex-col max-h-[55vh] lg:max-h-[calc(100vh-9rem)] overflow-hidden">
          <div className="grid grid-cols-4 border-b border-slate-200 text-xs font-medium">
            {[
              { id: 'textes', label: 'Textes' },
              { id: 'images', label: 'Médias' },
              { id: 'couleurs', label: 'Couleurs' },
              { id: 'contacts', label: 'WhatsApp' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInspectorTab(tab.id as InspectorTab)}
                className={`py-3 text-center border-b-2 transition-colors whitespace-nowrap ${
                  inspectorTab === tab.id
                    ? 'border-[#EA580C] text-[#0F1F38] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
            {inspectorTab === 'textes' && (
              <>
                {/* AI rewrite block */}
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-800">
                    Réécrire la page {activePage} avec l’IA
                  </label>
                  <input
                    type="text"
                    value={regenInstruction}
                    onChange={(e) => setRegenInstruction(e.target.value)}
                    placeholder="Ex. Ton plus court et plus rassurant"
                    className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleRegeneratePage}
                    disabled={regenerating}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#0F1F38] px-3 py-2 text-xs font-semibold text-white hover:bg-[#162C4E] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                    <span>{regenerating ? 'Réécriture...' : 'Générer une nouvelle version'}</span>
                  </button>
                </div>

                {activePage === 'capture' && (
                  <div className="space-y-3.5">
                    <Field label="Marque affichée" value={funnel.brandName} onChange={(v) => setFunnel((p) => ({ ...p, brandName: v }))} />
                    <Field label="Surtitre" value={funnel.pages.capture.kicker} onChange={(v) => updateActivePageField('kicker', v)} />
                    <Field label="Titre principal" value={funnel.pages.capture.headline} textarea rows={3} onChange={(v) => updateActivePageField('headline', v)} />
                    <Field label="Sous-titre" value={funnel.pages.capture.subheadline} textarea rows={3} onChange={(v) => updateActivePageField('subheadline', v)} />
                    <Field label="Titre du formulaire" value={funnel.pages.capture.formTitle} onChange={(v) => updateActivePageField('formTitle', v)} />
                    <Field label="Texte du bouton" value={funnel.pages.capture.ctaLabel} onChange={(v) => updateActivePageField('ctaLabel', v)} />
                    <Field label="Phrase de réassurance" value={funnel.pages.capture.reassurance} onChange={(v) => updateActivePageField('reassurance', v)} />
                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-slate-700">Points clés (3 puces)</span>
                      {funnel.pages.capture.bullets.map((b, i) => (
                        <input
                          key={i}
                          type="text"
                          value={b}
                          onChange={(e) => {
                            const next = [...funnel.pages.capture.bullets];
                            next[i] = e.target.value;
                            updateActivePageField('bullets', next);
                          }}
                          className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {activePage === 'remerciement' && (
                  <div className="space-y-3.5">
                    <Field label="Surtitre" value={funnel.pages.remerciement.kicker} onChange={(v) => updateActivePageField('kicker', v)} />
                    <Field label="Titre principal" value={funnel.pages.remerciement.headline} textarea rows={2} onChange={(v) => updateActivePageField('headline', v)} />
                    <Field label="Message" value={funnel.pages.remerciement.message} textarea rows={4} onChange={(v) => updateActivePageField('message', v)} />
                    <Field label="Bouton vers la vente" value={funnel.pages.remerciement.ctaLabel} onChange={(v) => updateActivePageField('ctaLabel', v)} />
                    <Field label="Note complémentaire" value={funnel.pages.remerciement.secondaryNote} onChange={(v) => updateActivePageField('secondaryNote', v)} />
                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-slate-700">Prochaines étapes</span>
                      {funnel.pages.remerciement.nextSteps.map((s, i) => (
                        <input
                          key={i}
                          type="text"
                          value={s}
                          onChange={(e) => {
                            const next = [...funnel.pages.remerciement.nextSteps];
                            next[i] = e.target.value;
                            updateActivePageField('nextSteps', next);
                          }}
                          className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {activePage === 'vente' && (
                  <div className="space-y-3.5">
                    <Field label="Surtitre" value={funnel.pages.vente.kicker} onChange={(v) => updateActivePageField('kicker', v)} />
                    <Field label="Titre principal" value={funnel.pages.vente.headline} textarea rows={3} onChange={(v) => updateActivePageField('headline', v)} />
                    <Field label="Sous-titre" value={funnel.pages.vente.subheadline} textarea rows={3} onChange={(v) => updateActivePageField('subheadline', v)} />
                    <Field label="Bouton d’action principal" value={funnel.pages.vente.primaryCtaLabel} onChange={(v) => updateActivePageField('primaryCtaLabel', v)} />
                    <Field label="Prix affiché" value={funnel.pages.vente.priceLabel} onChange={(v) => updateActivePageField('priceLabel', v)} />
                    <Field label="Précision tarif / paiement" value={funnel.pages.vente.priceNote} onChange={(v) => updateActivePageField('priceNote', v)} />
                    <Field label="Titre problème" value={funnel.pages.vente.problemTitle} onChange={(v) => updateActivePageField('problemTitle', v)} />
                    <Field label="Texte problème" value={funnel.pages.vente.problemText} textarea rows={3} onChange={(v) => updateActivePageField('problemText', v)} />
                    <Field label="Titre solution" value={funnel.pages.vente.solutionTitle} onChange={(v) => updateActivePageField('solutionTitle', v)} />
                    <Field label="Texte solution" value={funnel.pages.vente.solutionText} textarea rows={3} onChange={(v) => updateActivePageField('solutionText', v)} />
                    <Field label="Garantie — titre" value={funnel.pages.vente.guaranteeTitle} onChange={(v) => updateActivePageField('guaranteeTitle', v)} />
                    <Field label="Garantie — texte" value={funnel.pages.vente.guaranteeText} textarea rows={3} onChange={(v) => updateActivePageField('guaranteeText', v)} />
                    <Field label="Titre de clôture" value={funnel.pages.vente.closingHeadline} textarea rows={2} onChange={(v) => updateActivePageField('closingHeadline', v)} />
                  </div>
                )}
              </>
            )}

            {inspectorTab === 'images' && (
              <div className="space-y-6">
                {/* Brand Logo section */}
                <div className="space-y-3 pb-5 border-b border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#0F1F38]">
                      Logo de la marque
                    </span>
                    {funnel.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setFunnel((p) => ({ ...p, logoUrl: undefined }))}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Retirer</span>
                      </button>
                    )}
                  </div>

                  {funnel.logoUrl && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex items-center justify-center">
                      <img
                        src={funnel.logoUrl}
                        alt={funnel.brandName}
                        referrerPolicy="no-referrer"
                        className="max-h-12 w-auto object-contain"
                      />
                    </div>
                  )}

                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                    {uploadingLogo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-500" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                    )}
                    <span>
                      {uploadingLogo
                        ? 'Import du logo...'
                        : funnel.logoUrl
                          ? 'Remplacer le logo depuis le bureau'
                          : 'Importer un logo depuis le bureau'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                      className="sr-only"
                    />
                  </label>

                  {funnel.logoUrl && (
                    <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(funnel.showBrandNameWithLogo)}
                        onChange={(e) =>
                          setFunnel((p) => ({ ...p, showBrandNameWithLogo: e.target.checked }))
                        }
                        className="rounded border-slate-300 text-[#C2410C] focus:ring-[#EA580C]"
                      />
                      <span>Afficher le nom à côté du logo</span>
                    </label>
                  )}
                </div>

                {/* Page media switcher: Image vs Video */}
                <div className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-[#0F1F38] mb-2">
                      Visuel de la page {activePage}
                    </span>
                    <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => updateActivePageField('mediaType', 'image')}
                        className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                          (funnel.pages[activePage].mediaType || 'image') === 'image'
                            ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
                            : 'text-slate-600 hover:text-[#0F1F38]'
                        }`}
                      >
                        Image
                      </button>
                      <button
                        type="button"
                        onClick={() => updateActivePageField('mediaType', 'video')}
                        className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                          funnel.pages[activePage].mediaType === 'video'
                            ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
                            : 'text-slate-600 hover:text-[#0F1F38]'
                        }`}
                      >
                        Vidéo
                      </button>
                    </div>
                  </div>

                  {funnel.pages[activePage].mediaType === 'video' ? (
                    <div className="space-y-3.5">
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Importe une vidéo depuis ton ordinateur (MP4, WebM ou MOV, max 60 Mo). Elle sera lisible directement sur la page publiée.
                      </p>

                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#EA580C]/50 bg-[#EA580C]/5 px-4 py-3 text-xs font-semibold text-[#C2410C] hover:bg-[#EA580C]/10">
                        {uploadingVideo ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Video className="h-4 w-4" />
                        )}
                        <span>
                          {uploadingVideo
                            ? 'Import de la vidéo en cours...'
                            : funnel.pages[activePage].videoUrl
                              ? 'Remplacer la vidéo depuis le bureau'
                              : 'Importer une vidéo depuis le bureau'}
                        </span>
                        <input
                          type="file"
                          accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                          onChange={handleVideoUpload}
                          disabled={uploadingVideo}
                          className="sr-only"
                        />
                      </label>

                      {funnel.pages[activePage].videoUrl && (
                        <div className="space-y-2">
                          <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-950 aspect-video">
                            <video
                              src={funnel.pages[activePage].videoUrl}
                              controls
                              playsInline
                              preload="metadata"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>
                              {lastVideoSize ? `Taille : ${formatFileSize(lastVideoSize)}` : 'Vidéo associée'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                updateActivePageField('videoUrl', undefined);
                                updateActivePageField('mediaType', 'image');
                              }}
                              className="font-medium text-red-700 hover:underline"
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      )}

                      <Field
                        label="Ou colle un lien vidéo direct (.mp4 / .webm)"
                        value={funnel.pages[activePage].videoUrl || ''}
                        placeholder="/api/media/... ou https://..."
                        onChange={(v) => {
                          updateActivePageField('videoUrl', v);
                          if (v.trim()) updateActivePageField('mediaType', 'video');
                        }}
                      />
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-700 hover:bg-slate-100">
                        {uploadingImage ? (
                          <Loader2 className="h-4 w-4 animate-spin text-slate-500" />
                        ) : (
                          <Upload className="h-4 w-4 text-slate-500" />
                        )}
                        <span>
                          {uploadingImage
                            ? 'Import de l’image...'
                            : 'Importer une image depuis le bureau'}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                          onChange={handleImageUpload}
                          disabled={uploadingImage}
                          className="sr-only"
                        />
                      </label>

                      <Field
                        label="Adresse URL de l’image"
                        value={
                          funnel.pages[activePage].imageUrl.startsWith('data:')
                            ? ''
                            : funnel.pages[activePage].imageUrl
                        }
                        placeholder="https://... ou import local"
                        onChange={(v) => updateActivePageField('imageUrl', v)}
                      />

                      <div>
                        <span className="block text-xs font-medium text-slate-700 mb-2">
                          Bibliothèque Bara Page
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          {IMAGE_LIBRARY.map((img) => {
                            const active = funnel.pages[activePage].imageUrl === img.url;
                            return (
                              <button
                                key={img.id}
                                type="button"
                                onClick={() => updateActivePageField('imageUrl', img.url)}
                                className={`group overflow-hidden rounded-lg border text-left transition-colors ${
                                  active
                                    ? 'border-[#EA580C] ring-2 ring-[#EA580C]/20'
                                    : 'border-slate-200 hover:border-slate-300'
                                }`}
                              >
                                <img
                                  src={img.url}
                                  alt={img.label}
                                  referrerPolicy="no-referrer"
                                  className="h-16 w-full object-cover"
                                />
                                <span className="block px-2 py-1.5 text-[11px] font-medium text-slate-700 truncate">
                                  {img.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {inspectorTab === 'couleurs' && (
              <div className="space-y-5">
                <div>
                  <span className="block text-xs font-semibold text-slate-800 mb-2.5">
                    Thèmes prêts à l’emploi
                  </span>
                  <div className="space-y-2">
                    {THEME_PRESETS.map((preset) => {
                      const active = funnel.theme.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setFunnel((p) => ({ ...p, theme: { ...preset } }))}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                            active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 text-xs font-medium text-slate-800">
                            <span
                              className="h-4 w-4 rounded border border-black/10"
                              style={{ backgroundColor: preset.primaryColor }}
                              aria-hidden="true"
                            />
                            {preset.name}
                          </span>
                          {active && <Check className="h-3.5 w-3.5 text-[#0F1F38]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <span className="block text-xs font-semibold text-slate-800">
                    Réglages personnalisés
                  </span>
                  <ColorField
                    label="Couleur principale (boutons)"
                    value={funnel.theme.primaryColor}
                    onChange={(v) => setFunnel((p) => ({ ...p, theme: { ...p.theme, primaryColor: v } }))}
                  />
                  <ColorField
                    label="Couleur de clôture / accent"
                    value={funnel.theme.accentColor}
                    onChange={(v) => setFunnel((p) => ({ ...p, theme: { ...p.theme, accentColor: v } }))}
                  />
                  <ColorField
                    label="Fond des sections alternées"
                    value={funnel.theme.surfaceColor}
                    onChange={(v) => setFunnel((p) => ({ ...p, theme: { ...p.theme, surfaceColor: v } }))}
                  />
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <Field
                    label="Adresse lien publié (slug)"
                    value={funnel.slug}
                    onChange={(v) => setFunnel((p) => ({ ...p, slug: v }))}
                  />
                </div>
              </div>
            )}

            {inspectorTab === 'contacts' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0F1F38] mb-1.5">
                      Action de conversion finale
                    </label>
                    <select
                      value={funnel.contact.mode}
                      onChange={(e) =>
                        setFunnel((p) => ({
                          ...p,
                          contact: { ...p.contact, mode: e.target.value as ConversionMode },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-[#0F1F38] focus:border-[#EA580C] focus:outline-none"
                    >
                      {(['whatsapp', 'paiement', 'devis'] as ConversionMode[]).map((m) => (
                        <option key={m} value={m}>
                          {MODE_LABELS[m].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <WhatsAppConfigField
                    compact
                    phoneNumber={funnel.contact.whatsappNumber}
                    message={funnel.contact.whatsappMessage}
                    offerTitle={funnel.title}
                    onPhoneChange={(val) =>
                      setFunnel((p) => ({ ...p, contact: { ...p.contact, whatsappNumber: val } }))
                    }
                    onMessageChange={(val) =>
                      setFunnel((p) => ({ ...p, contact: { ...p.contact, whatsappMessage: val } }))
                    }
                  />

                  {funnel.contact.mode === 'paiement' && (
                    <Field
                      label="Lien de paiement externe (optionnel)"
                      value={funnel.contact.paymentUrl}
                      placeholder="https://..."
                      onChange={(v) =>
                        setFunnel((p) => ({ ...p, contact: { ...p.contact, paymentUrl: v } }))
                      }
                    />
                  )}

                  {funnel.contact.mode === 'devis' && (
                    <Field
                      label="E-mail de réception des devis"
                      value={funnel.contact.quoteEmail}
                      placeholder="contact@entreprise.com"
                      onChange={(v) =>
                        setFunnel((p) => ({ ...p, contact: { ...p.contact, quoteEmail: v } }))
                      }
                    />
                  )}
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <span className="block text-xs font-semibold text-[#0F1F38]">
                    Inscriptions & devis reçus
                  </span>
                  {leadsLoading ? (
                    <p className="text-xs text-slate-500">Chargement...</p>
                  ) : leads.length === 0 ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 leading-relaxed">
                      Aucune inscription enregistrée pour le moment. Publie ce tunnel et teste le formulaire Capture pour voir les contacts ici.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 border-t border-slate-200">
                      {leads.map((lead) => (
                        <div key={lead.id} className="py-3 text-xs space-y-0.5">
                          <p className="font-semibold text-[#0F1F38]">{lead.name}</p>
                          <p className="text-slate-600 font-mono">{lead.contact}</p>
                          {lead.note && <p className="text-slate-500 italic">{lead.note}</p>}
                          <p className="text-[11px] text-slate-400">
                            {lead.sourcePage} · {new Date(lead.createdAt).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-slate-200 pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold text-[#0F1F38]">
                      Paiements Mobile Money
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTransactionsLoading(true);
                        fetch(`/api/payments/transactions?funnelId=${encodeURIComponent(funnel.id)}`)
                          .then((res) => res.json())
                          .then((data) =>
                            setTransactions(Array.isArray(data.transactions) ? data.transactions : [])
                          )
                          .catch(() => setTransactions([]))
                          .finally(() => setTransactionsLoading(false));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0F1F38]"
                    >
                      <RefreshCw className={`h-3 w-3 ${transactionsLoading ? 'animate-spin' : ''}`} />
                      <span>Actualiser</span>
                    </button>
                  </div>
                  {transactionsLoading ? (
                    <p className="text-xs text-slate-500">Chargement...</p>
                  ) : transactions.length === 0 ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 leading-relaxed">
                      Aucun paiement Mobile Money enregistré sur ce tunnel pour le moment. Les encaissements MTN MoMo, Airtel Money, Orange Money, Wave et Moov Money apparaîtront ici.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 border-t border-slate-200">
                      {transactions.map((tx) => {
                        const st = statusMeta(tx.status);
                        return (
                          <div key={tx.id} className="py-3 text-xs space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#0F1F38]">
                                {providerLabel(tx.provider)}
                              </span>
                              <span className={`font-medium ${st.cls}`}>{st.label}</span>
                            </div>
                            <p className="font-mono text-slate-800 tabular-nums">
                              {tx.amount.toLocaleString('fr-FR')} {tx.currency} · {tx.phoneNumber}
                            </p>
                            {tx.customerName && (
                              <p className="text-slate-600">{tx.customerName}</p>
                            )}
                            <p className="text-[11px] text-slate-400">
                              Réf. {tx.referenceId.slice(0, 10)} · {new Date(tx.createdAt).toLocaleDateString('fr-FR')}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Live Preview Canvas */}
        <section className="lg:col-span-8 xl:col-span-9 p-4 sm:p-6 overflow-y-auto flex justify-center">
          <div
            className={`w-full overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm transition-all duration-200 self-start ${
              device === 'mobile' ? 'max-w-[390px]' : 'max-w-[1040px]'
            }`}
          >
            <FunnelPageRenderer
              funnel={funnel}
              pageKey={activePage}
              previewDevice={device}
              onPageChange={setActivePage}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  textarea = false,
  rows = 2,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  textarea?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-slate-700 mb-1">{label}</span>
      {textarea ? (
        <textarea
          rows={rows}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-[#0F1F38] leading-relaxed focus:border-[#EA580C] focus:outline-none"
        />
      ) : (
        <input
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="w-full rounded-md border border-slate-300 px-2.5 py-2 text-xs text-[#0F1F38] focus:border-[#EA580C] focus:outline-none"
        />
      )}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] text-slate-500 uppercase">{value}</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-9 cursor-pointer rounded border border-slate-300"
        />
      </div>
    </div>
  );
}
