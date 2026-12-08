import React from 'react';
import Link from 'next/link';
import Logo from '@/components/logo';
import { notFound } from 'next/navigation';
import { findPublicCertificate } from '@/lib/certificates/public';
import { Award, ShieldCheck, CheckCircle2, ArrowLeft } from 'lucide-react';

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

  const formattedDate = new Date(certificate.issuedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-page text-white py-12 px-4 font-sans flex flex-col items-center justify-center print:bg-white print:py-0">
      <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 mb-8 print:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-xs font-bold text-white/75 hover:text-white px-4 py-2 rounded-xl bg-panel border border-ice/20 transition-colors"
        >
          <ArrowLeft size={14} /> Return to Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-ice bg-ice/15 border border-ice/30 px-3 py-1.5 rounded-xl">
            <CheckCircle2 size={14} /> Digitally Verified
          </div>
        </div>
      </div>

      <div className="w-full max-w-4xl rounded-3xl border-4 border-ice/35 bg-panel p-8 sm:p-14 relative shadow-2xl overflow-hidden print:border-brand-navy print:bg-white print:shadow-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.04] pointer-events-none">
          <Award size={450} className="text-ice" />
        </div>

        <div className="border border-ice/20 rounded-2xl p-6 sm:p-12 relative flex flex-col items-center text-center space-y-6 print:border-brand-navy/30">
          {/* Brand kit logo: for-dark-bg on screen, for-light-bg on paper */}
          <Logo kind="horizontal" tone="for-dark-bg" width={220} priority className="print:hidden" />
          <Logo kind="horizontal" tone="for-light-bg" width={220} className="hidden print:inline-flex" />

          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight print:text-brand-navy">
              Certificate of Completion, BitScholar Academy
            </h1>
            <p className="text-xs text-white/65 mt-2 print:text-brand-slate">This is to certify that</p>
          </div>

          <div className="py-2 border-b-2 border-ice/45 min-w-[240px] sm:min-w-[280px]">
            <h2 className="text-2xl sm:text-3xl font-black text-ice print:text-brand-navy">
              {certificate.user?.name}
            </h2>
          </div>

          <p className="text-sm text-white/80 max-w-lg leading-relaxed print:text-brand-slate">
            has successfully completed all requirements, practical projects, and assessments for the course
          </p>

          <h3 className="text-xl sm:text-2xl font-black text-white px-4 py-2 rounded-xl bg-page border border-ice/20 print:bg-white print:text-brand-navy print:border-brand-navy/30">
            {certificate.course?.title}
          </h3>

          <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full text-xs text-white/70 border-t border-ice/15">
            <div>
              <p className="text-[10px] uppercase font-bold text-ice/70 print:text-brand-slate">Issued On</p>
              <p className="font-bold text-white mt-0.5 print:text-brand-navy">{formattedDate}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-ice/70 print:text-brand-slate">Verification Code</p>
              <p className="font-mono text-ice font-bold mt-0.5 print:text-brand-navy">{certificate.verificationCode}</p>
            </div>
            <div className="flex flex-col items-center sm:items-end justify-center">
              {/* Brand icon as a small seal */}
              <Logo kind="icon" tone="for-dark-bg" height={44} alt="BitScholar Academy seal" className="print:hidden" />
              <Logo kind="icon" tone="for-light-bg" height={44} alt="BitScholar Academy seal" className="hidden print:inline-flex" />
              <div className="mt-1 flex items-center gap-1 text-[11px] font-bold text-ice print:text-brand-navy">
                <ShieldCheck size={14} /> BitScholar Verified Credential
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
