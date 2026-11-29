# Relaunch plan: GitHub Pages → Cloudflare Pages, private repo

**Goal:** the app stays public and free to host; the repo (code history, docs, roadmaps,
personas, worker source) becomes private; only the files the app needs are published.

**Cost:** £0. Private repos are free on GitHub Free. Cloudflare Pages is free, including
for private repos. Only *GitHub Pages* from a private repo needs a paid plan, which is
why hosting moves to Cloudflare.

**What this does and doesn't protect.** The front-end code (`app.js`, `index.html`) is
downloaded by every browser that opens the app, so anyone determined can still read it.
Making the repo private hides everything else: the 120+ commit history, `DOCS.md`,
`ENERGY_MODEL.md`, the roadmaps, personas, design reviews, tests and the worker source.
Today GitHub Pages publishes the whole repo root, so all of that is on the live site too.

Do the phases in order. **Don't make the repo private until Phase 6**: going private on
the free plan switches the current site off straight away.

---

## Phase 0 — Decide and back up (15 min)

1. **Address.** Start with the free `<project-name>.pages.dev` address. A custom domain
   (LEGAL_ROADMAP "Domain" item) can be added later in the same Cloudflare project
   without moving again. Choose the project name carefully: it becomes the address.
2. **Who uses the app today?** Write down who has it installed (you, testers, anyone
   you shared it with). This decides how much of Phase 5 you need.
3. **Back up the repo:** download a ZIP from GitHub (Code → Download ZIP), or keep a
   local clone.

## Phase 1 — Fix things in the repo first (1–2 hours, Claude can do these)

1. ✅ **Take the premium voucher code out of the code** (done 29 Nov 2026, on branch
   `ccr-1bd5267d-huz8az`). The worker now reads codes from the Cloudflare secret
   `VOUCHER_CODES`. **Still to do by hand:** pick a **new** code (the old one is in the
   repo's history, so treat it as leaked), add the `VOUCHER_CODES` secret to the worker in
   Cloudflare (SETUP.md, steps 9–10), then paste in the new `cloudflare-worker.js` and
   deploy. Until both are done, voucher redemption refuses every code.
2. **Add a deploy script** (for example `scripts/build-dist.sh`) that copies only what
   the app needs into `dist/`:
   - `index.html`, `app.js`, `sw.js`, `manifest.json`
   - the four `icon-*.png` files
   - `vendor/` (react, react-dom, prop-types, recharts, supabase)
   - `legal/*.html` (privacy, terms, delete-account, subprocessors). Not the `.md` files.

   Nothing else (docs, design, personas, tests, worker source) gets published.
3. **Optional: minify `app.js` in `dist/`.** It won't stop a determined copier, but it
   makes the published code much harder to read and lift.
4. **Stop tracking `node_modules/`.** About 3,400 of the repo's ~3,600 files are
   `node_modules`, committed before `.gitignore` excluded them. Remove them from git
   (`git rm -r --cached node_modules`). This keeps deploys and clones small.

## Phase 2 — Create the Cloudflare Pages site (30 min)

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
2. Install Cloudflare's GitHub app and give it access to **only this repository**.
   It keeps working after the repo becomes private.
3. Settings:
   - Production branch: `main`
   - Build command: `bash scripts/build-dist.sh`
   - Build output directory: `dist`
4. Deploy, and note the address (`https://<project-name>.pages.dev`).
5. From now on, every merge to `main` redeploys automatically, the same as GitHub Pages.

## Phase 3 — Point everything at the new address (1 hour)

The app is tied to `badbadbadbadger.github.io` in these places:

| Where | Change |
|---|---|
| `cloudflare-worker.js` → `ALLOWED_ORIGINS` | Add `https://<project-name>.pages.dev`. **Keep the old address until Phase 6.** Redeploy the worker. |
| Google Cloud Console → OAuth client (the `GOOGLE_CLIENT_ID` one) → **Authorised JavaScript origins** | Add the new address, or Google sign-in fails there. |
| Supabase → Authentication → URL configuration | Sign-in uses `signInWithIdToken`, so no redirect is needed, but update the Site URL to the new address. |
| `legal/play-data-safety.md` | Privacy-policy and delete-account URLs → new address. |
| Play Console (if a listing/test track exists) | Same two URLs. |
| `START-HERE.md`, `DEVICE-TEST.md`, `LEGAL_ROADMAP.md`, `DOCS.md` | Replace the old address, including the `curl … sw.js` version checks. |
| Bump the version (`APP_VERSION`, `sw.js` `CACHE`) | As for any release. |

**Bonus for the Play Store TWA:** `pages.dev` serves from the root of its own domain, so
`/.well-known/assetlinks.json` can live inside this project. That's simpler than
`github.io/Fuel-logging/`, a sub-folder where it can't.

## Phase 4 — Test on the new address (30 min)

Run the `DEVICE-TEST.md` checklist against the new address, on a phone:

- [ ] App loads, and the version line shows the new version
- [ ] Install to home screen works (PWA)
- [ ] Google sign-in works
- [ ] Premium unlocks with the **new** voucher code; the old code is refused
- [ ] AI Meal Log and Workout parser return results (proves the worker CORS change)
- [ ] Cloud sync: data logged on one device appears on another
- [ ] Legal pages open
- [ ] Repo-only files are **not** served (for example `/DOCS.md` gives 404)

## Phase 5 — Move existing users (depends on Phase 0, step 2)

**The catch:** browsers keep app data per web address. Moving the app means moving its
data:

- **Signed-in (premium) users:** their data is in Supabase. They sign in on the new
  address and everything comes back. ✅
- **Anonymous users:** their data lives only in that browser at the old address
  (`localStorage`). It **won't** follow them. The app has a CSV export, but no import.

Options, from simplest:

1. **Only you and a few testers:** sign in with premium on the old site so everything
   syncs, then sign in on the new one. Tell testers to do the same, or to start fresh.
2. **Real anonymous users:** first add a one-time "Move my data" feature (export a backup
   file on the old site, import it on the new one), then put a "We've moved" banner on
   the old site that links to the new address.

## Phase 6 — Retire the old site and lock down GitHub (15 min)

1. Leave the old site up with the "We've moved" notice for a week or two (if you used
   Phase 5, option 2).
2. Remove the old address from `ALLOWED_ORIGINS` and the Google OAuth origins.
3. GitHub → repo **Settings → Pages** → unpublish.
4. GitHub → repo **Settings → General → Danger Zone → Change visibility → Private**.
5. Check **Settings → Collaborators** and **Deploy keys**. Remove anyone or anything
   you don't recognise.
6. Check that the Cloudflare deploy still works: merge a small change and watch it go live.

**Limits of going private:** it can't recall copies already made while the repo was public
(it has 0 forks, but anyone could have cloned it). The 18 April 2026 creation date and
the commit history are still your evidence of when you built it. Keep them.
