# Implementation Plan: System Audit 2026-12-07

| | |
|---|---|
| **Source** | [SYSTEM_AUDIT_2026-12-07.md](SYSTEM_AUDIT_2026-12-07.md) (52 open findings) |
| **Baseline** | `main` @ `fe0ea75` |
| **Approach** | 9 phases. Each phase is 1 or more PRs. Every PR must pass `pnpm lint && pnpm typecheck && pnpm test && pnpm build` **against a test database** (Phase 0 makes this safe). |
| **Rule for every fix** | Add a regression test that fails before the fix and passes after it. Name it after the finding ID (for example `N-13: VERIFY ignores newer orders for same course`). |

Legend: 🧑 = manual operator task (cannot be done in code). Effort: XS < 1 h, S < 0.5 day, M 1–2 days.

---

## Phase 0: Stop the damage (today, before any other code change)

Nothing else should run until 0.1 is merged: every later phase runs `pnpm test`.

### 0.1 Test-database guard (N-2) [S]

- `tests/run-tests.ts`: at startup, require `TEST_DATABASE_URL`. Set `process.env.DATABASE_URL` and `DIRECT_URL` from it. Abort with a clear message if:
  - `TEST_DATABASE_URL` is missing, or
  - its host contains `neon.tech` (or matches the host in `.env`'s `DATABASE_URL`), unless `ALLOW_REMOTE_TEST_DB=1` is also set.
- Load env from `.env.test` (new, git-ignored) instead of `.env`. Add `.env.test.example` with a local Postgres URL.
- Add a `docker-compose.test.yml` (or reuse `docker-compose.yml`) with a throwaway `postgres:16` on port 5433, and a script `pnpm test:db:up` → `prisma migrate deploy` against it.
- Add the 3 test files that are not in `testFiles` (`audit-remediation`, `roadmap-model`, `sifalo-enrollment-security`) or switch to a glob (`tests/**/*.test.ts`).
- `tests/phase4-5-atomic-checkout.test.ts`, `tests/payment-audit.test.ts`: replace `prisma.user.findFirst()` with fixtures that create their own user and course (unique `test-<uuid>` IDs) and delete them in `after()`. Add a shared `tests/helpers/fixtures.ts`.
- `.github/workflows/ci.yml`: the first job runs `pnpm test` with a `localhost` `DATABASE_URL` but has no `postgres` service. Add the service and `prisma migrate deploy` to that job (copy from the second job), and set `TEST_DATABASE_URL`.

**Done when:** `pnpm test` with the normal `.env` aborts before connecting; with `.env.test` it runs all suites green against local Postgres; CI runs them.

### 0.2 🧑 Database backup and test-data cleanup (N-2)

1. Take a Neon branch/snapshot (or `prisma/backup-db.ts`) before anything else.
2. Confirm whether this Neon DB is production. Record the answer here: **Yes** (owner, 2026-12-07: the live site uses `ep-square-block`; backup branch `backup-before-baseline` exists).
3. Write `scripts/cleanup-test-orders.ts` (dry-run by default, `--apply` to delete) that lists:
   - the 4 orders named in the audit (`ORDER-MXCXSUB3-131`, `…SZA9-802`, `…T46M-395`, `…T99T-938`);
   - orders on courses matching `%-cleanup-course`, and the courses themselves;
   - `PROMO_FREE` / `SIFALO` orders with no matching `PaymentEvent` from a real webhook;
   - the Sifalo test-suite users in the live database (from FU-1): `clerkId` `test_sifalo_*`, created 2026-09-26, with their `CheckoutOrder`, `Enrollment`, `PromoCodeUsage` and `PaymentEvent` rows, and the course `sifalo-audit-test-course` if present.
4. Review the dry-run output by hand, then apply. For user `cms4iykpb000fuls010hdndt0`, decide whether the `ultimate-nextjs-guide` enrollment was real before deleting it.

**Done 2026-12-07 (PR #6).** `cms4iykpb…` turned out to be the seed mock student ("Ahmed Hassan", `@example.com`, no Clerk ID): 114 orders from 8 test runs since 2026-08-16, never a real enrollment. Rows are marked `VOID` instead of deleted (`CHECKOUT_ORDER_STATUS.VOID`, terminal). Applied: 115 orders and 68 payment events VOID, the mock student's enrollment VOID, the 06:17 waitlist entry deleted, 2 test courses soft-deleted, 2 `test_sifalo_*` users deleted. Revenue $48 → $19 (the only real payment). Free/promo enrollments untouched. The general "`PROMO_FREE` with no PaymentEvent" rule was not used: real free-promo enrollments look the same.

**Repair, done 2026-12-07 (PR #7):** the demo account "Enrolled Student" (`cmsd6fsrj…`, no Clerk ID): 3 PENDING orders and 3 PENDING enrollments VOID. N-1 damage on `ultimate-nextjs-guide`: the curriculum was last recreated on 2026-09-08 15:39:26 UTC, deleting LessonProgress; 7 rows restored (all 5 lessons for the student at 100% with a certificate, lesson 1 for two students at 20%). Enrollment progress already matched.

### 0.3 🧑 Freeze course saving (N-1 workaround)

Tell all admins not to save courses with enrolled students until Phase 2.1 ships. Optionally, as a code stop-gap (XS): in `PUT /api/admin/courses/[slug]`, return 409 when `curriculum` is sent and the course has any `Enrollment`, unless `?force=1`.

### 0.4 Remove default admin passwords (N-5) [XS] + 🧑 rotation

- `prisma/create-admin.ts`, `prisma/seed-admin.ts`: throw if `ADMIN_PASSWORD` is missing or < 16 chars; remove the `console.log` of the password; hash with cost 12.
- 🧑 For every row in `Admin`, check `bcrypt.compare` against both leaked defaults (read-only). Rotate any match, and rotate all admin passwords anyway since they may have been created from these scripts. (Check run 2026-12-07; result shared privately.)
- 🧑 Rename any live `User` whose display name came from the old seed's admin name.
- 🧑 Rotate the PgBouncer passwords in `docker/pgbouncer/userlist.txt` if used anywhere (code part is Phase 7).

---

## Phase 1: Dependency upgrade (C-1) [S]

- Bump `next` to `≥ 15.5.28` (and `eslint-config-next` to match). Run `pnpm audit --prod` and upgrade every package with a critical/high advisory that has a patched version; record anything left with a reason.
- `next.config.mjs`: trim `images.remotePatterns` to hosts actually used; set `images.dangerouslyAllowSVG: false` and `contentDispositionType: 'attachment'`.
- Smoke-test: `pnpm build`, `pnpm test:e2e`, manual check of course page, checkout and the learn page.

**Done when:** `pnpm audit --prod` shows 0 critical and 0 high (or each exception is listed in this file).

---

## Phase 2: Data integrity in admin and learning (this week)

### 2.1 Curriculum diff instead of delete-and-recreate (N-1) [M]

- New `lib/courses/curriculum-sync.ts` → `syncCurriculum(tx, courseId, incoming)`:
  1. Load current sections and lessons.
  2. Sections/lessons with a known `id` → `update` (title, order, type, duration, preview, muxPlaybackId, sectionId for moves).
  3. Without an `id` → `create` with a `cuid()` (stop using `les-${Date.now()}`).
  4. Present in DB but missing from payload → collect as `removed`.
- `PUT /api/admin/courses/[slug]`: call `syncCurriculum`. If `removed` is non-empty and request lacks `confirmDeleteLessonIds` matching it exactly, return 409 with per-lesson counts of `LessonProgress`, `Note`, `DiscussionThread`, `UploadedFile`.
- `components/admin/course-editor.tsx`: keep section/lesson `id`s in editor state; on 409 show a confirm dialog listing the counts, then resend with `confirmDeleteLessonIds`.
- After deleting lessons, recompute `Enrollment.progress` for that course (reuse the shared function from 3.1, or a simple recount now).
- Schema: give `Lesson` a stable `id @default(cuid())` if not already; add FK `Quiz.lessonId → Lesson` with `onDelete: SetNull` (new migration). *Deferred to FU-6: the sync deletes a removed lesson's quizzes itself, so no schema change was needed for 2.1.*
- Remove the 0.3 stop-gap.

**Tests:** save with unchanged curriculum keeps all `LessonProgress`/`Note` rows; reorder keeps them; deleting a lesson without confirmation returns 409 and deletes nothing.

### 2.2 Stop the per-request user upsert (N-7) and verified-email linking (N-8) [S]

- `lib/db-data.ts` `getCurrentDbUserAsync`: `findUnique({ where: { clerkId } })` first, with a slim `select` (no enrollments+courses unless the caller asks). Create only when missing. Do not overwrite `name`/`avatar` on read.
- Add `User.nameEditedAt` / `avatarEditedAt` (or `profileSource`) — the Clerk webhook only updates name/avatar when these are null.
- Email-conflict linking (`lib/db-data.ts:390-414`, `app/api/webhooks/clerk/route.ts:111-128`): link only if the Clerk primary email has `verification.status === 'verified'` **and** the existing row's `clerkId` is null or starts with `manual_`. Otherwise log and return an error.
- Wrap in `React.cache()` per request.

**Tests:** profile name survives a second request; unverified email does not link; existing real `clerkId` is never replaced.

### 2.3 Sanitizer double-escaping (N-15) [XS]

- `lib/sanitize.ts` `sanitizeText`: trim, strip control chars, enforce length; do **not** HTML-escape. Keep `sanitizeHTML` for actual HTML.
- One-off migration script to unescape existing `Note.content`, `DiscussionThread`, `DiscussionReply` bodies (`&amp;` → `&`, `&lt;`, `&gt;`, `&quot;`, `&#39;`). Dry-run first.

---

## Phase 3: Content access control (this week)

### 3.1 Server-side completion, one progress/certificate path (H-1, N-10, N-22) [M]

- New `lib/learning/progress.ts`:
  - `markLessonComplete(userId, courseId, lessonId)` — validates enrollment, lesson belongs to course, and server-side evidence (video: `watchedSeconds ≥ 90%` of Mux duration from stored progress events; quiz lesson: passing `QuizAttempt` exists; text: allowed).
  - `recalculateEnrollmentProgress(userId, courseId)` — counts completed / total; never decreases on its own.
  - `issueCertificateIfComplete(...)` — single place that creates `Certificate`.
- `app/api/progress/route.ts` and `app/api/quiz/[quizId]/submit/route.ts` both call these; delete their own progress/certificate code.
- Quiz submit: on failure return only `{ score, passed: false }` (no per-question `isCorrect`); return 404 if quiz has no lesson; keep access check mandatory.
- Quiz attempt limit (L-7): enforce in the same transaction with `SELECT … FOR UPDATE` on enrollment or a unique `(userId, quizId, attemptNumber)` constraint.
- Learn page (`app/courses/[slug]/learn/page.tsx:641-658`): remove the un-complete toggle.

### 3.2 Mux video protection (N-3) [S] + 🧑

- 🧑 In the Mux dashboard, switch every non-preview asset to a **signed** playback policy; create a signing key; set `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_PRIVATE_KEY` in all environments.
- `lib/db-data.ts`, `app/api/courses/[slug]/route.ts`, `lib/trpc/routers/courses.ts`: map lessons through a `toPublicLesson()` that drops `muxPlaybackId` unless `lesson.preview`.
- `lib/mux-server.ts:239-266`: fail closed — throw for non-preview lessons when signing is unavailable.
- `components/course-detail-client.tsx:267-273`: Preview button picks the first `lesson.preview === true`; hides if none; gets playback config from the playback API (no raw ID to `<MuxPlayer>`).
- Extend `env-validator` to require signing keys in production.

### 3.3 Hide drafts and deleted courses; search hardening (N-4) [S]

- Add one helper `publicCourseWhere = { isPublished: true, isDeleted: false }` and use it in `getCourseAndInstructorAsync`, `GET /api/courses[/slug]`, tRPC `courses.*`, sitemap, and search fallback. Admins/preview use a separate function.
- `lib/search/indexer.ts`: index only published, not-deleted courses; remove from index on unpublish/delete (hook into the admin course routes).
- Validate `level` with the Prisma enum (zod) before building the Meilisearch filter; clamp `limit` 1–50 and `offset` ≥ 0; return 400 on non-numeric.

### 3.4 Certificates (H-2) [XS]

- `app/certificates/[id]/page.tsx`: load by ID; `notFound()` if missing or revoked. Only show "Digitally Verified" for real rows.

### 3.5 Staff-only uploads + working Resources tab (H-3, N-9) [S]

- New `requireStaffOrAdmin()` in `lib/auth-policy.ts` that accepts either an admin session or a Clerk user with instructor/admin role, and an `assertCanManageCourse(actor, courseId)` (admin: any; instructor: own courses — full ownership in Phase 6).
- Use it in `app/api/uploadthing/core.ts` (course resources) and `app/api/resources/route.ts`.
- Course editor: send `courseId` on delete, check `res.ok` before removing the row, toast on failure; pass `x-course-id`/`x-lesson-id` headers from the uploader.

---

## Phase 4: Payments (this week → P1)

### 4.1 Sifalo verification lockdown (C-2, N-13, M-4, M-7) [M]

- `app/api/checkout/sifalo/route.ts` GET and `VERIFY`:
  - Look up **only** by order ID **and** `userId`. Remove `OR: [{}]` and the `courseId`/`providerRef` fallbacks; 404 if not found.
  - Never fall back to a client-supplied reference for `targetOrderId`.
  - `finalizeSuccessfulPayment` takes `{ orderId, userId }` and filters by both.
  - Require gateway `amount` and `currency`; reject on mismatch or absence (Decimal compare).
- `lib/payments/service.ts:199`: order IDs from `crypto.randomUUID()` (keep a short display ref separately if needed).
- M-7: require the user's phone number from the checkout form; validate format; never send `630000000`.

### 4.2 Charge-without-enrollment and double purchase (H-4, N-11) [M]

- `createCheckoutQuoteAndOrder`: 409 if a `COMPLETED` enrollment exists.
- Make "payment confirmed → enrollment" idempotent in one transaction keyed on order ID; if the transaction fails after the gateway charged, mark order `PAID_NOT_ENROLLED` and enqueue a retry (Inngest job) + alert.
- Nightly reconciliation job: orders `COMPLETED` without enrollment, and gateway-paid orders still `PENDING`.

### 4.3 Promo and rate limits (N-12, M-1, M-3, M-5) [S]

- `lib/rate-limit.ts`: key promo limiter on `userId + ip` only (10 / 10 min); lockout after N invalid codes.
- M-1: take client IP from the platform header only (`x-vercel-forwarded-for` / `x-real-ip` set by the proxy), not raw `x-forwarded-for`; fail **closed** on limiter errors for auth/payment routes.
- M-3: `/api/enroll` computes the amount from the DB/quote; ignore client `amountPaid`.
- M-5: build gateway return URLs from `NEXT_PUBLIC_APP_URL`, never from `Origin`.

### 4.4 Verify page (N-23) [XS]

- Map `processing`/`initiated` etc. to pending; poll VERIFY with backoff (2s → 30s, max ~3 min); send the order ID under the correct parameter.

---

## Phase 5: Auth hardening (P1)

### 5.1 Admin login timing (N-6) [XS]

- Compute the dummy hash at module load with `bcrypt.hash(randomBytes(32).toString('hex'), 12)`. Use cost 12 everywhere; rehash on login if a stored hash has a different cost.
- Stop `.trim()`ing the password.
- Test: unknown vs known username timings within ~20%.

---

## Phase 6: Authorization model (P2)

### 6.1 Instructor ownership (M-2) [M]

- `lib/auth-policy.ts:197`: remove the role bypass in `validateOwnership` for notes and discussions (instructors may moderate only threads in courses they own; never edit student notes).
- Enforce `course.instructorId === actor.instructorId` for instructor course edits, uploads and moderation.

### 6.2 Role enum (N-24) [S]

- Prisma `enum Role { STUDENT INSTRUCTOR ADMIN DELETED }`; migration that upper-cases existing values; update `lib/db-data.ts:351`, `app/admin/users/page.tsx:29`, `lib/validation-schemas.ts:241`, webhook.

---

## Phase 7: Remaining medium items (P2, S each)

| Finding | Change |
|---|---|
| N-14 | Waitlist: ignore `email` param for anonymous users; add `checkPublicApiRateLimit`; generic error bodies here and in `GET /api/courses/[slug]`. Log full errors server-side only. |
| N-16 | User delete → soft-delete/anonymize (`role: DELETED`, scrub PII, keep `CheckoutOrder`, `PromoCodeUsage`, `PaymentEvent`). Change those relations to `onDelete: Restrict`. Fix self-delete check to compare the caller's linked user. |
| N-17 | Remove `ALLOW_STATIC_FALLBACK=true` from `.env`; `lib/env-validator.ts` fails startup if set in production. |
| N-18 | Delete `docker/pgbouncer/userlist.txt` from git; generate at container start from secrets with SCRAM-SHA-256; add to `.gitignore`. |
| M-6 | Dedicated `UNSUBSCRIBE_SECRET` (required, ≥ 32 bytes); remove fallback string. |
| M-8 | Zod schema for profile update; return a `select`ed DTO. |
| M-9 | Add CSP (start with `Content-Security-Policy-Report-Only`, allow Clerk, Mux, UploadThing, PostHog, Sentry; switch to enforce after a week of clean reports). |
| L-4 | `PromoCode` money fields `Float` → `Decimal(10,2)` migration. |

---

## Phase 8: UI, legal, hygiene (P3, S each)

| Finding | Change |
|---|---|
| N-19 | Course page `notFound()` for unknown slugs; checkout shows an error instead of static prices. |
| N-20 | Discount badge computed from `price`/`originalPrice`; hidden when none; free courses say "Enroll for free". |
| N-21 | Dashboard: real streak/certificate/XP or remove; filter "Completed" by `paymentStatus`; load enrolled courses via enrollments. |
| N-25 | 🧑 Write Privacy Policy and Terms; add `/privacy` and `/terms` pages; fix footer links. |
| N-26 | Fix 13 `href="#"` links and the WhatsApp number in `lib/home-template.ts`; self-host videos (Mux or UploadThing); 🧑 confirm rights to logos, fix/remove "Saleforce", reword the marquee claim. |
| N-27 | Readiness probe requires metrics token; liveness stays public with no details. |
| N-28 | Double opt-in for subscribe/re-subscribe. |
| N-29 | `timingSafeEqual` in `/api/db-metrics`; hash email in unsubscribe alerts. |
| N-30 | `git rm --cached -r scratch`; delete `public/vite.svg`. |
| L-1 | Remove `/api/email-preview` in production (or require admin session); remove personal name/email from it. |
| L-2 | Delete `/api/checkout/session`, `/api/webhooks/stripe` and other unused routes listed in audit §4. |
| L-3 | Baseline migration (`prisma migrate diff` from schema to current DB → `migrate resolve --applied`); README uses `migrate deploy`. |
| L-6 | Fix 54 lint warnings; remove `eslint.ignoreDuringBuilds`. |

---

## Sequencing and PR map

```
Phase 0 (0.1 → 0.2, 0.3, 0.4 in parallel)
   └─ Phase 1 (deps)
        ├─ Phase 2 (2.1 → 2.2, 2.3)
        ├─ Phase 3 (3.1 needs 2.1; 3.2, 3.3, 3.4, 3.5 independent)
        └─ Phase 4 (4.1 → 4.2; 4.3, 4.4 independent)
              └─ Phase 5 → Phase 6 → Phase 7 → Phase 8
```

| PR | Contents | Findings | Effort |
|---|---|---|---|
| 1 | Test DB guard, fixtures, CI Postgres | N-2 | S |
| 2 | Admin script hardening (+ optional N-1 409 stop-gap) | N-5, N-1 | XS |
| 3 | Dependency upgrade | C-1 | S |
| 4 | Curriculum diff | N-1 | M |
| 5 | Sifalo lockdown + random order IDs + phone | C-2, N-13, M-4, M-7 | M |
| 6 | Mux protection | N-3 | S |
| 7 | Public course filtering + search | N-4 | S |
| 8 | Certificate 404 | H-2 | XS |
| 9 | Progress/quiz/certificate unification | H-1, N-10, N-22, L-7 | M |
| 10 | Staff uploads + Resources tab | H-3, N-9 | S |
| 11 | Double purchase + reconciliation | H-4, N-11 | M |
| 12 | User sync + verified linking | N-7, N-8 | S |
| 13 | Rate limits, IP, enroll amount, return URLs, verify page | M-1, M-3, M-5, N-12, N-23 | S |
| 14 | Admin login timing | N-6 | XS |
| 15 | Sanitizer + data migration | N-15 | XS |
| 16 | Instructor ownership + role enum | M-2, N-24 | M |
| 17 | Phase 7 items (may split) | N-14, N-16, N-17, N-18, M-6, M-8, M-9, L-4 | M |
| 18+ | Phase 8 items (one PR per row or small groups) | N-19 – N-30, L-1 – L-3, L-6 | S each |

Rough total: ~12–15 engineering days for PRs 1–17, plus Phase 8.

---

## Feature F-1: Lesson overview in Markdown (owner request, 2026-12-10) [M]

Staff (admin session, ADMIN, INSTRUCTOR) write each lesson's overview in Markdown, or upload a `.md` file; students read it in the lesson's Overview tab under the video.

- **Content:** GitHub-flavoured Markdown (headings, numbered steps, tables, checklists, images, links, code), callouts (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), and Mermaid diagrams and charts in ```mermaid blocks (flowcharts, sequence, timelines, pie and bar/line charts). Up to 100,000 characters.
- **Storage:** new table `LessonOverview` (migration `20261210000000_lesson_overview`, additive). Kept apart from `Lesson` so course and curriculum queries never load paid content.
- **Access:** `GET /api/courses/[slug]/lessons/[lessonId]/overview`, same rules as video: staff; students with a completed enrollment; anyone for a free-preview lesson of a public course. Staff editor: `/api/admin/lessons/[lessonId]/overview` (GET, PUT, DELETE).
- **Safety:** raw HTML in Markdown is dropped, unsafe link/image URLs removed, Mermaid in strict mode, external links open in a new tab.
- **Admin UI:** "Overview" button on each lesson in the course editor: write, upload .md, insert example, live preview, save or remove.
- **Rollout:** the migration must be applied to live (owner "apply") before or with the merge. If the code deploys first, the Overview tab shows the default text instead of failing.

**Done when:** a tutor uploads a .md with steps, a table and a diagram; an enrolled student sees it rendered; a non-enrolled visitor gets 403 for a paid lesson.

## Manual tasks checklist (🧑)

- [ ] Neon backup taken before any cleanup
- [ ] Confirmed whether Neon DB is production
- [ ] Test orders reviewed and cleaned (0.2)
- [ ] Admins told not to save courses with students (until PR 4)
- [ ] Admin default-password check run; all admin passwords rotated
- [ ] PgBouncer passwords rotated (if used)
- [ ] Mux assets switched to signed playback; signing keys set in every environment
- [ ] `TEST_DATABASE_URL` / `.env.test` set up on each dev machine
- [ ] Privacy Policy and Terms text written
- [ ] Rights to third-party logos/videos confirmed

## Follow-up tickets

- **FU-1: Sifalo suite uses fixed test users.** `tests/sifalo-enrollment-security.test.ts` creates/reuses users with fixed `clerkId`s (`test_sifalo_pending_user`, `test_sifalo_fail_user`) and the course `sifalo-audit-test-course`, and never deletes them. Move it to `testUserPool()` from `tests/helpers/fixtures.ts` and clean up its course/orders in `after()`. The `test_sifalo_*` users already in the **live** database, with their orders and enrollments, are now on the 0.2 cleanup list. **Resolved (follow-ups PR): throwaway users and uniquely named courses, cleaned up.**
- **FU-2: Test branch contains a copy of live data.** The Neon test branch (`ep-withered-cloud`) was branched from live and holds real users' emails and orders. Reset it to an empty or anonymised database.

- **FU-3: `scripts/seed-cs50-series.ts` also deletes and recreates curriculum** (`curriculumSection.deleteMany`). Do not run it against a course that has students; switch it to `syncCurriculum` (`lib/courses/curriculum-sync.ts`, now available). **Resolved (follow-ups PR): the script uses `syncCurriculum`; removing a lesson with student data stops it.**
- **FU-4: e2e `/pricing` test targets a page that does not exist.** `e2e/checkout-flow.spec.ts` ("should display pricing plans or course purchase CTA") opens `/pricing`, which has never existed in the app (404), so it fails in all 3 browsers on every branch (confirmed on `main` before and after Phase 1). Either add a pricing page or point the test at the course detail page's purchase CTA. **Resolved (follow-ups PR): the test now checks the course catalogue.**
- **FU-5: WebKit homepage load times out (tied to N-26).** `e2e/quiz-flow.spec.ts` waits for the homepage `load` event, which takes over 30 s in WebKit because the homepage embeds videos hot-linked from third-party CDNs (`futurense.b-cdn.net`, `vz-55be5fed-26d.b-cdn.net`). Fails the same way on `main` before and after Phase 1. Fix with N-26 (self-host media, lazy-load videos); meanwhile the test could use `waitUntil: 'domcontentloaded'`. **Resolved (follow-ups PR): the test waits for `domcontentloaded`. The third-party homepage videos themselves remain part of N-26.**
- **FU-6: Foreign key for `Quiz.lessonId`.** Add `Quiz.lessonId → Lesson` (`onDelete: Cascade` or `SetNull`) as a new migration, after checking live for quizzes whose lesson no longer exists (those would block the constraint).
- **FU-7: Test branch admin still uses the leaked default password.** The Neon test branch (`ep-withered-cloud`) was copied from live before the live admin password was rotated, so its admin account still has the leaked default password removed in 0.4 (N-5). Set a new password (or drop the account) when the test branch is reset or replaced under FU-2. Don't use the test branch's admin credentials anywhere else in the meantime.
- **FU-8: Require currency on Sifalo webhooks.** `app/api/webhooks/sifalo/route.ts` defaults a missing `currency` to `USD` in its zod schema, so a webhook without a currency is treated as USD. Make it required (reject with 400) to match the verify path, which already requires the gateway to report amount and currency (N-13). Check first what a real signed Sifalo webhook sends: none has been received on live yet. **Resolved (follow-ups PR): a webhook without a currency gets 400.**
- **FU-9: Dashboards hide courses that were unpublished after purchase.** `app/dashboard/page.tsx` and `app/dashboard/my-courses/page.tsx` build the enrolled list from `getCoursesAsync()` (public courses only), so students of an unpublished course do not see it there, although the course page and the learn page still open for them (3.3). Live on 2026-12-07: `ultimate-nextjs-guide` is unpublished with 6 completed enrollments. Build the list from the user's completed enrollments instead. **Resolved by 8B.**
- **FU-10: Waitlist status reveals who is on a waitlist.** `GET /api/courses/[slug]/waitlist?email=…` tells anyone whether that email is on the waitlist. Answer only for the signed-in user's own email. **Resolved by 7A (N-14).**
- **FU-11: Certificate ID format `BSA-CERT-0000` (brand kit v2).** The brand kit's certificate template numbers certificates `BSA-CERT-0000` (sequential). Today a `Certificate` has only a cuid `id` and a random `verificationCode` (`CERT-XXXX-XXXX-XXXX-XXXX`), and public verification links already use those. Sequential numbers need a new column, e.g. `serialNumber Int @unique @default(autoincrement())`, as a new migration that backfills existing certificates in `issuedAt` order. Then show `BSA-CERT-` + the zero-padded number on the certificate (`components/certificate-document.tsx`) and in the certificate email, and let `findPublicCertificate` (`lib/certificates/public.ts`) also accept `BSA-CERT-0000`, so old links keep working. `BRAND.certificatePrefix` is already `BSA-CERT`. The migration changes the **live** database, so it runs only after the owner says "apply" (test it on the test branch first). Until then the certificate shows the existing verification code as its "Certificate ID" (PR #11).
- **FU-12: Unknown and unpublished course URLs return HTTP 200.** The 404 page renders but streaming has already sent 200. Search engines may index it as a soft 404. Resolve the course before streaming starts (or in `generateMetadata`) so `notFound()` sets the status. **Resolved by 8B: unknown course URLs return 404.**
- **FU-14: Mux settings so lesson videos cannot be downloaded (owner).** In the Mux dashboard: signed playback policy for lesson assets (with the 3.2 signing keys), MP4 support / static renditions **off** (otherwise `stream.mux.com/<id>/high.mp4` is a download link), and a playback restriction allowing only bitscholar.academy referrers. Screen recording cannot be stopped by any website; DRM would only make it harder.
- **FU-15: Project submissions.** Project lessons used to let students upload files, which were published to everyone as course resources. That upload is removed. If tutors want submissions, build a private submission store (visible to the student and staff only) with its own table. Owner, 2026-12-10: students will send their work privately, so this is the direction.
- **FU-16: Code playground runs student JavaScript with `new Function` in the page.** An enforced CSP (no `unsafe-eval`) would block it, and it runs with the page's permissions. Run it inside the existing sandboxed iframe (`sandbox="allow-scripts"`, `srcdoc`) instead, then enforcing the CSP needs no eval. **Resolved (follow-ups PR): JavaScript runs in a hidden sandboxed iframe (opaque origin) as an inline script, output by postMessage, 5 s limit; checked in Chrome under the enforced CSP: 0 violations, no access to the parent page or cookies.**
- **FU-17: Live site uses a Clerk development instance** (`logical-fox-60.clerk.accounts.dev`). Development instances have usage limits and show a "development mode" badge. Create the Clerk production instance (custom domain, e.g. `clerk.bitscholar.academy`), switch the Vercel keys; the CSP picks up the new host from the key automatically.
- **FU-13: A deleted account can be relinked.** `user.deleted` sets `clerkId: null` and `role: "deleted"`; a new Clerk account with the same verified email links onto that row (as before 2.2). Decide whether to refuse linking onto deleted rows or restore the role. **Resolved by 7B (N-16): deleted accounts are anonymized, so the same email starts a fresh account.**

## Progress

Status as of 2026-12-07.

| Step | Status | Branch / commit |
|---|---|---|
| 0.1 Test-database guard (N-2) | ✅ Done. Merged. | PR #1 |
| 0.3 Curriculum 409 guard (N-1 stop-gap) | ✅ Done. Merged; superseded by 2.1. | PR #2 |
| 0.4 No default admin passwords (N-5) | ✅ Done. Merged; 🧑 live admin password rotated by the owner. Test branch admin: FU-7. | PR #2 |
| 5.1 Admin login timing (N-6) | ✅ Done. Merged. Unknown and known usernames: before 73 ms vs 317 ms, now equal (cost 12). | PR #2 |
| Phase 1: next 15.5.29, audit (C-1) | ✅ Done. Merged. 0 critical / 0 high. | PR #3 |
| L-3: migration baseline | ✅ Done. Merged; live baselined and synced (`migrate status`: up to date). | PR #4 |
| 2.1 Curriculum diff (N-1) | ✅ Done. Merged. Lessons are updated in place by ID; deleting lessons with student data returns 409 `LESSON_DELETE_NEEDS_CONFIRMATION` with per-lesson counts. Replaces the 0.3 stop-gap. 🧑 Owner tested on a local production build against the test branch: unchanged save, rename, reorder, delete with no data, delete with confirm (cancel, then confirm). | PR #5 |
| 0.2 Live test-data cleanup | ✅ Done. Applied on live; dry run afterwards: nothing left to change. Revenue $48 → $19. | PR #6 |
| 0.2 follow-up: demo account + N-1 progress repair | ✅ Done. Applied on live; dry run afterwards: nothing left to change. 3 orders + 3 enrollments VOID, 7 LessonProgress rows restored. | PR #7 |
| 3.4 Certificate 404 (H-2) | ✅ Done. Merged. Unknown IDs 404; no demo certificate; email no longer loaded. The schema has no revocation field, so "revoked" needs a migration if wanted. | PR #9 |
| 4.1 Sifalo verification lockdown (C-2, N-13, M-4, M-7) | ✅ Done. Order lookups by order ID + user only; gateway amount and currency required and exact; random order IDs (ORDER- + 12 crypto-random base32 characters, the 18-character length Sifalo already accepts); wallet number required. Merged on the tests; the owner will watch the next real customer payment in the Sifalo dashboard. Live testing (2026-12-07) found Sifalo 603 "pending" being marked FAILED; fixed on the PR: pending stays PENDING. | PR #8 |
| 3.3 Hide drafts and deleted courses; search hardening (N-4) | ✅ Done. Merged. One `publicCourseWhere` for course page, `/api/courses[/slug]`, tRPC, search index and fallback, enroll, promo and waitlist; drafts stay visible to staff and enrolled students, deleted courses to nobody; index updated on every admin save; `level` from the enum, `limit` 1–50, `offset` ≥ 0, 400 on non-numeric. The app has no sitemap. | `fix/hide-unpublished-courses` |
| 3.2 Mux video protection (N-3), code part | ✅ Done. Merged (#21). Owner still switches Mux to signed playback and sets the signing keys in Vercel. Public course data (course page, `/api/courses[/slug]`, catalogue, homepage, tRPC) keeps playback IDs for preview lessons only (`lib/courses/public-lesson.ts`); the learn page gets a paid lesson's ID and tokens from the playback API after the enrollment check. 🧑 Still open: switch Mux assets to the signed playback policy and set `MUX_SIGNING_KEY_ID` / `MUX_SIGNING_PRIVATE_KEY`; until then an enrolled student could share a raw ID. Fail-closed signing (`lib/mux-server.ts`) and the production env check follow once the keys are set, so playback doesn't break before. | `fix/mux-playback-ids` |
| 2.2 User sync and verified-email linking (N-7, N-8) | ✅ Done. Merged (#22). `lib/auth/user-sync.ts`: reads find by `clerkId` and create once, never overwrite name/avatar/email; email linking only for a verified Clerk email onto a row whose `clerkId` is null or `manual_`, otherwise logged and refused. Webhook uses the same rules; name follows Clerk, avatar only while it is a Clerk or default image (uploads kept), email only to a verified unused address. No migration: `nameEditedAt`/`avatarEditedAt` replaced by the avatar-host rule. | — |
| 2.3 Plain-text notes and posts (N-15) + resource/video lockdown | ✅ Done. Merged (#23). `sanitizeText` stores text as typed: no HTML escaping; NFC, line endings normalised; control, zero-width and bidi characters removed; titles and file names single-line. React escapes on render; no `dangerouslySetInnerHTML` in the app; notes and posts keep their line breaks. Live DB had 0 notes, threads and replies, so no unescape script was needed. Owner request: course resources are staff-only to upload or delete (UploadThing `courseResourceUploader` was open to any signed-in user and accepted any course); students only open and download them; the student upload boxes on the lesson page (Resources tab and project lessons) are removed. Video files are refused as resources; the player has no right-click menu. Admin editor's resource delete now sends the course (it always failed before). | #23 |
| F-1 Lesson overview in Markdown | ✅ Done. Merged (#24). `LessonOverview` table applied to live 2026-12-10 at the owner's request (migration recorded in `_prisma_migrations`). | #24 |
| 3.1 Server-side completion, one progress/certificate path (H-1, N-10, N-22) | ✅ Done. Merged (#25); `watchedSeconds` column applied to live 2026-12-10 at the owner's request. New `lib/learning/progress.ts` is the only writer of lesson progress and certificates (used by `/api/progress`, quiz submit, `/api/certificates`, the certificate job). Videos with media complete when the server has credited 90% of the video's length; credit per report is limited by wall-clock time (≤2× speed, gaps capped at 60 s), so reporting the end position does not complete. Quiz lessons with a quiz complete only with a passing attempt; other lessons and projects by "Mark complete". Completion is one-way; the un-complete toggle and the quiz "Mark Completed" skip button are gone. Certificates need a completed enrollment, a course with certificates and every lesson complete (no admin-role bypass). Quiz submit: failed attempts return only the score; quiz without a lesson → 404; attempt limit enforced under an advisory lock. | #25 |
| 3.5 Staff-only uploads + working Resources tab (H-3, N-9) | ✅ Done. Merged (#26); `UploadedFile.userId` made nullable on live 2026-12-11 at the owner's request. Staff-only uploads and delete-with-course shipped in #23. Now: `requireCourseManager()` accepts an admin-panel login on its own (no Clerk account) or a Clerk ADMIN/INSTRUCTOR; a Clerk staff account wins when both exist, and an admin session is never attributed to a student account. `assertCanManageCourse()` (missing/deleted course → 404; admins any course; instructors any course until Phase 6 adds ownership). Used by the UploadThing course uploader and resource POST/DELETE; resource GET lets staff list without an enrollment. `UploadedFile.userId` is nullable (admin-panel uploads store `uploadedBy = "admin:<id>"`). Admin editor sends `x-course-id`/`x-lesson-id`, checks every response and toasts failures. | #26 |
| 4.2 Charge-without-enrollment and double purchase (H-4, N-11) | ✅ Done. Merged (#27). N-11: a quote is refused with 409 `ALREADY_ENROLLED` when the student has a completed enrollment. H-4: a paid order is never blocked by promo limits (they are checked at quote time; at payment the order completes and staff get an alert; zero-value orders are still refused). `finalizeGatewayPayment` wraps every gateway-confirmed path (checkout, verify, webhook): if enrolling fails, the order becomes `PAID_NOT_ENROLLED` (new status; allowed from PENDING, FAILED, EXPIRED, never VOID), the gateway proof is kept in a `PaymentEvent`, an alert fires and an Inngest retry is queued; `retryPaidOrder` completes it. Nightly Inngest job (02:30 UTC): finishes `PAID_NOT_ENROLLED`, re-checks gateway orders pending 15 min–48 h with Sifalo, reports (does not change) completed orders without an enrollment and older pending orders. The verify page shows "Payment received" instead of redirecting. Live check 2026-12-11 (read-only): 6 COMPLETED orders without an enrollment, all $0.00 August test orders with no payment event (reported, not changed); 34 PENDING (1 under 48 h). No migration. 🧑 Inngest must be connected in production for the retry and nightly jobs to run. | #27 |
| 4.3 Promo and rate limits (N-12, M-1, M-3, M-5) | ✅ Done. Merged (#28). N-12: promo limiter keyed on student (10 / 10 min) and IP (30 / 10 min), never on the code; 5 invalid codes in an hour lock promo codes for that student for 30 min (checkout and validate-promo; invalid codes are `PaymentError` `INVALID_PROMO`). M-1: `getClientIp()` uses `x-vercel-forwarded-for` / `x-real-ip` only (raw `x-forwarded-for` only outside production), in all 6 routes; checkout, promo, auth and admin-login limits fail closed in production without Redis; a Redis call error falls back to a per-instance limiter, never allow-all. M-3: `/api/enroll` takes amount and reference from the verified order (free courses: 0), already-enrolled is a no-op. M-5: Sifalo return/cancel/callback URLs from `absoluteUrl()` (NEXT_PUBLIC_APP_URL or the brand domain), not `Origin`. Also found: Prisma loads `.env` into test processes, so tests could reach the production Redis; Redis is now off under tests (`NODE_ENV=test` or `TEST_DATABASE_URL`) and the test env blanks the Upstash variables. No migration. | #28 |
| 4.4 Verify page (N-23) | ✅ Done. Merged (#29). `lib/payments/verify-polling.ts`: in-between statuses (processing, initiated, in_progress, …), rate limits, server and network errors count as pending; `PAID_NOT_ENROLLED` shows "Payment received"; only definite answers show an error. Automatic re-checks with backoff 2 s → 4 s → 8 s → 15 s → 30 s for about 3 minutes, then "Check again". The order ID is sent as `orderId`; `sid` only when the return URL had a real one. Server: any undecided gateway status is answered as `pending`. No migration. | #29 |
| 6.1 Instructor ownership (M-2) | ✅ Done. Merged (#30); `User.instructorId` applied to live 2026-12-11 at the owner's request. New `User.instructorId` (unique, nullable) links an INSTRUCTOR account to its tutor profile; admins set it on the Users page. `canManageCourse`: admins any course; instructors only courses whose `instructorId` is their own profile; unlinked instructors nothing. Used by course detail/edit/waitlist, course list (filtered) and create (own profile forced), quizzes (via the lesson's course), lesson overviews, resources and uploads. Archiving a course and adding/removing tutor profiles are admin-only; instructors edit only their own profile. Discussion deletes: author, ADMIN, or the course's instructor (`assertCanModerateDiscussion`). Notes: owner only (`validateOwnership` lost its role bypass). Live has 0 INSTRUCTOR accounts. | #30 |
| 6.2 Role enum (N-24) | ✅ Done. Merged (#31); applied to live 2026-12-11 right before the merge (15 student → STUDENT, 3 ADMIN). Prisma `enum Role { STUDENT INSTRUCTOR ADMIN DELETED }`, default STUDENT. Migration `20261211180000_role_enum` converts the column with `upper(role)::"Role"` in one statement (live: 15 `student` → STUDENT, 3 ADMIN unchanged); any unknown value fails the whole migration. Code: user sync, Clerk webhook (`DELETED`), seed, analytics count, admin Users page and filter, no-DB fallback. | #31 |
| 7 (part A): N-14, N-17, N-18, M-6, M-8 | ✅ Done. Merged (#32). N-14: waitlist GET checks only the signed-in user's own address (`?email=` ignored), POST says "already joined" only to the address owner, both rate limited per IP, generic errors (course API was already generic). N-17: `ALLOW_STATIC_FALLBACK` ignored (and logged) in production; env validator rejects it. N-18: `docker/pgbouncer/userlist.txt` and `pgbouncer.ini` (which had a plaintext password) removed from git and ignored; the PgBouncer container builds its config from env with SCRAM-SHA-256. M-6: unsubscribe links signed with a dedicated `UNSUBSCRIBE_SECRET` (≥32 chars), no hardcoded fallback; without it emails go out without the link and an alert fires; links signed before (with the first set API key) still verify. M-8: profile update validated (`lib/profile.ts`: cleaned name 1–100, avatar only UploadThing/Clerk/bundled image, no other fields) and returns only id/name/avatar. No migration. 🧑 Set `UNSUBSCRIBE_SECRET` in Vercel; remove `ALLOW_STATIC_FALLBACK` from any deployment env. Git history still contains the old PgBouncer hashes: rotate those passwords if used anywhere. | #32 |
| 7 (part B): N-16, L-4 | ✅ Done. Merged (#33); migration applied to live 2026-12-12 at the owner's request (values unchanged). N-16: `lib/users/anonymize.ts` used by admin "Delete user" and the Clerk `user.deleted` webhook: keeps orders, promo usages, payment events, enrollments, certificates, progress and discussion posts under "Deleted user"; removes notes, avatar uploads, waitlist/newsletter entries, email preferences and unsent emails; scrubs email, name, avatar, Clerk and tutor links; email logs keep no address. Enrollment, CheckoutOrder and PromoCodeUsage → User are `onDelete: Restrict`. Self-delete check works for admin-panel logins (by email). Deleted users hidden from the Users list unless filtered. Resolves FU-13 (the email is scrubbed, so a new account starts fresh). L-4: PromoCode `discountAmount`, `minOrderAmount`, `maxDiscountAmount` → `Decimal(10,2)` (live values already whole cents). | #33 |
| 7 (part C): M-9 CSP | ✅ Done. Merged (#34); live sends the report-only header. `lib/security/csp.mjs` builds the policy (Clerk host decoded from the publishable key; PostHog, Sentry, Pusher hosts from env; Mux, UploadThing, Cloudflare bot check; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'self'`, no `unsafe-eval`). Sent as `Content-Security-Policy-Report-Only` (enforced only with `CSP_ENFORCE=true`), reports to `/api/csp-report`, which logs directive, blocked host and page path only (no full URLs), capped and rate limited. Checked in a real browser on a production build: 0 violations on home, catalogue, a course page, login, signup and checkout verify; a planted outside script was reported. 🧑 After about a week of clean `[CSP report]` logs in Vercel, set `CSP_ENFORCE=true`. | #34 |
| 8 (part A): N-27, N-29, L-1, L-2, N-30 | ✅ Done. Merged (#35). N-27: `/api/health?probe=readiness` needs an admin-panel session or `INTERNAL_METRICS_TOKEN` (admin keep-alive still works; liveness stays public, Docker checks use it). N-29: `lib/security/internal-auth.ts` compares the metrics token in constant time (db-metrics and readiness); unsubscribe forgery alerts carry a 12-character email fingerprint, not the address. L-1: `/api/email-preview` uses sample data only (personal email and name removed) and in production needs an admin-panel session (404 otherwise). L-2: `/api/checkout/session` (still created PENDING orders), `/api/webhooks/stripe`, `lib/stripe.ts` and the `stripe` dependency removed. N-30: `scratch/` untracked (`public/vite.svg` was already gone). No migration. | #35 |
| 8 (part B): N-19, N-20, N-21 | ✅ Done. Merged (#36); live: unknown course 404. N-19 / FU-12: unknown course URLs now return a real **404** (the course page's loading skeleton forced streaming with status 200; it is removed, and the catalogue's loading screen moved into `app/courses/(catalog)/` so it no longer covers course pages; checked on a production build: unknown course 404, catalogue and course pages 200). Checkout never shows the built-in sample catalogue's prices: 404 → "course not found", other failures → "We couldn't load this course" with a retry. N-20: already done in the UI work (discount from real prices, "Enroll for free"); test added. N-21 / FU-9: dashboard and My courses load courses by enrollment (`getEnrolledCoursesAsync`), so a course unpublished after purchase stays listed; deleted courses never; only paid enrollments count (placeholder numbers were already removed). No migration. | #36 |
| 8 (part C): N-28 double opt-in | ✅ Done. Merged (#37); migration applied to live 2026-12-12 at the owner's request. `lib/newsletter/subscribe.ts`: signing up (or re-subscribing an unsubscribed address) never activates; it emails a confirmation link (7 days, single use, only the SHA-256 of the token stored; one email per address per 2 minutes) sent directly through Resend (no queue needed). `/api/subscribe` answers the same for every address. New `/api/subscribe/confirm` activates, then sends the welcome email once; rate limited. Existing active subscribers are unchanged. Note: no page calls `/api/subscribe` yet (the homepage form sends nothing, see N-26). | #37 |
| 8 (part D): L-3, L-6 | ✅ Done. Merged (#38). L-3: already done in PR #4; re-checked 2026-12-12 (read-only): `prisma migrate diff` live ↔ schema is empty and `migrate status` says all 11 migrations are applied; the README already uses `migrate deploy`. L-6: all 49 lint warnings fixed (unused imports/variables removed; data-loading effects start on the next tick, as the verify page already did; the learn page's intentional per-lesson resets carry a one-line reason; stale disable comments removed); `eslint.ignoreDuringBuilds` removed, so builds run lint. Found on the way: the admin-session cache's size limit (`pruneExpiredAndBoundCache`) was never called; it now runs before each new cache entry. No migration. | #38 |
| Follow-ups (code) FU-1, FU-3, FU-4, FU-5, FU-8, FU-16 | 🔄 PR open. See each FU below. No migration. Still open: FU-2 + FU-7 (reset the test database), FU-6 + FU-11 (need live migrations), FU-15 (feature), FU-14 + FU-17 (owner, outside services). | — |
| FU-1 – FU-10 | Open. FU-1's live rows are cleaned up by 0.2; the test itself still needs fixing. | — |
| FU-11 Certificate ID `BSA-CERT-0000` | Open. Needs a migration on live; waits for the owner's "apply". Certificates show the verification code meanwhile. | — |

## Final verification

When all PRs are merged, re-run the audit method: `tsc --noEmit`, `eslint .` (0 warnings), full `pnpm test` (all 14 suites, test DB), `pnpm audit --prod` (0 critical/high), and spot-check each finding's repro from the audit. Record results in a follow-up audit file.
