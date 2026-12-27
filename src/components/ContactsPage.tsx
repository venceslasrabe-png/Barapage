import React, { useMemo, useState } from 'react';
import { Download, MessageCircle, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { CrmContact, CrmTag, buildWhatsAppHref } from '../shared/types';

interface ContactsPageProps {
  contacts: CrmContact[];
  tags: CrmTag[];
  onChange: (next: { contacts?: CrmContact[]; tags?: CrmTag[] }) => void;
}

export function ContactsPage({ contacts, tags, onChange }: ContactsPageProps) {
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('Tous');
  const [showAdd, setShowAdd] = useState(false);
  const [showTagsPanel, setShowTagsPanel] = useState(false);
  const [newTagName, setNewTagName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '+242 ',
    city: 'Brazzaville',
    notes: '',
    tags: [] as string[],
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return contacts.filter((c) => {
      const matchTag = selectedTag === 'Tous' || c.tags.includes(selectedTag);
      const matchQ =
        !q ||
        `${c.firstName} ${c.lastName} ${c.email} ${c.phone} ${c.city || ''} ${c.source}`
          .toLowerCase()
          .includes(q);
      return matchTag && matchQ;
    });
  }, [contacts, search, selectedTag]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const res = await fetch('/api/contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Impossible d’ajouter le contact.');
      onChange({
        contacts: [data.contact as CrmContact, ...contacts],
        tags: Array.isArray(data.tags) ? data.tags : tags,
      });
      setForm({ firstName: '', lastName: '', email: '', phone: '+242 ', city: 'Brazzaville', notes: '', tags: [] });
      setShowAdd(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la création.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    const res = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      onChange({ contacts: contacts.filter((c) => c.id !== id) });
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTagName.trim()) return;
    const res = await fetch('/api/tags', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newTagName.trim() }),
    });
    const data = await res.json();
    if (res.ok && data.tag) {
      const exists = tags.some((t) => t.id === data.tag.id);
      if (!exists) {
        onChange({ tags: [...tags, data.tag as CrmTag] });
      }
      setNewTagName('');
    }
  };

  const handleDeleteTag = async (tag: CrmTag) => {
    const res = await fetch(`/api/tags/${tag.id}`, { method: 'DELETE' });
    if (res.ok) {
      onChange({
        tags: tags.filter((t) => t.id !== tag.id),
        contacts: contacts.map((c) => ({
          ...c,
          tags: c.tags.filter((name) => name !== tag.name),
        })),
      });
      if (selectedTag === tag.name) setSelectedTag('Tous');
    }
  };

  const handleExportCsv = () => {
    const header = ['Prénom', 'Nom', 'E-mail', 'Téléphone', 'Ville', 'Source', 'Tags', 'Date'];
    const rows = filtered.map((c) => [
      c.firstName,
      c.lastName,
      c.email,
      c.phone,
      c.city || '',
      c.source,
      c.tags.join(' | '),
      new Date(c.createdAt).toLocaleDateString('fr-FR'),
    ]);
    const csv = [header, ...rows]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bara-page-contacts.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Contacts
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {contacts.length} contacts enregistrés · {tags.length} tags · Synchronisation automatique avec vos tunnels Capture et devis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowTagsPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Gérer les tags</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exporter CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setShowAdd(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Ajouter un contact</span>
          </button>
        </div>
      </div>

      {showTagsPanel && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0F1F38]">Gestion des tags</h2>
            <button
              type="button"
              onClick={() => setShowTagsPanel(false)}
              className="text-xs text-slate-500 hover:text-[#0F1F38]"
            >
              Fermer
            </button>
          </div>
          <form onSubmit={handleAddTag} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newTagName}
              onChange={(e) => setNewTagName(e.target.value)}
              placeholder="Ex. Client VIP, Webinaire Brazzaville"
              className="flex-1 min-w-[200px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#0F1F38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C4E] whitespace-nowrap"
            >
              Créer le tag
            </button>
          </form>
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {tags.map((tag) => {
              const count = contacts.filter((c) => c.tags.includes(tag.name)).length;
              return (
                <div key={tag.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span className="font-medium text-[#0F1F38]">{tag.name}</span>
                    <span className="ml-2 text-xs text-slate-400 tabular-nums">
                      · {count} contact{count > 1 ? 's' : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTag(tag)}
                    className="text-xs text-slate-400 hover:text-red-700"
                  >
                    Supprimer
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search + interactive tag filter bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, téléphone, e-mail, ville..."
            className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto">
          {['Tous', ...tags.map((t) => t.name)].map((tagName) => (
            <button
              key={tagName}
              type="button"
              onClick={() => setSelectedTag(tagName)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedTag === tagName
                  ? 'bg-white text-[#0F1F38] shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-[#0F1F38]'
              }`}
            >
              {tagName}
            </button>
          ))}
        </div>
      </div>

      {/* Contacts Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="px-5 py-3.5">Contact</th>
              <th className="px-4 py-3.5">WhatsApp / E-mail</th>
              <th className="px-4 py-3.5">Source</th>
              <th className="px-4 py-3.5">Tags</th>
              <th className="px-4 py-3.5 text-right">Inscription</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                  Aucun contact ne correspond à cette recherche.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-[#0F1F38]">
                      {c.firstName} {c.lastName}
                    </p>
                    {c.city && <p className="text-xs text-slate-500">{c.city}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-xs font-mono text-slate-700 space-y-0.5">
                    {c.phone && <p>{c.phone}</p>}
                    {c.email && <p className="text-slate-500">{c.email}</p>}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">{c.source}</td>
                  <td className="px-4 py-3.5 text-xs text-slate-600">
                    {c.tags.length > 0 ? c.tags.join(' · ') : '—'}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-500 tabular-nums">
                    {new Date(c.createdAt).toLocaleDateString('fr-FR')}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-3">
                      {c.phone && (
                        <a
                          href={buildWhatsAppHref(c.phone, `Bonjour ${c.firstName}, `)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Contacter ${c.firstName} sur WhatsApp`}
                          className="text-emerald-700 hover:text-emerald-800"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteContact(c.id)}
                        aria-label={`Supprimer ${c.firstName}`}
                        className="text-slate-400 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add contact modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">Nouveau contact</h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddContact} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Prénom</span>
                  <input
                    type="text"
                    required
                    value={form.firstName}
                    onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Nom</span>
                  <input
                    type="text"
                    value={form.lastName}
                    onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Téléphone WhatsApp</span>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">E-mail</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
              </div>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Ville</span>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Brazzaville, Pointe-Noire..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">Tags</span>
                <div className="flex flex-wrap gap-2">
                  {tags.map((t) => {
                    const checked = form.tags.includes(t.name);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            tags: checked
                              ? p.tags.filter((x) => x !== t.name)
                              : [...p.tags, t.name],
                          }))
                        }
                        className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                          checked
                            ? 'border-[#EA580C] bg-[#EA580C]/10 text-[#C2410C]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Note interne</span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              {error && <p className="text-xs font-medium text-red-700">{error}</p>}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] disabled:opacity-60"
                >
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
