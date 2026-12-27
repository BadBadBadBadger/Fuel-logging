# Device test — the standing on-phone checklist

**This was written as a one-time checklist for the 2026-08-10 go-live and told you to delete it when
done. Three releases later it is still here, still accruing items — so it is a living doc now, and
re-stamped as one (2026-08-16).** It survives because most of it cannot be automated: this phone,
iOS Safari, PWA install, service-worker cycling, haptics, and whether the cloud actually obeys.
Everything durable about *why* still lives in `ENERGY_MODEL.md` / `DOCS.md`.

**Which version you should be on:** the newest *"New in vNN"* block below names it (currently
**v119**, 2026-11-25). The site is served by
**GitHub Pages** at https://badbadbadbadger.github.io/Fuel-logging/ (built from the root of `main`
on every push; Cloudflare hosts only the AI worker). *This line used to name v72 and a fixed commit
and went stale for twenty releases — it no longer names one.*

> ### Before anything else
> An installed PWA serves the **old bundle** until the service worker fully cycles. Backgrounding the
> app is not enough. **Fully close it and reopen** (or hard-reload in the browser). If the version
> below doesn't match, you're testing the old code and everything after this is meaningless.
>
> To check: Settings → scroll to the bottom, or in Chrome devtools console:
> `caches.keys().then(console.log)` → expect the `fuel-log-vNN` of the newest block below.
>
> To check what is *deployed* rather than what your phone is holding, read it straight off the host:
> `curl -s https://badbadbadbadger.github.io/Fuel-logging/sw.js | head -1`

> ### Part B is now automated — run it before you run it by hand
> `npm run test:ui` covers B1–B6 in about twenty seconds, in a real browser, and re-runs any time
> (**67 tests** as of v72). **Do that first**: if something is broken it's far cheaper to find it
> there. What it cannot tell you is anything about *this phone* — iOS Safari, PWA install,
> service-worker cycling, or haptics. That is what the checklist below is still for. Status and
> coverage: `PLAYWRIGHT-PLAN.md`.
>
> The B1–B6 snippets are kept anyway, because reproducing a fault by hand is how you debug one —
> see "When something looks wrong" at the foot of this file.

---

## What actually changed

Nine months of deficit walked your target down. That's what this release exists to stop.

| # | What you should see | Where |
|---|---|---|
| 1 | Targets built from a **lifestyle activity** answer, not a flat sedentary guess | Profile |
| 2 | Adaptive TDEE that converges instead of sticking at its limit; the app **invites** weigh-ins | Dashboard |
| 3 | A workout's calories **spread over 3 days** instead of unlocking all today | Workout card |
| 4 | *"Eased to a steady pace"* and *"Low on fuel today"* — body-sized protections | Dashboard |
| 5 | A cut measured as **load**, prompting a break at ~24 / 12 / ~9.5 weeks (10 / 20 / 25% deficit) | Dashboard |
| 6 | A **break bar** that fills while cutting and drains while you don't | Dashboard |
| 7 | The app **only lowers its estimate of what you burn when you're not cutting** | invisible, by design |

---

## Part A — normal use, on your phone, today

These need no setup. Work down the list; anything that looks wrong, note the screen and move on.

