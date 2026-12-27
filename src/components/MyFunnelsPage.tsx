import { useState, useMemo } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  FunnelProject,
  FunnelTarget,
  MODE_LABELS,
  TARGET_LABELS,
} from '../shared/types';
import { SafeImage } from './SafeImage';

interface MyFunnelsPageProps {
  funnels: FunnelProject[];
  loading: boolean;
  onCreateNew: () => void;
  onEdit: (funnel: FunnelProject) => void;
  onOpenPublished: (slug: string) => void;
  onDelete: (id: string) => Promise<void>;
  onDuplicate: (funnel: FunnelProject) => Promise<void>;
}

export function MyFunnelsPage({
  funnels,
  loading,
  onCreateNew,
  onEdit,
  onOpenPublished,
  onDelete,
  onDuplicate,
}: MyFunnelsPageProps) {
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState<'all' | FunnelTarget>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return funnels.filter((f) => {
      const matchTarget = targetFilter === 'all' || f.target === targetFilter;
      const matchQuery =
        !q ||
        f.title.toLowerCase().includes(q) ||
        f.brandName.toLowerCase().includes(q) ||
        f.offerSummary.toLowerCase().includes(q);
      return matchTarget && matchQuery;
    });
  }, [funnels, search, targetFilter]);

  const handleCopy = (funnel: FunnelProject) => {
    const url = `${window.location.origin}/?p=${funnel.slug}`;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopiedId(funnel.id);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Mes tunnels
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Ouvre un modèle pour le modifier, dupliquer une structure ou partager un lien publié.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Nouveau tunnel</span>
        </button>
      </div>

      {/* Filters toolbar */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto self-start">
          {(
            [
              { id: 'all', label: 'Tous' },
              { id: 'formateur', label: 'Formateurs' },
              { id: 'pme', label: 'PME' },
              { id: 'entreprise', label: 'Entreprises' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTargetFilter(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                targetFilter === item.id
                  ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-[#0F1F38]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un tunnel..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-[#0F1F38] focus:border-[#EA580C] focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-xl border border-slate-200 bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-[#0F1F38]">
            Aucun tunnel trouvé
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Modifie ta recherche ou lance le formulaire guidé pour générer un nouveau tunnel de trois pages avec l’IA.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#EA580C] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
          >
            <Plus className="h-4 w-4" />
            <span>Créer un tunnel</span>
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((funnel) => (
            <article
              key={funnel.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
            >
              <button
                type="button"
                onClick={() => onEdit(funnel)}
                className="relative aspect-[16/10] w-full overflow-hidden border-b border-slate-200 bg-slate-100 text-left"
              >
                <SafeImage
                  src={funnel.pages.capture.imageUrl}
                  alt={funnel.title}
                  className="h-full w-full object-cover"
                  fallbackLabel={funnel.brandName}
                />
              </button>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{TARGET_LABELS[funnel.target].short}</span>
                  <span aria-hidden="true">·</span>
                  <span className={funnel.status === 'publie' ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                    {funnel.status === 'publie' ? 'Publié' : 'Brouillon'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{funnel.viewsCount} vues</span>
                </div>

                <h2 className="mt-2 font-display text-lg font-bold text-[#0F1F38] leading-snug">
                  {funnel.title}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  {funnel.brandName} · {MODE_LABELS[funnel.contact.mode].label}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(funnel)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1F38] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162C4E] whitespace-nowrap"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Éditer</span>
                    </button>
                    {funnel.status === 'publie' && (
                      <button
                        type="button"
                        onClick={() => onOpenPublished(funnel.slug)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <ExternalLink className="h-3 w-3" />
                        <span>Voir</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(funnel)}
                      title="Copier le lien"
                      className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F1F38]"
                    >
                      {copiedId === funnel.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(funnel)}
                      title="Dupliquer"
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-[#0F1F38]"
                    >
                      Copie
                    </button>
                    {confirmDeleteId === funnel.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDelete(funnel.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded-md bg-red-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                      >
                        Confirmer
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(funnel.id)}
                        title="Supprimer"
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
