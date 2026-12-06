# UpBit Academy — Security & Code Audit Report

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Scope** | Full repository at commit `43a515b` (branch `main`) |
| **Stack** | Next.js 15.5.22 (App Router), React 19, Prisma 6 / PostgreSQL (Neon), Clerk, Sifalo Pay, Mux, UploadThing, Inngest, Upstash Redis, Sentry, PostHog |
| **Method** | Manual code review of auth, payments, webhooks, learning APIs, uploads and config; `tsc --noEmit`; `eslint .`; `pnpm test`; `pnpm audit --prod` |
| **Changes made** | None. This is a read-only audit. |

---

## 1. Executive Summary

The codebase is well organized and already has many security controls in place: webhook signature checks, server-calculated prices, transactional payment completion, and database-backed admin sessions. However, the audit found **2 critical** and **4 high** severity issues. Most of them affect **payment integrity** and **certificate integrity**, the two areas where trust matters most for this platform.

| Severity | Count |
|---|---|
| 🔴 Critical | 2 |
| 🟠 High | 4 |
| 🟡 Medium | 9 |
| ⚪ Low / Hygiene | 7 |

### Build & Test Health

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | ✅ Pass, 0 errors |
| ESLint (`eslint .`) | ⚠️ 0 errors, 54 warnings |
| Unit tests (`pnpm test`) | ✅ 150 / 150 pass (51 suites) |
| Dependency audit (`pnpm audit --prod`) | ❌ 96 vulnerabilities: 4 critical, 31 high, 49 moderate, 12 low |

---

## 2. Findings

### 🔴 C-1 — Vulnerable Next.js and dependency chain

**Location:** `package.json`, `pnpm-lock.yaml`

The installed `next@15.5.22` has 4 published advisories, including **unauthenticated remote code execution on Windows-hosted servers**. The patched version is `>= 15.5.24`.

Other high or critical packages in the production dependency tree:

| Package | Severity | Patched in |
|---|---|---|
| next | critical / high | >= 15.5.24 |
| cross-spawn | critical / high | >= 7.1.0 |
| undici | high (7 advisories) | >= 8.10.2 |
| postcss | high | >= 8.5.12 |
| nodemailer | high | >= 9.1.0 |
| zod | high | >= 4.6.6 |
| dompurify (via isomorphic-dompurify) | high | >= 3.5.0 |
| sharp | high | >= 0.35.0 |
| effect, nanoid, deepmerge-ts, brace-expansion, @grpc/grpc-js, source-map-js, systeminformation | high | see `pnpm audit` |

**Recommendation:** Upgrade `next` first. Then run `pnpm update` and re-run `pnpm audit --prod`. Add `pnpm audit --prod --audit-level=high` as a CI step so new advisories block merges.

---

### 🔴 C-2 — Sifalo verification endpoint finalizes orders without ownership or amount checks

**Location:** `app/api/checkout/sifalo/route.ts:40-144` (`GET` handler); `lib/payments/service.ts:301` (`finalizeSuccessfulPayment`)

The `GET` handler has four problems:

1. **No ownership check on finalize.** The handler takes `order_id` and `sid` from the query string, asks Sifalo to verify, and on success calls `finalizeSuccessfulPayment({ orderIdOrRef: orderId || refToUse })`. Nothing checks that the order belongs to the signed-in user.
2. **No amount check.** Unlike the `POST` VERIFY path, this path does not compare the gateway amount to `order.finalAmount`. `finalizeSuccessfulPayment` accepts an `authoritativeAmount` field but **never uses it**.
3. **Prisma `OR` with an empty object matches everything.** Lines 63-67 build:
   ```ts
   OR: [ sid ? { providerRef: sid } : {}, orderId ? {...} : {}, ... ]
   ```
   In Prisma, `{}` matches every row. A request with only a random `sid` therefore returns `success: true` whenever the user has any completed order.
4. **Other users' orders can be marked failed.** On a gateway failure, `handlePaymentFailure` runs for any `orderId`, again without an ownership check. Order IDs are guessable (see M-4), so an attacker can mark other customers' pending orders as `FAILED`. Their real payment webhook is then rejected, because `FAILED -> COMPLETED` is not an allowed transition: the customer pays but is never enrolled.

