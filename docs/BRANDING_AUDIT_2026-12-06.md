# BitScholar Academy — Branding Audit & Rebrand Plan

| | |
|---|---|
| **Date** | 2026-12-06 |
| **Scope** | All tracked files at commit `43a515b` (excluding `dist/`, `playwright-report/`, `test-results/`, lockfile) |
| **Correct brand name** | **BitScholar Academy** |
| **Changes made** | None. This is a read-only audit. |

---

## 1. Summary

The product currently uses **five different names**. Only the logo files, the navbar and the web manifest use the correct name, **BitScholar Academy**.

| Name in use | Mentions | Files | Where |
|---|---|---|---|
| **UpBit / UpBit Academy / UpBit Studio** | 183 | 34 | Page titles, SEO, homepage, footer, dashboard, certificates, emails, admin, infra |
| **BIT Academy / Bit Academy / bitacademy** | ~110 | ~40 | Code comments, seed data, mock instructors, admin emails, old logo SVG, e2e test |
| **ETA / EST** | ~30 | ~14 | Certificate codes (`ETA-CERT-…`), transaction refs (`EST-…`), test promo codes (`EST2026`) |
| **FDE Academy** | 1 asset | — | Logo file left over from a copied Webflow site |
| **elearning-platform** | 1 | 1 | `package.json` name |
| ✅ **BitScholar Academy** | 18 | 5 | `components/logo.tsx`, `components/navbar.tsx`, `components/certificate-modal.tsx` (logo only), `public/site.webmanifest`, logo files |

On top of the naming, the audit found **content that is not yours**, which is a bigger risk than the wrong name (section 3).

> **Why this matters beyond consistency:** "Upbit" is the name of a large, well-known cryptocurrency exchange. Using `UpBit` and the domain `upbit.academy` creates a trademark-confusion risk. The rename to BitScholar removes it, but only if **every** trace is removed.

---

## 2. Decisions needed before starting

These choices change many files. Settle them first so the rename is done once.

| # | Decision | Current value | Needed |
|---|---|---|---|
| D-1 | **Production domain** | `upbit.academy` (hardcoded in metadata, emails, certificate links) | e.g. `bitscholar.academy`? |
| D-2 | **Support / sender email** | `support@upbit.academy`, `info@upbit.academy`, `noreply@yourdomain.com` | e.g. `support@<domain>`, `noreply@<domain>` |
| D-3 | **Short name** | `BitScholar` (manifest) | Confirm `BitScholar` for tight spaces |
| D-4 | **Tagline / positioning** | "Become a Forward Deployed Engineer with IIT Certification" | New tagline (IIT claim must go; see 3.2) |
| D-5 | **Admin area name** | "UpBit Studio" | e.g. "BitScholar Studio" or "BitScholar Admin" |
| D-6 | **ID prefixes** | `ETA-CERT-`, `UPBIT-CERT-`, `EST-` | e.g. `BSA-CERT-` for certificates, `BSA-` for receipts |
| D-7 | **Brand colors** | Navy `#050914`, Ice Blue `#A8D8FF`, Hot Coral `#FF4D5A`, White | Confirm these as the official BitScholar palette |
| D-8 | **Social accounts** | Footer links point to bare `linkedin.com`, `twitter.com`, `youtube.com` | Real BitScholar profile URLs |
| D-9 | **Phone number** | Navbar `+252 63 4718722`; homepage `+91 9217395923` | Confirm the official number |

---

## 3. 🔴 Critical — Third-party content that must be removed

### 3.1 The homepage is a copy of another company's Webflow site

**Files:** `lib/home-template.ts` (276 KB), `public/assets/images/` (176 files, 4.6 MB), `public/assets/css/webflow.css`, `public/assets/js/webflow.js`

The marketing homepage is a Webflow export of another academy (asset `FDE Academy Logo White.svg`; Webflow asset-ID filenames such as `697c34ea…`). "UpBit" was swapped in for that site's name, but its content is still theirs:

