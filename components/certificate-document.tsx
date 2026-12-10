import Logo from '@/components/logo';
import { BRAND } from '@/lib/brand';

/**
 * The certificate itself, laid out like the brand kit's print template
 * (11-Print-Templates/certificate-A4-landscape.svg): white paper, navy frame, stacked logo at the
 * top, "Certificate of Completion", coral line under the name, and the icon as a seal between
 * the signature and the date. Same on screen and on paper (browser print, A4 landscape).
 */
export interface CertificateDocumentProps {
  studentName: string;
  courseTitle: string;
  /** Already formatted, e.g. "16 August 2026". */
  issuedDate: string;
  certificateId: string;
  /** Who signs; defaults to the academy itself ("awarded by BitScholar Academy"). */
  signatory?: string;
  signatoryTitle?: string;
}

/** "16 August 2026": the template's date format. */
export function formatCertificateDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

export default function CertificateDocument({
  studentName,
  courseTitle,
  issuedDate,
  certificateId,
  signatory,
  signatoryTitle,
}: CertificateDocumentProps) {
  const signedBy = signatory ? `${signatory}${signatoryTitle ? `, ${signatoryTitle}` : ''}` : `Awarded by ${BRAND.name}`;
  return (
    <div className="certificate-document w-full bg-brand-white p-2 sm:p-3 text-brand-navy font-sans shadow-2xl print:shadow-none border-[6px] border-brand-navy sm:aspect-[297/210] print:aspect-[297/210]">
      <div className="flex h-full flex-col items-center border-2 border-brand-mist px-6 py-8 text-center sm:px-14 sm:py-10">
        <Logo kind="stacked" tone="for-light-bg" width={150} priority />

        <h1 className="mt-4 font-heading text-sm font-medium uppercase tracking-[0.35em] text-brand-navy sm:text-lg">
          Certificate of Completion
        </h1>
        <p className="mt-4 text-sm text-brand-slate sm:text-base">This certifies that</p>

        <p className="mt-3 w-full max-w-xl border-b-2 border-brand-coral pb-2 font-heading text-3xl font-bold leading-tight text-brand-navy sm:text-5xl">
          {studentName}
        </p>

        <p className="mt-5 text-sm text-brand-slate sm:text-base">has successfully completed</p>
        <p className="mt-2 font-heading text-xl font-semibold text-brand-navy sm:text-2xl">{courseTitle}</p>

        <div className="mt-auto grid w-full grid-cols-1 items-end gap-6 pt-10 sm:grid-cols-3">
          <div className="text-center">
            <div className="mx-auto w-4/5 border-t-2 border-brand-navy" />
            <p className="mt-2 text-xs text-brand-slate sm:text-sm">{signedBy}</p>
          </div>
          <div className="flex justify-center">
            {/* Brand icon as the seal between the signature and the date */}
            <Logo kind="icon" tone="for-light-bg" height={72} alt={`${BRAND.name} seal`} />
          </div>
          <div className="text-center">
            <div className="mx-auto w-4/5 border-t-2 border-brand-navy" />
            <p className="mt-2 text-xs text-brand-slate sm:text-sm">Date: {issuedDate}</p>
          </div>
        </div>
        <p className="mt-4 text-[11px] text-brand-slate/80">Certificate ID: {certificateId}</p>
      </div>
    </div>
  );
}