**Exploit scenario:** The user pays $1 for a cheap course, then calls `GET /api/checkout/sifalo?sid=<cheap-sid>&order_id=<pending-expensive-order>`. If Sifalo's verify endpoint resolves by `sid`, the expensive order is marked `COMPLETED` and the user is enrolled. Whether this works depends on how Sifalo resolves `sid` against `order_id`; the server must not rely on that.

**Recommendation:**
- Scope every order lookup and state change to `userId: dbUser.id`.
- In `finalizeSuccessfulPayment`, when `authoritativeAmount` is provided, require `roundMoney(authoritativeAmount) === roundMoney(order.finalAmount)`, and require the currency to match. Otherwise throw.
- Build `OR` lists only from defined conditions (same pattern as the `POST` VERIFY branch).
- Remove the failure side effect from `GET`, or limit it to the caller's own orders.
- Consider removing `GET` entirely and keeping a single verification path (`POST action=VERIFY`).

---

### 🟠 H-1 — Course completion and certificates can be forged by any enrolled student

**Location:** `app/api/progress/route.ts:145-151`, plus automatic certificate issue at lines 199-220

```ts
const isNowCompleted = Boolean(
  existingLessonProgress?.completed ||
  completed === true ||
  explicitComplete === true ||
  calcWatchedPct >= 90
);
```

The browser decides when a lesson is complete. A short script that POSTs `{ courseId, lessonId, completed: true }`, or `positionSeconds = durationSeconds`, for every lesson brings the course to 100% instantly. A certificate is then issued automatically, without watching any video or passing any quiz.

**Recommendation:**
- Ignore `completed` and `explicitComplete` from the client for video lessons.
- Compute completion from accumulated watch time recorded by the server (heartbeats with elapsed-time limits per request), or from Mux view data.
- Require passing every quiz in the course before issuing a certificate.
- Base the certificate on the server-calculated progress, not the stored `max()` value.

---

### 🟠 H-2 — Any certificate URL shows as "Digitally Verified"

**Location:** `app/certificates/[id]/page.tsx:34-40`

When no certificate matches the ID, the page renders a hardcoded demo certificate ("Verified Learner", "Full Stack Web Development Masterclass") with a **"Digitally Verified"** badge. Any URL such as `/certificates/anything` therefore looks like a genuine credential to employers.

**Recommendation:** Call `notFound()` when the certificate does not exist. Show the demo certificate only in development, if at all.

---

### 🟠 H-3 — Any signed-in user can upload files that appear as course resources

**Location:** `app/api/uploadthing/core.ts:45-92`; `app/api/resources/route.ts` (`GET`)

`courseResourceUploader` accepts uploads from **any authenticated user**. It reads `courseId` and `lessonId` from client-controlled headers (`x-course-id`, `x-lesson-id`). `GET /api/resources` then returns **every** `UploadedFile` row for the course, with no filter on who uploaded it.

A student can therefore attach a file (malicious PDF or ZIP, phishing document, SVG/HTML) to any course, and it is shown to every enrolled student as an official resource. `POST /api/resources` correctly restricts writes to staff, but the UploadThing route bypasses that check.

**Recommendation:**
- In the `courseResourceUploader` middleware, require `ADMIN` or `INSTRUCTOR`. For instructors, also verify they own the course.
- In `GET /api/resources`, exclude avatar uploads and return only staff-uploaded files.
- Remove `text/html` and `image/svg+xml` from the allowed resource types, or serve them with `Content-Disposition: attachment`.

---

### 🟠 H-4 — Customer can be charged without being enrolled

**Location:** `app/api/checkout/sifalo/route.ts:557-563`; `lib/payments/service.ts:366-443`

In the DIRECT_PAY flow, Sifalo charges the customer first. `finalizeSuccessfulPayment` then runs, and it can throw after the money has been taken:

- **Promo limit race:** the promo code's `maxUses` or `maxPerUser` limit is checked again at completion time. A concurrent redemption between quote and payment makes it throw.
- **Reused idempotency key:** `createCheckoutQuoteAndOrder` returns an existing order for a reused key even if that order is `FAILED`. The charge then succeeds, but `FAILED -> COMPLETED` is rejected.

In both cases the customer has paid, gets a generic 500 error, and has no enrollment. There is no alert or refund path.

**Recommendation:**
- Treat a confirmed gateway charge as authoritative. Once the money is captured, honor the price that was quoted.
- Enforce promo limits only at reservation time, with an atomic reservation.
- Never return a `FAILED` or `REVERSED` order for an idempotency key; create a new order instead.
- Wrap post-charge finalization in a `try/catch` that records a `NEEDS_RECONCILIATION` state and raises a `captureAlert`.

