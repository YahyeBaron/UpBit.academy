import { SignUp, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import Logo from '@/components/logo';

export default function SignupPage() {
  return (
    <section className="relative min-h-screen w-full flex items-center justify-center overflow-hidden pt-24 pb-20 bg-[#050914]">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 20%, rgba(168, 216, 255, 0.16), transparent 60%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md mx-auto px-4 flex flex-col items-center">
        <div className="flex justify-center mb-6">
          <Logo variant="card" imageSize={56} />
        </div>

        <ClerkLoading>
          <div className="w-full h-[480px] rounded-2xl bg-[#0A1124] border border-[#A8D8FF]/20 backdrop-blur-xl animate-pulse flex flex-col items-center justify-center p-8 space-y-4">
            <div className="w-10 h-10 rounded-full border-2 border-[#A8D8FF] border-t-transparent animate-spin" />
            <p className="text-xs text-[#A8D8FF]/80 font-medium tracking-wide uppercase">Securing session...</p>
          </div>
        </ClerkLoading>

        <ClerkLoaded>
          <SignUp
            path="/signup"
            routing="path"
            signInUrl="/login"
            appearance={{
              elements: {
                card: 'bg-[#0A1124]/95 border border-[#A8D8FF]/25 backdrop-blur-xl shadow-2xl rounded-2xl text-white',
                headerTitle: 'text-white font-extrabold text-2xl font-space-grotesk',
                headerSubtitle: 'text-white/70 text-sm',
                socialButtonsBlockButton: 'bg-[#050914] border border-[#A8D8FF]/25 text-white hover:bg-[#101B36]',
                socialButtonsBlockButtonText: 'text-white font-medium',
                dividerLine: 'bg-[#A8D8FF]/20',
                dividerText: 'text-[#A8D8FF]/70 text-xs',
                formFieldLabel: 'text-white/80 text-xs font-semibold uppercase tracking-wider',
                formFieldInput: 'bg-[#050914] border border-[#A8D8FF]/25 text-white focus:border-[#A8D8FF] rounded-xl',
                formButtonPrimary: 'bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold rounded-xl shadow-lg shadow-[#FF4D5A]/25',
                footerActionLink: 'text-[#A8D8FF] hover:text-white font-semibold',
                identityPreviewText: 'text-white',
                formHeaderTitle: 'text-white font-space-grotesk',
              },
            }}
          />
        </ClerkLoaded>
      </div>
    </section>
  );
}
