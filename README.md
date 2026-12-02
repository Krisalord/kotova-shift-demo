# Kotova Dispatch — Sick-Leave Coverage & Shift Reassignment Demo

A browser-based operational dispatch prototype built for **Kotova** to automate last-minute sick-leave shift coverage, outbound SMS notifications, and daily supervisor reporting across residential cleaning operations in Helsinki and Espoo.

* **Live Demo:** *(Add your Vercel URL here after deploying)*
* **Credentials:** None required — opens directly into a pre-seeded supervisor workspace.

---

## Business Problem & Value

When a cleaner calls in sick early in the morning, supervisors typically scramble across spreadsheets, maps, and SMS threads to find a replacement who:
1. Has no overlapping shifts or impossible transit gaps between districts.
2. Matches customer constraints (e.g., pet allergies, car requirements).
3. Knows the customer's home, protecting **customer satisfaction** (*tyytyväiset asiakkaat*) while respecting **employee well-being** (*hyvinvoivat työntekijät*) through realistic travel buffers and a `7.5h` daily workload target.

This prototype turns that manual triage into a transparent, auditable workflow:
* Marking a cleaner sick flags active shifts as `NEEDS_COVER` while leaving already `COMPLETED` shifts locked for payroll and billing integrity.
* Eligible substitutes are ranked via a **Constraint-Based Weighted Scoring Engine** with transparent point breakdowns.
* Assigning a substitute generates structured SMS notifications with idempotency keys for both the cleaner and the customer, and updates a printable **Daily Shift Briefing & PDF** report.

---

## Quick Start (Local Development)

No database, Docker container, or `.env` configuration is required.

```bash
npm install
npm run dev
```

Run the unit test suite (Vitest):

```bash
npm test
```

Create a production build:

```bash
npm run build
```

---

## How the Scoring Engine Works

Candidate evaluation runs in two deterministic phases inside `src/features/reassignment/substituteEngine.ts`:

### 1. Hard Constraints (Binary Pass / Disqualify)
Any failure immediately disqualifies the candidate and surfaces the exact operational reason in the UI:
* **Availability:** Cleaner status must be `AVAILABLE`.
* **Customer Requirements:** Disqualifies cleaners with `hasPetAllergy` on homes with pets, or cleaners without a car on `requiresCar` shifts.
* **Time Overlap:** Rejects cleaners with an active shift overlapping the target window.
* **Transit Feasibility (Previous & Next Shift):** Checks travel time from the cleaner's preceding shift *and* to their following shift against available buffer gaps.

### 2. Soft Weighted Scoring (Eligible Candidates)
Eligible candidates start at a **50 pt** base score and accumulate transparent adjustments:
* **House Familiarity (`+15 pts` per prior visit, capped at `+30 pts`):** Rewards cleaners who have cleaned the exact home before, allowing a familiar cleaner 10–15 minutes away to outrank an unfamiliar cleaner in the same district.
* **Proximity from Previous Shift (`-10` to `+25 pts`):** Rewards short transit from the prior job (or `+25 pts` if it is their first shift of the day).
* **Proximity to Next Shift (`-10` to `+15 pts`):** Rewards smooth routing into their next scheduled job (or `+15 pts` if no shift follows).
* **Daily Workload Balance (`-10 pts`):** Soft penalty if accepting the shift pushes total daily work past `7.5h`.

---

## Key Capabilities & Domain Guardrails

* **Cascading Sick-Leave Handling:** Reassigning a shift updates `assignedCleanerId` while preserving `regularCleanerId`; if the substitute also calls in sick, covered shifts cleanly return to `NEEDS_COVER`.
* **Immutable Historical Records:** Completed shifts (`COMPLETED`) cannot be unassigned or deleted, protecting historical work logs and daily hours.
* **Idempotent Notification Payloads:** Outbound cleaner and customer notifications include deterministic `idempotencyKey` identifiers (`assign-{shiftId}-{cleanerId}-{recipient}`) and calm, non-alarmist customer copy.
* **Deterministic Daily Briefing & PDF Export:** Generates a structured supervisor summary directly from live state with native print-to-PDF support (`@media print`), intentionally avoiding unnecessary LLM wrappers or exposed frontend API keys for structured tabular data.
* **Intentional Scope Boundaries:** HR worker onboarding is kept out of scope so the interface stays focused on real-time morning dispatch triage.

---

## Architecture & Engineering Trade-offs

* **Feature-Based Structure:** Code is organized by domain capability (`src/features/schedule`, `src/features/reassignment`, `src/features/integrations`, `src/features/reporting`) with Vitest unit tests co-located next to pure business logic.
* **Integer Time Representation:** Shift start/end times are stored as minutes from midnight (`09:30` = `570`), avoiding timezone drift and keeping overlap and transit-gap calculations exact.
* **Isolated Sandbox via Repository Pattern:** State is persisted behind an async `ScheduleRepository` interface (`src/shared/scheduleRepository.ts`) backed by `localStorage`. Each reviewer gets an isolated sandbox that survives refreshes (with a one-click **Reset Demo Data** button), while keeping the domain and UI decoupled from storage so swapping in a PostgreSQL/REST backend requires changing a single adapter.
* **Deterministic District Travel Matrix:** Inter-district transit times (`src/shared/travelMatrix.ts`) use a static lookup table rather than live routing APIs to guarantee zero latency, offline determinism, and reliable unit tests.

---

## Engineering & AI Workflow

AI tooling was used to accelerate React and Tailwind UI scaffolding while domain modeling, constraint weights, edge-case resolution (cascading sick-leave reassignments, new-shift vs. cover notification copy, immutable completed shifts), and test assertions were designed, reviewed, and verified manually via TypeScript strict checks and Vitest unit tests.

---

## Production Next Steps

If evolving this prototype into Kotova's production ERP:
1. **PostgreSQL + REST API Adapter:** Implement `HttpScheduleRepository` against Kotova's backend database with optimistic concurrency locking so two dispatchers cannot assign the same uncovered shift simultaneously.
2. **Two-Way SMS Offer Flow:** Replace instant assignment with automated SMS offer broadcasts (`ACCEPTED` / `DECLINED` webhooks) backed by the generated idempotency keys.
3. **HSL Digitransit / Routing Integration:** Swap `getTravelTimeMinutes()` for real-time public transit and driving duration lookups cached per postal code pair.