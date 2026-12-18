/** Small helpers shared by the API route handlers. Error bodies keep the shape the frontend reads: {"detail": "..."}. */
import { getCurrentUser } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, public detail: string) {
    super(detail);
  }
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });
export const noContent = () => new Response(null, { status: 204 });
export const fail = (status: number, detail: string): never => {
  throw new HttpError(status, detail);
};

/**
 * Wrap a handler: only a signed-in user gets through (unless `public`), HttpError → its status,
 * anything else → 500 (logged).
 */
export function route<A extends unknown[]>(handler: (...args: A) => Promise<Response>, opts: { public?: boolean } = {}) {
  return async (...args: A): Promise<Response> => {
    try {
      if (!opts.public && !(await getCurrentUser())) fail(401, "Sign in to continue.");
      return await handler(...args);
    } catch (e) {
      if (e instanceof HttpError) return json({ detail: e.detail }, e.status);
      console.error(e);
      return json({ detail: "Something went wrong on the server." }, 500);
    }
  };
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    return fail(422, "The request body isn't valid JSON.");
  }
}

// ---- tiny validators (the old Pydantic rules) ----
type Obj = Record<string, unknown>;

export function str(o: Obj, key: string, opts: { required?: boolean; min?: number; max?: number } = {}): string | undefined {
  const v = o[key];
  if (v === undefined || v === null) {
    if (opts.required) fail(422, `${key} is required.`);
    return undefined;
  }
  if (typeof v !== "string") fail(422, `${key} must be text.`);
  const s = v as string;
  if (opts.min !== undefined && s.length < opts.min) fail(422, `${key} is too short.`);
  if (opts.max !== undefined && s.length > opts.max) fail(422, `${key} is too long.`);
  return s;
}

export function int(o: Obj, key: string, opts: { required?: boolean; min?: number; max?: number } = {}): number | null | undefined {
  const v = o[key];
  if (v === undefined) {
    if (opts.required) fail(422, `${key} is required.`);
    return undefined;
  }
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isInteger(v)) fail(422, `${key} must be a whole number.`);
  const n = v as number;
  if (opts.min !== undefined && n < opts.min) fail(422, `${key} must be at least ${opts.min}.`);
  if (opts.max !== undefined && n > opts.max) fail(422, `${key} must be at most ${opts.max}.`);
  return n;
}

export function num(o: Obj, key: string, opts: { gt?: number; max?: number } = {}): number | null | undefined {
  const v = o[key];
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v !== "number" || !Number.isFinite(v)) fail(422, `${key} must be a number.`);
  const n = v as number;
  if (opts.gt !== undefined && n <= opts.gt) fail(422, `${key} must be more than ${opts.gt}.`);
  if (opts.max !== undefined && n > opts.max) fail(422, `${key} must be at most ${opts.max}.`);
  return n;
}

export function bool(o: Obj, key: string): boolean | undefined {
  const v = o[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "boolean") fail(422, `${key} must be true or false.`);
  return v as boolean;
}

export function oneOf<T extends string>(o: Obj, key: string, values: readonly T[], fallback?: T): T | undefined {
  const v = o[key];
  if (v === undefined || v === null) return fallback;
  if (!values.includes(v as T)) fail(422, `${key} must be one of ${values.join(", ")}.`);
  return v as T;
}
