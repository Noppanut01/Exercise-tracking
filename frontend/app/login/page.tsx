"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Input } from "@/components/ui/Input";

/** Only same-site paths, so a crafted link can't send you elsewhere after signing in. */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

function LoginForm() {
  const params = useSearchParams();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      setError("Type your password.");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await api.login(password);
      // Full load, so the middleware sees the new cookie on every request.
      window.location.href = safeNext(params.get("next"));
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Couldn't sign in. Try again.");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 w-full max-w-dialog p-6 bg-surface-raised border-hairline border-border rounded-xl shadow-2">
      <div className="flex flex-col items-center gap-2 text-center">
        <Icon name="streak" size={40} filled className="text-streak" />
        <h1 className="text-title">Workout Logger</h1>
        <p className="text-small text-ink-muted">Sign in to see your workouts.</p>
      </div>
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        autoFocus
        value={password}
        error={error}
        onChange={(e) => {
          setPassword(e.target.value);
          setError(undefined);
        }}
      />
      <Button type="submit" block loading={busy}>
        Sign in
      </Button>
      <p className="text-caption text-ink-muted text-center">You stay signed in on this device for 30 days.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="grid place-items-center min-h-dvh p-4 bg-surface">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  );
}
