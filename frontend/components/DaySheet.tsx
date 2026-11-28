"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import type { WorkoutLog, WorkoutSetSummary } from "@/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { FieldMessage } from "@/components/ui/FieldMessage";
import { Icon } from "@/components/ui/Icon";
import { CategoryChip } from "@/components/ui/CategoryChip";
import { activitySummary } from "@/lib/days";
import { IconButton } from "@/components/ui/IconButton";
import { List } from "@/components/ui/List";
import { ListRow } from "@/components/ui/ListRow";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Textarea } from "@/components/ui/Textarea";

type Mode = "workout" | "rest";
type Entry = { uid: number; set_id: string; set_name: string; notes?: string };

type DaySheetProps = {
  /** ISO date of the open day, or null when closed. */
  date: string | null;
  log: WorkoutLog | undefined;
  sets: WorkoutSetSummary[];
  onClose: () => void;
  /** Called after a save or clear, with a toast message. */
  onSaved: (message: string) => void;
};

let uidSeq = 0;

/** "Tue 24 Nov" */
function sheetTitle(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

/** Day detail: switch Workout / Rest day, add or remove completed sets, rest-day note. */
export function DaySheet({ date, log, sets, onClose, onSaved }: DaySheetProps) {
  const [mode, setMode] = useState<Mode>("workout");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [note, setNote] = useState("");
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "clear" | "rest">(null);

  // Reset the form each time a day opens.
  useEffect(() => {
    if (!date) return;
    setMode(log?.is_rest_day ? "rest" : "workout");
    setEntries((log?.completed_sets ?? []).map((s) => ({ uid: ++uidSeq, set_id: s.set_id, set_name: s.set_name, notes: s.notes })));
    setNote(log?.rest_day_note ?? "");
    setPicking(false);
    setError(null);
    setConfirm(null);
  }, [date, log]);

  if (!date) return null;

  const loggedSets = log && !log.is_rest_day ? log.completed_sets.length : 0;
  const activities = log && !log.is_rest_day ? log.activities : [];
  const canSave = mode === "rest" || entries.length > 0 || activities.length > 0;

  const save = async () => {
    setSaving(true);
    setError(null);
    const payload =
      mode === "rest"
        ? { is_rest_day: true, rest_day_note: note.trim(), completed_sets: [] }
        : {
            is_rest_day: false,
            rest_day_note: "",
            completed_sets: entries.map((e) => ({ set_id: e.set_id, notes: e.notes })),
          };
    try {
      if (log) await api.updateLog(date, payload);
      else await api.createLog({ date, ...payload });
      setConfirm(null);
      onSaved(mode === "rest" ? "Rest day saved" : "Day saved");
    } catch {
      setConfirm(null);
      setError("Couldn't save this day. Nothing changed; try again.");
    } finally {
      setSaving(false);
    }
  };

  const clearDay = async () => {
    setSaving(true);
    try {
      await api.deleteLog(date);
      setConfirm(null);
      onSaved("Day cleared");
    } catch {
      setConfirm(null);
      setError("Couldn't clear this day. Nothing changed; try again.");
    } finally {
      setSaving(false);
    }
  };

  // Turning a day with logged sets into a rest day removes those sets: confirm first.
  const onSave = () => (mode === "rest" && loggedSets + activities.length > 0 ? setConfirm("rest") : save());

  return (
    <>
      <BottomSheet
        title={sheetTitle(date)}
        open={confirm === null}
        onClose={onClose}
        actions={
          <>
            {!canSave && <FieldMessage hint="Add a set, or mark it as a rest day." hintId="day-save-hint" errorId="day-save-err" />}
            <Button block loading={saving && confirm === null} disabled={!canSave} onClick={onSave} aria-describedby={!canSave ? "day-save-hint" : undefined}>
              Save
            </Button>
            {log && (
              <Button block variant="ghost" onClick={() => setConfirm("clear")}>
                Clear this day
              </Button>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {error && <ErrorBanner title="Something went wrong" body={error} />}

          <SegmentedControl
            block
            label="Day type"
            value={mode}
            onChange={setMode}
            options={[
              { value: "workout", label: "Workout", icon: "check" },
              { value: "rest", label: "Rest day", icon: "rest" },
            ]}
          />

          {mode === "rest" ? (
            <>
              <ErrorBanner tone="rest" title="Planned rest day" body="Keeps your streak, doesn't add to it." />
              <Textarea label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Deload week" />
            </>
          ) : (
            <>
              {entries.length > 0 ? (
                <List>
                  {entries.map((e) => (
                    <ListRow
                      key={e.uid}
                      lead={
                        <span className="grid place-items-center flex-none size-tap-min rounded-md bg-primary-soft text-on-primary-soft">
                          <Icon name="check" size={20} />
                        </span>
                      }
                      title={e.set_name}
                      subtitle={e.notes}
                      actions={
                        <IconButton
                          icon="close"
                          variant="danger"
                          aria-label={`Remove ${e.set_name}`}
                          onClick={() => setEntries((xs) => xs.filter((x) => x.uid !== e.uid))}
                        />
                      }
                    />
                  ))}
                </List>
              ) : (
                activities.length === 0 && <p className="text-small text-ink-muted">No sets on this day yet.</p>
              )}

              {activities.length > 0 && (
                <List label="Activities">
                  {activities.map((a) => (
                    <ListRow
                      key={a.id}
                      lead={<CategoryChip form="icon" category={a.category} />}
                      title={a.exercise_name}
                      subtitle={[activitySummary(a), a.notes].filter(Boolean).join(" · ")}
                    />
                  ))}
                </List>
              )}

              {picking ? (
                sets.length > 0 ? (
                  <section aria-label="Choose a set" className="flex flex-col gap-2">
                    <span className="text-label">Choose a set</span>
                    <List>
                      {sets.map((s) => (
                        <ListRow
                          key={s.id}
                          title={s.name}
                          subtitle={`${s.exercise_count} ${s.exercise_count === 1 ? "exercise" : "exercises"}`}
                          pressLabel={`Add ${s.name}`}
                          onPress={() => {
                            setEntries((xs) => [...xs, { uid: ++uidSeq, set_id: s.id, set_name: s.name }]);
                            setPicking(false);
                          }}
                        />
                      ))}
                    </List>
                  </section>
                ) : (
                  <p className="text-small text-ink-muted">You have no sets yet. Make one on the Sets tab first.</p>
                )
              ) : (
                <Button variant="secondary" icon="plus" block onClick={() => setPicking(true)}>
                  Add a set
                </Button>
              )}
            </>
          )}
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={confirm === "clear"}
        title="Clear this day?"
        body="Its log is removed. Your streak may change."
        confirmLabel="Clear day"
        cancelLabel="Keep it"
        loading={saving}
        onConfirm={clearDay}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "rest"}
        title="Make it a rest day?"
        body={`${[
          loggedSets > 0 && `${loggedSets} ${loggedSets === 1 ? "set" : "sets"}`,
          activities.length > 0 && `${activities.length} ${activities.length === 1 ? "activity" : "activities"}`,
        ]
          .filter(Boolean)
          .join(" and ")} logged on this day will be removed.`}
        confirmLabel="Make rest day"
        cancelLabel="Keep sets"
        loading={saving}
        onConfirm={save}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
}
