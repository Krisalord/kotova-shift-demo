# AGENTS.md — Kotova Shift Dispatch

## Project Context
- **Stack:** React, TypeScript (strict), Vite, Vitest.
- **Domain:** Same-day emergency home-cleaning dispatch in Helsinki/Espoo (Uusimaa).
- **Scope Rule:** Keep the app laser-focused on same-day emergency cover. Do NOT add multi-week calendars, shift CRUD modals, backend APIs, or external map/chart libraries.

## Code Style & Quality Rules
- **Minimal Comments:** Do not add comments explaining *what* the code does. Only add a brief comment when explaining a non-obvious business invariant or algorithmic tradeoff (*why*).
- **Pure Domain Logic:** All scheduling, constraint validation, scoring, key-detour math, and swap/batch solving MUST live in pure TypeScript functions outside React components. Never mutate state in place—return new objects/arrays.
- **Strict TypeScript:** No `any`, no `@ts-ignore`, no unsafe type assertions. Prefer discriminated unions and structured reason codes over raw English strings in domain logic.
- **Zero Unnecessary Dependencies:** Do not install new npm packages unless explicitly requested.

## Testing & Verification Rules
- **No Logic Changes Without Tests:** Every new domain rule, edge case, or bug fix MUST include Vitest unit tests.
- **Green Gate:** Before finishing any task, run `npm test` and `npm run build`. Both must pass with zero errors or TypeScript warnings. Never delete or weaken existing tests to make a build pass.

## UI & Design Rules
- **Design System:** Use the CSS custom properties in `src/index.css` (`#0f1115` canvas, `#171a21` surface, `#1f242d` elevated, `#2a303c` borders, `#1e3a8a` / `#3b82f6` Kotova blue). No hardcoded random hex values in components.
- **Tabular Numbers:** Use `font-variant-numeric: tabular-nums` (or monospace) for all shift times, scores, distances, and workload hours.
- **Mobile & Desktop:** Every new UI element must work cleanly at both desktop width and `375px` mobile width without text collisions or horizontal overflow.