# Distinctiveness audit: where we still look like a generator (2026-12-09)

Companion to `UI_AUDIT_2026-12-09.md` (consistency). This one asks a different question: even where the UI is consistent, would someone recognise it as BitScholar, or as default v0 / Lovable / Bolt / shadcn output?

Evidence: the rendered pages `/`, `/courses`, all 13 course pages, `/instructors`, `/roadmap`, `/login` at 1440 px; a capture of every number shown on those pages; source code for the dashboard, learn and admin screens. No code was changed.

---

## Top 10 generic tells

| # | Tell | Where |
|---|---|---|
| 1 | **Numbers that are invented or contradict themselves.** All 11 CS50 courses show the same "★ 4.98 (1250)". Every course says "70% OFF" whatever the prices ($0/$69 is 100%, $5/$50 is 90%, $25/$89 is 72%). The total durations don't match the lessons listed (details in finding N1). | `/courses`, every course page |
| 2 | **The same 4-semester story told five times on one page:** hero stats, a 6-card "From your first line of code" carousel, the "blocks that structure your learning" diagram, the 2,858px curriculum section, then a pyramid plus a timeline in "The top 4%", and finally "AFE course: upskill in 12 months". | `/` |
| 3 | **Eyebrow → heading with a coloured half → subline → card grid or carousel** on almost every section: "OUR CURRICULUM / Courses included in *your learning journey*", "How You Will Learn With The / BitScholar Academy method", "Built for *builders*", "*Career acceleration*, backed by…", "The market told us *what's missing*", "Meet Our *Faculty*", "Master Production-Ready *AI & Engineering Skills*". | `/`, `/courses`, `/instructors` |
| 4 | **The shadcn card everywhere:** dark panel, 1px white/10 border, `rounded-2xl`, `p-6`. It's used for courses, instructors, pricing, checkout, dashboard stats and admin, so nothing has a shape of its own. | app-wide (139 instances, `p-6 rounded-2xl` the most common) |
| 5 | **Three numbered "01 / 02 / 03 / 04" carousels** with arrow buttons ("Built for builders", "From your first line of code", "BitScholar Academy method"). Each hides its 4th–6th card off-screen. | `/` |
| 6 | **Imagery from two other sources, neither ours:** glossy AI 3D renders (neon React atom, glowing "N" key, neon pipelines in the old magenta palette) next to lecture-slide screenshots ("WEEK 3: ALGORITHMS \| Solve Anything"). Every CS50 course page uses the same GSAP render (`pri-gsap.jpg`) as its preview. | course thumbnails, course pages, "method" carousel |
| 7 | **Logo walls and partnerships nobody can check:** "Career acceleration, backed by BitScholar Academy" with ServiceNow, Palantir, OpenAI, Ramp, Salesforce, Databricks, plus Premier Bank, Salaam Somali Bank, Somtel, Golis, Telesom, Amal Bank. "We partnered with AIM Research…" with a mock report cover. | `/` |
| 8 | **Placeholder people as the faculty:** two of three instructors are invented, and their counts disagree between pages: Alex Rivera has "13 courses" on `/instructors` but "3 Courses" on course pages; Yahye has 3 vs 5. | `/instructors`, course pages |
| 9 | **Pill everything:** level tags on thumbnails, "NEW", "Week 2", status chips, filter chips, eyebrows, nav highlight, segmented control and the 70% OFF tag are all `rounded-full` (91 uses), so the interactive pills (filters, tabs) look the same as passive labels. | app-wide |
| 10 | **Template voice:** "Master Production-Ready…", "World-Class Mentors", "Career acceleration", "The top 4% you'll be joining", "Your path to the top", "learning journey" (15× on the homepage), "Not just another online course". | `/`, `/courses`, `/instructors` |

---

## Findings

### 1. Cards

