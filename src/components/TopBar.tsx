import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppView =
  | 'tableau_de_bord'
  | 'apercu'
  | 'tunnels'
  | 'generateur'
  | 'editeur'
  | 'contacts'
  | 'emails'
  | 'ventes'
  | 'formations'
  | 'blog'
  | 'automatisations'
  | 'affiliation'
  | 'architecture'
  | 'tarifs'
  | 'parametres';

interface TopBarProps {
  activeView: AppView;
  logoUrl?: string;
  onNavigate: (view: AppView) => void;
  onStartCreate: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'apercu', label: 'Aperçu' },
  { id: 'tunnels', label: 'Mes tunnels' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'tarifs', label: 'Tarifs' },
];

export function TopBar({ activeView, logoUrl, onNavigate, onStartCreate }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppView) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('apercu')}
          className="flex items-center font-display text-xl font-bold tracking-tight text-[#0F1F38] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 rounded"
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Barapage"
              referrerPolicy="no-referrer"
              className="h-11 w-auto max-w-[180px] object-contain [clip-path:inset(3%_0_0_0)]"
            />
          ) : (
            'Barapage'
          )}
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id ||
              (item.id === 'tunnels' && (activeView === 'editeur' || activeView === 'generateur'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2 rounded ${
                  isActive
                    ? 'text-[#0F1F38] font-semibold'
                    : 'text-slate-600 hover:text-[#0F1F38]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#EA580C]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onStartCreate}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#C2410C] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] focus-visible:ring-offset-2"
          >
            Créer un tunnel
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white md:hidden">
          <div className="flex flex-col px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full text-left rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-slate-100 text-[#0F1F38] font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-[#0F1F38]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onStartCreate();
              }}
              className="mt-2 w-full rounded-lg bg-[#EA580C] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#C2410C]"
            >
              Créer un tunnel
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
