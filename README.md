# GradXThon Booth · بوث هاكاثون حفل التخرج

Interactive kiosk site for the GradXThon booth (Student Advisory Council, KFUPM). It runs on one iPad or laptop on the booth table, and every flow ends at team registration.

| Screen | Path | What it does |
|---|---|---|
| Home | `/` | Hero + 4 tiles (photo is the big one) + «وش مسارك؟» quiz strip |
| Attract loop | (automatic) | After 40 s without a touch: rotating headlines, live vote results, countdown, QR |
| Graduate photo | `/photo` | Consent → frame (male / female / classic / team) → camera with cut-out board → 3‑2‑1 → result → QR to phone |
| Phone photo page | `/p/[id]` | Visitor's phone: save / share / delete, registration CTA. Self-destructs |
| Cap game | `/game` | 30 s catch-the-caps game, 3 lives, daily top 10 with nickname |
| Vote wall | `/vote` | «وش أسوأ شي بحفل التخرج؟», live bars, payoff card mapped to a track |
| Prize wheel | `/wheel` | Locked; staff PIN unlocks one spin; the server picks the prize from inventory |
| Track quiz | `/quiz` | 3 questions → «مسارك هو المسار التقني / الاستشاري» → register |
| Admin | `/admin` | Inventory, leaderboard, votes, stats, booth draw, photo purge |
| Counting redirect | `/r?src=…` | Counts the scan, then 302 to the registration form |

All Arabic copy lives in **`lib/content.ts`**, so the council can edit wording in one file. Public settings live in **`lib/config.ts`** and are overridable with env vars.

---

## Environment variables

Copy `.env.example` to `.env.local` for local dev. In Vercel: **Project → Settings → Environment Variables**.

| Variable | Where | Example | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_REGISTRATION_URL` | public | `https://www.sac-dsa.org/ar/forms/5qmud66m` | Where `/r` redirects |
| `NEXT_PUBLIC_REGISTRATION_DEADLINE` | public | `2026-12-04T23:59:59+03:00` | Drives every countdown. After it passes, the copy switches to «التسجيل مغلق، تابعونا» |
| `NEXT_PUBLIC_HASHTAG` | public | `#GradXThon` | Printed on photos |
| `NEXT_PUBLIC_PRIZE_TEXT` | public | `+25,000` | Matches the posters |
| `NEXT_PUBLIC_EVENT_DATES` / `NEXT_PUBLIC_EVENT_PLACE` | public | `6–8 ديسمبر` / `بهو مبنى 63` | Shown on the ticket and the phone page |
| `NEXT_PUBLIC_TEAM_FINDER_URL` | public | (optional) | Group link for solo students |
| `ADMIN_PIN` | **server only** | 6+ digits | `/admin` login. Never sent to the browser |
| `STAFF_PIN` | **server only** | 4 digits | Unlocks one wheel spin |
| `SESSION_SECRET` | **server only** | long random string | Signs the admin cookie |
| `DAY_RESET_HOUR` | server | `4` | Riyadh hour when a new booth day (leaderboard, daily stats) starts |
| `BLOB_READ_WRITE_TOKEN` | auto | | Added by the Vercel Blob integration |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | auto | | Added by the Upstash Redis integration (`UPSTASH_REDIS_REST_*` also works) |

Without Redis/Blob the app still runs: it falls back to in-memory storage. That's fine for local dev, but on Vercel the data won't persist, so connect both before the booth.

## Deploy on Vercel

