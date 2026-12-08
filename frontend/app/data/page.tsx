"use client";

import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { AppBar } from "@/components/ui/AppBar";
import { Button, buttonClasses } from "@/components/ui/Button";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { Icon } from "@/components/ui/Icon";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { Toast } from "@/components/ui/Toast";

/** Backup, restore and sign out. */
export default function DataPage() {
  const [auth, setAuth] = useState<{ auth_enabled: boolean } | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.authStatus().then(setAuth).catch(() => setAuth({ auth_enabled: false }));
  }, []);

  const restore = async (file: File | undefined) => {
    if (!file) return;
    setRestoring(true);
    setError(null);
    try {
      const n = await api.restoreBackup(await file.text());
      setToast(`Restored ${n.exercises} exercises, ${n.sets} sets, ${n.days} days`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't restore that file.");
    } finally {
      setRestoring(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const signOut = async () => {
    setSigningOut(true);
    try {
      await api.logout();
    } finally {
      window.location.href = "/login";
    }
  };

  return (
    <>
      <AppBar title="Your data" back={{ href: "/", label: "Back to Today" }} />
      <div className="flex flex-col gap-6 px-4 pb-4">
        <section className="flex flex-col gap-2">
          <SectionTitle title="Backup" />
          <p className="text-small text-ink-muted">
            One file with your exercises, sets, history and pictures. Keep a copy now and then.
          </p>
          <div>
            <a href="/api/backup" download className={buttonClasses({ variant: "secondary" })}>
              <Icon name="note" size={20} />
              Download backup
            </a>
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <SectionTitle title="Restore" />
          <p className="text-small text-ink-muted">
            Brings a backup file back. It only works while the app is empty, so it never overwrites anything.
          </p>
          {error && <ErrorBanner title="Not restored" body={error} />}
          <div>
            <label className={buttonClasses({ variant: "secondary", className: `cursor-pointer ${restoring ? "opacity-50" : ""}` })}>
              {restoring ? (
                <span aria-hidden className="size-4 rounded-full border-strong border-current border-r-transparent motion-safe:animate-spin" />
              ) : (
                <Icon name="retry" size={20} />
              )}
              {restoring ? "Restoring…" : "Choose backup file"}
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="sr-only"
                disabled={restoring}
                onChange={(e) => restore(e.target.files?.[0])}
              />
            </label>
          </div>
        </section>

        {auth?.auth_enabled && (
          <section className="flex flex-col gap-2">
            <SectionTitle title="This device" />
            <div>
              <Button variant="ghost" icon="close" loading={signingOut} onClick={signOut}>
                Sign out
              </Button>
            </div>
          </section>
        )}
      </div>
      <Toast message={toast} onDismiss={() => setToast(null)} />
    </>
  );
}
