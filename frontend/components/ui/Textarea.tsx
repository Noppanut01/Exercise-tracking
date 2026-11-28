"use client";

import { useId, type TextareaHTMLAttributes } from "react";
import { FieldMessage } from "./FieldMessage";
import { fieldClasses } from "./Input";

type TextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "className"> & {
  /** Notes are always optional: say "(optional)" in the label. */
  label: string;
  hint?: string;
  error?: string;
};

export function Textarea({ label, hint, error, id, ...rest }: TextareaProps) {
  const autoId = useId();
  const fieldId = id ?? autoId;
  const hintId = `${fieldId}-hint`;
  const errId = `${fieldId}-err`;

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <label htmlFor={fieldId} className="text-label text-ink">
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint && hintId, error && errId].filter(Boolean).join(" ") || undefined}
        className={fieldClasses(error, true)}
        {...rest}
      />
      <FieldMessage hint={hint} hintId={hintId} error={error} errorId={errId} />
    </div>
  );
}
