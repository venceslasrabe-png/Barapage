import React, { useEffect, useState } from 'react';
import { ExternalLink, Loader2, LogOut, Save, Trash2, Upload, Video } from 'lucide-react';
import { MobileMoneyProviderInfo } from '../shared/types';
import { uploadDesktopMedia } from '../shared/mediaUpload';
import {
  firebaseConsoleLinks,
  firebaseProjectId,
  firestoreDatabaseId,
} from '../lib/firebase';
import { useFirebase } from '../contexts/FirebaseProvider';
import { WhatsAppConfigField } from './WhatsAppConfigField';

interface SettingsPageProps {
  logoUrl?: string;
  heroVideoUrl?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
  onUpdateBrandAssets: (patch: {
    logoUrl?: string | null;
    heroVideoUrl?: string | null;
    whatsappNumber?: string | null;
    whatsappMessage?: string | null;
  }) => Promise<void>;
}

export function SettingsPage({
  logoUrl,
  heroVideoUrl,
  whatsappNumber,
  whatsappMessage,
  onUpdateBrandAssets,
}: SettingsPageProps) {
  const [phone, setPhone] = useState(whatsappNumber || '+242');
  const [message, setMessage] = useState(
    whatsappMessage || 'Bonjour, je souhaite en savoir plus sur votre offre.'
  );
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingWa, setSavingWa] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [providers, setProviders] = useState<MobileMoneyProviderInfo[]>([]);
  const { user, authReady, authError, signInWithGoogle, signOutUser } = useFirebase();

  useEffect(() => {
    setPhone(whatsappNumber || '+242');
    setMessage(whatsappMessage || 'Bonjour, je souhaite en savoir plus sur votre offre.');
  }, [whatsappNumber, whatsappMessage]);

  useEffect(() => {
    fetch('/api/payments/providers')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.providers)) setProviders(data.providers as MobileMoneyProviderInfo[]);
      })
      .catch(() => undefined);
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingLogo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      await onUpdateBrandAssets({ logoUrl: uploaded.url });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingVideo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'video');
      await onUpdateBrandAssets({ heroVideoUrl: uploaded.url });
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleSaveWhatsApp = async () => {
    setSavingWa(true);
    try {
      await onUpdateBrandAssets({
        whatsappNumber: phone.trim() || null,
        whatsappMessage: message.trim() || null,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } finally {
      setSavingWa(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
          Paramètres
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Identité visuelle, numéro WhatsApp par défaut et état des connexions Mobile Money côté serveur.
        </p>
      </div>

      {/* Brand logo & video */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <h2 className="font-display text-base font-bold text-[#0F1F38]">
          Logo & vidéo de présentation (bureau)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <span className="block text-xs font-medium text-slate-700">Logo principal</span>
            {logoUrl ? (
              <div className="rounded-lg border border-slate-200 bg-white p-4 flex items-center justify-between gap-3">
                <img
                  src={logoUrl}
                  alt="Logo Barapage"
                  referrerPolicy="no-referrer"
                  className="max-h-14 w-auto object-contain [clip-path:inset(3%_0_0_0)]"
                />
                <button
                  type="button"
                  onClick={() => onUpdateBrandAssets({ logoUrl: null })}
                  className="text-xs text-slate-500 hover:text-red-700 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Réinitialiser</span>
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Aucun logo importé — le nom texte Bara Page est affiché.</p>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
              {uploadingLogo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              <span>{logoUrl ? 'Remplacer le logo' : 'Importer un logo'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/gif"
                onChange={handleLogoUpload}
                disabled={uploadingLogo}
                className="sr-only"
              />
            </label>
          </div>

          <div className="space-y-3">
            <span className="block text-xs font-medium text-slate-700">Vidéo d’accueil (MP4, WebM, MOV)</span>
            {heroVideoUrl ? (
              <div className="space-y-2">
                <div className="overflow-hidden rounded-lg bg-slate-950 aspect-video">
                  <video src={heroVideoUrl} controls playsInline preload="metadata" className="h-full w-full object-cover" />
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateBrandAssets({ heroVideoUrl: null })}
                  className="text-xs text-red-700 hover:underline"
                >
                  Retirer la vidéo
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Aucune vidéo importée pour la page de présentation.</p>
            )}
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
              {uploadingVideo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Video className="h-3.5 w-3.5" />}
              <span>{heroVideoUrl ? 'Remplacer la vidéo' : 'Importer une vidéo'}</span>
              <input
                type="file"
                accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                onChange={handleVideoUpload}
                disabled={uploadingVideo}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </section>

      {/* Global WhatsApp config */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#0F1F38]">
          Numéro WhatsApp par défaut
        </h2>
        <WhatsAppConfigField
          phoneNumber={phone}
          message={message}
          onPhoneChange={setPhone}
          onMessageChange={setMessage}
        />
        <div className="flex items-center justify-end gap-3 pt-2">
          {savedNotice && <span className="text-xs font-medium text-emerald-700">Numéro enregistré</span>}
          <button
            type="button"
            onClick={handleSaveWhatsApp}
            disabled={savingWa}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Enregistrer WhatsApp</span>
          </button>
        </div>
      </section>

      {/* Read-only Mobile Money provider status */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0F1F38]">
            Passerelles de paiement Mobile Money
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Les clés API opérateurs sont configurées uniquement côté serveur (Paramètres &gt; Secrets) et ne sont jamais saisies dans l’interface.
          </p>
        </div>
        <div className="divide-y divide-slate-100 border-t border-slate-100">
          {providers.map((p) => (
            <div key={p.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-semibold text-[#0F1F38]">{p.label}</p>
                <p className="text-xs text-slate-500">{p.region} · {p.currencies.join(', ')}</p>
              </div>
              <span className={`text-xs font-medium shrink-0 ${p.configured ? 'text-emerald-700' : 'text-slate-500'}`}>
                {p.configured ? `Actif (${p.mode})` : 'Variables serveur à définir'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Firebase Console & Google Auth */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#0F1F38]">
              Console Firebase & compte connecté
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Projet : <span className="font-mono text-[#0F1F38]">{firebaseProjectId}</span> · Base :{' '}
              <span className="font-mono text-[#0F1F38] break-all">{firestoreDatabaseId}</span>
            </p>
          </div>
          {authReady && (
            user ? (
              <div className="flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-2">
                  {user.photoURL && (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || user.email || 'Compte'}
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 rounded-full object-cover border border-slate-200"
                    />
                  )}
                  <span className="text-xs font-medium text-[#0F1F38] max-w-[160px] truncate">
                    {user.displayName || user.email}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Déconnexion</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center justify-center rounded-lg bg-[#0F1F38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C4E] whitespace-nowrap shrink-0"
              >
                Connexion Google
              </button>
            )
          )}
        </div>

        {authError && <p className="text-xs text-red-700">{authError}</p>}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {[
            { label: 'Vue d’ensemble', href: firebaseConsoleLinks.overview },
            { label: 'Base Firestore', href: firebaseConsoleLinks.firestore },
            { label: 'Authentification', href: firebaseConsoleLinks.auth },
            { label: 'Règles de sécurité', href: firebaseConsoleLinks.rules },
          ].map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-xs font-semibold text-[#0F1F38] hover:border-[#EA580C] hover:text-[#C2410C] transition-colors"
            >
              <span>{item.label}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
