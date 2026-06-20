> ⚠️ **DEPRECATED — REFERENCE ONLY**
> This is **v1**. The single source of truth is [**REPUTE_MASTER_PLAN.md (v3)**](./REPUTE_MASTER_PLAN.md).
> Do NOT build from this document. Refer to it only for historical context or gap-filling.

# REPUTE — Master Build Plan (v1)
### ~~Single Source of Truth~~ · Gemini 3.5 Flash (Antigravity) + NVIDIA NIM · KLEOS 2026, D6-PS1

This document is the **only** spec Gemini needs. It assumes zero prior context. If anything in chat ever contradicts this file, this file wins — update it, don't fork it.

**Product:** Repute — turns a gig worker's own device activity into an explainable, tamper-evident reliability signal a bank/landlord/insurer can act on, without needing platform cooperation.
**Core flow:** Consent → Shadow Ledger (synthetic device-evidence history) → Reliability Score (explainable) → Share (AA-schema-style profile) → Institution Verify (audit trail + decision).
**Audiences, two screens each:** the **Worker** (light "Passbook" UI) and the **Institution** (dark "Audit Terminal" UI).

---

## 0. NON-NEGOTIABLE GROUND RULES

1. **No real platform API calls, ever.** Every "Swiggy/Zomato/Uber" reference in data is fictional/synthetic. Label it.
2. **No real personal data.** All worker profiles, names, phone numbers, device logs are generated, not scraped, not real.
3. **Every synthetic dataset on screen carries a visible "SYNTHETIC DATA" stamp.** This is not optional polish — D6-PS1 has a Simulation Clause permitting mock device-footprint data, but judges will probe realism. Labeling protects credibility; it does not undercut it.
4. **NVIDIA NIM API key never touches client-side code.** Server-side only, via environment variables, never committed to git.
5. **The demo must work with the venue wifi completely dead.** Build offline-first. Treat any live network call as a "nice-to-have," never the only path.
6. **One stack. No swapping mid-build.** Decisions below are final to prevent 2 a.m. framework-shopping.

---

## 1. THE STACK (final — do not deviate)

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 14+ (App Router, TypeScript)** | One process serves frontend + API routes — fewer moving parts for 24 hours |
| Styling | **Tailwind CSS** + custom CSS variables (Section 3) | Fast to iterate, fully compatible with the token system below |
| Animation | **Framer Motion** (used sparingly — see Section 3.5) | Declarative, good for the two orchestrated moments we actually need |
| Database | **SQLite via `better-sqlite3`** (single file: `repute.db`) | Zero external dependency, runs fully offline, trivial to seed/reset |
| AI provider | **NVIDIA NIM** (`build.nvidia.com`, OpenAI-compatible API) | Free tier, no credit card, matches your existing NVIDIA NIM workflow |
| Hashing/audit trail | **Node's built-in `crypto` module** (SHA-256, local Merkle-style chain) | Zero dependency, deterministic, demo-safe |
| On-chain anchoring | **Optional stretch goal only** (see Phase 4) | Cut first if behind schedule — the local hash chain alone proves the concept |
| Hosting | **Localhost as primary demo, Vercel deploy as secondary** | Localhost never depends on venue wifi; Vercel free tier is a nice-to-have backup |
| Design generation assist | **Google Stitch** (free, Google Labs) — see Section 8 | Built by Google specifically to feed into Antigravity; matches your existing Gemini stack |

**Do not introduce:** Supabase, Redis, Docker, microservices, GraphQL, or any second framework. This is a 24-hour build, not the Polymarket bot.

---

## 2. INFORMATION ARCHITECTURE

### 2.1 Data model (SQLite tables)

```
workers
  id, display_name, platform_names[], onboarded_at

ledger_entries          -- the "Shadow Ledger": one row per simulated evidence event
  id, worker_id, event_type ('payment_notification'|'movement_cluster'|'time_pattern'),
  occurred_at, payload_json, entry_hash, prev_hash, sequence_index

score_snapshots
  id, worker_id, computed_at, score (0-100), factors_json (explainability), model_version

shares
  id, worker_id, score_snapshot_id, institution_name, profile_json, shared_at

audit_log
  id, ref_table, ref_id, action, actor, timestamp
```

