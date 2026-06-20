> ⚠️ **DEPRECATED — REFERENCE ONLY**
> This is **v2**. The single source of truth is [**REPUTE_MASTER_PLAN.md (v3)**](./REPUTE_MASTER_PLAN.md).
> Do NOT build from this document. Refer to it only for historical context or gap-filling.

# REPUTE — Master Build Plan (v2)
### ~~Single Source of Truth~~ · Expo (React Native) Worker App + Next.js Web Institution Panel + Shared Backend · NVIDIA NIM · KLEOS 2026, D6-PS1

This supersedes the earlier single-app version. Assume zero prior context — if anything in chat ever contradicts this file, this file wins.

**Product:** Repute — turns a gig worker's own device activity into an explainable, tamper-evident reliability signal a bank/landlord/insurer can act on, without needing platform cooperation.
**Core flow:** Consent → Shadow Ledger → Reliability Score → Share *(all on the worker's phone)* → Institution Verify *(on a web dashboard)*.
**Why split this way:** A judge believes a phone app for a gig worker far more than a phone-shaped browser tab — and a bank/NBFC dashboard genuinely belongs on a desktop screen. The split isn't extra complexity for its own sake; it's the more honest shape of the real product.

---

## 0. NON-NEGOTIABLE GROUND RULES

1. **No real platform API calls, ever.** Every "Swiggy/Zomato/Uber" reference in data is fictional. Label it.
2. **No real personal data, no real device capture.** Notification/GPS "evidence" is pre-generated synthetic data — there is no live Notification Listener or location tracking code anywhere in this build.
3. **Every synthetic dataset on screen carries a visible "SYNTHETIC DATA" stamp.** Non-negotiable, on both the phone app and the web panel.
4. **The NVIDIA NIM API key lives only in the Next.js backend's environment.** Never in the Expo app, never in any client bundle, never committed to git.
5. **The demo must survive venue wifi being completely dead.** See Section 5 — this is the single highest-risk change from the previous architecture and gets a dedicated section because of it.
6. **Two codebases, one set of design tokens, copied not abstracted.** Do not build a monorepo or a shared npm package to DRY up the tokens between the Expo app and the Next.js app. Copy the token file once into each project. A second sync, if ever needed, is a five-minute manual copy — not worth tooling overhead in a 24-hour build.

---

## 1. ARCHITECTURE

```
┌─────────────────────────┐         ┌──────────────────────────┐
│  repute-worker (Expo)    │  HTTP   │  repute-backend           │
│  React Native, expo-     │ ───────▶│  Next.js (App Router)     │
│  router, NativeWind      │         │  - All /api/* routes      │
│  Screens: Consent,       │         │  - better-sqlite3 (one    │
│  Shadow Ledger, Score,   │         │    file: repute.db)       │
│  Share                   │         │  - NVIDIA NIM calls       │
└─────────────────────────┘         │  - Institution Verify     │
                                      │    web screen (dark mode) │
                          HTTP        └──────────────────────────┘
                       (web browser) ◀────────────────────────────
                       Institution user opens this in a desktop browser
```

**Two repos. One shared backend.** `repute-backend` is a Next.js app that does double duty: it serves the institution's web dashboard (a normal Next.js page, dark "Audit Terminal" mode) *and* exposes the API routes that the Expo app calls over plain HTTP. This is the same backend from the v1 plan — only the worker-facing screens have moved out of it and into Expo.

**Important clarification (skip the imaginary problem):** React Native's `fetch` does **not** enforce CORS the way a browser does — CORS is a browser security mechanism, and the Expo app isn't a browser. You do **not** need any CORS middleware on the Next.js API for the mobile app to call it. (You may still want permissive CORS on the API for convenience if you ever test it from a browser tool like Postman/Thunder Client, but it is not a blocker for the Expo app itself.)

---

## 2. THE STACK (final)

| Layer | Choice | Why |
|---|---|---|
| Worker app | **Expo (React Native), TypeScript, `expo-router`** | File-based routing mirrors the Next.js mental model — less context-switching for Gemini between the two codebases |
| Worker styling | **NativeWind** (Tailwind syntax for RN) | Lets both apps consume the *same* token values via Tailwind-style config, even though one renders to DOM and one to native views |
| Worker animation | **Moti** (built on `react-native-reanimated`) | Closest API shape to Framer Motion — same two orchestrated moments, translated, not redesigned |
| Worker fonts | **`expo-font`** + bundled IBM Plex `.ttf` files in `assets/fonts/` | RN can't pull from a web font CDN the same way — fonts must ship inside the app bundle |
| Worker icons/Stamp graphic | **`react-native-svg`** (install via `npx expo install`, not raw npm) | Same SVG stamp asset as the web version, rendered natively |
| Institution panel + backend | **Next.js 14+ (App Router, TypeScript)** | One process serves both the dashboard and the API |
| Backend styling | **Tailwind CSS** | Same token system as before, web side only now |
| Database | **SQLite via `better-sqlite3`**, one file, lives in `repute-backend` | Both clients ultimately read/write through this one source of truth |
| AI provider | **NVIDIA NIM** (`build.nvidia.com`) | Called only from `repute-backend`, never from the Expo app directly |
| Hashing/audit trail | **Node's built-in `crypto` module** | Unchanged from v1 |
| On-chain anchoring | **Optional stretch, cut first if behind schedule** | Unchanged from v1 |
| Design source | **Google Stitch exports** (already generated) | You've already produced first-pass screens — Phase 5 below is about faithfully translating them into NativeWind/Tailwind components, not redesigning from scratch |

---

## 3. DESIGN TOKENS — unchanged in *meaning*, two implementations

The Stitch designs you generated were built from this exact token system, so don't change the values — only the file format differs per platform.

### 3.1 Color tokens (identical values, two files)

`repute-backend/app/globals.css`:
```css
:root {
  --paper: #ECE6D6; --paper-raised: #F5F1E6; --paper-line: #C9C0A8;
  --ink: #1B2A4A; --ink-soft: #46506B;
  --stamp-red: #A23B2E; --verified-green: #2F6F4F; --warn-amber: #B8862E;
  --terminal: #14110C; --terminal-raised: #1D1912; --terminal-line: #2A2620;
  --terminal-text: #ECE6D6; --terminal-text-soft: #9A9384;
}
```

`repute-worker/tokens.ts` (NativeWind can't read CSS variables, so this is a plain TS object both `tailwind.config.js` and any direct style code import from):
```ts
export const colors = {
  paper: '#ECE6D6', paperRaised: '#F5F1E6', paperLine: '#C9C0A8',
  ink: '#1B2A4A', inkSoft: '#46506B',
  stampRed: '#A23B2E', verifiedGreen: '#2F6F4F', warnAmber: '#B8862E',
  terminal: '#14110C', terminalRaised: '#1D1912', terminalLine: '#2A2620',
  terminalText: '#ECE6D6', terminalTextSoft: '#9A9384',
} as const;
```
The Expo app only ever needs the light/"paper" half of this palette — the dark "terminal" values are kept in the file purely so the one token file stays a complete, copy-paste-identical mirror of the web one, in case a screen ever needs to preview the other mode.

### 3.2 Typography
- **Display:** IBM Plex Mono, 600–700 weight, headlines only.
- **Body:** IBM Plex Sans, 400–500 weight, all prose/UI copy.
- **Data:** IBM Plex Mono, 400 weight, timestamps/hashes/amounts.

Web: self-hosted `@font-face` in `/public/fonts` (required for the offline guarantee).
Expo: bundle the same four `.ttf` files (Mono-Regular, Mono-SemiBold, Sans-Regular, Sans-Medium) in `repute-worker/assets/fonts/`, load via `expo-font`'s `useFonts` hook, and gate rendering behind a splash screen until fonts resolve — a flash of the system font before IBM Plex loads will look broken on stage, so don't skip the loading gate.

### 3.3 Spacing, radius, motion
Unchanged from v1: 8px spacing scale, 2px border radius everywhere, no drop shadows, two orchestrated motion moments only (Shadow Ledger staggered reveal, Score-screen Stamp animation), `prefers-reduced-motion` respected on web / `AccessibilityInfo.isReduceMotionEnabled()` checked on Expo.

### 3.4 The Stamp (signature element)
Same SVG asset, same two roles (CHAIN VERIFIED on the Shadow Ledger, SYNTHETIC DATA watermark everywhere mock data appears) — render it with `react-native-svg` on Expo and inline SVG on web. Keep the SVG source itself as one file you hand-copy between projects, same philosophy as the token file.

---

## 4. INFORMATION ARCHITECTURE (data model unchanged from v1)

```
workers            (id, display_name, platform_names[], onboarded_at)
ledger_entries     (id, worker_id, event_type, occurred_at, payload_json, entry_hash, prev_hash, sequence_index)
score_snapshots    (id, worker_id, computed_at, score, factors_json, model_version)
shares             (id, worker_id, score_snapshot_id, institution_name, profile_json, shared_at)
audit_log          (id, ref_table, ref_id, action, actor, timestamp)
```

All five tables live only in `repute-backend`. Neither client ever stores its own copy of source-of-truth data — the Expo app fetches fresh on each screen, the web panel fetches fresh on load. This matters more now than in v1: with two clients, any local caching invites the two screens disagreeing with each other live on stage, which is exactly the kind of "nobody trusts the record" problem this whole product exists to solve. Don't let it happen to your own demo.

**Screen-to-platform mapping:**
| Screen | Platform |
|---|---|
| 1. Consent | Expo (worker) |
| 2. Shadow Ledger | Expo (worker) |
| 3. Reliability Score | Expo (worker) |
| 4. Share | Expo (worker) |
| 5. Institution Verify | Next.js web (institution) |

---

## 5. DEMO NETWORKING — READ THIS BEFORE WRITING ANY CODE

This is the single biggest new risk the mobile/web split introduces, so it gets its own section instead of hiding in the risk table.

**The problem:** the Expo app needs to reach `repute-backend`'s API over HTTP. In v1, everything ran on one laptop's `localhost` — trivial. Now a *phone* needs to reach a *laptop*, which normally means both devices on the same wifi network, which means depending on venue wifi exactly the thing Section 0.5 says not to depend on.

**The fix, in priority order:**

1. **Primary demo method: Android Emulator, on the same laptop as the backend.** Run the backend (`npm run dev` in `repute-backend`) and an Android emulator on the *same machine*. The emulator reaches the host machine's `localhost` via the special address `10.0.2.2`. Set `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000` for emulator builds. This needs **zero network connectivity** — it's the direct equivalent of v1's offline-first localhost guarantee.

   **Specific to your laptop (8GB RAM, integrated Iris Xe graphics, no dedicated GPU):** Android emulators are genuinely heavy — running one alongside the Next.js dev server, Antigravity, and a browser tab for the institution panel at the same time may push an 8GB machine past comfortable limits. **Test this combination at least a day before the demo, not the morning of.** If the emulator is sluggish, skip straight to option 2.

2. **Backup/preferred-if-it-works: a physical Android phone connected via USB with `adb reverse`.** Run `adb reverse tcp:3000 tcp:3000` once the phone is plugged in — this makes the phone treat the laptop's `localhost:3000` as its own `localhost:3000`, again with **no wifi involved at all**, and it's lighter on the laptop than an emulator. Set `EXPO_PUBLIC_API_BASE_URL=http://localhost:3000` for this mode. This is genuinely the best demo experience (a real phone in your hand on stage) without the emulator's RAM cost — prefer this over option 1 if you have a spare Android phone and a USB cable that day.

3. **Fallback only, not your plan A: physical device over Expo Go on shared wifi.** Both laptop and phone on the same network, `EXPO_PUBLIC_API_BASE_URL=http://<laptop-LAN-IP>:3000`. This is the *only* option that depends on venue wifi behaving — treat it as what you reach for if both 1 and 2 fail unexpectedly, not as the rehearsed plan.

**Make the base URL a single env var, never hardcoded inline**, so switching between these three modes on demo morning is a one-line change, not a code edit:
```
// repute-worker/.env (Expo reads EXPO_PUBLIC_-prefixed vars automatically)
EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000
```

**Decide and rehearse exactly one of these as Plan A at least once, the day before** — don't discover which one actually works on the morning of the hackathon.

---

## 6. PHASE-BY-PHASE BUILD PLAN

Budget: 24 hours. Cut order is in Section 8 if you fall behind.

### Phase 0 — Setup, both projects (Hour 0–2)
```
npx create-next-app@latest repute-backend --typescript --tailwind --app
npx create-expo-app repute-worker --template
cd repute-worker && npx expo install expo-router expo-font react-native-svg
cd repute-worker && npm install nativewind && npm install --save-dev tailwindcss
cd repute-worker && npm install moti react-native-reanimated
```
- In `repute-backend`: `.env.local` with `NVIDIA_NIM_API_KEY=...`, confirm `.gitignore` covers it **before** the first commit.
- In `repute-worker`: `.env` with `EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000` (emulator default — switch later per Section 5).
- Paste Section 3.1's CSS variables into `repute-backend/app/globals.css`; paste Section 3.1's TS object into `repute-worker/tokens.ts`. Wire both into their respective Tailwind/NativeWind configs so utility classes resolve to tokens — never hardcode a hex value in either codebase.
- Initialize the SQLite schema (Section 4) via `repute-backend/scripts/init-db.ts`, runnable any time you want a clean slate.
- **Critical for Expo specifically:** always install RN packages with `npx expo install <package>`, never plain `npm install`, for any package with native code (`react-native-svg`, `react-native-reanimated`). Expo pins compatible versions per SDK release — a mismatched version is one of the single most common causes of an Expo app that won't build, and it's invisible until you actually try to run it.

### Phase 1 — Synthetic Data Generation (Hour 2–4.5)
Unchanged from v1: build `repute-backend/scripts/generate-hero-worker.ts` producing three years of realistic `ledger_entries` for one synthetic worker — weekly payout cadence with a plausible interruption (injury/monsoon gap), lunch/dinner time-of-day clustering, a gradual upward tenure trend, hash chain computed at generation time. Seed 2–3 secondary profiles with deliberately inconsistent patterns. Write `DATA_METHODOLOGY.md` — have it ready for a judge who asks "is this real?"

### Phase 2 — Backend API Routes (Hour 4.5–8)
Same routes and scoring formula as v1 (`/api/consent`, `/api/ledger/:workerId`, `/api/score/:workerId`, `/api/share`, `/api/institution/profile/:shareId`, `/api/institution/decision`), all in `repute-backend`. The scoring engine stays rule-weighted and explainable — every point gain/loss must produce one human-readable line in `factors_json`. No ML score here; the explainability *is* the product.

### Phase 3 — NVIDIA NIM Integration (Hour 8–11)
Unchanged from v1: notification-source classifier (fast/small Nemotron-tier model) and an explainability narrator (mid-tier model) — both called only from `repute-backend`, both pre-computed into seed data during Phase 1, both wrapped in a 3-second timeout with silent fallback to the cached value. Verify the exact current model name at `build.nvidia.com` the morning of the hackathon rather than trusting a name from memory — the catalog changes.

### Phase 4 — Hash-Chain Display + Optional On-Chain Anchoring (Hour 11–13)
Unchanged from v1: server recomputes and verifies the SHA-256 chain on every ledger fetch; on-chain digest anchoring (e.g., to Polygon Amoy, the same testnet your TickETH work already uses) is a stretch goal, cut first if time is tight.

### Phase 5A — Worker App Screens, Expo (Hour 13–18)
Translate the already-generated Stitch designs into NativeWind components, screens 1–4 from Section 4's table, in this order (each depends conceptually on the one before, so build sequentially):
1. **Consent** — toggle list with one-line plain-English "why" under each, single primary action button.
2. **Shadow Ledger** — `FlatList` of evidence rows with the Moti staggered-reveal entrance, CHAIN VERIFIED stamp once the integrity check resolves.
3. **Reliability Score** — large score number with a Moti count-up, factor list color-coded green/amber.
4. **Share** — recipient-type selection cards (Bank/NBFC/Landlord/Insurer), transparent field-by-field preview before confirming.

Navigate between them with `expo-router`'s file-based stack — `app/consent.tsx`, `app/ledger.tsx`, `app/score.tsx`, `app/share.tsx`.

### Phase 5B — Institution Web Panel, Next.js (Hour 13–16, can run in parallel with 5A if more than one person is building)
Single screen, dark "Audit Terminal" tokens: received-profile summary, vertical audit-trail log styled like terminal output, Approve/Decline actions writing to `audit_log`. This screen doesn't depend on Phase 5A at all — only on the backend from Phase 2 — so it's the one piece of this plan genuinely safe to build out of order or in parallel.

### Phase 6 — Integration & Demo-Mode Wiring (Hour 18–21)
- Wire all four Expo screens into one real navigation flow (no isolated component previews).
- Add a `/demo-reset` API route that restores `repute.db` to the Phase-1 seed state in one call — hit it from both a web button on the institution panel and a hidden long-press gesture in the Expo app, so you can reset from either device.
- **Decide your Section 5 networking mode now and rehearse it at least once today, not tomorrow.**
- Confirm the institution web panel and the Expo app, run together, show the *same* score for the same worker at the same moment — re-fetch on focus in the Expo app (`useFocusEffect`) so a stale cached score from five minutes ago never gets shown on stage.

### Phase 7 — Testing & Edge-Case Hardening (Hour 21–22.5)
Work through Section 7's table for anything that applies to a finished build, in order.

### Phase 8 — Demo Rehearsal & Pitch (Hour 22.5–24)
Same structure as v1 (Section 9) — now rehearsed across two physical surfaces (phone + laptop/projector for the web panel), so practice the literal physical handoff of picking up the phone and putting it down at the right moment, not just the screen transitions.

---

## 7. RISK REGISTER (v2 — carries forward everything still true from v1, adds what's new)

| # | Risk | Mitigation |
|---|---|---|
| 1 | Phone can't reach the backend at all | Follow Section 5's priority order exactly; rehearse Plan A the day before, not the morning of |
| 2 | Android emulator is too heavy for an 8GB RAM laptop running everything else at once | Test the full combination (emulator + backend + Antigravity + browser) a day ahead; fall back to a physical device over USB + `adb reverse` if sluggish |
| 3 | `npm install`'d instead of `expo install`'d a native package, breaking the build invisibly until run time | Always use `npx expo install <package>` for anything with native code; if a package was added the wrong way, remove and reinstall correctly before building anything else on top |
| 4 | Custom fonts don't load on Expo, falling back to system font mid-demo | Gate all rendering behind `useFonts()` resolving; test on the actual demo device/emulator, not just a fast simulator that might cache fonts differently |
| 5 | Metro bundler cache causes inexplicable stale-code behavior | `npx expo start -c` clears it — keep this command memorized, it fixes a disproportionate number of "this should be working" moments |
| 6 | Two codebases drift on the token file after a late color tweak | Token file is hand-copied, not shared via tooling (Section 0.6) — if you change one, immediately copy the change to the other, same minute |
| 7 | NVIDIA NIM model deprecated/renamed since last verified | Re-check the exact model string at `build.nvidia.com` the morning of, keep it in one env var |
| 8 | NIM rate limit hit during repeated testing | Cache aggressively from Phase 1; never call NIM in a loop while testing, use the cached fixture |
| 9 | LLM returns malformed JSON | try/catch with cached fallback as the catch path — never let a parse error reach either UI |
| 10 | Institution web panel and Expo app show different scores for the same worker at the same time | Always re-fetch fresh on screen focus (Phase 6); never let either client cache a stale value across a demo run |
| 11 | A judge inspects the code and finds what looks like real surveillance logic | There is none — confirm before demo day that no Notification Listener or location module exists anywhere in `repute-worker`; say plainly that capture is simulated if asked |
| 12 | Judges ask "is this data real?" | `DATA_METHODOLOGY.md` ready, plus the visible synthetic-data stamp on both surfaces already answers it before it's asked |
| 13 | Laptop battery dies mid-demo | Confirm charger + venue power access the night before; stay plugged in for the actual slot |
| 14 | Phone battery dies mid-demo | Charge it fully the morning of; bring a power bank as backup, separate from the laptop charger |
| 15 | Git commit accidentally includes `.env`/`.env.local` with the NIM key | `.gitignore` covers both files from the very first commit in *each* repo — check both, not just one |
| 16 | Long Antigravity sessions cause Gemini to lose track of which repo/phase it's in | Always state the repo name (`repute-backend` or `repute-worker`) and current phase explicitly at the start of every prompt — see Section 9's starting prompt for the pattern |
| 17 | Score formula looks arbitrary under judge questioning | Test against all seeded profiles (hero + 2–3 inconsistent ones) before demo day, not just the one polished profile |
| 18 | Team overclaims AA-rail certification when asked | Memorized line: "schema-compatible, not certified," used every time, by everyone presenting |
| 19 | Out of time, panic-cutting the wrong thing | Follow Section 8's exact cut order |
| 20 | Hash-chain verification has an off-by-one bug, reports "broken" on a clean chain | One explicit unit test on the verification function before building any UI around it |

---

## 8. IF YOU'RE RUNNING OUT OF TIME (cut in this order)

1. On-chain anchoring stretch goal (Phase 4) — local hash chain alone proves the concept.
2. Live NIM calls on stage — ship cached-only, mention the NIM integration verbally instead of demoing it live.
3. Physical-device-over-wifi networking mode — just use the emulator or USB mode and never attempt the wifi fallback live.
4. Institution panel visual polish — function over form on this one screen if forced to choose.
5. **Never cut:** the four-screen worker flow, the explainability factor list, the synthetic-data stamp, the `/demo-reset` route, or your rehearsed Section 5 networking mode.

---

## 9. STARTING PROMPT FOR GEMINI 3.5 FLASH (paste this verbatim to kick off Phase 0)

```
We're building Repute — a two-codebase product for an Indian gig-worker
trust/evidence hackathon project. Read this whole message before writing
any code.

PROJECT 1: repute-worker — an Expo (React Native) app, TypeScript,
expo-router for navigation, NativeWind for styling, Moti for animation.
Four screens only: Consent, Shadow Ledger, Reliability Score, Share.
This app calls an external API over HTTP — it has no database of its own
and no native device-capture code (no real Notification Listener, no real
GPS access — everything is synthetic data fetched from the backend).

PROJECT 2: repute-backend — a Next.js 14 App Router project, TypeScript,
Tailwind CSS, SQLite via better-sqlite3 (one file, repute.db). This
project does two jobs: it exposes all /api/* routes that BOTH the Expo
app and a web dashboard call, and it renders one web page — the
Institution Verify dashboard — in a dark "Audit Terminal" theme.

DESIGN SYSTEM (do not deviate — full spec is in Section 3 of
Repute_Master_Build_Plan_v2.md, but the essentials):
- Colors: paper #ECE6D6, ink #1B2A4A, stamp-red #A23B2E (use sparingly,
  max once per screen), verified-green #2F6F4F, warn-amber #B8862E,
  terminal (dark mode) #14110C with text #ECE6D6.
- Fonts: IBM Plex Mono for headlines and all data/timestamps/hashes,
  IBM Plex Sans for body copy. Bundle the actual font files — Expo can't
  load Google Fonts the same way a website can.
- 2px border radius everywhere, no drop shadows, 8px spacing scale.
- One signature element, "the Stamp" — a circular ink-stamp SVG, used
  only as a "CHAIN VERIFIED" mark on the Shadow Ledger screen and as a
  diagonal low-opacity "SYNTHETIC DATA" watermark on every screen
  showing mock data (both apps).

We are starting at PHASE 0. Your task right now, and only right now:
1. Scaffold repute-backend with create-next-app (TypeScript, Tailwind,
   App Router) and repute-worker with create-expo-app (TypeScript
   template), as two separate folders.
2. Install react-native-svg, expo-font, and expo-router into
   repute-worker using `npx expo install`, NOT plain npm install — these
   have native code and Expo pins compatible versions per SDK.
3. Install nativewind, moti, and react-native-reanimated into
   repute-worker.
4. Create repute-backend/.env.local with a placeholder NVIDIA_NIM_API_KEY
   line and confirm .gitignore covers it before any git init/commit.
5. Create repute-worker/.env with
   EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000 (Android emulator
   default for now).
6. Create the two token files exactly as specified: CSS variables in
   repute-backend/app/globals.css, and an equivalent TypeScript colors
   object in repute-worker/tokens.ts. Wire both into their respective
   Tailwind/NativeWind configs.

Do not write any screen UI yet. Confirm each of the 6 steps above is
done and both projects run (next dev for the backend, expo start for
the worker app) before we move to Phase 1. If you hit a version conflict
or an unfamiliar error on any native package, stop and report it rather
than working around it with a different package.
```
