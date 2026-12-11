import { redisCommand, redisSlidingWindow, isRedisConfigured } from '@/lib/redis';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type RateLimitRecord = {
  count: number;
  resetTime: number;
};

export interface RateLimitOptions {
  limit: number;      // Maximum allowed requests in window
  windowMs: number;   // Window size in milliseconds
  /**
   * Plan 4.3 (M-1): for payment and sign-in routes. In production without Redis the limiter
   * cannot work across instances; these routes then refuse instead of allowing everything.
   */
  failClosed?: boolean;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetTimeMs: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// In-Memory Fallback — Development Only
// ─────────────────────────────────────────────────────────────────────────────

/**
 * In-memory store for rate limit records.
 * ONLY used as a fallback when Redis is unavailable (non-production / dev mode).
 * In production without Redis: rate limit is always ALLOWED with a warning logged once.
 */
const _devRateLimitStore = new Map<string, RateLimitRecord>();
let _prodNoRedisFallbackWarned = false;

function _checkInMemoryRateLimit(
  identifier: string,
  options: RateLimitOptions
): RateLimitResult {
  const now = Date.now();

  // Bounded cleanup: prevent unbounded memory growth
  if (_devRateLimitStore.size > 2000) {
    for (const [key, val] of _devRateLimitStore.entries()) {
      if (val.resetTime < now) {
        _devRateLimitStore.delete(key);
      }
    }
  }

  const record = _devRateLimitStore.get(identifier);

  if (!record || record.resetTime < now) {
    const newRecord: RateLimitRecord = {
      count: 1,
      resetTime: now + options.windowMs,
    };
    _devRateLimitStore.set(identifier, newRecord);
    return {
      allowed: true,
      remaining: options.limit - 1,
      resetTimeMs: newRecord.resetTime,
    };
  }

  if (record.count >= options.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetTimeMs: record.resetTime,
    };
  }

