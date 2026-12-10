import Link from 'next/link';
import { Home, ArrowLeft } from 'lucide-react';
import Logo from '@/components/logo';
import { ButtonLink, Label } from '@/components/ui';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-page text-white flex flex-col items-center justify-center p-4 text-center selection:bg-sky selection:text-page">
      <Link href="/" aria-label="BitScholar Academy home">
        <Logo kind="icon" tone="for-dark-bg" height={88} priority />
      </Link>
      <Label className="mb-3 mt-4 justify-center">Error 404</Label>
      <h1 className="mb-4 font-heading text-h2 font-bold text-white">Page not found</h1>

      <p className="max-w-md text-white/70 text-body mb-8">
        This page doesn&apos;t exist or has moved. Check the address, or go to the homepage or the courses.
      </p>

      <div className="flex flex-wrap gap-3 justify-center">
        <ButtonLink href="/" icon={<Home size={16} aria-hidden />}>
          Go to the homepage
        </ButtonLink>
        <ButtonLink href="/courses" variant="secondary" icon={<ArrowLeft size={16} aria-hidden />}>
          Browse courses
        </ButtonLink>
      </div>
    </div>
  );
}
