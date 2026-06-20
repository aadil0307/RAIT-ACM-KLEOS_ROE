# REPUTE — Master Build Plan v3
### D6-PS1 · Worker Mobile App (Expo) + Institution Web Dashboard (Next.js) + Shared Backend
### Pivot: Bank-statement evidence (not notifications) · Full account/auth system · Sophisticated extraction engine

---

## 0. What changed since v2, and why this version exists

| Area | v2 (locked earlier) | v3 (this document) |
|---|---|---|
| Primary evidence source | Phone notifications + OCR'd screenshots | **Bank statements (PDF/CSV/AA-JSON)**, text-extracted, no OCR on the happy path |
| Notifications/SMS | Core ingestion method | Optional, explicit-consent-only enrichment layer (off by default) |
| User accounts | Not designed — implicit single demo user | **Full signup/login/profile system**, both worker and institution side |
| Mobile animation library | Framer Motion (assumed single Next.js app) | **Moti** (Reanimated-based, Framer-Motion-style API) — Framer Motion cannot run in React Native |
| Screens | 5 Stitch screens, fully designed | Same 5 screens reused/modified + **6 new screens** not yet designed |
| Risk register | 20 items, single-codebase assumptions | Expanded to cover auth, multi-bank parsing chaos, fraud false positives, mobile↔backend split |

Everything below assumes this is the **only document you read at 3am**. If something isn't in here, treat it as out of scope, not as "figure it out later."

---

## 1. Core Thesis (one paragraph, memorize this for judges)

Repute converts a gig worker's own bank statement into a portable, explainable trust profile. We don't fabricate a credit score or claim regulatory status — we extract real cash-flow patterns (tenure, stability, consistency, growth, diversity), score them transparently, hash them into a tamper-evident ledger, and let the worker choose who to share that profile with. The system is built to degrade honestly: every number on screen can be traced back to a specific transaction or explicitly marked as low-confidence/synthetic.

**Say "Reliability Score," never "credit score."** The moment a judge hears "credit score" they'll ask about RBI/NBFC licensing, credit bureau regulations (CIC Act), and you'll be defending a claim you never needed to make. "Reliability Score" is a private, explainable metric you invented — defensible. "Credit score" is a regulated term — not defensible in a 36-hour build.

---

## 2. Scope Lock — read this before adding anything new

**In scope:**
- Worker: signup/login, profile, upload bank statement(s), view Shadow Ledger, view Reliability Score, share with an institution
- Institution: login (pre-seeded demo accounts only, no institution signup flow), view shared-profile queue, view audit terminal, approve/decline
- Backend: statement parsing, evidence extraction, signal computation, scoring, HMAC ledger, share-token issuance
- NVIDIA NIM: ambiguous-transaction classification only

