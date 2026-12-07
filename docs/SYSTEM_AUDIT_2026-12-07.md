# BitScholar Academy — Full System Audit

| | |
|---|---|
| **Date** | 2026-12-07 |
| **Scope** | Full repository at commit `fe0ea75` (branch `main`): API routes, auth, payments, learning flows, admin panel, public pages, config and infrastructure |
| **Builds on** | [SECURITY_AUDIT_2026-12-06.md](SECURITY_AUDIT_2026-12-06.md) (commit `43a515b`). Every finding in it was re-checked against the current code. |
| **Method** | Manual code review; `tsc --noEmit`; `eslint .`; `pnpm test` (partial, see §1.2); `pnpm audit --prod`; read-only database queries to confirm findings; local checks of sanitizer and bcrypt behaviour |
| **Changes made** | No code changes. This report is the only file added. |

---

## 1. Executive Summary

The two commits since the last audit only changed branding. **None of the 22 earlier findings has been fixed except L-5** (build output in git). This audit also found **30 new issues**. The most serious are:

1. **Saving a course in the admin editor deletes every student's progress, notes, discussions and lesson files for that course** (N-1). This happens on every save.
2. **The test suite writes to the live Neon database** and changes real users' orders and enrollments (N-2). This was observed during this audit.
3. **Paid lesson videos can be watched without paying** (N-3): the video IDs of all lessons are sent to the public course page, Mux signed playback is not configured, and the "Preview" button plays the first paid lesson.
4. **Draft (unpublished) and deleted courses are publicly visible** through the course page, the course API and search (N-4).
5. **Default admin passwords are committed** in the seed scripts (N-5).

### 1.1 Findings by severity

| Severity | Still open from 2026-12-06 | New | Total open |
|---|---|---|---|
| 🔴 Critical | 2 | 2 | **4** |
| 🟠 High | 4 | 4 | **8** |
| 🟡 Medium | 9 | 12 | **21** |
| ⚪ Low / UI / Hygiene | 6 | 12 | **18** |

### 1.2 Build and test health

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | ✅ 0 errors |
| ESLint (`eslint .`) | ⚠️ 0 errors, 54 warnings (unchanged) |
| Unit tests (`pnpm test`) | ⚠️ **Stopped on purpose.** 116 tests passed across the first 7 suites. The run was stopped after we found it was writing to the live database (N-2), so the last 5 suites have no result. |
| Dependency audit (`pnpm audit --prod`) | ❌ 96 vulnerabilities: **4 critical**, 31 high, 49 moderate, 12 low. `next` now needs **≥ 15.5.28** (two new advisories since the last audit). |

---

## 2. Status of the 2026-12-06 Findings

