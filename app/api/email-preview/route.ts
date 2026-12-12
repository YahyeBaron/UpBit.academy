import { NextRequest, NextResponse } from 'next/server';
import { BRAND } from '@/lib/brand';
import { getAdminSession } from '@/lib/admin-auth';

const C = BRAND.colors;
const MUTED = 'rgba(255, 255, 255, 0.7)';
import {
  renderWelcomeEmail,
  renderEnrollmentReceiptEmail,
  renderCertificateIssuedEmail,
  renderOperationalAlertEmail,
} from '@/lib/email-templates';

/**
 * GET /api/email-preview — renders sample emails for design checks. Plan 8 (L-1): sample data only
 * (no real names or addresses); in production only for an active admin-panel session (404 otherwise).
 */
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === 'production' && !(await getAdminSession())) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const { searchParams } = new URL(req.url);
  const template = searchParams.get('template') || 'welcome';
  const format = searchParams.get('format') || 'html';

  let rendered: { subject: string; html: string; text: string };

  switch (template) {
    case 'receipt':
      rendered = renderEnrollmentReceiptEmail({
        recipientEmail: 'student@example.com',
        courseTitle: 'Full-Stack Next.js 15, Three.js Shaders & Cloud Architecture',
        amountPaid: 49.0,
        transactionRef: 'EST-884920',
        provider: 'ZAAD Pay',
        courseUrl: '/courses/full-stack-nextjs',
      });
      break;

    case 'certificate':
      rendered = renderCertificateIssuedEmail({
        recipientEmail: 'student@example.com',
        courseTitle: 'Full-Stack Next.js 15, Three.js Shaders & Cloud Architecture',
        studentName: 'Sample Student',
        verificationCode: 'CERT-SAMPLE-0000-0000',
        certificateId: 'cert_sample',
      });
      break;

    case 'alert':
      rendered = renderOperationalAlertEmail({
        subject: 'Real-Time Telemetry: Pipeline Verified',
        message: 'Resend email automation gateway has passed all transactional and idempotency verification checks.',
        details: JSON.stringify(
          {
            gateway: 'Resend REST v1',
            status: 'HEALTHY',
            recipient: 'student@example.com',
            timestamp: new Date().toISOString(),
          },
          null,
          2
        ),
      });
      break;

    case 'welcome':
    default:
      rendered = renderWelcomeEmail({
        recipientEmail: 'student@example.com',
        unsubscribeUrl: 'http://localhost:3000/api/unsubscribe?email=student@example.com&token=sample_token',
      });
      break;
  }

  if (format === 'text') {
    return new NextResponse(rendered.text, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  // Inject a small preview banner at the top of the HTML to switch templates
  const previewNav = `
    <div style="background: ${C.panel}; border-bottom: 1px solid rgba(255, 255, 255, 0.1); padding: 10px 20px; font-family: -apple-system, BlinkMacSystemFont, sans-serif; font-size: 13px; display: flex; justify-content: space-between; align-items: center; color: ${MUTED}; position: sticky; top: 0; z-index: 1000;">
      <div>
        <strong style="color: ${C.sky};">Email preview</strong>: <span style="color: ${C.white};">${rendered.subject}</span>
      </div>
      <div style="display: flex; gap: 12px;">
        <a href="?template=welcome" style="color: ${template === 'welcome' ? C.sky : MUTED}; text-decoration: none; font-weight: ${template === 'welcome' ? 'bold' : 'normal'};">1. Welcome</a>
        <a href="?template=receipt" style="color: ${template === 'receipt' ? C.sky : MUTED}; text-decoration: none; font-weight: ${template === 'receipt' ? 'bold' : 'normal'};">2. Receipt</a>
        <a href="?template=certificate" style="color: ${template === 'certificate' ? C.sky : MUTED}; text-decoration: none; font-weight: ${template === 'certificate' ? 'bold' : 'normal'};">3. Certificate</a>
        <a href="?template=alert" style="color: ${template === 'alert' ? C.sky : MUTED}; text-decoration: none; font-weight: ${template === 'alert' ? 'bold' : 'normal'};">4. Alert</a>
        <span style="color: rgba(255, 255, 255, 0.3);">|</span>
        <a href="?template=${template}&format=text" style="color: ${MUTED}; text-decoration: none;">View plain text</a>
      </div>
    </div>
  `;

  const finalHtml = rendered.html.replace('<body ', `<body `).replace(/<body[^>]*>/i, (match) => `${match}\n${previewNav}`);

  return new NextResponse(finalHtml, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
