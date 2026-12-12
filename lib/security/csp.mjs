/**
 * Plan 7 (audit M-9): the site's Content Security Policy.
 *
 * Shipped as Content-Security-Policy-Report-Only first: browsers report what the policy WOULD
 * block (to /api/csp-report) without blocking anything. After about a week of clean reports it
 * can be switched to the enforcing header (CSP_ENFORCE=true).
 *
 * Plain JavaScript (.mjs) because next.config.mjs imports it. Service hosts come from the same
 * environment variables the services use, so changing an account needs no code change.
 */

/** Clerk's frontend API host, decoded from the publishable key (pk_test_/pk_live_ + base64("host$")). */
export function clerkFrontendApi(publishableKey) {
  if (!publishableKey || typeof publishableKey !== 'string') return null;
  const encoded = publishableKey.replace(/^pk_(test|live)_/, '');
  try {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8').replace(/\$$/, '');
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

const unique = (list) => [...new Set(list.filter(Boolean))];

/** The policy as an object of directive -> sources (exported for tests). */
export function cspDirectives(env = process.env) {
  const clerk = clerkFrontendApi(env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
  const clerkOrigins = unique([
    clerk && `https://${clerk}`,
    'https://*.clerk.accounts.dev',
    'https://*.clerk.com',
  ]);
  const posthog = hostOf(env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com');
  const posthogOrigins = unique([posthog && `https://${posthog}`, 'https://*.posthog.com']);
  const sentry = hostOf(env.NEXT_PUBLIC_SENTRY_DSN);
  const pusherCluster = /^[a-z0-9-]+$/i.test(env.NEXT_PUBLIC_PUSHER_CLUSTER || '') ? env.NEXT_PUBLIC_PUSHER_CLUSTER : 'mt1';

  return {
    'default-src': ["'self'"],
    // Next.js inlines small scripts; a nonce setup would allow dropping 'unsafe-inline' later.
    'script-src': unique(["'self'", "'unsafe-inline'", ...clerkOrigins, 'https://challenges.cloudflare.com', ...posthogOrigins]),
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': unique([
      "'self'",
      'data:',
      'blob:',
      'https://img.clerk.com',
      'https://utfs.io',
      'https://*.ufs.sh',
      'https://image.mux.com',
      'https://images.unsplash.com',
      'https://api.dicebear.com',
      'https://img.shields.io',
    ]),
    'font-src': ["'self'", 'data:'],
    'media-src': ["'self'", 'blob:', 'https://*.mux.com'],
    'connect-src': unique([
      "'self'",
      ...clerkOrigins,
      ...posthogOrigins,
      sentry && `https://${sentry}`,
      'https://*.ingest.sentry.io',
      'https://*.ingest.us.sentry.io',
      'https://*.mux.com',
      'https://*.litix.io',
      'https://utfs.io',
      'https://*.ufs.sh',
      'https://*.uploadthing.com',
      `wss://ws-${pusherCluster}.pusher.com`,
      `https://sockjs-${pusherCluster}.pusher.com`,
    ]),
    'frame-src': unique(["'self'", ...clerkOrigins, 'https://challenges.cloudflare.com']),
    'worker-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': unique(["'self'", ...clerkOrigins]),
    'frame-ancestors': ["'self'"],
    'report-uri': ['/api/csp-report'],
    'report-to': ['csp'],
  };
}

export function buildCsp(env = process.env) {
  return Object.entries(cspDirectives(env))
    .map(([directive, sources]) => `${directive} ${sources.join(' ')}`)
    .join('; ');
}

/** The response headers: report-only by default, enforced when CSP_ENFORCE=true. */
export function cspHeaders(env = process.env) {
  const enforce = env.CSP_ENFORCE === 'true';
  return [
    { key: enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only', value: buildCsp(env) },
    { key: 'Reporting-Endpoints', value: 'csp="/api/csp-report"' },
  ];
}
