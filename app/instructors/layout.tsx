import Navbar from '@/components/navbar';
import Footer from '@/components/footer';

export default function InstructorsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#050914] text-white flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
