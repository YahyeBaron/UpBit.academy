/**
 * Plan 4.4 (audit N-23): how the checkout verify page reads a VERIFY answer and when it asks again.
 * Pure functions (used by app/checkout/verify/page.tsx and its tests).
 */

export type VerifyOutcome = 'success' | 'received' | 'pending' | 'failed';

/** Gateway or server statuses that mean "not decided yet". */
const PENDING_STATUSES = new Set([
  'pending',
  'processing',
  'initiated',
  'in_progress',
  'inprogress',
  'waiting',
  'awaiting',
  'queued',
  'created',
  'unconfirmed',
]);

/**
 * success: enrolled. received: paid, enrollment being finished (plan 4.2). pending: ask again.
 * failed: a definite answer (rejected, cancelled, mismatch, unknown order, closed order).
 * Rate limits, server errors and network errors are "pending": a payment may still go through.
 */
export function classifyVerifyResponse(httpStatus: number, data: unknown): VerifyOutcome {
  const d = (data && typeof data === 'object' ? data : {}) as { success?: unknown; status?: unknown };
  const status = typeof d.status === 'string' ? d.status.trim().toLowerCase() : '';
  if (status === 'paid_not_enrolled') return 'received';
  if (d.success === true && (status === 'completed' || status === '')) return 'success';
  if (PENDING_STATUSES.has(status)) return 'pending';
  if (httpStatus === 429 || httpStatus >= 500 || httpStatus === 0) return 'pending';
  if (d.success === true) return 'success';
  return 'failed';
}

/** Delays between automatic checks: 2 s, 4 s, 8 s, 15 s, then every 30 s. */
const SCHEDULE_MS = [2000, 4000, 8000, 15000];
export const POLL_MAX_DELAY_MS = 30000;
/** Automatic checks stop after about 3 minutes; the student can still press "Check again". */
export const POLL_BUDGET_MS = 3 * 60 * 1000;

/** Delay before automatic check number `attempt` (0-based), or null when the budget is spent. */
export function nextPollDelayMs(attempt: number, elapsedMs: number): number | null {
  const delay = attempt < SCHEDULE_MS.length ? SCHEDULE_MS[attempt] : POLL_MAX_DELAY_MS;
  return elapsedMs + delay > POLL_BUDGET_MS ? null : delay;
}

/** The VERIFY request body: the order ID as orderId; the gateway session ID only if the return URL had one. */
export function verifyRequestBody(input: { orderId: string; sid: string; courseSlug: string }) {
  return {
    action: 'VERIFY',
    orderId: input.orderId,
    ...(input.sid && input.sid !== input.orderId ? { sid: input.sid } : {}),
    ...(input.courseSlug ? { courseSlug: input.courseSlug } : {}),
  };
}
