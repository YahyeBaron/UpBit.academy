'use client';

import React, { useRef, useState } from 'react';
import { Printer, X, Check, ShieldCheck, Sparkles, Download } from 'lucide-react';
import CertificateDocument from '@/components/certificate-document';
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
  completionDate = '30 July 2026',
  certificateId = 'CERT-DEMO-0000-0000-0000',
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
          <Sparkles size={14} /> Official BitScholar Academy certificate
        </div>

        <div ref={certRef} className="certificate-print-area my-4 text-left">
          <CertificateDocument
            studentName={studentName}
            courseTitle={courseTitle}
            issuedDate={completionDate}
            certificateId={certificateId}
            signatory={instructorName}
            signatoryTitle="Lead instructor"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            onClick={copyVerifyLink}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-page border border-ice/25 text-xs font-semibold text-white/80 hover:text-white hover:border-ice transition-colors"
          >
            {copied ? <Check size={14} className="text-ice" /> : <ShieldCheck size={14} />}
            {copied ? 'Verification link copied' : 'Copy verification link'}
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
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-xs shadow-xl shadow-brand-coral/25 transition-all"
            >
              {downloading ? <Printer size={14} className="animate-spin" /> : <Download size={14} />}
              {downloading ? 'Preparing PDF…' : 'Download PDF certificate'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