| # | Location | Why it reads as generator default | Alternative that is ours |
|---|---|---|---|
| C1 | Course cards (`/`, `/courses`): image, then a level pill, ★ rating, clock duration, title, 2-line blurb, avatar, "View course →" | The exact v0 "course card"; nine identical tiles in a grid. | **The ledger.** The CS50 weeks are a sequence, so show them as one: a full-width row per course. A big Space Grotesk week number on the left ("W2"), title and one-line outcome, real lesson count and real duration, price, then an arrow. Group the rows under "Semester 1 · months 1–3" headings. Keep image tiles only for the 3–4 flagship courses. |
| C2 | Instructor cards (`/instructors`) | Avatar, name, coloured role, ★ stats, bio, tech pills, divider, stat row and a full-width button: the shadcn "team card". | **No card.** An editorial row: a large real photo (4:5, cropped hard, no border), name in display size, two sentences in their own voice, "Teaches:" as linked course titles. One instructor per row, alternating sides. |
| C3 | Pricing sidebar on course pages | Card inside card ("Learning Track" box under the price card); every trust badge shown. | One **flat navy block** with a 4px coral top edge: price, one button, what you get as 3 plain lines. Nothing else in it. |
| C4 | Dashboard stat cards, admin stat cards (`p-5 rounded-2xl` grids) | Four "stat tiles" with icon top-left: the dashboard template. | Student dashboard: one **"Next up" block** (current lesson, a progress bar made of squares, a resume button) and a plain list below. Admin: a **table** with a totals row instead of tiles. |
| C5 | Feature cards (light homepage: "Projects, not lectures", "Always up to date"…) | Pale-blue bordered rounded boxes in a carousel. | A **numbered editorial list**: a 2px navy rule on top of each item, the number set large in coral, a heading and two lines; 2 columns, all visible, no carousel. |

### 2. Badges

| # | Location | Why generic | Alternative |
|---|---|---|---|
| B1 | Level pills on thumbnails ("Intermediate", "Advanced", "All Levels") | Floating pill over an image is a template staple, and it competes with the image. | Remove from the image. Put it in the meta line as **text with a coral square**: "■ Intermediate · 6 lessons · 2 h 11 m". |
| B2 | "NEW" on the roadmap button; "70% OFF"; "Week 2"; "Instructor"/"Admin" (9px); status chips in admin | Pills added for emphasis. | Delete "NEW" and "70% OFF". Week becomes the big ledger number (C1). Admin status becomes **6px-radius square tags** (`rounded-md`, 12px text, tinted background, no border). Comment roles become plain text after the name ("Yahye · instructor"). |
| B3 | Pills used for both filters and labels | Same shape for clickable and passive elements. | **Pills mean "you can click this".** Use them only for filter chips and the segmented control. Labels are never pills. |
| B4 | Eyebrow pills with a dot ("● BitScholar Academy Full Curriculum & Learning Tracks", "✦ WORLD-CLASS MENTORS") | The v0 hero eyebrow. | Delete them. If a section needs a label, use plain 12px uppercase text with a coral square before it, left-aligned. |

### 3. Radius

| # | Finding | Alternative |
|---|---|---|
| R1 | Everything is 12–16px (`rounded-xl` 213, `rounded-2xl` 112), so containers and controls have the same softness and nothing contrasts. | **Sharp containers, rounded controls.** Sections, cards, images, the price block, tables and modals get 0–4px. Buttons, inputs, chips and tabs get 12px. This echoes the logo (a square coral mark next to rounded "01" letterforms) and is the reverse of the shadcn default. |
| R2 | The homepage has chamfered buttons; the app has rounded ones. | Drop the chamfers. They come from the old template, and one deliberate shape rule (R1) does more. |

### 4. Icons

| # | Finding | Alternative |
|---|---|---|
| I1 | 94 distinct Lucide icons at the default 2px stroke and round caps; icons on every meta item (clock, book, globe, users, award) and every list bullet (check-circle). | **Cut icons from metadata and lists.** Text reads fine without them: "6 lessons · 2 h 11 m · updated Sep 2026". Lists use the coral square marker. Keep icons only for actions: play, search, close, menu, arrows, download, edit, delete. Target: under 25 distinct icons. |
| I2 | Default Lucide look. | Set a global `strokeWidth={1.75}` with `strokeLinecap="square"` and `strokeLinejoin="miter"`, which is closer to the logo's geometry. |
| I3 | Concept icons are generic (`GraduationCap`, `Rocket`, `Sparkles`, `Trophy`, `Award`). | **A custom set of 5 glyphs** drawn on a 24px grid with square caps: *semester* (four stacked bars), *project* (a box with a shipping arrow), *code review* (two offset lines with a comment mark), *deploy* (an arrow into a baseline), *agent* (a node with three links). Use them only in the curriculum and the dashboard. |

### 5. Typography

| # | Finding | Alternative |
|---|---|---|
| T1 | Headings are 48px max with -0.02em tracking, centred, and the second half coloured sky or coral. That's the default AI hero treatment. | **Bigger contrast, left-aligned.** Display 88–112px (56 on mobile), -0.04em, line-height 0.95, set in Space Grotesk 700, left-aligned with a ragged right. Body stays 16px. No coloured half-headlines: emphasis comes from size alone, or once per page from a coral square at the end of the line (the logo's mark). |
| T2 | Every section heading is the same size (h2 ≈ 32–48px). | **A three-level editorial scale:** display (hero only), section 40px, label 12px uppercase. The jump is the point. Sub-sections use weight, not size. |
| T3 | Numbers are set like body text (or in mono). | **Numerals as graphics.** Week numbers, semester numbers, project numbers and the month counter in Space Grotesk 700 at 64–120px, tabular, in navy on light and white/10 on dark. This is the strongest recognisable device available without new fonts. |
| T4 | Long lines in light sections (the curriculum intro, the Venn copy) run 80–90 characters. | Cap body at 60ch and use a 12-column grid with text starting at column 2 or 3. That asymmetry reads as edited, not generated. |