- [ ] App opens, dashboard renders, no blank screen
- [ ] **Light / dark / system** switcher works, and survives a reload
- [ ] Profile → the four **lifestyle chips** are there, and changing one moves your target
- [ ] Your target looks **believable** — not hundreds of calories off what you'd expect
- [ ] Log a food item — lands in today's list, macros update
- [ ] Log a workout — check the copy says the calories are **spread forward**, not all added today
- [ ] Weigh in — accepted, trend updates, no scary messaging
- [ ] Switch **Cut → Maintain → Bulk** — target moves sensibly each time, no confirm interrupts you
- [ ] Nothing mentions breaks, recharging or stalls **at all** (you've no cut history yet — silence is correct)
- [x] **"Below your resting metabolism"** — resolved: the card was removed in v74, see the foot of
      this file. Nothing should comment on a cut target being under BMR.
- [ ] **Profile → "Start clean"** — if your adaptive adjustment is non-zero, the reset button is there, asks "are you sure", and works

### New in v119 — Last 7 days dots graded the right way round (2026-11-25)
- [ ] Today → LAST 7 DAYS: an on-target cut day is a green dot, a little over is amber
- [ ] A day well over is red; Maintain/Bulk days stay grey

### New in v118 — Badges in the v2 look (2026-11-22)
- [ ] `?ui=v2` → trophy icon: BADGES screen, each badge with a tier ladder and "N of M for <next tier>"
- [ ] No medal emoji or trophy; only the badge's own emoji (fire, recorder, water)

### New in v117 — no "weight up while cutting" on day one of a cut (2026-11-22)
- [ ] After a spell at Maintain, switch to CUT: no "weight up while cutting" card on the first days
- [ ] It can only appear once 10 of the last 14 days were CUT and the two-week trend is up

### New in v116 — History and Quick Add in the v2 look (2026-11-22)
With `?ui=v2`:
- [ ] History (bar-chart icon): 7D · 30D · 3M · ALL, daily average, weight trend with "kg a week", calorie bars, day list — no emoji
- [ ] The weight headline and the line agree (your data: about "+0.1 kg a week", line roughly flat)
- [ ] Tap a day: mode, target, training, macros, meals (tap to edit), water, ‹ › to step days
- [ ] Tap the Last 7 days card on Today: History opens at 7D
- [ ] QUICK ADD drops down saved meals; tap one to log it; New meal / edit / forget work
- [ ] Settings › Account & data › Daily history CSV downloads
Both looks:
- [ ] No sentence under the food box any more

### New in v115 — past-day target and delete fixes (2026-11-21)
- [ ] History → a day from before targets were saved → "Set target": a number box appears; Save grades the day against it
- [ ] Delete one food on a past day: only that food goes

### New in v114 — editing today from History sticks (2026-11-21)
- [ ] History → 7 Days → tap TODAY → add a glass and delete a food → back: Today shows the same
- [ ] Now add a glass on Today, reopen TODAY in History: the deleted food is still gone
- [ ] Switch REST → TRAINING on today in History, reload: still TRAINING

### New in v127 — revoked users lose Premium on their phone (2026-12-27)
- [ ] After the revoke SQL, reopen the app: "Your Premium access has ended"; food and history still there
- [ ] Sign in and enter the new code: Premium is back, and food logged in between is still there

### New in v126 — one live link, newest UI only (2026-12-27)
- [ ] The live site with `?ui=v1` still shows the new screens; `?dev` shows no test panel
- [ ] `/candidate/`, `/preview.html` and `/design/v2/review-page.html` give 404 on the live site
- [ ] Privacy, Terms and "Who handles my data" still open from Settings
- [ ] After the worker is redeployed: the new voucher code works and the old one is refused

### New in v113 — plain-English hint in the food box (2026-11-21)
- [ ] The empty food box reads "Describe what you've eaten, you can also supply pictures and AI will break it down into kcal and macros." (v1 and v2)

### New in v112 — LOG FOOD drops down in place (v2, 2026-11-21)
- [ ] `?ui=v2`: tap LOG FOOD — the AI log opens under it on Today (no new screen); tap again (×) to fold it away
- [ ] Mic, camera and photos are real buttons in the strip and each one works (camera opens the camera, photos the picker)
- [ ] Describe a meal → Analyse → Log all: the meal appears in EATEN TODAY and the panel closes
- [ ] v1 (no query) still opens the old AI MEAL LOG screen

### New in v111 — UI v2 "Instrument" behind `?ui=v2` (2026-11-21)
v1 is still the default; nothing changes unless you opt in. Rollback baseline: branch `live-v110`.
- [ ] Open the app with `?ui=v2` — Today shows FUEL/LOG, lamps, the gauge; reopen without the query and it stays on v2
- [ ] Dark and light theme both readable (Settings › Units & look › Theme)
- [ ] Log a meal, tap its row, change kcal, Save; Cancel discards; Save to Quick Add fills the bookmark
- [ ] TARGET tap → override → "Use auto" restores the automatic target
- [ ] Settings button → Settings v2; edit weight, back out, reload — the change stuck
- [ ] During a diet break, tapping CUT asks "Back to cutting already?" (Today and Settings)
- [ ] `?ui=v1` puts you back on the old screens

### New in v109 — 📷 camera and 🖼 gallery, up to 3 photos per meal (2026-11-20)

(v108's single 📷 opened Google Photos' picker on the founder's phone — gallery fine, no camera.)

- [ ] AI Log row reads 🎤 · 📷 · 🖼 · ANALYSE, with nothing cut off.
- [ ] **📷** opens the camera straight away; the shot appears as a thumbnail.
- [ ] **🖼** opens the photo picker; you can select 2–3 at once.
- [ ] A 📷 shot after a 🖼 pick **joins** the strip, it doesn't replace it.
- [ ] Pick **4** → 3 kept, *"Up to 3 photos per meal — 1 wasn't added."*, and 📷/🖼 grey out until you remove one.
- [ ] Portrait photos look upright. A Samsung **HEIC** that can't be read → *"1 photo couldn't be read — try a JPEG or PNG."*, others stay.
- [ ] **Real model, front + back of one yogurt pot** → **one** item, named from the front, numbers from the label.
- [ ] **Real model, plate + the packet it came from** → one item for that food, kcal not doubled.

### New in v107 — Quick Add is checked first (2026-11-10)

- [ ] A meal that is in Quick Add → the card says *"…your Quick Add meal “…”"* and uses the Quick Add numbers.
- [ ] A meal you logged months ago but never Quick Added → still reused, card names the date.

### New in v106 — "half a portion of…" reuses your usual (2026-11-10)

You must be on **v106**.

- [ ] Type **"Half size portion of chicken fajita pasta bake"** → instant, no "ANALYSING…"; the card
      says *"Half of your “…”, logged on …"* with a count, and the row is half your usual.
- [ ] **"Large chicken fajita pasta bake"** → goes to the AI (size not logged before).
- [ ] **"chicken fajita pasta bake with garlic bread"** → goes to the AI; the bake's numbers should be
      close to your usual, not a generic recipe.

### New in v105 — a meal you've logged before is reused (2026-11-09)

Fully close and reopen the installed PWA first — you must be on **v105**.

- [ ] **AI Log → type a meal you logged on an earlier day**, word for word (capitals and commas
      don't matter) → ANALYSE MEAL. The items appear **instantly** with the same numbers as last
      time, and a **LOGGED BEFORE** card names the day.
- [ ] Tap **Re-estimate with AI** → the usual "ANALYSING…" and a fresh estimate; the card goes away.
- [ ] Change one word or number (e.g. *2 eggs* → *3 eggs*) → it goes to the AI as normal.
- [ ] Same text with a **photo** attached → always goes to the AI.

### New in v104 — what you type with a photo guides the estimate (2026-11-05)

Fully close and reopen the installed PWA first — you must be on **v104**. The suites stub the worker,
so this is the only check of what the real model does with the notes.

- [ ] **AI Log → 📷 a plate** → the box's placeholder changes to *"Optional notes to sharpen the
      estimate…"* and a 📝 hint appears under it. Remove the photo (✕) → both go back to normal.
- [ ] **Same plate twice:** once with nothing typed, once typing a weight (e.g. *"200g chicken"*).
      The second run's chicken row says ~200 g and its macros match 200 g, not the visual guess.
- [ ] **Hidden fat:** type *"cooked in 1 tbsp olive oil"* → the fat goes up (≈ +14 g / +120 kcal,
      as its own item or on the cooked food) and you are **not** asked *"Any oil or butter?"*.
- [ ] **Part eaten:** type *"only ate half the chips"* → the chips row is roughly half a portion and
      its reasoning says so.
- [ ] The logged entry is still named after the food (e.g. *"Chicken and chips"*), **not** what you typed.

### New in v96–v101 — the diet break counts for a synced account, the weekly card, weigh-in (2026-10-12)

Fully close and reopen the installed PWA. On the first launch after a deploy it runs the old
cached version, then reloads itself; check after that reload. You must be on **v101**.

- [ ] **Break card, the morning after a Maintain day:** *"ON A BREAK · DAY n"* goes up by **one**
      each morning. It never stays on *"STARTING TODAY"* and never repeats a day. On the founder's
      phone it should read **DAY 11 · about 3 days** on 12 Oct (the one-off repair), then DAY 12,
      DAY 13, and the **RECHARGED** card on 15 Oct.
- [ ] **The bar drains** while on Maintain: it is shorter each morning, never longer.
- [ ] **A new day keeps yesterday's mode:** open the app on a new morning after a Maintain day, and
      the mode picker already shows **MAINTAIN**. It does not flick from Cut to Maintain.
- [ ] **THIS WEEK ring:** a day only goes amber or red for **calories** over its target. A day that
      was on calories but short on fat or protein stays green.
- [ ] **Weight card:** after today's weigh-in, **Change** reopens the field, and a new number
      replaces today's rather than adding a second one.

### New in v91–v94 — plain words from the coach, and photo meals named after the food (2026-09-26)

Fully close and reopen the installed PWA first — you must be on **v94**. These are the only check
the model's side gets: the suites stub the worker and cannot see a real reply.

- [ ] **Daily Coach**, on a day with protein still short → tap ↺ a couple of times. No tip says
      **"floor"** or **"ceiling"**. It should say *"your protein goal"*, *"the minimum"* and so on.
      If either word turns up, screenshot it — the rule is an instruction to the AI, not a hard
      check, and a real sighting is the signal to add one.
- [ ] **AI Log → 📷 a plate of food** (type nothing) → ANALYSE PHOTO → `+ LOG ALL AS ONE ENTRY`.
      The entry in today's list has a short name for the meal (e.g. *"Chicken Caesar salad"*), **not
      "Photo meal"**. Tap it: the individual items are still there.
- [ ] **AI Log → 📷 something packaged with the label showing** (a yogurt, a meal deal) → log all as
      one → the name uses the **brand / product** from the packaging.
- [ ] **AI Log → 📷 a meal and type a hint** like *"from Pret"* → the entry is named after the food
      (*"Pret tuna baguette"*), not *"from Pret"*.
- [ ] **Profile → set a custom target well under your usual** → the amber note under it says
      *"…the lowest safe target for your body…"*, and on the dashboard the card reads **PROTEIN AND
      FAT KEPT** (renamed; the old title used the banned word). Tap *Why?* on the *"eased to a steady pace"* card if it
      shows — no **"floor"** anywhere. **Profile → adaptive TDEE**, if it shows *"Held at your
      minimum maintenance"*: it ends *"…the adaptive adjustment stops here"*.

### New in v89–v90 — the seventh row, and History's captions (2026-09-16)

Fully close and reopen the installed PWA first — you must be on **v90** (a phone that took the
cloud's v89 mid-afternoon still needs the cycle).

- [ ] **AI Log → paste a multi-item meal with a trailing estimate block**, e.g. six foods then a
      line like *"Lunch estimate ≈700 kcal / Protein ~71g / Carbs ~76g / Fat ~16g"* → **six rows,
      not seven**; the TOTAL card is the six added up, not double; `+ LOG ALL AS ONE ENTRY` writes
      that same total. (The model may or may not send the seventh row — if it doesn't, the check
      passes vacuously; try once more with the block worded differently.)
- [ ] **History → 7 Days.** Under the four Daily Average tiles: **no text at all**. Under
      *WEIGHT, WEEK ON WEEK*: the `→` line ending *"· 7-day averages"* and the figure, **nothing
      beneath**. Today's row in DAY BY DAY still carries TODAY and the two headers still end on
      different dates.

### New in v88 — the 15 Sep bug batch (`features/logging/00-bug-report.md`) — ✅ AI Log verified on device 2026-09-15

Fully close and reopen the installed PWA first. The first three are the ONLY check the model's
answers get — the suites cannot reach it. Type each into AI Log exactly as written:

- [x] **`Dry airfried chicken zero added fat 150g`** → fat **≤ 6 g**, protein **43–49 g**, and no
      "Any oil or butter on the chicken?" question. The reasoning line should name the model's
      source, never a product you didn't type.
- [x] **`Dry airfried chicken breast 250g`** then **`Dry airfried chicken breast 150g`** → every
      macro of the 150 g one is ~60% of the 250 g one (±10%). Fat must not go *up*.
- [x] Any estimate → kcal within ±5% of P×4 + C×4 + F×9 (skip this for anything with alcohol).
- [x] **`3 Warburtons crumpets, 30g butter total (10g each), 10.5g jam total (3.5g each) — P: 9.2g C: 66.5g F: 25.8g 539 kcal`**
      → ONE row appears **instantly** (no spinner), named without the figures, 539 / 9.2 / 66.5 /
      25.8 at **100%**, no questions. `+ LOG ALL AS ONE ENTRY` → today rises by **539**, not 942.
      *(the four above: founder reports "tested ok on both" — chicken and crumpets — 2026-09-15)*
- [ ] Log enough to sit 1–100 kcal over target → the card reads **OVER BY** with the gap, still in
      the blue; the Today ring may still say ON TRACK (that is the deliberate 100 kcal tolerance,
      your open question). Exactly on target reads **REMAINING 0**.
- [ ] Open one of the bad chicken entries from 15 Sep (edit it): if its confidence reads **98%**,
      that entry was the Open Food Facts swap, which confirms the diagnosis. Correct it by hand.

### New in v71–v72

- [x] **Profile → change your sex.** The confirmation reads **✓ TARGETS UPDATED**, not ✓ SAVED —
      it moves your safe minimum by 200 kcal, which a generic "saved" never told you. Setting sex
      for the *first* time still reads ✓ SAVED, because there were no targets to update yet.
      *(verified on device 2026-08-16)*
- [x] The calorie bar paints again — the v71 fix for hex alpha on a CSS variable.
      *(covered by `e2e/progress-bars.spec.js`, 4 tests)*

### AI capture (v6.7) — ✅ all verified on device 2026-08-16
- [x] Voice/photo capture → the optional follow-up questions flow
- [x] **⚐ Report wrong** opens a prefilled email
- [x] **+ Log all** puts everything into today's food

### New in v69–v70 — never yet seen on a phone

The follow-up questions were reported as unanswerable in real use (*"how big was your ketchup — a
fist?"*). These check the fix on real AI output rather than a test fixture, which is the part no
test can reach.

- [ ] Log something with a **drink** in it (e.g. *"chicken salad and a pint of milk"*). If it asks
      about the milk, the sizes are **glasses / pint** — never fists
- [ ] Log something with a **sauce or spread** big enough to matter (e.g. *"two slices of toast with
      a lot of peanut butter"*). Sizes are **teaspoon / tablespoon / several spoonfuls**
- [ ] Log something with a **trivial condiment** (e.g. *"burger with ketchup"*). You are **not**
      asked about the ketchup at all
- [ ] Nothing asks *"any oil or butter on the…"* about a drink
- [ ] **Weigh in while cutting on a flat-scale stretch.** The weight card should say the scale
      *disagrees* with the estimate and that your target is **not** being lowered — not "your logged
      results match the estimate". (Needs a real stall; B6 below shows the same card seeded.)
- [ ] The stall card, when it appears, quotes a **believable number of weeks** — not always "three"

---

## Part B — the time-dependent ones (Chrome, seeded)

Cut blocks, the drain and the stall need **weeks** of history. You'll never see them in normal use
today, so seed them in Chrome and look.

> ### ⚠️ Sign out first, or use an incognito window
> If you're signed in as premium, seeded block state **syncs to Supabase** and overwrites your real
> `profiles` row. Sign out, or use incognito, and none of this touches your data.

Open the live site, F12 → Console, paste, and the page reloads itself.

> ### ⚠️ Paste this ONCE first, before any snippet below
> The app keys each day from **local** date parts (`app.jsx:214`), not `toISOString()`, which is UTC.
> Under BST the two disagree between **00:00 and 00:59** — a snippet using the UTC key writes
> yesterday's `mode__`, the app reads today's, and you get a screen that was never configured, with
> no error to tell you. Define the correct key helper once per console session:
>
> ```js
> window.k = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") +
>                 "-" + String(d.getDate()).padStart(2,"0");
> ```
>
> Every snippet below uses `k()`. If you skip this you get a loud `k is not defined` rather than a
> quiet wrong answer — which is the point.

**B1 — the bar filling, mid-cut**
```js
const t = k(new Date());
localStorage.setItem('cut_block', JSON.stringify({ start:'2026-06-01', load:20, startWeight:98.5,
  offRun:0, breakLoad:0, lastAccrued:t, lastBreakEnd:null, rechargedOn:null, nudgeAt:null, snoozeAt:null }));
localStorage.setItem('mode__'+t, 'cut'); location.reload();
```
- [ ] A bar labelled **"CUTTING · WEEK n"**, part filled, showing **real weeks** — never a load number

**B2 — the soft nudge (a break would help)**
```js
const t = k(new Date());
localStorage.setItem('cut_block', JSON.stringify({ start:'2026-05-01', load:56, startWeight:98.5,
  offRun:0, breakLoad:0, lastAccrued:t, lastBreakEnd:null, rechargedOn:null, nudgeAt:null, snoozeAt:null }));
localStorage.setItem('mode__'+t, 'cut'); location.reload();
```
- [ ] Amber card, **"You've been cutting for n weeks"**, with a **"Start a 2-week break"** button
- [ ] Tapping it switches you to Maintain, shows a toast, and **no confirm dialog** interrupts
- [ ] The **"Why?"** toggle reads sensibly and doesn't promise a metabolic reset

**B3 — mid-break: the bar draining, and the one guarded action**
```js
const t = k(new Date());
localStorage.setItem('cut_block', JSON.stringify({ start:'2026-05-01', load:42, startWeight:98.5,
  offRun:7, breakLoad:84, lastAccrued:t, lastBreakEnd:null, rechargedOn:null, nudgeAt:null, snoozeAt:null }));
localStorage.setItem('mode__'+t, 'maintain'); location.reload();
```
- [ ] Bar reads **"ON A BREAK · DAY 7"** with *about 7 days to fully recharged*
- [ ] Switch to **Bulk** → changes immediately, **no confirm**, bar keeps draining identically
- [ ] Switch to **Cut** → a gentle *"Back to cutting already?"* confirm appears
- [ ] **"Cut anyway"** is honoured on the spot, no second question

**B4 — recharged, then silence**
```js
const t = k(new Date());
localStorage.setItem('cut_block', JSON.stringify({ start:null, load:0, startWeight:null, offRun:0,
  breakLoad:0, lastAccrued:t, lastBreakEnd:t, rechargedOn:t, nudgeAt:null, snoozeAt:null }));
localStorage.setItem('mode__'+t, 'maintain'); location.reload();
```
- [ ] One dismissible **"Recharged"** card, **no mode buttons** on it
- [ ] Dismissing it silences it immediately, and nothing about breaks returns

**B5 — weight up while cutting (the auto-lowering fix, made visible)**
```js
const t = new Date();
const w = []; for (let i = 20; i >= 0; i--) {
  const d = new Date(t); d.setDate(d.getDate() - i); w.push({ date: k(d), weight: 98 + (20 - i) * 0.05 });
}
localStorage.setItem('weighins', JSON.stringify(w));
localStorage.setItem('mode__' + k(t), 'cut'); location.reload();
```
- [ ] **"Weight up while eating less than maintenance"** card appears
- [ ] It says water / glycogen / muscle, states your target **hasn't been lowered**, and never says eat less
- [ ] It has **no mode buttons**, and offers an optional body-fat update link

**B6 — the stall nudge** (same weigh-ins as B5 but flat, plus an older block)

> **30 days of weigh-ins, not 25.** The stall check reads a 21-day span, and the rolling average
> returns `null` unless at least **three** entries predate `today − 21`. The old 25-day series
> supplied exactly three — trim one, or leave a gap, and the check silently evaluates to "no data"
> and the card never appears. That looks like a broken feature; it's an under-seeded fixture.

```js
const t = new Date();
const w = []; for (let i = 29; i >= 0; i--) { const d = new Date(t); d.setDate(d.getDate() - i); w.push({ date:k(d), weight:98 }); }
localStorage.setItem('weighins', JSON.stringify(w));
localStorage.setItem('cut_block', JSON.stringify({ start:'2026-07-01', load:20, startWeight:98,
  offRun:0, breakLoad:0, lastAccrued:k(t), lastBreakEnd:null, rechargedOn:null, nudgeAt:null, snoozeAt:null }));
localStorage.setItem('mode__' + k(t), 'cut'); location.reload();
```
- [ ] **"Your loss has stalled"** card, offering a break
- [ ] The wording never implies you did anything wrong, and never suggests eating less

**Reset to clean between tests**
```js
['cut_block','weighins','history','tdee_adj','tdee_adj_log'].forEach(k => localStorage.removeItem(k));
location.reload();
```

---

> **Already known, don't re-report:** at very low weights (~50 kg) the flat safe minimum overrides the
> body-sized minimum and a cut collapses to almost no deficit — a 50 kg man gets 16 kcal. Real, understood,
> and **deliberately shelved** because the only user is 98.5 kg. `ARCHITECTURE_REVIEW.md` §4.I.

## Part B2 — the one thing no test can check: does the cloud actually obey?

The UI suite proves the app *asks* Supabase to delete the right row — the right table, filtered by
your user and by the meal's name. It cannot prove Supabase **honours** it. Schema, column names and
row-level security are not observable from a test harness, by any means. This is that check, and it
takes about a minute. **Signed in, on your phone.**

- [ ] Quick Add → add a meal called **Rename me**
- [ ] Edit it (✏️) and rename it to **Renamed** → save
- [ ] Force a fresh pull: fully close the app and reopen it
- [ ] **Exactly one** entry — *Renamed*. Two means the delete didn't reach the table.
- [ ] Delete it (🗑️), fully close and reopen
- [ ] It is **gone**, not back

> If a deleted or renamed meal reappears, the local write worked and the cloud one didn't — look at
> `syncMealDelete` (`app.jsx`) and the `meal_library` RLS policy, in that order. Before v68 this was
> broken by design: sync only ever upserted, so deletes never propagated at all.

---

## Part C — the small body case

The steady-loss minimum only visibly bites on smaller bodies. Temporarily set a **~60 kg** profile
(Profile → weight 60) and check:

- [ ] A cut shows **"Eased to a steady pace"** rather than an alarming number
- [ ] Set weight back to your real figure afterwards

---

## When something looks wrong

Note the screen, then reproduce it in Chrome with the matching snippet above and we'll work through it
together. Reproducing beats describing — the harness bug and the "starting today" nonsense were both
found in about a minute that way.

**Rollback, if it comes to it:** `git checkout pre-energy-safety` and redeploy.

---

## Open question — ✅ RESOLVED 2026-08-26: the card is gone

**"Below your resting metabolism"** showed for **every sedentary cutter, permanently**, because a
standard 500-calorie cut lands under BMR for almost anyone. The question was whether to leave it or
make it a one-time "Got it".

**Answered by three weeks of real cut data, and it was neither: the card was removed in v74.** It
went unread — "wallpaper, I don't even notice it" — and had never once changed a decision. By then
no amber card was being read at all, which is the actual cost: it was training the user past *"Eased
to a steady pace"*, the stall nudge and the weight-up card, the three that carry real safety weight.

The deciding argument was structural rather than aesthetic. The card only ever fired when **no minimum
had applied** — not SAFE_MIN, not the BMR × 1.2 maintenance minimum, not the steady-loss minimum — which is
the band the app has already decided is acceptable. It was an amber warning for a non-event. Every
genuinely unsafe target is caught by a minimum, and minimums move the number instead of talking. The
"fine for weeks, not a place to settle" concern is real and is already carried by the cut-block break
prompts, which trigger on accumulated load rather than on a threshold every cutter crosses by design.

Spec: `features/energy-safety/04`. Do not reinstate without new evidence.

## Still outstanding, not part of this release

- **`RATE_LIMIT` KV namespace is unbound** — the daily AI spend cap is a no-op until it is
  (worker → Settings → Bindings → KV, variable `RATE_LIMIT`). Keep the Anthropic Console cap on.
- **Stale tags on the feature specs.** The 2026-08-16 audit checked all 260 scenarios against
  `app.jsx`: everything specified is implemented except the 11 in `energy-safety/05`, which is
  shelved on purpose. So these tags are stale, not to-do lists — clear them as each is seen working
  on a phone. Note the specs moved that day; `features/README.md` is the index.
  - `energy-safety/06`, `energy-safety/07` — `@draft`, but both built and live
  - `logging/04` (meal data integrity) — `@wip`, built
  - `logging/05` (AI meal capture) — `@wip @draft`, built; this is what the AI-capture block
    of Part A above is for
  - `app-shell/04` (haptics) — `@wip`, built, and **cannot be cleared on the web build**:
    `navigator.vibrate` is a silent no-op on mobile Chrome / Pixel 7. Leave it until the app is
    packaged for Play with a native haptics bridge.
