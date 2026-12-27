import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  MobileMoneyProviderId,
  MobileMoneyProviderInfo,
  MobileMoneyTransaction,
} from '../shared/types';
import { FRANCOPHONE_DIAL_CODES, joinPhoneNumber, splitPhoneNumber } from './WhatsAppConfigField';

interface MobileMoneyCheckoutProps {
  title: string;
  amount: number;
  currency: 'XAF' | 'XOF' | 'CDF' | 'EUR';
  displayPrice: string;
  purpose: 'subscription' | 'funnel_order';
  planId?: 'pro' | 'agence';
  funnelId?: string;
  defaultPhone?: string;
  onCancel: () => void;
  onSuccess?: (tx: MobileMoneyTransaction) => void;
}

const FALLBACK_PROVIDERS: MobileMoneyProviderInfo[] = [
  {
    id: 'mtn_momo',
    label: 'MTN MoMo',
    region: 'République du Congo (XAF), Cameroun, Côte d’Ivoire, Bénin',
    currencies: ['XAF', 'XOF', 'EUR'],
    configured: false,
    missingEnvVars: ['MTN_MOMO_SUBSCRIPTION_KEY', 'MTN_MOMO_API_USER', 'MTN_MOMO_API_KEY'],
    mode: 'sandbox',
  },
  {
    id: 'airtel_money',
    label: 'Airtel Money',
    region: 'République du Congo (CG / XAF), RDC, Gabon, Tchad',
    currencies: ['XAF', 'CDF', 'EUR'],
    configured: false,
    missingEnvVars: ['AIRTEL_MONEY_CLIENT_ID', 'AIRTEL_MONEY_CLIENT_SECRET'],
    mode: 'sandbox',
  },
  {
    id: 'orange_money',
    label: 'Orange Money',
    region: 'Cameroun, Côte d’Ivoire, Sénégal, Mali, Burkina Faso, RDC',
    currencies: ['XAF', 'XOF', 'EUR'],
    configured: false,
    missingEnvVars: ['ORANGE_MONEY_CLIENT_ID', 'ORANGE_MONEY_CLIENT_SECRET', 'ORANGE_MONEY_MERCHANT_KEY'],
    mode: 'live',
  },
  {
    id: 'wave',
    label: 'Wave',
    region: 'Sénégal, Côte d’Ivoire, Mali, Burkina Faso',
    currencies: ['XOF', 'EUR'],
    configured: false,
    missingEnvVars: ['WAVE_API_KEY'],
    mode: 'live',
  },
  {
    id: 'moov_money',
    label: 'Moov Money (CinetPay)',
    region: 'Zone francophone CEMAC & UEMOA',
    currencies: ['XAF', 'XOF', 'CDF', 'EUR'],
    configured: false,
    missingEnvVars: ['CINETPAY_API_KEY', 'CINETPAY_SITE_ID'],
    mode: 'live',
  },
];