| ID | Issue | Status | Notes |
|---|---|---|---|
| C-1 | Vulnerable Next.js and dependencies | ❌ Open, **worse** | Installed `next@15.5.22`. New critical advisories: RCE in Image Optimization via SVG and AVIF (`next.config.mjs` allows remote images from 7 hosts). Patched in `≥ 15.5.28`. |
| C-2 | Sifalo `GET` verification: no ownership or amount check, `OR: [{}]` | ❌ Open | `app/api/checkout/sifalo/route.ts:58-120` unchanged. See also N-13. |
| H-1 | Client decides lesson completion; certificates can be forged | ❌ Open | `app/api/progress/route.ts:163-168` |
| H-2 | Any `/certificates/<anything>` URL shows a "Digitally Verified" certificate | ❌ Open | `app/certificates/[id]/page.tsx:34-40` |
| H-3 | Any signed-in user can upload course resources | ❌ Open | `app/api/uploadthing/core.ts:45-62` |
| H-4 | Customer can be charged without being enrolled | ❌ Open | `lib/payments/service.ts:67-89, 366-443` |
| M-1 | Rate limits fail open; `x-forwarded-for` spoofable | ❌ Open | `lib/rate-limit.ts:108-115` |
| M-2 | Instructor role over-privileged | ❌ Open, **wider** | Also: any instructor can edit or delete any student's notes and discussion posts (`lib/auth-policy.ts:197` role bypass in `validateOwnership`). |
| M-3 | `/api/enroll` trusts client `amountPaid` | ❌ Open | `app/api/enroll/route.ts:82, 148, 158` |
| M-4 | Predictable order IDs | ❌ Open | `lib/payments/service.ts:199` |
| M-5 | Gateway URLs built from `Origin` header | ❌ Open | `app/api/checkout/sifalo/route.ts:417` |
| M-6 | Unsubscribe HMAC key reuses other secrets / hardcoded fallback | ❌ Open | `lib/email-delivery.ts:13-17` (fallback string renamed only) |
| M-7 | Placeholder phone `630000000` sent to gateway | ❌ Open | `app/api/checkout/sifalo/route.ts:468` |
| M-8 | Profile update has no validation; returns full user row | ❌ Open | `app/api/user/profile/route.ts`. See also N-7. |
| M-9 | No Content-Security-Policy | ❌ Open | `next.config.mjs` |
| L-1 | `/api/email-preview` public, contains owner's personal email and name | ❌ Open | `app/api/email-preview/route.ts:19-61` |
| L-2 | Deprecated Stripe route still creates `PENDING` orders | ❌ Open | `app/api/checkout/session/route.ts` |
| L-3 | Only 2 migrations; README uses `db push` | ❌ Open | |
| L-4 | `PromoCode` money fields are `Float` | ❌ Open | `prisma/schema.prisma:291-293` |
| L-5 | Build output committed | ✅ Fixed | `dist/`, `playwright-report/`, `test-results/` no longer tracked. Note: `scratch/` is in `.gitignore` but 3 files in it are still tracked. |
| L-6 | Lint ignored during builds; 54 warnings | ❌ Open | |
| L-7 | Quiz attempt limit is count-then-insert | ❌ Open | |

---

## 3. New Findings

### 🔴 N-1 — Saving a course wipes all student data for that course

**Location:** `app/api/admin/courses/[slug]/route.ts:101-127`; `components/admin/course-editor.tsx:321-331`; cascades in `prisma/schema.prisma`

Every save in the admin course editor sends the full `curriculum`. The `PUT` handler then runs `curriculumSection.deleteMany({ courseId })` and recreates every section and lesson. Because `Lesson` children are `onDelete: Cascade`, the delete also removes, **for every student of that course**:

- `LessonProgress` (completed lessons, watch position)
- `Note`
- `DiscussionThread` and their replies
- `UploadedFile` rows attached to lessons (course resources)

Lesson IDs are reused when the lessons are recreated, so the course looks fine afterwards, but the student data is gone. `Enrollment.progress` is not touched, so dashboards still show the old percentage while the lesson checkmarks are empty. Quizzes survive only because `Quiz.lessonId` has no foreign key.

**Recommendation:** Never delete-and-recreate the curriculum. Diff it instead: `update` existing sections and lessons by ID, `create` new ones, and delete only the lessons the admin actually removed (with a confirmation that lists how much student data will be lost). Until this is fixed, avoid saving courses that have enrolled students, and take a database backup first.

---

### 🔴 N-2 — The test suite writes to the live database

**Location:** `tests/phase4-5-atomic-checkout.test.ts:12-18` (and other suites); `tests/run-tests.ts`; `.env`

`pnpm test` loads `.env`, which points `DATABASE_URL` at the Neon database `ep-square-block-…/neondb`. The checkout tests take **the first real user in the database** (`prisma.user.findFirst()`) and create, complete and reverse orders for that user.

**Observed during this audit (read-only query after the run):**

| Order | User | Course | Status | Amount |
|---|---|---|---|---|
| `ORDER-MXCXSUB3-131` | `cms4iykpb000fuls010hdndt0` | `ultimate-nextjs-guide` | PENDING | 29 |
| `ORDER-MXCXSZA9-802` | same | same | COMPLETED | 0 (`PROMO_FREE`) |
| `ORDER-MXCXT46M-395` | same | same | COMPLETED | 29 (no real payment) |
| `ORDER-MXCXT99T-938` | same | same | REVERSED | 29 |

