import { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { FunnelPageKey, FunnelProject } from '../shared/types';
import { FunnelPageRenderer } from './FunnelPageRenderer';

interface PublishedFunnelViewProps {
  slug: string;
  onExitToStudio: () => void;
}

export function PublishedFunnelView({ slug, onExitToStudio }: PublishedFunnelViewProps) {
  const [funnel, setFunnel] = useState<FunnelProject | null>(null);
  const [pageKey, setPageKey] = useState<FunnelPageKey>('capture');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    fetch(`/api/funnels/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Page publiée introuvable.');
        setFunnel(data.funnel as FunnelProject);
        fetch(`/api/funnels/${encodeURIComponent(slug)}/view`, { method: 'POST' }).catch(() => undefined);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Impossible de charger ce tunnel.');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleLeadSubmitted = async (payload: {
    name: string;
    contact: string;
    sourcePage: FunnelPageKey;
    note?: string;
  }) => {
    if (!funnel) return;
    const response = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        funnelId: funnel.id,
        ...payload,
      }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || 'Impossible d’enregistrer votre demande.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-sm text-slate-500">
        Chargement de la page...
      </div>
    );
  }

  if (error || !funnel) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] px-4 text-center">
        <h1 className="font-display text-2xl font-bold text-[#0F1F38]">
          Tunnel introuvable
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-md">
          {error || 'Ce lien n’est pas actif ou le tunnel a été supprimé.'}
        </p>
        <button
          type="button"
          onClick={onExitToStudio}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Retour à Bara Page</span>
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <div className="flex-1">
        <FunnelPageRenderer
          funnel={funnel}
          pageKey={pageKey}
          isLivePublished
          onPageChange={(next) => {
            setPageKey(next);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onLeadSubmitted={handleLeadSubmitted}
        />
      </div>

      <footer className="border-t border-slate-200 bg-slate-50 px-5 py-4">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>{funnel.brandName} · Page créée avec Bara Page</span>
          <button
            type="button"
            onClick={onExitToStudio}
            className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#0F1F38]"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Retour à l’atelier</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
