# Fuel Log — Start Here 🧭

**Updated:** 2026-11-20 (cloud). **Jest 501/501 · Playwright 177/177 · sw v110 on branch
`claude/photo-meal-redesign-9fou0d` (not yet merged).** Last confirmed live on Pages: `main` @ `33a8e8f`
(PR #11, sw v101, deploy run succeeded 2026-10-12 16:29 UTC); v102–v104 merged to `main` since.

> **v127 (2026-12-27, cloud): losing Premium on the server now reaches the phone.** On opening, and on
> reopening after 10 minutes, `accessRemoved` checks `entitlements` and confirms with the Worker. If
> Premium is gone, the app drops to the free version and asks for the new code; data stays on the phone and
> uploads when they get back in. Offline or any error never locks anyone out. Spec `e2e/access-removed.spec.js`.

> **v126 (2026-12-27, cloud): one live link, newest UI only.** On the live site `?ui=v1` and `?dev` do
> nothing and old v1 opt-outs are cleared; both still work on a local dev server for tests. `_config.yml`
> keeps the preview, candidate page, mockups, docs and source out of the GitHub Pages site.
> **Needs the worker change too:** the voucher code is now the Cloudflare secret `VOUCHER_CODE`. Set the
> secret, then redeploy `cloudflare-worker.js`. Until that redeploy the old, public code still works.

> **v125 (2026-12-24, cloud): a broken AI meal reply no longer fails the whole entry.** `salvageItems`
> keeps every complete item when the JSON won't parse (cut off, missing comma, stray quote); an amber
> note (`ai-partial-note`) says what was lost. `callAI` records `stop_reason` (`lastAIStop`). Prompts ask
> for one-line JSON, reasons of 15 words or fewer, and no double quotes inside values (`AI_JSON_STYLE`).
> An unreadable or partial reply is kept in localStorage `ai_last_raw` for debugging.

> **v124 (2026-12-24, cloud): long typed meal lists no longer time out.** Typed AI LOG entries wait 60 s
> (was 30), ask for up to 4,000 tokens (was 2,000), and after 15 s the button reads STILL WORKING with
> "Long lists can take up to a minute." under it (`AI_TEXT_TIMEOUT_MS`, `AI_LOG_MAX_TOKENS`, `AI_SLOW_MS`).
> **Needs the worker change too:** `MAX_TOKENS_CAP = 4000` in `cloudflare-worker.js` only takes effect
> once that line is changed in the Cloudflare dashboard; until then the worker still caps at 2,000.

> **v123 (2026-12-23, cloud): History's day list marks on-target CUT days green too**, and the marks are
> plain colour dots (green / amber / red, same colours as Last 7) with no day letter, since each row
> already starts with the day's name. The day view's dot uses the same filled colours.

> **v122 (2026-12-22, cloud): the v2 "Instrument" UI is now the DEFAULT.** No flag needed. `?ui=v1`
> switches a device back to the old screens (remembered as localStorage `ui_v2 = "0"`); `?ui=v2` clears
> that. The e2e harness's `open()` now loads `?ui=v1`, so the v1 specs keep testing v1.

> **v121 (2026-12-03, cloud): COPY STATS can include food rows.** An *Include foods* tick box beside
> the button (v1: *FOODS* in the MACROS header) adds a `Foods:` list, one line per entry
> (`- Porridge — 412 kcal · P 22 · C 60 · F 9`). The tick is remembered per device in localStorage
> `copy_stats_foods` (`getCopyFoods` / `setCopyFoodsPref`), not synced to the cloud.

> **v120 (2026-12-03, cloud): COPY STATS button on Today.** One tap copies today's calories and
> P/C/F (eaten / target) as plain text, e.g. `Calories: 1,512 / 2,241 kcal`. v2: under the macro tapes
> (`V2CopyStats`); v1: in the MACROS card header. `statsText` + `copyText` (clipboard API, textarea
> fallback) next to `sumLogs`; App's `copyStats` shows a NoteToast. Spec `e2e/copy-stats.spec.js`.
> Known red, not from this change: `v2-history-list.spec.js:156` (Last 7 lamp) fails on v119 too.

> **v111 (2026-11-21, cloud, PR #21): UI v2 "Instrument" — Today + Settings — behind `?ui=v2`.**
> Built alongside v1 per `design/v2/HANDOVER.md` (Phase 3/4); v1 stays the default, `?ui=v1` switches
> back. Rollback baseline: branch `live-v110`. Still open: D15 banking is display-only, D18 not built,
> B1–B5 unfixed, new copy and light-theme colours (O2) awaiting owner approval. Jest 503 · Playwright 257.

> **v110 (2026-11-20, cloud): version + patch date at the foot of the ⚙️ profile screen.**
> `APP_VERSION` / `APP_PATCH_DATE` near the top of app.jsx — bump them with sw.js's `CACHE` every
> release; `__tests__/version.test.js` fails if the version and sw.js disagree.

> **v108 (2026-11-20, cloud, branch `claude/photo-meal-redesign-9fou0d`): photos from the gallery, up
> to 3 per meal.** User feedback: no way to pick a stored photo (the one input had
> `capture="environment"`, camera only on Android) and only one photo (a second replaced the first).
> AI Log row is **🎤 · 📷 (camera) · 🖼 (picker, `multiple`) · ANALYSE** — v109: v108's single button
> opened Google Photos' picker on the founder's phone, which has no camera. ONE line of copy
> (founder: no AI text walls), a thumbnail strip with per-photo ✕, `MAX_PHOTOS = 3`, `addPhotos` (order kept, bad files skipped, cap notice). All photos
> go as image blocks in ONE call; `AI_PHOTO_PROMPT(desc, count)` says they are views of ONE meal
> (front/back of a packet = one item; label figures are fact). Legal docs now name photos. Jest
> 501/501 · Playwright 177/177. Live on Pages (v108 19:34 UTC). Spec `logging/10`. Device check: `DEVICE-TEST.md` → *New in v108*.

> **v107 (2026-11-10, cloud, on a branch): Quick Add first, then the log.** `pastMealPool` lists Quick
> Add meals first; a Quick Add match always wins, else the newest log entry from the whole history
> (the startup pull pages every `food_logs` row). e2e must set `qa_revive_v68`, or the one-time
> `reviveMeals` recovery turns every seeded log into a Quick Add row.

> **v106 (2026-11-10, cloud, on a branch): "half a portion of…" reuses the usual.** Matching is now on
> food words in order (filler and plurals ignored); portion words scale the latest log (½ ×); size
> words must match; Quick Add meals count. No match → up to 3 similar past meals go in `AI_PROMPT` as
> the user's usual. `mealParts`, `similarPastMeals`, `AI_PAST_BLOCK`. Spec `logging/09` (v106 block).

> **v105 (2026-11-09, cloud, on a branch): a meal logged before skips the AI.** Typed AI Log text
> is looked up in the user's own log (today + history) before the model is called. Exact match on
> the whole line, case/punctuation/spacing ignored, no fuzzy matching; the most recent entry wins
> and its elements are reused. No tokens, no follow-ups. A **LOGGED BEFORE** card offers
> **Re-estimate with AI**. Photos always go to the model. `findPastMeal` next to `photoMealName`.
> Spec: `features/logging/09`. Device check: `DEVICE-TEST.md` → *New in v105*. Detail: `DOCS.md` §37.

> **v104 (2026-11-05, cloud, on a branch): what you type with a photo guides the estimate.** Text in
> the AI Log box was already sent with a photo, but only as a weak *"disambiguate"* hint. It is now
> the user's **notes** in `AI_PHOTO_PROMPT` and wins over the photo: weights are portions, named
> brands use real nutrition, oil/dry sets the fat, unseen ingredients become items, *"ate half"*
> counts what was eaten, and answered questions aren't asked. Placeholder + hint change when a photo
> is attached. Spec: `features/logging/08`. Device check: `DEVICE-TEST.md` → *New in v104*.
> Detail: `DOCS.md` §15 and §37.

> **v99–v101 (2026-10-11/12, cloud, PRs #10–#11): a synced user's diet break never counted.** On
> Maintain since 2 Oct, the founder's break card read *"ON A BREAK · STARTING TODAY · about 14 days"*
> for ten days, and the bar went **up**. Two bugs, both invisible to single-load tests:
> 1. **A new day opened in Cut.** Mode is stored per day (`mode__<date>`) and an unstored day fell to
>    the `useState("cut")` default. The once-a-day cut-block accrual ran on that first render,
>    counted a cut day and reset the break; a cloud pull then put Maintain back on screen. Fixed in
>    v99: a new day takes the latest history snapshot's mode (the spec already said *"mode persists
>    until the user changes it"*).
> 2. **The startup cloud pull overwrote the day's accrual.** Its `profiles` read is issued before the
>    accrual and landed after it, replacing today's block with **yesterday's** cloud copy. With fix 1
>    alone the break ran at half speed (DAY 1, 1, 2, 2…). Fixed in v100: the accrual waits for the
>    pull (`cloudSettled`), with deliberately **no timeout** — accrual catches up by date, and
>    accruing before a late pull is the bug again.
>
> v101 adds a **one-off repair**, `rebuildBreakFromHistory`, run once per device (flag
> `cut_break_rebuilt_v1`). It credits the rest days history records (declared mode plus the
> weight-trend backstop), stopping at the first cut or unrecorded day. It only ever adds days. The
> load it drains from is the block's own, inflated by the phantom cut days, so the **day count is
> exact but the bar's height is approximate**.
>
> `e2e/cut-break-sync.spec.js` is the test that would have caught all of this. It drives a synced
> user through consecutive mornings (`page.clock`, reload, local storage carried over) against a
> stateful fake Supabase, where reads see request-time state and arrive 400 ms later. Device check:
> `DEVICE-TEST.md` → *New in v96–v101*. Expected on the founder's phone from 12 Oct: **DAY 11 · about
> 3 days**, then **RECHARGED** on 15 Oct.

> **v96–v98 (2026-09-28 – 10-01, PRs #7–#9): weigh-in and the weekly card.**
> - **v96:** today's weigh-in can be changed ("Change" link); it re-runs calibration, which can't
>   stack a second step on the same day.
> - **v97:** the THIS WEEK verdict compares the 7-day intake against TDEE **plus the average
>   snapshotted `workoutBonus`**. Eating back training calories had read as "no deficit", so a
>   training-heavy cut week said *"This week hasn't been a cut"*.
> - **v98:** the week ring's segments are coloured by **calories only**. The full hero colour made
>   one amber mean "ate too much" on one day and "fat a gram short" on another (founder decision).
>   Protein and fat stay on the TODAY card.

> **v95 (session 26, cloud): slow loss is not a stall.** The "Your loss has stalled" nudge
> compared the 3-week trend against `TREND_CUT_RATE` (0.25%/wk) — the bar for *certainly dieting*
> — so a 98 kg user losing ~0.2 kg/wk was told the scale hadn't moved. The stall now has its own
> `STALL_RATE` (0.1%/wk); the band between the two is slow, working loss and stays quiet. Spec:
> `features/energy-safety/03` numbers contract. Device check: after a "Not yet" snooze (7 days),
> the stall card must not return while the 7-day average is still falling ~0.2 kg/wk; the
> separate *"You've been cutting for N weeks"* card still can, by design.

> **v91–v94 (session 25, cloud, on a branch): plain words and named photo meals.** The coach kept
> using a banned maths word because its own prompt used it; the prompt now uses plain words and
> forbids the two banned words (house rules below), with a Jest guard. Three on-screen notes that
> used it were reworded (the minimums card is now **PROTEIN AND FAT KEPT**). A
> photographed meal logged as one entry is now named after the food (`photoMealName`), not
> *"Photo meal"*. Device checks: `DEVICE-TEST.md` → *New in v91–v94*. Detail: `DOCS.md` §37 v6.9.3.

> **v89–v90: two small fixes from two sessions, merged into one build.** **v89** came from a cloud
> session (`a178e03`, PR #2): the v88 prompt rule *"never turn a typed totals line into a row"* is
> a soft instruction, and it failed the next day — six real foods plus a trailing *"Lunch estimate
> ≈700 kcal / Protein ~71g …"* block came back as a **seventh row equal to the sum of the other
> six**, so the TOTAL card and LOG ALL read 1488 for a 744 kcal lunch. `dropDuplicateTotalRow`
> now runs on every model reply in the AI Log and drops a row only when **all four** of its
> figures match the sum of every other row (no real dish does that by coincidence; needs at least
> two other rows). Jest + a new `e2e/duplicate-total-row.spec.js` reproduce the exact lunch.
> It shipped with no `.feature` scenario; on the founder's instruction that afternoon, ten were
> written into `logging/06` **after the code**, and the header says so. Writing them turned up
> *why* the recogniser let the line through — the `~` in *"Protein ~71g"* — and one question for
> the founder, since decided: roughly-marks stay a guess, nothing changes (*Next up* 0).
> **v90** (this laptop, `131f0ad`): the founder sent a History screenshot through Remote Control
> and called the text under the numbers slop. He was right — the Daily Average card said
> *"today not counted yet"* and then *"Today isn't counted until it's done"* back to back, and
> *"What you logged."* was three words that were meant to carry FL-007's honesty note and never
> did; the week-on-week weight figure's caption repeated the *"· 7-day averages"* line above it
> and then hedged the number it had just computed properly. **Both captions removed** — the two
> headers' different end dates and the TODAY row below carry today's exclusion. Spec rewritten
> first (`history/01`, FL-005 and FL-002 scenarios). The merge rebuilt `app.js` from the merged
> source and went v89→**v90** so a phone already on the cloud's v89 refetches. No rollback tag
> was cut for either; `pre-ai-log-bugfix` (pre-v88) is the nearest clean point.

> **v88: the AI's numbers were being silently swapped for a random supermarket product's.** The
> founder sent a second by-eye bug report from his phone through Remote Control (`/rc` in VS Code —
> it works; the report arrived as a file), kept verbatim as `features/logging/00-bug-report.md`.
> Bug 1 as reported: dry air-fried chicken breast came back with 26 g fat and 150 g did not scale
> from 250 g. What was actually happening was not in the report and could not have been: after
> every model reply the AI Log searched **Open Food Facts by item name** and, if anything came
> back, **replaced the AI's numbers with that product's label at a fixed 98% confidence** — per the
> product's serving, under the AI's item name. Proved live: `"Butter, 30g"` → a peanut-butter
> biscuit → 150 kcal · 21 g carbs. OFF was also 503-ing that afternoon, so the *same* input got a
> different answer depending on whether OFF replied. No spec had ever described the step; the UI
> suite had been aborting it to stay deterministic. **Removed** from the AI Log, meal form and
> entry editor (Food Search, where you pick a product from a list, keeps it) — `logging/07`. The
> prompt gained the four rules the report asked for. **Bug 2** (`logging/06`): a typed totals line
> `P: 9.2g C: 66.5g F: 25.8g 539 kcal` became a fourth row and LOG ALL wrote 942; now a full totals
> line is the meal — one row, instantly, no model call, logged as typed. **Bug 3** (`dashboard/01`
> amended): "REMAINING 47" at 47 over — the word came from the colour bands, the number was the
> gap with its sign dropped; now over → OVER BY, otherwise REMAINING. Two of the three founder
> diagnoses were right in effect; the third (Bug 1) was a different mechanism entirely.
> New `__tests__/ai-log.test.js` **lifts the real recogniser out of `app.jsx`** rather than
> mirroring it — the first test in the repo to do so. Rollback tag: **`pre-ai-log-bugfix`**.

> **v86 fixed the weekly average, which was dividing by eight.** The founder found ten bugs by eye
> on his own phone in one session (`features/history/00-bug-report.md`, kept verbatim). The headline
> one: History's seven-day average divided by the row count, which included a part-finished today,
> so 17,569 kcal over seven logged days read as **2,196 instead of 2,510** — and climbed through the
> day as he logged. Fixed at the *denominator* (complete days **with intake**), leaving the rows
> alone. The screen's three windows — rows, average, label — are now separate and named, because
> FL-001 happened when one expression tried to be all three.
>
> **A six-persona swarm reviewed the report and its three biggest findings were not in it.** The
> smoothed weight line the report asked the headline to agree with was *itself* wrong (**FL-013**,
> Critical: an expanding reading-count window drew +0.30 kg on a perfectly flat week — exactly the
> "honest 0.3" the report cited as trustworthy). The dashboard's weekly ring counted today as a
> whole day, so **one logged breakfast flipped the week to a green "keep going"** and dinner flipped
> it back (**FL-011**). And the same off-by-one sat in `runCalibration`, where it moves the **calorie
> target** rather than a label (**FL-012**/**FL-014**). Two of the founder's own diagnoses were
> disproved and are recorded as WON'T FIX with the reasoning; his arithmetic verified exactly, all
> of it. Specs: `features/history/01`+`02`, `dashboard/06`, `energy-safety/11`. Rollback tag:
> **`pre-history-bugfix`**.
>
> **A past day's mode and calorie target are now editable** (`features/history/02`) — and this one
> was built *against* the swarm's advice. The review refused it, because a recomputed past target
> needs inputs that were never stored. The founder's answer dissolved that: compute the target once
> when the mode is tapped and **store** it, with a manual override. Deterministic because it is never
> re-derived on read. It needed **no migration** — checked, not assumed: every field it writes was
> already in the `history_snapshots` upsert.
>
> **Founder decision Q3 closed a real hazard before that shipped.** "Was I cutting" now reads what
> was *eaten*, not the day's declared mode — otherwise correcting a past label could lift
> `runCalibration`'s refusal to *lower* your calorie target, which writes `tdee_adj` at the next
> weigh-in and does **not** come back when you put the label back.

> **v77 replaced the flat MACROS bars with the intake-scoring engine.** New TODAY/THIS WEEK cards on
> the dashboard, each a segmented ring — TODAY by macro (protein/carbs/fat), THIS WEEK by day. Colour
> comes from what each macro actually is (a minimum, an upper limit, flex) instead of a flat 5g/15g-over
> delta. A background multi-persona swarm review (QA, Critical-Thinking, Nutrition-Coach, Design-Lead,
> Anti-Metaphor, Engineer) caught and fixed three real bugs before this reached a phone: the fat
> fat minimum reading red from the first meal onward; the weekly override grading whether the
> *target* was held up at a minimum instead of what was actually eaten; and TODAY/THIS WEEK disagreeing about
> today's own colour. Playwright `e2e/intake-scoring.spec.js`. Rollback tag: **`pre-intake-scoring`**.
>
> **v78 adds weekly body-measurement tracking (`features/body/01`).** A neck/waist (+hip for women)
> tape entry computes body-fat % by the US Navy method and feeds the `bodyFat` field that drives
> Katch-McArdle targets. Syncs like weigh-ins; the stored figure moves with `runCalibration`'s
> cutting-aware asymmetry (leaner applies promptly; leaner-looking *while cutting* is capped, so a
> real recomposition can't stall the lean-body safety check). Also fixed the dashboard weight-trend
> badge — it compared two raw points, so one noisy day could read as a gain during a real loss; now
> uses the same 7-day rolling average `runCalibration` trusts. New persona `personas/engineering.md`.
> Committed `bde4098` (another session, no rollback tag was cut). **DB: the `body_measurements` table
> was created live on 2026-09-10** — see Cloud sync state below.

> ## ▶ START HERE
>
> **Everything through v88 is pushed and live on Pages, and the AI Log fixes are phone-verified
> (2026-09-15, same day) — `logging/06` and `07` are untagged.** There is no code work queued.
> **What's still open:**
> - **Two small phone checks left from v88** (`DEVICE-TEST.md` → *New in v88*, the two unticked
>   boxes): the 47-over card reading **OVER BY** in blue, and the diagnosis check — edit one of the
>   bad 15 Sep chicken entries; **98%** confidence means it was the OFF swap. Correct it by hand.
> - **Parked, from the report's nice-to-have:** "if the AI's own estimate disagrees with my typed
>   totals by >10%, tell me". Needs the model call `logging/06` deliberately removes — decide whether
>   you want it before it becomes a feature. Recorded in `06`'s header.
> - **Phone-verify the v81–v86 batch.** Open History on "7 Days" and confirm the average reads
>   **2,510** with `DAILY AVERAGE · 6–12 SEP` above it and `DAY BY DAY · 6–13 SEP` below, today's row
>   marked TODAY. Then correct a past day's mode and watch the "Scored against …" line move.
>   **Expect correcting 12 Sep to read amber "JUST OVER", not green** — against a recomputed cut
>   target 2,331 is ~122 over, and the green band stops at 100. That is the honest grade; the ✎
>   override is there if you disagree. **The weekly sentence will not change**, because no day's mode
>   feeds it — that is not the fix failing.
> - **Phone-verify intake scoring (v77) and body measurements (v78)**, still outstanding from session
>   21. For intake scoring, watch for the three things that swarm review fixed once (v77 note above),
>   not just "looks fine". For body measurements, log one and confirm it syncs and the History
>   body-fat chart draws.
> - **`features/body/01` is still tagged `@wip`** though the code is built and deployed — clear it on
>   device-verify, same as 06/07 below.
> - **Standing engineering item, not this batch: `__tests__/logic.test.js` has zero `require` of
>   `app.jsx`.** It is a hand-retyped mirror, so logic never copied across cannot be tested and
>   nothing reports the omission — that is how 370 green tests missed a divide-by-8 on the app's
>   headline number, and it bit again mid-session when a dropped `const` crashed the app to a blank
>   screen while Jest stayed 400/400. Only the browser suite caught it. The real fix is extracting
>   the pure layer into a `logic.js` both `app.jsx` and Jest load; it touches `build.sh`. Until then,
>   **a change to pure logic is not covered until it is mirrored**, and `__tests__/datekeys.test.js`
>   is the cheap pattern for catching a whole class statically.
> - **Two `@superseded` spec files** (`dashboard/01-calorie-tolerance.feature`,
>   `02-macro-tolerance.feature`) — delete-or-keep is the founder's call, still open.
> - **`SAFE_MIN`'s flat 1400/1200 minimum** was reopened then re-parked — tracked in
>   `dashboard/04-intake-scoring.feature`'s own header, not here.
>
> **The energy-safety workstream is MERGED AND DEPLOYED.** Steps 1–5 of `ENERGY_MODEL.md` are live on
> Pages, including the auto-lowering fix that closes the original harm. Rollback tag:
> **`pre-energy-safety`**. `cut_break_load` is run on Supabase. File 05 is **SHELVED** (see below).
>
> **Session 16 added a Playwright UI suite: `npm run test:ui`.** It covers all of `DEVICE-TEST.md`
> Part B in about twenty seconds — the cut bar, the break, the guard, the stall, the auto-lowering
> card — plus the Quick Add fix and a render/theme smoke pass. **`PLAYWRIGHT-PLAN.md` is its live
> status doc.** Run it before testing by hand; it is far cheaper to find a break there.
>
> ✅ **No open findings.** F4 — the AI re-estimate that could fill the macros with `NaN`, say
> "✓ Updated" and save the meal as **0 kcal** — was fixed in v73 by porting the guard `MealForm`
> already had. It was the only bug the suite ever found in the app itself; everything else it turned
> up was a fault in a test or a doc. The full list still lives in one section of
> `PLAYWRIGHT-PLAN.md`, nowhere else.
>
> **The one job left is still to test it on the phone: `DEVICE-TEST.md`.** The suite cannot tell you
> anything about *this device* — iOS Safari, PWA install, service-worker cycling, haptics. Fully close
> and reopen the PWA first or you're still on an old bundle. The open question parked in that file —
> whether *"Below your resting metabolism"* should become a one-time acknowledgement — was **answered
> on 2026-08-26 by three weeks of real cut data: the card was removed** in v74. It only fired when no
> minimum had applied, so it warned about the band the app already considers fine, and it was training
> the user past the amber cards that matter.
>
> ⚠️ **Never sign in for real on `preview.html`.** A faked clock plus a real account wrote
> future-dated `food_logs` to Supabase once, and they were waiting when the real date arrived. This is
> now enforced in code — no Supabase client and no Google Identity on the harness, and `sb()` refuses
> whenever `dev_date_offset` is set. Use the 🔓 **Premium** toggle in the toolbar instead.
>
> ⚠️ **Reminder learned the hard way, again, on 2026-08-09:** running the *whole* schema file against
> the live database fails on `CREATE POLICY` (42710) and the single-transaction rollback silently
> takes your new `ALTER TABLE` with it. Run the one line you need, on its own.

---

## For a fresh Claude session — read this, then stop

To avoid burning credits rediscovering things: **this file alone is enough to start work.** Do not grep
the repo for orientation. Open further docs only when the task actually needs them:

| Task | Read |
|---|---|
| Anything touching calorie targets | `ENERGY_MODEL.md` §5, §5.1, §5.2, §5.3 — **mandatory, it owns the model** |
| Building an energy-safety feature | that one `.feature` file + `ENERGY_MODEL.md` §5 |
| Product behaviour / changelog | `DOCS.md` §37 |
| Anything on the History screen, or a date window | `features/history/01` — it owns the rows-vs-average-vs-label split, and the traps |
| Adding a test for pure logic | read the ⚠️ note in `features/history/01`'s header FIRST — `logic.test.js` does not load `app.jsx` |
| Legal, privacy, deploy checklist | `LEGAL_ROADMAP.md` |
| Known bugs & severities | `ARCHITECTURE_REVIEW.md` |
| Writing or running UI tests | `PLAYWRIGHT-PLAN.md` — coverage, status, and the traps |

**House rules that will bite you if you skip them:**
- `app.js` is **generated** — edit `app.jsx`, then `npx babel app.jsx --out-file app.js`. Never edit `app.js`.
- **Bump `sw.js` cache version on every build** (`const CACHE = "fuel-log-vNN"`). Currently **v107**.
  If a cloud session and this laptop both bumped to the same number, the merge bumps once more —
  that is what v90 is.
- Run `npx jest` before claiming anything works. Currently **490/490**. `npm run test:ui` is **169/169**
  (in a cloud session, see `PLAYWRIGHT-PLAN.md` → *How to run* first).
- Only `useState`/`useEffect` are available as React hooks. Storage keys use `__`, not colons.
- Exact numbers live in `__tests__/logic.test.js`, which **mirrors** the pure functions from `app.jsx`.
  Change a constant in one, change it in both.
- **Write plainly. Banned words — "clamp" and "gate" (as a verb)** — not in docs, specs, comments, or
  chat. Both have been removed repeatedly and both crept back, because they were seeded through **code
  comments**, so each new session re-read and copied them. If you sweep one, sweep the comments too.
  Say what actually happens instead:
  - *clamp* → a rule either **moves your target** (*"raises the target to the minimum"*) or it **only
    warns** (*"warns, never changes the target"*). Survives only as an identifier in `seed-data.js`.
  - *gate* → name the condition: *"the bar appears once your load reaches a week's worth"*, *"shown
    only to lean bodies"*, *"never make log/save wait on it"*. Still fine as the **name of a thing**:
    the premium gate (paywall), consent gate (sign-up), believability gate (the pre-ship check against
    MyFitnessPal, defined in full at `ENERGY_MODEL.md` §4).

  - *floor* / *ceiling* → **banned everywhere: the screen, the AI coach, docs, specs, code comments
    and test names** (founder, 2026-09-26). They are maths terms that mean nothing in spoken English.
    On screen say *"your protein goal"*, *"the minimum"*, *"your calorie limit"*, *"the lowest safe
    target"*. In docs, one plain word per rule:

    | Rule | Say |
    |---|---|
    | protein / fat / carb lower bound | protein / fat / carb **minimum** |
    | the 25%-below-maintenance cut limit (`deficitFloor`) | **steady-loss minimum** |
    | BMR × 1.2 (`sedentaryFloorOf`) | **maintenance minimum** |
    | EA-30 | **energy-availability minimum** |
    | `SAFE_MIN` 1400/1200 | **flat safe minimum** |
    | protein and water, paced by the coach | **goals to reach** |
    | calorie / fat upper bound | calorie / fat **limit** (or *upper limit*) |
    | "floored" | *held at the minimum*, *raised to the minimum* |

    The coach prompt (`CoachCard`) forbids both words and must not use them itself, because the model
    copies whatever the prompt feeds it (Jest guard in `__tests__/ai-log.test.js`). The only places
    the words survive are **names you can't change by editing prose**: code identifiers
    (`floorBreach`, `ceilingBreach`, `deficitFloor`, `sedentaryFloorOf`, `Math.floor`), the stored
    value `"floor-majority"`, Supabase columns (`target_fat_floor`, `floored`) and old git branch /
    tag names (`energy-safety-bmr-floor`, `pre-bmr-floor`). Write about them in plain words; name
    them only in backticks.

  Same rule for any other jargon noun: if a plain sentence needs more words, use more words. When the
  founder says a word means nothing to him, that's the signal — fix the word everywhere, not just in
  the reply.

---

## Where the code is

> **Hosting, so nobody guesses again.** The app is served by **GitHub Pages** at
> **https://badbadbadbadger.github.io/Fuel-logging/**, built automatically from the root of `main`
> on every push — there is no build step to run and no dashboard to click. **Cloudflare hosts only
> the AI Worker** (`cloudflare-worker.js`), which deploys separately and by hand; its version IDs
> are UUIDs and have nothing to do with the site. To check what is live, read the deployed worker
> version directly: `curl -s https://badbadbadbadger.github.io/Fuel-logging/sw.js | head -1`.
> ("Fully on Cloudflare Pages" is a *future* commercial-launch prerequisite, not today's setup.)

`main` @ `33a8e8f` is what is **live on GitHub Pages** (sw **v101**, PR #11, the diet-break sync
fixes and one-off repair; the Pages deploy run succeeded 2026-10-12 16:29 UTC — the cloud session
could not curl the site, so confirm with the command below). Before it: `770fd5e` (sw **v99**,
PR #10), `7f6724a` (sw **v98**, PR #9), `86ca332` (sw **v97**, PR #8), `69618b2` (sw **v96**, PR #7),
then `ad8481e` (sw **v95**, PR #5, the stall-rate fix). Before that, `main` @ `ceb9c34` (sw **v94**, PR #3).
Before that, `main` @ `1d6a7ae` (sw **v90**, confirmed by curl 2026-09-16) —
the merge of the cloud session's v89 (`a178e03`, duplicate meal-total row) and this laptop's History
caption removal (`131f0ad`). Verify any time by reading the deployed worker:
`curl -s https://badbadbadbadger.github.io/Fuel-logging/sw.js | head -1`.

Before it: `241bcd6`-onwards is the v86→v88 run (see the Git reference block below), then `bde4098`
(sw **v78**, body-measurement tracking, another session's commit, no rollback tag), then
`ce341ce` (sw **v77**, the intake-scoring feature) — rollback tag **`pre-intake-scoring`**
is the state right before that (`52452a9`, sw v76). Then `7fb31f8` (sw **v74**, removed the "Below your resting metabolism" card);
`d01fe5f` (sw **v73**, the F4 data-loss fix); `d21d7d6` (sw **v72**, the spec split, the scenario
audit and the profile confirmation fix); and `efad462` (sw **v70**), deployed 2026-08-11, which
carried the whole energy-safety workstream (Steps 1–5), the Quick Add fix, the weigh-in reporting
fix, and the AI capture follow-up fix. Rollback tag **`pre-energy-safety`** is the state before the
workstream (`88a283a`, sw v56, the BMR × 1.2 maintenance minimum alone). The branch
`energy-safety-bmr-floor` is merged and can be deleted once the device test passes.

**Three user-visible changes went out in v69–v70 and none has been seen on a phone yet:**
1. The weight card no longer says *"your logged results match the estimate"* when it has in fact
   refused to lower the target — it now says the scale disagrees, and why.
2. The stall card reports how long the scale has really been flat, not a fixed "three weeks".
3. AI capture asks portion questions in units the food has (glasses / spoons / hand sizes) and
   never asks about an item under 75 kcal.

**Deployed ≠ verified on a device.** The UI suite now covers Part B of `DEVICE-TEST.md`, so the
behaviour is verified in a real browser — but nothing here has been used on a real *phone*, and the
suite cannot speak to iOS Safari, PWA install, service-worker cycling or haptics.

| Step | What changed | State |
|---|---|---|
| 1 | Flat BMR×1.2 → a 4-chip lifestyle (NEAT) multiplier, 1.20–1.55, seeding a believable target | ✅ live |
| 2 | Adaptive TDEE converges properly (no more cap-pinning) + the app *invites* weigh-ins | ✅ live |
| 3 | A workout's calories spread forward over 3 days instead of unlocking the same day | ✅ live |
| 4 | A body-sized **steady-loss minimum** replaces the flat safe minimum; energy availability becomes a **warning**, not an override | ✅ live |
| 5a | A cut runs as **load-weighted blocks** that prompt a diet break (file 02) | ✅ live |
| 5b | A break is **time not cutting** — the load bar drains while you rest; plus the **stall check**; minus the rolling-year track (file 03) | ✅ live |
| 5c | **The auto-lowering fix** — the app only lowers its estimate of what you burn when you're *not* cutting (file 04). The original harm, closed. | ✅ live |

---

## The energy-safety feature files — what's actually left

The `features/energy-safety/` numbering confuses everyone (it confused us). Plain state:

| File | What it does | State |
|---|---|---|
| 01 energy-availability minimum | steady-loss minimum + low-fuel warning | ✅ live |
| 02 cut cycling | load-weighted blocks + diet-break prompts | ✅ live |
| 03 the break bar | a break is just *not cutting*; the load bar drains pro-rata over 14 rest days, + the stall check | ✅ live |
| 06 weigh-in engagement | invites check-ins, cadence picker | ✅ live |
| 07 smoothed earn-to-eat | workout kcal spread over 3 days | ✅ live |
| **08** maintenance minimum (was "04 first half") | *Maintain* never below BMR × 1.2 | ✅ live |
| 04 **second half** — *"the auto-lowering fix"* | the app only lowers its estimate of what you burn when you're *not* cutting | ✅ live |
| 05 symptom check | asks how you're feeling after a long under-eat | 🗄️ **SHELVED** (founder, 2026-08-09) |

> **Terminology fix:** earlier notes called the last unbuilt half of file 04 **"04-rest"**. That name meant
> nothing. It is **the auto-lowering fix** — use that. It was the exact mechanism that caused the founder's
> harm: `runCalibration` read *"weight went up while eating in a deficit"* as *"your metabolism is slower"*
> and lowered the target. Water, glycogen and a full gut look identical to fat gain over one week.
> **Closed 2026-08-09** — the correction is now one-directional while cutting (`ENERGY_MODEL.md` §5.4).

**Note on `@draft` tags:** 06 and 07 still carry `@draft` and 04 says so in a comment, but **their code is
built**. The tag is stale, not a to-do. Clear the tags during the device test (`DEVICE-TEST.md`).

---

## Right now

**Session 25 (cloud, 2026-09-26) — v91–v94, PR #3, merged as `ceb9c34` and live.**
- **v91 — coach jargon.** `CoachCard`'s prompt no longer uses the banned words (it used them to describe the protein
  and water goals, and the model echoed them) and has a rule forbidding both. Guard: `__tests__/ai-log.test.js` scans every string the
  prompt is built from. Spec: `coach/01` +1.
- **v92 — photo meal names.** `AI_PHOTO_PROMPT` asks for a `"meal"` name; `AILog` keeps it in
  `mealName` state; `logAll` uses `photoMealName(mealName, desc, items)` for photos (defined next to
  `dropDuplicateTotalRow`, so the Jest lift picks it up). Spec: `logging/05` +3. Suite:
  `e2e/photo-meal-name.spec.js` (44a–b).
- **v93 — the banned word, on screen.** The custom-target note, the steady-loss *Why?* and the
  minimums card reworded (`targets/03` updated). No test pinned any of the three strings.
- **Docs:** this file, `DOCS.md` (6.9.3, §15, §20, §5/§7 coach rows, §37), `DEVICE-TEST.md`
  (new block; the stale v72 header fixed), `PLAYWRIGHT-PLAN.md` (152, cloud how-to-run, suite 44),
  `features/README.md` (469).
- **Then the internal sweep:** the banned word was replaced across every doc, spec, persona,
  code comment and test name with the plain vocabulary in the house rules below. Three spec files
  renamed (`energy-safety/01-energy-availability-minimum`, `energy-safety/08-maintenance-bmr-minimum`,
  `targets/03-macro-minimums`). The sweep found one more on-screen use (Profile's *"Held at your
  minimum maintenance"* note — now *"the adaptive adjustment stops here"*), so **v94**.
- **Not done:** no output check on coach tips for the banned words (prompt rule only). **No DB change.**

**Session 24 — v89 (cloud) merged with v90 (laptop); both live.** Two threads met on `main`:
- **Cloud, `a178e03` (PR #2, Sonnet 5 session):** `dropDuplicateTotalRow` (app.jsx, next to
  `statedTotalsItem`) filters every AI Log model reply. A row goes only when its kcal, protein,
  carbs **and** fat each match the sum of every other row within 5% (min 1), and only when there
  are at least two other rows — so a lone stated-totals row and a two-item meal can't trip it.
  Applied at the one merge point in `AILog` (the re-estimate paths return a single item, so there
  is nothing to sum against). Tests: 7 in `__tests__/ai-log.test.js` (lifts the real function),
  3 in `e2e/duplicate-total-row.spec.js` (stubs the worker with the exact 7-row lunch; asserts six
  rows, TOTAL 744 not 1488, and the logged record). The commit went straight to code + tests —
  no spec, no doc. **Spec written after the fact on instruction**: `logging/06` +9 scenarios
  (10→20; index 455→465), header records the order of events, the recogniser finding and the
  founder's decision on it (roughly-marks = a guess; ignored). **No DB change.**
- **Laptop, `131f0ad`:** History → Daily Average lost its two-line footnote; the week-on-week
  weight figure lost its caption. `completeDaysInWin` removed with it (its only job was "7 of 7").
  `features/history/01` FL-005 and FL-002 scenarios rewritten first, each with the reason the
  line went. `e2e/history-averages.spec.js` 36b and 38b now assert the absence. **No DB change.**
- **Merge `1d6a7ae`:** no conflicts (the cloud touched app.jsx ~4967/~5301, this ~5800/~6420), but
  both had bumped sw to v89 and both had rebuilt `app.js`, and the text-merged `app.js` was three
  lines off a real build — so: rebuild from merged `app.jsx`, sw → **v90**, Jest 437/437,
  Playwright 150/150 on the merged tree, push. Pages picked it up; curl reads v90.
- **Docs brought current this session:** this file, `DOCS.md` (header 6.9.2, §37 changelog),
  `DEVICE-TEST.md` (a *New in v89–v90* block), `PLAYWRIGHT-PLAN.md` (150, the two renamed rows,
  the new suite).

**Session 23 — the 15 Sep bug batch, v88 (`features/logging/00-bug-report.md`), sent from the phone
through Remote Control.** Three bugs; the headline finding was not in the report. `searchOFT` ran
after every AI reply and replaced any row Open Food Facts returned a product for — a free-text
search, first hit, that product's serving, fixed confidence 98, the AI's name kept — in three
places (`AILog`, `MealForm` re-estimate, `EntryEditor` re-estimate). Removed; `FoodSearch` keeps
its own OFF lookup (user picks from a list). `AI_PROMPT` gained: no-added-fat words → no cooking
fat; scale to stated weight; kcal ≈ 4P+4C+9F (alcohol the exception, and the check is the model's,
not the client's — beer); a typed number is a fact about its item; don't ask what the text answers.
`parseStatedTotals` / `statedTotalsItem` (app.jsx, next to the prompts): a full typed totals line
(kcal + P/C/F; single letters need a colon) short-circuits `estimate()` — one row at 100%, no
worker call, no follow-ups; `logAll` names the entry after the food via an in-memory `stated`
flag. `kcalCardLabel` (next to `cutCalorieScore`): over → OVER BY, else REMAINING; "JUST OVER" is
gone from the CONSUMED card only. Specs `logging/06`, `logging/07`, `dashboard/01` (amended, 5→8
scenarios). Tests: `__tests__/ai-log.test.js` (lifts the real regexes + static guards on the
removal and the prompt), `kcalCardLabel` mirror in `logic.test.js`, `e2e/stated-totals.spec.js`,
`e2e/calorie-card-label.spec.js`; `entry-editor.spec.js` 32e inverted (OFF baited, never called),
`ai-followups.spec.js` tripwire. Docs: `DOCS.md` (header 6.9.1, §AI Meal Log, §37 changelog),
`features/README.md`, `DEVICE-TEST.md`, `PLAYWRIGHT-PLAN.md`. **No DB change.** sw v87→v88.

**Session 21 — body-measurement tracking (v78, `bde4098`, another session) and the docs to match.**
A weekly neck/waist (+hip for women) tape entry computes body-fat % by the US Navy method
(`navyBodyFat`) and feeds the profile's `bodyFat` field via `syncedBodyFat()`, off a rolling average
(`bodyFatRollingAvg`, `SYNC_GATE` readings) not a single reading. The move reuses `runCalibration`'s
cutting-aware asymmetry rather than new machinery — leaner applies promptly, leaner-looking *while
cutting* is capped — so a genuine recomposition can't stall the app's own lean-body safety check.
`formula` (`male`/`female`) is stored per row so a later sex change ages old-formula readings out of
the trend window instead of averaging two formulas together. Built through a three-round persona
swarm; the debate also introduced `personas/engineering.md` (data-integrity review hat). Also fixed
the dashboard weight-trend badge — it compared two raw points, so one noisy day could read as a gain
during a real loss; now the 7-day rolling average. **DB:** the `body_measurements` table (+ RLS,
policy, index) was created live on 2026-09-10, confirmed via `information_schema` — until then,
measurements saved on-device and synced silently nowhere (no cascade — it's its own upsert). Docs
brought current in this session: `DOCS.md` §8 (macros superseded note), §12 (the feature), §17
(body-fat chart), §29 (`body_measurements` table + `syncBodyMeasurements`), §31 (a new **"statements
applied to the live database"** log), §37 (two changelog entries — this and intake scoring), header
→ v6.8 / sw v78.

**Session 20 built the intake-scoring feature end to end and shipped it as v77.** New role-based
scoring functions in `app.jsx` (`proteinDayScore`, `calorieDayScore`, `fatDayScore`, `carbsDayScore`,
`weeklyIntakeScore`, `heroFor`) replace the old flat 5g/15g-over MACROS colouring — a macro's colour
now depends on what it actually is: protein and fat-minimum are minimums (under is the penalty), fat also
has an upper limit, calories is the master constraint per mode, carbs is pure flex. Two founder decisions
closed the spec's `@founder-blocking` items: a week where a safety minimum held the target up on 4+ of
7 days reads as "cut" outright rather than comparing against a target that was never real; unlogged
days are excluded from the weekly average (never counted as a favourable zero), with the summary
always stating how many of the 7 days it's built from.

**Then a background multi-persona swarm review ran** — QA-automation, Critical-Thinking,
Nutrition-Coach, Design-Lead, Anti-Metaphor and Engineer, each reading and responding to the others'
reports (full transcript's own trail lives in `features/dashboard/04-intake-scoring-swarm-review.md`
and the feature file's own headers). It found and fixed three real bugs no unit test could have
caught: the fat minimum was judged flat from the first meal onward, so a perfectly on-plan
breakfast could read a red "FAT · Add some healthy fats" all morning; the weekly majority-held-up
override graded whether the *target* had been held up at a minimum rather than what was actually eaten, so a week
with nothing logged, or a week of logged binges, could both read a green "real cut"; and TODAY and
THIS WEEK's own last segment could show different colours for the same day. New Playwright file
`e2e/intake-scoring.spec.js` (10 tests) asserts the screen, not just the arithmetic, for all three —
`__tests__/logic.test.js` still owns the numbers.

**The TODAY ring itself got one more fix, from the founder driving it on a live screenshot.** Its fill
used to be `nowHour / 24` — the wall clock — so a red ring that wasn't full read as "the day isn't
over" rather than "you're a long way short," and a fat-minimum breach hid an equally real protein
shortfall behind one hero word. It's now three segments, protein/carbs/fat, each lit by that macro's
own score — the same segmented-by-item idea the weekly ring already used, applied to today.

**Supabase migration:** `history_snapshots` gained `target_kcal` / `target_protein` / `target_fat` /
`target_fat_floor` / `floored` (5 `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` lines, run live via the
Dashboard SQL Editor, confirmed via `information_schema.columns` before any code wired to them — see
the gotcha below). This also fixed a real historical-accuracy bug: past days used to be graded by
reconstructing targets from *today's* profile instead of using what actually applied that day; the
`hist`-snapshot effect was relocated to after `targets` is computed so each day now stores its own
real target.

Committed as `ce341ce`, pushed, deployed. Rollback tag **`pre-intake-scoring`**. Two now-stale spec
files were marked `@superseded` rather than deleted (`dashboard/01-calorie-tolerance.feature`,
`02-macro-tolerance.feature`) — deleting them is the founder's call, still open. **Not yet done:**
the phone check (in progress), and a `SAFE_MIN` flat-1400/1200-minimum redesign the founder reopened
mid-session and then re-parked, tracked in `04`'s own header.

**Session 18 split the feature specs into one file per feature.** `features/fuel-log.feature` was
1,065 lines and 25 features in one file; it is now 32 files across eight topic folders, indexed by
**`features/README.md` — start there when you want to read a spec.** `features/ai-capture.feature`
was promoted to `features/logging/05-ai-meal-capture.feature` (it held the richer spec while calling
itself non-authoritative), and the BMR × 1.2 maintenance minimum moved to `energy-safety/08` beside the
workstream it belongs to. Every line was verified against the originals; the only content that
changed is four assertions carried across, each marked in place. These specs are documentation, not
tests — the split could not affect the app.

**Then every scenario was audited against the source.** All 260 trace to real code except the 11 in
`energy-safety/05`, which is shelved on purpose — spec and code agree. Three gaps turned up and all
three are closed: the sex-change confirmation now says **✓ TARGETS UPDATED** instead of a generic
"saved" (it moves your safe minimum by 200 kcal, which "saved" never told you); a haptics example
pointing at the deleted "reset to defaults" button was removed; and `setup/supabase-schema.sql` was
missing the `food_logs.conf` + `elements` columns that `syncFoodLogs` writes on every upsert — **the
live database has them** (confirmed 2026-08-16), but a fresh setup from that file would have rejected
every food-log sync.

Copy drift is closed too, and it was smaller than first reported: three lines, not a sweep. The soft
nudge and the hard prompt now quote what the app actually renders ("a couple of weeks at maintenance",
not "2 weeks" — the button commits to a fortnight, the sentence deliberately doesn't), and `coach/02`
now says the pace verdict is `ahead`, which is the value `paceVerdict` really hands the prompt. The
other flagged lines were never drift: `"11 weeks"`, `"day 5"` and the like are rendered from templates,
so the specs were right to state what a reader sees.

**Session 17 covered "edit a logged entry" and found a real bug.** Six new Playwright tests take the
five scenarios of *Feature: Edit a logged entry in place* (`features/logging/01-edit-entry.feature`) —
including the premium AI re-estimate and its Open Food Facts cross-check (the cross-check was
removed on 2026-09-15 — `features/logging/07`). Suite was **63/63** then.

Writing them surfaced **F4**: `EntryEditor` fills the macro fields straight from the AI with no
validity check, so a parsed-but-empty response shows `NaN`, still claims *"✓ Updated"*, and saves the
meal as **0 kcal**. `MealForm` has guarded exactly this since v6.7; the editor was never given the
same guard. Reproduced and shelved at the time; **fixed in v73 on 2026-08-26** — full write-up in
`PLAYWRIGHT-PLAN.md` §Findings, which is still the single list of everything the suite has found.

**Session 16 fixed Quick Add and built a UI test layer.** The "Reset to defaults" button that wiped a
whole meal library on one tap is gone, deletes now propagate to the cloud instead of silently
resurrecting, and a one-time revive restores what the button wiped (`DOCS.md` §37). Deployed as
sw **v68**. Then **57 Playwright tests** through the preview harness, covering all of Part B plus a
render/theme smoke pass — see **`PLAYWRIGHT-PLAN.md`**.

That run found **no production bugs**, but three defects worth knowing: the harness never applied a
saved theme (it had borrowed `index.html`'s CSS but not its theme init — *fixed*); `DEVICE-TEST.md`
seeded a **UTC** day key while the app reads a **local** one, which silently mis-seeds between 00:00
and 00:59 BST (*fixed*); and its B6 fixture cleared the stall check's history requirement by exactly
one weigh-in (*fixed, now 30 days*).

**Session 15 shipped the whole workstream.** Built file 03, rewrote and built file 04, shelved 05,
merged to `main` and deployed. Jest **213/213**, sw **v65**. The remaining job is `DEVICE-TEST.md`.

**Two bugs were caught by actually running it, not by the tests** — both worth remembering, because
213 green unit tests said nothing about either. (1) The preview harness had **no theme CSS at all**,
so every colour variable resolved to nothing and the UI flattened to white-on-dark; it now borrows
`index.html`'s block instead of keeping a copy that would drift. (2) The break bar announced *"ON A
BREAK · STARTING TODAY — about 14 days to fully recharged"* **on a fresh install with nothing logged**,
because Cut is the default mode, so opening the app for one day opened a block — and the pro-rata drain
then needed a full fortnight to clear that one day. Fixed with `CUT_BAR_MIN_LOAD` (7): the counter still
runs from day one, but the app stays quiet until there's about a week of real cutting to talk about.

**What file 03 does.** A break is simply **not cutting** — the mode picker is the only mode surface, nothing
ever switches for you, and there is no break state to fail at. 02's cut load became a **bar read in two
directions**: it fills while cutting and drains while not, by `loadAtBreakStart × (1 − restDays ÷ 14)`,
so 14 rest days clear any block, 7 clear half, and a partial break keeps its dent. Maintain and Bulk
drain identically. One guarded action (back to Cut mid-break, only past the soft threshold — Bulk never);
one "Recharged" card that self-retires after 3 days, then silence.

**Two things changed at proofread, both the founder's calls.** (1) **The rolling-year track is gone** —
`CUMULATIVE_CUT_ESCALATE` / `MAINTENANCE_DECAY` removed outright. It escalated after ~a year of dieting,
which measures the wrong thing: harm tracks energy availability and bodyweight lost, not calendar time
under a mild deficit. (2) **The stall check replaces it** — cutting 3 weeks with a flat scale opens 02's
soft nudge with blameless copy ("your loss has stalled"). That's the honest trigger, and it aims at the
person who needs it rather than at everyone who's been at it a while. Full reasoning: `ENERGY_MODEL.md` §5.3.

**Session 15 then rewrote file 04 in plain English and BUILT it — Step 5 is complete.** Jest **213/213**,
sw **v65**. The rewrite found that three of 04's four protections had already shipped, and that its draft
contradicted 03 in two places (a card with mode buttons; a duplicated break recommendation) — both fixed.
The one real piece left was **the asymmetry**, and it closes the original harm: *the app only lowers its
estimate of what you burn when you are NOT cutting.* While your target sits below maintenance a
disappointing scale never moves the number down — not on a gain, not on a stall. In Maintain or Bulk it
does, because there the evidence is clean. Raising is never slowed. Nothing is lost: an over-estimate
surfaces as a stall → the stall check suggests a break → a break is Maintain, where the correction runs.
Two new cards: *"Weight up while eating less than maintenance"* and *"Below your resting metabolism"*.
Reasoning: `ENERGY_MODEL.md` **§5.4**.

**What 02 does, in one paragraph.** A cut is measured as **cut load**, not calendar days: each day is
weighted by how deep the deficit is, so a gentle cut runs much longer before prompting a break and an
aggressive one is cautioned sooner (~24 / 12 / ~9.5 real weeks at a 10 / 20 / 25% deficit). Whether a day
counts comes from the **declared daily mode** plus a weight-trend backstop — **never from food logs**, so
not logging can't quietly stop the clock. Cards show **real elapsed weeks**, never load. Reasoning and the
rejected alternatives (a 42-day universal cut default; a sleep/fatigue traffic light; folding training load
into the term) are in **`ENERGY_MODEL.md` §5.2** — don't re-litigate them without new evidence.

**Where 02 and 03's code lives** (so you don't have to search): `app.jsx` — constants + `dayCutLoad`,
`cutThresholds`, `trendLossFrac`, `stepCutBlock` (the drain lives inside it), `accrueCutBlock`,
`cutPromptFor` (the stall lives inside it), `cutBarFor`, `cutGuardFor`, `rechargedCardDue` in one
commented block after `runCalibration`; state (`cutBlock`), daily accrual effect and `startDietBreak` in
`App`; the bar, the Recharged card and the two prompt cards in `Dashboard` next to the Step 4 warnings;
the guard confirm sits under the mode picker; `syncCutBlock` beside `syncProfile`.

**✅ 02's known deviation is closed.** The prompt button now honestly says **"Start a 2-week break"** —
it switches to Maintain, and the drain gauge is the tracked feedback that makes the promise true.

**⚠️ Soft spot in 02, deliberately left.** When the scale says you're cutting but the mode says "Maintain",
there's no prescribed deficit to measure, so the day accrues at the reference rate (1.0) rather than a
measured one. It's a guess, commented at the accrual site. Fixing it properly needs the 7700 kcal/kg figure
that §4 warns against leaning on.

---

## Next up (in order)

00. **◀ Phone-check v91–v94** (live since 2026-09-26) —
   `DEVICE-TEST.md` → *New in v91–v94*: a few coach refreshes with no "floor"/"ceiling"; a photo
   meal logged as one entry carries a food name, not "Photo meal"; the reworded target notes.
0. **◀ Phone-check v89–v90, and finish v88's** — `DEVICE-TEST.md` → *New in v89–v90* (the
   six-item lunch with a trailing estimate block → six rows, not seven; History 7 Days → nothing
   under the four tiles, nothing under the weight figure) plus the two boxes still open under
   *New in v88* (the 47-over card; the 98% diagnosis check). The parked nice-to-have (flag a >10%
   disagreement between the AI and typed totals) is the founder's — "I will think about that
   again", 2026-09-15 — not a to-do.
   **Decided 2026-09-16, nothing to build:** a total typed with "roughly" marks (`≈700 kcal`,
   `~71g`) is a guess, not a stated fact — the app ignores that line and the AI works out each
   food, which is what it does today. Plain numbers (`700 kcal, protein 71g`) are still taken as
   the meal. Recorded in `06`'s header. (First asked in code terms and he had no idea what it
   meant; re-asked as two mock-ups of the AI Log screen — that is the form a decision has to take.)
1. **◀ Finish the energy plan** (`ENERGY_MODEL.md` §5): ✅1 activity · ✅2 adaptive-TDEE (+06) · ✅3 smooth
   earn-to-eat · ✅4 energy-availability minimum · ✅5a cut cycling (02) · ✅5b the break bar + stall check (03) ·
   ✅5c the auto-lowering fix (04). **Step 6 (file 05, the symptom check) is SHELVED** — the founder
   called it on 2026-08-09, after the structural protections that it sat on top of had all landed.
   **The energy plan is therefore done.** What remains is the `cut_break_load` SQL and the
   **batched on-device test + deploy of every feature file** (2 below).

   > **Why shelving 05 is defensible, so nobody reopens it on a hunch.** 05 was the self-report layer:
   > ask the user how they're sleeping/feeling after a long under-eat, then point at a doctor. Everything
   > underneath it now exists and works without asking anyone anything — the steady-loss minimum, the
   > low-fuel warning, the BMR × 1.2 maintenance minimum, load-weighted cut blocks with break prompts, the
   > stall check, and the auto-lowering fix. The one line 05 uniquely owned — *"if you're feeling run
   > down with it, it's worth talking to a doctor"* — is already in the hard break prompt. What is
   > genuinely lost is the ability to catch someone whose numbers look fine but who feels awful; that
   > needs data the app doesn't have and would have to ask for. Worth revisiting only if real usage
   > shows people sailing past every structural guardrail.
2. **◀ Phone-verify the two dashboard features (v77 intake scoring + v78 body measurements).** Fully
   close and reopen the installed PWA first. For intake scoring, watch for the three bugs the swarm
   review found and fixed once (see "Right now" / the v77 note): a false red "FAT" hero mid-morning
   on an on-plan day; a week ring that disagrees with what was actually logged; TODAY and THIS WEEK's
   last segment showing different colours for the same day. For body measurements, log one and
   confirm it syncs to Supabase and the History body-fat chart draws. Then: clear `features/body/01`'s
   `@wip` tag, decide the two `@superseded` spec files, and decide whether to pick the `SAFE_MIN`
   redesign back up.
3. **◀ Device-test the live release** — the checklist is **`DEVICE-TEST.md`**, written for this go-live
   and deletable once done. It covers what you can check in normal use on your phone, plus Chrome
   console snippets for the time-dependent surfaces (cut blocks, the drain, the guard, the stall) that
   need weeks of history and will otherwise never appear. **Sign out or use incognito before seeding** —
   block state syncs to Supabase and would overwrite your real row. **Fully close and reopen the PWA
   first**, or you're testing v56. When green, clear the stale `@draft`/`@wip` tags and **bind
   `RATE_LIMIT` KV** (blocker below).
4. **🗓️ carb minimum** (deferred): hold carbs at 2 g/kg bodyweight on aggressive cuts, reducing **fat** first
   (to its 0.6 g/kg hormonal minimum). Its blocker (the energy-availability minimum) is built — but "aggressive cut" now needs
   redefining, since a preset can't go deeper than 25%; it really only applies to typed custom targets.
5. **Build: more badge categories** (`DOCS §23`: Protein King, Cut Champion, Bulk Mode, Balanced) — reuses
   the v6.5 tier + celebration engine.
6. **Optional / legal:** Cloudflare cron trigger (`LEGAL §13` step 4) — also drives the Supabase keep-alive
   ping; use **every-3-days** `0 3 */3 * *`, not weekly. Test "Download my data" (`§13` step 6) — ⚠️ **never**
   test "Delete my account" on your real account. Pre-Play: Art. 9 consent-wording review (`§7` 7g) + ICO fee
   & PO-box address (risk **R7**).

---

## Reference — operational facts (don't lose these)

**Git**
- `main` @ `ceb9c34` = **live on Pages** (sw v94, PR #3: coach plain words, photo meal names, the
  jargon sweep). Before it, `main` @ `1d6a7ae` (sw v90). It merges `a178e03` (cloud, v89: duplicate
  meal-total row dropped, PR #2 from `claude/online-status-check-x8cni3`) with `131f0ad` (laptop:
  History captions removed). No rollback tag was cut for v89 or v90.
- The v88 run sits directly under it — rollback tag **`pre-ai-log-bugfix`** is the last commit
  before the 15 Sep AI Log batch.
- `241bcd6` = the History/dashboard bug batch (sw v86). Rollback tag
  **`pre-history-bugfix`** = `2a9de4c`, the last commit before any of it.
- `2a9de4c` = body measurements in History + CSV export (`features/body/02`, sw v81). It was sitting
  **uncommitted** at the start of session 22 and was committed as a baseline before the bug batch
  touched the same lines; no separate tag was cut for it.
- `bde4098` = body-measurement tracking (`features/body/01`, sw v78). No rollback tag was cut for it
  (another session's commit); `ce341ce` / `pre-intake-scoring` is the nearest clean point before it.
- `energy-safety-bmr-floor` carries Steps 1–5a committed (`2209548` = file 02, `d509d86` = its docs).
- Rollback tags: **`pre-ai-log-bugfix`** (pre-v88 `main`, sw v87) · **`pre-history-bugfix`** (pre-v82 `main`, sw v81) · `pre-intake-scoring` (pre-v77
  `main`, sw v76) · `pre-energy-safety` · `pre-bmr-floor` (pre-fix `main`) · `pre-ai-capture-v67` ·
  Phase B → `8622d24`.
- Parked branch `targets-bmr-floor-wip` was **deleted** — superseded, don't resurrect it.

**Gotchas that have already cost time**
- **⚠️ Never re-run `setup/supabase-schema.sql` whole** on the live database. `CREATE POLICY` has no
  `IF NOT EXISTS`, so it fails with `42710` — and because the SQL Editor runs the file in **one
  transaction**, that abort **rolls back every `ALTER TABLE` above it**, so columns you believe you added
  silently don't exist. Run only the `ALTER TABLE` lines, then confirm via `information_schema.columns`.
  Nothing in the file deletes data. (The file's own header now says this.)
- **⚠️ Adding a field to an upsert before its column exists 400s the WHOLE table's sync**, silently —
  not just that field. Column first, wiring second. Always. **This has now bitten twice**, most
  recently on 2026-09-11: v79 shipped writing `history_snapshots.workout_bonus` before the column was
  run, so *no daily history synced at all* until it was — every field, every day, failing quietly
  inside `syncUpsert`'s `try/catch`. The schema file's own comment said to run it first. If a build
  adds a sync field, the `ALTER TABLE` goes in **before** the deploy, and gets confirmed via
  `information_schema.columns` — see `DOCS.md` §31 for the log of what has actually been run live.
- **⚠️ PWA cache:** an installed PWA serves the **old bundle** until a full SW cycle — backgrounding isn't
  enough. Fully close & reopen, or hard-reload. (Bit us mid-test with a stale "0.72%".)
- **⚠️ Launch blocker (not code):** the worker's `RATE_LIMIT` KV namespace is **unbound**, so the daily AI
  cap is a no-op — and vision/photo calls cost more than text. Bind it (worker → Settings → Bindings → KV,
  var `RATE_LIMIT`) and keep the Anthropic Console spend cap. (launch hat)
- **Abandoned — do not re-debug:** web haptics. `navigator.vibrate` is a silent platform no-op on mobile
  Chrome / Pixel 7; `haptic()` is left as a feature-detected no-op.

**Cloud sync state**
- ✅ **Synced:** weight, height, body fat, sex, consent columns, `activity`, and the cut-block columns
  (`cut_block_start`, `cut_block_load`, `cut_break_load`, `last_break_end`) via `syncProfile` /
  `syncCutBlock` and the pull-merge. The **rest-day count is derived, not stored** —
  `offRun = 14 × (1 − load ÷ breakLoad)` on pull, so there's nothing extra to drift.
- ✅ **`cut_break_load` was run on Supabase 2026-08-09.** Every synced column above now exists.
- ✅ **`history_snapshots` gained `target_kcal`/`target_protein`/`target_fat`/`target_fat_floor`/
  `floored` on 2026-09-09**, via `syncHistory` push and `pullFromSupabase`'s `fullHist` pull.
  Confirmed live via `information_schema.columns` before the code was wired to them.
- ✅ **`body_measurements` table created on Supabase 2026-09-10** (`CREATE TABLE` + RLS + policy +
  index, run as an isolated block, confirmed via `information_schema`). Columns `neck, waist, hip,
  formula, computed_bf`; unique on `(user_id, date)`. Push `syncBodyMeasurements`, pull in
  `pullFromSupabase`. The note / mute / nudge keys stay **local-only** (see `DOCS.md` §5, §31).
- 🪦 **Retired:** `cut_load_year` — the column still exists but nothing reads or writes it (file 03
  removed the rolling-year track). Left in place deliberately; safe to drop by hand if you ever want to.
- ⚠️ **Still local-only:** `weighCadence` (no column), `weigh_nudge_dismissed`, `tdee_adj_log`, and the
  cut-block *working* fields (accrual cursor, prompt dismissals, `rechargedOn`) inside the `cut_block` blob.

**Shipped + verified**
Phase B compliance (consent gate + `/delete-account` + dormant sweep, LIVE 2026-06-10) · session-3 features
#2–#8 · v6.3 per-field units + allergen safety fix · v6.4 light mode · v6.5 celebration engine · v6.5.1
manifest/icon fix · v6.6 meal data-integrity + Separated-confidence · v6.7 AI voice/photo capture (live,
device-verify pending). Product detail + changelog in `DOCS.md`.

---

## Working conventions

**Specs before code.** Each `.feature` file is proofread by the founder, then built to its **NUMBERS
CONTRACT**: worked examples are *derived* from named policy constants, Scenario Outlines use contrasting
rows so a value can't be hardcoded, exact numbers are owned by `logic.test.js`, and steps assert observable
outcomes rather than implementation.

**Hats.** `personas/` holds reusable chat personas — invoke by name. `Admin` (docs), `coach` (nutrition
science — **use for anything advice-touching**), `QA` (BDD/Gherkin), `design`/`UX`, `privacy-counsel`
(legal), `launch` (store submission). The coach hat has a standing veto on health copy.

**Device testing stays BATCHED** — one pass at the end, not per feature.

## Which doc, when

| Open this… | …when you want |
|---|---|
| **START-HERE.md** (this) | where am I / what's next |
| **ENERGY_MODEL.md** | the target-energy model (seed→calibrate) + the ordered energy-safety build plan |
| **SECURITY_ROADMAP.md** | the master phase plan (0 → F) + threat model |
| **LEGAL_ROADMAP.md** | privacy/compliance detail (Phase B), deploy checklist, risk register |
| **DOCS.md** | how the product works — features, design system, changelog, backlog |
| **ARCHITECTURE_REVIEW.md** | known issues & severities |
| **SETUP.md** | how to build / run / deploy locally |
| **personas/** | the reusable chat hats listed above |

---

## How this file stays current (the contract)

This file is the **single source of truth for "where we are."** To stop it drifting:

- **Only `▶ THE ONE NEXT ACTION`, `Right now` and `Next up` are volatile** — they're the session leave-off
  note. Everything durable lives in the owning roadmap; this file points at it.
- **Claude will proactively prompt** you to refresh this file (and flag any other doc that needs updating)
  whenever status changes or a session wraps. You can also just ask for "a docs update" any time.
- **When you finish a chunk of work,** update: this file's three volatile blocks, the relevant checkbox in
  the owning roadmap, and the `DOCS.md` changelog if product behaviour changed.
