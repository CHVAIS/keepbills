# KeepBills Implementation Plan

> **Goal:** Build an offline-first, Liquid Glass iOS PWA personal bookkeeping app (`KeepBills`) tailored for iPhone 13 Pro with 3-second calculator keypad entry, monthly budget tracking, monthly & annual analytics, local `IndexedDB` persistence, and JSON/CSV backup.

**Spec:** [2026-12-02-keepbills-design.md](../specs/2026-12-02-keepbills-design.md)

## Tasks

- [x] **Task 1: Project Scaffolding, Icons & PWA Config** — `package.json`, `tsconfig.json`, `vite.config.ts` (`base: './'`, `VitePWA`), `index.html`, `scripts/generate-icons.mjs`, and `npm install` with D-drive cache.
- [x] **Task 2: Domain Models, Money/Date Utils, Calculator & Analytics** — `src/types/models.ts`, `src/constants/defaultCategories.ts`, `src/lib/money.ts`, `src/lib/calculator.ts`, `src/lib/analytics.ts`, plus unit tests.
- [x] **Task 3: IndexedDB Storage & JSON/CSV Backup** — `src/lib/db.ts`, `src/lib/backup.ts`, plus `fake-indexeddb` integration tests.
- [x] **Task 4: Liquid Glass Theme, Store Hook & UI Components** — `src/index.css`, `src/hooks/useKeepBillsStore.ts`, `CategoryIcon.tsx`, `KeypadSheet.tsx`, `LedgerView.tsx`, `StatsView.tsx`, `SettingsSheet.tsx`, `BottomDock.tsx`, `App.tsx`, `main.tsx`.
- [x] **Task 5: Automated Tests, Production Build & Mobile `390×844` Browser Verification** — `npm test`, `npm run build`, `vite preview` + browser inspection across light/dark modes, and local `git commit` (no push).
