/**
 * Plan 4.3 (audit M-1): the client's IP for rate limiting, from headers the platform sets.
 *
 * On Vercel, `x-vercel-forwarded-for` and `x-real-ip` are written by the edge and cannot be set
 * by the client. A raw `x-forwarded-for` can carry whatever the client sent, so it is used only
 * outside production (local development).
 */
type HeaderSource = { get(name: string): string | null };

export function getClientIp(headers: HeaderSource, isProduction = process.env.NODE_ENV === 'production'): string {
  const first = (v: string | null) => v?.split(',')[0]?.trim() || '';
  const ip = first(headers.get('x-vercel-forwarded-for')) || first(headers.get('x-real-ip'));
  if (ip) return ip;
  if (!isProduction) return first(headers.get('x-forwarded-for')) || 'local';
  return 'unknown';
}
