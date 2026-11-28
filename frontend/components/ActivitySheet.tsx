"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { Exercise, ExerciseCategory, WorkoutLog } from "@/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { CATEGORY_ORDER, CategoryChip } from "@/components/ui/CategoryChip";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { FieldMessage } from "@/components/ui/FieldMessage";
import { Input } from "@/components/ui/Input";
import { NumberStepper } from "@/components/ui/NumberStepper";
import { Textarea } from "@/components/ui/Textarea";

type ActivitySheetProps = {
  open: boolean;
  /** ISO date the activity is logged on. */
  date: string;
  onClose: () => void;
  onSaved: (log: WorkoutLog, name: string) => void;
};

/** Things you do away from the app come first in the list. */
const AWAY_FIRST: ExerciseCategory[] = ["cardio", "sports", "strength", "flexibility", "other"];
const NEW = "__new__";

/** "Log activity": a run, a game, anything done without the timer. Time, optional distance, optional note. */
export function ActivitySheet({ open, date, onClose, onSaved }: ActivitySheetProps) {
  const [exercises, setExercises] = useState<Exercise[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<ExerciseCategory>("cardio");
  const [nameError, setNameError] = useState<string>();
  const [minutes, setMinutes] = useState(30);
  const [distance, setDistance] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPicked(null);
    setNewName("");
    setNewCategory("cardio");
    setNameError(undefined);
    setMinutes(30);
    setDistance("");
    setNote("");
    setError(null);
    api
      .listExercises()
      .then((list) =>
        setExercises(
          [...list].sort(
            (a, b) => AWAY_FIRST.indexOf(a.category) - AWAY_FIRST.indexOf(b.category) || a.name.localeCompare(b.name)
          )
        )
      )
      .catch(() => setError("Couldn't load your exercises. Try again."));
  }, [open]);

  const km = distance.trim() === "" ? null : Number(distance.replace(",", "."));
  const distanceError = km !== null && (!Number.isFinite(km) || km <= 0 || km > 1000) ? "Use a number of kilometres, like 5.2" : undefined;
  const canSave = !!picked && !distanceError && (picked !== NEW || newName.trim().length > 0);

  const save = async () => {
    if (!picked || !canSave) return;
    setSaving(true);
    setError(null);
    try {
      let exerciseId = picked;
      let name = exercises?.find((e) => e.id === picked)?.name ?? "";
      if (picked === NEW) {
        try {
          const created = await api.createExercise({ name: newName.trim(), category: newCategory });
          exerciseId = created.id;
          name = created.name;
          setExercises((xs) => (xs ? [...xs, created] : [created]));
          setPicked(created.id);
        } catch (e) {
          const msg = e instanceof Error ? e.message : "";
          if (msg.includes("already exists")) setNameError("You already have an exercise with this name. Pick it above.");
          else setError("Couldn't save. Nothing was changed; try again.");
          return;
        }
      }
      const log = await api.addActivity(date, {
        exercise_id: exerciseId,
        duration_minutes: minutes,
        distance_km: km,
        notes: note.trim() || undefined,
      });
      onSaved(log, name);
    } catch {
      setError("Couldn't save the activity. Nothing was changed; try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Log activity"
      actions={
        <>
          {!picked && <FieldMessage hint="Pick what you did to save." hintId="activity-hint" errorId="activity-err" />}
          <Button block loading={saving} disabled={!canSave} onClick={save} aria-describedby={!picked ? "activity-hint" : undefined}>
            Save activity
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <ErrorBanner title="Something went wrong" body={error} />}

        <div className="flex flex-col gap-2">
          <span id="activity-what" className="text-label text-ink">
            What did you do?
          </span>
          <div role="radiogroup" aria-labelledby="activity-what" className="flex flex-wrap gap-2">
            {exercises?.map((e) => (
              <CategoryChip
                key={e.id}
                form="filter"
                role="radio"
                category={e.category}
                label={e.name}
                pressed={picked === e.id}
                onClick={() => setPicked(e.id)}
              />
            ))}
            <CategoryChip form="filter" role="radio" label="+ New" pressed={picked === NEW} onClick={() => setPicked(NEW)} />
          </div>
        </div>

        {picked === NEW && (
          <div className="flex flex-col gap-3 p-3 rounded-md bg-surface-muted">
            <Input
              label="Name"
              placeholder="Running"
              value={newName}
              maxLength={200}
              error={nameError}
              data-autofocus
              onChange={(e) => {
                setNewName(e.target.value);
                setNameError(undefined);
              }}
            />
            <div className="flex flex-col gap-1">
              <span id="activity-cat" className="text-label text-ink">
                Category
              </span>
              <div role="radiogroup" aria-labelledby="activity-cat" className="flex flex-wrap gap-2">
                {CATEGORY_ORDER.map((c) => (
                  <CategoryChip
                    key={c}
                    form="filter"
                    role="radio"
                    category={c}
                    pressed={newCategory === c}
                    onClick={() => setNewCategory(c)}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <NumberStepper label="Time" value={minutes} min={5} max={600} step={5} unit="min" onChange={setMinutes} />
          <Input
            label="Distance (optional)"
            hint="km"
            inputMode="decimal"
            placeholder="5.2"
            value={distance}
            error={distanceError}
            onChange={(e) => setDistance(e.target.value)}
          />
        </div>

        <Textarea label="Note (optional)" placeholder="Where, who with, how it felt" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </BottomSheet>
  );
}