| Content | Examples | Risk |
|---|---|---|
| **44 photos named after real people** | `Krithika Muthukrishnan.avif`, `Shrisha Ray 2.avif`, `Deepanshu Goel.avif`, `Mariya Baig.avif`, … | Using real people's likeness as your mentors or students without consent |
| **Company logos implying hiring partners** | Amazon, IBM, Deloitte, Salesforce, Citibank, JP Morgan, Visa, Cisco, Oracle, Adidas, Dell, Verizon, Walmart Labs, Wells Fargo, Morgan Stanley, Palantir, Adobe, Databricks, Stripe, … | Implied endorsement or partnership that does not exist |
| **Press logos and headlines** | Wall Street Journal, Financial Times; "AI Startups Have A New Secret Weapon: UpBits" | Fake press coverage |
| **Photos of their events** | "FDE Retreat Goa", `DSC00634 1.avif`, … | Not your events |
| **Their contact details** | `+91 9217395923`, `info@upbit.academy` | Leads go to the wrong place |
| **Their program text** | "PGP in Forward Deployed Engineering", "Founding Summit in Goa", "Download UpBit Jobs Report", "Built by UpBits and Industry leaders" | Promises you can't fulfill |

**Action:** Do not just rename this page. Rebuild the homepage with BitScholar's own copy, images and facts. Then delete `lib/home-template.ts`, the unused `public/assets/images/*`, `webflow.css`/`webflow.js`, and `public/assets/css/upbit-theme.css`.

### 3.2 "IIT Certification" claims

**Files:** `app/layout.tsx:12, 27`; `components/footer.tsx:136`; `components/curriculum-section.tsx:40`; `lib/roadmap-data.ts:312, 658, 1697`; `lib/home-template.ts` (14 mentions: "IIT professors", "IIT shield logos", "IIT Certification Add-on"); `components/certificate-modal.tsx:80` ("Institute of Technology")

IIT refers to the Indian Institutes of Technology. Claiming IIT certification, IIT professors or IIT modules without a formal agreement is misleading advertising, and it appears in the site's main SEO title.

**Action:** Remove all IIT references. Rename "Core Build (IIT Modules)" to something like "Core Build Modules". Change the certificate subtitle from "Institute of Technology" to a description BitScholar can stand behind.

### 3.3 Course thumbnails from another creator

**Files:** `public/assets/` (`The20Ultimate20Next.png`, `GSAP20Pro3A20…png`, `Database20Mastery3A20…jpg`, `Complete20Path20to20JavaScript20Mastery.png`, `logo-jsm.png`, `pri-*.jpg`, `w-*.jpg`, `vidoe.mp4` 16 MB); used in `lib/data.ts:82, 96, 129, 258, 417`, `app/admin/courses/new/page.tsx:23`, `app/api/admin/instructors/route.ts:18, 116`, `components/admin/course-form-fields.tsx:581`, `scripts/seed-cs50-series.ts:130, 376`

These look like another online-course creator's (JS Mastery) course artwork and logo.

**Action:** Replace them with BitScholar course thumbnails, or a generic branded placeholder, and delete the originals.

---

## 4. 🟠 High — User-facing name, SEO and identity

### 4.1 SEO, metadata and browser identity

| File:Line | Current | Change to |
|---|---|---|
| `app/layout.tsx:12` | `UpBit Academy \| Become a Forward Deployed Engineer with IIT Certification` | `BitScholar Academy \| <new tagline>`, using a title template: `{ default: 'BitScholar Academy', template: '%s \| BitScholar Academy' }` |
| `app/layout.tsx:14` | "UpBit Academy is the world's first … top UpBit roles" | New BitScholar description |
| `app/layout.tsx:27-29` | OG title/description with "(UpBit)" and "UpBit Lab" | BitScholar OG copy |
| `app/layout.tsx:30` | `url: 'https://upbit.academy'` | New domain (D-1); also add `metadataBase` |
| `app/layout.tsx:31` | `siteName: 'UpBit Academy'` | `BitScholar Academy` |
| `app/instructors/page.tsx:21, 23` | `Instructors & Faculty \| UpBit Academy` | `Instructors & Faculty` (title template adds the brand) |
| `app/roadmap/page.tsx:8` | `32-Week Curriculum Roadmap \| UpBit Academy` | `32-Week Curriculum Roadmap` |
| `public/assets/real-logos/head-snippet.html` | — | Check it matches the final favicon set |