`entry_hash` = `SHA256(prev_hash + payload_json + occurred_at)`. This is the entire "tamper-evidence" story — chain integrity breaks visibly if any row is edited out of order. Keep it this simple. Do not add real blockchain here; that's Phase 4, separately.

### 2.2 The five screens (exact build order matters — see Phase 5)

1. **Consent** (Worker, light) — what's captured, why, one explicit toggle per data type.
2. **Shadow Ledger** (Worker, light) — chronological evidence feed + live integrity check.
3. **Reliability Score** (Worker, light) — the number + every factor that produced it.
4. **Share** (Worker, light) — generates the AA-schema-style profile, picks a recipient.
5. **Institution Verify** (Institution, dark) — receives the profile, shows audit trail, approve/decline.

---

## 3. DESIGN SYSTEM — "THE PASSBOOK & THE STAMP"

This is the exact token system. Gemini should not invent new colors, fonts, radii, or spacing values — only compose with what's below. (Rationale for *why* this direction, not just what it is, is in Section 3.6 — read it once so deviations don't creep in.)

### 3.1 Color tokens

```css
:root {
  /* Worker mode — "Passbook" (light) */
  --paper:           #ECE6D6;  /* aged ledger page background */
  --paper-raised:    #F5F1E6;  /* card surfaces, slightly lighter than page */
  --paper-line:      #C9C0A8;  /* hairline rules, dividers */
  --ink:             #1B2A4A;  /* primary text, headlines — ballpoint navy */
  --ink-soft:        #46506B;  /* secondary text */

  /* Shared semantic accents (used in BOTH modes) */
  --stamp-red:       #A23B2E;  /* verification stamp, critical alerts — use sparingly */
  --verified-green:  #2F6F4F;  /* consistent / verified state */
  --warn-amber:      #B8862E;  /* discrepancy / needs-attention state */

  /* Institution mode — "Audit Terminal" (dark) */
  --terminal:        #14110C;  /* page background */
  --terminal-raised: #1D1912;  /* card surfaces */
  --terminal-line:   #2A2620;  /* hairlines, dividers */
  --terminal-text:   #ECE6D6;  /* primary text — reuses --paper for cross-mode cohesion */
  --terminal-text-soft: #9A9384;
}
```

Rule: **--stamp-red appears in at most one place per screen.** It is not a brand color to splash everywhere — it is the ink-stamp accent, and its rarity is what makes it land.

### 3.2 Typography

Single superfamily, three roles — deliberate, because a passbook's headline, prose, and ledger entries were historically all typed on the same machine.

```css
--font-display: 'IBM Plex Mono', monospace;   /* weight 600-700, headlines only */
--font-body:    'IBM Plex Sans', sans-serif;  /* weight 400-500, all prose/UI copy */
--font-data:    'IBM Plex Mono', monospace;   /* weight 400, timestamps/hashes/amounts/scores */
```

Both are free, open-source, load from Google Fonts — no licensing cost, no attribution requirement.

Type scale (use exactly these, nothing in between):
```
--text-display-lg: 48px / line-height 1.05 / letter-spacing -0.02em   (hero numbers: the Score)
--text-display-md: 32px / line-height 1.1  / letter-spacing -0.015em (screen titles)
--text-body-lg:     18px / line-height 1.5
--text-body-md:     15px / line-height 1.5   (default UI copy)
--text-data-md:     14px / line-height 1.4   (mono — timestamps, hashes)
--text-data-sm:     12px / line-height 1.4   (mono — captions, metadata)
```

### 3.3 Spacing, radius, borders