That user now has a `COMPLETED` enrollment tied to a $29 order that was never paid, which also inflates revenue figures. A `FAILED` order for `sifalo-fail-cleanup-course` created at 06:19 UTC, before this audit started, shows the tests have been run against this database before. The database holds 161 orders and 20 users; an unknown number of the orders are test data.

**Recommendation:**
- Run tests only against a dedicated database. In `tests/run-tests.ts`, refuse to start unless `DATABASE_URL` matches a test host (or a `TEST_DATABASE_URL` is set). CI already uses a local Postgres.
- Tests must create their own users and courses and delete them afterwards.
- Clean up the rows above, and review earlier test orders (provider `SIFALO_PAY`, `PROMO_FREE` or `SIFALO` on `ultimate-nextjs-guide`, and courses named `*-cleanup-course`). If this database is production, check whether user `cms4iykpb000fuls010hdndt0` had a real enrollment on `ultimate-nextjs-guide` before the tests overwrote it.

---

### 🟠 N-3 — Paid lesson videos can be watched without enrolling

**Location:** `lib/db-data.ts:40-48, 107`; `app/courses/[slug]/page.tsx`; `components/course-detail-client.tsx:267-273`; `lib/trpc/routers/courses.ts:60-92`; `lib/mux-server.ts:239-266`

Three problems combine:

1. **Every lesson's `muxPlaybackId` is public.** The course detail page, `GET /api/courses/[slug]` and the public tRPC `courses.getCourse` all return the playback ID of every lesson, not only preview lessons.
2. **Signed playback is not configured.** `.env` has no `MUX_SIGNING_KEY_ID` or `MUX_SIGNING_PRIVATE_KEY`, so `getMuxPlaybackConfig` returns unsigned playback. If signing fails, it also falls back to unsigned (fail-open, line 265). If the Mux assets use a public playback policy, anyone can stream `https://stream.mux.com/<id>.m3u8`.
3. **The sidebar "Preview" button plays a paid lesson.** It picks the first lesson with *any* playback ID, ignoring `lesson.preview`, and passes the raw ID straight to `<MuxPlayer>`. The playback API correctly returns 403, but the player has already started.

**Recommendation:** Use signed playback policies on all Mux assets and set the signing keys. Remove `muxPlaybackId` from every public payload (return it only for `preview` lessons). Make the Preview button use the first `preview` lesson only, and play only from the config returned by the playback API. Make `getMuxPlaybackConfig` fail closed for non-preview lessons.

---

### 🟠 N-4 — Draft and deleted courses are publicly visible

**Location:** `lib/db-data.ts:40` (`getCourseAndInstructorAsync`); `app/api/courses/[slug]/route.ts`; `lib/search/indexer.ts:61-64, 112-114, 140-163`

- The course detail page and `GET /api/courses/[slug]` filter only `isDeleted: false`. **Unpublished drafts** are fully visible to anyone who knows or guesses the slug, including curriculum, price and video IDs (see N-3).
- Search: `syncAllCourses` indexes **every** course (drafts and deleted ones). The database fallback in `searchCourses` has no `isPublished` or `isDeleted` filter either.
- **Meilisearch filter injection:** `level` from the query string is interpolated into the filter (`level = "${level}"`). A value containing `"` can rewrite the filter.
- `limit` and `offset` are not bounded; non-numeric values cause a 500.

**Recommendation:** Add `isPublished: true, isDeleted: false` to every public query, and index only published courses. Validate `level` against the known enum and clamp `limit` (for example 1–50).

---

### 🟠 N-5 — Default admin passwords are committed

**Location:** `prisma/create-admin.ts:15, 41`; `prisma/seed-admin.ts:7`

If `ADMIN_PASSWORD` is not set, the scripts create the admin account with a hardcoded password (`EstAdmin2026!` or `YahyeBaron-123`). Both are now in git history. `create-admin.ts` also prints the password to the console.

**Could not verify:** a read-only check of whether any live admin account still uses one of these passwords could not be completed in this session. Please check it manually (compare each `Admin.passwordHash` with `bcrypt.compare`).