**Missing (add):**
- `app/opengraph-image.png` (1200×630) and `app/twitter-image.png` with the BitScholar logo. Currently link previews on WhatsApp, LinkedIn and X show no image.
- `twitter` metadata block (`card: 'summary_large_image'`).
- `app/robots.ts` and `app/sitemap.ts` using the new domain.
- Page titles for `/courses`, `/courses/[slug]`, `/dashboard`, `/checkout` and `/certificates/[id]`, which currently fall back to the root title.

### 4.2 Pages and components

| File:Line | Current text | Change to |
|---|---|---|
| `components/footer.tsx:49` | "…UpBit Academy prepares you for it…" | BitScholar copy |
| `components/footer.tsx:81` | "UpBit Academy is the world's structured pathway…" | BitScholar copy |
| `components/footer.tsx:136` | "IIT Certification Track" | Remove or rename (3.2) |
| `components/footer.tsx:176` | `© 2026 UpBit Academy. All rights reserved.` | `© {year} BitScholar Academy. All rights reserved.` (use the current year) |
| `components/footer.tsx` (social) | `https://linkedin.com`, `https://twitter.com`, `https://youtube.com` | Real profile URLs (D-8) |
| `components/footer.tsx:179, 182` | Bottom links point to `/` | Real Privacy Policy and Terms pages (to be created) |
| `app/dashboard/page.tsx:54` | "Welcome to UpBit Academy!" | "Welcome to BitScholar Academy!" |
| `app/dashboard/achievements/page.tsx:9` | "Joined UpBit" / "Signed up to UpBit Academy" | "Joined BitScholar" / "Signed up to BitScholar Academy" |
| `components/courses-catalog-client.tsx:84` | "UpBit Academy Full Curriculum & Learning Tracks" | "BitScholar Academy Full Curriculum & Learning Tracks" |
| `components/courses-catalog-client.tsx:274` | Fallback mentor `'UpBit Mentor'` | `'BitScholar Mentor'` |
| `components/courses-catalog-client.tsx:291` | "UpBit Academy" | "BitScholar Academy" |
| `lib/home-html.ts` | Fallback mentor `'UpBit Mentor'` | `'BitScholar Mentor'` |
| `app/instructors/[id]/page.tsx:139` | "…taught by UpBit Academy instructors" | "…taught by BitScholar Academy instructors" |
| `app/courses/[slug]/learn/page.tsx:1013` | Fallback instructor `'BIT Academy'` | `'BitScholar Academy'` |
| `components/code-sandbox.tsx:24, 94, 97` | "UpBit Student", "UpBit Academy Interactive", "Hello from UpBit Sandbox!" | BitScholar equivalents |
| `app/api/unsubscribe/route.ts:61` | "…removed from UpBit Academy marketing…" | BitScholar |

### 4.3 Certificates (the most-shared brand asset)

| File:Line | Current | Change to |
|---|---|---|
| `components/certificate-modal.tsx:57` | "Official Verified UpBit Academy Certificate" | "Official BitScholar Academy Certificate" |
| `components/certificate-modal.tsx:80` | "UpBit Academy — Institute of Technology" | "BitScholar Academy" plus an accurate subtitle |
| `components/certificate-modal.tsx:41` | Copies `https://upbit.academy/verify/{id}` | New domain. **Also a bug:** the route is `/certificates/[id]`, not `/verify/[id]`, so shared links are broken |
| `app/certificates/[id]/page.tsx:75` | "UpBit Academy" | "BitScholar Academy" |
| `app/certificates/[id]/page.tsx:107` | "UpBit Verified Credential" | "BitScholar Verified Credential" |
| `app/certificates/[id]/page.tsx:36-39` | Demo fallback `UPBIT-CERT-2026-VERIFIED` | Remove the fallback entirely (also a security finding; see the security audit, H-2) |
| `app/api/certificates/route.ts:52, 63` | `instructors: ['BIT Academy']` | `['BitScholar Academy']` |

