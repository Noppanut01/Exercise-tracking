import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { Icon } from "@/components/ui/Icon";
import { getCurrentUser } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="grid min-h-screen place-items-center bg-surface p-4">
      <div className="flex w-full max-w-dialog flex-col gap-6">
        <span className="flex items-center justify-center gap-2 text-heading font-bold">
          <Icon name="streak" size={22} filled className="text-streak" />
          Workout Logger
        </span>
        <LoginForm />
      </div>
    </main>
  );
}