### 6. Numbers and content (each must come from data or go)

| # | Number shown | Where | Problem | Action |
|---|---|---|---|---|
| N1 | Course duration "5h 45m" / "5.75 hrs total" (Week 2), "7 hrs" (Week 5), "4.5 hrs" (Week 0), "12h 10m" (System Design), "4h 00m" (Full Stack Short Course) | cards, course pages | The listed lessons add up to **2 h 11 m** (Week 2), **2 h 44 m** (Week 5), **1 h 57 m** (Week 0) and **1 h 50 m for 5 timed lessons** (System Design). The Full Stack course has **0 lessons** but "4h 00m". The same value is formatted two ways ("5h 45m" vs "5.75 hrs"). | Compute duration as the sum of lesson durations. Hide it when there are 0 lessons. One format: "2 h 11 m". |
| N2 | Lesson durations "19:30, 21:00, 23:45, 18:20, 20:15, 28:00…" | every course curriculum | Nearly all land on :00, :15, :30 or :45 seconds, which real video lengths almost never do. | Read the duration from the uploaded video file; show "—" until a video exists. |
| N3 | "★ 4.98 (1250)" on all 11 CS50 courses; "4.92 (620)"; "5.00 (1)" | cards, course pages | Identical across courses; no review data exists. | Remove all ratings until there is a reviews table with real rows. Never show "(1)". |
| N4 | "70% OFF" on every course | course pages | Hard-coded; contradicts every price pair. | Compute from the prices, or remove. |
| N5 | Original prices "$49 / $59 / $69 / $79 / $89 / $99 / $50" | course pages | Anchor prices with no history of being charged. | Remove struck-through prices unless the course was sold at that price. |
| N6 | "Updated Sep 2026" on 12 of 13 courses | course pages | Looks seeded. | Use the course's real `updatedAt`. |
| N7 | Instructor stats: 4.92 / 4.95 / 4.97, "2,100 / 1,800 / 4,200 reviews", "18,500 / 12,000 / 32,000 students", course counts that differ between pages (13 vs 3; 3 vs 5) | `/instructors`, course pages | Invented; internally inconsistent. | Compute courses from data. Remove ratings, reviews and students until real. |
| N8 | "60 HD video lessons" on the System Design course (route `database-prisma-mastery`), which has 6 lessons | course sidebar | Copy doesn't match the course. | Generate the "includes" lines from data or delete them. |
| N9 | "Student Reviews (1250)" with 2 quotes | course pages | Count and quotes invented. | Remove (see the consistency audit, finding 2). |
| N10 | "The top 4% you'll be joining" | `/` | No source. | Remove, or cite the source. **I can't verify it.** |
| N11 | "A role… one of the fastest-growing in tech in 2026" and the count-up stat in "The demand for this role is exploding" | `/` | Unsourced claim. | Cite a named report or remove. **I can't verify it.** |
| N12 | "Apply online in under 10 minutes", "The whole process takes about a week", "(15–20 minutes)" call | `/` admission | Plausible but unverified. | Keep only if they match your actual process. **Please confirm.** |
| N13 | "Next Cohort Start Date: 14th December, 2026" | `/` hero form | Five days from today; is it real? | Drive it from a setting, or remove. **Please confirm.** |
| N14 | "Talent report 2026 · September 2026", "Salary benchmarks across India & global markets", "We partnered with AIM Research" | `/` | The old academy's report and partner. | Remove unless BitScholar has this report. |
| N15 | "4 Semesters", "4 Real Projects", "12 months", "Months 1–3…" | `/`, `/roadmap` | These match the curriculum. | Keep, but say it once (see L1). |
| N16 | Module title "Principles of Security & **Cryper**" | Week 10 course | Typo. | "Cryptography". |

### 7. Layout rhythm

