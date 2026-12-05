import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#050914] text-white flex flex-col justify-center">
      <main className="flex-1 flex items-center justify-center">{children}</main>
    </div>
  );
}
