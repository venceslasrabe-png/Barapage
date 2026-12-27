import { useState, useEffect, useCallback } from 'react';
import {
  DEFAULT_LOGO_URL,
  FunnelProject,
  FunnelTarget,
  MobileMoneyTransaction,
  WorkspaceSummaryData,
} from './shared/types';
import { AppView } from './components/TopBar';
import { WorkspaceShell } from './components/WorkspaceShell';
import { DashboardPage } from './components/DashboardPage';
import { OverviewPage } from './components/OverviewPage';
import { MyFunnelsPage } from './components/MyFunnelsPage';
import { GuidedGenerator } from './components/GuidedGenerator';
import { FunnelEditor } from './components/FunnelEditor';
import { ContactsPage } from './components/ContactsPage';
import { EmailsPage } from './components/EmailsPage';
import { SalesPage } from './components/SalesPage';
import { CoursesPage } from './components/CoursesPage';
import { BlogPage } from './components/BlogPage';
import { AutomationsPage } from './components/AutomationsPage';
import { AffiliationPage } from './components/AffiliationPage';
import { ArchitecturePage } from './components/ArchitecturePage';
import { PricingPage } from './components/PricingPage';
import { SettingsPage } from './components/SettingsPage';
import { PublishedFunnelView } from './components/PublishedFunnelView';

function getPublishedSlugFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('p');
    return slug && slug.trim() ? slug.trim() : null;
  } catch {
    return null;
  }
}

const EMPTY_WORKSPACE: WorkspaceSummaryData = {
  contacts: [],
  tags: [],
  broadcasts: [],
  campaigns: [],
  products: [],
  coupons: [],
  courses: [],
  blogPosts: [],
  automations: [],
  affiliates: [],
  affiliateSettings: {
    programEnabled: true,
    commissionRate: 25,
    cookieDays: 30,
    payoutThresholdXaf: 15000,
    payoutMethod: 'MTN MoMo ou Airtel Money',
    programDescription: '',
  },
};

