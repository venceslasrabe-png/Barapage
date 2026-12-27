import React, { useState } from 'react';
import {
  BookOpen,
  CreditCard,
  FileText,
  GitBranch,
  GraduationCap,
  Handshake,
  Layers,
  LayoutDashboard,
  Mail,
  Menu,
  Package,
  Plus,
  Settings,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { AppView } from './TopBar';

interface NavGroup {
  label: string;
  items: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    count?: number;
  }>;
}

export const VIEW_TITLES: Record<AppView, string> = {
  tableau_de_bord: 'Tableau de bord',
  apercu: 'Présentation',
  tunnels: 'Tunnels de vente',
  generateur: 'Créer un tunnel',
  editeur: 'Éditeur de tunnel',
  contacts: 'Contacts',
  emails: 'Emails',
  ventes: 'Ventes & produits',
  formations: 'Formations',
  blog: 'Blog',
  automatisations: 'Automatisations',
  affiliation: 'Affiliation',
  architecture: 'Architecture V1',
  tarifs: 'Tarifs',
  parametres: 'Paramètres',
};

interface WorkspaceShellProps {
  activeView: AppView;
  logoUrl?: string;
  counts: {
    funnels: number;
    contacts: number;
    products: number;
    courses: number;
    posts: number;
  };
  onNavigate: (view: AppView) => void;
  onStartCreate: () => void;
  children: React.ReactNode;
}

export function WorkspaceShell({
  activeView,
  logoUrl,
  counts,
  onNavigate,
  onStartCreate,
  children,
}: WorkspaceShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navGroups: NavGroup[] = [
    {
      label: 'Pilotage',
      items: [
        { id: 'tableau_de_bord', label: 'Tableau de bord', icon: LayoutDashboard },
        { id: 'apercu', label: 'Présentation', icon: Sparkles },
      ],
    },
    {
      label: 'Acquisition',
      items: [
        { id: 'tunnels', label: 'Tunnels de vente', icon: Layers, count: counts.funnels },
        { id: 'contacts', label: 'Contacts', icon: Users, count: counts.contacts },
        { id: 'emails', label: 'Emails', icon: Mail },
        { id: 'blog', label: 'Blog', icon: BookOpen, count: counts.posts },
      ],
    },
    {
      label: 'Ventes & livraison',
      items: [
        { id: 'ventes', label: 'Ventes & produits', icon: Package, count: counts.products },
        { id: 'formations', label: 'Formations', icon: GraduationCap, count: counts.courses },
        { id: 'automatisations', label: 'Automatisations', icon: GitBranch },
        { id: 'affiliation', label: 'Affiliation', icon: Handshake },
      ],
    },
    {
      label: 'Plateforme',
      items: [
        { id: 'architecture', label: 'Architecture V1', icon: FileText },
        { id: 'tarifs', label: 'Tarifs', icon: CreditCard },
        { id: 'parametres', label: 'Paramètres', icon: Settings },
      ],
    },
  ];

  const handleSelect = (id: AppView) => {
    onNavigate(id);
    setDrawerOpen(false);
  };

  const isNavItemActive = (id: AppView) =>
    activeView === id ||
    (id === 'tunnels' && (activeView === 'editeur' || activeView === 'generateur'));

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('tableau_de_bord')}
          className="flex items-center font-display text-lg font-bold tracking-tight text-[#0F1F38] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] rounded"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Barapage"
              referrerPolicy="no-referrer"
              className="h-12 w-auto max-w-[188px] object-contain [clip-path:inset(3%_0_0_0)]"
            />
          ) : (
            'Barapage'
          )}
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Fermer la navigation"
          className="lg:hidden rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F1F38]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5" aria-label="Menu principal">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[15.5px] leading-snug transition-colors duration-150 whitespace-nowrap ${
                      active
                        ? 'bg-[#0F1F38]/[0.05] text-[#0F1F38] font-semibold'
                        : 'text-slate-700 hover:bg-slate-50 hover:text-[#0F1F38] font-medium'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${active ? 'text-[#EA580C]' : 'text-slate-400'}`}
                        strokeWidth={1.9}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-200 px-5 py-3.5 text-xs text-slate-500 shrink-0">
        <p className="font-medium text-slate-700">République du Congo</p>
        <p className="text-[11px] text-slate-400">Zone francophone · XAF</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F1F38]">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-[268px] shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F1F38]/40"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full border-r border-slate-200 shadow-lg">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main viewport column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Ouvrir la navigation"
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 whitespace-nowrap">
              <button
                type="button"
                onClick={() => onNavigate('tableau_de_bord')}
                className="hidden sm:inline text-slate-400 hover:text-slate-700 transition-colors shrink-0"
              >
                Bara Page
              </button>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-display font-bold text-[#0F1F38] truncate">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#C2410C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Créer un tunnel</span>
          </button>
        </header>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