1. **vercel.com/new** → Import `sac2027/grad_booth` → Framework: Next.js → Deploy.
2. **Storage → Create → Blob**, connect it to the project (adds `BLOB_READ_WRITE_TOKEN`).
3. **Storage → Upstash for Redis** (Marketplace) → create a free database and connect it (adds `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
4. Add `ADMIN_PIN`, `STAFF_PIN` and `SESSION_SECRET` (and any `NEXT_PUBLIC_*` you want to change).
5. **Deployments → Redeploy** so the new variables apply.
6. Open `/admin`, log in, and check the header says **Upstash Redis** and **Vercel Blob**. If it says «ذاكرة مؤقتة», a storage connection is missing.

Local dev:

```bash
npm install
```

```bash
ADMIN_PIN=1234 STAFF_PIN=0000 npm run dev
```

## iPad setup

**Add to Home Screen (full-screen app, no Safari bars):**
1. Open the site in **Safari** on the iPad.
2. Share button → **Add to Home Screen** → Add.
3. Launch it from the home-screen icon. It opens full-screen in landscape.
4. The first time you open the photo booth, allow the camera.

**Lock the kiosk with Guided Access:**
1. Settings → Accessibility → **Guided Access** → On. Set a passcode (staff only).
2. Settings → Display & Brightness → **Auto-Lock → Never**.
3. Open the app, **triple-click the top (or Home) button** → Start.
4. To exit: triple-click → enter the passcode → End.

Staff tip: the wheel's unlock button is the small «للمنظّمين» text in the corner of the wheel screen.

## Booth-morning checklist

- [ ] iPad charged to 100% and plugged in at the table (the camera and screen drain it fast).
- [ ] Brightness at about 80%, Auto-Lock **Never**, Do Not Disturb **On**.
- [ ] Volume at about 30% (sounds are quiet by default; the mute button is top-left).
- [ ] Wi-Fi connected. Open `/admin`: storage shows Upstash Redis + Vercel Blob.
- [ ] **Set today's gifts** in `/admin` → مخزون هدايا الدولاب (name, quantity, weight, active).
- [ ] Check the registration-teams number for the attract screen (optional).
- [ ] Take a test photo, scan the QR with your phone, check it opens, then tap «احذف صورتي الحين».
- [ ] Play one game round, cast one vote. Reset the votes/leaderboard from admin if you want a clean start.
- [ ] Test a wheel spin with the staff PIN, then put the stock back if needed.
- [ ] Start Guided Access.
- [ ] End of day: announce «بطل اليوم» from `/admin` → mark the prize as handed over.

## Photo privacy (how deletion works)

- Nothing is uploaded until the visitor taps «حمّلها على جوالك». Until then the photo exists only in kiosk memory.
- Uploads go to Vercel Blob under an unguessable 160-bit random id (plus Blob's own random suffix). Nothing lists them publicly.
- Phone page `/p/[id]`: the image is fetched **once** into the phone's memory (save and share use that copy). The first fetch starts a **60 s grace period**, after which the blob is deleted (`after()` on the same request, and again on any later access).
- **Hard TTL 10 minutes**, enforced on every access. A sweep deletes every photo older than 10 minutes whenever a new photo is uploaded or `/admin` loads, so no cron is needed.
- «احذف صورتي» on the kiosk and on the phone deletes immediately. Admin has «احذف كل الصور المؤقتة الآن».
- The kiosk wipes canvas/video memory when it leaves the photo screen. It never writes photos to localStorage or IndexedDB, and never logs image data.
- Expired link: «انتهت صلاحية الصورة وتم حذفها 🔒» + registration CTA.

## Offline / bad Wi-Fi behaviour

- Static assets (pages, fonts, brand images) are cached by the service worker.
- Every request has a timeout. Votes and counters go into a localStorage queue and replay when the network returns.
- Home shows the last known state. Game scores fall back to a local rank.
- The wheel and photo download need the network (by design: the server decides prizes and stores photos), and they say so in Arabic.

## Tests

```bash
npm run build
```

```bash
ENABLE_TEST_ROUTES=1 ADMIN_PIN=1234 STAFF_PIN=0000 npx next start -p 3100
```

```bash
node tests/photo-flow.mjs
```

```bash
node tests/deletion.mjs
```

```bash
node tests/screens.mjs 1024x768 1180x820 1366x768
```

`tests/photo-flow.mjs` drives the whole photo flow with Chromium's fake camera, then checks: upload, phone fetch, delete, gone (410), and the storage object removed. `tests/deletion.mjs` checks the 60 s grace and the 10-minute TTL by evaluating the rules with a time offset. Test-only routes (`/api/test/*`) return 404 in production unless `ENABLE_TEST_ROUTES=1`.

## Analytics

`/r?src=booth|attract|home|photo|phone|game|vote|wheel|quiz|poster` counts per day and per source, then redirects. Put `/r?src=poster` in printed QR codes to measure them too. Counted events (anonymous): photos taken, phone downloads, games played, votes, spins, quiz completions, registration scans. The only personal data stored: game nicknames, and the booth-draw team name + contact that staff type in.