  record.count += 1;
  return {
    allowed: true,
    remaining: options.limit - record.count,
    resetTimeMs: record.resetTime,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Core Distributed Rate Limiter
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Distributed Rate Limiter:
 * - In production with Redis: uses Upstash Redis sliding window (source of truth).
 * - In dev without Redis: uses bounded in-memory fallback.
 * - In production without Redis: allows all requests + emits a one-time warning.
 *   This preserves availability but operators are alerted to configure Redis.
 */
export async function checkRateLimitAsync(
  identifier: string,
  options: RateLimitOptions
): Promise<RateLimitResult> {
  if (isRedisConfigured) {
    const redisResult = await redisSlidingWindow(
      `ratelimit:${identifier}`,
      options.limit,
      options.windowMs
    );
    if (redisResult) {
      return redisResult;
    }
    // Redis configured but request failed — fall through to in-memory
  }

  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && !isRedisConfigured) {
    if (!_prodNoRedisFallbackWarned) {
      _prodNoRedisFallbackWarned = true;
      console.error('[RateLimit] Upstash Redis is not configured in production. Payment and sign-in routes are refused; others are not limited. Configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.');
    }
    if (options.failClosed) {
      return { allowed: false, remaining: 0, resetTimeMs: Date.now() + options.windowMs };
    }
    return { allowed: true, remaining: options.limit, resetTimeMs: Date.now() + options.windowMs };
  }

  // Redis configured but the call failed (null above), or development: per-instance limiter.
  // Never "allow everything".

  // Development-only in-memory fallback
  return _checkInMemoryRateLimit(identifier, options);
}

// ─────────────────────────────────────────────────────────────────────────────
// Composite-Key Rate Limiters for Specific Endpoints
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Checkout creation: 10 attempts per minute.
 * Key: composite of IP + authenticated userId (prevents bypass by rotating IPs or user accounts).
 */
export async function checkCheckoutRateLimit(
  ip: string,
  userId: string
): Promise<RateLimitResult> {
  return checkRateLimitAsync(
    `checkout:${ip}:${userId}`,
    { limit: 10, windowMs: 60 * 1000, failClosed: true }
  );
}

/**
 * Plan 4.3 (N-12): promo code checks. The code itself is NOT part of the key (it used to be, so
 * every new guess got a fresh limit). 10 checks per 10 minutes per student, and 30 per IP (a
 * shared network may have several students). A student who is locked out (see below) is refused.
 */
export const PROMO_USER_LIMIT = 10;
export const PROMO_IP_LIMIT = 30;
export const PROMO_WINDOW_MS = 10 * 60 * 1000;
export const PROMO_INVALID_LIMIT = 5;
export const PROMO_INVALID_WINDOW_MS = 60 * 60 * 1000;
export const PROMO_LOCKOUT_MS = 30 * 60 * 1000;

export async function checkPromoRateLimit(ip: string, userId: string): Promise<RateLimitResult> {
  if (await isPromoLockedOut(userId)) {
    return { allowed: false, remaining: 0, resetTimeMs: Date.now() + PROMO_LOCKOUT_MS };
  }
  const byUser = await checkRateLimitAsync(`promo_user:${userId}`, {
    limit: PROMO_USER_LIMIT,
    windowMs: PROMO_WINDOW_MS,
    failClosed: true,
  });
  if (!byUser.allowed) return byUser;
  return checkRateLimitAsync(`promo_ip:${ip}`, { limit: PROMO_IP_LIMIT, windowMs: PROMO_WINDOW_MS, failClosed: true });
}

// Lockout flags (Redis key with expiry; per-instance map in development).
const _devFlags = new Map<string, number>();

async function setFlag(key: string, ttlMs: number) {
  if (isRedisConfigured && (await redisCommand(['SET', `flag:${key}`, '1', 'PX', ttlMs])) !== null) return;
  _devFlags.set(key, Date.now() + ttlMs);
}

async function hasFlag(key: string): Promise<boolean> {
  if (isRedisConfigured) {
    const v = await redisCommand<string | null>(['GET', `flag:${key}`]);
    if (v !== null) return true;
  }
  const until = _devFlags.get(key);
  if (until && until > Date.now()) return true;
  if (until) _devFlags.delete(key);
  return false;
}

export async function isPromoLockedOut(userId: string): Promise<boolean> {
  if (process.env.NODE_ENV === 'production' && !isRedisConfigured) return true; // fail closed (M-1)
  return hasFlag(`promo_lock:${userId}`);
}

/**
 * Call when a promo code was rejected as invalid. After PROMO_INVALID_LIMIT invalid codes within
 * an hour, promo codes are refused for that student for PROMO_LOCKOUT_MS.
 */
export async function recordInvalidPromoAttempt(userId: string): Promise<{ lockedOut: boolean }> {
  const r = await checkRateLimitAsync(`promo_invalid:${userId}`, {
    limit: PROMO_INVALID_LIMIT,
    windowMs: PROMO_INVALID_WINDOW_MS,
  });
  if (r.remaining > 0 && r.allowed) return { lockedOut: false };
  await setFlag(`promo_lock:${userId}`, PROMO_LOCKOUT_MS);
  return { lockedOut: true };
}

/**
 * Sifalo webhook callback: 30 attempts per minute, keyed by IP only (no user context available).
 */
export async function checkSifaloCallbackRateLimit(ip: string): Promise<RateLimitResult> {
  return checkRateLimitAsync(
    `sifalo_webhook:${ip}`,
    { limit: 30, windowMs: 60 * 1000 }
  );
}

/**
 * Auth endpoints: 5 attempts per 15 minutes.
 */
export async function checkAuthRateLimit(identifier: string): Promise<RateLimitResult> {
  return checkRateLimitAsync(`auth:${identifier}`, { limit: 5, windowMs: 15 * 60 * 1000, failClosed: true });
}

/**
 * Public API routes (e.g. newsletter subscribe): 60 attempts per minute.
 */
export async function checkPublicApiRateLimit(identifier: string): Promise<RateLimitResult> {
  return checkRateLimitAsync(`public_api:${identifier}`, { limit: 60, windowMs: 60 * 1000 });
}

/**
 * Admin login: 5 attempts per 15 minutes keyed by IP.
 */
export async function checkAdminLoginRateLimit(ip: string): Promise<RateLimitResult> {
  return checkRateLimitAsync(`admin_login:${ip}`, { limit: 5, windowMs: 15 * 60 * 1000, failClosed: true });
}
