# more2day — User Guide & Documentation

**Live App:** [https://more2day.com/](https://more2day.com/)  
**In-App Guide:** [https://more2day.com/#guide](https://more2day.com/#guide)  
**Built for you · Win every day · Property of Odelabs LLC**

---

## 1. What Is more2day?

**more2day** is an offline-first daily income target and shortfall tracker built for anyone stacking a daily minimum across a day job, Uber/Lyft, delivery shifts, client work, tips, or side gigs (for example, `$300/day × 6 workdays = $1,800/week`).

Unlike basic expense or earnings logs, **more2day** tracks **both**:
1. Your **strict unmade daily balances** on missed days (never hidden by future good days), and
2. Your **net recovery balance** (how surpluses above your daily minimum pay back earlier shortfalls).

---

## 2. How Every Number & Card Works (Exact Formulas)

Suppose your plan is **`$300/day` × `6 workdays/week` (`$1,800/week`, Sunday off)**, today is **Tuesday**, you earned **`$125` on Monday**, and you have logged **`$30` so far today**:

| Metric / Card | Example Value | Exact Formula & Rule |
| :--- | :--- | :--- |
| **Today’s Mission** | `$270 left to win today` | `Today's Target − Today's Earned` (`$300 − $30`). Because today isn't over yet, this remainder is **not** counted as a missed shortfall. |
| **Week (`6d`)** | `$155 / $1,800` (`9%`) | `Total Earned This Week / Sum of Workday Targets This Week` (`($125 + $30) / $1,800 = 8.6% → 9%`). Automatically updates if you add or remove days off for that week. |
| **Unmade** | `-$175` (`1 missed under $300`) | Strict sum of `Target − Earned` across **completed past workdays** only (`$300 − $125 = $175`). Future surpluses **never** erase this card so you always have an honest record of missed floors. |
| **Net Balance** | `-$175` | `Total Surplus − Unmade` (`$0 − $175`). Starts equal to **Unmade** when you have `$0` surplus. If you later earn `$375` on a workday (`+$75` surplus) or earn bonus income on a day off, **Unmade** stays `-$175` while **Net Balance** improves to `-$100`. |
| **Weekly Pace** | `Need $335/day across 5 remaining workdays` | `(Weekly Target − Earned Before Today) ÷ Remaining Workdays Including Today` = `($1,800 − $125) ÷ 5 = $335/day` — or hit `$300/day` Tue–Sat and earn `$175` on your day off to finish at `$1,800`. |
| **Workday Streak** | `X-day streak` | Consecutive workdays hitting your daily minimum. Scheduled days off and excused Sick/Holiday days are skipped without breaking your streak. |

---

## 3. Onboarding & Daily Workflow

### Three Ways to Start
1. **Create Account First** (*Landing → Sign in → Create Account*): Set email, password (`8+` chars), and optional first name → complete the **15-Second Setup Wizard** (daily minimum, 0–6 usual days off, currency) → enter the **Today Dashboard** with cloud sync enabled.
2. **Returning User** (*Landing or Setup → Sign in*): Loads your synced history from Postgres and **skips setup** straight into your dashboard. Active sessions auto-restore on future visits.
3. **Guest / Try-First** (*Landing → Start my plan*): Zero signup wall — runs privately in your browser with a generic greeting (`Good morning`). Tap **Sign in → Create Account** anytime to migrate your local shifts to the cloud.

### Daily Loop
- **Log income in under 3 seconds:** Tap **+ Log Income** (zero-scroll modal on mobile & desktop) or 1-tap quick chips (`+$150 Day Job`, `+$100`, `+$50`, `+$X Win Day`). Tag entries by source (*Day Job*, *Uber / Lyft*, *Delivery*, *Client*, *Tips*, *Side Gig*).
- **Edit any past day:** Tap any day in the **Week Strip** (or click a missed day in Weekly/Monthly Reports) to add, edit, or delete shifts.
- **Undo mistakes:** Every add, edit, delete, rest-day toggle, or goal override includes a 5.5-second **Undo** toast.

---

## 4. Flexible Schedules & Goal Controls

- **Multiple Days Off (0–6 days/week):** Pick any combination of `Sun`–`Sat` in Setup or Settings (`Sun off`, `Sat & Sun off`, `No days off`, or custom).
- **Per-Week Day-Off Overrides:** Select any date on the Week Strip and click **Set as Day Off** / **Switch to Workday** to add or remove 1 or more days off for that specific week without changing your usual schedule.
- **Sick / Holiday (Excused Off):** Marks a day as `$0` required target without counting as a shortfall or breaking your streak.
- **Per-Day vs. Ongoing Target Changes:**
  - Clicking **Change** on **Today** updates your ongoing daily minimum from today forward (past reports stay protected via `targetHistory`).
  - Clicking **Change** on **yesterday** or any other specific date overrides just that day’s target and unmade balance (`dayTargetOverrides`).

---

## 5. Offline-First Sync, Privacy & Security

- **Offline-First PWA:** Every change writes to `localStorage` immediately (zero wait on poor cell signal), then syncs to **Railway PostgreSQL 18.7** via Vercel Serverless Functions (`PUT /api/sync`, ~650ms debounce). Refocusing the app on another device pulls updates automatically.
- **Security Architecture** (see also [more2day-security.tex](./more2day-security.tex) & [more2day-workflow.tex](./more2day-workflow.tex)):
  - Salted memory-hard `scrypt` password hashing (`N=16384, r=8, p=1`, 64-byte key) + constant-time login checks.
  - HMAC-SHA256 `HttpOnly; SameSite=Lax; Secure` session cookies with server-side `token_version` revocation.
  - Postgres sliding-window rate limiting (`auth_rate_limits`, SHA-256 hashed IPs — no raw IPs stored).
  - Strict `Origin`/`Host` CSRF guards, `Strict-Transport-Security` (HSTS), `X-Frame-Options: DENY`, and strict `script-src 'self'` CSP.
  - Full self-service controls in **Settings → Cloud Sync & Account**: **Sync Now**, **Change Password** (revokes other devices), **Sign Out All Devices**, **Delete Account**, and **Sign Out** (flushes pending sync and wipes local device cache).

---

## 6. Install as an App (PWA)

Open **[https://more2day.com/](https://more2day.com/)** on your device:
- **iPhone / iPad (Safari):** Tap **Share** → **Add to Home Screen**
- **Android (Chrome):** Tap **Menu (⋮)** → **Install app**
- **Desktop (Chrome / Edge):** Click the **Install** icon in the address bar
