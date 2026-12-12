/**
 * Plan 7 part C regression tests (audit M-9): the Content Security Policy is sent report-only,
 * covers the services the site uses, and violation reports are summarized without full URLs.
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { buildCsp, clerkFrontendApi, cspDirectives, cspHeaders } from '../lib/security/csp.mjs';
import { summarizeCspReports } from '../lib/security/csp-report.ts';

const pk = (host: string) => `pk_test_${Buffer.from(`${host}$`).toString('base64')}`;

describe('M-9: the policy', () => {
  test('Clerk’s frontend host is read from the publishable key', () => {
    assert.strictEqual(clerkFrontendApi(pk('example-12.clerk.accounts.dev')), 'example-12.clerk.accounts.dev');
    assert.strictEqual(clerkFrontendApi(`pk_live_${Buffer.from('clerk.bitscholar.academy$').toString('base64')}`), 'clerk.bitscholar.academy');
    assert.strictEqual(clerkFrontendApi(''), null);
    assert.strictEqual(clerkFrontendApi('pk_test_!!!'), null);
  });

  test('allows the services the site uses, from the environment', () => {
    const d = cspDirectives({
      NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: pk('example-12.clerk.accounts.dev'),
      NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
      NEXT_PUBLIC_SENTRY_DSN: 'https://abc@o1.ingest.de.sentry.io/1',
      NEXT_PUBLIC_PUSHER_CLUSTER: 'eu',
    });
    assert.ok(d['script-src'].includes('https://example-12.clerk.accounts.dev'));
    assert.ok(d['connect-src'].includes('https://eu.i.posthog.com'));
    assert.ok(d['connect-src'].includes('https://o1.ingest.de.sentry.io'));
    assert.ok(d['connect-src'].includes('wss://ws-eu.pusher.com'));
    assert.ok(d['media-src'].includes('https://*.mux.com'), 'Mux video');
    assert.ok(d['img-src'].includes('https://*.ufs.sh') && d['img-src'].includes('https://img.clerk.com'));
    assert.ok(d['frame-src'].includes('https://challenges.cloudflare.com'), 'Clerk bot check');
  });

  test('locks down the risky defaults', () => {
    const d = cspDirectives({});
    assert.deepStrictEqual(d['object-src'], ["'none'"]);
    assert.deepStrictEqual(d['base-uri'], ["'self'"]);
    assert.deepStrictEqual(d['frame-ancestors'], ["'self'"]);
    assert.ok(!d['script-src'].includes("'unsafe-eval'"), 'no eval (the code playground is a follow-up)');
    assert.ok(buildCsp({}).includes('report-uri /api/csp-report'));
  });

  test('report-only by default; enforced only with CSP_ENFORCE=true', () => {
    assert.strictEqual(cspHeaders({})[0].key, 'Content-Security-Policy-Report-Only');
    assert.strictEqual(cspHeaders({ CSP_ENFORCE: 'true' })[0].key, 'Content-Security-Policy');
    assert.ok(readFileSync('next.config.mjs', 'utf8').includes('...cspHeaders()'));
  });
});

describe('M-9: violation reports', () => {
  test('old and new report formats are reduced to directive, host and page (no full URLs)', () => {
    const legacy = summarizeCspReports({
      'csp-report': {
        'document-uri': 'https://www.bitscholar.academy/courses/x/learn?token=secret',
        'violated-directive': 'script-src-elem',
        'blocked-uri': 'https://evil.example/a.js?key=secret',
      },
    });
    assert.deepStrictEqual(legacy, [{ directive: 'script-src-elem', blocked: 'evil.example', page: '/courses/x/learn', disposition: 'report' }]);

    const modern = summarizeCspReports([
      { type: 'csp-violation', body: { documentURL: 'https://www.bitscholar.academy/', effectiveDirective: 'script-src', blockedURL: 'eval', disposition: 'report' } },
    ]);
    assert.deepStrictEqual(modern, [{ directive: 'script-src', blocked: 'eval', page: '/', disposition: 'report' }]);
  });

  test('anything else is ignored', () => {
    assert.deepStrictEqual(summarizeCspReports(null), []);
    assert.deepStrictEqual(summarizeCspReports({ hello: 'world' }), []);
    assert.deepStrictEqual(summarizeCspReports([1, 'x', { body: null }]), []);
  });

  test('the endpoint caps size, rate limits and stores nothing', () => {
    const src = readFileSync('app/api/csp-report/route.ts', 'utf8');
    assert.ok(src.includes('MAX_BODY_BYTES = 16 * 1024'));
    assert.ok(src.includes('checkPublicApiRateLimit(`csp_report:${getClientIp(req.headers)}`)'));
    assert.ok(!src.includes('prisma'));
  });
});