---

### 🟡 M-1 — Rate limiting fails open, and client IP can be spoofed

**Location:** `lib/rate-limit.ts:108-115`; all callers that read `x-forwarded-for`

- In production without Redis, every rate limit returns `allowed: true`.
- The client IP is taken from the **first** value of `x-forwarded-for`, which the client controls. Rotating that header bypasses the admin login limit (5 attempts per 15 minutes) and the Sifalo callback limit.

**Recommendation:** Fail closed for the admin login and checkout limits when Redis is not available in production. Get the client IP from the platform's trusted header (for example the right-most hop added by your proxy, or `req.ip` on Vercel), not the left-most `x-forwarded-for` value. Add a per-username lockout to admin login.

### 🟡 M-2 — Instructor role is over-privileged

**Location:** `lib/auth-policy.ts` (`requireStaffOrAdmin`, `requireCourseAccess`); `app/api/admin/courses/[slug]/route.ts`, `app/api/admin/quizzes/*`, `app/api/admin/instructors/*`

Any `INSTRUCTOR` can edit **any** course (including `price` and `instructorId`), edit any quiz, edit or delete other instructors, and access every paid course for free.

**Recommendation:** Limit instructor writes to courses where `course.instructorId` matches their linked instructor profile. Reserve price, publishing and instructor assignment for admins.

### 🟡 M-3 — `POST /api/enroll` trusts client-supplied `amountPaid`

**Location:** `app/api/enroll/route.ts:82, 148, 158`

`amountPaid` and `transactionRef` are taken from the request body and written to `Enrollment`. Users cannot gain access this way, but they can falsify revenue reports and analytics.

**Recommendation:** Copy `amountPaid` and `transactionRef` from the verified `CheckoutOrder` only.

### 🟡 M-4 — Predictable order IDs

**Location:** `lib/payments/service.ts:199`

```ts
`ORDER-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`
```

That is only 900 possible values per millisecond, generated with `Math.random()`, which is not cryptographically secure. Combined with C-2, this allows attacks against other users' orders.

**Recommendation:** Use `ORDER-${crypto.randomUUID()}`, or at least 16 random bytes from `crypto.randomBytes`.

### 🟡 M-5 — Gateway callback and return URLs come from the request `Origin` header

**Location:** `app/api/checkout/sifalo/route.ts:417-428`

`callback_url`, `return_url` and `cancel_url` are built from the `Origin` request header, with `http://localhost:3000` as the fallback.

**Recommendation:** Build them from a configured `NEXT_PUBLIC_APP_URL` (or `getAppUrl()`), and fail if it is not set in production.

### 🟡 M-6 — Unsubscribe token secret reuses other secrets or a hardcoded string

**Location:** `lib/email-delivery.ts:13-17`

The HMAC key falls back to `RESEND_API_KEY`, then `CLERK_SECRET_KEY`, then `SIFALO_WEBHOOK_SECRET`, then `'bit-academy-default-secure-email-salt-2026'`. Reusing provider secrets for a different purpose is poor key hygiene. If none are set, tokens can be forged by anyone who reads the source.

**Recommendation:** Add a dedicated `UNSUBSCRIBE_TOKEN_SECRET` and fail at startup in production if it is missing.

### 🟡 M-7 — Placeholder phone account sent to the payment gateway

**Location:** `app/api/checkout/sifalo/route.ts:468`

`account: cleanAccount || '630000000'` sends a fixed placeholder account when the user leaves the field empty.

**Recommendation:** Validate `accountNumber` (required, expected length and prefix for the selected channel) and return 400 if it is invalid.

### 🟡 M-8 — Profile update has no input validation

**Location:** `app/api/user/profile/route.ts`

`name` and `avatar` are saved without type or length checks, and `avatar` can be any URL scheme. The full `User` row (including `role` and `clerkId`) is returned in the response.

**Recommendation:** Validate with zod (`name` max 100 characters; `avatar` must be an `https:` URL on the UploadThing or Clerk hosts) and return only safe fields.

### 🟡 M-9 — No Content-Security-Policy header

**Location:** `next.config.mjs` (`headers()`)

HSTS, `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy` are set, but there is no CSP.