```
--space: 8px base unit. Use only 8 / 16 / 24 / 32 / 48 / 64.
--radius: 2px everywhere. No 8px/12px rounded-corner cards — sharp edges are
          a deliberate choice (ledger paper doesn't have rounded corners).
--border: 1px solid var(--paper-line) in light mode, 1px solid var(--terminal-line) in dark.
          No drop shadows. Flat, bordered, paper-like — not "modern SaaS card."
```

### 3.4 The signature element — "The Stamp"

One memorable, content-functional device, used in exactly two places:

**(a) Integrity-check stamp** — when the Shadow Ledger's hash chain verifies clean, a circular ink-stamp graphic (SVG, scalloped/rough edge via a subtle `feTurbulence` displacement filter, text curved along the inner edge reading "CHAIN VERIFIED") animates in: scale 1.4→1.0 with a slight rotation settle (-8deg→-3deg), 150ms ease-out, paired with a soft radial "ink bleed" opacity fade. This is the one moment of real flourish in the whole product — spend the boldness here and nowhere else.

**(b) Synthetic-data watermark** — a static (non-animated), diagonal, low-opacity (12%) stamp reading "SYNTHETIC DATA — FOR DEMONSTRATION" in `--stamp-red`, present on every screen showing mock data. This is not decoration — it is the exact disclosure the legal-realism analysis flagged as necessary, made into the design's own signature instead of a disclaimer banner. Two jobs, one element.

### 3.5 Motion — restrained, two orchestrated moments only

1. **Shadow Ledger page load:** entries reveal top-to-bottom, 60ms stagger, each row fades in + rises 8px over 200ms. This is the *only* place a stagger animation is allowed — it directly represents "entries appearing in the ledger," not generic page-load flair.
2. **Score reveal:** the Stamp animation (3.4a) plus the score number counting up over ~600ms.
3. **Everywhere else:** hover = simple background-tint shift only (no scale, no shadow-pop). Respect `prefers-reduced-motion`: disable both orchestrated moments and show final states immediately.

### 3.6 Why this direction (read once, don't relitigate mid-build)

