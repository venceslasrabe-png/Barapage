import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  MessageCircle,
  ShieldCheck,
  CreditCard,
  FileText,
} from 'lucide-react';
import {
  FunnelPageKey,
  FunnelProject,
  buildWhatsAppHref,
  parseNumericPrice,
} from '../shared/types';
import { SafeImage } from './SafeImage';
import { MobileMoneyCheckout } from './MobileMoneyCheckout';

interface FunnelPageRendererProps {
  funnel: FunnelProject;
  pageKey: FunnelPageKey;
  isLivePublished?: boolean;
  previewDevice?: 'desktop' | 'mobile';
  onPageChange?: (next: FunnelPageKey) => void;
  onLeadSubmitted?: (payload: { name: string; contact: string; sourcePage: FunnelPageKey; note?: string }) => Promise<void>;
}

export function FunnelPageRenderer({
  funnel,
  pageKey,
  isLivePublished = false,
  previewDevice = 'desktop',
  onPageChange,
  onLeadSubmitted,
}: FunnelPageRendererProps) {
  const { theme, contact, pages } = funnel;
  const isMobile = previewDevice === 'mobile';

  const [leadName, setLeadName] = useState('');
  const [leadContact, setLeadContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quoteNote, setQuoteNote] = useState('');
  const [quoteSent, setQuoteSent] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const handleCaptureSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!leadName.trim() || !leadContact.trim()) {
      setFormError('Merci d’indiquer votre nom et votre numéro WhatsApp ou e-mail.');
      return;
    }
    setSubmitting(true);
    try {
      if (onLeadSubmitted) {
        await onLeadSubmitted({
          name: leadName.trim(),
          contact: leadContact.trim(),
          sourcePage: 'capture',
        });
      }
      setLeadName('');
      setLeadContact('');
      onPageChange?.('remerciement');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Impossible d’envoyer votre inscription.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!leadName.trim() || !leadContact.trim()) {
      setFormError('Veuillez renseigner votre nom et votre e-mail ou WhatsApp.');
      return;
    }
    setSubmitting(true);
    try {
      if (onLeadSubmitted) {
        await onLeadSubmitted({
          name: leadName.trim(),
          contact: leadContact.trim(),
          sourcePage: 'vente',
          note: quoteNote.trim() || 'Demande de devis',
        });
      }
      setQuoteSent(true);
      setQuoteNote('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Envoi impossible pour le moment.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = buildWhatsAppHref(contact.whatsappNumber, contact.whatsappMessage);

  const renderPrimarySalesCta = (label: string, compact = false) => {
    const baseCls = `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-opacity duration-150 hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
      compact ? 'px-5 py-2.5 text-sm' : 'px-6 py-3.5 text-base'
    }`;

    if (contact.mode === 'whatsapp') {
      return (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
          className={baseCls}
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </a>
      );
    }

    if (contact.mode === 'devis') {
      return (
        <button
          type="button"
          onClick={() => {
            setQuoteOpen(true);
            setQuoteSent(false);
            setFormError('');
          }}
          style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
          className={baseCls}
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span>{label}</span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={() => {
          setPaymentModalOpen(true);
        }}
        style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
        className={baseCls}
      >
        <CreditCard className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>
    );
  };

  const outerStyle: React.CSSProperties = {
    backgroundColor: theme.backgroundColor,
    color: theme.textColor,
  };

  const surfaceStyle: React.CSSProperties = {
    backgroundColor: theme.surfaceColor,
    borderColor: theme.borderColor,
  };

  const renderPageMedia = (
    page: { imageUrl: string; imageAlt: string; videoUrl?: string; mediaType?: 'image' | 'video' },
    fallbackLabel: string,
    containerClassName: string
  ) => {
    const showVideo = page.mediaType === 'video' && Boolean(page.videoUrl);
    return (
      <div
        className={`overflow-hidden rounded-xl border bg-slate-950 ${containerClassName}`}
        style={{ borderColor: theme.borderColor }}
      >
        {showVideo ? (
          <video
            src={page.videoUrl}
            poster={page.imageUrl || undefined}
            controls
            playsInline
            preload="metadata"
            className="h-full w-full object-cover"
          >
            Votre navigateur ne prend pas en charge la lecture vidéo.
          </video>
        ) : (
          <SafeImage
            src={page.imageUrl}
            alt={page.imageAlt}
            className="h-full w-full object-cover"
            fallbackLabel={fallbackLabel}
          />
        )}
      </div>
    );
  };

  return (
    <div style={outerStyle} className="min-h-full w-full font-sans">
      {/* Published funnel clean minimal header */}
      <div
        style={{ borderColor: theme.borderColor }}
        className="border-b px-5 sm:px-8 py-4 flex items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          {funnel.logoUrl ? (
            <>
              <img
                src={funnel.logoUrl}
                alt={funnel.brandName}
                referrerPolicy="no-referrer"
                className="h-9 w-auto max-w-[160px] object-contain shrink-0"
              />
              {funnel.showBrandNameWithLogo && (
                <span className="font-display text-base font-bold tracking-tight truncate">
                  {funnel.brandName}
                </span>
              )}
            </>
          ) : (
            <span className="font-display text-base font-bold tracking-tight truncate">
              {funnel.brandName}
            </span>
          )}
        </div>

        {isLivePublished && (
          <div className="flex items-center gap-4 text-xs font-medium overflow-x-auto">
            {(['capture', 'remerciement', 'vente'] as FunnelPageKey[]).map((key, index) => {
              const label = key === 'capture' ? 'Capture' : key === 'remerciement' ? 'Remerciement' : 'Vente';
              const active = pageKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onPageChange?.(key)}
                  style={active ? { color: theme.primaryColor } : { color: theme.mutedTextColor }}
                  className={`whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 ${
                    active ? 'font-semibold underline underline-offset-4' : ''
                  }`}
                >
                  0{index + 1}. {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 01. CAPTURE PAGE */}
      {pageKey === 'capture' && (
        <section className={`mx-auto max-w-5xl px-5 sm:px-8 ${isMobile ? 'py-8' : 'py-14 lg:py-20'}`}>
          <div className={`grid gap-10 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12 items-stretch'}`}>
            <div className={isMobile ? '' : 'lg:col-span-7 flex flex-col justify-center'}>
              <p
                style={{ color: theme.primaryColor }}
                className="text-xs font-semibold tracking-wide mb-3"
              >
                {pages.capture.kicker}
              </p>
              <h1
                className={`font-display font-bold tracking-tight text-balance leading-[1.1] ${
                  isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl lg:text-[2.6rem]'
                }`}
              >
                {pages.capture.headline}
              </h1>
              <p
                style={{ color: theme.mutedTextColor }}
                className="mt-4 text-base leading-relaxed max-w-xl"
              >
                {pages.capture.subheadline}
              </p>

              <ul className="mt-6 space-y-3">
                {pages.capture.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed">
                    <span
                      style={{ color: theme.primaryColor }}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    >
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <div
                style={surfaceStyle}
                className="mt-8 rounded-xl border p-5 sm:p-6 max-w-lg"
              >
                <h2 className="font-display text-base font-semibold mb-4">
                  {pages.capture.formTitle}
                </h2>
                <form onSubmit={handleCaptureSubmit} className="space-y-3">
                  <input
                    type="text"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder={pages.capture.namePlaceholder}
                    style={{ borderColor: theme.borderColor, backgroundColor: theme.backgroundColor }}
                    className="w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
                  />
                  <input
                    type="text"
                    value={leadContact}
                    onChange={(e) => setLeadContact(e.target.value)}
                    placeholder={pages.capture.contactPlaceholder}
                    style={{ borderColor: theme.borderColor, backgroundColor: theme.backgroundColor }}
                    className="w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
                  />
                  {formError && (
                    <p className="text-xs font-medium text-red-700">{formError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    <span>{submitting ? 'Envoi en cours...' : pages.capture.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                </form>
                <p
                  style={{ color: theme.mutedTextColor }}
                  className="mt-3 text-xs leading-relaxed"
                >
                  {pages.capture.reassurance}
                </p>
              </div>
            </div>

            <div className={isMobile ? '' : 'lg:col-span-5 flex flex-col'}>
              {renderPageMedia(
                pages.capture,
                funnel.brandName,
                pages.capture.mediaType === 'video' && pages.capture.videoUrl
                  ? 'aspect-[16/10] w-full my-auto'
                  : 'h-full min-h-[260px]'
              )}
            </div>
          </div>
        </section>
      )}

      {/* 02. REMERCIEMENT PAGE */}
      {pageKey === 'remerciement' && (
        <section className={`mx-auto max-w-3xl px-5 sm:px-8 ${isMobile ? 'py-8' : 'py-16 lg:py-24'}`}>
          <div className="text-center">
            <p
              style={{ color: theme.primaryColor }}
              className="text-xs font-semibold tracking-wide mb-3"
            >
              {pages.remerciement.kicker}
            </p>
            <h1
              className={`font-display font-bold tracking-tight text-balance leading-tight ${
                isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl'
              }`}
            >
              {pages.remerciement.headline}
            </h1>
            <p
              style={{ color: theme.mutedTextColor }}
              className="mt-4 text-base leading-relaxed max-w-xl mx-auto"
            >
              {pages.remerciement.message}
            </p>
          </div>

          <div className="mt-8">
            {renderPageMedia(pages.remerciement, funnel.brandName, 'aspect-[16/9]')}
          </div>

          <div
            style={surfaceStyle}
            className="mt-8 rounded-xl border p-6"
          >
            <h2 className="font-display text-base font-semibold mb-4">
              Prochaines étapes
            </h2>
            <ol className="space-y-3">
              {pages.remerciement.nextSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm leading-relaxed">
                  <span
                    style={{ color: theme.primaryColor }}
                    className="font-mono text-xs font-semibold mt-0.5 tabular-nums shrink-0"
                  >
                    0{idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-8 flex flex-col items-center gap-3 text-center">
            <button
              type="button"
              onClick={() => onPageChange?.('vente')}
              style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
              className="inline-flex items-center justify-center gap-2 rounded-lg px-7 py-3.5 text-base font-semibold transition-opacity hover:opacity-90"
            >
              <span>{pages.remerciement.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>
            <p style={{ color: theme.mutedTextColor }} className="text-xs">
              {pages.remerciement.secondaryNote}
            </p>
          </div>
        </section>
      )}

      {/* 03. VENTE PAGE */}
      {pageKey === 'vente' && (
        <div>
          {/* Hero block */}
          <section className={`mx-auto max-w-5xl px-5 sm:px-8 ${isMobile ? 'py-8' : 'py-14 lg:py-20'}`}>
            <div className={`grid gap-10 ${isMobile ? 'grid-cols-1' : 'lg:grid-cols-12 items-stretch'}`}>
              <div className={isMobile ? '' : 'lg:col-span-7 flex flex-col justify-center'}>
                <p
                  style={{ color: theme.primaryColor }}
                  className="text-xs font-semibold tracking-wide mb-3"
                >
                  {pages.vente.kicker}
                </p>
                <h1
                  className={`font-display font-bold tracking-tight text-balance leading-[1.08] ${
                    isMobile ? 'text-2xl' : 'text-3xl sm:text-4xl lg:text-[2.65rem]'
                  }`}
                >
                  {pages.vente.headline}
                </h1>
                <p
                  style={{ color: theme.mutedTextColor }}
                  className="mt-4 text-base leading-relaxed max-w-xl"
                >
                  {pages.vente.subheadline}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-5">
                  {renderPrimarySalesCta(pages.vente.primaryCtaLabel)}
                  <div>
                    <p className="font-mono text-base font-semibold tabular-nums">
                      {pages.vente.priceLabel}
                    </p>
                    <p style={{ color: theme.mutedTextColor }} className="text-xs">
                      {pages.vente.priceNote}
                    </p>
                  </div>
                </div>
              </div>

              <div className={isMobile ? '' : 'lg:col-span-5 flex flex-col'}>
                {renderPageMedia(
                  pages.vente,
                  funnel.title,
                  pages.vente.mediaType === 'video' && pages.vente.videoUrl
                    ? 'aspect-[16/10] w-full my-auto'
                    : 'h-full min-h-[260px]'
                )}
              </div>
            </div>
          </section>

          {/* Problem / Solution split */}
          <section
            style={{ backgroundColor: theme.surfaceColor, borderColor: theme.borderColor }}
            className="border-y"
          >
            <div className={`mx-auto max-w-5xl px-5 sm:px-8 ${isMobile ? 'py-10' : 'py-14'}`}>
              <div className={`grid gap-8 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-2'}`}>
                <div>
                  <h2 className="font-display text-xl font-semibold mb-3">
                    {pages.vente.problemTitle}
                  </h2>
                  <p style={{ color: theme.mutedTextColor }} className="text-sm sm:text-base leading-relaxed">
                    {pages.vente.problemText}
                  </p>
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold mb-3">
                    {pages.vente.solutionTitle}
                  </h2>
                  <p style={{ color: theme.mutedTextColor }} className="text-sm sm:text-base leading-relaxed">
                    {pages.vente.solutionText}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Included Features */}
          <section className={`mx-auto max-w-5xl px-5 sm:px-8 ${isMobile ? 'py-10' : 'py-16'}`}>
            <h2 className="font-display text-2xl font-bold tracking-tight mb-8">
              {pages.vente.featuresTitle}
            </h2>
            <div className={`grid gap-6 ${isMobile ? 'grid-cols-1' : 'sm:grid-cols-2'}`}>
              {pages.vente.features.map((item, idx) => (
                <div
                  key={idx}
                  style={{ borderColor: theme.borderColor }}
                  className="border-t pt-5"
                >
                  <p
                    style={{ color: theme.primaryColor }}
                    className="font-mono text-xs font-medium tabular-nums mb-1.5"
                  >
                    0{idx + 1}.
                  </p>
                  <h3 className="font-display text-base font-semibold mb-1.5">
                    {item.title}
                  </h3>
                  <p style={{ color: theme.mutedTextColor }} className="text-sm leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Testimonial & Guarantee */}
          <section
            style={{ backgroundColor: theme.surfaceColor, borderColor: theme.borderColor }}
            className="border-y"
          >
            <div className={`mx-auto max-w-5xl px-5 sm:px-8 ${isMobile ? 'py-10' : 'py-14'}`}>
              <div className={`grid gap-10 ${isMobile ? 'grid-cols-1' : 'md:grid-cols-12 items-start'}`}>
                <div className={isMobile ? '' : 'md:col-span-7'}>
                  <p
                    style={{ color: theme.mutedTextColor }}
                    className="text-xs font-medium mb-3"
                  >
                    Retour client
                  </p>
                  <blockquote className="font-display text-lg sm:text-xl font-medium leading-relaxed">
                    « {pages.vente.testimonial.quote} »
                  </blockquote>
                  <p className="mt-4 text-sm font-semibold">
                    {pages.vente.testimonial.name}
                    <span style={{ color: theme.mutedTextColor }} className="font-normal">
                      {' '}· {pages.vente.testimonial.role}
                    </span>
                  </p>
                </div>

                <div
                  style={{ backgroundColor: theme.backgroundColor, borderColor: theme.borderColor }}
                  className={`rounded-xl border p-6 ${isMobile ? '' : 'md:col-span-5'}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck className="h-5 w-5 shrink-0" style={{ color: theme.primaryColor }} />
                    <h3 className="font-display text-base font-semibold">
                      {pages.vente.guaranteeTitle}
                    </h3>
                  </div>
                  <p style={{ color: theme.mutedTextColor }} className="text-sm leading-relaxed">
                    {pages.vente.guaranteeText}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className={`mx-auto max-w-3xl px-5 sm:px-8 ${isMobile ? 'py-10' : 'py-16'}`}>
            <h2 className="font-display text-2xl font-bold tracking-tight mb-6">
              {pages.vente.faqTitle}
            </h2>
            <div className="divide-y" style={{ borderColor: theme.borderColor }}>
              {pages.vente.faq.map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={idx} style={{ borderColor: theme.borderColor }} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 text-left font-medium text-sm sm:text-base"
                    >
                      <span>{item.question}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                          open ? 'rotate-180' : ''
                        }`}
                        style={{ color: theme.mutedTextColor }}
                      />
                    </button>
                    {open && (
                      <p
                        style={{ color: theme.mutedTextColor }}
                        className="mt-2.5 text-sm leading-relaxed pr-6"
                      >
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Closing CTA */}
          <section
            style={{ backgroundColor: theme.accentColor, color: '#FFFFFF' }}
            className={`px-5 sm:px-8 ${isMobile ? 'py-10' : 'py-16'}`}
          >
            <div className="mx-auto max-w-3xl text-center">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                {pages.vente.closingHeadline}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed">
                {pages.vente.closingText}
              </p>
              <div className="mt-7 flex flex-col items-center gap-3">
                {renderPrimarySalesCta(pages.vente.primaryCtaLabel)}
                <p className="text-xs text-white/70">
                  {pages.vente.priceLabel} · {pages.vente.priceNote}
                </p>
              </div>
            </div>
          </section>

          {/* Inline quote modal */}
          {quoteOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
              <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-[#0F1F38]">
                <h3 className="font-display text-lg font-bold">
                  Demander un devis — {funnel.brandName}
                </h3>
                {quoteSent ? (
                  <div className="mt-4 space-y-4">
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Votre demande de devis a bien été enregistrée. Notre équipe vous répondra rapidement.
                    </p>
                    <button
                      type="button"
                      onClick={() => setQuoteOpen(false)}
                      style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
                      className="w-full rounded-lg px-4 py-2.5 text-sm font-semibold"
                    >
                      Fermer
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleQuoteSubmit} className="mt-4 space-y-3">
                    <input
                      type="text"
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Nom complet ou société"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                    <input
                      type="text"
                      value={leadContact}
                      onChange={(e) => setLeadContact(e.target.value)}
                      placeholder="E-mail professionnel ou WhatsApp"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                    <textarea
                      rows={3}
                      value={quoteNote}
                      onChange={(e) => setQuoteNote(e.target.value)}
                      placeholder="Précisez brièvement votre besoin et votre délai souhaité"
                      className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                    {formError && <p className="text-xs text-red-700 font-medium">{formError}</p>}
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setQuoteOpen(false)}
                        className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
                        className="flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
                      >
                        {submitting ? 'Envoi...' : 'Envoyer'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Real Mobile Money checkout modal */}
          {paymentModalOpen && (() => {
            const numericAmount = parseNumericPrice(contact.priceAmount || pages.vente.priceLabel);
            const apiCurrency = contact.currency === 'EUR' ? 'EUR' : 'XAF';
            const displayPrice =
              pages.vente.priceLabel ||
              (numericAmount > 0 ? `${numericAmount.toLocaleString('fr-FR')} ${apiCurrency}` : 'Prix à confirmer');
            const safePaymentUrl =
              contact.paymentUrl && /^https?:\/\//i.test(contact.paymentUrl.trim())
                ? contact.paymentUrl.trim()
                : '';

            if (numericAmount <= 0) {
              return (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/55 p-4">
                  <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 text-[#0F1F38] space-y-4">
                    <div>
                      <h3 className="font-display text-lg font-bold">
                        Finaliser votre commande
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                        Le montant exact de cette offre n’est pas encore défini. Vous pouvez finaliser la commande via le lien externe ou directement sur WhatsApp.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setPaymentModalOpen(false)}
                        className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Fermer
                      </button>
                      {safePaymentUrl && (
                        <a
                          href={safePaymentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
                          className="flex-1 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold hover:opacity-90"
                        >
                          Lien de paiement
                        </a>
                      )}
                      {!safePaymentUrl && contact.whatsappNumber && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ backgroundColor: theme.primaryColor, color: theme.ctaTextColor }}
                          className="flex-1 inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold hover:opacity-90"
                        >
                          Confirmer sur WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <MobileMoneyCheckout
                title={`Commande — ${funnel.brandName}`}
                amount={numericAmount}
                currency={apiCurrency}
                displayPrice={displayPrice}
                purpose="funnel_order"
                funnelId={funnel.id}
                defaultPhone={contact.whatsappNumber || '+242'}
                onCancel={() => setPaymentModalOpen(false)}
              />
            );
          })()}
        </div>
      )}
    </div>
  );
}
