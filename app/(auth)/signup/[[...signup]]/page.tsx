import { SignUp, ClerkLoaded, ClerkLoading } from '@clerk/nextjs';
import Logo from '@/components/logo';
import BrandLoader from '@/components/brand-loader';
import { clerkAppearance } from '@/lib/clerk-appearance';

export default function SignupPage() {
  return (
    <section className="relative min-h-screen w-full flex items-center justify-center overflow-hidden pt-24 pb-20 bg-page">
      <div className="relative z-10 w-full max-w-md mx-auto px-4 flex flex-col items-center">
        <div className="flex justify-center mb-6">
          <Logo kind="stacked" tone="for-dark-bg" width={160} priority />
        </div>

        <ClerkLoading>
          <div className="w-full h-[480px] rounded-container bg-panel border border-white/10 flex items-center justify-center p-8">
            <BrandLoader label="Loading" />
          </div>
        </ClerkLoading>

        <ClerkLoaded>
          <SignUp
            path="/signup"
            routing="path"
            signInUrl="/login"
            appearance={clerkAppearance}
          />
        </ClerkLoaded>
      </div>
    </section>
  );
}
