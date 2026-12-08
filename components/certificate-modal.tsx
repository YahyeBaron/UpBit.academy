'use client';

import React, { useRef, useState } from 'react';
import { Printer, X, Check, ShieldCheck, Sparkles, Download } from 'lucide-react';
import Logo from '@/components/logo';
import { certificateUrl } from '@/lib/brand';

interface CertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentName?: string;
  courseTitle?: string;
  instructorName?: string;
  completionDate?: string;
  certificateId?: string;
}

export default function CertificateModal({
  isOpen,
  onClose,
  studentName = 'Alex Mercer',
  courseTitle = 'Full-Stack Next.js 15 & React 19 Masterclass',
  instructorName = 'Sarah Lin & Yahye Baron',
  completionDate = 'July 30, 2026',
  certificateId = 'BITSCHOLAR-CERT-NEXT15-99824',
}: CertificateModalProps) {
  const certRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handlePrintDownload = () => {
    setDownloading(true);
    setTimeout(() => {
      window.print();
      setDownloading(false);
    }, 300);
  };

  const copyVerifyLink = () => {
    navigator.clipboard.writeText(certificateUrl(certificateId));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-page/90 backdrop-blur-md p-4 overflow-y-auto font-sans">
      <div className="relative bg-panel border border-ice/30 rounded-3xl p-6 sm:p-10 max-w-4xl w-full text-center space-y-6 shadow-2xl my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-page hover:bg-panel-raised text-white/75 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex items-center justify-center gap-2 text-xs font-bold text-ice bg-ice/15 border border-ice/30 rounded-full px-4 py-1.5 w-max mx-auto">
          <Sparkles size={14} /> Official Verified BitScholar Academy Certificate
        </div>

        <div
          ref={certRef}
          className="certificate-print-area relative bg-page border-4 border-ice/40 rounded-2xl p-6 sm:p-12 text-center text-white shadow-2xl overflow-hidden my-4 print:bg-white print:text-brand-navy print:border-brand-navy print:shadow-none"
        >
          <div className="absolute top-3 left-3 w-12 h-12 border-t-2 border-l-2 border-ice/60 rounded-tl-lg" />
          <div className="absolute top-3 right-3 w-12 h-12 border-t-2 border-r-2 border-ice/60 rounded-tr-lg" />
          <div className="absolute bottom-3 left-3 w-12 h-12 border-b-2 border-l-2 border-ice/60 rounded-bl-lg" />
          <div className="absolute bottom-3 right-3 w-12 h-12 border-b-2 border-r-2 border-ice/60 rounded-br-lg" />

          <div className="space-y-2 relative z-10">
            {/* Brand kit logo: for-dark-bg on screen, for-light-bg on paper */}
            <div className="flex justify-center">
              <Logo kind="horizontal" tone="for-dark-bg" width={200} className="print:hidden" />
              <Logo kind="horizontal" tone="for-light-bg" width={200} className="hidden print:inline-flex" />
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white print:text-brand-navy">
              Certificate of Completion, BitScholar Academy
            </h1>
            <p className="text-xs text-white/65 tracking-wider uppercase pt-1 print:text-brand-slate">This document certifies that</p>
          </div>

          <div className="py-6 relative z-10">
            <h2 className="text-3xl sm:text-5xl font-black text-white print:text-brand-navy tracking-wide border-b-2 border-ice/35 pb-3 max-w-xl mx-auto font-serif">
              {studentName}
            </h2>
          </div>

          <div className="space-y-3 max-w-2xl mx-auto relative z-10">
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              has successfully completed all requirements, lectures, and interactive code exercises for the premier curriculum:
            </p>
            <h3 className="text-lg sm:text-2xl font-bold text-ice tracking-tight font-sans">
              &quot;{courseTitle}&quot;
            </h3>
          </div>

          <div className="pt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end relative z-10 border-t border-ice/15 mt-8">
            <div className="text-left space-y-1">
              <div className="h-8 font-serif italic text-ice text-lg border-b border-ice/25 pb-1">
                {instructorName}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/65 print:text-brand-slate">Lead Instructor</p>
            </div>

            <div className="flex flex-col items-center justify-center">
              {/* Brand icon as a small seal next to the signature */}
              <Logo kind="icon" tone="for-dark-bg" height={48} alt="BitScholar Academy seal" className="print:hidden" />
              <Logo kind="icon" tone="for-light-bg" height={48} alt="BitScholar Academy seal" className="hidden print:inline-flex" />
              <span className="text-[9px] font-mono text-white/65 print:text-brand-slate">Issued: {completionDate}</span>
            </div>

            <div className="text-right space-y-1">
              <div className="font-mono text-xs text-ice bg-ice/15 border border-ice/30 px-2 py-1 rounded-md inline-block">
                ID: {certificateId}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/65 print:text-brand-slate">Verification Code</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            onClick={copyVerifyLink}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-page border border-ice/25 text-xs font-semibold text-white/80 hover:text-white hover:border-ice transition-colors"
          >
            {copied ? <Check size={14} className="text-ice" /> : <ShieldCheck size={14} />}
            {copied ? 'Verification Link Copied!' : 'Copy Verification Link'}
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-page border border-ice/20 hover:border-ice text-xs font-bold text-white/80 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handlePrintDownload}
              disabled={downloading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-white font-bold text-xs shadow-xl shadow-brand-coral/25 transition-all"
            >
              {downloading ? <Printer size={14} className="animate-spin" /> : <Download size={14} />}
              {downloading ? 'Preparing PDF…' : 'Download Official PDF Certificate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
