"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import type { Exercise, ExerciseType, SetExerciseCreate } from "@/types";
import { AppBar } from "@/components/ui/AppBar";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CATEGORY_META } from "@/components/ui/CategoryChip";
import { ExerciseImage } from "@/components/ui/ExerciseImage";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { IconButton } from "@/components/ui/IconButton";
import { Input } from "@/components/ui/Input";
import { List } from "@/components/ui/List";
import { ListRow } from "@/components/ui/ListRow";
import { NumberStepper } from "@/components/ui/NumberStepper";
import { ReorderHandle, useReorder } from "@/components/ui/ReorderHandle";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Skeleton, useShowSkeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { Toast } from "@/components/ui/Toast";

type Row = {
  uid: string;
  exercise: Exercise;
  type: ExerciseType;
  reps: number;
  sets: number;
  duration: number;
  rest: number; // between sets (reps)
  restAfter: number; // before the next exercise
  notes: string;
  showNotes: boolean;
};

const TYPE_OPTIONS = [
  { value: "reps" as const, label: "Reps", icon: "check" as const },
  { value: "time" as const, label: "Time", icon: "timer" as const },
];

let uidCounter = 0;
const uid = () => `row-${++uidCounter}`;

const newRow = (exercise: Exercise): Row => ({
  uid: uid(),
  exercise,
  type: "reps",
  reps: 10,
  sets: 3,
  duration: 30,
  rest: 60,
  restAfter: 60,
  notes: "",
  showNotes: false,
});

function toPayload(rows: Row[]): SetExerciseCreate[] {
  return rows.map((r, order) => ({
    exercise_id: r.exercise.id,
    order,
    type: r.type,
    reps: r.type === "reps" ? r.reps : null,
    sets: r.type === "reps" ? r.sets : null,
    duration_seconds: r.type === "time" ? r.duration : null,
    rest_seconds: r.type === "reps" ? r.rest : null,
    rest_after_seconds: r.restAfter,
    notes: r.notes.trim() || undefined,
  }));
}

