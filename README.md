# more2day

Live app: https://more2day.vercel.app/

A responsive, offline-capable Progressive Web App (PWA) designed to help daily earners consistently hit a set daily minimum across **6 workdays a week** (default **\$300/day → \$1,800/week**) and track every unmade daily balance in weekly and monthly reports.

## Key Features

- **Daily Minimum & Flexible 6-Day Week**: Default \$300/day × 6 workdays (\$1,800/week), with 1 flexible rest day per week (default Sunday, movable per week) plus optional **Sick / Holiday** excused days off.
- **Dual Balance Tracking**:
  - **Unmade Daily Balances (Strict Shortfall)**: Exact dollars missed on past workdays under your daily minimum — never cancelled out by extra earnings on other days.
  - **Net Balance (Surplus Offset)**: Extra earnings above the daily minimum (plus any rest-day bonus income) minus missed balances, plus an **All-Time Carryover Balance** in the Monthly Report.
- **Dynamic Weekly Recovery Pace**: Automatically computes the daily average needed across remaining workdays to still hit your weekly goal.
- **Effortless Daily Logging**:
  - 30-second first-run setup card
  - 1-tap source tags (`Client`, `Gig / App`, `Cash`, `Card`, `Tips`, `Sales`) + Income by Source breakdown in reports
  - Quick-add presets + Finish Day button
  - Inline entry editing + floating **Undo** toast
  - **Yesterday Check-In Nudge** to prevent forgotten days from creating false shortfalls
  - Rest-day-safe workday streak counter & automatic midnight date rollover
- **Protected Target History**: Changing your daily minimum in Settings applies from today forward so past weekly and monthly reports stay accurate.
- **Weekly & Monthly Reports**: Interactive charts, color-coded monthly calendar, unmade balances ledger, 1-tap **Copy Summary**, **CSV export**, and **Print / PDF**.
- **Light & Dark Themes + PWA Support**: Instant Light/Dark toggle, responsive mobile/tablet/desktop layouts, offline service worker, PNG home-screen icons, and local JSON backup/restore.

## Local Development

```bash
npm install
npm run dev
```

Open http://127.0.0.1:5173/.

## Scripts

- `npm run dev` — Start local Vite development server
- `npm test` — Run Vitest calculator unit tests
- `npm run build` — Type-check (`tsc -b`) and build production PWA bundle into `dist/`
- `npm run preview` — Preview production build locally

## Storage & Deployment

All data is currently stored privately in the browser (`localStorage`) with JSON export/import in **Settings**. Because the app builds to static files in `dist/`, it can be deployed directly to any HTTPS static host (Firebase Hosting, Vercel, Netlify, or Cloudflare Pages) for one-tap mobile PWA installation.
