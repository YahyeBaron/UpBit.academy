/**
 * Sifalo Pay helpers shared by the checkout route, the verification service and the webhook
 * (plan 4.1: C-2, N-13, M-4, M-7). Pure functions: no database, no network.
 */
import { randomBytes } from 'node:crypto';

/** RFC 4648 base32 alphabet: uppercase letters and 2-7. */
const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const ORDER_ID_RANDOM_CHARS = 12;

/**
 * M-4: unguessable order IDs instead of the old clock-plus-non-crypto-random IDs.
 * "ORDER-" + 12 base32 characters from crypto randomness (60 bits): 18 characters, the same
 * length and character set as the old IDs (ORDER-MXCXSUB3-131), which Sifalo already accepts.
 * Every lookup is also scoped to the signed-in user (C-2), so an ID alone grants nothing.
 */
export function generateOrderId(): string {
  const bytes = randomBytes(ORDER_ID_RANDOM_CHARS);
  let id = 'ORDER-';
  for (const b of bytes) id += BASE32[b & 31]; // 256 is a multiple of 32: unbiased
  return id;
}

export const ORDER_ID_PATTERN = /^ORDER-[A-Z2-7]{12}$/;

export function mapChannelToGateway(channel: string): 'waafi' | 'edahab' | 'pbwallet' {
  const c = (channel || '').toUpperCase();
  if (c === 'EDAHAB') return 'edahab';
  if (c === 'PBWALLET') return 'pbwallet';
  return 'waafi';
}

/** Digits only, without the 252 country code or a leading 0. */
export function formatSifaloAccount(account: unknown): string {
  let clean = String(account ?? '').replace(/[^\d]/g, '');
  if (clean.startsWith('252')) clean = clean.slice(3);
  if (clean.startsWith('0')) clean = clean.slice(1);
  return clean;
}

export type AccountCheck = { ok: true; account: string } | { ok: false; error: string };

/**
 * M-7: the payer's wallet number is required and must look like a phone number.
 * There is no default: the gateway is never sent a placeholder account.
 */
export function validateSifaloAccount(account: unknown): AccountCheck {
  if (account === undefined || account === null || String(account).trim() === '') {
    return { ok: false, error: 'Your mobile wallet number is required.' };
  }
  if (/[^\d\s+()-]/.test(String(account))) {
    return { ok: false, error: 'The mobile wallet number may contain only digits.' };
  }
  const clean = formatSifaloAccount(account);
  if (clean.length < 7 || clean.length > 12) {
    return { ok: false, error: 'Enter a valid mobile wallet number.' };
  }
  return { ok: true, account: clean };
}

export function isGatewaySuccess(data: any): boolean {
  if (!data) return false;
  const code = String(data.code ?? '');
  return data.status === 'success' || code === '601';
}

/**
 * Sifalo 603 "Transaction is pending": the customer has not approved or cancelled yet
 * (for example the wallet PIN prompt is still open, or the wallet has a previous request
 * in flight). It is not a failure: the order stays PENDING and can be checked again.
 */
export function isGatewayPending(data: any): boolean {
  if (!data || isGatewaySuccess(data)) return false;
  const status = String(data.status ?? '').toLowerCase();
  return status === 'pending' || String(data.code ?? '') === '603';
}

/** A definite rejection (600 failed, 604 insufficient balance, ...). Never true for pending. */
export function isGatewayExplicitFailure(data: any): boolean {
  if (!data || isGatewaySuccess(data) || isGatewayPending(data)) return false;
  const status = String(data.status ?? '').toLowerCase();
  const code = String(data.code ?? '');
  return status === 'failed' || status === 'error' || status === 'cancelled' || (code !== '' && code !== '601');
}

/**
 * Canonical decimal string ("29", "29.5") for exact comparison, or null if `v` is not a
 * plain non-negative decimal. Accepts numbers, numeric strings and Prisma Decimals.
 */
export function canonicalAmount(v: unknown): string | null {
  if (v === null || v === undefined || typeof v === 'boolean') return null;
  if (typeof v === 'number' && !Number.isFinite(v)) return null;
  const s = String(v).trim();
  const m = /^(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return null;
  const int = m[1].replace(/^0+(?=\d)/, '');
  const frac = (m[2] ?? '').replace(/0+$/, '');
  return frac ? `${int}.${frac}` : int;
}

export type GatewayAmountCheck = { ok: true } | { ok: false; reason: string };

/**
 * C-2 / N-13: the gateway must report the amount and currency, and both must equal the order's.
 * Exact decimal comparison (no float rounding); a missing field is a mismatch.
 */
export function checkGatewayAmount(
  order: { finalAmount: unknown; currency?: string | null },
  gatewayAmount: unknown,
  gatewayCurrency: unknown
): GatewayAmountCheck {
  const expected = canonicalAmount(order.finalAmount);
  const actual = canonicalAmount(gatewayAmount);
  if (actual === null) return { ok: false, reason: 'Gateway did not report a valid amount.' };
  if (expected === null || actual !== expected) {
    return { ok: false, reason: `Gateway amount ${actual} does not match the order amount ${expected}.` };
  }
  if (typeof gatewayCurrency !== 'string' || gatewayCurrency.trim() === '') {
    return { ok: false, reason: 'Gateway did not report a currency.' };
  }
  const expectedCurrency = (order.currency || 'USD').toUpperCase();
  if (gatewayCurrency.trim().toUpperCase() !== expectedCurrency) {
    return { ok: false, reason: `Gateway currency ${gatewayCurrency} does not match the order currency ${expectedCurrency}.` };
  }
  return { ok: true };
}
