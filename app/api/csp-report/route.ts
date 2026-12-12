import { NextResponse } from 'next/server';
import { checkPublicApiRateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/client-ip';
import { logger } from '@/lib/logger';
import { summarizeCspReports } from '@/lib/security/csp-report';

/**
 * POST /api/csp-report — browsers send Content Security Policy violation reports here (plan 7,
 * M-9). Report-only phase: each report is logged in short form (directive, blocked host, page)
 * so the policy can be checked before it is enforced. Never stores anything; capped and rate limited.
 */
const MAX_BODY_BYTES = 16 * 1024;

export async function POST(req: Request) {
  const limit = await checkPublicApiRateLimit(`csp_report:${getClientIp(req.headers)}`);
  if (!limit.allowed) return new NextResponse(null, { status: 429 });

  const text = await req.text().catch(() => '');
  if (!text || text.length > MAX_BODY_BYTES) return new NextResponse(null, { status: 204 });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  for (const report of summarizeCspReports(body).slice(0, 10)) {
    logger.warn('[CSP report]', report);
  }
  return new NextResponse(null, { status: 204 });
}
