# Kotova Dispatch

A same-day emergency shift dispatch tool for home-cleaning operations in Helsinki and Espoo. When a cleaner calls in sick, it finds valid replacements, checks key handoffs and travel gaps, and prepares the cleaner and customer SMS updates.

**Live Demo:** *https://kotova-shift-demo-five.vercel.app*

**Quick test (3 steps):**
1. Click **Mark Sick** on **Maria K.** to uncover her morning and afternoon shifts.
2. Inspect an uncovered shift with **Find Ranked Substitute** (like the 09:30 2-step swap or the 13:00 office key pickup), or click **Auto-Cover All** to review and apply the full plan.
3. Check the **Integration & SMS Log** at the bottom or open **Briefing & PDF** in the top bar. *(Optional: mark **Anna M.** sick too to trigger the automated same-day time-shift fallback.)*

## How it works

- **3-tier escalation solver:** Tries **Direct Cover** first, escalates to a **2-Step Chain Swap** (moving an available colleague and backfilling their slot) if everyone is busy, and falls back to the **next available same-day window** (in 15-minute steps up to 18:00) if no same-time cover exists.
- **Key-custody & detour math:** Tracks whether a key is at the customer's home, with a cleaner, or in the office safe. Office pickups—or spare keys held by a sick cleaner—add a 15-minute detour to the required travel buffer.
- **Hard constraints & scoring presets:** Enforces pet allergies, car requirements, overlapping shifts, transit buffers, and a 7.5-hour daily cap on swaps/time-shifts. Inside the assignment modals, you can switch between **Balanced**, **Fastest Arrival**, **Customer Continuity**, or custom weight sliders.
- **Human-in-the-loop confirmation:** **Auto-Cover All** shows the full proposed plan, key detours, and queued SMS count before anything is applied to the board.
- **Bilingual UI & simulated SMS log:** Supports full **EN / FI** translation, light/dark mode, and generates Cleaner and Customer SMS entries with deterministic idempotency keys.

## Scope & Tradeoffs

- **No multi-week calendar:** Sick-leave triage happens at 07:00 for that day's schedule. Keeping the view focused on today avoids calendar clutter and lets shift times stay as exact minutes from midnight.
- **Seeded browser state instead of a database:** The app starts with realistic Helsinki/Espoo seed data stored in `localStorage` behind a small repository interface, so reviewers can test everything immediately with zero setup and hit **Reset** anytime.
- **Static district travel matrix instead of a maps API:** Travel times between districts and the 15-minute office key detour live in a simple lookup table rather than an external routing API, which keeps the solver fast, offline-safe, and easy to unit-test.
- **Simulated SMS & print-to-PDF briefing:** Messages and daily briefings are built deterministically in the browser rather than calling paid SMS gateways or LLM endpoints.

## Run Locally

```bash
npm install
npm run dev
npm test
```