### 4.4 Authentication and admin

| File:Line | Current | Change to |
|---|---|---|
| `app/(admin-auth)/admin/login/page.tsx:52` | "UpBit Studio Admin Gateway" | "BitScholar Studio Admin Gateway" (D-5) |
| `app/(admin-auth)/admin/login/page.tsx:109` | "Sign In to UpBit Studio" | "Sign In to BitScholar Studio" |
| `app/admin/page.tsx:89` | "UpBit Academy — Super Admin Control Center" | "BitScholar Academy — Super Admin Control Center" |
| **Clerk dashboard** (external) | Application name, logo, email templates, sign-in page branding | Set to BitScholar Academy with the logo. Clerk's verification and reset emails show this name |

### 4.5 Transactional emails

| File:Line | Current | Change to |
|---|---|---|
| `lib/email-templates.ts:129` | Header `UPBIT ACADEMY` in blue `#3b82f6` | BitScholar logo image (hosted PNG) or `BITSCHOLAR ACADEMY` in the brand palette |
| `lib/email-templates.ts:158` | Footer "UpBit Academy • Building Next-Gen Forward Deployed…" | BitScholar footer + address + support email |
| `lib/email-templates.ts:193, 219` | "Welcome to UpBit Academy…" (subject and text) | "Welcome to BitScholar Academy…" |
| `lib/email-templates.ts` (colors) | Uses off-palette blues (`#3b82f6`, `#2563eb`, `#60a5fa`) | Brand palette (D-7) |
| `lib/email.ts:39` | Default sender `UpBit Academy <onboarding@resend.dev>` | `BitScholar Academy <noreply@<domain>>` |
| `lib/email.ts:40, 260` | `support@upbit.academy` | New support address (D-2) |
| `.env` / `.env.example:47` | `RESEND_FROM_EMAIL="UpBit Academy <…>"` | `"BitScholar Academy <noreply@<domain>>"` |
| **Resend dashboard** (external) | Sending domain | Verify the new domain (SPF, DKIM, DMARC) before switching |
| `app/api/email-preview/route.ts:22, 33` | Sample refs `EST-884920`, `ETA-CERT-2026-YB99` | New prefixes (D-6) |

### 4.6 Contact details

| File | Current | Action |
|---|---|---|
| `components/navbar.tsx` | `+252 63 4718722` | Confirm it is the official number (D-9) and keep it in one config constant |
| `lib/home-template.ts` | `+91 9217395923`, `info@upbit.academy` | Remove (third-party; see 3.1) |

---

## 5. 🟡 Medium — Visual identity consistency

### 5.1 Logo files

| Item | Status | Action |
|---|---|---|
| `public/assets/real-logos/bitscholar-*` (21 files) | ✅ Correct brand | Keep. Pick one canonical set and delete duplicates (`-sample-`, `-HQ`, `.pdf` in the public folder) |
| `components/logo.tsx` | ✅ Uses the BitScholar files, but its main mark is a **"sample"** PNG (`bitscholar-mark-sample-dark.png`) | Switch to the final SVG (`bitscholar-mark-transparent-for-dark.svg`) for sharpness |
| `components/certificate-modal.tsx:72` | Uses the `-sample-` PNG | Use the final SVG |
| `public/assets/images/bit-academy-logo.svg` | ❌ Old "Bit Academy" text logo | Delete |
| `public/assets/images/697c34ea…_FDE Academy Logo White.svg` | ❌ Third-party logo | Delete |
| `public/assets/logo-jsm.png`, `logo white.png`, `logo-white.svg` | ❌ Old or third-party | Delete after checking nothing references them |
| `public/vite.svg` | ❌ Vite default icon | Delete |
| `public/favicon.*`, `apple-touch-icon.png`, `icon-*.png` | Recently updated (commit `3c9d5f6`) | Verify visually that they show the BitScholar mark |
| `public/assets/real-logos/site.webmanifest`, `favicon.*` | Duplicates of `public/` root files | Delete the duplicates |

