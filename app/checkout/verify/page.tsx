'use client';

import { useEffect, useState, useCallback, useRef, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  LayoutDashboard,
} from 'lucide-react';

export default function CheckoutVerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-page flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-sky" />
      </div>
    }>
      <VerifyContent />
    </Suspense>
  );
}

type VerifyState = 'loading' | 'success' | 'pending' | 'error';

function VerifyContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const sid = searchParams?.get('sid') || '';
  const orderId = searchParams?.get('order_id') || searchParams?.get('orderId') || '';
  const courseSlug = searchParams?.get('courseSlug') || searchParams?.get('course') || '';
  const statusParam = (searchParams?.get('status') || '').toLowerCase();
  const isCancelled =
    searchParams?.get('cancelled') === 'true' ||
    statusParam === 'cancelled' ||
    statusParam === 'failed' ||
    statusParam === 'error';

  const initialError = isCancelled
    ? 'Payment was not completed or was cancelled. Your account has not been charged.'
    : !sid && !orderId
    ? 'Missing payment reference. Could not verify this transaction.'
    : '';

  const [state, setState] = useState<VerifyState>(initialError ? 'error' : 'loading');
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [receipt, setReceipt] = useState<{
    sid: string;
    amount: string;
    paymentType: string;
    account: string;
    courseSlug: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState(initialError);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const backToCheckoutUrl = courseSlug
    ? `/checkout?course=${encodeURIComponent(courseSlug)}&cancelled=true`
    : '/courses';

  const verifyPayment = useCallback(async (withLoadingState = true) => {
    if (withLoadingState) setState('loading');
    try {
      const res = await fetch('/api/checkout/sifalo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'VERIFY',
          courseSlug,
          sid: sid || orderId,
          orderId,
        }),
      });

      const data = await res.json();

      // Plan 4.2: the payment is confirmed but the enrollment is still being completed. Not
      // "success" yet (the course would not open), so show the pending view with that message.
      if (data?.status === 'PAID_NOT_ENROLLED') {
        setPaymentReceived(true);
        setState('pending');
        return;
      }

      if (data?.success) {
        setReceipt({
          sid: data.sid || sid || orderId,
          amount: String(data.amount || '—'),
          paymentType: data.channel || 'Sifalo Pay',
          account: data.account || '—',
          courseSlug: data.courseSlug || courseSlug,
        });
        setState('success');

        const destinationSlug = data.courseSlug || courseSlug;
        if (destinationSlug) {
          if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
          redirectTimerRef.current = setTimeout(() => {
            router.push(`/courses/${destinationSlug}/learn`);
          }, 5000);
        }
      } else if (data?.status === 'pending') {
        setState('pending');
      } else {
        setState('error');
        setErrorMsg(data?.error || 'Payment was not approved or verification failed.');
      }
    } catch (err) {
      console.error('Verify page error:', err);
      setState('error');
      setErrorMsg('Network error while verifying payment. Please try refreshing the page or returning to checkout.');
    }
  }, [courseSlug, sid, orderId, router]);

  useEffect(() => {
    if (initialError) return;
    // Defer invocation to a microtask so React effect body has no synchronous setState
    const id = setTimeout(() => {
      void verifyPayment(false);
    }, 0);
    return () => {
      clearTimeout(id);
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, [initialError, verifyPayment]);

  return (
    <section className="flex items-center justify-center min-h-[85vh] px-4 pt-24 pb-12 bg-page">
      {/* ── LOADING ── */}
      {state === 'loading' && (
        <div className="max-w-sm w-full text-center space-y-4 p-8 rounded-container border border-sky/25 bg-panel">
          <div className="w-16 h-16 rounded-full bg-sky/15 border border-sky/30 flex items-center justify-center mx-auto animate-pulse">
            <Loader2 size={28} className="animate-spin text-sky" />
          </div>
          <h2 className="text-xl font-black text-white">Verifying payment…</h2>
          <p className="text-xs text-white/70">Please wait while we confirm your transaction with Sifalo Pay.</p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {['Order Reference:', sid || orderId].map((t, i) => (
              <span key={i} className={i === 0 ? 'text-xs text-white/55' : 'text-xs font-mono text-sky'}>{t}</span>
            ))}
          </div>
        </div>
      )}

      {/* ── SUCCESS ── */}
      {state === 'success' && receipt && (
        <div className="max-w-md w-full space-y-6 p-8 rounded-container border border-sky/35 bg-panel text-center">
          <div className="w-20 h-20 rounded-full bg-sky/15 border border-sky/40 flex items-center justify-center mx-auto">
            <CheckCircle size={40} className="text-sky" />
          </div>

          <div className="space-y-1">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-sky/15 text-sky border border-sky/30">
              ✓ Payment Confirmed
            </span>
            <h2 className="text-2xl font-black text-white">You&apos;re enrolled!</h2>
            <p className="text-sm text-white/75">
              Your Sifalo Pay transaction was successful. You now have full lifetime access.
            </p>
          </div>

          <div className="p-4 rounded-container bg-page border border-sky/20 text-left space-y-2 font-mono text-xs">
            <div className="flex justify-between text-white/65">
              <span>Transaction ID:</span>
              <span className="text-sky">{receipt.sid}</span>
            </div>
            <div className="flex justify-between text-white/65">
              <span>Payment method:</span>
              <span className="text-white">{receipt.paymentType}</span>
            </div>
            {receipt.account !== '—' && (
              <div className="flex justify-between text-white/65">
                <span>Account:</span>
                <span className="text-white">{receipt.account}</span>
              </div>
            )}
            {receipt.amount !== '—' && (
              <div className="flex justify-between text-white/65 border-t border-sky/15 pt-2">
                <span>Amount paid:</span>
                <span className="text-sky font-bold">${receipt.amount} USD</span>
              </div>
            )}
          </div>

          <p className="text-xs text-white/60">
            Redirecting you to the course in 5 seconds…
          </p>

          <div className="flex flex-col gap-3">
            {receipt.courseSlug && (
              <Link
                href={`/courses/${receipt.courseSlug}/learn`}
                className="flex items-center justify-center gap-2 py-4 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-extrabold text-sm transition-all"
              >
                Start Learning Now <ArrowRight size={18} />
              </Link>
            )}
            <Link href="/dashboard" className="flex items-center justify-center gap-1.5 text-xs text-sky/80 hover:text-white transition-colors">
              <LayoutDashboard size={13} /> My Dashboard
            </Link>
          </div>
        </div>
      )}

      {/* ── PENDING ── */}
      {state === 'pending' && (
        <div className="max-w-sm w-full text-center space-y-5 p-8 rounded-container border border-sky/30 bg-panel">
          <div className="w-16 h-16 rounded-full bg-sky/15 border border-sky/30 flex items-center justify-center mx-auto">
            <Loader2 size={28} className="text-sky animate-spin" />
          </div>
          <h2 className="text-xl font-black text-white">{paymentReceived ? 'Payment received' : 'Payment pending'}</h2>
          <p className="text-sm text-white/75 leading-relaxed">
            {paymentReceived
              ? 'We received your payment and are finishing your enrollment. It will appear in a few minutes. Please do not pay again.'
              : 'Your payment is still being processed by Sifalo Pay. This can take a few minutes.'}
          </p>
          <p className="text-xs text-sky/80 font-mono">
            Reference: {sid || orderId || '—'}
          </p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => void verifyPayment(true)}
              className="flex items-center justify-center gap-2 w-full py-3 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy text-sm font-bold transition-colors"
            >
              <Loader2 size={16} className="animate-spin" /> Retry Verification
            </button>
            <Link href={backToCheckoutUrl} className="text-xs text-sky/75 hover:text-white transition-colors">
              ← Back to Checkout
            </Link>
            <Link href="/dashboard" className="text-xs text-white/60 hover:text-white transition-colors">
              Go to dashboard
            </Link>
          </div>
        </div>
      )}

      {/* ── ERROR ── */}
      {state === 'error' && (
        <div className="max-w-sm w-full text-center space-y-5 p-8 rounded-container border border-brand-coral/35 bg-panel">
          <div className="w-16 h-16 rounded-full bg-brand-coral/15 border border-brand-coral/35 flex items-center justify-center mx-auto">
            <AlertCircle size={28} className="text-brand-coral" />
          </div>
          <h2 className="text-xl font-black text-white">Verification failed</h2>
          <p className="text-sm text-white/75 leading-relaxed">{errorMsg}</p>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => void verifyPayment(true)}
              className="w-full py-3 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy text-sm font-bold transition-colors"
            >
              Retry
            </button>
            <Link href={backToCheckoutUrl} className="text-xs text-sky/75 hover:text-white transition-colors">
              ← Back to Checkout
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
