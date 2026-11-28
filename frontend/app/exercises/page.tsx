"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import type { Exercise, ExerciseCategory } from "@/types";

const CATEGORIES: { value: ExerciseCategory; label: string; emoji: string; badge: string }[] = [
  { value: "strength", label: "Strength", emoji: "🏋️", badge: "bg-red-100 text-red-800" },
  { value: "cardio", label: "Cardio", emoji: "🏃", badge: "bg-orange-100 text-orange-800" },
  { value: "flexibility", label: "Flexibility", emoji: "🧘", badge: "bg-green-100 text-green-800" },
  { value: "sports", label: "Sports", emoji: "⚽", badge: "bg-blue-100 text-blue-800" },
  { value: "other", label: "Other", emoji: "✨", badge: "bg-gray-100 text-gray-800" },
];

const categoryInfo = (c: ExerciseCategory) => CATEGORIES.find((x) => x.value === c) ?? CATEGORIES[4];

type FormState = { name: string; category: ExerciseCategory; description: string };
const EMPTY_FORM: FormState = { name: "", category: "strength", description: "" };

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filter, setFilter] = useState<ExerciseCategory | "all">("all");
  const [search, setSearch] = useState("");

  // Form: editingId === null + formOpen => creating; otherwise editing that id
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      setLoading(true);
      setExercises(await api.listExercises());
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load exercises");
    } finally {
      setLoading(false);
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: exercises.length };
    for (const e of exercises) c[e.category] = (c[e.category] ?? 0) + 1;
    return c;
  }, [exercises]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exercises.filter(
      (e) =>
        (filter === "all" || e.category === filter) &&
        (!q || e.name.toLowerCase().includes(q) || e.description?.toLowerCase().includes(q))
    );
  }, [exercises, filter, search]);

  // Group by category (in CATEGORIES order) when showing all
  const groups = useMemo(() => {
    const cats = filter === "all" ? CATEGORIES : CATEGORIES.filter((c) => c.value === filter);
    return cats
      .map((c) => ({ ...c, items: visible.filter((e) => e.category === c.value) }))
      .filter((g) => g.items.length > 0);
  }, [visible, filter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: filter === "all" ? "strength" : filter });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (e: Exercise) => {
    setEditingId(e.id);
    setForm({ name: e.name, category: e.category, description: e.description ?? "" });
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setFormError("Name is required");
      return;
    }
    const payload = {
      name,
      category: form.category,
      description: form.description.trim() || undefined,
    };
    try {
      setSaving(true);
      if (editingId) {
        const updated = await api.updateExercise(editingId, {
          ...payload,
          // send empty string explicitly so clearing the description works
          description: form.description.trim(),
        });
        setExercises((prev) => sortByName(prev.map((e) => (e.id === updated.id ? updated : e))));
      } else {
        const created = await api.createExercise(payload);
        setExercises((prev) => sortByName([...prev, created]));
      }
      closeForm();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (e: Exercise) => {
    if (
      !confirm(
        `Delete "${e.name}"?\n\nIt will also be removed from every set that uses it. This can't be undone.`
      )
    )
      return;
    try {
      await api.deleteExercise(e.id);
      setExercises((prev) => prev.filter((x) => x.id !== e.id));
      if (editingId === e.id) closeForm();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-800">Error: {loadError}</p>
        <button onClick={loadExercises} className="mt-2 text-red-600 hover:text-red-800 underline">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg shadow p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">💪 Exercises</h1>
          <p className="text-gray-600 mt-1">Your exercise library, used to build sets</p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium"
        >
          + Add Exercise
        </button>
      </div>

      {/* Add / edit form */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-4 border-2 border-blue-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {editingId ? "Edit Exercise" : "New Exercise"}
          </h2>

          <div>
            <label htmlFor="ex-name" className="block text-sm font-medium text-gray-700 mb-1">
              Name
            </label>
            <input
              id="ex-name"
              autoFocus
              value={form.name}
              maxLength={200}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Push-up"
              className="w-full border border-gray-300 rounded px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <span className="block text-sm font-medium text-gray-700 mb-1">Category</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.value}
                  onClick={() => setForm({ ...form, category: c.value })}
                  className={`px-3 py-1.5 rounded-full text-sm border ${
                    form.category === c.value
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-gray-700 border-gray-300 hover:border-blue-400"
                  }`}
                >
                  {c.emoji} {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ex-desc" className="block text-sm font-medium text-gray-700 mb-1">
              Description <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="ex-desc"
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Form cues, equipment, etc."
              className="w-full border border-gray-300 rounded px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Save Changes" : "Add Exercise"}
            </button>
            <button
              type="button"
              onClick={closeForm}
              className="px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 space-y-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search exercises..."
          className="w-full border border-gray-300 rounded px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex flex-wrap gap-2">
          {[{ value: "all" as const, label: "All", emoji: "" }, ...CATEGORIES].map((c) => (
            <button
              key={c.value}
              onClick={() => setFilter(c.value)}
              className={`px-3 py-1.5 rounded-full text-sm ${
                filter === c.value ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {c.emoji} {c.label} <span className="opacity-60">({counts[c.value] ?? 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      {exercises.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-10 text-center">
          <div className="text-5xl mb-3">🏋️</div>
          <p className="text-gray-700 font-medium">No exercises yet</p>
          <p className="text-gray-500 text-sm mt-1">Add your first exercise to start building sets.</p>
          {!formOpen && (
            <button
              onClick={openCreate}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              + Add Exercise
            </button>
          )}
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-gray-500">
          No exercises match your filter.
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.value} className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">
              {g.emoji} {g.label} <span className="text-gray-400 font-normal text-sm">({g.items.length})</span>
            </h2>
            <ul className="divide-y">
              {g.items.map((e) => (
                <li key={e.id} className="py-3 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-gray-900">{e.name}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${categoryInfo(e.category).badge}`}>
                        {categoryInfo(e.category).label}
                      </span>
                    </div>
                    {e.description && (
                      <p className="text-sm text-gray-600 mt-1 whitespace-pre-line break-words">{e.description}</p>
                    )}
                  </div>
                  <div className="flex gap-3 shrink-0 text-sm">
                    <button onClick={() => openEdit(e)} className="text-blue-600 hover:text-blue-800">
                      Edit
                    </button>
                    <button onClick={() => handleDelete(e)} className="text-red-600 hover:text-red-800">
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function sortByName(list: Exercise[]): Exercise[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}
