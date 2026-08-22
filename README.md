# OnamTravel — Onam Season Travel Booking Website

A real, working full-stack booking site for Onam-season travel packages across Kerala.
Not a mockup — every button, form, login, and booking actually writes to a database.

## What's included

- **Animated, responsive landing page** — hero illustration (bobbing houseboat, pulsing sun,
  falling petals, all pure CSS/SVG so there's zero image licensing risk), scroll-reveal
  animations, offer cards, FAQ, mobile hamburger nav.
- **5 real Onam travel packages** stored in the database (Alleppey backwaters, Munnar hills,
  Kochi heritage, Kumarakom lake, Athirappally waterfalls) with live seat counts.
- **Accounts** — signup/login/logout with hashed passwords (bcrypt) and secure sessions.
- **Booking + payment** — booking form → Razorpay checkout → server-side signature
  verification → seats decrement in the database. If you don't add Razorpay keys yet, the
  site automatically falls back to a "reserve now, pay later" flow so it's still fully
  functional out of the box.
- **User dashboard** — see your own bookings and their status.
- **Admin dashboard** (`/admin`) — stats, toggle offers active/hidden, adjust seat counts,
  see all bookings. Protected by role-based access control, enforced server-side.
- **Security** — helmet CSP/security headers, rate limiting on auth routes, bcrypt password
  hashing, HttpOnly/SameSite session cookies, parameterized SQL everywhere (no string-built
  queries), server-side validation on every form in addition to client-side.

## Tech stack

- Node.js + Express (server-rendered EJS templates — fast, no build step, SEO-friendly)
- SQLite via `better-sqlite3` (zero-config; swap for Postgres for larger scale — see below)
- `express-session` for auth sessions
- `bcryptjs` for password hashing
- `razorpay` SDK for payments (India-focused; swap for Stripe if you need international cards)
- `helmet` + `express-rate-limit` for security
- Vanilla CSS (custom design system, no framework) + vanilla JS (IntersectionObserver for
  scroll animations, no build step, no dependencies to break)

## Project structure

```
onam-travel/
├── server.js              # App entry point, middleware, route mounting
├── db/
│   ├── db.js               # SQLite connection + schema (auto-creates tables)
│   └── seed.js             # Seeds 5 Onam packages + demo admin account
├── middleware/
│   └── auth.js              # requireAuth, requireAdmin, attachUser
├── routes/
│   ├── auth.js              # signup, login, logout
│   ├── offers.js             # landing page, offer detail
│   ├── bookings.js           # booking creation, Razorpay order + verification
│   └── admin.js              # admin dashboard + offer management
├── views/                   # EJS templates (index, offer-detail, login, signup,
│                             #  dashboard, checkout, admin, error) + partials/
├── public/
│   ├── css/style.css         # design system + all animations
│   └── js/main.js            # scroll reveal + mobile nav
├── .env.example
└── package.json
```

## Local development

```bash
npm install
cp .env.example .env
# Generate a real session secret and put it in .env:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

npm run seed     # creates db/onam_travel.db, seeds offers + demo admin
npm start         # runs on http://localhost:3000
```

Demo admin login: `admin@onamtravel.demo` / `Admin@123` — **change this password immediately**
if you deploy this publicly (log in, and update it directly in the database, or add a
"change password" flow before going live).

## Enabling real payments (Razorpay)

1. Create a free account at https://dashboard.razorpay.com and grab your **test mode** API
   keys from Settings → API Keys.
2. Add them to `.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
   ```
3. Restart the server. Bookings will now go through Razorpay's real checkout modal, and
   payments are verified server-side via HMAC signature before a booking is marked "paid".
4. Switch to **live mode** keys only once you've tested end-to-end in test mode.

Without these keys, bookings still work — the app uses a "reserve without paying" fallback
so you always have a working demo.

## Deploying it for real

SQLite writes a file to disk, so pick a host with a **persistent filesystem** (SQLite does
not work on Vercel's serverless functions, since disk writes there don't persist).

**Recommended: Render or Railway**
1. Push this project to a GitHub repo (`.env` is git-ignored — never commit it).
2. Create a new Web Service on Render/Railway, pointing at your repo.
3. Build command: `npm install`. Start command: `npm start`.
4. Add environment variables in the host's dashboard: `SESSION_SECRET`, `NODE_ENV=production`,
   `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `DATABASE_PATH` pointed at a persistent disk
   mount if your host offers one (both Render and Railway support this).
5. After first deploy, run `npm run seed` once via the host's shell/console to create tables
   and seed offers.
6. Your app is now live at the URL the host gives you.

**Scaling to Postgres (optional, for multi-instance deploys or Vercel)**
The schema in `db/db.js` is plain SQL and maps directly to Postgres. To migrate:
1. Replace `better-sqlite3` with `pg` (or use Prisma with a `postgresql` provider).
2. Convert the `CREATE TABLE` statements in `db/db.js` (SQLite dialect) to Postgres syntax —
   mainly swap `INTEGER PRIMARY KEY AUTOINCREMENT` → `SERIAL PRIMARY KEY` and
   `datetime('now')` → `now()`.
3. Point `DATABASE_URL` at a hosted Postgres instance (Neon, Supabase, or Railway Postgres
   all have generous free tiers).
4. This unlocks deployment on Vercel, since your app no longer depends on local disk state.

## Testing checklist (already verified working)

- [x] Signup with validation (weak password, mismatched confirm, duplicate email all rejected)
- [x] Login with correct/incorrect credentials
- [x] Logout
- [x] Protected routes redirect to `/login` when logged out
- [x] Landing page, offer detail pages, 404 page all render correctly
- [x] Booking form validation (past dates, over-capacity, invalid phone)
- [x] Booking → checkout → confirmation flow, seat count decrements in the database
- [x] User dashboard shows only that user's bookings
- [x] Admin dashboard shows global stats and all bookings
- [x] Non-admin users get a 403 on `/admin`; logged-out users get redirected
- [x] Mobile nav, responsive grid layouts down to 320px

## Notes on what's intentionally simplified

This is a real, working booking engine but a couple of things are stubbed for a demo/starter
context — swap these in before taking real customer payments in production:
- **Email** isn't wired up (no password-reset email, no booking confirmation email). Add
  `resend` or `nodemailer` + an SMTP/API key to send these.
- **Password reset** flow isn't implemented — only signup/login/logout.
- Product photography uses CSS/SVG illustrations rather than licensed stock photos, so there
  are zero image-rights concerns; swap in your own licensed photos in
  `public/css/style.css` (`.offer-card-media`) if you want real photography.