**Recommendation:** Make the scripts fail if `ADMIN_PASSWORD` is missing or shorter than 16 characters. Never print it. Rotate every admin password that may have been created with a default.

---

### 🟠 N-6 — Admin login leaks which usernames exist (timing)

**Location:** `app/api/admin/auth/login/route.ts:11, 63-64`

The dummy hash used for unknown usernames has bcrypt cost **10**. `create-admin.ts` hashes real passwords with cost **12**. Measured locally: an unknown username takes about **87 ms**, a real one about **315 ms**. This contradicts the earlier audit's statement that timing was equal, and it lets an attacker confirm admin usernames. Rate limiting (M-1) can be bypassed, so this is practical.

The login also `.trim()`s the password, so passwords with leading or trailing spaces never match.

**Recommendation:** Generate the dummy hash at startup with the same cost as real hashes (`bcrypt.hash(randomBytes, 12)`), and store all admin hashes with one cost. Do not trim passwords.

---

### 🟡 N-7 — Profile changes are lost, and every request writes to the database

**Location:** `lib/db-data.ts:335-388` (`getCurrentDbUserAsync`)

`getCurrentDbUserAsync` runs `prisma.user.upsert` on **every** call: every page render and every authenticated API request. The upsert sets `name` and `avatar` from Clerk, so:

- A name saved on `/dashboard/profile` (`POST /api/user/profile`) is overwritten on the next request.
- An avatar uploaded with `avatarUploader` is overwritten by the Clerk image on the next request.
- Every request is a write that also loads all enrollments with their courses, which adds load on the Neon connection pool.

**Recommendation:** Read the user by `clerkId` first and write only when something has changed, or keep the sync only in the Clerk webhook. Store user-edited name and avatar in separate fields, or stop syncing them from Clerk once the user has edited them.

---

### 🟡 N-8 — Accounts are linked by email without checking verification

**Location:** `lib/db-data.ts:390-414`; `app/api/webhooks/clerk/route.ts:111-128`

When the `clerkId` upsert hits a unique-email conflict, the code attaches the signed-in Clerk user to the existing record with that email. The Clerk webhook also upserts **by email**. Neither checks that the email is verified (`primaryEmailAddress.verification.status`), although the code comment says it does. Admin manual enrollment creates users with `clerkId: manual_<timestamp>` (`app/api/admin/enrollments/route.ts:292`), so anyone who registers that email in Clerk takes over the record and its enrollments.

**Recommendation:** Link by email only when Clerk reports the email as verified. Prefer linking only records whose `clerkId` is null or starts with `manual_`.

---

### 🟡 N-9 — Admin "Resources" tab is broken

**Location:** `components/admin/course-editor.tsx:146-154, 603-621`; `app/api/resources/route.ts:234-243`; `app/api/uploadthing/core.ts:349-353`

- **Delete is a broken API call.** The editor calls `DELETE /api/resources?id=…` without `courseId`. The API requires `courseId` and returns 400. The UI ignores the response, shows "Resource removed" and drops the row, and the file comes back on reload.
- **Wrong auth system.** `/api/resources` and the UploadThing route use `requireAuthUser()` (Clerk). The admin panel uses its own admin-session login. An admin who signed in only through `/admin/login` gets 401 on list, upload and delete.
- The uploader never sends the `x-course-id` / `x-lesson-id` headers that `core.ts` reads.

**Recommendation:** Send `courseId` on delete and check `res.ok` before updating the UI. Have the resource and upload endpoints accept `requireStaffOrAdmin()` (with the course-ownership check from H-3 and M-2).

---

### 🟡 N-10 — Quiz answers can be brute-forced; quiz progress is inconsistent

**Location:** `app/api/quiz/[quizId]/submit/route.ts:150-158, 198-243, 245-257`

- A **failed** attempt still returns `isCorrect` for each question. With 5 attempts per 10 minutes, a student can find the right answer to every question in a few rounds without learning anything.
- If the quiz's lesson no longer exists, the course-access check is skipped, so any signed-in user can submit.
- A pass sets `enrollment.progress` directly (it can go **down**, unlike the progress API, which only goes up), and never issues the certificate that `/api/progress` would issue at 100%.

