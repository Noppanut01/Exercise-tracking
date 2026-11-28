"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import type { WorkoutSetSummary } from "@/types";
import { AppBar } from "@/components/ui/AppBar";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { IconButton } from "@/components/ui/IconButton";
import { SetCard } from "@/components/ui/SetCard";
import { Skeleton, useShowSkeleton } from "@/components/ui/Skeleton";

export default function SetsPage() {
  const router = useRouter();
  const [sets, setSets] = useState<WorkoutSetSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const showSkeleton = useShowSkeleton(loading);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setSets(await api.listSets());
      setError(null);
    } catch {
      setError("Couldn't load your sets. Nothing was lost; try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isEmpty = !loading && !error && sets.length === 0;

  return (
    <>
      <AppBar title="Sets">
        {!isEmpty && (
          <IconButton icon="plus" variant="primary" aria-label="New set" iconSize={22} onClick={() => router.push("/sets/new")} />
        )}
      </AppBar>

      <div className="flex flex-col gap-3 px-4 pb-4">
        {error && <ErrorBanner title="Something went wrong" body={error} onRetry={load} />}

        {loading && (
          <div aria-busy="true" aria-label="Loading sets" className="flex flex-col gap-3">
            {showSkeleton && [0, 1].map((i) => <Skeleton key={i} className="h-tap-session-xl" radius="lg" />)}
          </div>
        )}

        {isEmpty && (
          <div className="mt-8">
            <EmptyState
              icon="sets"
              title="No sets yet"
              body="Put your exercises in order. You can run a set with the timer."
              action={
                <Button href="/sets/new" icon="plus">
                  New set
                </Button>
              }
            />
          </div>
        )}

        {sets.length > 0 && (
          <div className="grid gap-3 md:grid-cols-2">
            {sets.map((s) => (
              <SetCard
                key={s.id}
                name={s.name}
                exerciseCount={s.exercise_count}
                estMinutes={Math.max(1, Math.round(s.est_seconds / 60))}
                timesDone={s.times_done}
                categories={s.categories}
                startHref={`/sets/${s.id}/start`}
                editHref={`/sets/${s.id}`}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
