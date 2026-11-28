"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import type { Exercise, ExerciseCategory } from "@/types";
import { AppBar } from "@/components/ui/AppBar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CATEGORY_META, CATEGORY_ORDER, CategoryChip } from "@/components/ui/CategoryChip";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ExerciseImage } from "@/components/ui/ExerciseImage";
import { PicturePicker, type PictureChange } from "@/components/PicturePicker";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { List } from "@/components/ui/List";
import { ListRow } from "@/components/ui/ListRow";
import { Skeleton, useShowSkeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { Toast } from "@/components/ui/Toast";

type Filter = ExerciseCategory | "all";
type FormState = { name: string; category: ExerciseCategory; description: string };

const usedIn = (n: number) => (n === 0 ? "Not in a set yet" : `Used in ${n} ${n === 1 ? "set" : "sets"}`);

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const showSkeleton = useShowSkeleton(loading);
  const [filter, setFilter] = useState<Filter>("all");

  // Add/edit sheet
  const [editing, setEditing] = useState<Exercise | "new" | null>(null);
  const [form, setForm] = useState<FormState>({ name: "", category: "strength", description: "" });
  const [nameError, setNameError] = useState<string>();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [picture, setPicture] = useState<PictureChange>({ kind: "keep" });

  // Row overflow sheet and delete confirm
  const [menuFor, setMenuFor] = useState<Exercise | null>(null);
  const [deleting, setDeleting] = useState<Exercise | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const dismissToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setExercises(await api.listExercises());
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Couldn't load exercises.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "all" ? exercises : exercises.filter((e) => e.category === filter)),
    [exercises, filter]
  );

  const openNew = () => {
    setForm({ name: "", category: filter === "all" ? "strength" : filter, description: "" });
    setNameError(undefined);
    setSaveError(null);
    setPicture({ kind: "keep" });
    setEditing("new");
  };

  const openEdit = (e: Exercise) => {
    setMenuFor(null);
    setForm({ name: e.name, category: e.category, description: e.description ?? "" });
    setNameError(undefined);
    setSaveError(null);
    setPicture({ kind: "keep" });
    setEditing(e);
  };

  const save = async (ev?: React.FormEvent) => {
    ev?.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setNameError("Give the exercise a name.");
      return;
    }
    let saved: Exercise | null = null;
    const isNew = !(editing && editing !== "new");
    try {
      setSaving(true);
      setSaveError(null);
      if (editing && editing !== "new") {
        saved = await api.updateExercise(editing.id, {
          name,
          category: form.category,
          description: form.description.trim(),
        });
      } else {
        saved = await api.createExercise({
          name,
          category: form.category,
          description: form.description.trim() || undefined,
        });
      }
      saved = await applyPicture(saved, picture);
      const done = saved;
      setExercises((prev) => sortByName([...prev.filter((x) => x.id !== done.id), done]));
      setToast(isNew ? "Exercise added" : "Exercise saved");
      setEditing(null);
    } catch (err) {
      if (saved) {
        // The exercise saved; only the picture failed. Keep the sheet open on the saved exercise.
        const done = saved;
        setExercises((prev) => sortByName([...prev.filter((x) => x.id !== done.id), done]));
        setEditing(done);
        setSaveError(`The exercise is saved, but the picture wasn't. ${err instanceof Error ? err.message : ""}`.trim());
        return;
      }
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("already exists")) setNameError("You already have an exercise with this name.");
      else setSaveError("Couldn't save. Nothing was changed; try again.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      setDeleteBusy(true);
      await api.deleteExercise(deleting.id);
      setExercises((prev) => prev.filter((x) => x.id !== deleting.id));
      setToast("Exercise deleted");
      setDeleting(null);
    } catch {
      setDeleting(null);
      setLoadError("Couldn't delete the exercise. Try again.");
    } finally {
      setDeleteBusy(false);
    }
  };

  const isEmpty = !loading && !loadError && exercises.length === 0;

  return (
    <>
      <AppBar title="Exercises">
        {!isEmpty && <IconButton icon="plus" variant="primary" aria-label="Add exercise" onClick={openNew} iconSize={22} />}
      </AppBar>

      <div className="flex flex-col gap-3 px-4 pb-4">
        {loadError && <ErrorBanner title="Something went wrong" body={loadError} onRetry={load} />}

        {loading && (
          <div aria-busy="true" aria-label="Loading exercises">
            {showSkeleton && (
              <List>
                {[0, 1, 2].map((i) => (
                  <li key={i} className="flex items-center gap-3 min-h-tap-session py-2 pr-2 pl-4 border-t-hairline border-border first:border-t-0">
                    <Skeleton className="size-tap-min" radius="md" />
                    <span className="flex-1 flex flex-col gap-2">
                      <Skeleton className="h-4 w-1/2" />
                      <Skeleton className="h-3 w-1/3" />
                    </span>
                  </li>
                ))}
              </List>
            )}
          </div>
        )}

        {isEmpty && (
          <div className="mt-8">
            <EmptyState
              icon="strength"
              title="No exercises yet"
              body="Add the moves you do. You'll build sets from them."
              action={
                <Button icon="plus" onClick={openNew}>
                  Add exercise
                </Button>
              }
            />
          </div>
        )}

        {!loading && exercises.length > 0 && (
          <>
            <div role="group" aria-label="Filter by category" className="flex gap-2 -mx-4 px-4 pb-1 overflow-x-auto scrollbar-none md:flex-wrap md:mx-0 md:px-0 md:overflow-visible">
              <CategoryChip form="filter" label="All" pressed={filter === "all"} onClick={() => setFilter("all")} />
              {CATEGORY_ORDER.map((c) => (
                <CategoryChip key={c} form="filter" category={c} pressed={filter === c} onClick={() => setFilter(c)} />
              ))}
            </div>

            {visible.length === 0 ? (
              <p className="py-8 text-center text-ink-muted">No {CATEGORY_META[filter as ExerciseCategory]?.label.toLowerCase()} exercises yet.</p>
            ) : (
              <List label="Exercises">
                {visible.map((e) => (
                  <ListRow
                    key={e.id}
                    lead={<ExerciseImage srcs={e.images.map(api.mediaUrl.bind(api))} alt="" category={e.category} />}
                    title={e.name}
                    subtitle={usedIn(e.set_count)}
                    onPress={() => openEdit(e)}
                    pressLabel={`Edit ${e.name}`}
                    actions={<IconButton icon="more" aria-label={`More for ${e.name}`} onClick={() => setMenuFor(e)} />}
                  />
                ))}
              </List>
            )}
          </>
        )}
      </div>

      {/* Add / edit sheet */}
      <BottomSheet
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "New exercise" : "Edit exercise"}
        actions={
          <Button block loading={saving} onClick={() => save()}>
            Save exercise
          </Button>
        }
      >
        <form onSubmit={save} className="flex flex-col gap-4" noValidate>
          {saveError && <ErrorBanner title="Not saved" body={saveError} />}
          <Input
            label="Name"
            value={form.name}
            maxLength={200}
            placeholder="Push-ups"
            error={nameError}
            data-autofocus
            onChange={(e) => {
              setForm({ ...form, name: e.target.value });
              setNameError(undefined);
            }}
          />
          <div className="flex flex-col gap-1">
            <span id="cat-label" className="text-label text-ink">
              Category
            </span>
            <div role="radiogroup" aria-labelledby="cat-label" className="flex flex-wrap gap-2">
              {CATEGORY_ORDER.map((c) => (
                <CategoryChip
                  key={c}
                  form="filter"
                  role="radio"
                  category={c}
                  pressed={form.category === c}
                  onClick={() => setForm({ ...form, category: c })}
                />
              ))}
            </div>
          </div>
          <PicturePicker
            current={editing && editing !== "new" ? editing.images.map(api.mediaUrl.bind(api)) : []}
            change={picture}
            onChange={setPicture}
            exerciseName={form.name}
          />
          <Textarea
            label="Description (optional)"
            value={form.description}
            placeholder="Cues, equipment…"
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          {/* lets Enter in the name field submit */}
          <button type="submit" hidden aria-hidden tabIndex={-1} />
        </form>
      </BottomSheet>

      {/* Row overflow */}
      <BottomSheet open={menuFor !== null} onClose={() => setMenuFor(null)} title={menuFor?.name ?? ""}>
        <div className="flex flex-col gap-2">
          <Button variant="ghost" icon="edit" block align="start" onClick={() => menuFor && openEdit(menuFor)}>
            Edit
          </Button>
          <Button
            variant="ghost"
            icon="delete"
            block
            className="justify-start"
            onClick={() => {
              setDeleting(menuFor);
              setMenuFor(null);
            }}
          >
            Delete
          </Button>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? "exercise"}?`}
        body={
          deleting && deleting.set_count > 0
            ? `It will also be removed from ${usedIn(deleting.set_count).replace("Used in ", "")}. Your logged workouts stay.`
            : "It isn't in any set. Your logged workouts stay."
        }
        confirmLabel="Delete exercise"
        cancelLabel="Keep it"
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />

      <Toast message={toast} onDismiss={dismissToast} />
    </>
  );
}

async function applyPicture(ex: Exercise, change: PictureChange): Promise<Exercise> {
  switch (change.kind) {
    case "library":
      return api.setLibraryImage(ex.id, change.id);
    case "upload":
      return api.uploadExerciseImage(ex.id, change.blob, change.filename);
    case "remove":
      return ex.images.length > 0 ? api.removeExerciseImage(ex.id) : ex;
    default:
      return ex;
  }
}

function sortByName(list: Exercise[]): Exercise[] {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}
