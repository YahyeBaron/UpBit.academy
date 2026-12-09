import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { findPublicCertificate } from '@/lib/certificates/public';
import CertificateDocument, { formatCertificateDate } from '@/components/certificate-document';
import { CheckCircle2, ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CertificateViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // H-2: only real certificates render; anything else is a 404 (no demo fallback).
  const certificate = await findPublicCertificate(id);
  if (!certificate) notFound();

  return (
    <div className="min-h-screen bg-page text-white py-12 px-4 font-sans flex flex-col items-center justify-center print:bg-white print:p-0">
      {/* Paper size for "Print / Save as PDF": the kit's certificate is A4 landscape. */}
      <style>{'@page { size: A4 landscape; margin: 10mm; }'}</style>
      <div className="w-full max-w-5xl flex flex-wrap items-center justify-between gap-4 mb-8 print:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-xs font-bold text-white/75 hover:text-white px-4 py-2 rounded-xl bg-panel border border-ice/20 transition-colors"
        >
          <ArrowLeft size={14} /> Return to dashboard
        </Link>
        <div className="flex items-center gap-1.5 text-xs font-bold text-ice bg-ice/15 border border-ice/30 px-3 py-1.5 rounded-xl">
          <CheckCircle2 size={14} /> Digitally verified
        </div>
      </div>

      <div className="w-full max-w-5xl">
        <CertificateDocument
          studentName={certificate.user?.name || 'BitScholar learner'}
          courseTitle={certificate.course?.title || ''}
          issuedDate={formatCertificateDate(certificate.issuedAt)}
          certificateId={certificate.verificationCode}
        />
      </div>
    </div>
  );
}
