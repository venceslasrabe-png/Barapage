import React, { useState } from 'react';
import { Camera, Eye, Loader2, Pencil, Plus, Trash2, Upload, Video, X } from 'lucide-react';
import {
  COURSE_AVATAR_LIBRARY,
  CourseItem,
  CourseModule,
  DEFAULT_COURSE_AVATAR_URL,
  DEFAULT_IMAGES,
  IMAGE_LIBRARY,
} from '../shared/types';
import { uploadDesktopMedia } from '../shared/mediaUpload';
import { SafeImage } from './SafeImage';

interface CoursesPageProps {
  courses: CourseItem[];
  onChange: (courses: CourseItem[]) => void;
}

interface CourseFormState {
  title: string;
  subtitle: string;
  instructorName: string;
  instructorAvatarUrl: string;
  coverUrl: string;
  priceAmount: string;
  currency: 'XAF' | 'EUR';
}

const EMPTY_FORM: CourseFormState = {
  title: '',
  subtitle: '',
  instructorName: '',
  instructorAvatarUrl: DEFAULT_COURSE_AVATAR_URL,
  coverUrl: DEFAULT_IMAGES.formateur,
  priceAmount: '25000',
  currency: 'XAF',
};

export function CoursesPage({ courses, onChange }: CoursesPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>(courses[0]?.id || null);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState<CourseFormState>(EMPTY_FORM);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingHeaderAvatar, setUploadingHeaderAvatar] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [addingLessonFor, setAddingLessonFor] = useState<string | null>(null);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [previewLessonVideo, setPreviewLessonVideo] = useState<{
    title: string;
    url?: string;
    summary: string;
  } | null>(null);

  const [lessonForm, setLessonForm] = useState({
    title: '',
    duration: '10 min',
    summary: '',
    videoUrl: '',
  });

  const selected = courses.find((c) => c.id === selectedId) || courses[0] || null;

  const getAvatarUrl = (course: CourseItem) =>
    course.instructorAvatarUrl?.trim() || DEFAULT_COURSE_AVATAR_URL;

  const saveCourse = async (updated: CourseItem) => {
    const res = await fetch(`/api/courses/${updated.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    const data = await res.json();
    if (res.ok && data.course) {
      onChange(courses.map((c) => (c.id === updated.id ? (data.course as CourseItem) : c)));
    }
  };

  const openCreateModal = () => {
    setEditingCourseId(null);
    setCourseForm(EMPTY_FORM);
    setMediaError(null);
    setShowCourseModal(true);
  };

  const openEditModal = (course: CourseItem) => {
    setEditingCourseId(course.id);
    setCourseForm({
      title: course.title,
      subtitle: course.subtitle,
      instructorName: course.instructorName,
      instructorAvatarUrl: getAvatarUrl(course),
      coverUrl: course.coverUrl || DEFAULT_IMAGES.formateur,
      priceAmount: String(course.priceAmount ?? 0),
      currency: course.currency,
    });
    setMediaError(null);
    setShowCourseModal(true);
  };

  const handleUploadFormAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAvatar(true);
    setMediaError(null);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      setCourseForm((p) => ({ ...p, instructorAvatarUrl: uploaded.url }));
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Import de la photo de profil impossible.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleUploadFormCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingCover(true);
    setMediaError(null);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      setCourseForm((p) => ({ ...p, coverUrl: uploaded.url }));
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Import de la couverture impossible.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleQuickHeaderAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selected) return;
    setUploadingHeaderAvatar(true);
    setMediaError(null);
    try {
      const uploaded = await uploadDesktopMedia(file, 'image');
      await saveCourse({ ...selected, instructorAvatarUrl: uploaded.url });
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Impossible d’importer la photo de profil.'
      );
    } finally {
      setUploadingHeaderAvatar(false);
    }
  };

  const handleSubmitCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCourseId) {
      const existing = courses.find((c) => c.id === editingCourseId);
      if (!existing) return;
      await saveCourse({
        ...existing,
        title: courseForm.title.trim(),
        subtitle: courseForm.subtitle.trim(),
        instructorName: courseForm.instructorName.trim() || 'Formateur Bara Page',
        instructorAvatarUrl: courseForm.instructorAvatarUrl || DEFAULT_COURSE_AVATAR_URL,
        coverUrl: courseForm.coverUrl || DEFAULT_IMAGES.formateur,
        priceAmount: Math.max(0, Number(courseForm.priceAmount) || 0),
        currency: courseForm.currency,
      });
      setShowCourseModal(false);
      setEditingCourseId(null);
      return;
    }

    const res = await fetch('/api/courses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...courseForm,
        priceAmount: Number(courseForm.priceAmount) || 0,
        instructorAvatarUrl: courseForm.instructorAvatarUrl || DEFAULT_COURSE_AVATAR_URL,
        coverUrl: courseForm.coverUrl || DEFAULT_IMAGES.formateur,
        modules: [],
      }),
    });
    const data = await res.json();
    if (res.ok && data.course) {
      const next = [data.course as CourseItem, ...courses];
      onChange(next);
      setSelectedId(data.course.id);
      setCourseForm(EMPTY_FORM);
      setShowCourseModal(false);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    const res = await fetch(`/api/courses/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const next = courses.filter((c) => c.id !== id);
      onChange(next);
      setSelectedId(next[0]?.id || null);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newModuleTitle.trim()) return;
    const nextMod: CourseModule = {
      id: `mod-${Date.now()}`,
      title: newModuleTitle.trim(),
      lessons: [],
    };
    await saveCourse({ ...selected, modules: [...selected.modules, nextMod] });
    setNewModuleTitle('');
  };

  const handleUploadLessonVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingVideo(true);
    try {
      const uploaded = await uploadDesktopMedia(file, 'video');
      setLessonForm((p) => ({ ...p, videoUrl: uploaded.url }));
    } catch {
      // ignore invalid file
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleAddLesson = async (e: React.FormEvent, moduleId: string) => {
    e.preventDefault();
    if (!selected || !lessonForm.title.trim()) return;
    const nextModules = selected.modules.map((m) =>
      m.id === moduleId
        ? {
            ...m,
            lessons: [
              ...m.lessons,
              {
                id: `les-${Date.now()}`,
                title: lessonForm.title.trim(),
                duration: lessonForm.duration.trim() || '10 min',
                summary: lessonForm.summary.trim(),
                videoUrl: lessonForm.videoUrl.trim() || undefined,
              },
            ],
          }
        : m
    );
    await saveCourse({ ...selected, modules: nextModules });
    setLessonForm({ title: '', duration: '10 min', summary: '', videoUrl: '' });
    setAddingLessonFor(null);
  };

  const totalLessons = (c: CourseItem) => c.modules.reduce((acc, m) => acc + m.lessons.length, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F1F38]">
            Formations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Hébergez vos modules, leçons vidéo et associez une photo de profil à chaque formation.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Nouvelle formation</span>
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center space-y-3">
          <p className="text-sm text-slate-600">Aucune formation créée pour le moment.</p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Créer ma première formation</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Course list */}
          <div className="lg:col-span-4 space-y-3">
            {courses.map((c) => {
              const active = selected?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedId(c.id)}
                  className={`w-full rounded-xl border bg-white p-4 text-left transition-colors ${
                    active
                      ? 'border-[#EA580C] ring-1 ring-[#EA580C]/25'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="aspect-[16/9] overflow-hidden rounded-lg bg-slate-100 mb-3">
                    <SafeImage
                      src={c.coverUrl}
                      alt={c.title}
                      className="h-full w-full object-cover"
                      fallbackLabel={c.title}
                    />
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-full overflow-hidden border border-slate-200 bg-slate-100 shrink-0 mt-0.5">
                      <SafeImage
                        src={getAvatarUrl(c)}
                        alt={`Photo de profil de ${c.instructorName || c.title}`}
                        className="h-full w-full object-cover object-top"
                        fallbackLabel={c.instructorName || c.title}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-[#0F1F38] leading-snug">
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-slate-600 truncate">
                        {c.instructorName || 'Formateur Bara Page'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 tabular-nums">
                        {c.modules.length} modules · {totalLessons(c)} leçons · {c.studentsCount}{' '}
                        élèves ·{' '}
                        <span
                          className={
                            c.status === 'publie' ? 'text-emerald-700 font-medium' : 'text-slate-400'
                          }
                        >
                          {c.status === 'publie' ? 'Publié' : 'Brouillon'}
                        </span>
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected course curriculum editor */}
          {selected && (
            <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="relative group shrink-0">
                    <div className="h-14 w-14 rounded-full overflow-hidden border border-slate-200 bg-slate-100">
                      <SafeImage
                        src={getAvatarUrl(selected)}
                        alt={`Photo de profil — ${selected.instructorName}`}
                        className="h-full w-full object-cover object-top"
                        fallbackLabel={selected.instructorName}
                      />
                    </div>
                    <label
                      title="Changer la photo de profil depuis le bureau"
                      className="absolute -bottom-1 -right-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white bg-[#0F1F38] text-white shadow-sm hover:bg-[#EA580C] transition-colors"
                    >
                      {uploadingHeaderAvatar ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Camera className="h-3 w-3" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleQuickHeaderAvatarUpload}
                        disabled={uploadingHeaderAvatar}
                        className="sr-only"
                      />
                    </label>
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-bold text-[#0F1F38] leading-snug">
                      {selected.title}
                    </h2>
                    {selected.subtitle && (
                      <p className="mt-1 text-sm text-slate-600">{selected.subtitle}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {selected.priceAmount.toLocaleString('fr-FR')} {selected.currency} · Formateur :{' '}
                        {selected.instructorName}
                      </p>
                      <label className="cursor-pointer text-xs font-semibold text-[#C2410C] hover:text-[#9A3412] whitespace-nowrap">
                        {uploadingHeaderAvatar ? 'Import…' : 'Changer la photo'}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQuickHeaderAvatarUpload}
                          disabled={uploadingHeaderAvatar}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditModal(selected)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-[#0F1F38] hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Modifier</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      saveCourse({
                        ...selected,
                        status: selected.status === 'publie' ? 'brouillon' : 'publie',
                      })
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {selected.status === 'publie' ? 'Brouillon' : 'Publier'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCourse(selected.id)}
                    aria-label="Supprimer la formation"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {mediaError && !showCourseModal && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {mediaError}
                </p>
              )}

              {/* Modules */}
              <div className="space-y-5">
                {selected.modules.map((mod) => (
                  <div key={mod.id} className="space-y-2 border-b border-slate-100 pb-5 last:border-b-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#0F1F38]">{mod.title}</h3>
                      <button
                        type="button"
                        onClick={() => setAddingLessonFor(addingLessonFor === mod.id ? null : mod.id)}
                        className="text-xs font-semibold text-[#C2410C] hover:text-[#9A3412] whitespace-nowrap"
                      >
                        + Ajouter une leçon
                      </button>
                    </div>

                    {mod.lessons.length === 0 ? (
                      <p className="text-xs text-slate-400">Aucune leçon dans ce module.</p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {mod.lessons.map((les, idx) => (
                          <div key={les.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                            <div className="min-w-0">
                              <p className="font-medium text-slate-800">
                                0{idx + 1}. {les.title}
                              </p>
                              <p className="text-xs text-slate-500">
                                {les.duration}
                                {les.videoUrl ? ' · Vidéo importée' : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewLessonVideo({
                                  title: les.title,
                                  url: les.videoUrl,
                                  summary: les.summary,
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0F1F38] shrink-0"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Aperçu</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {addingLessonFor === mod.id && (
                      <form
                        onSubmit={(e) => handleAddLesson(e, mod.id)}
                        className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            required
                            value={lessonForm.title}
                            onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                            placeholder="Titre de la leçon"
                            className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
                          />
                          <input
                            type="text"
                            value={lessonForm.duration}
                            onChange={(e) => setLessonForm((p) => ({ ...p, duration: e.target.value }))}
                            placeholder="Durée (ex. 12 min)"
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={lessonForm.summary}
                          onChange={(e) => setLessonForm((p) => ({ ...p, summary: e.target.value }))}
                          placeholder="Résumé court de la leçon"
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100">
                            {uploadingVideo ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Upload className="h-3.5 w-3.5" />
                            )}
                            <span>
                              {lessonForm.videoUrl ? 'Remplacer la vidéo' : 'Importer une vidéo (bureau)'}
                            </span>
                            <input
                              type="file"
                              accept="video/mp4,video/webm,video/quicktime,video/x-m4v"
                              onChange={handleUploadLessonVideo}
                              disabled={uploadingVideo}
                              className="sr-only"
                            />
                          </label>
                          {lessonForm.videoUrl && (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-700">
                              <Video className="h-3.5 w-3.5" /> Vidéo prête
                            </span>
                          )}
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingLessonFor(null)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                          >
                            Annuler
                          </button>
                          <button
                            type="submit"
                            className="rounded-lg bg-[#EA580C] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C]"
                          >
                            Enregistrer la leçon
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                ))}

                <form onSubmit={handleAddModule} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newModuleTitle}
                    onChange={(e) => setNewModuleTitle(e.target.value)}
                    placeholder="Ex. Module 3 — Fidéliser vos clients sur WhatsApp"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-[#EA580C] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#0F1F38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#162C4E] whitespace-nowrap"
                  >
                    Ajouter module
                  </button>
                </form>
              </div>
            </section>
          )}
        </div>
      )}

      {showCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/55 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#0F1F38]">
                {editingCourseId ? 'Modifier la formation' : 'Nouvelle formation'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCourseModal(false)}
                className="text-slate-400 hover:text-[#0F1F38]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitCourse} className="space-y-4">
              {/* Photo de profil (formateur / formation) */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-3">
                <div className="flex items-center gap-3.5">
                  <div className="h-14 w-14 rounded-full overflow-hidden border border-slate-200 bg-white shrink-0">
                    <SafeImage
                      src={courseForm.instructorAvatarUrl}
                      alt="Photo de profil de la formation"
                      className="h-full w-full object-cover object-top"
                      fallbackLabel={courseForm.instructorName || 'Formateur'}
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-semibold text-[#0F1F38]">
                      Photo de profil de la formation
                    </p>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F1F38] hover:bg-slate-100">
                      {uploadingAvatar ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      <span>Importer depuis le bureau</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadFormAvatar}
                        disabled={uploadingAvatar}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-500">Portraits prêts :</span>
                  {COURSE_AVATAR_LIBRARY.map((item) => {
                    const active = courseForm.instructorAvatarUrl === item.url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setCourseForm((p) => ({ ...p, instructorAvatarUrl: item.url }))
                        }
                        title={item.label}
                        className={`h-9 w-9 overflow-hidden rounded-full border-2 transition-all ${
                          active
                            ? 'border-[#EA580C] ring-2 ring-[#EA580C]/25'
                            : 'border-white hover:border-slate-300'
                        }`}
                      >
                        <SafeImage
                          src={item.url}
                          alt={item.label}
                          className="h-full w-full object-cover object-top"
                          fallbackLabel={item.label}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Photo de couverture */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700">Photo de couverture</span>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#C2410C] hover:text-[#9A3412]">
                    {uploadingCover ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Upload className="h-3 w-3" />
                    )}
                    <span>Importer</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadFormCover}
                      disabled={uploadingCover}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {IMAGE_LIBRARY.slice(0, 5).map((img) => {
                    const active = courseForm.coverUrl === img.url;
                    return (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setCourseForm((p) => ({ ...p, coverUrl: img.url }))}
                        className={`aspect-[16/10] overflow-hidden rounded-md border-2 transition-all ${
                          active ? 'border-[#EA580C] ring-1 ring-[#EA580C]/30' : 'border-slate-200'
                        }`}
                        title={img.label}
                      >
                        <SafeImage
                          src={img.url}
                          alt={img.label}
                          className="h-full w-full object-cover"
                          fallbackLabel={img.label}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {mediaError && <p className="text-xs text-red-700">{mediaError}</p>}

              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Titre</span>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-medium text-slate-700 mb-1">Sous-titre</span>
                <input
                  type="text"
                  value={courseForm.subtitle}
                  onChange={(e) => setCourseForm((p) => ({ ...p, subtitle: e.target.value }))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">Formateur</span>
                  <input
                    type="text"
                    value={courseForm.instructorName}
                    onChange={(e) => setCourseForm((p) => ({ ...p, instructorName: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1">
                    Prix ({courseForm.currency === 'XAF' ? 'FCFA' : 'EUR'})
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={courseForm.priceAmount}
                    onChange={(e) => setCourseForm((p) => ({ ...p, priceAmount: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:border-[#EA580C] focus:outline-none"
                  />
                </label>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCourseModal(false)}
                  className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 rounded-lg bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#C2410C] transition-colors"
                >
                  {editingCourseId ? 'Enregistrer' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewLessonVideo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/60 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#0F1F38]">
                {previewLessonVideo.title}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewLessonVideo(null)}
                className="text-slate-400 hover:text-[#0F1F38]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {previewLessonVideo.url ? (
              <div className="overflow-hidden rounded-lg bg-[#0F1F38] aspect-video">
                <video
                  src={previewLessonVideo.url}
                  controls
                  playsInline
                  className="h-full w-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
                Aucune vidéo jointe à cette leçon pour le moment.
              </div>
            )}
            <p className="text-sm text-slate-600 leading-relaxed">{previewLessonVideo.summary}</p>
          </div>
        </div>
      )}
    </main>
  );
}
