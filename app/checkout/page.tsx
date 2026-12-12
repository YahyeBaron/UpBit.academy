'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import type { Course } from '@/lib/data';
import { courseDuration, courseIncludes, courseLessonCount } from '@/lib/course-stats';
import {
  ShieldCheck,
  Lock,
  Check,
  Loader2,
  PlayCircle,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  BookOpen,
  Clock,
  User,
  UserCheck,
  } from 'lucide-react';

export default function CheckoutPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-page flex items-center justify-center">
        <div className="flex items-center gap-2 text-xs text-white/70">
          <Loader2 size={16} className="animate-spin text-sky" />
          Loading checkout...
        </div>
      </div>
    }>
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const courseSlugParam = searchParams?.get('course') || searchParams?.get('courseSlug');
  const isCancelled = searchParams?.get('cancelled') === 'true';

  // Plan 8 (N-19): the price shown always comes from the server. If the course can't be loaded,
  // checkout says so (with a retry) instead of showing the built-in sample catalogue's price.
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [courseNotFound, setCourseNotFound] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [priceLoading, setPriceLoading] = useState(Boolean(courseSlugParam));
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!courseSlugParam) return;

    let alive = true;

    fetch(`/api/courses/${encodeURIComponent(courseSlugParam)}`)
      .then(async (r) => {
        if (!alive) return;
        const d = await r.json().catch(() => null);
        if (r.ok && d?.course) {
          setSelectedCourse(d.course);
          setCourseNotFound(false);
          setLoadError(false);
        } else if (r.status === 404) {
          setCourseNotFound(true);
        } else {
          setLoadError(true);
        }
      })
      .catch(() => {
        if (alive) setLoadError(true);
      })
      .finally(() => {
        if (alive) setPriceLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [courseSlugParam, loadAttempt]);

  const [isAlreadyEnrolled, setIsAlreadyEnrolled] = useState(false);
  useEffect(() => {
    if (!selectedCourse?.slug) return;
    if (courseSlugParam && selectedCourse.slug !== courseSlugParam) return;

    fetch(`/api/enroll?courseId=${encodeURIComponent(selectedCourse.slug)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.isEnrolled) setIsAlreadyEnrolled(true);
      })
      .catch(() => {});
  }, [selectedCourse?.slug, courseSlugParam]);

  const [coupon, setCoupon] = useState('');
  const [discount, setDiscount] = useState(0);
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);
  const [appliedCouponInfo, setAppliedCouponInfo] = useState('');

  const finalPrice = Math.max(0, (selectedCourse?.price ?? 0) - discount);

  const applyCoupon = async () => {
    if (!selectedCourse) return;
    const code = coupon.trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    setCouponError('');

    try {
      const res = await fetch('/api/checkout/validate-promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          courseSlug: selectedCourse.slug,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.isValid) {
        setCouponError(data.error || 'Invalid or expired coupon code.');
        setCouponApplied(false);
        setDiscount(0);
        setAppliedCouponInfo('');
      } else {
        setDiscount(data.calculatedDiscount ?? 0);
        setCouponApplied(true);
        setCouponError('');
        const infoText = data.discountType === 'PERCENTAGE'
          ? `${data.discountValue}% discount applied`
          : `$${data.calculatedDiscount.toFixed(2)} discount applied`;
        setAppliedCouponInfo(infoText);
      }
    } catch {
      setCouponError("We couldn't check that code because the connection dropped. Check your internet and try again.");
      setCouponApplied(false);
      setDiscount(0);
      setAppliedCouponInfo('');
    } finally {
      setValidatingCoupon(false);
    }
  };

  const router = useRouter();
  const { user, isSignedIn, isLoaded } = useUser();
  const [isLoading, setIsLoading] = useState(false);

  const handleOrder = async () => {
    if (!selectedCourse) return;

    if (isLoaded && !isSignedIn) {
      const returnUrl = typeof window !== 'undefined'
        ? window.location.pathname + window.location.search
        : `/checkout?course=${selectedCourse.slug}`;
      router.push(`/login?redirect_url=${encodeURIComponent(returnUrl)}`);
      return;
    }

    setIsLoading(true);

    if (finalPrice === 0) {
      try {
        const res = await fetch('/api/checkout/sifalo', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'DIRECT_PAY',
            courseSlug: selectedCourse.slug,
            promoCode: coupon.trim() || undefined,
            channel: 'PROMO_FREE',
          }),
        });
        const data = await res.json();
        if (data?.success && data?.redirectUrl) {
          router.push(data.redirectUrl);
          return;
        } else if (data?.success) {
          router.push(`/courses/${selectedCourse.slug}/learn`);
          return;
        } else {
          alert(data?.error || "Your free enrollment didn't go through, so you're not enrolled yet. Try again, and contact us if it keeps failing.");
        }
      } catch {
        alert("We couldn't reach our server, so you're not enrolled yet. Check your internet and try again.");
      } finally {
        setIsLoading(false);
      }
      return;
    }

    try {
      const res = await fetch('/api/checkout/sifalo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'HOSTED_CHECKOUT',
          courseSlug: selectedCourse.slug,
          promoCode: coupon.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data?.success && data?.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        alert(data?.error || "The payment page didn't open, so nothing was charged. Try again in a minute.");
      }
    } catch {
      alert("We couldn't reach our server, so the payment page didn't open and nothing was charged. Check your internet and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!courseSlugParam || (courseNotFound && !selectedCourse && !priceLoading)) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-4 pt-24">
        <div className="max-w-md w-full text-center space-y-6 p-8 rounded-container border border-sky/20 bg-panel backdrop-blur-xl">
          <div className="w-16 h-16 rounded-full bg-sky/15 border border-sky/30 flex items-center justify-center mx-auto">
            <BookOpen size={28} className="text-sky" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">No course selected</h2>
            <p className="text-sm text-white/70 mt-2">
              {courseNotFound
                ? `The requested course "${courseSlugParam}" could not be found.`
                : 'Please select a course from our catalog to proceed with checkout.'}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href="/courses"
              className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-black text-sm transition-all"
            >
              Browse Course Catalog <ArrowRight size={18} />
            </Link>
            <Link href="/dashboard" className="text-xs text-sky/80 hover:text-white transition-colors">
              Go to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (loadError && !selectedCourse && !priceLoading) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-4 pt-24">
        <div className="max-w-md w-full text-center space-y-6 p-8 rounded-container border border-sky/20 bg-panel">
          <div>
            <h2 className="text-2xl font-black text-white">We couldn&apos;t load this course</h2>
            <p className="text-sm text-white/70 mt-2">Nothing was charged. Check your connection and try again.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoadError(false);
              setPriceLoading(true);
              setLoadAttempt((n) => n + 1);
            }}
            className="inline-flex items-center justify-center gap-2 py-3 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-black text-sm transition-all"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (priceLoading && !selectedCourse) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-4 pt-24">
        <div className="flex items-center gap-3 text-sm text-white/70">
          <Loader2 size={20} className="animate-spin text-sky" />
          Loading course details...
        </div>
      </div>
    );
  }

  if (isAlreadyEnrolled && selectedCourse) {
    return (
      <div className="flex items-center justify-center min-h-[80vh] px-4 pt-24">
        <div className="max-w-md w-full text-center space-y-6 p-8 rounded-container border border-sky/35 bg-panel">
          <div className="w-16 h-16 rounded-full bg-sky/20 border border-sky/40 flex items-center justify-center mx-auto">
            <CheckCircle size={32} className="text-sky" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-white">Already enrolled!</h2>
            <p className="text-sm text-white/75 mt-2">
              You already have full access to <strong className="text-white">{selectedCourse.title}</strong>. No need to pay again.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link
              href={`/courses/${selectedCourse.slug}/learn`}
              className="flex items-center justify-center gap-2 py-3 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-black text-sm transition-all"
            >
              <PlayCircle size={18} /> Continue Learning
            </Link>
            <Link href="/dashboard" className="text-xs text-sky/80 hover:text-white transition-colors">
              Go to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!selectedCourse) return null;

  return (
    <section className="relative pt-28 sm:pt-32 pb-24 overflow-hidden bg-page">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(168,216,255,0.14),transparent_70%)] pointer-events-none" />

      <div className="relative max-w-lg mx-auto px-4 sm:px-6">
        <div className="text-center mb-7">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-sky/35 bg-sky/15 text-label tracking-normal text-sky font-bold mb-4">
            <Lock size={10} /> SSL 256-Bit Encrypted Checkout
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Complete your enrollment
          </h1>
          <p className="text-xs text-white/70 mt-1.5">Review your order, then proceed to finalize enrollment.</p>
        </div>

        {isCancelled && (
          <div className="mb-6 p-4 rounded-container bg-brand-coral/15 border border-brand-coral/35 flex items-center gap-3 text-xs text-white">
            <AlertCircle size={18} className="text-brand-coral shrink-0" />
            <div>
              <p className="font-bold text-white">Payment not completed</p>
              <p className="text-label tracking-normal text-white/75">Your previous transaction was cancelled or not completed. You can retry below.</p>
            </div>
          </div>
        )}

        {isLoaded && !isSignedIn && (
          <div className="mb-6 p-4 rounded-container bg-panel border border-sky/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-white">
              <User size={18} className="text-sky shrink-0" />
              <div>
                <p className="font-bold text-white">Sign in required to enroll</p>
                <p className="text-label tracking-normal text-white/70">Your course progress and certificates will be saved to your account.</p>
              </div>
            </div>
            <Link
              href={`/login?redirect_url=${encodeURIComponent(typeof window !== 'undefined' ? window.location.pathname + window.location.search : `/checkout?course=${selectedCourse.slug}`)}`}
              className="px-4 py-2 rounded-xl bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-bold text-xs text-center shrink-0 transition-all"
            >
              Sign in / sign up
            </Link>
          </div>
        )}

        {isLoaded && isSignedIn && (
          <div className="mb-6 flex items-center justify-between gap-2 px-4 py-2.5 rounded-container bg-panel border border-sky/20 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-full bg-sky/20 border border-sky/35 flex items-center justify-center shrink-0">
                <UserCheck size={14} className="text-sky" />
              </div>
              <div className="min-w-0">
                <span className="text-label uppercase font-bold tracking-wider text-white/60 block">Enrolling as</span>
                <span className="font-semibold text-white truncate block">
                  {user?.primaryEmailAddress?.emailAddress || user?.fullName || 'Active Learner'}
                </span>
              </div>
            </div>
            <span className="text-label tracking-normal font-mono px-2 py-0.5 rounded-md bg-sky/15 text-sky border border-sky/30 shrink-0">
              Authenticated
            </span>
          </div>
        )}

        <div className="rounded-container border border-sky/20 bg-panel backdrop-blur-xl overflow-hidden">
          <div className="relative">
            <div className="relative w-full h-32 overflow-hidden">
              <Image
                src={selectedCourse.image || '/assets/w-rc.jpg'}
                alt={selectedCourse.title}
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-panel via-page/60 to-transparent" />
              <span className="absolute top-4 left-4 px-2.5 py-1 rounded-lg text-label font-bold bg-page/80 backdrop-blur-md text-sky border border-sky/30 uppercase tracking-wider">
                {selectedCourse.category}
              </span>
              <span className="absolute top-4 right-4 px-2.5 py-1 rounded-lg text-label tracking-normal font-medium bg-page/80 backdrop-blur-md text-white border border-sky/20">
                {selectedCourse.level}
              </span>
            </div>

            <div className="px-5 pt-3 pb-1">
              <h2 className="text-base font-black text-white leading-tight">{selectedCourse.title}</h2>
              <p className="text-xs text-white/70 mt-1 line-clamp-2">{selectedCourse.tagline}</p>

              {(() => {
                const lessons = courseLessonCount(selectedCourse);
                const duration = courseDuration(selectedCourse);
                if (!lessons && !duration) return null;
                return (
                  <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-white/70">
                    {lessons > 0 && (
                      <span className="flex items-center gap-1">
                        <BookOpen size={12} className="text-sky" /> {lessons} {lessons === 1 ? 'lesson' : 'lessons'}
                      </span>
                    )}
                    {duration && (
                      <span className="flex items-center gap-1">
                        <Clock size={12} className="text-sky" /> {duration.label}
                      </span>
                    )}
                  </div>
                );
              })()}

              {courseIncludes(selectedCourse).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {courseIncludes(selectedCourse).slice(0, 3).map((inc) => (
                    <span key={inc} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-label tracking-normal bg-sky/10 border border-sky/25 text-sky font-medium">
                      <Check size={9} /> {inc}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="px-5 pb-5 space-y-4 mt-1">
            <div className="pt-4 border-t border-sky/15">
              <label className="block text-xs font-semibold text-white/70 mb-2 uppercase tracking-wider">
                Have a coupon?
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                  placeholder="Enter code"
                  className="flex-1 min-w-0 bg-page border border-sky/25 rounded-xl px-3.5 py-2.5 text-xs text-white uppercase font-mono tracking-wider focus:border-sky transition-colors"
                  disabled={couponApplied}
                />
                {couponApplied ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCouponApplied(false);
                      setDiscount(0);
                      setCoupon('');
                      setAppliedCouponInfo('');
                    }}
                    className="px-3.5 py-2.5 rounded-xl border border-brand-coral/40 bg-brand-coral/15 text-brand-coral text-xs font-bold hover:bg-brand-coral/25 transition-colors shrink-0"
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={validatingCoupon || !coupon.trim()}
                    className="px-4 py-2.5 rounded-xl bg-brand-coral hover:bg-brand-coral-hover disabled:opacity-50 text-brand-navy text-xs font-bold transition-all shrink-0"
                  >
                    {validatingCoupon ? <Loader2 size={13} className="animate-spin" /> : 'Apply'}
                  </button>
                )}
              </div>
              {couponError && (
                <p className="text-label tracking-normal text-brand-coral mt-1.5 flex items-center gap-1">
                  <span>✕</span> {couponError}
                </p>
              )}
              {couponApplied && (
                <p className="text-label tracking-normal text-sky mt-1.5 flex items-center gap-1 font-medium">
                  {appliedCouponInfo}
                </p>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t border-sky/15 text-xs">
              <div className="flex justify-between text-white/70">
                <span>Course price</span>
                <span className="text-white font-medium">
                  {priceLoading ? (
                    <span className="inline-block w-12 h-3.5 bg-white/10 rounded animate-pulse" />
                  ) : (
                    `$${selectedCourse.price}`
                  )}
                </span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-sky font-medium">
                  <span>Discount applied</span>
                  <span>-${discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-white/70">
                <span>Processing fee</span>
                <span className="text-sky font-medium">Free</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-white pt-2.5 border-t border-sky/15">
                <span>Total</span>
                <span className="text-lg text-sky font-extrabold font-mono">
                  {priceLoading ? (
                    <span className="inline-block w-14 h-5 bg-white/10 rounded animate-pulse" />
                  ) : (
                    `$${finalPrice.toFixed(2)} USD`
                  )}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-container bg-page border border-sky/20 flex flex-wrap items-center justify-between gap-2 text-xs text-white/75">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-sky animate-pulse" />
                <span>Sifalo Pay (ZAAD / Sahal / EVC Plus)</span>
              </div>
              <span className="text-label tracking-normal font-bold text-page bg-sky px-2 py-0.5 rounded-full">
                Instant Access
              </span>
            </div>

            <button
              type="button"
              id="checkout-order-btn"
              onClick={handleOrder}
              disabled={isLoading || priceLoading}
              className="w-full py-4 px-6 rounded-container bg-brand-coral hover:bg-brand-coral-hover text-brand-navy font-extrabold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Connecting to Payment Gateway…
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  {finalPrice === 0 ? 'Enroll for free' : `Pay $${finalPrice.toFixed(2)} and start learning`}
                  <ArrowRight size={16} />
                </>
              )}
            </button>

            <div className="flex flex-wrap items-center justify-center gap-3 text-label tracking-normal text-white/55 pt-1">
              {finalPrice > 0 && (
                <>
                  <span className="flex items-center gap-1"><ShieldCheck size={11} /> 30-day guarantee</span>
                  <span>•</span>
                </>
              )}
              <span className="flex items-center gap-1"><Lock size={11} /> Encrypted connection</span>
              <span>•</span>
              <span>Lifetime access</span>
            </div>
          </div>
        </div>

        {finalPrice > 0 && (
          <div className="mt-5 p-4 rounded-container border border-sky/20 bg-panel flex items-center gap-3 text-xs text-white/70">
            <div className="w-8 h-8 rounded-xl bg-sky/15 border border-sky/30 flex items-center justify-center shrink-0">
              <ShieldCheck size={16} className="text-sky" />
            </div>
            <div>
              <span className="font-semibold text-white block">30-day money-back guarantee</span>
              <span className="text-xs text-white/65">Not satisfied? Get a full refund within 30 days.</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
