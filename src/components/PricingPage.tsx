import { useEffect, useState } from 'react';
import { Check, Smartphone } from 'lucide-react';
import { MobileMoneyProviderInfo } from '../shared/types';
import { MobileMoneyCheckout } from './MobileMoneyCheckout';

interface PricingPlan {
  id: 'gratuite' | 'pro' | 'agence';
  name: string;
  audience: string;
  priceFcfa: string;
  amountXaf: number;
  priceEur: string;
  amountEur: number;
  cadence: string;
  cta: string;
  highlight?: boolean;
  limits: string[];
}

const PLANS: PricingPlan[] = [
  {
    id: 'gratuite',
    name: 'Gratuite',
    audience: 'Pour tester un premier tunnel',
    priceFcfa: '0',
    amountXaf: 0,
    priceEur: '0',
    amountEur: 0,
    cadence: 'Sans abonnement',
    cta: 'Démarrer gratuitement',
    limits: [
      '1 tunnel actif (Capture, Remerciement, Vente)',
      'Génération IA et édition des textes, images et couleurs',
      'Lien publié Bara Page',
      'Bouton WhatsApp ou demande de devis',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    audience: 'Pour formateurs et PME actives',
    priceFcfa: '9 500',
    amountXaf: 9500,
    priceEur: '15',
    amountEur: 15,
    cadence: 'par mois',
    cta: 'Choisir Pro via Mobile Money',
    highlight: true,
    limits: [
      '10 tunnels actifs simultanément',
      'Réécritures IA illimitées par page',
      'Collecte et export des inscriptions reçues',
      'Paiement Mobile Money intégré (API opérateurs)',
    ],
  },
  {
    id: 'agence',
    name: 'Agence',
    audience: 'Pour équipes, consultants et studios',
    priceFcfa: '29 000',
    amountXaf: 29000,
    priceEur: '45',
    amountEur: 45,
    cadence: 'par mois',
    cta: 'Choisir Agence via Mobile Money',
    limits: [
      'Tunnels et clients illimités',
      'Espaces de marques séparés',
      'Nom de domaine personnalisé (prévu V2)',
      'Accompagnement prioritaire pour la mise en ligne',
    ],
  },
];

const DEFAULT_PROVIDER_LABELS = ['MTN MoMo', 'Airtel Money', 'Orange Money', 'Wave', 'Moov Money'];

export function PricingPage({ onStartFree }: { onStartFree: () => void }) {
  const [currency, setCurrency] = useState<'FCFA' | 'EUR'>('FCFA');
  const [selectedPlan, setSelectedPlan] = useState<PricingPlan | null>(null);
  const [providers, setProviders] = useState<MobileMoneyProviderInfo[]>([]);

  useEffect(() => {
    fetch('/api/payments/providers')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.providers)) {
          setProviders(data.providers as MobileMoneyProviderInfo[]);
        }
      })
      .catch(() => undefined);
  }, []);

  const handleSelectPlan = (plan: PricingPlan) => {
    if (plan.id === 'gratuite') {
      onStartFree();
      return;
    }
    setSelectedPlan(plan);
  };

  const readyCount = providers.filter((p) => p.configured).length;
  const providerSummary =
    providers.length > 0
      ? providers
          .map((p) => `${p.label} (${p.configured ? 'Prêt' : 'Clés serveur requises'})`)
          .join(' · ')
      : DEFAULT_PROVIDER_LABELS.join(' · ');

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-10 border-b border-slate-200">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#C2410C] mb-2">
            Formules & paiement Mobile Money
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Trois formules lisibles, payables sans carte bancaire
          </h1>
          <p className="mt-2.5 text-base text-slate-600 leading-relaxed">
            Basée en République du Congo (MTN MoMo, Airtel Money) et ouverte à toute la zone francophone (Orange Money, Wave, Moov Money). Sans carte bancaire.
          </p>
        </div>

        {/* Currency segmented switch */}
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-auto shrink-0">
          {(['FCFA', 'EUR'] as const).map((curr) => (
            <button
              key={curr}
              type="button"
              onClick={() => setCurrency(curr)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                currency === curr
                  ? 'bg-white text-[#0F1F38] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F1F38]'
              }`}
            >
              {curr}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3 items-stretch">
        {PLANS.map((plan) => {
          const price = currency === 'FCFA' ? `${plan.priceFcfa} FCFA` : `${plan.priceEur} €`;
          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-xl border bg-white p-7 ${
                plan.highlight ? 'border-slate-900' : 'border-slate-200'
              }`}
            >
              <div>
                <p className="text-xs font-medium text-slate-500">{plan.audience}</p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#0F1F38]">
                  {plan.name}
                </h2>
                <div className="mt-5 flex items-baseline gap-2">
                  <span className="font-display text-3xl font-bold tracking-tight text-[#0F1F38] tabular-nums">
                    {price}
                  </span>
                  <span className="text-xs text-slate-500">{plan.cadence}</span>
                </div>
              </div>

              <ul className="mt-6 flex-1 space-y-3 border-t border-slate-100 pt-6">
                {plan.limits.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-slate-700 leading-snug">
                    <Check className="h-4 w-4 text-[#C2410C] mt-0.5 shrink-0" strokeWidth={2.2} />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => handleSelectPlan(plan)}
                className={`mt-8 w-full rounded-lg px-4 py-3 text-sm font-semibold transition-colors ${
                  plan.highlight
                    ? 'bg-[#EA580C] text-white hover:bg-[#C2410C]'
                    : 'border border-slate-300 bg-white text-[#0F1F38] hover:bg-slate-50'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          );
        })}
      </div>

      <section className="mt-12 border-t border-slate-200 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-slate-600">
        <div className="flex items-start gap-2">
          <Smartphone className="h-4 w-4 text-slate-500 mt-0.5 shrink-0" />
          <span className="text-xs leading-relaxed">
            Opérateurs connectés ({readyCount}/{providers.length || 5} actifs) : {providerSummary}
          </span>
        </div>
        <span className="text-xs text-slate-500 shrink-0">
          Sans engagement · Changement de formule à tout moment.
        </span>
      </section>

      {selectedPlan && selectedPlan.id !== 'gratuite' && (
        <MobileMoneyCheckout
          title={`Abonnement Bara Page ${selectedPlan.name}`}
          amount={currency === 'EUR' ? selectedPlan.amountEur : selectedPlan.amountXaf}
          currency={currency === 'EUR' ? 'EUR' : 'XAF'}
          displayPrice={
            currency === 'FCFA'
              ? `${selectedPlan.priceFcfa} FCFA / mois`
              : `${selectedPlan.priceEur} € / mois`
          }
          purpose="subscription"
          planId={selectedPlan.id}
          defaultPhone="+242"
          onCancel={() => setSelectedPlan(null)}
        />
      )}
    </main>
  );
}
