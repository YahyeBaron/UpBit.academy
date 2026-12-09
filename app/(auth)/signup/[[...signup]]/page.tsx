import { SignUp, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import Logo from '@/components/logo';
import BrandLoader from '@/components/brand-loader';

export default function SignupPage() {
  return (
    <section className="relative min-h-screen w-full flex items-center justify-center overflow-hidden pt-24 pb-20 bg-page">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 20%, rgba(168, 216, 255, 0.16), transparent 60%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md mx-auto px-4 flex flex-col items-center">
        <div className="flex justify-center mb-6">
          <Logo kind="stacked" tone="for-dark-bg" width={160} priority />
        </div>

        <ClerkLoading>
          <div className="w-full h-[480px] rounded-2xl bg-panel border border-ice/20 backdrop-blur-xl flex items-center justify-center p-8">
            <BrandLoader label="Securing session..." />
          </div>
        </ClerkLoading>

        <ClerkLoaded>
          <SignUp
            path="/signup"
            routing="path"
            signInUrl="/login"
            appearance={{
              elements: {
                card: 'bg-panel/95 border border-ice/25 backdrop-blur-xl shadow-2xl rounded-2xl text-white',
                headerTitle: 'text-white font-extrabold text-2xl font-heading',
                headerSubtitle: 'text-white/70 text-sm',
                socialButtonsBlockButton: 'bg-page border border-ice/25 text-white hover:bg-panel-raised',
                socialButtonsBlockButtonText: 'text-white font-medium',
                dividerLine: 'bg-ice/20',
                dividerText: 'text-ice/70 text-xs',
                formFieldLabel: 'text-white/80 text-xs font-semibold uppercase tracking-wider',
                formFieldInput: 'bg-page border border-ice/25 text-white focus:border-ice rounded-xl',
                formButtonPrimary: 'bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold rounded-xl shadow-lg shadow-brand-coral/25',
                footerActionLink: 'text-ice hover:text-white font-semibold',
                identityPreviewText: 'text-white',
                formHeaderTitle: 'text-white font-heading',
              },
            }}
          />
        </ClerkLoaded>
      </div>
    </section>
  );
}