/** The set builder: name, ordered exercise cards, Save in the app bar. `setId` absent = new set. */
export function SetEditor({ setId }: { setId?: string }) {
  const router = useRouter();
  const isNew = !setId;

  const [library, setLibrary] = useState<Exercise[]>([]);
  const [name, setName] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const showSkeleton = useShowSkeleton(loading);

  const [nameError, setNameError] = useState<string>();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const dismissToast = useCallback(() => setToast(null), []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [lib, set] = await Promise.all([api.listExercises(), setId ? api.getSet(setId) : Promise.resolve(null)]);
      setLibrary(lib);
      if (set) {
        setName(set.name);
        setRows(
          set.exercises.map((e) => ({
            uid: uid(),
            exercise: e.exercise,
            type: e.type,
            reps: e.reps ?? 10,
            sets: e.sets ?? 3,
            duration: e.duration_seconds ?? 30,
            rest: e.rest_seconds ?? 60,
            restAfter: e.rest_after_seconds ?? 60,
            notes: e.notes ?? "",
            showNotes: Boolean(e.notes),
          }))
        );
      }
      setLoadError(null);
    } catch {
      setLoadError(setId ? "Couldn't load this set. Nothing was lost; try again." : "Couldn't load your exercises. Try again.");
    } finally {
      setLoading(false);
    }
  }, [setId]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const move = useCallback((from: number, to: number) => {
    setRows((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }, []);
  const reorder = useReorder(rows.length, move);

  const remove = (i: number) => {
    const removed = rows[i];
    setRows((prev) => prev.filter((_, j) => j !== i));
    setToast({
      message: `${removed.exercise.name} removed`,
      undo: () => {
        setRows((prev) => {
          const next = [...prev];
          next.splice(Math.min(i, next.length), 0, removed);
          return next;
        });
        setToast(null);
      },
    });
  };

  const addExercise = (e: Exercise) => {
    setRows((prev) => [...prev, newRow(e)]);
    setPickerOpen(false);
  };

  const canSave = name.trim().length > 0 && rows.length > 0;

  const save = async () => {
    if (!canSave) return;
    try {
      setSaving(true);
      setSaveError(null);
      const body = { name: name.trim(), exercises: toPayload(rows) };
      if (setId) await api.updateSet(setId, body);
      else await api.createSet(body);
      router.push("/sets");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("already exists")) setNameError("You already have a set with this name.");
      else setSaveError("Couldn't save. Your changes are still here; try again.");
    } finally {
      setSaving(false);
    }
  };

  const deleteSet = async () => {
    if (!setId) return;
    try {
      setDeleting(true);
      await api.deleteSet(setId);
      router.push("/sets");
    } catch {
      setConfirmDelete(false);
      setSaveError("Couldn't delete the set. Try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <AppBar title={isNew ? "New set" : "Edit set"} back={{ href: "/sets", label: "Back to sets" }}>
        <Button size="sm" onClick={save} disabled={!canSave || loading} loading={saving}>
          Save
        </Button>
      </AppBar>

      <div className="flex flex-col gap-3 px-4 pb-4">
        {loadError && <ErrorBanner title="Something went wrong" body={loadError} onRetry={load} />}
        {saveError && <ErrorBanner title="Not saved" body={saveError} />}

        {loading ? (
          <div aria-busy="true" aria-label="Loading set" className="flex flex-col gap-3">
            {showSkeleton && (
              <>
                <Skeleton className="h-tap-comfy" radius="md" />
                <Skeleton className="h-tap-session-xl" radius="lg" />
              </>
            )}
          </div>
        ) : (
          !loadError && (
            <>
              <Input
                label="Set name"
                value={name}
                maxLength={200}
                placeholder="Full body A"
                error={nameError}
                hint={!canSave ? "Add a name and at least one exercise to save." : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError(undefined);
                }}
              />

              <ol className="flex flex-col gap-3" aria-label="Exercises in this set">
                {rows.map((r, i) => {
                  const dragging = reorder.dragFrom === i;
                  const over = reorder.dragOver;
                  const from = reorder.dragFrom;
                  const dropBefore = from !== null && over === i && over < from;
                  const dropAfter = from !== null && over === i && over > from;
                  const label = `${r.exercise.name}`;
                  return (
                    <Fragment key={r.uid}>
                      {dropBefore && <li aria-hidden className="h-3 rounded-full bg-primary-soft" />}
                      <li
                        ref={reorder.rowRef(i)}
                        className={
                          "p-3 bg-surface-raised border-hairline border-border rounded-lg transition-shadow duration-fast ease-standard " +
                          (dragging ? "relative z-10 shadow-3 scale-lift" : "shadow-1")
                        }
                      >
                        <div className="flex items-center gap-2">
                          <ReorderHandle {...reorder.handleProps(i, label)} />
                          <ExerciseImage srcs={r.exercise.images.map(api.mediaUrl.bind(api))} alt="" category={r.exercise.category} />
                          <span className="flex-1 min-w-0 text-body-strong">
                            <span className="tabular-nums">{i + 1}</span> · {r.exercise.name}
                          </span>
                          <IconButton icon="delete" variant="danger" aria-label={`Remove ${label}`} onClick={() => remove(i)} />
                        </div>

                        <div className="flex flex-col gap-3 mt-2">
                          <SegmentedControl
                            block
                            label={`${label} type`}
                            options={TYPE_OPTIONS}
                            value={r.type}
                            onChange={(type) => update(i, { type })}
                          />
                          {r.type === "reps" ? (
                            <div className="grid grid-cols-2 gap-2">
                              <NumberStepper label="Reps" value={r.reps} min={1} max={200} onChange={(v) => update(i, { reps: v })} />
                              <NumberStepper label="Sets" unit="×" value={r.sets} min={1} max={20} onChange={(v) => update(i, { sets: v })} />
                              <NumberStepper
                                label="Rest between sets"
                                unit="s"
                                value={r.rest}
                                min={0}
                                max={600}
                                step={15}
                                onChange={(v) => update(i, { rest: v })}
                              />
                              <NumberStepper
                                label="Rest after"
                                unit="s"
                                value={r.restAfter}
                                min={0}
                                max={600}
                                step={15}
                                onChange={(v) => update(i, { restAfter: v })}
                              />
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-2">
                              <NumberStepper
                                label="Duration"
                                unit="s"
                                value={r.duration}
                                min={5}
                                max={3600}
                                step={5}
                                onChange={(v) => update(i, { duration: v })}
                              />
                              <NumberStepper
                                label="Rest after"
                                unit="s"
                                value={r.restAfter}
                                min={0}
                                max={600}
                                step={15}
                                onChange={(v) => update(i, { restAfter: v })}
                              />
                            </div>
                          )}
                          {r.showNotes ? (
                            <Textarea
                              label="Notes (optional)"
                              value={r.notes}
                              maxLength={500}
                              placeholder="Slow on the way down"
                              onChange={(e) => update(i, { notes: e.target.value })}
                            />
                          ) : (
                            <Button variant="ghost" size="sm" icon="note" className="self-start" onClick={() => update(i, { showNotes: true })}>
                              Add note
                            </Button>
                          )}
                        </div>
                      </li>
                      {dropAfter && <li aria-hidden className="h-3 rounded-full bg-primary-soft" />}
                    </Fragment>
                  );
                })}
              </ol>

              <Button variant="secondary" block icon="plus" onClick={() => setPickerOpen(true)}>
                Add exercise
              </Button>

              {!isNew && (
                <Button variant="ghost" icon="delete" className="self-center" onClick={() => setConfirmDelete(true)}>
                  Delete set
                </Button>
              )}
            </>
          )
        )}

        {/* Announces keyboard reordering */}
        <p aria-live="polite" className="sr-only">
          {reorder.announce}
        </p>
      </div>

      <BottomSheet open={pickerOpen} onClose={() => setPickerOpen(false)} title="Add exercise">
        {library.length === 0 ? (
          <EmptyState
            icon="strength"
            title="No exercises yet"
            body="Add the moves you do first. You'll build sets from them."
            action={
              <Button href="/exercises" icon="plus">
                Add exercise
              </Button>
            }
          />
        ) : (
          <List label="Your exercises">
            {library.map((e) => (
              <ListRow
                key={e.id}
                lead={<ExerciseImage srcs={e.images.map(api.mediaUrl.bind(api))} alt="" category={e.category} />}
                title={e.name}
                subtitle={CATEGORY_META[e.category].label}
                onPress={() => addExercise(e)}
                pressLabel={`Add ${e.name}`}
                actions={<IconButton icon="plus" aria-label={`Add ${e.name}`} onClick={() => addExercise(e)} tabIndex={-1} />}
              />
            ))}
          </List>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete ${name || "this set"}?`}
        body="It's also removed from the days you logged it, which can change your streak."
        confirmLabel="Delete set"
        cancelLabel="Keep it"
        loading={deleting}
        onConfirm={deleteSet}
        onCancel={() => setConfirmDelete(false)}
      />

      <Toast
        message={toast?.message ?? null}
        action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined}
        onDismiss={dismissToast}
      />
    </>
  );
}
