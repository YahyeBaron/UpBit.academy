/**
 * Follow-up fixes (code only): FU-1 (Sifalo tests use throwaway data), FU-3 (CS50 seed updates the
 * curriculum in place), FU-4 / FU-5 (e2e tests), FU-8 (Sifalo webhook needs a currency),
 * FU-16 (code playground runs in a sandboxed frame, no eval).
 */
import { test, describe } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import React from 'react';

(globalThis as { React?: typeof React }).React = React;
const read = (f: string) => readFileSync(f, 'utf8');

describe('FU-16: code playground', () => {
  test('student JavaScript runs in a hidden sandboxed iframe, never with new Function in the page', () => {
    const src = read('components/code-sandbox.tsx');
    assert.ok(!/new Function\(/.test(src));
    assert.ok(/title="JavaScript runner" sandbox="allow-scripts"/.test(src));
    assert.ok(!/sandbox="[^"]*allow-same-origin/.test(src), 'opaque origin: no access to the page or its cookies');
    assert.ok(src.includes('event.source !== runnerRef.current?.contentWindow'), 'only messages from our runner');
  });

  test('the runner document injects the code as text, escapes </script>, tags messages with the run id', async () => {
    const { buildRunnerDocument, RUN_TIMEOUT_MS } = await import('../components/code-sandbox.tsx');
    const doc = buildRunnerDocument('console.log("</script><b>x</b>")', 'run-"7"');
    assert.ok(doc.includes('<\\/script><b>x</b>'), 'student </script> cannot end the script early');
    assert.strictEqual((doc.match(/<\/script>/g) || []).length, 3, 'only the runner closes its three scripts');
    assert.ok(doc.includes(JSON.stringify('run-"7"')), 'run id embedded as a JSON string');
    assert.ok(!/\beval\(|new Function/.test(doc), 'no eval, so an enforced CSP allows it');
    assert.strictEqual(RUN_TIMEOUT_MS, 5000);
  });
});

describe('FU-8: Sifalo webhook currency', () => {
  test('a webhook without a currency is rejected, never assumed to be USD', () => {
    const src = read('app/api/webhooks/sifalo/route.ts');
    assert.ok(src.includes("currency: z.string().trim().min(3, 'currency is required').max(10),"));
    assert.ok(!src.includes(".default('USD')"));
  });
});

describe('FU-3: CS50 seed script', () => {
  test('updates the curriculum in place instead of deleting it', () => {
    const src = read('scripts/seed-cs50-series.ts');
    assert.ok(!src.includes('curriculumSection.deleteMany'));
    assert.ok(src.includes('syncCurriculum('));
  });
});

describe('FU-1: Sifalo test data', () => {
  test('uses throwaway users and uniquely named courses, cleaned up afterwards', () => {
    const src = read('tests/sifalo-enrollment-security.test.ts');
    assert.ok(!/test_sifalo_(pending|fail)_user|sifalo-audit-test-course|sifalo-fail-cleanup-course/.test(src));
    assert.ok(src.includes('await deleteTestUsers(userIds);'));
  });
});

describe('FU-4 / FU-5: browser tests', () => {
  test('no test opens the non-existent /pricing page; the homepage test waits for the HTML only', () => {
    assert.ok(!read('e2e/checkout-flow.spec.ts').includes("goto('/pricing')"));
    assert.ok(read('e2e/quiz-flow.spec.ts').includes("page.goto('/', { waitUntil: 'domcontentloaded' })"));
  });
});
