import { useState, useMemo } from 'react';
import { Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { buildWhatsAppHref } from '../shared/types';

export const FRANCOPHONE_DIAL_CODES = [
  { code: '+242', country: 'République du Congo' },
  { code: '+243', country: 'RD Congo' },
  { code: '+237', country: 'Cameroun' },
  { code: '+241', country: 'Gabon' },
  { code: '+235', country: 'Tchad' },
  { code: '+236', country: 'Centrafrique' },
  { code: '+240', country: 'Guinée équatoriale' },
  { code: '+225', country: 'Côte d’Ivoire' },
  { code: '+221', country: 'Sénégal' },
  { code: '+229', country: 'Bénin' },
  { code: '+228', country: 'Togo' },
  { code: '+223', country: 'Mali' },
  { code: '+226', country: 'Burkina Faso' },
  { code: '+227', country: 'Niger' },
  { code: '+224', country: 'Guinée' },
  { code: '+261', country: 'Madagascar' },
  { code: '+33', country: 'France' },
  { code: '+32', country: 'Belgique' },
  { code: '+41', country: 'Suisse' },
  { code: '+1', country: 'Canada' },
] as const;

export function splitPhoneNumber(fullNumber: string): { dialCode: string; localNumber: string } {
  const cleaned = (fullNumber || '').replace(/[^\d+]/g, '');
  if (!cleaned) return { dialCode: '+242', localNumber: '' };

  const normalized = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
  // Sort by longest dial code first so +242 matches before +24 / +2
  const sorted = [...FRANCOPHONE_DIAL_CODES].sort((a, b) => b.code.length - a.code.length);
  const match = sorted.find((c) => normalized.startsWith(c.code));
  if (match) {
    return {
      dialCode: match.code,
      localNumber: normalized.slice(match.code.length),
    };
  }
  return { dialCode: '+242', localNumber: normalized.replace(/^\+/, '') };
}

export function joinPhoneNumber(dialCode: string, localRaw: string): string {
  const digits = localRaw.replace(/[^\d]/g, '').replace(/^00/, '');
  if (!digits) return dialCode;
  return `${dialCode}${digits}`;
}

interface WhatsAppConfigFieldProps {
  phoneNumber: string;
  message: string;
  onPhoneChange: (nextFullNumber: string) => void;
  onMessageChange: (nextMessage: string) => void;
  compact?: boolean;
  offerTitle?: string;
}

export function WhatsAppConfigField({
  phoneNumber,
  message,
  onPhoneChange,
  onMessageChange,
  compact = false,
  offerTitle,
}: WhatsAppConfigFieldProps) {
  const [copied, setCopied] = useState(false);

  const { dialCode, localNumber } = useMemo(() => splitPhoneNumber(phoneNumber), [phoneNumber]);

  const localDigits = localNumber.replace(/[^\d]/g, '');
  const fullDigits = `${dialCode.replace(/\D/g, '')}${localDigits}`;
  const isValid = localDigits.length >= 6 && fullDigits.length >= 9 && fullDigits.length <= 15;
  const waHref = isValid ? buildWhatsAppHref(`+${fullDigits}`, message) : '';

  const handleDialChange = (nextDial: string) => {
    onPhoneChange(joinPhoneNumber(nextDial, localNumber));
  };

  const handleLocalChange = (val: string) => {
    // Allow pasting a full international number directly
    const trimmed = val.trim();
    if (trimmed.startsWith('+')) {
      const parsed = splitPhoneNumber(trimmed);
      onPhoneChange(joinPhoneNumber(parsed.dialCode, parsed.localNumber));
      return;
    }
    onPhoneChange(joinPhoneNumber(dialCode, val));
  };

  const handleCopy = () => {
    if (!waHref) return;
    navigator.clipboard?.writeText(waHref).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const quickMessages = [
    {
      label: 'Commande',
      text: offerTitle
        ? `Bonjour, je souhaite commander : ${offerTitle}. Est-ce disponible ?`
        : 'Bonjour, je souhaite passer une commande. Pouvez-vous me confirmer la disponibilité ?',
    },
    {
      label: 'Formation',
      text: offerTitle
        ? `Bonjour, je souhaite m’inscrire à la formation ${offerTitle}.`
        : 'Bonjour, je souhaite obtenir les modalités d’inscription et de paiement Mobile Money.',
    },
    {
      label: 'Devis',
      text: offerTitle
        ? `Bonjour, je souhaite un devis pour : ${offerTitle}.`
        : 'Bonjour, je souhaite recevoir un devis personnalisé pour mon activité.',
    },
  ];

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      <div>
        <span className={`block font-medium text-slate-800 mb-1.5 ${compact ? 'text-xs' : 'text-sm'}`}>
          Numéro WhatsApp Business
        </span>
        <div className="flex gap-2">
          <select
            aria-label="Indicatif pays"
            value={dialCode}
            onChange={(e) => handleDialChange(e.target.value)}
            className={`rounded-lg border border-slate-300 bg-white text-[#0F1F38] font-mono focus:border-[#EA580C] focus:outline-none shrink-0 ${
              compact ? 'px-2 py-2 text-xs w-[112px]' : 'px-2.5 py-2.5 text-sm w-[195px]'
            }`}
          >
            {FRANCOPHONE_DIAL_CODES.map((c) => (
              <option key={c.code} value={c.code}>
                {compact ? c.code : `${c.code} · ${c.country}`}
              </option>
            ))}
          </select>

          <input
            type="tel"
            value={localNumber}
            onChange={(e) => handleLocalChange(e.target.value)}
            placeholder={dialCode === '+242' ? '06 123 45 67' : 'Numéro local'}
            className={`flex-1 min-w-0 rounded-lg border border-slate-300 bg-white font-mono text-[#0F1F38] focus:border-[#EA580C] focus:outline-none ${
              compact ? 'px-2.5 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
            }`}
          />
        </div>

        <p className={`mt-1.5 text-xs ${isValid ? 'text-emerald-700' : 'text-slate-500'}`}>
          {isValid
            ? `Format international valide : +${fullDigits}`
            : 'Saisis le numéro sans espaces superflus (ex. 06 123 45 67 pour la République du Congo).'}
        </p>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <span className={`font-medium text-slate-800 ${compact ? 'text-xs' : 'text-sm'}`}>
            Message pré-rempli
          </span>
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            {quickMessages.map((qm) => (
              <button
                key={qm.label}
                type="button"
                onClick={() => onMessageChange(qm.text)}
                className="hover:text-[#C2410C] underline underline-offset-2"
              >
                {qm.label}
              </button>
            ))}
          </div>
        </div>
        <textarea
          rows={compact ? 2 : 3}
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          placeholder="Bonjour, je souhaite commander ou en savoir plus..."
          className={`w-full rounded-lg border border-slate-300 bg-white text-[#0F1F38] leading-relaxed focus:border-[#EA580C] focus:outline-none ${
            compact ? 'px-2.5 py-2 text-xs' : 'px-3.5 py-2.5 text-sm'
          }`}
        />
      </div>

      {isValid && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            <span>Lien WhatsApp généré</span>
          </div>
          <p className="font-mono text-[11px] text-slate-700 break-all leading-snug">
            {waHref}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span>Tester sur WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-700 shrink-0" />
              ) : (
                <Copy className="h-3 w-3 shrink-0" />
              )}
              <span>{copied ? 'Copié' : 'Copier le lien'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
