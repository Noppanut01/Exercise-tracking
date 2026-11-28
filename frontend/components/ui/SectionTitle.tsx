import Link from "next/link";

/** A section title (label style, ink-muted) with an optional text link on the right. */
export function SectionTitle({ title, link }: { title: string; link?: { href: string; label: string } }) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-label text-ink-muted">{title}</h2>
      {link && (
        <Link href={link.href} className="inline-flex items-center min-h-tap-min px-2 -mr-2 rounded-md text-label text-primary">
          {link.label}
        </Link>
      )}
    </div>
  );
}
