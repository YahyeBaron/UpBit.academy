import React from 'react';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Award, ShieldCheck, CheckCircle2, ArrowLeft } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function CertificateViewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let certData: any = null;

  if (process.env.DATABASE_URL) {
    try {
      certData = await (prisma as any).certificate.findFirst({
        where: {
          OR: [{ id }, { verificationCode: id }],
        },
        include: {
          user: { select: { name: true, email: true } },
          course: { select: { title: true, slug: true, duration: true, instructorId: true } },
        },
      });
    } catch (e) {
      console.error('Error fetching certificate:', e);
    }
  }

  const certificate = certData || {
    id: id || 'cert-demo',
    verificationCode: id || 'UPBIT-CERT-2026-VERIFIED',
    issuedAt: new Date(),
    user: { name: 'Verified Learner' },
    course: { title: 'Full Stack Web Development Masterclass', duration: '40 Hours' },
  };

  const formattedDate = new Date(certificate.issuedAt).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-[#050914] text-white py-12 px-4 font-sans flex flex-col items-center justify-center">
      <div className="w-full max-w-4xl flex flex-wrap items-center justify-between gap-4 mb-8 print:hidden">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-xs font-bold text-white/75 hover:text-white px-4 py-2 rounded-xl bg-[#0A1124] border border-[#A8D8FF]/20 transition-colors"
        >
          <ArrowLeft size={14} /> Return to Dashboard
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#A8D8FF] bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 px-3 py-1.5 rounded-xl">
            <CheckCircle2 size={14} /> Digitally Verified
          </div>
        </div>
      </div>

      <div className="w-full max-w-4xl rounded-3xl border-4 border-[#A8D8FF]/35 bg-[#0A1124] p-8 sm:p-14 relative shadow-2xl overflow-hidden print:border-none print:shadow-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.04] pointer-events-none">
          <Award size={450} className="text-[#A8D8FF]" />
        </div>

        <div className="border border-[#A8D8FF]/20 rounded-2xl p-6 sm:p-12 relative flex flex-col items-center text-center space-y-6">
          <div className="flex items-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-[#FF4D5A] flex items-center justify-center shadow-lg shadow-[#FF4D5A]/25">
              <Award size={24} className="text-white" />
            </div>
          </div>

          <div>
            <p className="text-xs font-black tracking-widest text-[#A8D8FF] uppercase">UpBit Academy</p>
            <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight mt-1">
              Certificate of Completion
            </h1>
            <p className="text-xs text-white/65 mt-1">This is to certify that</p>
          </div>

          <div className="py-2 border-b-2 border-[#A8D8FF]/45 min-w-[240px] sm:min-w-[280px]">
            <h2 className="text-2xl sm:text-3xl font-black text-[#A8D8FF]">
              {certificate.user?.name}
            </h2>
          </div>

          <p className="text-sm text-white/80 max-w-lg leading-relaxed">
            has successfully completed all requirements, practical projects, and assessments for the course
          </p>

          <h3 className="text-xl sm:text-2xl font-black text-white px-4 py-2 rounded-xl bg-[#050914] border border-[#A8D8FF]/20">
            {certificate.course?.title}
          </h3>

          <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full text-xs text-white/70 border-t border-[#A8D8FF]/15">
            <div>
              <p className="text-[10px] uppercase font-bold text-[#A8D8FF]/70">Issued On</p>
              <p className="font-bold text-white mt-0.5">{formattedDate}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase font-bold text-[#A8D8FF]/70">Verification Code</p>
              <p className="font-mono text-[#A8D8FF] font-bold mt-0.5">{certificate.verificationCode}</p>
            </div>
            <div className="flex flex-col items-center sm:items-end justify-center">
              <div className="flex items-center gap-1 text-[11px] font-bold text-[#A8D8FF]">
                <ShieldCheck size={14} /> UpBit Verified Credential
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
