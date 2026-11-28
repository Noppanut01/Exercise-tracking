"use client";

import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { prepareUpload } from "@/lib/images";
import type { LibraryExercise } from "@/types";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ExerciseImage } from "@/components/ui/ExerciseImage";
import { FieldMessage } from "@/components/ui/FieldMessage";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";
import { List } from "@/components/ui/List";
import { ListRow } from "@/components/ui/ListRow";

/** What the exercise sheet will do to the picture when it saves. */
export type PictureChange =
  | { kind: "keep" }
  | { kind: "remove" }
  | { kind: "library"; id: string; name: string; previews: string[] }
  | { kind: "upload"; blob: Blob; filename: string; previewUrl: string };

type PicturePickerProps = {
  /** Current stored pictures (URLs). */
  current: string[];
  change: PictureChange;
  onChange: (c: PictureChange) => void;
  exerciseName: string;
};

const ASCII = /^[\x20-\x7e]+$/;

/** "Picture (optional)" in the exercise sheet: search the free library or upload your own. */
export function PicturePicker({ current, change, onChange, exerciseName }: PicturePickerProps) {
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<LibraryExercise[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);

  const shown =
    change.kind === "keep" ? current : change.kind === "remove" ? [] : change.kind === "library" ? change.previews : [change.previewUrl];

  // Free the preview URL of a replaced upload.
  useEffect(() => {
    if (change.kind !== "upload") return;
    const url = change.previewUrl;
    return () => URL.revokeObjectURL(url);
  }, [change]);

  // Debounced library search.
  useEffect(() => {
    if (!searching) return;
    const q = query.trim();
    if (q.length < 2) {
      setHits(null);
      return;
    }
    const t = window.setTimeout(async () => {
      setBusy(true);
      try {
        setHits(await api.searchLibrary(q));
        setError(undefined);
      } catch {
        setHits(null);
        setError("The picture library can't be reached right now. You can still upload your own.");
      } finally {
        setBusy(false);
      }
    }, 300);
    return () => window.clearTimeout(t);
  }, [query, searching]);

  const openSearch = () => {
    setSearching(true);
    setError(undefined);
    // Library names are English; start from the exercise name when it is.
    if (!query && ASCII.test(exerciseName.trim())) setQuery(exerciseName.trim());
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    try {
      const { blob, name } = await prepareUpload(file);
      onChange({ kind: "upload", blob, filename: name, previewUrl: URL.createObjectURL(blob) });
      setSearching(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "This picture can't be used.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <section aria-labelledby="picture-label" className="flex flex-col gap-2">
      <span id="picture-label" className="text-label text-ink">
        Picture (optional)
      </span>

      {shown.length > 0 ? (
        <ExerciseImage size="full" srcs={shown} alt={`How to do ${exerciseName || "this exercise"}`} />
      ) : (
        <p className="text-small text-ink-muted">Add a picture or GIF of the move. It shows during a workout.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={openSearch}>
          Find a picture
        </Button>
        <label className={buttonClasses({ variant: "secondary", size: "sm", className: "cursor-pointer focus-within:outline focus-within:outline-focus focus-within:outline-focus-ring focus-within:outline-offset-2" })}>
          <Icon name="plus" size={18} />
          Upload
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            className="sr-only"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </label>
        {shown.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => onChange(current.length > 0 ? { kind: "remove" } : { kind: "keep" })}>
            Remove picture
          </Button>
        )}
      </div>

      {error && <FieldMessage error={error} errorId="picture-err" hintId="picture-hint" />}

      {searching && (
        <div className="flex flex-col gap-2 pt-2">
          <Input
            label="Search the picture library"
            hint="English names, e.g. plank, squat, push up"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            enterKeyHint="search"
          />
          {busy && <p className="text-small text-ink-muted" aria-live="polite">Searching…</p>}
          {!busy && hits && hits.length === 0 && (
            <p className="text-small text-ink-muted" aria-live="polite">
              Nothing found. Try another word, or upload your own.
            </p>
          )}
          {hits && hits.length > 0 && (
            <List label="Library results">
              {hits.map((h) => (
                <ListRow
                  key={h.id}
                  lead={<ExerciseImage srcs={h.images.slice(0, 1)} alt="" />}
                  title={h.name}
                  subtitle={h.equipment ?? undefined}
                  pressLabel={`Use the picture for ${h.name}`}
                  onPress={() => {
                    onChange({ kind: "library", id: h.id, name: h.name, previews: h.images });
                    setSearching(false);
                  }}
                />
              ))}
            </List>
          )}
          <p className="text-caption text-ink-muted">Library pictures: free-exercise-db, public domain.</p>
        </div>
      )}
    </section>
  );
}
