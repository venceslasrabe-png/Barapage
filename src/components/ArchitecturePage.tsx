import React, { useState, useEffect } from 'react';
import { Check, Copy, Plus, Trash2 } from 'lucide-react';
import {
  FULL_TUNNEL_STEPS,
  FunnelTarget,
  InterviewNote,
  TARGET_LABELS,
} from '../shared/types';

export function ArchitecturePage() {
  const [interviews, setInterviews] = useState<InterviewNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [target, setTarget] = useState<FunnelTarget>('formateur');
  const [personName, setPersonName] = useState('');
  const [businessContext, setBusinessContext] = useState('');
  const [mainPain, setMainPain] = useState('');
  const [paymentPreference, setPaymentPreference] = useState('MTN MoMo / Airtel Money');
  const [keyTakeaway, setKeyTakeaway] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [copiedSpec, setCopiedSpec] = useState(false);

  useEffect(() => {
    fetch('/api/interviews')
      .then((res) => res.json())
      .then((data) => setInterviews(Array.isArray(data.interviews) ? data.interviews : []))
      .catch(() => setInterviews([]))
      .finally(() => setLoading(false));
  }, []);

  const counts: Record<FunnelTarget, number> = {
    formateur: interviews.filter((i) => i.target === 'formateur').length,
    pme: interviews.filter((i) => i.target === 'pme').length,
    entreprise: interviews.filter((i) => i.target === 'entreprise').length,
  };

  const handleAddInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!personName.trim() || !mainPain.trim()) {
      setError('Indique au moins le prénom de la personne et son problème principal.');
      return;
    }
    setSaving(true);
    try {
      const response = await fetch('/api/interviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target,
          personName: personName.trim(),
          businessContext: businessContext.trim(),
          mainPain: mainPain.trim(),
          paymentPreference: paymentPreference.trim(),
          keyTakeaway: keyTakeaway.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Enregistrement impossible.');
      setInterviews((prev) => [data.interview as InterviewNote, ...prev]);
      setPersonName('');
      setBusinessContext('');
      setMainPain('');
      setKeyTakeaway('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur réseau.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/interviews/${id}`, { method: 'DELETE' });
      setInterviews((prev) => prev.filter((i) => i.id !== id));
    } catch {
      // Keep UI unchanged on failure
    }
  };

  const handleCopySpec = () => {
    const lines: string[] = [
      '# Cahier des charges V1 — Bara Page',
      '',
      'Marché clé : République du Congo (Brazzaville, Pointe-Noire) & reste de la zone francophone.',
      '',
      '## Promesse',
      '« Ton tunnel de vente prêt en 10 minutes, qui encaisse ou envoie le client sur WhatsApp. »',
      '',
      '## Périmètre V1',
      '- Formulaire guidé en 3 étapes (cible, offre/promesse, prix/contact/style)',
      '- Génération IA structurée et édition en direct des textes, images et couleurs',
      '- Publication d’un lien partageable pour les pages Capture, Remerciement et Vente',
      '',
      '## Synthèse des entretiens terrain',
      `- Formateurs : ${counts.formateur} / 5`,
      `- PME & commerces : ${counts.pme} / 5`,
      `- Entreprises : ${counts.entreprise} / 5`,
      '',
    ];

    interviews.forEach((item) => {
      lines.push(`### ${item.personName} (${TARGET_LABELS[item.target].short})`);
      if (item.businessContext) lines.push(`- Activité : ${item.businessContext}`);
      lines.push(`- Frein principal : ${item.mainPain}`);
      if (item.paymentPreference) lines.push(`- Paiement préféré : ${item.paymentPreference}`);
      if (item.keyTakeaway) lines.push(`- Enseignement clé : ${item.keyTakeaway}`);
      lines.push('');
    });

    navigator.clipboard?.writeText(lines.join('\n')).catch(() => undefined);
    setCopiedSpec(true);
    window.setTimeout(() => setCopiedSpec(false), 2200);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16">
      {/* Architecture Section */}
      <section>
        <div className="max-w-2xl mb-8">
          <p className="text-xs font-semibold text-[#C2410C] mb-2">
            Architecture produit & technique
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            L’ordre des pages garanti par le code, le contenu rédigé par l’IA
          </h1>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            Chaque tunnel généré respecte une séquence commerciale stricte. L’IA remplit un schéma structuré : impossible de casser la hiérarchie des rubriques ou d’oublier le bouton d’action.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 w-16">Ordre</th>
                <th className="py-3 px-4">Page du tunnel</th>
                <th className="py-3 px-4">Rôle précis</th>
                <th className="py-3 px-4 w-28">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {FULL_TUNNEL_STEPS.map((step) => (
                <tr key={step.key} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                    {step.order}.
                  </td>
                  <td className="py-3.5 px-4 font-display font-semibold text-[#0F1F38]">
                    {step.title}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600">{step.role}</td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span className={step.v1 ? 'text-emerald-700' : 'text-slate-400'}>
                      {step.v1 ? 'Active (V1)' : 'Feuille de route'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3 text-sm">
          <div className="border-t border-slate-200 pt-4">
            <h2 className="font-display font-bold text-[#0F1F38] mb-1">Rédaction structurée</h2>
            <p className="text-slate-600 leading-relaxed">
              Le serveur appelle le modèle IA avec un schéma JSON strict imposant chaque bloc (promesse, problème, solution, garantie, FAQ).
            </p>
          </div>
          <div className="border-t border-slate-200 pt-4">
            <h2 className="font-display font-bold text-[#0F1F38] mb-1">Édition & publication</h2>
            <p className="text-slate-600 leading-relaxed">
              Toutes les modifications de textes, d’images et de couleurs sont enregistrées et servies sur un lien partageable indépendant.
            </p>
          </div>
          <div className="border-t border-slate-200 pt-4">
            <h2 className="font-display font-bold text-[#0F1F38] mb-1">Évolution cible</h2>
            <p className="text-slate-600 leading-relaxed">
              Conçu pour évoluer vers une architecture de production Next.js, Supabase (authentification et base), IA et déploiement Netlify.
            </p>
          </div>
        </div>
      </section>

      {/* Field Interviews Tracker (5 per target) */}
      <section className="border-t border-slate-200 pt-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#C2410C] mb-2">
              Prochaine étape · Validation terrain
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
              Suivi des 15 entretiens (5 par cible)
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Consigne les retours réels de tes futurs utilisateurs avant de figer le cahier des charges de la version 1.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopySpec}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {copiedSpec ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedSpec ? 'Cahier des charges copié' : 'Copier le cahier des charges'}</span>
          </button>
        </div>

        {/* Counters */}
        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          {(['formateur', 'pme', 'entreprise'] as FunnelTarget[]).map((t) => (
            <div key={t} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500 font-medium">{TARGET_LABELS[t].title}</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#0F1F38] font-mono tabular-nums">
                {counts[t]} / 5
              </p>
              <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-[#EA580C] transition-all duration-300"
                  style={{ width: `${Math.min(100, (counts[t] / 5) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Add form */}
          <form
            onSubmit={handleAddInterview}
            className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <h3 className="font-display text-base font-bold text-[#0F1F38]">
              Ajouter un entretien
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {(['formateur', 'pme', 'entreprise'] as FunnelTarget[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTarget(t)}
                  className={`rounded-lg border px-2 py-2 text-xs font-medium transition-colors ${
                    target === t
                      ? 'border-[#EA580C] bg-[#EA580C]/5 text-[#C2410C] font-semibold'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {TARGET_LABELS[t].short}
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder="Prénom / Nom *"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
              />
              <input
                type="text"
                value={businessContext}
                onChange={(e) => setBusinessContext(e.target.value)}
                placeholder="Secteur ou ville"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
              />
            </div>

            <textarea
              rows={2}
              value={mainPain}
              onChange={(e) => setMainPain(e.target.value)}
              placeholder="Quel est son blocage principal pour vendre en ligne ? *"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
            />

            <input
              type="text"
              value={paymentPreference}
              onChange={(e) => setPaymentPreference(e.target.value)}
              placeholder="Moyen de paiement préféré (MTN MoMo, Airtel Money, Orange Money, Wave...)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
            />

            <textarea
              rows={2}
              value={keyTakeaway}
              onChange={(e) => setKeyTakeaway(e.target.value)}
              placeholder="Point clé à retenir pour la V1"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
            />

            {error && <p className="text-xs font-medium text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={saving}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{saving ? 'Enregistrement...' : 'Enregistrer l’entretien'}</span>
            </button>
          </form>

          {/* Notes list */}
          <div className="lg:col-span-7">
            {loading ? (
              <p className="text-sm text-slate-500">Chargement des notes...</p>
            ) : interviews.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                <p className="font-display text-base font-semibold text-[#0F1F38]">
                  Aucun entretien enregistré pour l’instant
                </p>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                  Utilise le formulaire à gauche après chaque échange avec un formateur, une PME ou une entreprise pour centraliser tes retours terrain.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {interviews.map((note) => (
                  <div key={note.id} className="p-5 flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#0F1F38] text-sm">
                          {note.personName}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{TARGET_LABELS[note.target].short}</span>
                        {note.businessContext && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{note.businessContext}</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {note.mainPain}
                      </p>
                      {(note.paymentPreference || note.keyTakeaway) && (
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {note.paymentPreference ? `Paiement : ${note.paymentPreference}` : ''}
                          {note.paymentPreference && note.keyTakeaway ? ' · ' : ''}
                          {note.keyTakeaway ? `À retenir : ${note.keyTakeaway}` : ''}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(note.id)}
                      aria-label="Supprimer cette note"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