### 5.2 Colors and typography

- `app/globals.css:23-38` already defines a 4-color system (Navy `#050914`, Ice Blue `#A8D8FF`, Hot Coral `#FF4D5A`, White). Once confirmed (D-7), document it as the BitScholar palette and rename the comment at `app/globals.css:201` ("UpBit Chamfer & Button Utilities").
- Many components hardcode hex values (e.g. `bg-[#050914]`, `text-[#A8D8FF]`, `bg-[#0A1124]`) instead of the tokens. Move them to Tailwind theme tokens (`bg-navy-950`, `text-ice`) so future color changes are one-line edits.
- Email templates and the certificate page use different blues than the website (5.1, 4.5).
- `viewport.themeColor` and the manifest use `#141C3A`, which is not in the palette (`#050914` / `#0A1124`). Pick one.
- Fonts: Inter and Space Grotesk are loaded from Google Fonts in `app/layout.tsx`. Confirm these are the brand fonts and switch to `next/font` for faster loading and no layout shift.

### 5.3 Brand-asset gaps (to create)

- [ ] Open Graph / social share image (1200×630)
- [ ] Email header logo (PNG, about 600 px wide, hosted on your domain)
- [ ] Course thumbnail template (replaces third-party art, 3.3)
- [ ] Default avatar for students and instructors
- [ ] Certificate design with the final logo, an authorized signature and an accurate verification URL
- [ ] Privacy Policy and Terms of Service pages naming BitScholar Academy as the operator
- [ ] Short brand guide: name usage, logo clear space, colors, fonts, tone

---

## 6. ⚪ Low — Internal names, infrastructure and developer files

Not visible to students, but they keep the old name alive and confuse future developers.

| Area | File:Line | Current | Change to |
|---|---|---|---|
| Package | `package.json` | `"name": "elearning-platform"` | `"bitscholar-academy"` |
| README | `README.md:1, 242, 469` | "UpBit Academy" | "BitScholar Academy" |
| Docs | `docs/ENTERPRISE_MIGRATION_PLAYBOOK.md:1, 3, 25, 38` | "UpBit Academy", `upbit-academy-worker` | BitScholar names |
| Docker | `Dockerfile:2`, `Dockerfile.worker:2`, `docker-compose.yml:2`, `docker-compose.enterprise.yml:2`, `docker/pgbouncer/pgbouncer.ini:2` | "UpBit Academy" headers | BitScholar |
| Worker | `scripts/standalone-worker.ts:3, 18` | "UpBit Academy Dedicated Worker" | BitScholar |
| Inngest | `lib/inngest/client.ts:9-10` | `id: 'upbit-academy'`, `name: 'UpBit Academy'` | ⚠️ Changing `id` registers a **new** app in Inngest; do it during a quiet window and re-sync the app |
| Sentry | `next.config.mjs:72`, `.env.example:79, 82` | Project `upbit-academy` (org `bit-9re`) | Rename the project in Sentry first, then update the config |
| Prisma | `prisma/schema.prisma:2` | "BIT Academy — Prisma Database Schema" | BitScholar |
| Prisma | `prisma/schema.prisma:164, 490` | Comments `"EST-XXXXXX"` | Match the new prefix (D-6) |
| Seeds | `prisma/seed.ts:7, 101, 105, 195`; `prisma/seed-admin.ts:18`; `prisma/create-admin.ts:14` | "BIT Academy", `@bitacademy.edu` emails | BitScholar; use the real domain or `example.com` |
| Mock data | `lib/data.ts:2, 80` | "BIT Academy — Shared Mock Data", "Founded BIT Academy…" | BitScholar |
| Curriculum | `lib/roadmap-data.ts:81-82, 780-781, 1604, 1631, 1655, 1736, 1775` | `UPBIT_CURRICULUM_DATA`, "UpBit Academy FDE Certificate", `github.com/upbit/…` | `BITSCHOLAR_CURRICULUM_DATA` and BitScholar copy |
| Uploads | `app/api/uploadthing/core.ts:9` | "BIT Academy UploadThing File Router" | BitScholar |
| Secrets | `lib/email-delivery.ts:17` | `'bit-academy-default-secure-email-salt-2026'` | Remove (security audit M-6) |
| Theme CSS | `public/assets/css/upbit-theme.css`; `app/(marketing)/layout.tsx:15` | `upbit-theme.css` | Rename to `brand-theme.css`, or delete with the Webflow homepage |
| Test promos | `lib/payments/domain.ts:331` | `EST2026`, `BIT2026` | Test-only; rename for clarity |
| Tests | `tests/email-automation.test.ts:62, 66` | Assert "Welcome to UpBit Academy" | Update together with the email templates or tests will fail |
| E2E | `e2e/helpers/navigation.ts:5` | Expects title `/BIT Academy\|E-Learning/i` | `/BitScholar Academy/i` |
| Tests | `tests/sifalo-enrollment-security.test.ts:179` | `https://bitacademy.edu` | New domain or `example.com` |
| Folder / repo | `UpBit.academy` directory, Git remote | — | Optional: rename the repo to `bitscholar-academy` |
| Env | `.env`, `.env.local` | Values with the old name (sender name, Sentry project) | Update to match |