**Recommendation:** On a failed attempt, return only the score. Return 404 when the quiz has no lesson. Move progress and certificate logic into one shared server function used by both routes.

---

### 🟡 N-11 — Users can pay twice for the same course

**Location:** `lib/payments/service.ts:50-138`; `app/checkout/page.tsx:96-106`

`createCheckoutQuoteAndOrder` never checks for an existing `COMPLETED` enrollment. The checkout page checks only on the client. A second purchase is charged and silently overwrites the first enrollment's order link.

**Recommendation:** Reject the quote with 409 when a completed enrollment already exists.

---

### 🟡 N-12 — Promo codes can be guessed without limit

**Location:** `lib/rate-limit.ts` (`checkPromoRateLimit`); `app/api/checkout/validate-promo/route.ts:22`

The rate-limit key includes the promo code itself, so every new guess gets a fresh limit. Trying thousands of codes is not throttled.

**Recommendation:** Key the limiter on user and IP only (for example 10 checks per 10 minutes), and add a lockout after repeated invalid codes.

---

### 🟡 N-13 — `VERIFY` can confirm the wrong order

**Location:** `app/api/checkout/sifalo/route.ts:187-197, 225-271`

- The lookup is `OR: [{ id }, { providerRef }, { courseId }]`, ordered by newest. If the user has a newer order for the same course, `VERIFY` checks that one instead of the order in the URL.
- If no order of the user's is found, `targetOrderId` falls back to the client-supplied reference, and `finalizeSuccessfulPayment` looks it up **without a user filter**, so the call can complete someone else's order.
- The amount check is skipped when the gateway omits `amount`.

**Recommendation:** Look up by order ID only, scoped to the user. Return 404 if it is not found. Require the gateway amount and currency to be present and to match.

---

### 🟡 N-14 — Waitlist reveals emails and has no rate limit

**Location:** `app/api/courses/[slug]/waitlist/route.ts:105-132, 15-93`

`GET …/waitlist?email=x` tells anyone whether that email is on the waitlist. `POST` has no rate limit, and both handlers return raw `error.message` (Prisma internals) to the client. `GET /api/courses/[slug]` leaks `error.message` the same way.

**Recommendation:** Ignore the `email` parameter for anonymous users, add `checkPublicApiRateLimit`, and return generic error messages.

---

### 🟡 N-15 — Note and discussion text shows `&amp;` and `&lt;`

**Location:** `lib/sanitize.ts:13-19`; used by notes, discussions and replies

`sanitizeText` uses `sanitize-html`, which **HTML-escapes** the text before it is stored. Verified: `Tom & Jerry: if (a < b && c > d)` is stored as `Tom &amp; Jerry: if (a &lt; b &amp;&amp; c &gt; d)`. React escapes again when rendering, so students see the entities. This breaks every code snippet in a programming course.

**Recommendation:** Store the raw text (trimmed and length-checked) and rely on React's escaping when rendering. Use `sanitizeHTML` only where HTML is actually rendered.

---

### 🟡 N-16 — Deleting a user destroys financial records

**Location:** `app/api/admin/users/[id]/route.ts:229-276`

User deletion hard-deletes `CheckoutOrder` and `PromoCodeUsage` rows, so revenue and payment history is lost. The "cannot delete yourself" check compares an `Admin.id` with a `User.id`, which never match, so it does nothing for admin-session callers. The Clerk webhook, by contrast, soft-deletes (`role: 'deleted'`).

**Recommendation:** Soft-delete or anonymize the user and keep orders and payment events.

---

### 🟡 N-17 — `.env` enables static course fallback

**Location:** `.env` (`ALLOW_STATIC_FALLBACK=true`); `lib/db-data.ts:12-14`

If this file is used in a deployment, the app shows the hardcoded `lib/data.ts` catalog (with its prices) whenever the database is slow or unreachable.

**Recommendation:** Keep this flag out of any production environment, and have `lib/env-validator.ts` fail startup if it is set in production.

---