AI-generated design defaults cluster around three looks: warm-cream-serif-terracotta, near-black-with-acid-accent, or broadsheet-hairline-newspaper. This system deliberately avoids all three: the palette is ledger-paper, not cafe-cream; the accent is a worn stamp-red, not terracotta or acid-green; the display face is a *monospace*, not a serif. The subject — gig workers, evidence, passbooks, verification stamps — is genuinely part of Indian financial vernacular (the physical bank passbook many gig workers' families still hold is the direct ancestor of this UI), so the metaphor is grounded in the brief, not decorative.

---

## 4. PHASE-BY-PHASE BUILD PLAN

Total budget: 24 hours. Times are budgets, not deadlines — if a phase finishes early, pull forward; if it overruns, cut from Phase 4 or Phase 6 polish first (see Section 6 priority order).

### Phase 0 — Setup (Hour 0–1.5)
- `npx create-next-app@latest repute --typescript --tailwind --app`
- Install: `better-sqlite3`, `framer-motion`, `zod` (for API payload validation)
- Create `.env.local` with `NVIDIA_NIM_API_KEY=...` — confirm it's in `.gitignore` before the first commit, not after.
- Paste the design tokens (Section 3.1–3.3) into `globals.css` as CSS custom properties. Configure `tailwind.config.ts` to reference them via `theme.extend.colors` / `fontFamily` so Tailwind utility classes resolve to the tokens — never hardcode a hex value anywhere else in the codebase.
- Initialize SQLite schema (Section 2.1) via a `scripts/init-db.ts` you can re-run any time you need a clean slate.

### Phase 1 — Synthetic Data Generation (Hour 1.5–4)
This is the most important phase for credibility. Do not random-generate; **simulate a plausible human**.

Build `scripts/generate-hero-worker.ts` that produces three years of `ledger_entries` for one named synthetic worker, with these realism constraints:
- **Weekly payout cadence:** one `payment_notification` cluster every 6–8 days (platforms typically pay weekly), amount varying ±20% around a seasonal baseline, with a visible dip during a plausible event (e.g., a two-week gap for an injury or monsoon slowdown — real gig income has real interruptions; a perfectly smooth line looks fake).
- **Time-of-day clustering:** `movement_cluster` and `time_pattern` entries concentrated in lunch (12–3pm) and dinner (7–10pm) windows on most days, consistent with food-delivery demand patterns.
- **Gradual tenure signal:** entry density and payout size trend slightly upward over the three years (more experience → more efficient routes → marginally higher earnings), not flat.
- Compute the hash chain for every entry as it's generated (`prev_hash` chains sequentially) so the dataset ships already hash-verified.
- Write a short `DATA_METHODOLOGY.md` describing exactly how this was generated — have it ready to show a judge who asks "is this real?"

Seed 2–3 secondary worker profiles with deliberately *inconsistent* patterns (one with a real gap, one with declining activity) for the Institution demo to show score variation — never demo against only one "perfect" profile.

### Phase 2 — Backend / API Routes (Hour 4–8)
Routes, all server-side, all reading/writing SQLite:
- `POST /api/consent` — records onboarding/toggle state.
- `GET /api/ledger/:workerId` — returns ordered entries + running chain-verification status (recompute and compare hashes server-side; never trust a client-supplied "verified" flag).
- `POST /api/score/:workerId` — runs the scoring engine (Section 4, Phase 3) and writes a `score_snapshots` row.
- `POST /api/share` — generates the AA-schema-style JSON profile (Section 4.1) and writes a `shares` row.
- `GET /api/institution/profile/:shareId` — institution-side fetch, includes full audit trail.
- `POST /api/institution/decision` — records approve/decline, writes `audit_log`.

**Scoring engine — keep it rule-weighted and fully explainable, resist the urge to make it ML:**
```
score = 100
  - 15 if any single-payout gap > 14 days in the trailing 12 months
  - 10 per percentage point that monthly income variance exceeds 30%
  - 20 if total tenure < 6 months
  + 10 if tenure > 24 months with no gap > 14 days
  + 5 per consistent quarter of upward-trending activity
clamp(0, 100)
```
Every term above must produce one line in `factors_json` (e.g., `{"factor": "No payout gap over 14 days in 12 months", "impact": +10}`) — the explainability *is* the product. A black-box ML score defeats the entire thesis from the panel analysis.

### Phase 3 — NVIDIA NIM Integration (Hour 8–11)
Two narrow, justified AI uses only — resist scope creep here above all:

**(a) Notification-source classifier.** Given a raw notification-text string (e.g., `"₹287 credited - Swiggy Delivery Partner Payout"`), classify which platform it's from and extract the amount. Use a small/fast NIM model for this (check the current catalog at `build.nvidia.com` for the latest Nemotron Nano-tier model name — model names and availability change, verify live rather than hardcoding from memory).

**(b) Explainability narrator.** Takes the raw `factors_json` from the scoring engine and turns it into one plain-language paragraph a non-technical worker can read (e.g., "Your score reflects three years of steady work with no major gaps..."). Use a mid-tier Nemotron model here since this needs better language quality than (a).

**Demo-safety pattern (critical — do this, don't skip it):**
```
1. Pre-compute and cache both (a) and (b) outputs into the SQLite seed data
   during Phase 1, BEFORE the hackathon's live demo.
2. On stage, the UI calls the live NIM API first, with a 3-second timeout.
3. If it succeeds → show "Live AI" badge, use the fresh response.
4. If it fails or times out → silently fall back to the cached value,
   no error shown to the audience, no visible difference in the UI.
```
This means the demo *can* show live AI calling NIM for wow-factor, but never *depends* on the venue wifi cooperating at the exact moment a judge is watching.

### Phase 4 — Hash-Chain Integrity Display + Optional On-Chain Anchoring (Hour 11–13)
- **Core (required):** server recomputes the full SHA-256 chain on every `GET /api/ledger/:workerId` call and returns a simple `verified: boolean` + the index of the first break, if any. This alone fully demonstrates "tamper-evident," and is the only thing Phase 4 strictly needs.
- **Stretch (cut first if behind schedule):** anchor only the final chain digest (not any raw data) to a public testnet, the same way your TickETH work already anchors on Polygon Amoy. This is a single hash, written once per demo run — it adds a "verifiable by anyone, not just us" credibility layer but is not load-bearing for the demo to work.

### Phase 5 — Frontend Screens (Hour 13–19)
Build in this exact order — each screen is meaningless without the one before it, so build sequentially, never in parallel across screens:

1. **Consent** — plain-language toggle list (notifications / location clustering / time patterns), each with a one-line "why" underneath, sentence case, active voice ("Capture payment notifications" not "Enable notification access"). Footer: a single primary action, "Start my Shadow Ledger."
2. **Shadow Ledger** — vertical timeline, staggered reveal (3.5.1), each row showing date, event type icon, short plain description, and the running hash visible in `--font-data` (small, secondary — it should look like evidence, not be the headline). Integrity stamp (3.4a) at the top once verification completes.
3. **Reliability Score** — large `--text-display-lg` number, counting-up animation, factor list below in plain language (each line: the factor description + its point impact, color-coded `--verified-green`/`--warn-amber` for positive/negative). No jargon.
4. **Share** — pick a recipient type (Bank / NBFC / Landlord / Insurer — these are the stakeholders from the panel analysis), preview of exactly what data will be included (radical transparency — show the actual JSON fields, plain-labeled, before sending), one confirm action.
5. **Institution Verify** (switch to dark "Audit Terminal" tokens here) — received profile summary, full audit trail as a vertical log (timestamp, hash, action), the score with factors, and two buttons: Approve / Decline, each writing to `audit_log`.

**Build discipline:** Tailwind classes only reference the design tokens (Section 3) — if a class needs a color or font not in the token list, that's a sign to stop and reconsider, not to add a one-off value.

### Phase 6 — Integration & Demo Flow Wiring (Hour 19–21)
- Wire all five screens into one continuous flow with real navigation (no isolated component demos).
- Add a `/demo-reset` route that restores the SQLite file to the Phase-1 seed state in one click — you will want this between every rehearsal run.
- Confirm the entire flow works with **wifi physically disabled** on the build machine. If it doesn't, this is the highest-priority bug in the whole project.

### Phase 7 — Testing & Edge-Case Hardening (Hour 21–22.5)
Run the specific scenarios in Section 5 (Risk Register) that apply to a completed build — don't skip straight to rehearsal.

### Phase 8 — Demo Rehearsal & Pitch (Hour 22.5–24)
See Section 7.

---

## 5. RISK REGISTER — TREAT EVERY ROW AS "WILL HAPPEN," NOT "MIGHT HAPPEN"

| # | Risk | Where it bites | Mitigation (build this in, don't hope around it) |
|---|---|---|---|
| 1 | Venue wifi dies or is too congested | Live demo | Entire app runs on `localhost`; NIM calls have a 3s timeout with silent cached fallback (Phase 3) |
| 2 | NVIDIA NIM model you picked gets deprecated/renamed between build and demo | AI integration | Verify the exact model string at `build.nvidia.com` the morning of the hackathon, not from memory; keep the model name in one `.env` variable, not hardcoded in multiple files |
| 3 | NIM rate limit hit during rehearsal spam | AI integration | Cache aggressively (Phase 3); never call NIM in a loop while testing — use the cached fixture |
| 4 | LLM returns malformed JSON, breaking the parser | Explainability narrator | Always wrap the parse in try/catch with the cached fallback as the catch path — never let a parse error surface to the UI |
| 5 | Gemini/Antigravity hallucinates an npm package or API that doesn't exist | Any phase | After any Gemini-generated file that imports something unfamiliar, run the build immediately — don't write five more files on top of a broken import |
| 6 | Gemini overwrites a file you'd already hand-tuned | Any phase | Commit to git after every working checkpoint (every ~30–45 min), not just at the end — `git commit` is your undo button |
| 7 | Long Antigravity session causes Gemini to "forget" earlier instructions in this doc | Any phase | Re-paste the relevant section of this file into the prompt at the start of each new phase, rather than relying on conversation memory across hours |
| 8 | Laptop (8GB RAM, integrated graphics) chokes on animation-heavy pages during live demo | Frontend | Keep Framer Motion usage to exactly the two moments in 3.5; profile the Shadow Ledger page specifically since it has the most simultaneous animated elements |
| 9 | Judges ask "is this data real?" and the team fumbles | Judging | Have `DATA_METHODOLOGY.md` (Phase 1) memorized and ready, plus the visible synthetic-data stamp (3.4b) already answers the question before it's asked |
| 10 | A judge inspects the code and finds notification/GPS capture logic that looks like real surveillance code | Judging / ethics | Never actually implement live Notification Listener or GPS capture — Phase 1's data is pre-generated; the "consent" screen is real UI, the underlying capture is explicitly simulated, and the team should say so plainly if asked |
| 11 | Demo machine's screen resolution doesn't match the projector, breaking layout | Demo logistics | Test the actual build at 1280×720 and 1920×1080 before the day; avoid any fixed-pixel layout, use responsive units throughout |
| 12 | The "hero worker" demo profile breaks because of an edit made during rehearsal | Demo logistics | `/demo-reset` route (Phase 6) — use it before every single run-through, including the real one |
| 13 | Score swings wildly and looks arbitrary when judges probe with edge inputs | Scoring engine | Test the scoring formula against at least 5 synthetic profiles spanning best-case to worst-case before demo day, not just the one hero profile |
| 14 | Team member explains the AA-rail framing inaccurately and overclaims real certification | Pitch accuracy | Standard line, memorized by everyone presenting: "schema-compatible, not certified" — say it exactly this way every time it comes up |
| 15 | API key gets committed to git by accident | Security | `.env.local` in `.gitignore` from the very first commit (Phase 0) — check this before Phase 1 starts, not after |
| 16 | Battery dies mid-demo | Demo logistics | Confirm charger + venue power access the night before; have the laptop plugged in for the actual presentation slot, not running on battery |
| 17 | Font (IBM Plex) fails to load (no internet) and the whole type system falls back to a generic sans, breaking the design | Frontend | Self-host the font files in `/public/fonts` rather than loading from Google Fonts CDN — this is also required for the localhost-offline guarantee in risk #1 |
| 18 | The team runs out of time and panics into scope-cutting the wrong thing | Time management | Priority order for cuts, in this exact sequence: Phase 4 stretch (on-chain anchoring) → Phase 3(a) live-NIM-call wow-factor (fall back to cached-only) → Institution dark-mode visual polish → never cut the core five-screen flow or the explainability factor list |
| 19 | A judge asks why this doesn't just use the platform's real API | Q&A | Memorized answer: "The brief states platforms won't grant API access — we built specifically to work without it, which is also the point" |
| 20 | Hash-chain verification logic has an off-by-one bug and reports "broken" on a clean chain | Backend | Write one explicit unit test for the chain-verification function before building any UI around it — this is exactly the kind of bug that's invisible until the worst possible moment on stage |

---

## 6. IF YOU'RE RUNNING OUT OF TIME (cut in this order, no exceptions)

1. Cut Phase 4 stretch goal (on-chain anchoring) first — the local hash chain alone proves the concept.
2. Cut live NIM calls on stage — ship with cached-only AI outputs, mention NIM integration verbally in the pitch instead of demoing it live.
3. Cut Institution dark-mode visual polish to a simpler unstyled version — function over form on this one screen if forced to choose.
4. **Never cut:** the five-screen core flow, the explainability factor list, the synthetic-data stamp, or the `/demo-reset` route. These are the load-bearing walls.

---

## 7. DEMO DAY OPERATIONS

**3-minute structure:**
- 0:00–0:30 — Problem narrative (the 4,800-deliveries-no-proof story)
- 0:30–1:00 — Root cause in one breath (screenshots aren't evidence; bank statements aren't granular; even forced data-sharing wouldn't create a shared standard)
- 1:00–2:00 — Live walkthrough: consent → Shadow Ledger reveal → Score → Share → Institution approval
- 2:00–2:30 — Why it's tamper-evident and explainable, and why it needs no platform cooperation
- 2:30–3:00 — Vision: AA-rail integration, worker-owned governance, scale to 100M workers

**Before walking on stage:** run `/demo-reset`, disable wifi to prove the offline claim if there's time, confirm the laptop is plugged in, open the app to the Consent screen (not mid-flow) so the walkthrough starts clean.

---

## 8. FREE DESIGN-ASSIST TOOLS (in case you want AI help beyond Gemini in Antigravity)

You asked specifically for tools that can punch above their price point — free or 1–2 free generations is fine. Ranked for *this* project:

1. **Google Stitch** (`stitch.withgoogle.com`) — completely free, no paid tier exists yet, Google Labs experiment. Generates full multi-screen UI from text/image prompts using Gemini's underlying models, with a current free allowance around 350 standard generations plus 200 higher-quality experimental generations per month, and — directly relevant to your stack — it exports straight into Google AI Studio or Antigravity to continue building from a single prompt. This is the obvious first stop: it was built by the same company as the tool you're already using. Feed it the token system in Section 3 verbatim as your prompt and let it generate first-pass screens for Gemini to refine.
2. **v0 by Vercel** (`v0.dev`) — free tier gives $5 of monthly credits, enough for roughly 7–15 component generations, output is React + Tailwind, which matches this stack exactly. Good for one-off polished components (the Stamp SVG, the Shadow Ledger row) if you want a second opinion on a specific piece rather than a whole screen.
3. **Banani** (`banani.co`) — the most generous free tier among dedicated AI UI tools, around 20 monthly credits plus daily refills totaling roughly 170 usable credits a month, and notably includes code export built for connecting directly to AI coding agents — useful if Stitch's output needs a second-source comparison.
4. **Magic Patterns** (`magicpatterns.com`) — has a free plan; its standout feature is that you can upload your own design system and it will match your existing spacing, typography, and color tokens rather than inventing new ones — feed it Section 3 of this document directly.
5. **Uizard** — only 3 free AI generations a month, so treat it as a single second-opinion check, not a workflow tool.

**Recommended order of operations:** Use Google Stitch first (it's free, unlimited-feeling at 350+200/month, and exports natively into your exact toolchain) to generate first-draft screens from the Section 3 token spec, then hand the output to Gemini in Antigravity to wire up real data, state, and the animation/interaction details Section 3.4–3.5 specify by hand — AI UI generators are reliably good at first-draft visual layout and reliably bad at getting bespoke interaction details (the Stamp animation, the staggered reveal, the explainability copy tone) right without a human pass.

---

## 9. ONE-PARAGRAPH SUMMARY TO PASTE INTO GEMINI/ANTIGRAVITY AT THE START OF EVERY SESSION

> "We are building Repute, a Next.js + TypeScript + Tailwind + SQLite app (no external DB, no Docker) that demonstrates a gig worker's reliability through an explainable, tamper-evident evidence chain — never claiming to access real platform data. Follow the design tokens in Section 3 of Repute_Master_Build_Plan.md exactly: IBM Plex Mono for display/data, IBM Plex Sans for body, the passbook-paper palette for worker screens, the dark audit-terminal palette for institution screens, 2px radius everywhere, no drop shadows, and the Stamp element only in the two places specified. NVIDIA NIM calls are server-side only, with a 3-second timeout and silent cached fallback — never let an AI call block or visibly fail the UI. We are currently on Phase [X] — read that phase's section before writing any code."