export default function App() {
  const [publishedSlug, setPublishedSlug] = useState<string | null>(() => getPublishedSlugFromUrl());
  const [view, setView] = useState<AppView>('tableau_de_bord');
  const [funnels, setFunnels] = useState<FunnelProject[]>([]);
  const [loadingFunnels, setLoadingFunnels] = useState(true);
  const [workspace, setWorkspace] = useState<WorkspaceSummaryData>(EMPTY_WORKSPACE);
  const [transactions, setTransactions] = useState<MobileMoneyTransaction[]>([]);
  const [generatorTarget, setGeneratorTarget] = useState<FunnelTarget>('pme');
  const [editingFunnel, setEditingFunnel] = useState<FunnelProject | null>(null);
  const [brandAssets, setBrandAssets] = useState<{
    logoUrl?: string;
    heroVideoUrl?: string;
    whatsappNumber?: string;
    whatsappMessage?: string;
  }>({});

  const loadBrandAssets = useCallback(async () => {
    try {
      const res = await fetch('/api/brand');
      const data = await res.json();
      if (data.brandAssets && typeof data.brandAssets === 'object') {
        setBrandAssets(data.brandAssets);
      }
    } catch {
      // Keep default text wordmark and hero image
    }
  }, []);

  const loadWorkspace = useCallback(async () => {
    try {
      const res = await fetch('/api/workspace');
      const data = await res.json();
      if (res.ok) {
        setWorkspace({
          contacts: Array.isArray(data.contacts) ? data.contacts : [],
          tags: Array.isArray(data.tags) ? data.tags : [],
          broadcasts: Array.isArray(data.broadcasts) ? data.broadcasts : [],
          campaigns: Array.isArray(data.campaigns) ? data.campaigns : [],
          products: Array.isArray(data.products) ? data.products : [],
          coupons: Array.isArray(data.coupons) ? data.coupons : [],
          courses: Array.isArray(data.courses) ? data.courses : [],
          blogPosts: Array.isArray(data.blogPosts) ? data.blogPosts : [],
          automations: Array.isArray(data.automations) ? data.automations : [],
          affiliates: Array.isArray(data.affiliates) ? data.affiliates : [],
          affiliateSettings: data.affiliateSettings || EMPTY_WORKSPACE.affiliateSettings,
        });
      }
    } catch {
      // Keep empty workspace on network failure
    }
  }, []);

  const loadTransactions = useCallback(async () => {
    try {
      const res = await fetch('/api/payments/transactions');
      const data = await res.json();
      if (res.ok && Array.isArray(data.transactions)) {
        setTransactions(data.transactions);
      }
    } catch {
      setTransactions([]);
    }
  }, []);

  const updateBrandAssets = useCallback(
    async (patch: {
      logoUrl?: string | null;
      heroVideoUrl?: string | null;
      whatsappNumber?: string | null;
      whatsappMessage?: string | null;
    }) => {
      const body: Record<string, string> = {};
      if (patch.logoUrl !== undefined) body.logoUrl = patch.logoUrl ?? '';
      if (patch.heroVideoUrl !== undefined) body.heroVideoUrl = patch.heroVideoUrl ?? '';
      if (patch.whatsappNumber !== undefined) body.whatsappNumber = patch.whatsappNumber ?? '';
      if (patch.whatsappMessage !== undefined) body.whatsappMessage = patch.whatsappMessage ?? '';
      const res = await fetch('/api/brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const data = await res.json();
        setBrandAssets(data.brandAssets || {});
      }
    },
    []
  );

  const loadFunnels = useCallback(async () => {
    setLoadingFunnels(true);
    try {
      const res = await fetch('/api/funnels');
      const data = await res.json();
      setFunnels(Array.isArray(data.funnels) ? data.funnels : []);
    } catch {
      setFunnels([]);
    } finally {
      setLoadingFunnels(false);
    }
  }, []);

  useEffect(() => {
    loadFunnels();
    loadBrandAssets();
    loadWorkspace();
    loadTransactions();
    const handlePop = () => setPublishedSlug(getPublishedSlugFromUrl());
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [loadFunnels, loadBrandAssets, loadWorkspace, loadTransactions]);

  const navigate = (next: AppView) => {
    setView(next);
    window.scrollTo({ top: 0 });
    if (next === 'contacts' || next === 'tableau_de_bord' || next === 'automatisations') {
      loadWorkspace();
    }
    if (next === 'ventes' || next === 'tableau_de_bord') {
      loadTransactions();
    }
  };

  const openPublished = (slug: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('p', slug);
    window.history.pushState({}, '', url.toString());
    setPublishedSlug(slug);
    window.scrollTo({ top: 0 });
  };

  const exitPublished = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('p');
    window.history.pushState({}, '', url.toString());
    setPublishedSlug(null);
    loadFunnels();
    loadWorkspace();
    loadTransactions();
  };

  const startCreate = (target?: FunnelTarget) => {
    setGeneratorTarget(target || 'pme');
    setView('generateur');
    window.scrollTo({ top: 0 });
  };

  const handleGenerated = (funnel: FunnelProject) => {
    setFunnels((prev) => [funnel, ...prev.filter((f) => f.id !== funnel.id)]);
    setEditingFunnel(funnel);
    setView('editeur');
    window.scrollTo({ top: 0 });
  };

  const handleEdit = (funnel: FunnelProject) => {
    setEditingFunnel(funnel);
    setView('editeur');
    window.scrollTo({ top: 0 });
  };

  const handleFunnelUpdated = (updated: FunnelProject) => {
    setFunnels((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    setEditingFunnel(updated);
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/funnels/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFunnels((prev) => prev.filter((f) => f.id !== id));
    }
  };

  const handleDuplicate = async (funnel: FunnelProject) => {
    const copy: Omit<FunnelProject, 'id' | 'createdAt' | 'updatedAt' | 'viewsCount'> = {
      ...funnel,
      title: `${funnel.title} (copie)`,
      slug: `${funnel.slug}-copie`,
      status: 'brouillon',
      publishedAt: undefined,
    };
    const res = await fetch('/api/funnels', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(copy),
    });
    if (res.ok) {
      const data = await res.json();
      setFunnels((prev) => [data.funnel as FunnelProject, ...prev]);
    }
  };

  if (publishedSlug) {
    return <PublishedFunnelView slug={publishedSlug} onExitToStudio={exitPublished} />;
  }

  return (
    <WorkspaceShell
      activeView={view}
      logoUrl={brandAssets.logoUrl || DEFAULT_LOGO_URL}
      counts={{
        funnels: funnels.length,
        contacts: workspace.contacts.length,
        products: workspace.products.length,
        courses: workspace.courses.length,
        posts: workspace.blogPosts.length,
      }}
      onNavigate={navigate}
      onStartCreate={() => startCreate()}
    >
      {view === 'tableau_de_bord' && (
        <DashboardPage
          funnels={funnels}
          workspace={workspace}
          transactions={transactions}
          onNavigate={navigate}
          onStartCreate={() => startCreate()}
        />
      )}

      {view === 'apercu' && (
        <OverviewPage
          onStartWithTarget={startCreate}
          onNavigate={navigate}
          funnelsCount={funnels.length}
          logoUrl={brandAssets.logoUrl || DEFAULT_LOGO_URL}
          heroVideoUrl={brandAssets.heroVideoUrl}
          whatsappNumber={brandAssets.whatsappNumber}
          whatsappMessage={brandAssets.whatsappMessage}
          onUpdateBrandAssets={updateBrandAssets}
        />
      )}

      {view === 'tunnels' && (
        <MyFunnelsPage
          funnels={funnels}
          loading={loadingFunnels}
          onCreateNew={() => startCreate()}
          onEdit={handleEdit}
          onOpenPublished={openPublished}
          onDelete={handleDelete}
          onDuplicate={handleDuplicate}
        />
      )}

      {view === 'generateur' && (
        <GuidedGenerator
          initialTarget={generatorTarget}
          defaultWhatsAppNumber={brandAssets.whatsappNumber}
          defaultWhatsAppMessage={brandAssets.whatsappMessage}
          onCancel={() => setView('tunnels')}
          onGenerated={handleGenerated}
        />
      )}

      {view === 'editeur' && editingFunnel && (
        <FunnelEditor
          initialFunnel={editingFunnel}
          onBack={() => {
            setView('tunnels');
            window.scrollTo({ top: 0 });
          }}
          onFunnelUpdated={handleFunnelUpdated}
          onOpenPublished={openPublished}
        />
      )}

      {view === 'contacts' && (
        <ContactsPage
          contacts={workspace.contacts}
          tags={workspace.tags}
          onChange={(patch) =>
            setWorkspace((prev) => ({
              ...prev,
              ...(patch.contacts !== undefined ? { contacts: patch.contacts } : {}),
              ...(patch.tags !== undefined ? { tags: patch.tags } : {}),
            }))
          }
        />
      )}

      {view === 'emails' && (
        <EmailsPage
          broadcasts={workspace.broadcasts}
          campaigns={workspace.campaigns}
          tags={workspace.tags}
          onChange={(patch) =>
            setWorkspace((prev) => ({
              ...prev,
              ...(patch.broadcasts !== undefined ? { broadcasts: patch.broadcasts } : {}),
              ...(patch.campaigns !== undefined ? { campaigns: patch.campaigns } : {}),
            }))
          }
        />
      )}

      {view === 'ventes' && (
        <SalesPage
          products={workspace.products}
          coupons={workspace.coupons}
          transactions={transactions}
          onRefreshTransactions={loadTransactions}
          onChange={(patch) =>
            setWorkspace((prev) => ({
              ...prev,
              ...(patch.products !== undefined ? { products: patch.products } : {}),
              ...(patch.coupons !== undefined ? { coupons: patch.coupons } : {}),
            }))
          }
        />
      )}

      {view === 'formations' && (
        <CoursesPage
          courses={workspace.courses}
          onChange={(courses) => setWorkspace((prev) => ({ ...prev, courses }))}
        />
      )}

      {view === 'blog' && (
        <BlogPage
          posts={workspace.blogPosts}
          onChange={(blogPosts) => setWorkspace((prev) => ({ ...prev, blogPosts }))}
        />
      )}

      {view === 'automatisations' && (
        <AutomationsPage
          automations={workspace.automations}
          onChange={(automations) => setWorkspace((prev) => ({ ...prev, automations }))}
        />
      )}

      {view === 'affiliation' && (
        <AffiliationPage
          settings={workspace.affiliateSettings}
          affiliates={workspace.affiliates}
          onChange={(patch) =>
            setWorkspace((prev) => ({
              ...prev,
              ...(patch.settings !== undefined ? { affiliateSettings: patch.settings } : {}),
              ...(patch.affiliates !== undefined ? { affiliates: patch.affiliates } : {}),
            }))
          }
        />
      )}

      {view === 'architecture' && <ArchitecturePage />}

      {view === 'tarifs' && <PricingPage onStartFree={() => startCreate()} />}

      {view === 'parametres' && (
        <SettingsPage
          logoUrl={brandAssets.logoUrl || DEFAULT_LOGO_URL}
          heroVideoUrl={brandAssets.heroVideoUrl}
          whatsappNumber={brandAssets.whatsappNumber}
          whatsappMessage={brandAssets.whatsappMessage}
          onUpdateBrandAssets={updateBrandAssets}
        />
      )}
    </WorkspaceShell>
  );
}
