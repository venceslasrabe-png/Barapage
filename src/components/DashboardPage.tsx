import { ArrowRight, BookOpen, GitBranch, GraduationCap, Handshake, Layers, Mail, Package, Users } from 'lucide-react';
import {
  FunnelProject,
  MobileMoneyTransaction,
  WorkspaceSummaryData,
} from '../shared/types';
import { AppView } from './TopBar';

interface DashboardPageProps {
  funnels: FunnelProject[];
  workspace: WorkspaceSummaryData;
  transactions: MobileMoneyTransaction[];
  onNavigate: (view: AppView) => void;
  onStartCreate: () => void;
}

export function DashboardPage({
  funnels,
  workspace,
  transactions,
  onNavigate,
  onStartCreate,
}: DashboardPageProps) {
  const confirmedTx = transactions.filter((t) => t.status === 'succeeded');
  const totalRevenueXaf = confirmedTx
    .filter((t) => t.currency !== 'EUR')
    .reduce((sum, t) => sum + t.amount, 0);
  const publishedFunnels = funnels.filter((f) => f.status === 'publie').length;
  const activeAutomations = workspace.automations.filter((a) => a.active).length;

  const recentContacts = workspace.contacts.slice(0, 5);
  const recentTx = transactions.slice(0, 5);

  const moduleShortcuts: Array<{
    view: AppView;
    title: string;
    detail: string;
    icon: typeof Layers;
  }> = [
    {
      view: 'tunnels',
      title: 'Tunnels de vente',
      detail: `${funnels.length} tunnels · ${publishedFunnels} publiés`,
      icon: Layers,
    },
    {
      view: 'contacts',
      title: 'Contacts & tags',
      detail: `${workspace.contacts.length} contacts · ${workspace.tags.length} tags`,
      icon: Users,
    },
    {
      view: 'emails',
      title: 'Emails & séquences',
      detail: `${workspace.broadcasts.length} envois · ${workspace.campaigns.length} campagnes`,
      icon: Mail,
    },
    {
      view: 'ventes',
      title: 'Ventes & produits',
      detail: `${workspace.products.length} produits · ${workspace.coupons.length} codes promo`,
      icon: Package,
    },
    {
      view: 'formations',
      title: 'Formations',
      detail: `${workspace.courses.length} programmes vidéo`,
      icon: GraduationCap,
    },
    {
      view: 'blog',
      title: 'Blog',
      detail: `${workspace.blogPosts.length} articles`,
      icon: BookOpen,
    },
    {
      view: 'automatisations',
      title: 'Automatisations',
      detail: `${activeAutomations} règles actives`,
      icon: GitBranch,
    },
    {
      view: 'affiliation',
      title: 'Affiliation',
      detail: `${workspace.affiliates.length} partenaires · ${workspace.affiliateSettings.commissionRate}%`,
      icon: Handshake,
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-slate-500">
            République du Congo · Zone francophone
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0F1F38]">
            Tableau de bord
          </h1>
          <p className="mt-1.5 text-base text-slate-600 max-w-2xl">
            Pilotez vos tunnels, contacts, emails, ventes Mobile Money, formations et automatisations depuis un seul espace.
          </p>
        </div>
        <button
          type="button"
          onClick={onStartCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-[#0F1F38] hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <span>Nouveau tunnel IA</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* KPI Strip — 4 flat bordered cells, single elevation, tabular-nums */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Indicateurs clés">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-600">Contacts CRM</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0F1F38] tabular-nums">
            {workspace.contacts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{workspace.tags.length} tags actifs</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-600">Tunnels de vente</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0F1F38] tabular-nums">
            {funnels.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">{publishedFunnels} publiés</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-600">Ventes confirmées</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0F1F38] tabular-nums">
            {totalRevenueXaf.toLocaleString('fr-FR')}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            FCFA · {confirmedTx.length} paiements Mobile Money
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-600">Règles actives</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0F1F38] tabular-nums">
            {activeAutomations}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {workspace.courses.length} formations · {workspace.products.length} produits
          </p>
        </div>
      </section>

      {/* Live data split: Recent contacts & Recent Mobile Money payments */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-lg font-bold text-[#0F1F38]">
              Nouveaux contacts
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('contacts')}
              className="text-xs font-semibold text-[#C2410C] hover:text-[#9A3412] whitespace-nowrap"
            >
              Tout voir
            </button>
          </div>
          {recentContacts.length === 0 ? (
            <p className="px-5 py-8 text-sm text-slate-500">
              Aucun contact enregistré pour le moment.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentContacts.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#0F1F38] truncate">
                      {c.firstName} {c.lastName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {c.phone || c.email} · {c.source}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="font-display text-lg font-bold text-[#0F1F38]">
              Paiements Mobile Money récents
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('ventes')}
              className="text-xs font-semibold text-[#C2410C] hover:text-[#9A3412] whitespace-nowrap"
            >
              Voir commandes
            </button>
          </div>
          {recentTx.length === 0 ? (
            <div className="px-5 py-8 text-sm text-slate-500 space-y-2">
              <p>Aucune transaction Mobile Money enregistrée pour le moment.</p>
              <p className="text-xs text-slate-400">
                Les paiements MTN MoMo, Airtel Money, Orange Money, Wave et Moov Money apparaîtront ici automatiquement.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTx.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#0F1F38] truncate">{tx.description}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {tx.phoneNumber} · {tx.status === 'succeeded' ? 'Confirmé' : tx.status === 'pending' ? 'En attente' : 'Échoué'}
                    </p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#0F1F38] tabular-nums shrink-0">
                    {tx.amount.toLocaleString('fr-FR')} {tx.currency}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Suite modules directory */}
      <section>
        <h2 className="font-display text-xl font-bold text-[#0F1F38] mb-4">
          Modules de votre espace Bara Page
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {moduleShortcuts.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.view}
                type="button"
                onClick={() => onNavigate(mod.view)}
                className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
              >
                <Icon className="h-6 w-6 text-[#EA580C]" strokeWidth={1.9} />
                <p className="mt-3 font-display text-base sm:text-[17px] font-bold text-[#0F1F38] group-hover:text-[#C2410C] leading-snug">
                  {mod.title}
                </p>
                <p className="mt-1.5 text-[13px] text-slate-500">{mod.detail}</p>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