### 🟡 N-18 — Committed PgBouncer password hashes

**Location:** `docker/pgbouncer/userlist.txt`

The file contains MD5 password hashes for `app_user` and `pgbouncer_admin`. MD5 hashes in this format are fast to crack offline.

**Recommendation:** Generate the file at deploy time from secrets, switch to SCRAM-SHA-256, and rotate those passwords if they are used anywhere.

---

### ⚪ Low, UI mismatches and hygiene

| ID | Issue | Location | Recommendation |
|---|---|---|---|
| N-19 | Unknown course slug renders a **different** course (`ultimate-nextjs-guide`) with status 200 instead of 404. The checkout page falls back to stale static prices if the API fails. | `components/course-detail-client.tsx:37`; `app/checkout/page.tsx:45-86` | Call `notFound()` in the server page; show an error instead of static prices. |
| N-20 | "70% OFF" badge is hardcoded, whatever the real prices are. Free courses show "Enroll Now — $0". | `components/course-detail-client.tsx:396-398` | Compute the discount from `price` and `originalPrice`; hide it when there is none. |
| N-21 | Dashboard shows invented numbers: streak is always 3 (or 1), "0 Certificates" is hardcoded, XP starts at 350. "Completed" counts refunded and failed enrollments. A purchased course disappears once it is unpublished. | `app/dashboard/page.tsx:29-36, 103` | Use real data; filter by `paymentStatus`; load enrolled courses by enrollment, not from the published catalog. |
| N-22 | "Mark complete" acts as a toggle in the UI, but the server never un-completes, so the checkmark flips back. | `app/courses/[slug]/learn/page.tsx:641-658` | Remove the un-complete action, or support it on the server. |
| N-23 | Verify page treats any gateway status other than `pending` (e.g. `processing`) as a failure, and sends the order ID as `sid`. There is no automatic re-check. | `app/checkout/verify/page.tsx:63-106` | Map intermediate statuses to "pending" and poll with backoff. |
| N-24 | User role casing is inconsistent: new users get `student`, admin "demote" saves `STUDENT`, manual enrollment creates `STUDENT`, deleted users get `deleted`. The "Students" filter misses most of them. | `lib/db-data.ts:351`; `app/admin/users/page.tsx:29`; `lib/validation-schemas.ts:241` | Use one enum (a Prisma `enum Role`) and migrate existing rows. |
| N-25 | Footer "Privacy Policy" and "Terms of Service" both link to `/`. The site takes payments and collects emails without either page. | `components/footer.tsx:180-185` | Publish both pages. |
| N-26 | Homepage: 13 dead `href="#"` links; WhatsApp link `wa.me/` has no number; videos are hot-linked from a third-party CDN (`futurense.b-cdn.net`, `vz-55be5fed-26d.b-cdn.net`) that you do not control; the logo marquee says "Technologies used by the world's top companies" and includes a misspelled "Saleforce" logo. | `lib/home-template.ts` | Fix the links; host your own media; check you have the rights to use third-party logos and content. |
| N-27 | `/api/health?probe=readiness` is public: it reveals which integrations are misconfigured and lets anyone trigger a database query (which wakes Neon). | `app/api/health/route.ts:219-257` | Require the metrics token for readiness, or drop the `warnings` field. |
| N-28 | Subscribe endpoint re-activates an unsubscribed email for anyone, with no confirmation email. | `app/api/subscribe/route.ts:27-45` | Use double opt-in. |
| N-29 | `/api/db-metrics` compares the bearer token with `===` (not timing-safe). Unsubscribe failures send the raw email address to alerting. | `app/api/db-metrics/route.ts:26-29`; `app/api/unsubscribe/route.ts:27` | Use `timingSafeEqual`; hash or omit the email in alerts. |
| N-30 | `scratch/` is git-ignored but still tracked; `public/vite.svg` is a leftover. | repo | `git rm --cached -r scratch`; delete `vite.svg`. |

---

## 4. API Inventory

All 37 `fetch` targets in the client code point to existing routes. The problems are in behaviour, not missing endpoints.

