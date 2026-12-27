import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2, X } from 'lucide-react';
import { AutomationRule } from '../shared/types';

interface AutomationsPageProps {
  automations: AutomationRule[];
  onChange: (automations: AutomationRule[]) => void;
}

const TRIGGERS: Array<{ value: AutomationRule['triggerType']; label: string }> = [
  { value: 'inscription_tunnel', label: 'Inscription sur un tunnel Capture' },
  { value: 'tag_ajoute', label: 'Tag ajouté à un contact' },
  { value: 'paiement_confirme', label: 'Paiement Mobile Money confirmé' },
  { value: 'nouvelle_vente', label: 'Nouvelle commande validée' },
  { value: 'demande_devis', label: 'Demande de devis envoyée' },
];

const ACTIONS: Array<{ value: AutomationRule['actionType']; label: string }> = [
  { value: 'ajouter_tag', label: 'Ajouter un tag au contact' },
  { value: 'inscrire_campagne', label: 'Inscrire à une campagne email' },
  { value: 'ouvrir_whatsapp', label: 'Envoyer un suivi WhatsApp' },
  { value: 'envoyer_email', label: 'Envoyer un e-mail de bienvenue' },
  { value: 'donner_acces_formation', label: 'Ouvrir l’accès à une formation' },
];

export function AutomationsPage({ automations, onChange }: AutomationsPageProps) {
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    triggerType: 'inscription_tunnel' as AutomationRule['triggerType'],
    triggerDetail: '',
    actionType: 'ajouter_tag' as AutomationRule['actionType'],
    actionDetail: '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const baseTrigger = TRIGGERS.find((t) => t.value === form.triggerType)?.label || '';
    const baseAction = ACTIONS.find((a) => a.value === form.actionType)?.label || '';
    const res = await fetch('/api/automations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name.trim(),
        triggerType: form.triggerType,
        triggerLabel: form.triggerDetail.trim() ? `${baseTrigger} (${form.triggerDetail.trim()})` : baseTrigger,
        actionType: form.actionType,
        actionLabel: form.actionDetail.trim() ? `${baseAction} : ${form.actionDetail.trim()}` : baseAction,
        active: true,
      }),
    });
    const data = await res.json();
    if (res.ok && data.automation) {
      onChange([data.automation as AutomationRule, ...automations]);
      setForm({
        name: '',
        triggerType: 'inscription_tunnel',
        triggerDetail: '',
        actionType: 'ajouter_tag',
        actionDetail: '',
      });
      setShowAdd(false);
    }
  };

  const handleToggle = async (rule: AutomationRule) => {
    const res = await fetch(`/api/automations/${rule.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !rule.active }),
    });
    const data = await res.json();
    if (res.ok && data.automation) {
      onChange(automations.map((a) => (a.id === rule.id ? (data.automation as AutomationRule) : a)));
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/automations/${id}`, { method: 'DELETE' });
    if (res.ok) onChange(automations.filter((a) => a.id !== id));
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Automatisations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Reliez vos tunnels, tags, paiements Mobile Money, campagnes et accès formations avec des règles simples « Si → Alors ».
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Créer une règle</span>
        </button>
      </div>

      {automations.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
          Aucune règle d’automatisation configurée.
        </div>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {automations.map((rule) => (
            <div key={rule.id} className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="font-display text-base font-bold text-[#0F1F38]">{rule.name}</h2>
                  <span className="text-xs text-slate-400">·</span>
                  <span className={`text-xs font-medium ${rule.active ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {rule.active ? 'Active' : 'En pause'}
                  </span>
                  <span className="text-xs text-slate-400">·</span>
                  <span className="font-mono text-xs text-slate-500 tabular-nums">
                    {rule.executionsCount} exécutions
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span>
                    <strong className="font-semibold text-slate-800">Si :</strong> {rule.triggerLabel}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>
                    <strong className="font-semibold text-slate-800">Alors :</strong> {rule.actionLabel}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggle(rule)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                >
                  {rule.active ? 'Mettre en pause' : 'Activer'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(rule.id)}
                  aria-label={`Supprimer ${rule.name}`}
                  className="text-slate-400 hover:text-red-700 p-1"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">Nouvelle règle</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Nom de la règle</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ex. Ajouter le tag Client après paiement"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Déclencheur (Si)</span>
                <select
                  value={form.triggerType}
                  onChange={(e) => setForm((p) => ({ ...p, triggerType: e.target.value as AutomationRule['triggerType'] }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {TRIGGERS.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                value={form.triggerDetail}
                onChange={(e) => setForm((p) => ({ ...p, triggerDetail: e.target.value }))}
                placeholder="Précision optionnelle (ex. nom du tunnel ou du tag)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Action (Alors)</span>
                <select
                  value={form.actionType}
                  onChange={(e) => setForm((p) => ({ ...p, actionType: e.target.value as AutomationRule['actionType'] }))}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>{a.label}</option>
                  ))}
                </select>
              </label>
              <input
                type="text"
                value={form.actionDetail}
                onChange={(e) => setForm((p) => ({ ...p, actionDetail: e.target.value }))}
                placeholder="Précision optionnelle (ex. tag « Client Mobile Money »)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700">
                  Annuler
                </button>
                <button type="submit" className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]">
                  Créer la règle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
