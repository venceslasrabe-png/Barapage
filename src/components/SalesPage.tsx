import React, { useState } from 'react';
import { Loader2, Plus, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import {
  ConversionMode,
  CouponItem,
  DEFAULT_IMAGES,
  IMAGE_LIBRARY,
  MobileMoneyProviderId,
  MobileMoneyTransaction,
  ProductItem,
} from '../shared/types';
import { uploadDesktopMedia } from '../shared/mediaUpload';
import { SafeImage } from './SafeImage';
import { MobileMoneyCheckout } from './MobileMoneyCheckout';

interface SalesPageProps {
  products: ProductItem[];
  coupons: CouponItem[];
  transactions: MobileMoneyTransaction[];
  onRefreshTransactions: () => void;
  onChange: (next: { products?: ProductItem[]; coupons?: CouponItem[] }) => void;
}

const PROVIDER_LABELS: Record<MobileMoneyProviderId, string> = {
  mtn_momo: 'MTN MoMo',
  airtel_money: 'Airtel Money',
  orange_money: 'Orange Money',
  wave: 'Wave',
  moov_money: 'Moov Money',
};

export function SalesPage({
  products,
  coupons,
  transactions,
  onRefreshTransactions,
  onChange,
}: SalesPageProps) {
  const [tab, setTab] = useState<'produits' | 'coupons' | 'commandes'>('produits');
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');
  const [showAddCoupon, setShowAddCoupon] = useState(false);
  const [checkoutProduct, setCheckoutProduct] = useState<ProductItem | null>(null);

  const [pForm, setPForm] = useState({
    name: '',
    kind: 'numerique' as ProductItem['kind'],
    priceAmount: '15000',
    currency: 'XAF' as ProductItem['currency'],
    billing: 'unique' as ProductItem['billing'],
    paymentMode: 'paiement' as ConversionMode,
    description: '',
    coverUrl: DEFAULT_IMAGES.demo as string,
  });

  const [cForm, setCForm] = useState({
    code: '',
    discountType: 'pourcentage' as CouponItem['discountType'],
    discountValue: '15',
    maxUses: '50',
    expiresAt: '2026-12-31',
  });

  const openProductModal = (product?: ProductItem) => {
    setCoverError('');
    if (product) {
      setEditingProduct(product);
      setPForm({
        name: product.name,
        kind: product.kind,
        priceAmount: String(product.priceAmount),
        currency: product.currency,
        billing: product.billing,
        paymentMode: product.paymentMode,
        description: product.description,
        coverUrl: product.coverUrl || DEFAULT_IMAGES.demo,
      });
    } else {
      setEditingProduct(null);
      setPForm({
        name: '',
        kind: 'numerique',
        priceAmount: '15000',
        currency: 'XAF',
        billing: 'unique',
        paymentMode: 'paiement',
        description: '',
        coverUrl: '/src/assets/images/product_excel_formation_1798340603694.jpg',
      });
    }
    setShowProductModal(true);
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverError('');
    setUploadingCover(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      setPForm((p) => ({ ...p, coverUrl: uploaded.url }));
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Import de la photo impossible.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...pForm,
      priceAmount: Number(pForm.priceAmount) || 0,
    };

    if (editingProduct) {
      const res = await fetch(`/api/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.product) {
        onChange({
          products: products.map((p) => (p.id === editingProduct.id ? (data.product as ProductItem) : p)),
        });
        setShowProductModal(false);
        setEditingProduct(null);
      }
      return;
    }

    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok && data.product) {
      onChange({ products: [data.product as ProductItem, ...products] });
      setShowProductModal(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
    if (res.ok) onChange({ products: products.filter((p) => p.id !== id) });
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/coupons', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...cForm,
        discountValue: Number(cForm.discountValue) || 10,
        maxUses: Number(cForm.maxUses) || 50,
      }),
    });
    const data = await res.json();
    if (res.ok && data.coupon) {
      onChange({ coupons: [data.coupon as CouponItem, ...coupons] });
      setCForm({
        code: '',
        discountType: 'pourcentage',
        discountValue: '15',
        maxUses: '50',
        expiresAt: '2026-12-31',
      });
      setShowAddCoupon(false);
    }
  };

  const handleToggleCoupon = async (c: CouponItem) => {
    const res = await fetch(`/api/coupons/${c.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !c.active }),
    });
    const data = await res.json();
    if (res.ok && data.coupon) {
      onChange({ coupons: coupons.map((x) => (x.id === c.id ? (data.coupon as CouponItem) : x)) });
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    const res = await fetch(`/api/coupons/${id}`, { method: 'DELETE' });
    if (res.ok) onChange({ coupons: coupons.filter((x) => x.id !== id) });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Ventes & produits
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Catalogue d’offres avec photo de couverture, codes promotionnels et suivi des paiements Mobile Money.
          </p>
        </div>
        {tab === 'produits' && (
          <button
            type="button"
            onClick={() => openProductModal()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nouveau produit</span>
          </button>
        )}
        {tab === 'coupons' && (
          <button
            type="button"
            onClick={() => setShowAddCoupon(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Nouveau code promo</span>
          </button>
        )}
        {tab === 'commandes' && (
          <button
            type="button"
            onClick={onRefreshTransactions}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Actualiser</span>
          </button>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit overflow-x-auto">
        {[
          { id: 'produits', label: `Produits (${products.length})` },
          { id: 'coupons', label: `Codes promo (${coupons.length})` },
          { id: 'commandes', label: `Commandes (${transactions.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as 'produits' | 'coupons' | 'commandes')}
            className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
                : 'text-slate-600 hover:text-[#0F1F38]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'produits' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                <SafeImage
                  src={p.coverUrl || DEFAULT_IMAGES.demo}
                  alt={`Couverture de ${p.name}`}
                  className="h-full w-full object-cover"
                  fallbackLabel={p.name}
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-medium text-slate-500">
                  {p.kind === 'formation' ? 'Formation' : p.kind === 'service' ? 'Service' : p.kind === 'physique' ? 'Produit physique' : 'Produit numérique'} ·{' '}
                  {p.billing === 'mensuel' ? 'Abonnement' : 'Paiement unique'}
                </p>
                <h2 className="mt-1 font-display text-base font-bold text-[#0F1F38] leading-snug">
                  {p.name}
                </h2>
                <p className="mt-2 font-mono text-xl font-bold text-[#0F1F38] tabular-nums">
                  {p.priceAmount.toLocaleString('fr-FR')} {p.currency}
                </p>
                <p className="mt-2 flex-1 text-xs text-slate-600 leading-relaxed">{p.description}</p>
                <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs">
                  <span className="text-slate-500 tabular-nums">{p.salesCount} ventes</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openProductModal(p)}
                      className="font-medium text-slate-700 hover:text-[#0F1F38] whitespace-nowrap"
                    >
                      Modifier
                    </button>
                    {p.priceAmount > 0 && (
                      <button
                        type="button"
                        onClick={() => setCheckoutProduct(p)}
                        className="font-semibold text-[#C2410C] hover:text-[#9A3412] whitespace-nowrap"
                      >
                        Encaisser
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id)}
                      aria-label={`Supprimer ${p.name}`}
                      className="text-slate-400 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'coupons' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-4 py-3.5">Remise</th>
                <th className="px-4 py-3.5 text-right">Utilisations</th>
                <th className="px-4 py-3.5">Expiration</th>
                <th className="px-4 py-3.5">État</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3.5 font-mono text-sm font-bold text-[#0F1F38]">{c.code}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-700 tabular-nums">
                    {c.discountType === 'pourcentage'
                      ? `-${c.discountValue}%`
                      : `-${c.discountValue.toLocaleString('fr-FR')} ${c.currency}`}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {c.usedCount} / {c.maxUses}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-500">{c.expiresAt || 'Aucune'}</td>
                  <td className="px-4 py-3.5 text-xs">
                    <span className={c.active ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                      {c.active ? 'Actif' : 'Désactivé'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="button"
                        onClick={() => handleToggleCoupon(c)}
                        className="text-xs font-medium text-slate-700 hover:text-[#0F1F38]"
                      >
                        {c.active ? 'Désactiver' : 'Activer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(c.id)}
                        className="text-slate-400 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'commandes' && (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="px-5 py-3.5">Offre</th>
                <th className="px-4 py-3.5">Opérateur</th>
                <th className="px-4 py-3.5">Numéro</th>
                <th className="px-4 py-3.5 text-right">Montant</th>
                <th className="px-4 py-3.5">Statut</th>
                <th className="px-5 py-3.5 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    Aucune commande Mobile Money enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0F1F38]">{tx.description}</p>
                      <p className="font-mono text-[11px] text-slate-400">
                        Réf. {tx.referenceId.slice(0, 12)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      {PROVIDER_LABELS[tx.provider] || tx.provider}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-slate-600">{tx.phoneNumber}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#0F1F38] tabular-nums">
                      {tx.amount.toLocaleString('fr-FR')} {tx.currency}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span
                        className={
                          tx.status === 'succeeded'
                            ? 'text-emerald-700 font-medium'
                            : tx.status === 'pending'
                              ? 'text-amber-700 font-medium'
                              : 'text-red-700 font-medium'
                        }
                      >
                        {tx.status === 'succeeded'
                          ? 'Confirmé'
                          : tx.status === 'pending'
                            ? 'En attente'
                            : tx.status === 'expired'
                              ? 'Expiré'
                              : 'Échoué'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {new Date(tx.createdAt).toLocaleDateString('fr-FR')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">
                {editingProduct ? 'Modifier le produit' : 'Nouveau produit'}
              </h2>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4">
              {/* Cover image uploader & preview */}
              <div className="space-y-2.5">
                <span className="block text-xs font-medium text-slate-700">Photo de couverture</span>
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 aspect-[4/3]">
                  <SafeImage
                    src={pForm.coverUrl || DEFAULT_IMAGES.demo}
                    alt="Aperçu de la couverture du produit"
                    className="h-full w-full object-cover"
                    fallbackLabel={pForm.name || 'Produit'}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50">
                    {uploadingCover ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {uploadingCover ? 'Import...' : 'Importer depuis le bureau'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleUploadCover}
                      disabled={uploadingCover}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-[11px] text-slate-400">PNG, JPG ou WebP · format 4:3 conseillé</span>
                </div>
                {coverError && <p className="text-xs text-red-700">{coverError}</p>}

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 pt-1">
                  {IMAGE_LIBRARY.map((img) => {
                    const active = pForm.coverUrl === img.url;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setPForm((p) => ({ ...p, coverUrl: img.url }))}
                        title={img.label}
                        className={`overflow-hidden rounded-md border aspect-[4/3] ${
                          active ? 'border-[#EA580C] ring-2 ring-[#EA580C]/30' : 'border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={img.label}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Nom de l’offre</span>
                <input
                  type="text"
                  required
                  value={pForm.name}
                  onChange={(e) => setPForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Type</span>
                  <select
                    value={pForm.kind}
                    onChange={(e) => setPForm((p) => ({ ...p, kind: e.target.value as ProductItem['kind'] }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="numerique">Numérique</option>
                    <option value="formation">Formation</option>
                    <option value="service">Service</option>
                    <option value="physique">Physique</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Prix</span>
                  <input
                    type="number"
                    min={0}
                    required
                    value={pForm.priceAmount}
                    onChange={(e) => setPForm((p) => ({ ...p, priceAmount: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Devise</span>
                  <select
                    value={pForm.currency}
                    onChange={(e) => setPForm((p) => ({ ...p, currency: e.target.value as ProductItem['currency'] }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="XAF">XAF (FCFA)</option>
                    <option value="XOF">XOF (FCFA)</option>
                    <option value="CDF">CDF</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Facturation</span>
                  <select
                    value={pForm.billing}
                    onChange={(e) => setPForm((p) => ({ ...p, billing: e.target.value as ProductItem['billing'] }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="unique">Paiement unique</option>
                    <option value="mensuel">Abonnement mensuel</option>
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Description</span>
                <textarea
                  rows={3}
                  value={pForm.description}
                  onChange={(e) => setPForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowProductModal(false)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]"
                >
                  {editingProduct ? 'Enregistrer' : 'Créer le produit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">Nouveau code promo</h2>
              <button type="button" onClick={() => setShowAddCoupon(false)} className="text-slate-400 hover:text-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddCoupon} className="space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Code</span>
                <input
                  type="text"
                  required
                  value={cForm.code}
                  onChange={(e) => setCForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="EX. LANCEMENT20"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono uppercase"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Type de remise</span>
                  <select
                    value={cForm.discountType}
                    onChange={(e) => setCForm((p) => ({ ...p, discountType: e.target.value as CouponItem['discountType'] }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="pourcentage">Pourcentage (%)</option>
                    <option value="montant">Montant fixe (XAF)</option>
                  </select>
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Valeur</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={cForm.discountValue}
                    onChange={(e) => setCForm((p) => ({ ...p, discountValue: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Utilisations max</span>
                  <input
                    type="number"
                    min={1}
                    value={cForm.maxUses}
                    onChange={(e) => setCForm((p) => ({ ...p, maxUses: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Expiration</span>
                  <input
                    type="date"
                    value={cForm.expiresAt}
                    onChange={(e) => setCForm((p) => ({ ...p, expiresAt: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={() => setShowAddCoupon(false)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700">
                  Annuler
                </button>
                <button type="submit" className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]">
                  Créer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {checkoutProduct && (
        <MobileMoneyCheckout
          title={checkoutProduct.name}
          amount={checkoutProduct.priceAmount}
          currency={checkoutProduct.currency}
          displayPrice={`${checkoutProduct.priceAmount.toLocaleString('fr-FR')} ${checkoutProduct.currency}`}
          purpose="funnel_order"
          defaultPhone="+242"
          onCancel={() => {
            setCheckoutProduct(null);
            onRefreshTransactions();
          }}
        />
      )}
    </main>
  );
}
