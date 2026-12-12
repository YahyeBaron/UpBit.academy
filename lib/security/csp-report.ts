/**
 * Plan 7 (M-9): reduces browser CSP violation reports (old `application/csp-report` format and the
 * Reporting API `application/reports+json` format) to a short, privacy-safe summary: the directive,
 * the blocked host (not the full URL, which can carry tokens) and the page path.
 */
export type CspReportSummary = { directive: string; blocked: string; page: string; disposition: string };

const clip = (v: unknown, n = 120) => (typeof v === 'string' ? v.slice(0, n) : '');

function hostOrKeyword(value: unknown): string {
  const v = clip(value, 500);
  if (!v) return '';
  if (/^(inline|eval|data|blob|self|wasm-eval|trusted-types-[a-z]+)$/i.test(v)) return v;
  try {
    const u = new URL(v);
    return u.protocol === 'data:' || u.protocol === 'blob:' ? u.protocol.replace(':', '') : u.host;
  } catch {
    return clip(v, 60);
  }
}

function pathOf(value: unknown): string {
  try {
    return new URL(clip(value, 500)).pathname.slice(0, 120);
  } catch {
    return '';
  }
}

export function summarizeCspReports(body: unknown): CspReportSummary[] {
  const items: Record<string, unknown>[] = [];
  if (Array.isArray(body)) {
    for (const r of body) {
      const b = (r as { body?: unknown })?.body;
      if (b && typeof b === 'object') items.push(b as Record<string, unknown>);
    }
  } else if (body && typeof body === 'object' && 'csp-report' in body) {
    const r = (body as Record<string, unknown>)['csp-report'];
    if (r && typeof r === 'object') items.push(r as Record<string, unknown>);
  }
  return items.map((r) => ({
    directive: clip(r.effectiveDirective ?? r['effective-directive'] ?? r['violated-directive'], 60),
    blocked: hostOrKeyword(r.blockedURL ?? r['blocked-uri']),
    page: pathOf(r.documentURL ?? r['document-uri']),
    disposition: clip(r.disposition ?? 'report', 20),
  }));
}