### External services to rename (outside the code)

| Service | What to change |
|---|---|
| Domain / DNS | Register or point the new domain; 301-redirect `upbit.academy` to it |
| Clerk | App name, logo, email templates, allowed redirect URLs for the new domain |
| Resend | Verified sending domain, sender name |
| Sifalo Pay | Merchant display name shown on the payment prompt, callback URL on the new domain |
| Sentry | Project name |
| PostHog | Project name |
| Inngest | App ID (see the warning above) |
| UploadThing, Mux, Pusher, Upstash, Neon | Project or app names (cosmetic) |
| Google Search Console | Add the new domain and submit the sitemap |
| Social profiles | Create or rename the accounts, then link them in the footer |

---

## 7. Recommended Order of Work

1. **Decide** D-1 to D-9 (domain, emails, tagline, prefixes, colors, phone, socials).
2. **Add one brand config file** (e.g. `lib/brand.ts`) holding the name, short name, tagline, domain, support email, phone, social links and logo paths. Make every component, email and metadata block read from it. This prevents the five-name problem from happening again.
3. **Remove third-party content (section 3):** rebuild the homepage; remove the IIT claims, the copied people photos, company and press logos, and the third-party course art.
4. **Rename user-facing text (section 4):** metadata, pages, certificates, emails, admin. Add the OG image, robots and sitemap.
5. **Clean up visual assets (section 5):** final SVG logos, delete old logos, unify colors, email header.
6. **Rename internals (section 6):** package, docs, Docker, seeds, tests, CI.
7. **Rename external services:** Clerk, Resend, Sifalo, Sentry, domain redirect.
8. **Verify:**
   - `grep -riE "upbit|bit academy|bitacademy|ETA-CERT|IIT|FDE Academy"` over tracked files returns nothing.
   - `pnpm test`, `pnpm test:e2e` and `pnpm build` pass.
   - Link previews show the new image (opengraph.xyz or the LinkedIn Post Inspector).
   - Send yourself each email type (welcome, receipt, certificate).
   - Browser tab, PWA install name and home-screen icon all say BitScholar.

---

## 8. Brand Usage Rules (proposed)

| Rule | Correct | Incorrect |
|---|---|---|
| Full name | **BitScholar Academy** | UpBit Academy, BIT Academy, Bit Scholar, Bitscholar, BITSCHOLAR academy |
| Short name | **BitScholar** | Bit, BSA (in UI text) |
| Capitalization | Capital **B** and capital **S**, one word | Bit Scholar, Bitscholar, bitScholar |
| All caps (display only) | BITSCHOLAR ACADEMY | — |
| Code identifiers | `bitscholar`, `BITSCHOLAR_`, `bitscholar-academy` | `upbit`, `bit-academy` |
| Accreditation | Only name bodies you have a signed agreement with | "IIT Certification", "Institute of Technology" |