| Area | Endpoints | Problems |
|---|---|---|
| Checkout | `/api/checkout/sifalo` (GET, POST), `/api/checkout/validate-promo`, `/api/checkout/session` | C-2, H-4, M-5, M-7, N-11, N-12, N-13, L-2 |
| Learning | `/api/progress`, `/api/quiz/*`, `/api/notes`, `/api/discussions/*`, `/api/resources`, `/api/certificates`, `/api/courses/[slug]/lessons/[lessonId]/playback` | H-1, H-3, N-3, N-9, N-10, N-15 |
| Public | `/api/courses`, `/api/courses/[slug]`, `/api/search`, `/api/instructors`, `/api/subscribe`, `/api/unsubscribe`, `/api/courses/[slug]/waitlist`, `/api/health`, `/api/email-preview`, tRPC | N-3, N-4, N-14, N-27, N-28, L-1 |
| Admin | `/api/admin/*` (13 routes), `/api/db-metrics`, `/api/search/sync` | M-2, N-1, N-6, N-16, N-24 |
| Webhooks | Sifalo, Clerk, Mux, Resend (signed); Stripe (disabled stub) | N-8 (Clerk upsert by email) |
| Not called by any UI | `/api/search`, `/api/instructors`, `/api/courses`, `/api/trpc`, `/api/admin/courses/[slug]/waitlist`, `/api/checkout/session`, `/api/webhooks/stripe` | Remove unused routes to reduce attack surface (especially `/api/checkout/session`). |

---

## 5. Remediation Plan

| Priority | Item | Findings | Effort |
|---|---|---|---|
| **P0, today** | Stop running tests against the live database; clean up test orders; take a backup | N-2 | S |
| **P0, today** | Do not save courses that have students until the curriculum diff is in place | N-1 (workaround) | — |
| **P0, today** | Rotate admin passwords; remove the default-password fallback | N-5 | XS |
| **P0, this week** | Upgrade `next` to ≥ 15.5.28 and the other vulnerable packages | C-1 | S |
| **P0, this week** | Curriculum diff instead of delete-and-recreate | N-1 | M |
| **P0, this week** | Lock down Sifalo verification (user-scoped lookups, amount and currency checks, random order IDs) | C-2, N-13, M-4 | M |
| **P0, this week** | Signed Mux playback; strip video IDs from public payloads; fix the Preview button | N-3 | S |
| **P0, this week** | Hide draft and deleted courses everywhere; fix search filtering | N-4 | S |
| **P0, this week** | 404 for unknown certificates | H-2 | XS |
| **P1** | Server-side lesson completion; one shared progress and certificate path; quiz key redaction | H-1, N-10 | M |
| **P1** | Staff-only uploads; working admin Resources tab | H-3, N-9 | S |
| **P1** | Post-charge reconciliation; block repeat purchases | H-4, N-11 | M |
| **P1** | Stop the per-request user upsert; verified-email linking | N-7, N-8 | S |
| **P1** | Admin login timing; trusted IP; fail-closed limits; promo-guess limit | N-6, M-1, N-12 | S |
| **P2** | Instructor course ownership | M-2 | M |
| **P2** | Sanitizer fix; user deletion keeps financial records; waitlist privacy | N-15, N-16, N-14 | S each |
| **P2** | Remaining medium items | M-3, M-5 to M-9, N-17, N-18 | S each |
| **P3** | UI mismatches, legal pages, homepage links and media, hygiene | N-19 to N-30, L-1 to L-7 | S each |

*Effort: XS < 1 h, S < 0.5 day, M 1–2 days.*

---

## 6. Limitations

- Static review plus read-only database queries. No penetration test, and no requests to the Sifalo, Clerk, Mux or UploadThing sandboxes.
- It is not known whether the Neon database used here is production. Findings N-2 and N-17 matter much more if it is.
- Mux exposure (N-3) depends on each asset's playback policy, which was not checked in the Mux dashboard.
- The admin default-password check (N-5) could not be run and must be done manually.
- The last 5 test suites did not run (see §1.2).
- The 2,067-line learning page and the 192 KB homepage template were reviewed by targeted search, not line by line.
