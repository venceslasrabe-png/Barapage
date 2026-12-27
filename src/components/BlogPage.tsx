import React, { useState } from 'react';
import { Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import { BlogPost, DEFAULT_IMAGES } from '../shared/types';
import { uploadDesktopMedia } from '../shared/mediaUpload';
import { SafeImage } from './SafeImage';

interface BlogPageProps {
  posts: BlogPost[];
  onChange: (posts: BlogPost[]) => void;
}

export function BlogPage({ posts, onChange }: BlogPageProps) {
  const [editing, setEditing] = useState<BlogPost | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [reading, setReading] = useState<BlogPost | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'Vente & PME',
    excerpt: '',
    content: '',
    coverUrl: DEFAULT_IMAGES.pme as string,
    status: 'brouillon' as 'brouillon' | 'publie',
  });

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    setCoverError('');
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      setForm((p) => ({ ...p, coverUrl: uploaded.url }));
    } catch (err) {
      setCoverError(err instanceof Error ? err.message : 'Impossible d’importer l’image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const openEditor = (post?: BlogPost) => {
    if (post) {
      setEditing(post);
      setForm({
        title: post.title,
        category: post.category,
        excerpt: post.excerpt,
        content: post.content,
        coverUrl: post.coverUrl,
        status: post.status,
      });
    } else {
      setEditing(null);
      setForm({
        title: '',
        category: 'Vente & PME',
        excerpt: '',
        content: '',
        coverUrl: DEFAULT_IMAGES.pme,
        status: 'brouillon',
      });
    }
    setShowNew(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editing) {
      const res = await fetch(`/api/blog/${editing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.post) {
        onChange(posts.map((p) => (p.id === editing.id ? (data.post as BlogPost) : p)));
        setShowNew(false);
      }
    } else {
      const res = await fetch('/api/blog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok && data.post) {
        onChange([data.post as BlogPost, ...posts]);
        setShowNew(false);
      }
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/blog/${id}`, { method: 'DELETE' });
    if (res.ok) onChange(posts.filter((p) => p.id !== id));
  };

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Blog
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Publiez des articles utiles pour attirer vos prospects francophones vers vos tunnels de vente.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openEditor()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nouvel article</span>
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500">
          Aucun article publié pour le moment.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article key={post.id} className="flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <SafeImage
                  src={post.coverUrl}
                  alt={post.title}
                  className="h-full w-full object-cover"
                  fallbackLabel={post.category}
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-slate-500">
                  {post.category} ·{' '}
                  <span className={post.status === 'publie' ? 'text-emerald-700 font-medium' : 'text-slate-400'}>
                    {post.status === 'publie' ? 'Publié' : 'Brouillon'}
                  </span>
                </p>
                <h2 className="mt-1.5 font-display text-base font-bold text-[#0F1F38] leading-snug">
                  {post.title}
                </h2>
                <p className="mt-2 flex-1 text-xs text-slate-600 leading-relaxed">{post.excerpt}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setReading(post)}
                      className="font-semibold text-[#C2410C] hover:text-[#9A3412]"
                    >
                      Lire
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditor(post)}
                      className="font-medium text-slate-700 hover:text-[#0F1F38]"
                    >
                      Modifier
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(post.id)}
                    aria-label={`Supprimer ${post.title}`}
                    className="text-slate-400 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/50 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">
                {editing ? 'Modifier l’article' : 'Nouvel article'}
              </h2>
              <button type="button" onClick={() => setShowNew(false)} className="text-slate-400 hover:text-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3.5">
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Titre</span>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Catégorie</span>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Statut</span>
                  <select
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as 'brouillon' | 'publie' }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="brouillon">Brouillon</option>
                    <option value="publie">Publié</option>
                  </select>
                </label>
              </div>
              <div className="space-y-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                  {uploadingCover ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  <span>Importer une image de couverture</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCover}
                    disabled={uploadingCover}
                    className="sr-only"
                  />
                </label>
                {coverError && <p className="text-xs text-red-700">{coverError}</p>}
              </div>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Résumé</span>
                <input
                  type="text"
                  value={form.excerpt}
                  onChange={(e) => setForm((p) => ({ ...p, excerpt: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Contenu de l’article</span>
                <textarea
                  rows={8}
                  value={form.content}
                  onChange={(e) => setForm((p) => ({ ...p, content: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm leading-relaxed"
                />
              </label>
              <div className="flex items-center gap-3 pt-1">
                <button type="button" onClick={() => setShowNew(false)} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700">
                  Annuler
                </button>
                <button type="submit" className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C]">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {reading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/55 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <span className="text-xs font-medium text-slate-500">
                {reading.category} · {reading.author}
              </span>
              <button type="button" onClick={() => setReading(null)} className="text-slate-400 hover:text-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#0F1F38]">{reading.title}</h2>
              <div className="aspect-[16/9] overflow-hidden rounded-lg bg-slate-100">
                <SafeImage src={reading.coverUrl} alt={reading.title} className="h-full w-full object-cover" fallbackLabel={reading.title} />
              </div>
              <div className="space-y-3 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {reading.content}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
