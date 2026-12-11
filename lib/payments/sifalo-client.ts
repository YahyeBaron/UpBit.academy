/**
 * Network calls to Sifalo Pay (server only). Shared by the checkout route and the nightly
 * payment reconciliation (plan 4.2).
 */
import { getSifaloAuthHeaders } from '@/lib/sifalo-config';
import { captureException } from '@/lib/telemetry';

export const SIFALO_GATEWAY_URL = 'https://api.sifalopay.com/gateway/';
export const SIFALO_VERIFY_URL = 'https://api.sifalopay.com/gateway/verify.php';

/** Asks Sifalo about an order; null on a network or HTTP error. */
export async function callSifaloVerify(body: Record<string, string>): Promise<any | null> {
  try {
    const res = await fetch(SIFALO_VERIFY_URL, {
      method: 'POST',
      headers: getSifaloAuthHeaders(),
      body: JSON.stringify(body),
    });
    if (!res.ok) return null;
    return await res.json().catch(() => null);
  } catch (err) {
    captureException(err, { endpoint: 'Sifalo verify call' });
    return null;
  }
}