export function MobileMoneyCheckout({
  title,
  amount,
  currency,
  displayPrice,
  purpose,
  planId,
  funnelId,
  defaultPhone = '+242',
  onCancel,
  onSuccess,
}: MobileMoneyCheckoutProps) {
  const [providers, setProviders] = useState<MobileMoneyProviderInfo[]>(FALLBACK_PROVIDERS);
  const [selectedId, setSelectedId] = useState<MobileMoneyProviderId>('mtn_momo');
  const [phone, setPhone] = useState(defaultPhone);
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [polling, setPolling] = useState(false);
  const [error, setError] = useState('');
  const [missingVars, setMissingVars] = useState<string[]>([]);
  const [tx, setTx] = useState<MobileMoneyTransaction | null>(null);

  useEffect(() => {
    fetch('/api/payments/providers')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.providers) && data.providers.length > 0) {
          setProviders(data.providers as MobileMoneyProviderInfo[]);
        }
      })
      .catch(() => undefined);
  }, []);

  const selectedProvider = providers.find((p) => p.id === selectedId) || providers[0];
  const { dialCode, localNumber } = splitPhoneNumber(phone);

  const checkStatus = useCallback(
    async (referenceId: string) => {
      setPolling(true);
      try {
        const res = await fetch(`/api/payments/status/${encodeURIComponent(referenceId)}`);
        const data = await res.json();
        if (res.ok && data.transaction) {
          const updated = data.transaction as MobileMoneyTransaction;
          setTx(updated);
          if (updated.status === 'succeeded') {
            onSuccess?.(updated);
          }
        }
      } catch {
        // Keep current status message on transient network glitch
      } finally {
        setPolling(false);
      }
    },
    [onSuccess]
  );

  // Automatic status polling while pending
  useEffect(() => {
    if (!tx || tx.status !== 'pending') return;
    const timer = window.setInterval(() => {
      checkStatus(tx.referenceId);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [tx, checkStatus]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMissingVars([]);

    const digits = localNumber.replace(/[^\d]/g, '');
    if (digits.length < 6) {
      setError('Merci de saisir un numéro Mobile Money valide.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/payments/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedId,
          phoneNumber: joinPhoneNumber(dialCode, digits),
          amount,
          currency,
          purpose,
          planId,
          funnelId,
          customerName: customerName.trim() || undefined,
          description: title,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (Array.isArray(data.missingEnvVars)) {
          setMissingVars(data.missingEnvVars);
        }
        throw new Error(data.error || 'Impossible d’initier le paiement Mobile Money.');
      }
      setTx(data.transaction as MobileMoneyTransaction);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur réseau lors du paiement.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/55 p-4">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 text-[#0F1F38] max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0F1F38]">{title}</h3>
            <p className="mt-0.5 text-sm font-mono font-semibold text-[#C2410C] tabular-nums">
              {displayPrice}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-xs font-medium text-slate-500 hover:text-[#0F1F38]"
          >
            Fermer
          </button>
        </div>

        {tx ? (
          <div className="mt-5 space-y-4">
            <div
              className={`rounded-lg border p-4 text-sm space-y-1.5 ${
                tx.status === 'succeeded'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : tx.status === 'failed' || tx.status === 'expired'
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                {tx.status === 'succeeded' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                ) : tx.status === 'failed' || tx.status === 'expired' ? (
                  <AlertCircle className="h-4 w-4 text-red-700 shrink-0" />
                ) : (
                  <Loader2 className="h-4 w-4 animate-spin text-[#C2410C] shrink-0" />
                )}
                <span>
                  {tx.status === 'succeeded'
                    ? 'Paiement confirmé'
                    : tx.status === 'failed'
                      ? 'Paiement refusé'
                      : tx.status === 'expired'
                        ? 'Session expirée'
                        : 'Validation en cours'}
                </span>
              </div>
              <p className="text-xs leading-relaxed">{tx.statusMessage}</p>
              <p className="font-mono text-[11px] opacity-75">
                Réf. {tx.referenceId.slice(0, 12)} · {tx.phoneNumber} · {tx.mode}
              </p>
            </div>

            {tx.checkoutUrl && tx.status === 'pending' && (
              <a
                href={tx.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-4 py-3 text-sm font-semibold text-white hover:bg-[#C2410C]"
              >
                <span>Ouvrir la page de paiement sécurisée</span>
                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>
            )}

            <div className="flex items-center gap-3">
              {tx.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => checkStatus(tx.referenceId)}
                  disabled={polling}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${polling ? 'animate-spin' : ''}`} />
                  <span>Vérifier le statut</span>
                </button>
              )}
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-lg bg-[#0F1F38] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C4E]"
              >
                {tx.status === 'succeeded' ? 'Terminer' : 'Fermer'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <span className="block text-xs font-semibold text-slate-800 mb-2">
                Choisissez votre opérateur Mobile Money
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {providers.map((p) => {
                  const active = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        setError('');
                        setMissingVars([]);
                      }}
                      className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#EA580C] bg-[#EA580C]/5'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0F1F38]">{p.label}</span>
                        <span
                          className={`text-[11px] font-medium ${
                            p.configured ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {p.configured ? 'Prêt' : 'Clés à ajouter'}
                        </span>
                      </div>
                      <span className="block text-[11px] text-slate-500 mt-0.5 truncate">
                        {p.region}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {purpose === 'funnel_order' && (
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">
                  Votre nom complet (optionnel)
                </span>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex. Paulin Mboungou"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
            )}

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Numéro {selectedProvider.label}
              </span>
              <div className="flex gap-2">
                <select
                  aria-label="Indicatif pays"
                  value={dialCode}
                  onChange={(e) => setPhone(joinPhoneNumber(e.target.value, localNumber))}
                  className="w-[125px] rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-mono focus:border-[#EA580C] focus:outline-none shrink-0"
                >
                  {FRANCOPHONE_DIAL_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code} · {c.country.slice(0, 8)}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={localNumber}
                  onChange={(e) => setPhone(joinPhoneNumber(dialCode, e.target.value))}
                  placeholder={dialCode === '+242' ? '06 000 00 00' : 'Numéro Mobile Money'}
                  className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#EA580C] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1.5">
                <p className="font-medium leading-relaxed">{error}</p>
                {missingVars.length > 0 && (
                  <p className="font-mono text-[11px] text-amber-800 break-all">
                    Variables serveur attendues : {missingVars.join(', ')}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>
                  {submitting ? 'Envoi...' : `Payer via ${selectedProvider.label}`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
