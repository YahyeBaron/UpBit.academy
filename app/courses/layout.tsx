import type { ReactNode } from 'react';

export default function CoursesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-page text-white flex flex-col font-sans">
      {children}
    </div>
  );
}