**Recommendation:** Start with a `Content-Security-Policy-Report-Only` header covering Clerk, Mux, UploadThing, PostHog, Sentry and Pusher. Switch to enforcement once reports are clean.

---

### ⚪ Low / Hygiene

| ID | Issue | Location | Recommendation |
|---|---|---|---|
| L-1 | `/api/email-preview` is public and contains the owner's personal email address hardcoded | `app/api/email-preview/route.ts` | Restrict to admin sessions or to `NODE_ENV !== 'production'`; use placeholder addresses |
| L-2 | The deprecated Stripe checkout route still creates `PENDING` orders | `app/api/checkout/session/route.ts` | Return 410 Gone without writing to the database |
| L-3 | Only 2 Prisma migrations for a 586-line schema; the README tells users to run `prisma db push` | `prisma/migrations/`, `README.md:259` | Generate a baseline migration and use `migrate deploy` only |
| L-4 | `PromoCode` money fields use `Float`; the rest of the schema uses `Decimal(12,2)` | `prisma/schema.prisma:291-293` | Migrate to `Decimal(12,2)` |
| L-5 | About 24 MB of build output committed to git: `dist/` (old Vite build, includes an mp4), `playwright-report/`, `test-results/` | repo root | `git rm -r --cached` them and add them to `.gitignore` |
| L-6 | `eslint.ignoreDuringBuilds: true`; 54 lint warnings | `next.config.mjs` | Fix the warnings and let lint failures block builds |
| L-7 | Quiz attempt limit is count-then-insert, so parallel submissions bypass it | `app/api/quiz/[quizId]/submit/route.ts:28-58` | Use the Redis limiter or a transactional counter |

---

## 3. Strengths Observed

- **Webhook security:** Sifalo uses HMAC-SHA256 with `timingSafeEqual`; Clerk and Resend use Svix; Mux verification includes timestamp replay protection. All have tests.
- **Admin authentication:** 32-byte random session tokens stored in the database, httpOnly cookies, layout-level session validation, and bcrypt with a dummy-hash path. Timing was measured as equal for existing and missing users, so usernames cannot be enumerated.
- **Server-calculated pricing:** prices and promo discounts are computed on the server, and an order record is created before any gateway call.
- **Transactional finalization:** promo usage, order state, enrollment and payment events are updated in a single Prisma transaction, with an explicit state-transition matrix.
- **Webhook idempotency:** events are claimed with a unique constraint to prevent double processing.
- **Quiz integrity:** correct answers are never sent before a pass.
- **Course access fails closed** in production when the database is unavailable.
- **Private cache headers** on user-specific API responses.
- **Ops:** the Docker image runs as a non-root user with a healthcheck; CI runs lint, typecheck, tests, build and `prisma migrate status`.
- **Secrets:** `.env` and `.env.local` are git-ignored and have never been committed.

---

## 4. Remediation Plan

| Priority | Item | Findings | Effort |
|---|---|---|---|
| P0, this week | Upgrade Next.js to 15.5.24 or later and the vulnerable dependencies | C-1 | S |
| P0 | Lock down Sifalo verification: user-scoped lookups, amount and currency check in `finalizeSuccessfulPayment`, fix the `OR: [{}]` lookup, random order IDs | C-2, M-4 | M |
| P0 | Return 404 for unknown certificates | H-2 | XS |
| P1 | Server-authoritative lesson completion; quiz pass required before certificate | H-1 | M |
| P1 | Staff-only resource uploads; filter resource listings | H-3 | S |
| P1 | Post-charge reconciliation and alerting; idempotency-key handling | H-4 | M |
| P2 | Trusted client IP, fail-closed rate limits, per-user admin lockout | M-1 | S |
| P2 | Course-ownership checks for instructors | M-2 | M |
| P2 | M-3, M-5 to M-9 | — | S each |
| P3 | Low / hygiene items | L-1 to L-7 | S each |

*Effort: XS < 1h, S < 0.5 day, M 1–2 days.*

---

## 5. Limitations

- Static review only. No live penetration testing, and no requests were sent to the Sifalo, Clerk or Mux sandboxes.
- The exploitability of C-2 depends on how Sifalo's `verify.php` resolves `sid` against `order_id`, which was not tested against the live gateway. The fixes are recommended either way.
- Client-side components, the Storybook stories, the e2e specs and the `scripts/` folder were only reviewed briefly.
- The dependency audit reflects advisory data at the time of the audit and should be re-run regularly.
