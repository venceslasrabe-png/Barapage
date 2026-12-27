import React, { useState } from 'react';
import { Loader2, Plus, Send, Sparkles, Trash2, X } from 'lucide-react';
import { CrmTag, EmailBroadcast, EmailCampaign } from '../shared/types';
import { readJsonResponse } from '../shared/safeFetch';

interface EmailsPageProps {
  broadcasts: EmailBroadcast[];
  campaigns: EmailCampaign[];
  tags: CrmTag[];
  onChange: (next: { broadcasts?: EmailBroadcast[]; campaigns?: EmailCampaign[] }) => void;
}

export function EmailsPage({ broadcasts, campaigns, tags, onChange }: EmailsPageProps) {
  const [tab, setTab] = useState<'newsletters' | 'campagnes'>('newsletters');
  const [showNewBroadcast, setShowNewBroadcast] = useState(false);
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [draftingAi, setDraftingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  const [bForm, setBForm] = useState({
    subject: '',
    preheader: '',
    audienceTag: 'Tous',
    channel: 'email' as 'email' | 'whatsapp',
    body: '',
  });

  const [cForm, setCForm] = useState({
    name: '',
    description: '',
    firstSubject: 'Bienvenue — votre accès',
    firstBody: 'Merci pour votre inscription. Retrouvez ici les prochaines étapes.',
  });

  const handleDraftWithAi = async () => {
    if (!aiTopic.trim()) return;
    setDraftingAi(true);
    setAiError('');
    try {
      const res = await fetch('/api/emails/draft-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: aiTopic.trim(), channel: bForm.channel }),
      });
      const parsed = await readJsonResponse<{
        draft?: { subject?: string; preheader?: string; body?: string };
        error?: string;
      }>(res, 'La rédaction IA n’a pas abouti. Veuillez réessayer.');
      if (parsed.error) throw new Error(parsed.error);
      const data = parsed.data || {};
      const draft = data.draft;
      if (draft) {
        setBForm((p) => ({
          ...p,
          subject: draft.subject || p.subject,
          preheader: draft.preheader || p.preheader,
          body: draft.body || p.body,
        }));
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Erreur IA.');
    } finally {
      setDraftingAi(false);
    }
  };

  const handleSaveBroadcast = async (status: 'brouillon' | 'envoye') => {
    if (!bForm.subject.trim()) return;
    const res = await fetch('/api/emails/broadcasts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...bForm, status }),
    });
    const data = await res.json();
    if (res.ok && data.broadcast) {
      onChange({ broadcasts: [data.broadcast as EmailBroadcast, ...broadcasts] });
      setBForm({ subject: '', preheader: '', audienceTag: 'Tous', channel: 'email', body: '' });
      setAiTopic('');
      setShowNewBroadcast(false);
    }
  };

  const handleMarkSent = async (b: EmailBroadcast) => {
    const res = await fetch(`/api/emails/broadcasts/${b.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'envoye' }),
    });
    const data = await res.json();
    if (res.ok && data.broadcast) {
      onChange({
        broadcasts: broadcasts.map((x) => (x.id === b.id ? (data.broadcast as EmailBroadcast) : x)),
      });
    }
  };

  const handleDeleteBroadcast = async (id: string) => {
    const res = await fetch(`/api/emails/broadcasts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onChange({ broadcasts: broadcasts.filter((x) => x.id !== id) });
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cForm.name.trim()) return;
    const res = await fetch('/api/emails/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cForm.name,
        description: cForm.description,
        active: true,
        steps: [
          {
            id: `stp-${Date.now()}`,
            delayDays: 0,
            subject: cForm.firstSubject,
            body: cForm.firstBody,
          },
        ],
      }),
    });
    const data = await res.json();
    if (res.ok && data.campaign) {
      onChange({ campaigns: [data.campaign as EmailCampaign, ...campaigns] });
      setCForm({
        name: '',
        description: '',
        firstSubject: 'Bienvenue — votre accès',
        firstBody: 'Merci pour votre inscription. Retrouvez ici les prochaines étapes.',
      });
      setShowNewCampaign(false);
    }
  };

  const handleToggleCampaign = async (c: EmailCampaign) => {
    const res = await fetch(`/api/emails/campaigns/${c.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !c.active }),
    });
    const data = await res.json();
    if (res.ok && data.campaign) {
      onChange({
        campaigns: campaigns.map((x) => (x.id === c.id ? (data.campaign as EmailCampaign) : x)),
      });
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    const res = await fetch(`/api/emails/campaigns/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onChange({ campaigns: campaigns.filter((x) => x.id !== id) });
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Emails & diffusions
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Envoyez vos newsletters ou messages WhatsApp groupés et programmez des séquences automatiques.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            tab === 'newsletters' ? setShowNewBroadcast(true) : setShowNewCampaign(true)
          }
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{tab === 'newsletters' ? 'Nouvelle diffusion' : 'Nouvelle campagne'}</span>
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        <button
          type="button"
          onClick={() => setTab('newsletters')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            tab === 'newsletters'
              ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
              : 'text-slate-600 hover:text-[#0F1F38]'
          }`}
        >
          Newsletters ({broadcasts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('campagnes')}
          className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
            tab === 'campagnes'
              ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
              : 'text-slate-600 hover:text-[#0F1F38]'
          }`}
        >
          Campagnes ({campaigns.length})
        </button>
      </div>

      {tab === 'newsletters' && (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {broadcasts.length === 0 ? (
            <p className="px-6 py-10 text-sm text-slate-500">
              Aucune diffusion créée pour le moment.
            </p>
          ) : (
            broadcasts.map((b) => (
              <div
                key={b.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4"
              >
                <div className="min-w-0 space-y-1">
                  <p className="font-semibold text-[#0F1F38] truncate">{b.subject}</p>
                  <p className="text-xs text-slate-500">
                    {b.channel === 'whatsapp' ? 'WhatsApp' : 'E-mail'} · Audience : {b.audienceTag} ·{' '}
                    <span className="tabular-nums">{b.recipientsCount} destinataires</span> ·{' '}
                    <span
                      className={
                        b.status === 'envoye' ? 'text-emerald-700 font-medium' : 'text-slate-500'
                      }
                    >
                      {b.status === 'envoye' ? 'Envoyé' : b.status === 'programme' ? 'Programmé' : 'Brouillon'}
                    </span>
                  </p>
                  {b.preheader && (
                    <p className="text-xs text-slate-400 truncate max-w-2xl">{b.preheader}</p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {b.status !== 'envoye' && (
                    <button
                      type="button"
                      onClick={() => handleMarkSent(b)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Marquer envoyé</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteBroadcast(b.id)}
                    aria-label="Supprimer la diffusion"
                    className="text-slate-400 hover:text-red-700 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'campagnes' && (
        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-sm text-slate-500">
              Aucune campagne automatisée pour le moment.
            </div>
          ) : (
            campaigns.map((c) => (
              <section key={c.id} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#0F1F38]">{c.name}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {c.steps.length} étapes · {c.subscribersCount} inscrits ·{' '}
                      <span className={c.active ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {c.active ? 'Active' : 'En pause'}
                      </span>
                    </p>
                    {c.description && (
                      <p className="mt-1.5 text-sm text-slate-600">{c.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleCampaign(c)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                    >
                      {c.active ? 'Mettre en pause' : 'Activer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCampaign(c.id)}
                      aria-label="Supprimer la campagne"
                      className="text-slate-400 hover:text-red-700 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {c.steps.map((step, idx) => (
                    <div key={step.id} className="flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-5 py-3 text-sm">
                      <span className="font-mono text-xs font-semibold text-[#C2410C] tabular-nums w-16 shrink-0">
                        J+{step.delayDays}
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium text-[#0F1F38]">
                          0{idx + 1}. {step.subject}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{step.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* New Broadcast modal */}
      {showNewBroadcast && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">Nouvelle diffusion</h2>
              <button
                type="button"
                onClick={() => setShowNewBroadcast(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-2">
              <label className="block text-xs font-semibold text-slate-800">
                Pré-rédiger avec l’IA
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Ex. Promo week-end sur la formation Excel à Brazzaville"
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleDraftWithAi}
                  disabled={draftingAi || !aiTopic.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1F38] px-3 py-2 text-xs font-semibold text-white hover:bg-[#162C4E] disabled:opacity-50 whitespace-nowrap"
                >
                  {draftingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  <span>Rédiger</span>
                </button>
              </div>
              {aiError && <p className="text-xs text-red-700">{aiError}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Canal</span>
                <select
                  value={bForm.channel}
                  onChange={(e) => setBForm((p) => ({ ...p, channel: e.target.value as 'email' | 'whatsapp' }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                >
                  <option value="email">E-mail</option>
                  <option value="whatsapp">Message WhatsApp</option>
                </select>
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Audience (tag)</span>
                <select
                  value={bForm.audienceTag}
                  onChange={(e) => setBForm((p) => ({ ...p, audienceTag: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                >
                  <option value="Tous">Tous les contacts</option>
                  {tags.map((t) => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Objet / titre</span>
              <input
                type="text"
                value={bForm.subject}
                onChange={(e) => setBForm((p) => ({ ...p, subject: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Phrase d’accroche</span>
              <input
                type="text"
                value={bForm.preheader}
                onChange={(e) => setBForm((p) => ({ ...p, preheader: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">Contenu</span>
              <textarea
                rows={6}
                value={bForm.body}
                onChange={(e) => setBForm((p) => ({ ...p, body: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed focus:border-[#EA580C] focus:outline-none"
              />
            </label>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => handleSaveBroadcast('brouillon')}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Enregistrer en brouillon
              </button>
              <button
                type="button"
                onClick={() => handleSaveBroadcast('envoye')}
                className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
              >
                Enregistrer & envoyer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New Campaign modal */}
      {showNewCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">Nouvelle campagne</h2>
              <button
                type="button"
                onClick={() => setShowNewCampaign(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCampaign} className="space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Nom de la campagne</span>
                <input
                  type="text"
                  required
                  value={cForm.name}
                  onChange={(e) => setCForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ex. Relance prospects boutique Pointe-Noire"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Description</span>
                <input
                  type="text"
                  value={cForm.description}
                  onChange={(e) => setCForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Objet du 1er message (J+0)</span>
                <input
                  type="text"
                  value={cForm.firstSubject}
                  onChange={(e) => setCForm((p) => ({ ...p, firstSubject: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Texte du 1er message</span>
                <textarea
                  rows={3}
                  value={cForm.firstBody}
                  onChange={(e) => setCForm((p) => ({ ...p, firstBody: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewCampaign(false)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
                >
                  Créer la campagne
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