| # | Finding | Alternative |
|---|---|---|
| L1 | The homepage has 17 sections; 5 of them retell the semesters (tell 2), and 3 are carousels (tell 5). | **Cut to 8 sections, each with a different structure:** (1) split hero: headline left, a real product screenshot right; (2) *one* large feature: the semester timeline (keep the "AI-native journey" component, the most original thing on the site) and delete the pyramid, the 6-card carousel, the "blocks" diagram and the AFE summary; (3) courses as the ledger (C1); (4) "How it works" as **one annotated screenshot** of a real code review or lesson, not 4 renders; (5) projects: real student work or, until there is some, the four project briefs as a table (semester · what you build · stack · what gets deployed); (6) faculty as editorial rows (C2); (7) admission as a vertical numbered timeline; (8) FAQ. |
| L2 | Centred everything on `/courses` and `/instructors`. | Left-aligned heroes on a 12-column grid; centring only for the 404 and empty states. |
| L3 | Light and dark sections alternate on the homepage with no logic. | **Dark = product, light = reading.** Hero, timeline and screenshots are dark; curriculum detail, FAQ and admission are light. Same rule on `/roadmap` (light) and the app (dark). |

### 8. Imagery

| # | Finding | Alternative |
|---|---|---|
| M1 | Course thumbnails: AI 3D renders mixed with lecture-slide screenshots. | **Generated from a template, not illustrated:** a navy field, the week number huge in Space Grotesk ("W2"), the course title, and one real 3–5 line code excerpt from the course in sky on navy. Thirteen thumbnails, one system, all clearly ours, and they can be made from data. |
| M2 | The same `pri-gsap.jpg` preview on every CS50 course page. | Use the course's own thumbnail (M1) or a real frame from lesson 1. |
| M3 | Instructor avatars: a superhero figurine and a 3D illustration. | Real photos only, taken the same way (same crop, same light, plain background). If someone has no photo, show their initials in the coral square, not a stock render. |
| M4 | "Method" renders and the globe in neon purple and magenta (old palette). | Replace them with real product screenshots: the lesson player, the in-browser code sandbox, a certificate, the dashboard "next up". Frame them sharp-cornered (R1) with a 1px border. |
| M5 | Mock report-cover image. | Remove with N14. |

### 9. Copy voice

The site sounds like a template because it describes feelings ("exploding", "acceleration", "journey", "top 4%") instead of things a student will do or get. Three rewrites, using only facts from the curriculum:

| Where | Now | Rewrite |
|---|---|---|
| Homepage hero | "The AI-Native Full-Stack Engineer" / "From your first web page to production apps and autonomous AI agents." | **"Twelve months. Four apps you deploy yourself. The last one runs AI agents."** / "Start with HTML in month one. By month twelve you've shipped a React and Node app, a Next.js and Flask app, a Django service with CI/CD, and an agent system that uses real tools." |
| `/courses` | "Master Production-Ready AI & Engineering Skills" | **"Every course in the program, in the order you'll take them."** / "Start at week 0 with Scratch and binary. End with Flask, SQL and security. Each course lists its lessons and how long they really take." |
| `/instructors` | "World-Class Mentors & AI Practitioners" / "Meet Our Faculty" | **"The people who will review your code."** / "Every project you submit is read by one of them. Here's what they've built and what they teach." |

Rules for the rest: name the thing (React, Django, a deployed URL), give the real number or none, write in second person, no "journey", "master", "world-class", "unlock" or "accelerate", and no em dashes in headings.

---

## Brand signature: five decisions that identify us without the logo

1. **The coral square is the only marker.** It's lifted from the logo and used at 8px for list bullets, the active nav item, the current lesson, progress segments, required fields and the end of a display headline. No dots, no check-circles, no sparkles.
2. **Sharp containers, rounded controls.** Everything that holds content (sections, images, tables, the price block) has 0–4px corners; everything you press (buttons, inputs, chips) has 12px. It's the inverse of the shadcn default, so it's visible at a glance.
3. **Numerals as architecture.** Week, semester, project and month numbers set huge in Space Grotesk 700 (64–120px), tight tracking, left-aligned, leading the ledger rows, the timeline and the curriculum. The site looks like a syllabus, which is what it is.
4. **Real artefacts instead of illustration.** Product screenshots, code excerpts, review comments and deployed URLs from the actual course work, framed sharp, in sky on navy. No 3D renders, no stock, no glow.
5. **Dark for doing, light for reading.** The app, hero and product shots are navy-night; the curriculum, FAQ and long text are white with navy type. Coral is reserved for the one action per view and the square.

---

## Open questions for you

- N10, N11: do you have a source for "top 4%" and "fastest-growing"? If not, they go.
- N12, N13: are the admission timings and the 14 December 2026 start date real?
- Logo wall (tell 7): do you have hiring or partnership agreements with any of those companies? If not, the section should go.
- Instructors: do you have real photos and short bios for the people who'll teach?