**Explicitly out of scope (say this proactively if asked, don't let a judge discover the gap):**
- Real SMS/OTP delivery (mocked — see §6.3)
- Real KYC/Aadhaar/PAN verification (collecting these raises DPDP-Act sensitive-data handling obligations you cannot satisfy in 36 hours — don't touch them)
- Real bank API integration / live Account Aggregator consent flow (simulate the AA *shape*, not the live rails)
- Multi-tenant institution accounts, institution signup, password reset
- Push notifications, offline sync, multi-device session handling

If you find yourself building any "out of scope" item past the halfway mark of your remaining time, that's the clearest possible sign you're about to run out of runway. Stop and re-read §16 (cut-list).

---

## 3. System Architecture

```
┌─────────────────────────┐         ┌──────────────────────────────┐
│   WORKER MOBILE APP      │  HTTPS  │   SHARED BACKEND (Next.js)    │
│   Expo (React Native)    │────────▶│   /api/* route handlers       │
│   - Auth screens         │◀────────│   - Statement parser           │
│   - Profile              │         │   - Evidence/signal engine     │
│   - Upload statement     │         │   - NVIDIA NIM client           │
│   - Shadow Ledger        │         │   - HMAC ledger                │
│   - Reliability Score    │         │   - Score engine                │
│   - Share                │         │   - SQLite (better-sqlite3)     │
└─────────────────────────┘         │                                │
                                      │   INSTITUTION WEB DASHBOARD    │
┌─────────────────────────┐  HTTPS  │   Next.js pages (same project) │
│  INSTITUTION (browser)   │────────▶│   - Demo-seeded login          │
│   - Login                │◀────────│   - Queue / Audit Terminal     │
│   - Queue                │         │   - Approve / Decline           │
│   - Verify detail        │         └──────────────────────────────┘
└─────────────────────────┘
```

**Why one Next.js project for both backend + institution dashboard:** the institution dashboard is just more pages in the same Next.js app that already hosts your API routes. Zero extra deployment surface, zero CORS complexity for that half. The Expo app is the only thing that's a genuinely separate codebase, and it talks to the Next.js app purely over HTTP, exactly like any third-party client would.

**Data flow, end to end:**
```
Worker uploads PDF
  → Backend stores file, computes SHA-256, saves bank_statements row (status: processing)
  → Text extraction (pdf-parse) → raw lines
  → Bank-format normalizer → NormalizedTransaction[]
  → Platform fingerprint regex pass → tags ~80% of rows
  → Remaining ambiguous rows → NVIDIA NIM classification (batched)
  → Evidence rows written
  → Fraud detection pass runs across all evidence for this user
  → Economic signal engine computes 6 signals
  → Trust score engine combines signals + fraud penalties → score + factor breakdown
  → HMAC ledger entry appended (chains to previous entry)
  → Statement status → "ready"
  → Worker app polls /api/statements/:id/status, flips to ledger/score view
```

---

## 4. Tech Stack — Final Lock Table

| Layer | Choice | Why locked |
|---|---|---|
| Worker app | Expo (React Native, managed workflow) | Already decided — fastest path to a demoable build, Expo Go for live device demo |
| Mobile styling | **NativeWind** | Lets you port Tailwind-class-based Stitch HTML fairly directly (see §5.4) instead of hand-translating every style |
| Mobile animation | **Moti** (`moti`, wraps `react-native-reanimated`) | Framer-Motion-style API, actually runs on RN. Framer Motion itself does not. |
| Mobile fonts | `expo-font` + `@expo-google-fonts/ibm-plex-mono`, `@expo-google-fonts/ibm-plex-sans` | Matches the locked design tokens exactly |
| Mobile icons/stamp graphic | `react-native-svg` | Needed to render the circular ink-stamp as actual SVG, not an image asset |
| Institution dashboard + backend | Next.js (App Router or Pages Router — Pages Router if anyone on the team is less experienced, it's simpler to reason about under time pressure) | One project, two jobs (pages + API routes) |
| Web styling | Tailwind CSS | Direct port from Stitch HTML, no translation needed |
| Web animation | Framer Motion | Fine here — this is real web |
| Database | SQLite via `better-sqlite3` (synchronous, no async driver overhead, no Docker) | Same reasoning as v2: zero infra setup, file-based, trivial to back up (copy the `.db` file) |
| PDF text extraction | `pdf-parse` (Node) | No OCR on the happy path — see §7 |
| OCR fallback (scanned PDFs only) | `tesseract.js` | Only invoked if `pdf-parse` returns near-empty text — explicit fallback, not the default path |
| AI provider | **NVIDIA NIM** (build.nvidia.com), backend-only, key never reaches the Expo app | Used narrowly — ambiguous transaction classification only, see §8 |
| Auth | Custom — phone number + mocked OTP, JWT session token | See §6 |
| File storage | Local disk (`/uploads`), filename = statement UUID, never the original filename (avoid leaking PII in filenames/logs) | Simplicity + one less risk surface |

---

## 5. Screen Inventory & Design-System Reconciliation

### 5.1 Existing 5 Stitch screens — status after this pivot

| # | Screen | Status | Required changes |
|---|---|---|---|
| 1 | Consent | **Rewrite copy + toggles** | Old: 3 notification-permission toggles. New: one primary "Bank statement upload" explainer (not a toggle — it's the core mechanism) + two genuinely optional toggles for SMS/notification enrichment, both **default OFF**, each with a one-line plain-English reason. Visual system (ledger paper, IBM Plex, 2px corners) unchanged. |
| 2 | Shadow Ledger | **Minor copy change only** | Row source description changes from "notification event" to "bank transaction" (e.g. "₹287 payout — Swiggy, detected from HDFC statement"). The "CHAIN VERIFIED" stamp behavior is unchanged — it still stamps once the HMAC chain validates. |
| 3 | Reliability Score | **Factor list content changes, layout unchanged** | Factors now map 1:1 to the 6 economic signals + fraud penalties (§9), not notification-derived heuristics. Same +/- itemized receipt format. |
| 4 | Share | **Unchanged** | Four institution cards, transparent field preview — still correct as designed. |
| 5 | Institution Verify (Audit Terminal) | **Add one row type** | Add a fraud-flag row style to the audit-trail log (amber, distinct from normal verification rows) so fraud signals are visible to the institution, not just baked silently into the score. |

### 5.2 New screens needed — not yet built in Stitch

These didn't exist in the original 5-screen flow because that flow had no concept of an account. Build these using the **exact same design tokens** (colors, IBM Plex Mono/Sans, 2px radius, no shadows, 8px grid) so they don't look bolted-on.

| # | Screen | Mode | Spec |
|---|---|---|---|
| A | Splash / Welcome | Worker, light | Wordmark "Repute" in IBM Plex Mono 700, one line of positioning copy, single button "Get started," secondary link "I already have an account." |
| B | Signup | Worker, light | Single field: phone number (10-digit, India-only validation). Button: "Send code." No password field — phone + OTP is the whole auth model. |
| C | OTP Verify | Worker, light | 6-digit code input, auto-advance per digit. Resend link disabled for 30s with visible countdown (real UX, even if backend mocks the send). Error state: red hairline under the input + "Incorrect code" in stamp-red, never a modal/alert. |
| D | Profile Setup | Worker, light | Name (text), platforms worked on (multi-select chips pulled from the platform fingerprint library — Swiggy/Zomato/Uber/Rapido/Blinkit/Other), profile photo (optional, skippable — do not make this required, it adds zero functional value and one more failure point). Button: "Continue to upload." |
| E | Login | Worker, light | Same phone+OTP pattern as signup, reuses screens B/C with a flag distinguishing new vs returning user. |
| F | Bank Statement Upload | Worker, light | File picker (PDF only, max size stated explicitly, e.g. "up to 10MB"), short help text: "We read the transaction list only. We never store your statement after processing — only the extracted ledger." (only say this if it's actually true in your implementation — see §13 retention note). Progress bar once uploading. |
| G | Extraction Processing | Worker, light | This is your **second Moti animation slot**. A single animated status line that steps through real states: "Reading statement…" → "Matching known platforms…" → "Building your ledger…" → "Done." Each state should reflect an actual backend status value, not a fake timer — see §7.6 for why fake progress bars are a liability, not a nicety. |
| H | Institution Login | Institution, dark | Plain phone/email + password fields (institutions get a real password, not OTP — pre-seeded demo accounts, no signup flow). |
| I | Institution Queue | Institution, dark | List of shared profiles awaiting review — worker name (or anonymized ID, your call), score, share date, status (pending/approved/declined). Tapping a row opens screen 5 (Audit Terminal). |

**Net new screens to design: 6 (A, B/C combined pattern, D, F, G, H, I — B and C share one visual pattern so treat them as one design task).**

### 5.3 Final screen order (the actual user journey)

```
WORKER:
Splash → Signup (phone) → OTP → Profile Setup → Consent →
Bank Statement Upload → Extraction Processing →
Shadow Ledger → Reliability Score → Share

Returning worker: Splash → Login (phone) → OTP → straight to Shadow Ledger

INSTITUTION:
Institution Login → Queue → Audit Terminal (per profile) → Approve/Decline
```

### 5.4 Porting Stitch output correctly — read this before you start wiring

This is the single biggest practical gap in the v2 plan, and it's worth being blunt about: **Stitch exports HTML/CSS. React Native does not run HTML/CSS.** Two different porting paths depending on surface:

- **Institution web dashboard (Next.js):** direct port. `<div>` → `<div>` (it's already React-compatible JSX with minor tweaks), Tailwind classes copy across almost verbatim. Low risk.
- **Worker mobile app (Expo):** structural rewrite required, every time, no exceptions:
  - `<div>` → `<View>`
  - `<span>`/`<p>`/`<h1>` → `<Text>` (and **only** `<Text>` — RN throws if you put raw text inside a `<View>`)
  - `<img>` → `<Image>` (different prop shape: `source={{uri: ...}}`, not `src`)
  - `<button>` → `<Pressable>` (no native `<button>` in RN)
  - CSS gradients/box-shadows mostly don't exist in RN — your "no drop shadows" rule actually helps you here, you dodged this problem by design
  - If Stitch's exported HTML used Tailwind utility classes, **NativeWind lets most class names port unchanged** — this is the entire reason NativeWind was chosen over plain RN StyleSheet. Confirm this works on your actual exported markup in the first hour of Phase 2, don't assume it.

---

## 6. User Onboarding & Account System

### 6.1 Data model

```ts
interface User {
  id: string;            // uuid
  phone: string;         // unique, +91 normalized
  name: string;
  platforms: string[];   // subset of platform fingerprint keys, e.g. ["SWIGGY","UBER"]
  photo_url?: string;
  created_at: string;
}

interface Session {
  token: string;         // JWT, 7-day expiry for demo convenience
  user_id: string;
  issued_at: string;
}

interface Institution {
  id: string;
  type: "bank" | "nbfc" | "landlord" | "insurer";
  name: string;
  password_hash: string; // bcrypt, demo-seeded at boot, not user-creatable
}
```

### 6.2 Signup/login flow (worker)

1. Phone number submitted → backend checks `users` table
   - Exists → treat as login, issue OTP for that number
   - Doesn't exist → create a `pending_user` row (not a full `User` yet — avoids half-created accounts if OTP is never completed), issue OTP
2. OTP submitted → backend validates → on success, promote `pending_user` to `User` (or fetch existing `User`), issue JWT, return it
3. App stores JWT (Expo SecureStore, **not** AsyncStorage — SecureStore is encrypted at rest, AsyncStorage is plain text on disk)
4. Every subsequent API call sends `Authorization: Bearer <jwt>`

### 6.3 OTP — mocked, and say so out loud in your pitch if asked

**Decision:** OTP is generated server-side and logged to the backend console / returned in the API response **only when `NODE_ENV !== "production"`**. No real SMS gateway integration. This is a deliberate reliability choice, not laziness — a real SMS API is an external dependency with its own rate limits, cost, delivery delay, and carrier filtering quirks, all of which are uncontrollable failure modes on a stage with venue wifi. If a judge asks: "OTP delivery is mocked for the demo; production would integrate an SMS gateway like MSG91 or a real Account-Aggregator-grade verification flow — we prioritized engineering effort on the extraction engine instead." That's a confident, correct answer.

**Demo-mode UX:** show the OTP on screen via a small dev banner ("Demo OTP: 482913") rather than expecting judges to find it in a terminal log. Strip this banner before final submission video if a judge build is meant to look production-like — your call, but don't forget it's there.

### 6.4 Profile setup

Minimal by design: name, phone (already captured), platforms worked on, optional photo. **Do not add DOB, address, Aadhaar, PAN, or any government ID field.** There is no functional use for them anywhere downstream in scoring, and collecting them turns this from "synthetic demo" into "we are holding real sensitive PII we now have to protect" — a self-inflicted compliance risk for zero product value.

### 6.5 Institution accounts

No signup flow. Seed exactly 4 accounts at backend boot (a `seed.ts` script that runs once, idempotently — checks if rows exist before inserting):

```
bank@repute.demo      / demo1234   (type: bank)
nbfc@repute.demo       / demo1234   (type: nbfc)
landlord@repute.demo   / demo1234   (type: landlord)
insurer@repute.demo    / demo1234   (type: insurer)
```

Write these credentials on a sticky note near your laptop on demo day. Seriously — "what's the institution login" is exactly the kind of thing that gets forgotten under stage pressure.

---

## 7. Repute Evidence Extraction Engine (REE) — full design

### 7.1 Input layer — priority order

```
Account Aggregator JSON  (best — already structured, never built for this hackathon, but design for it anyway)
  > CSV export            (clean, structured, easy)
  > Text-layer PDF         (good — this is your actual primary path)
  > Scanned/image PDF      (fallback only, OCR path, flagged low-confidence)
```

For the hackathon, **build and demo the PDF path**. CSV support is a 30-minute add-on if time allows (same normalizer, different parser front-end) — not core.

### 7.2 Stage 1 — Statement Normalization

```ts
interface NormalizedTransaction {
  date: string;        // ISO 8601, after parsing whatever format the bank used
  description: string; // raw line, uppercased, whitespace-collapsed
  amount: number;       // always positive
  type: "credit" | "debit";
  balance?: number;
  source_line: string;  // original raw line, kept for audit/debug
}
```

**The hard part isn't extracting text — it's that every Indian bank formats statements differently.** Build a generic line-pattern parser first (looks for a date-like token, then numeric tokens, then assigns the rightmost or second-rightmost number as balance if present), then layer bank-specific regex overrides only for the 2-3 bank formats you actually test with (pick HDFC, SBI, and one other — these cover most synthetic-demo plausibility). If a statement doesn't match any known pattern confidently, **mark it `parse_status: "needs_review"` and show that to the user honestly** rather than silently producing wrong numbers. A visibly honest "we couldn't fully parse this" beats a confidently wrong score every time a judge does pull up a real statement.

### 7.3 Stage 2 — Gig Income Detection (regex first, NIM second)

```ts
// Tier 1: deterministic, instant, free
const PLATFORM_FINGERPRINTS: Record<string, string[]> = {
  SWIGGY:  ["SWIGGY", "BUNDL TECHNOLOGIES", "SWIGGY PAYOUT"],
  ZOMATO:  ["ZOMATO", "ETERNAL LTD", "ZOMATO LTD"],
  UBER:    ["UBER INDIA", "UBER PAYMENT"],
  RAPIDO:  ["RAPIDO", "ROPPEN TRANSPORTATION"],
  BLINKIT: ["BLINKIT", "GROFERS INDIA"],
  OLA:     ["OLA", "ANI TECHNOLOGIES"],
};

function fingerprintMatch(description: string): string | null {
  for (const [platform, patterns] of Object.entries(PLATFORM_FINGERPRINTS)) {
    if (patterns.some(p => description.includes(p))) return platform;
  }
  return null;
}
```

Only transactions where `fingerprintMatch` returns `null` AND the transaction is a credit (gig payouts are always credits — never run classification on debits, that's wasted calls) go to Tier 2.

### 7.4 Stage 3 — NVIDIA NIM classification (Tier 2, ambiguous only)

```ts
const prompt = `Classify this single bank transaction description.
Respond with ONLY a JSON object, no other text.

Transaction: "${description}"

{"is_gig_income": boolean, "platform": string|null, "confidence": number (0-100), "reason": string}`;
```

**Batch, don't loop one-at-a-time.** If 40 transactions are ambiguous, send them as a single prompt asking for a JSON array back, not 40 separate API calls — this is both faster and far less likely to hit a rate limit mid-demo.

**Model selection:** do not hardcode a model string into the codebase from memory. NVIDIA's NIM catalog naming shifts. On the morning you actually build this, hit `https://build.nvidia.com` (or the models list endpoint), confirm the live model identifier in the Nemotron family, and put it in an environment variable — never inline in code, so a model deprecation mid-event is a one-line `.env` fix, not a redeploy.

### 7.5 Stage 4-7 — Evidence, Signals, Confidence, Explainability

```ts
interface Evidence {
  id: string;
  user_id: string;
  transaction_id: string;
  platform: string;
  amount: number;
  date: string;
  confidence: number;             // 0-100
  classification_source: "regex" | "nim" | "manual";
}

interface EconomicSignals {
  tenure_months: number;          // months between first and last gig credit
  income_stability: number;       // 0-100, derived from inverse coefficient of variation
  consistency_score: number;      // (months with ≥1 gig credit) / (total months) * 100
  major_gaps: number;             // count of gaps > 30 days between consecutive gig credits
  growth_trend: "positive" | "flat" | "negative"; // quarter-over-quarter
  income_sources: number;         // distinct platforms detected
}
```

**Explainability output** (this is literally what populates the Reliability Score screen's factor list):

```json
[
  {"label": "Active for 31 months", "points": 12, "sign": "positive"},
  {"label": "Consistent monthly earnings (low variance)", "points": 9, "sign": "positive"},
  {"label": "3 income sources detected (Swiggy, Uber, Rapido)", "points": 6, "sign": "positive"},
  {"label": "One gap longer than 30 days (Feb 2025)", "points": -8, "sign": "negative"},
  {"label": "2 transactions classified with confidence below 70%", "points": -3, "sign": "negative"}
]
```

Every factor must point back to traceable underlying data. If a judge asks "why is this -8," the answer should be a specific date range, never "the model decided."

### 7.6 Stage 8 — Fraud Detection Layer

| Check | Logic | Flags |
|---|---|---|
| Salary masquerade | Same payer description, same amount (±2%), same day-of-month, recurring ≥3 times | "Pattern resembles fixed salary, not variable gig income" |
| Synthetic/duplicate | >5 transactions with identical amount + identical description + dates <48h apart | "Possible duplicate or fabricated entries" |
| Circular transfer | A credit and a debit of equal amount on the same day, repeating | "Possible wash transaction, excluded from scoring" |
| Statement tamper | Re-hash uploaded file at read-time, compare to hash stored at upload-time | "File hash mismatch — statement may have been modified post-upload" |

Each flag is a `fraud_flags` row, surfaced on the Institution Audit Terminal as its own row type (§5.1, item 5) — **never silently subtracted from the score with no visible trace.** A score that drops without an explanit line is the one thing that will make a judge stop trusting your "explainable" claim.

### 7.7 Why fake progress bars are a real risk, not a nitpick

If Screen G (Extraction Processing) shows a progress bar driven by a `setTimeout` instead of actual backend state, then the moment your real pipeline is slower than your fake timer (a longer statement, a cold NIM call, a flaky network), the UI will say "Done" before the data exists — and the next screen will render empty or stale. Wire the processing screen to **poll real status** (`GET /api/statements/:id/status` returning `processing | needs_review | ready | failed`), not to a hardcoded duration.

---

## 8. NVIDIA NIM Integration — operational details

- **Where:** server-side only, inside the Next.js API routes. Key lives in `.env.local`, never shipped to the Expo bundle, never logged.
- **What it's used for:** ambiguous transaction classification (§7.4) only. Not used for scoring, not used for UI copy generation, not used for anything user-facing in real time during the demo unless you've tested it works offline-safe.
- **Failure mode you must handle:** NIM is down, rate-limited, or the model name changed overnight. **Graceful degradation:** any transaction that would've gone to NIM and gets no response within a timeout (set this explicitly, e.g. 8 seconds) is marked `classification_source: "unclassified"`, `confidence: 40`, excluded from positive scoring factors but not from the ledger. The system must produce a complete, demoable result **even with NIM fully unreachable.** Test this specific path — kill your network to NIM on purpose once before demo day and confirm nothing crashes.

---

## 9. Trust / Reliability Score Engine

```
base_score = weighted_sum(
  tenure_months        × 0.20,
  income_stability      × 0.25,
  consistency_score      × 0.25,
  income_sources (capped)× 0.15,
  growth_trend_bonus      × 0.15
)
final_score = clamp(base_score − fraud_penalty_total, 0, 100)
```

Exact weights are a pitch decision, not an engineering one — defend whichever split you pick by saying "lenders weight cash-flow consistency and stability highest; that's reflected in the formula," and be ready to show the formula, not just the number.

---

## 10. Sharing Flow

1. Worker selects institution type → backend creates a `shares` row with a random `share_token`, snapshotting score + selected fields at that moment (don't make shares "live" — a share should represent a point-in-time profile, which is also a more legally sane design)
2. Institution dashboard fetches by token from the Queue
3. Institution action (approve/decline) writes an `institution_actions` row and appends to the HMAC ledger as a new event — this is what makes the Audit Terminal's trail genuinely append-only and demonstrable, not just decorative

---

## 11. Database Schema (complete)

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY, phone TEXT UNIQUE, name TEXT,
  platforms TEXT, -- JSON array
  photo_url TEXT, created_at TEXT
);

CREATE TABLE pending_users (
  phone TEXT PRIMARY KEY, otp_code TEXT, otp_expires_at TEXT
);

CREATE TABLE institutions (
  id TEXT PRIMARY KEY, type TEXT, name TEXT, password_hash TEXT
);

CREATE TABLE bank_statements (
  id TEXT PRIMARY KEY, user_id TEXT, file_hash TEXT, bank_name TEXT,
  period_start TEXT, period_end TEXT, parse_status TEXT, -- processing|needs_review|ready|failed
  parse_confidence INTEGER, uploaded_at TEXT
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY, statement_id TEXT, date TEXT, description_raw TEXT,
  amount REAL, type TEXT, balance REAL,
  platform_detected TEXT, confidence INTEGER, is_gig_income INTEGER,
  classification_source TEXT
);

CREATE TABLE evidence (
  id TEXT PRIMARY KEY, user_id TEXT, transaction_id TEXT,
  evidence_type TEXT, platform TEXT, amount REAL, date TEXT, confidence INTEGER
);

CREATE TABLE signals (
  user_id TEXT PRIMARY KEY, tenure_months INTEGER, income_stability INTEGER,
  consistency_score INTEGER, major_gaps INTEGER, growth_trend TEXT,
  income_sources INTEGER, computed_at TEXT
);

CREATE TABLE fraud_flags (
  id TEXT PRIMARY KEY, user_id TEXT, flag_type TEXT, severity TEXT,
  details TEXT, created_at TEXT
);

CREATE TABLE ledger_entries (
  id TEXT PRIMARY KEY, user_id TEXT, prev_hash TEXT, entry_hash TEXT,
  payload TEXT, created_at TEXT
);

CREATE TABLE trust_scores (
  user_id TEXT, score INTEGER, factors_json TEXT, computed_at TEXT
);

CREATE TABLE shares (
  id TEXT PRIMARY KEY, user_id TEXT, institution_type TEXT,
  shared_fields_json TEXT, share_token TEXT UNIQUE, status TEXT, created_at TEXT
);

CREATE TABLE institution_actions (
  id TEXT PRIMARY KEY, share_id TEXT, institution_id TEXT,
  action TEXT, notes TEXT, created_at TEXT
);
```

---

## 12. API Contract Reference

```
POST  /api/auth/signup            { phone }                  → { otp_sent: true }
POST  /api/auth/otp/verify        { phone, code }             → { token, is_new_user }
GET   /api/profile                                            → { user }
PUT   /api/profile                { name, platforms, photo }  → { user }

POST  /api/statements/upload      multipart PDF                → { statement_id }
GET   /api/statements/:id/status                              → { parse_status, parse_confidence }

GET   /api/users/me/ledger                                    → { entries[] }
GET   /api/users/me/signals                                   → { signals }
GET   /api/users/me/score                                     → { score, factors[] }

POST  /api/shares                  { institution_type }        → { share_token }

POST  /api/institution/login       { email, password }         → { token, institution }
GET   /api/institution/queue                                   → { shares[] }
GET   /api/institution/shares/:token                           → { profile, audit_trail[] }
POST  /api/institution/shares/:id/action  { action, notes }     → { ok: true }
```

---

## 13. Phase-Wise Build Plan

*Assumption flagged: budgeted as a ~36-hour hackathon format (standard for problem-statement-numbered events like this one). If your actual remaining time differs, scale the percentages, not the order — the sequence matters more than the clock.*

| Phase | % of remaining time | Deliverable | Definition of done |
|---|---|---|---|
| 0 — Scaffolding | 8% | Expo app boots, Next.js app boots, SQLite schema created, seed script runs | Both apps run side by side on your laptop, empty screens, no crash |
| 1 — Auth + Profile | 12% | Signup/OTP/Login/Profile screens wired to real endpoints | A real phone number can create an account and see a profile screen with their name on it |
| 2 — Design port | 12% | Stitch screens A-I ported (web: direct, mobile: NativeWind+View/Text) | Every screen renders pixel-close to the Stitch export on actual device/emulator |
| 3 — Extraction engine core | 20% | PDF upload → normalizer → fingerprint regex → evidence rows | 3 synthetic statements of different "banks" parse into evidence with >90% of expected transactions tagged |
| 4 — NIM + fraud + signals + score | 15% | Ambiguous classification, fraud flags, 6 signals, score formula | Score + factor breakdown renders correctly end-to-end for all 3 test statements, including one that should trigger a fraud flag |
| 5 — Ledger + Share + Institution dashboard | 15% | HMAC chain, share flow, institution login/queue/audit terminal | Full loop: worker uploads → score appears → shares with "Bank" → institution logs in → sees it in queue → approves → ledger shows the approval event |
| 6 — Hardening | 10% | Run through §15 risk register live, fix what breaks | Emulator+backend+Antigravity run together without choking; NIM-down path tested; statement that fails to parse shows an honest error, not a crash |
| 7 — Demo polish | 8% | Pitch script rehearsed against the real build, not slides | Two people can each independently run the full demo loop without the other coaching them |

---

## 14. Risk Register — assume every one of these happens

| # | Risk | Mitigation |
|---|---|---|
| 1 | Emulator + backend + Antigravity together exceed laptop RAM (8GB, no dGPU) | Test this combination in hour 1 of Phase 0, not the morning of. Fallback: physical Android phone over USB + `adb reverse`. |
| 2 | Native Expo package conflicts mid-build | Gemini is instructed to stop and report, not silently patch, on any native module error |
| 3 | Stitch's Tailwind classes don't map cleanly into NativeWind | Confirm on one real screen in the first hour of Phase 2 before committing the whole porting plan to it |
| 4 | A real (or synthetic) bank statement uses a layout your normalizer doesn't recognize | `parse_status: "needs_review"` is a real, shown-to-user state, not a crash — never silently produce a wrong number |
| 5 | Bank statement is a scanned image, not text-layer PDF | OCR fallback (tesseract.js) triggers automatically when extracted text is near-empty, explicitly flagged lower-confidence in UI |
| 6 | NVIDIA NIM model name in code is deprecated/renamed overnight | Model string lives in `.env`, verified live the morning you build Phase 4, never hardcoded from memory |
| 7 | NIM is rate-limited or down during the live demo | Hard timeout + graceful "unclassified, confidence 40" fallback — tested by deliberately blocking the NIM endpoint once before demo day |
| 8 | Fraud detection false-positives a legitimate worker (e.g. one client paying same amount monthly = flagged as "salary") | Flags are advisory, surfaced on the audit trail with a visible reason — never auto-zero the score, only ever a bounded penalty a human institution reviewer can see and override |
| 9 | HMAC chain breaks (a hash mismatch) because of a code bug, not real tampering | Add a startup self-check that walks the whole chain and logs the first broken link with its index — debuggable in seconds instead of a silent wrong "VERIFIED" stamp |
| 10 | SQLite file gets corrupted or wiped mid-event | `cp repute.db repute.db.bak` before every major milestone, not just once. This costs ten seconds. |
| 11 | OTP demo banner accidentally left visible / accidentally removed before a judge needs it | Decide your default state explicitly in Phase 7, don't leave it to whoever touched that file last |
| 12 | Judge hands you their own real bank statement live | Decide in advance whether you accept this. If yes, test against at least 2 real bank formats beforehand, not just your synthetic ones. If no, have a clean answer ready: "for the demo we use synthetic statements per the Simulation Clause; the parser does generalize, here's a second format to show that" |
| 13 | Team member who owns the backend is unavailable at a critical moment (bus factor) | At least one other person should be able to run `npm run dev`, re-seed the DB, and restart the Expo bundler from scratch, written down as exact commands somewhere both phones can see |
| 14 | Venue wifi fails, mobile device can't reach laptop backend | Plan A is same-device (emulator on the laptop running the backend — no network hop needed). This is why Plan A beats "phone on venue wifi" categorically. |
| 15 | Multi-statement upload creates duplicate transactions across overlapping date ranges | Dedup on `(date, amount, description)` triplet at insert time, not after scoring |
| 16 | Indian number formatting (commas, "Cr"/"Dr" suffixes, parentheses for negative) breaks numeric parsing | Normalize before parsing: strip commas, map "Cr" → credit / "Dr" → debit explicitly, treat parenthesized numbers as negative |
| 17 | A judge asks if this is a "credit score" or claims regulatory status | Scripted answer ready: "Reliability Score, not a credit score — we don't claim any regulatory status, this is an explainable input a lender could choose to use" |
| 18 | Score formula weights look arbitrary under questioning | Have the weighting rationale (§9) memorized, not just the formula |
| 19 | Demo runs over time and you're cut off mid-flow | Rehearse a version that can stop cleanly after Phase 5's loop (upload → score → share → institution approve) — that's the whole story, the rest is polish |
| 20 | Two laptops/phones get out of sync on which build is "the real one" right before judging | One single source of truth device for the live run, decided and labeled the night before — not decided in line waiting to present |
| 21 | Profile photo upload becomes a blocking bug nobody has time for | It's marked optional/skippable in §6.4 for exactly this reason — don't let it become required by accident in implementation |
| 22 | `.env` secrets (NIM key, JWT secret) get committed to a public repo before judging | `.gitignore` set up in Phase 0, before the first commit, not after |

---

## 15. Privacy & Compliance Notes

- All bank statement data in this build is **synthetic, generated for demonstration**, per the D6-PS1 Simulation Clause. Label this explicitly on-screen (the watermark element from the original design spec still applies).
- If you genuinely don't retain the original uploaded PDF after parsing (delete the file once `transactions` rows are written), you can truthfully say so in the consent copy (§5.2, Screen F) — don't put that claim in the UI unless your code actually does it.
- Never collect Aadhaar/PAN/DOB/address — there is no scoring use for them, and collecting real sensitive identifiers for a synthetic demo is a self-created liability with zero upside (§6.4).
- SMS/notification reading, if you build it at all, must be **off by default**, opt-in only, with the explanation visible at the moment of opt-in, not buried in a settings screen.

---

## 16. Cut-List (if you're running out of time, cut in this order)

1. Institution login (replace with a single hardcoded "Institution View" link, no auth) — saves real time, costs little story
2. CSV/AA-JSON input paths — keep PDF only
3. Fraud detection layer beyond statement-hash check — keep the hash check (cheap, high judge-visibility), drop salary-masquerade/circular-transfer detection if pressed
4. Profile photo upload — already optional, just don't build the upload UI at all
5. Multi-statement support — single statement per user is a complete demo
6. SMS/notification optional enrichment — it was always optional, cut it entirely without anyone noticing in the demo

**Never cut:** the HMAC ledger chain, the explainable factor breakdown, the honest "needs_review" parse state. These three are what make this submission different from "we called an LLM and showed a number" — they're your actual differentiation, not decoration.
