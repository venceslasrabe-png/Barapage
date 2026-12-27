import React, { useState } from 'react';
import { Check, Copy, Plus, Save, Trash2, X } from 'lucide-react';
import { AffiliatePartner, AffiliateSettings } from '../shared/types';

interface AffiliationPageProps {
  settings: AffiliateSettings;
  affiliates: AffiliatePartner[];
  onChange: (next: { settings?: AffiliateSettings; affiliates?: AffiliatePartner[] }) => void;
}

export function AffiliationPage({ settings, affiliates, onChange }: AffiliationPageProps) {
  const [draftSettings, setDraftSettings] = useState<AffiliateSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '+242 ',
    referralCode: '',
  });

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/affiliates/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draftSettings),
      });
      const data = await res.json();
      if (res.ok && data.affiliateSettings) {
        onChange({ settings: data.affiliateSettings as AffiliateSettings });
        setSavedNotice(true);
        window.setTimeout(() => setSavedNotice(false), 2500);
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAffiliate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const res = await fetch('/api/affiliates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok && data.affiliate) {
      onChange({ affiliates: [data.affiliate as AffiliatePartner, ...affiliates] });
      setForm({ name: '', email: '', phone: '+242 ', referralCode: '' });
      setShowAdd(false);
    }
  };

  const handleTogglePayout = async (a: AffiliatePartner) => {
    const nextStatus = a.payoutStatus === 'paye' ? 'en_attente' : 'paye';
    const res = await fetch(`/api/affiliates/${a.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ payoutStatus: nextStatus }),
    });
    const data = await res.json();
    if (res.ok && data.affiliate) {
      onChange({
        affiliates: affiliates.map((x) => (x.id === a.id ? (data.affiliate as AffiliatePartner) : x)),
      });
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/affiliates/${id}`, { method: 'DELETE' });
    if (res.ok) onChange({ affiliates: affiliates.filter((x) => x.id !== id) });
  };

  const copyRefLink = (partner: AffiliatePartner) => {
    const url = `${window.location.origin}/?ref=${partner.referralCode}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedId(partner.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const totalPendingXaf = affiliates
    .filter((a) => a.payoutStatus === 'en_attente')
    .reduce((sum, a) => sum + a.commissionEarnedXaf, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Programme d’affiliation
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Commissionnez vos partenaires sur chaque vente et réglez leurs gains par MTN MoMo ou Airtel Money.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Ajouter un affilié</span>
        </button>
      </div>

      {/* Program settings */}
      <form
        onSubmit={handleSaveSettings}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F1F38]">
              Paramètres de commission
            </h2>
            <p className="text-xs text-slate-500">
              {totalPendingXaf.toLocaleString('fr-FR')} FCFA de commissions en attente de versement.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draftSettings.programEnabled}
              onChange={(e) =>
                setDraftSettings((p) => ({ ...p, programEnabled: e.target.checked }))
              }
              className="rounded border-slate-300 text-[#C2410C]"
            />
            <span>Programme actif</span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Commission (%)</span>
            <input
              type="number"
              min={1}
              max={80}
              value={draftSettings.commissionRate}
              onChange={(e) =>
                setDraftSettings((p) => ({ ...p, commissionRate: Number(e.target.value) || 20 }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Durée de suivi (jours)</span>
            <input
              type="number"
              min={1}
              max={365}
              value={draftSettings.cookieDays}
              onChange={(e) =>
                setDraftSettings((p) => ({ ...p, cookieDays: Number(e.target.value) || 30 }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">Seuil de paiement (FCFA)</span>
            <input
              type="number"
              min={1000}
              step={500}
              value={draftSettings.payoutThresholdXaf}
              onChange={(e) =>
                setDraftSettings((p) => ({ ...p, payoutThresholdXaf: Number(e.target.value) || 15000 }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-500">
            Moyen de versement : {draftSettings.payoutMethod}
          </span>
          <div className="flex items-center gap-3">
            {savedNotice && <span className="text-xs font-medium text-emerald-700">Enregistré</span>}
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1F38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C4E] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Enregistrer</span>
            </button>
          </div>
        </div>
      </form>

      {/* Affiliates table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[740px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="px-5 py-3.5">Partenaire</th>
              <th className="px-4 py-3.5">Code / Lien</th>
              <th className="px-4 py-3.5 text-right">Clics</th>
              <th className="px-4 py-3.5 text-right">Ventes</th>
              <th className="px-4 py-3.5 text-right">Commissions</th>
              <th className="px-4 py-3.5">Versement</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {affiliates.map((a) => (
              <tr key={a.id}>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-[#0F1F38]">{a.name}</p>
                  <p className="text-xs text-slate-500">{a.phone || a.email}</p>
                </td>
                <td className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => copyRefLink(a)}
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-[#C2410C] hover:text-[#9A3412]"
                  >
                    <span>{a.referralCode}</span>
                    {copiedId === a.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                  {a.clicks}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                  {a.salesCount}
                </td>
                <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#0F1F38] tabular-nums">
                  {a.commissionEarnedXaf.toLocaleString('fr-FR')} FCFA
                </td>
                <td className="px-4 py-3.5 text-xs">
                  <span className={a.payoutStatus === 'paye' ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                    {a.payoutStatus === 'paye' ? 'Payé' : 'En attente'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => handleTogglePayout(a)}
                      className="text-xs font-medium text-slate-700 hover:text-[#0F1F38] whitespace-nowrap"
                    >
                      {a.payoutStatus === 'paye' ? 'Marquer dû' : 'Marquer payé'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(a.id)}
                      className="text-slate-400 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">Nouveau partenaire</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="text-slate-400 hover:text-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddAffiliate} className="space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Nom complet</span>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Téléphone Mobile Money</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">E-mail</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Préfixe code (optionnel)</span>
                <input
                  type="text"
                  value={form.referralCode}
                  onChange={(e) => setForm((p) => ({ ...p, referralCode: e.target.value.toUpperCase() }))}
                  placeholder="EX. KEVIN"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                />
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700">
                  Annuler
                </button>
                <button type="submit" className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]">
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
