"use client";

import { useId, type InputHTMLAttributes } from "react";
import { FieldMessage } from "./FieldMessage";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  hint?: string;
  error?: string;
};

export const fieldClasses = (error?: string, multiline = false) =>
  (multiline ? "min-h-textarea py-3 resize-y " : "min-h-tap-comfy ") +
  "w-full px-4 rounded-md bg-surface-field text-ink text-body " +
  "placeholder:text-ink-subtle transition-colors duration-fast ease-standard " +
  "focus:outline focus:outline-focus focus:outline-focus-ring focus:outline-offset-0 focus:border-focus-ring " +
  "disabled:bg-surface-muted disabled:text-ink-subtle disabled:border-border disabled:cursor-not-allowed " +
  (error ? "border-strong border-danger" : "border-hairline border-border-strong");

export function Input({ label, hint, error, id, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errId = `${inputId}-err`;

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <label htmlFor={inputId} className="text-label text-ink">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hint && hintId, error && errId].filter(Boolean).join(" ") || undefined}
        className={fieldClasses(error)}
        {...rest}
      />
      <FieldMessage hint={hint} hintId={hintId} error={error} errorId={errId} />
    </div>
  );
}
