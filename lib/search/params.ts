/**
 * Plan 3.3 (N-4): search parameters, validated once for /api/search and tRPC search.
 * level must be one of COURSE_LEVELS (it ends up in a Meilisearch filter string);
 * limit is clamped to 1–50 and offset to 0 or more; non-numeric numbers are rejected.
 */
import { z } from 'zod';
import { COURSE_LEVELS } from '@/lib/courses/visibility';

export const SEARCH_LIMIT_MIN = 1;
export const SEARCH_LIMIT_MAX = 50;
export const SEARCH_LIMIT_DEFAULT = 12;
export const SEARCH_QUERY_MAX = 200;

export const clampLimit = (n: number) => Math.min(SEARCH_LIMIT_MAX, Math.max(SEARCH_LIMIT_MIN, Math.trunc(n)));
export const clampOffset = (n: number) => Math.max(0, Math.trunc(n));

/** Typed (tRPC) input: numbers must be finite; out-of-range values are clamped. */
export const searchInputSchema = z.object({
  q: z.string().max(SEARCH_QUERY_MAX).default(''),
  level: z.enum(COURSE_LEVELS).optional(),
  maxPrice: z.number().finite().nonnegative().optional(),
  limit: z.number().finite().default(SEARCH_LIMIT_DEFAULT).transform(clampLimit),
  offset: z.number().finite().default(0).transform(clampOffset),
});
export type SearchInput = z.infer<typeof searchInputSchema>;

const NUMERIC = /^-?\d+(\.\d+)?$/;

/** Query-string input for GET /api/search. Returns an error message for a 400. */
export function parseSearchQuery(sp: URLSearchParams): { ok: true; params: SearchInput } | { ok: false; error: string } {
  const num = (name: string): number | undefined | null => {
    const raw = sp.get(name);
    if (raw === null || raw.trim() === '') return undefined;
    return NUMERIC.test(raw.trim()) ? Number(raw) : null;
  };
  const limit = num('limit');
  const offset = num('offset');
  const maxPrice = num('maxPrice');
  for (const [name, v] of [['limit', limit], ['offset', offset], ['maxPrice', maxPrice]] as const) {
    if (v === null) return { ok: false, error: `${name} must be a number` };
  }
  const level = sp.get('level') || undefined;
  const parsed = searchInputSchema.safeParse({
    q: sp.get('q') ?? '',
    level,
    maxPrice: maxPrice ?? undefined,
    limit: limit ?? undefined,
    offset: offset ?? undefined,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = String(issue?.path[0] ?? 'query');
    if (field === 'level') return { ok: false, error: `level must be one of: ${COURSE_LEVELS.join(', ')}` };
    return { ok: false, error: `Invalid ${field}` };
  }
  return { ok: true, params: parsed.data };
}
