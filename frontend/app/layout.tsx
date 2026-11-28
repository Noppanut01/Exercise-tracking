import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/ui/AppShell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Workout Logger",
  description: "Build workout sets and track your daily workouts",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Theme follows the system (tokens.css handles prefers-color-scheme).
  // Set data-theme="light" | "dark" on <html> to override.
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
