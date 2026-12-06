'use client';

import React, { useRef, useState } from 'react';
import { Printer, X, Check, ShieldCheck, Sparkles, Download } from 'lucide-react';
import Image from 'next/image';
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
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#050914]/90 backdrop-blur-md p-4 overflow-y-auto font-sans">
      <div className="relative bg-[#0A1124] border border-[#A8D8FF]/30 rounded-3xl p-6 sm:p-10 max-w-4xl w-full text-center space-y-6 shadow-2xl my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-[#050914] hover:bg-[#101B36] text-white/75 hover:text-white transition-colors"
        >
          <X size={18} />
        </button>

        <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#A8D8FF] bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 rounded-full px-4 py-1.5 w-max mx-auto">
          <Sparkles size={14} /> Official Verified BitScholar Academy Certificate
        </div>

        <div
          ref={certRef}
          className="certificate-print-area relative bg-[#050914] border-4 border-[#A8D8FF]/40 rounded-2xl p-6 sm:p-12 text-center text-white shadow-2xl overflow-hidden my-4"
        >
          <div className="absolute top-3 left-3 w-12 h-12 border-t-2 border-l-2 border-[#A8D8FF]/60 rounded-tl-lg" />
          <div className="absolute top-3 right-3 w-12 h-12 border-t-2 border-r-2 border-[#A8D8FF]/60 rounded-tr-lg" />
          <div className="absolute bottom-3 left-3 w-12 h-12 border-b-2 border-l-2 border-[#A8D8FF]/60 rounded-bl-lg" />
          <div className="absolute bottom-3 right-3 w-12 h-12 border-b-2 border-r-2 border-[#A8D8FF]/60 rounded-br-lg" />

          <div className="space-y-2 relative z-10">
            <div className="flex items-center justify-center gap-3 text-[#A8D8FF] font-extrabold tracking-widest text-xs uppercase">
              <Image
                src="/assets/real-logos/bitscholar-mark-sample-dark.png"
                alt="BitScholar Academy"
                width={23}
                height={30}
                sizes="23px"
                unoptimized
                className="object-contain"
              />
              BitScholar Academy — Institute of Technology
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white uppercase">
              Certificate of Completion
            </h1>
            <p className="text-xs text-white/65 tracking-wider uppercase pt-1">This document certifies that</p>
          </div>

          <div className="py-6 relative z-10">
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-wide border-b-2 border-[#A8D8FF]/35 pb-3 max-w-xl mx-auto font-serif">
              {studentName}
            </h2>
          </div>

          <div className="space-y-3 max-w-2xl mx-auto relative z-10">
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              has successfully completed all requirements, lectures, and interactive code exercises for the premier curriculum:
            </p>
            <h3 className="text-lg sm:text-2xl font-bold text-[#A8D8FF] tracking-tight font-sans">
              &quot;{courseTitle}&quot;
            </h3>
          </div>

          <div className="pt-10 grid grid-cols-1 sm:grid-cols-3 gap-6 items-end relative z-10 border-t border-[#A8D8FF]/15 mt-8">
            <div className="text-left space-y-1">
              <div className="h-8 font-serif italic text-[#A8D8FF] text-lg border-b border-[#A8D8FF]/25 pb-1">
                {instructorName}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/65">Lead Instructor</p>
            </div>

            <div className="flex flex-col items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-[#A8D8FF] p-0.5 shadow-lg flex items-center justify-center mb-1">
                <div className="w-full h-full rounded-full bg-[#050914] flex flex-col items-center justify-center border border-[#A8D8FF]/40">
                  <ShieldCheck size={24} className="text-[#A8D8FF]" />
                  <span className="text-[7px] font-black text-white uppercase tracking-tighter">VERIFIED</span>
                </div>
              </div>
              <span className="text-[9px] font-mono text-white/65">Issued: {completionDate}</span>
            </div>

            <div className="text-right space-y-1">
              <div className="font-mono text-xs text-[#A8D8FF] bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 px-2 py-1 rounded-md inline-block">
                ID: {certificateId}
              </div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-white/65">Verification Code</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            onClick={copyVerifyLink}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#050914] border border-[#A8D8FF]/25 text-xs font-semibold text-white/80 hover:text-white hover:border-[#A8D8FF] transition-colors"
          >
            {copied ? <Check size={14} className="text-[#A8D8FF]" /> : <ShieldCheck size={14} />}
            {copied ? 'Verification Link Copied!' : 'Copy Verification Link'}
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-[#050914] border border-[#A8D8FF]/20 hover:border-[#A8D8FF] text-xs font-bold text-white/80 transition-colors"
            >
              Close
            </button>
            <button
              onClick={handlePrintDownload}
              disabled={downloading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-xs shadow-xl shadow-[#FF4D5A]/25 transition-all"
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
