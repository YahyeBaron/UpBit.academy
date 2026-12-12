/**
 * Plan 8 (N-27, N-29): access to internal diagnostics (/api/health?probe=readiness, /api/db-metrics):
 * an active admin-panel session, or `Authorization: Bearer <INTERNAL_METRICS_TOKEN>` (32+ characters),
 * compared in constant time.
 */
import crypto from 'node:crypto';

const MIN_TOKEN_LENGTH = 32;

/** Constant-time string comparison (hashes first, so lengths do not leak either). */
export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function hasValidMetricsToken(headers: { get(name: string): string | null }, token = process.env.INTERNAL_METRICS_TOKEN): boolean {
  if (!token || token.length < MIN_TOKEN_LENGTH) return false;
  const header = headers.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return false;
  return safeEqual(header.slice(7), token);
}

/** A short, non-reversible label for an email address in logs and alerts (N-29). */
export function emailFingerprint(email: string): string {
  return crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 12);
}
