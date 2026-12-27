// ─────────────────────────────────────────────────────────────
// FUEL LOG — src/app.jsx
// Build: npx babel src/app.jsx --presets @babel/preset-react -o app.js
// ─────────────────────────────────────────────────────────────

var exports = window.exports || {};
// ── Constants ─────────────────────────────────────────────────

const A = "var(--accent)", BG = "var(--bg)", CARD = "var(--surface)", BD = "var(--border)";
// Theme helpers (light mode). mix = alpha via color-mix; aA = accent alpha; rc = resolve a
// "var(--x)" to a concrete hex for SVG/Recharts attributes (CSS vars don't work there).
const mix = (c, h) => `color-mix(in srgb, ${c} ${Math.round(parseInt(h, 16) / 2.55)}%, transparent)`;
const aA = h => mix(A, h);
const cssVar = n => (typeof getComputedStyle === "undefined" ? "" : getComputedStyle(document.documentElement).getPropertyValue(n).trim());
const rc = v => { const m = String(v).match(/var\((--[\w-]+)\)/); return m ? (cssVar(m[1]) || v) : v; };
// Theme choice (per-device, never synced): "system" follows prefers-color-scheme; "light"/"dark" force it.
const getTheme = () => { try { return localStorage.getItem("fuel_theme") || "system"; } catch (e) { return "system"; } };
const applyTheme = choice => {
  try { localStorage.setItem("fuel_theme", choice); } catch (e) {}
  if (choice === "light" || choice === "dark") document.documentElement.setAttribute("data-theme", choice);
  else document.documentElement.removeAttribute("data-theme");
  if (typeof window !== "undefined" && window.__fuelSyncChrome) window.__fuelSyncChrome();
};
// Dev harness flag — gates the celebration test panel. Off in the real app; add ?dev to the URL
// (e.g. http://<host>:3000/?dev) to summon it. Never shown to real users.
// Works only on a local dev server (this computer or a home-network IP), never on the live site.
const isLocalHost = (h) =>
  /^(localhost|127\.0\.0\.1|10(\.\d{1,3}){3}|192\.168(\.\d{1,3}){2}|172\.(1[6-9]|2\d|3[01])(\.\d{1,3}){2})$/.test(h || "");
const IS_LOCAL = typeof location !== "undefined" && isLocalHost(location.hostname);
const DEV = IS_LOCAL && new URLSearchParams(location.search).has("dev");

// ── Auth / Premium ────────────────────────────────────────────
// Fill GOOGLE_CLIENT_ID after Google Cloud Console setup — see DOCS.md §29.
// Leave empty ("") to skip Google Sign In and go straight to voucher entry (dev mode).
const GOOGLE_CLIENT_ID = "922818167366-5nl6qfteipui307j1oi7asu7d3bkgvat.apps.googleusercontent.com";

// Voucher codes are no longer in the client bundle (Phase A).
// Validation happens server-side in the Cloudflare Worker /redeem endpoint.

const MODES = {
  cut:      { label:"CUT",      color:"var(--cut)", adj:-500 },
  maintain: { label:"MAINTAIN", color:"var(--accent)", adj:0    },
  bulk:     { label:"BULK",     color:"var(--bulk)", adj:500  },
};


const SESS_TYPES = ["legs","push","pull","fullbody","cardio"];
const SESS_INT   = ["light","moderate","heavy"];
const MET = {
  legs:     { light:4.0, moderate:6.0, heavy:8.0 },
  push:     { light:3.5, moderate:5.5, heavy:7.0 },
  pull:     { light:3.5, moderate:5.5, heavy:7.0 },
  fullbody: { light:4.5, moderate:6.5, heavy:9.0 },
  cardio:   { light:5.0, moderate:7.0, heavy:10.0 },
};

const BDGS = [
  { id:"streak",   name:"On Fire",      emoji:"🔥", desc:"day logging streak" },
  { id:"logger",   name:"Top Recorder", emoji:"🪈", desc:"total days logged"   },
  { id:"hydrated", name:"Hydrated",     emoji:"💧", desc:"days hitting 8 glasses" },
];
const TIERS      = [3, 6, 12, 24, 48, 96];
const TIER_NAMES = ["Bronze","Silver","Gold","Platinum","Diamond","Elite"];
const TIER_ICONS = ["🟤","⚪","🟡","🔵","💎","👑"];

const DEF_PROFILE = { weight:80, height:178, bodyFat:18, sex:null, activity:null, weighCadence:null };

// ── Display units ─────────────────────────────────────────────────
// Storage is ALWAYS metric (weight kg, height cm). These are per-device
// DISPLAY preferences only — never synced, and never written back to the
// stored value unless the user actually edits a field. Weight and height
// are chosen INDEPENDENTLY (UK users routinely mix, e.g. height in cm but
// weight in stone): weight ∈ {kg, st (stone+pounds), lb}; height ∈
// {cm, ftin (feet+inches), in}. The whole-number round-trips are stable,
// so switching units and saving never nudges the stored value.
const LB_PER_KG = 2.2046226218;
const IN_PER_CM = 0.3937007874;
const WUNITS = ["kg", "st", "lb"];
const HUNITS = ["cm", "ftin", "in"];
// Independent getters/setters. Fall back to the old single `fuel_units` key
// (imperial → st / ftin) so an early tester's choice maps sensibly.
const getWUnit = () => { try { const v = localStorage.getItem("fuel_wunit"); if (WUNITS.includes(v)) return v; if (localStorage.getItem("fuel_units") === "imperial") return "st"; } catch(e) {} return "kg"; };
const setWUnit = u => { try { localStorage.setItem("fuel_wunit", WUNITS.includes(u) ? u : "kg"); } catch(e) {} };
const getHUnit = () => { try { const v = localStorage.getItem("fuel_hunit"); if (HUNITS.includes(v)) return v; if (localStorage.getItem("fuel_units") === "imperial") return "ftin"; } catch(e) {} return "cm"; };
const setHUnit = u => { try { localStorage.setItem("fuel_hunit", HUNITS.includes(u) ? u : "cm"); } catch(e) {} };
const kgToStLb = kg => { const tot = Math.round((Number(kg) || 0) * LB_PER_KG); return { st: Math.floor(tot / 14), lb: tot % 14 }; };
const stLbToKg = (st, lb) => Math.round(((Number(st) || 0) * 14 + (Number(lb) || 0)) / LB_PER_KG * 10) / 10;
const kgToLb   = kg => Math.round((Number(kg) || 0) * LB_PER_KG * 10) / 10;
const lbToKg   = lb => Math.round((Number(lb) || 0) / LB_PER_KG * 100) / 100; // 2dp so kgToLb round-trips an integer lb back unchanged
const cmToFtIn = cm => { const tot = Math.round((Number(cm) || 0) * IN_PER_CM); return { ft: Math.floor(tot / 12), in: tot % 12 }; };
const ftInToCm = (ft, inch) => Math.round(((Number(ft) || 0) * 12 + (Number(inch) || 0)) / IN_PER_CM);
const cmToInch = cm => Math.round((Number(cm) || 0) * IN_PER_CM);
const inchToCm = inch => Math.round((Number(inch) || 0) / IN_PER_CM);
// Read-only formatting of a stored kg weight in the active weight unit.
const fmtW = (kg, u) => { if (u === "st") { const { st, lb } = kgToStLb(kg); return `${st} st ${lb} lb`; } if (u === "lb") return `${kgToLb(kg)} lb`; return `${kg} kg`; };
// Chart/trend representation: kg stays kg; both imperial weights plot in lb
// (a numeric axis can't carry compound st+lb, and stone users track change
// in pounds anyway). Returns { num, unit } for a stored kg value.
const wChartNum  = (kg, u) => u === "kg" ? Number(kg) : kgToLb(kg);
const wChartUnit = u => u === "kg" ? "kg" : "lb";

// ── Dietary requirements & allergies (feature #8) ─────────────────
// Suggestion lists for the profile tag-input. Allergens are the UK/EEA 'Big 14'
// (FIC regulated). The user can also commit a custom tag not in these lists.
const DIET_SUGGESTIONS = ["vegan","vegetarian","pescatarian","halal","kosher",
  "dairy-free","gluten-free","keto","low-carb"];
const BIG14_ALLERGENS = ["celery","gluten","crustaceans","eggs","fish","lupin","milk",
  "molluscs","mustard","peanuts","sesame","soya","sulphites","tree nuts"];

// Single-user cache so the scattered AI prompt builders (coach, AI Log, re-estimate,
// Quick Add estimate) can read the user's dietary config without threading a prop
// through every food surface. Refreshed whenever the profile loads or saves.
let DIETARY = { diets:[], allergens:[], dislikes:[] };
const normaliseDietary = d => ({
  diets:     d && Array.isArray(d.diets)     ? d.diets     : [],
  allergens: d && Array.isArray(d.allergens) ? d.allergens : [],
  dislikes:  d && Array.isArray(d.dislikes)  ? d.dislikes  : [],
});
const setDietaryCache = d => { DIETARY = normaliseDietary(d); };

// Hard-exclusion block appended to every AI food prompt. Empty when nothing is
// configured (no-regression). Diets + allergens are HARD; dislikes are SOFT.
const dietaryPromptBlock = (d) => {
  const c = normaliseDietary(d);
  const lines = [];
  if (c.diets.length)
    lines.push(`- DIET (hard rule): the user follows ${c.diets.join(", ")}. Never suggest, name or include any food that violates these diets.`);
  if (c.allergens.length)
    lines.push(`- ALLERGIES (hard SAFETY rule): the user is allergic to ${c.allergens.join(", ")}. Never suggest, name or include any food containing these — or any dish that typically contains them. This is a medical safety constraint.`);
  if (c.dislikes.length)
    lines.push(`- DISLIKES (soft preference): avoid ${c.dislikes.join(", ")} where reasonable; this is a preference, not a safety rule.`);
  return lines.length ? `\nDietary constraints:\n${lines.join("\n")}\n` : "";
};

// Zero-token output backstop: which declared allergens does this text name?
// Synonyms expand the trickier presets; matching uses a START word-boundary so
// plurals/derivatives still hit (walnut→walnuts). We deliberately bias toward
// OVER-detection — a spurious flag is cautious, a missed allergen is dangerous.
const ALLERGEN_SYNONYMS = {
  "tree nuts":   ["tree nut","almond","walnut","cashew","pecan","pistachio","hazelnut","macadamia","brazil nut","praline","nutella","marzipan"],
  "peanuts":     ["peanut","groundnut","satay"],
  "milk":        ["milk","dairy","cheese","butter","cream","yogurt","yoghurt","whey","casein","custard"],
  "eggs":        ["egg","mayonnaise","mayo","meringue"],
  "gluten":      ["gluten","wheat","barley","rye","bread","pasta","flour","breaded","batter","couscous"],
  "crustaceans": ["crustacean","prawn","shrimp","crab","lobster","langoustine"],
  "molluscs":    ["mollusc","mussel","clam","oyster","squid","octopus","scallop","snail"],
  "soya":        ["soya","soy","tofu","edamame","miso","tempeh"],
  "fish":        ["fish","salmon","tuna","cod","haddock","anchovy","mackerel","sardine"],
  "sesame":      ["sesame","tahini","hummus"],
  "celery":      ["celery","celeriac"],
  "mustard":     ["mustard"],
  "sulphites":   ["sulphite","sulfite"],
  "lupin":       ["lupin"],
};
const scanAllergens = (text, allergens) => {
  if (!text || !allergens || !allergens.length) return [];
  const hay = String(text).toLowerCase();
  const hits = [];
  for (const a of allergens) {
    const key   = String(a).toLowerCase();
    const terms = ALLERGEN_SYNONYMS[key] || [key];
    const found = terms.some(t => new RegExp("\\b" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(hay));
    if (found) hits.push(a);
  }
  return hits;
};

// Shown at the foot of the ⚙️ profile screen. Bump BOTH with every release, alongside sw.js's
// CACHE ("fuel-log-v121" ↔ "v121") — __tests__/version.test.js fails if they drift apart.
const APP_VERSION    = "v127";
const APP_PATCH_DATE = "2026-12-27";

const AI_ENDPOINT = "https://fuellog.adriandavidrichards.workers.dev";

// ── Legal / compliance (LEGAL_ROADMAP Phase B) ────────────────
// Bump POLICY_VERSION whenever the privacy policy changes materially; the value
// is stored against each consent so we know which version a user agreed to.
const POLICY_VERSION = "1.2"; // v1.2: privacy policy now covers dietary requirements & allergies (#8)
const LEGAL = {
  privacy:       "legal/privacy.html",
  terms:         "legal/terms.html",
  subprocessors: "legal/subprocessors.html",
  deleteInfo:    "legal/delete-account.html",
};

const DEF_MEALS = [
  { name:"Chicken breast (150g)",    kcal:248, protein:47, carbs:0,  fat:5  },
  { name:"Brown rice (200g cooked)", kcal:218, protein:5,  carbs:46, fat:2  },
  { name:"Scrambled eggs (3 large)", kcal:234, protein:18, carbs:1,  fat:17 },
  { name:"Oats (80g dry)",           kcal:304, protein:11, carbs:54, fat:6  },
  { name:"Greek yoghurt (200g)",     kcal:130, protein:18, carbs:6,  fat:4  },
  { name:"Whey protein shake",       kcal:130, protein:25, carbs:5,  fat:2  },
  { name:"Banana (medium)",          kcal:89,  protein:1,  carbs:23, fat:0  },
  { name:"Tuna can (120g drained)",  kcal:132, protein:29, carbs:0,  fat:1  },
  { name:"Salmon fillet (150g)",     kcal:280, protein:35, carbs:0,  fat:15 },
  { name:"Sweet potato (200g)",      kcal:172, protein:3,  carbs:40, fat:0  },
  { name:"Broccoli (200g)",          kcal:68,  protein:6,  carbs:11, fat:1  },
  { name:"Mixed nuts (30g)",         kcal:185, protein:5,  carbs:6,  fat:16 },
  { name:"Whole milk (250ml)",       kcal:153, protein:8,  carbs:12, fat:8  },
  { name:"White rice (200g cooked)", kcal:260, protein:5,  carbs:57, fat:0  },
  { name:"Cottage cheese (200g)",    kcal:160, protein:22, carbs:6,  fat:4  },
  { name:"Avocado (half)",           kcal:120, protein:1,  carbs:6,  fat:11 },
  { name:"Peanut butter (2 tbsp)",   kcal:188, protein:8,  carbs:6,  fat:16 },
  { name:"Beef mince 5% fat (150g)", kcal:221, protein:33, carbs:0,  fat:9  },
  { name:"Protein bar (50g)",        kcal:200, protein:20, carbs:18, fat:7  },
  { name:"Whole eggs x2 boiled",     kcal:156, protein:12, carbs:1,  fat:11 },
];

// ── Dev overrides (harness only) ──────────────────────────────

const getDevDateOffset = () => {
  try { return parseInt(localStorage.getItem("dev_date_offset") || "0") || 0; } catch(e) { return 0; }
};
const getCurrentHour = () => {
  try {
    const v = localStorage.getItem("dev_time_hour");
    return v !== null ? parseInt(v) : new Date().getHours();
  } catch(e) { return new Date().getHours(); }
};

// ── Helpers ───────────────────────────────────────────────────

const todayKey = () => {
  const off = getDevDateOffset();
  const d = new Date(Date.now() + off * 86400000);
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
};

const fmtShort = d => { const p = d.split("-"); return p[2] + "/" + p[1]; };
const fmtFull  = d => new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
  weekday:"short", day:"numeric", month:"short", year:"numeric"
});

const sumLogs = logs => logs.reduce((a, l) => ({
  kcal:    a.kcal    + (l.kcal    || 0),
  protein: a.protein + (l.protein || 0),
  carbs:   a.carbs   + (l.carbs   || 0),
  fat:     a.fat     + (l.fat     || 0),
}), { kcal:0, protein:0, carbs:0, fat:0 });

// Copy-stats button (Today, v1 and v2): today's calories and macros as plain text for the clipboard.
// With `logs`, each food row follows the totals. The tick box that asks for them is remembered
// per device (localStorage "copy_stats_foods"), like the theme and units.
const getCopyFoods = () => { try { return localStorage.getItem("copy_stats_foods") === "1"; } catch (e) { return false; } };
const setCopyFoodsPref = on => { try { localStorage.setItem("copy_stats_foods", on ? "1" : "0"); } catch (e) {} };
const statsText = (totals, targets, date = new Date(), logs = null) => {
  const r = n => Math.round(n || 0).toLocaleString("en-GB");
  const line = (name, v, t, unit) => `${name}: ${r(v)}${t ? " / " + r(t) : ""} ${unit}`;
  return [
    "Fuel Log · " + date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
    line("Calories", totals.kcal,    targets && targets.kcal,    "kcal"),
    line("Protein",  totals.protein, targets && targets.protein, "g"),
    line("Carbs",    totals.carbs,   targets && targets.carbs,   "g"),
    line("Fat",      totals.fat,     targets && targets.fat,     "g"),
    ...(logs && logs.length ? ["", "Foods:", ...logs.map(l =>
      `- ${l.name || "Food"} — ${r(l.kcal)} kcal · P ${r(l.protein)} · C ${r(l.carbs)} · F ${r(l.fat)}`)] : []),
  ].join("\n");
};
// navigator.clipboard needs a secure context; fall back to a hidden textarea + execCommand.
const copyText = async text => {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) { return false; }
};

// ── Confidence model (Separated) ──────────────────────────────
// Two SEPARATE uncertainties, never blended into one number:
//  • tdeeConfidence — maturity of the ESTIMATED energy budget, from weigh-in
//    calibration. This is the headline % on the calorie summary.
//  • intakeConfidence — how exact the logged food is. Each entry carries a
//    `conf` (0–100): AI-Meal-Log estimates use the model's confidence; anything
//    reviewed/typed/preset is treated as exact (100, via the ?? default below).
//    Impact-weighted by each entry's kcal share — a fuzzy big meal hurts more
//    than a fuzzy snack. Only SURFACED when low; never sent to the coach.
const tdeeConfidence = weighInCount =>
  weighInCount >= 28 ? 92 : weighInCount >= 14 ? 80 : weighInCount >= 7 ? 65 : 50;

const intakeConfidence = logs => {
  const kcal = logs.reduce((a, l) => a + (l.kcal || 0), 0);
  if (kcal <= 0) return 100;
  const weighted = logs.reduce((a, l) => a + (l.conf == null ? 100 : l.conf) * (l.kcal || 0), 0);
  return Math.round(weighted / kcal);
};
const INTAKE_FLAG_BELOW = 80; // surface "mostly estimated" only under this

const calcStreak = hist => {
  let s = 0;
  const d = new Date(Date.now() + getDevDateOffset() * 86400000);
  for (;;) {
    const k = d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
    if (!(hist.find(h => h.date === k)?.logs?.length)) break;
    s++;
    d.setDate(d.getDate() - 1);
  }
  return s;
};

const estimateSessionKcal = (w, bf, type, dur, int) =>
  Math.round((MET[type]?.[int] || 5) * w * ((w * (1 - bf / 100)) / 70) * (dur / 60));

const SAFE_MIN = { male:1400, female:1200 };

// ── Macro minimum engine (feature #7) ──────────────────────────────
// One source of truth for protein/fat/carbs at any calorie target, used by both
// the preset path (calcTargets) and the custom-target path. Protein and fat are
// MINIMUMS, not proportionally-scaled values — carbs absorb the whole deficit/surplus.
//   • protein: a flat g/kg-LEAN-MASS minimum, identical in every mode, so it stops
//     fluctuating on a cut/maintain/bulk switch (male 2.2 / female 2.0).
//   • fat: stays mode-varying (more to spare on a bulk) but never below a hormonal
//     minimum of 0.6 g/kg BODYWEIGHT — this is what the old proportional scaling broke.
//   • carbs: whatever calories remain after the two minimums, min 50g.
//   • floorsExceedKcal: true when the target is too low to fit both minimums + min
//     carbs. We keep the minimums (never silently break one) and let the UI warn.
const PROTEIN_PER_LBM  = { male: 2.2, female: 2.0 };
const FAT_FLOOR_PER_KG = 0.6;
const FAT_MODE_PER_KG  = {
  male:   { cut: 0.8, maintain: 1.0, bulk: 1.0 },
  female: { cut: 0.7, maintain: 0.9, bulk: 0.9 },
};
const MIN_CARBS_G = 50;

const computeMacros = (p, mode, kcal) => {
  const w   = Number(p.weight)  || 80;
  const bf  = Number(p.bodyFat) || 18;
  const sex = p.sex === "female" ? "female" : "male";
  const lbm = w * (1 - bf / 100);

  const protein  = Math.round(lbm * PROTEIN_PER_LBM[sex]);
  const fatPerKg = Math.max(FAT_FLOOR_PER_KG, (FAT_MODE_PER_KG[sex][mode] ?? FAT_MODE_PER_KG[sex].maintain));
  const fat      = Math.round(w * fatPerKg);

  const floorKcal = protein * 4 + fat * 9;
  const carbs     = Math.max(MIN_CARBS_G, Math.round((kcal - floorKcal) / 4));
  // The minimums alone (+ minimum carbs) already cost more than the target asks for.
  const floorsExceedKcal = floorKcal + MIN_CARBS_G * 4 > kcal;

  return { protein, carbs, fat, lbm: Math.round(lbm), floorsExceedKcal };
};

// ── Activity / NEAT seed (energy-model Step 1) ────────────────────
// Seed TDEE from one coarse lifestyle question (seed → calibrate; ENERGY_MODEL.md §3).
// These are NEAT-ONLY multipliers — deliberately below the textbook whole-day factors
// (1.375–1.725) because logged workouts are added separately as "earn to eat"; a
// whole-day factor would double-count training. Sedentary == 1.20 == the old flat
// baseline, so existing/unset users and the BMR × 1.2 maintenance minimum are unchanged.
// Values locked against the believability gate (ENERGY_MODEL.md §4); the exact numbers
// are owned here + mirrored in __tests__/logic.test.js.
const ACTIVITY = {
  sedentary: { mult: 1.20, label: "Sedentary",      hint: "Mostly seated — desk job, under ~5k steps" },
  light:     { mult: 1.35, label: "Lightly active", hint: "Some walking on your feet, ~5–8k steps" },
  active:    { mult: 1.45, label: "Active",         hint: "On your feet often, ~8–12k steps" },
  very:      { mult: 1.55, label: "Very active",    hint: "Manual/physical job, ~12k+ steps" },
};
const ACTIVITY_ORDER = ["sedentary", "light", "active", "very"];
const activityMult = p => (p && ACTIVITY[p.activity] ? ACTIVITY[p.activity].mult : ACTIVITY.sedentary.mult);
const bmrOf = p => Math.round(370 + 21.6 * ((Number(p.weight) || 80) * (1 - (Number(p.bodyFat) || 18) / 100)));
// Day-one seed estimate; the adaptive tdeeAdj becomes the source of truth over time.
const seedTDEE = p => Math.round(bmrOf(p) * activityMult(p));
// Absolute MAINTAIN minimum — nobody's true maintenance sits below sedentary energy use,
// so the adaptive auto-lowering can never drag maintenance there even for a user who
// seeded a higher activity level (adaptive may calibrate that seed DOWN to sedentary,
// never below). Stays BMR×1.2 regardless of the seed.
const sedentaryFloorOf = p => Math.round(bmrOf(p) * 1.2);

// ── Smoothed earn-to-eat (energy-model Step 3) ────────────────────
// A logged workout no longer unlocks its full energy the same day. Its kcal are
// spread FORWARD across a 3-day window as an ENERGY-CONSERVING weighted average
// (weights sum to 1 — total training energy is unchanged, only un-spiked). This
// protects the deficit from a same-day binge, still fuels the day AFTER a hard
// session, and averages back-to-back days instead of stacking them. Front-loaded
// [today, −1d, −2d] so today's own session still visibly nudges today. See
// ENERGY_MODEL.md §5 Step 3 + features/energy-safety/07; mirrored in logic.test.js.
const SMOOTH_WEIGHTS = [0.5, 0.3, 0.2];
// kcalByOffset[0] = today's workout kcal, [1] = yesterday's, [2] = 2 days ago.
const smoothWorkoutKcal = kcalByOffset =>
  Math.round(SMOOTH_WEIGHTS.reduce((s, w, i) => s + w * (kcalByOffset[i] || 0), 0));

// ── Energy-availability minimum + low-fuel warning (energy-model Step 4) ─────────
// features/energy-safety/01. Two DIFFERENT protections, deliberately separated —
// the draft spec conflated them into one EA-30 minimum, which doesn't survive the
// numbers (see ENERGY_MODEL.md §5 Step 4):
//
//  1. MOVES THE TARGET — rate of loss. A preset target never takes more than
//     MAX_DEFICIT_FRAC off believable maintenance (+ today's applied training
//     bonus, so the Step-3 smoothing isn't undone). This scales with body size,
//     which is what the flat SAFE_MIN never did: a 98.5 kg body bottoms out at ~1,673,
//     a 60 kg body ~1,208. SAFE_MIN survives only as the absolute backstop.
//  2. WARNING ONLY — energy availability. EA = (intake − today's training burn)
//     / fat-free mass; below EA_HARD the RED-S literature (Loucks & Thuma 2003;
//     IOC consensus, Mountjoy et al.) documents endocrine/recovery harm. Those
//     thresholds were derived in LEAN athletes, who have no large fat store to
//     cover the gap — applied to a 30%-body-fat dieter EA-30 sits ABOVE a normal
//     cut target and would forbid weight loss entirely. So EA never moves the
//     target; it warns, and only for lean bodies on days they actually trained.
//     That keeps it rare AND true, and keeps a persistent "you're under-eating"
//     banner off a calorie tracker (ED-safety guardrail).
//
// EA_OK (45) is deliberately NOT implemented as a band: our multipliers are
// NEAT-only (max 1.55) with training added separately and subtracted back out of
// EA, so 45 kcal/kg FFM is unreachable by construction — a band nothing can
// satisfy is wallpaper, not safety.
const EA_HARD          = 30;   // kcal per kg fat-free mass per day
const MAX_DEFICIT_FRAC = 0.25; // a preset target never sits >25% below maintenance
// Where the EA thresholds' source population starts. App policy informed by the
// standard athletic/fitness body-fat ranges — not a clinical cut-off, and only
// ever used to decide whether to SHOW a warning.
const LEAN_BF = { male: 15, female: 23 };

const ffmOf      = p => (Number(p.weight) || 80) * (1 - (Number(p.bodyFat) || 18) / 100);
const bodyFatSet = p => { const bf = Number(p && p.bodyFat); return bf > 0 && bf < 100; };
const isLeanBody = p => bodyFatSet(p) && Number(p.bodyFat) <= LEAN_BF[p.sex === "female" ? "female" : "male"];

// The steady-loss minimum: 75% of the energy the day is actually built on.
const deficitFloorOf = (effTDEE, appliedBonus = 0) =>
  Math.round((1 - MAX_DEFICIT_FRAC) * (effTDEE + (appliedBonus || 0)));

// EA uses TODAY'S RAW burn (what the body actually spent), not the smoothed bonus
// the target was built from — the question is what's left over today.
const energyAvailability = (kcal, rawBurnKcal, p) =>
  bodyFatSet(p) ? Math.round(((kcal - (rawBurnKcal || 0)) / ffmOf(p)) * 10) / 10 : null;

const calcTargets = (p, mode, totalWorkoutKcal = 0, tdeeAdj = 0, rawBurnKcal = 0) => {
  const sex = p.sex || "male";
  const bmr  = bmrOf(p);
  // Seed TDEE from the lifestyle NEAT multiplier (was a flat ×1.2). The adaptive
  // tdeeAdj then calibrates this estimate; a large negative adjustment (the
  // auto-lowering) must never drag MAINTENANCE below sedentary (see sedentaryFloorOf),
  // which previously produced a sub-resting, physiologically-impossible maintain target.
  // A deliberate cut is a chosen deficit bounded separately (SAFE_MIN today, the
  // energy-availability minimum later), so the minimum is MAINTAIN-ONLY.
  const seed = Math.round(bmr * activityMult(p));
  const sedentaryTDEE = Math.round(bmr * 1.2);
  const tdee = seed + tdeeAdj;
  let kcal   = tdee + MODES[mode].adj + (totalWorkoutKcal || 0);
  const bmrFloorApplied = mode === "maintain" && kcal < sedentaryTDEE;
  if (bmrFloorApplied) kcal = sedentaryTDEE;
  // Steady-loss minimum (Step 4). Measured against BELIEVABLE maintenance — the same
  // effective TDEE after the minimums the rest of the app trusts — so a negative adaptive
  // adjustment can't quietly deepen the real deficit past the cap.
  const effTDEE = Math.max(sedentaryTDEE, tdee);
  const deficitFloor = deficitFloorOf(effTDEE, totalWorkoutKcal);
  const deficitFloorApplied = kcal < deficitFloor;
  if (deficitFloorApplied) kcal = deficitFloor;
  const safeMin = SAFE_MIN[sex] || 1400;
  const safeMinApplied = kcal < safeMin;
  if (safeMinApplied) kcal = safeMin;
  const m = computeMacros(p, mode, kcal);
  // Low-fuel signal: warning only — it never changes the target (see the block above).
  const ea = energyAvailability(kcal, rawBurnKcal, p);
  const lowFuel = ea != null && isLeanBody(p) && (rawBurnKcal || 0) > 0 && ea < EA_HARD;
  return { kcal, protein: m.protein, carbs: m.carbs, fat: m.fat, tdee, bmr,
    lbm: m.lbm, bonus: totalWorkoutKcal || 0, safeMinApplied, bmrFloorApplied,
    deficitFloorApplied, deficitFloor, ea, lowFuel, bodyFatUnset: !bodyFatSet(p),
    floorsExceedKcal: m.floorsExceedKcal };
};

// ── Coach pacing (feature #6) ────────────────────────────────────
// Pace is COMPUTED here and handed to the LLM as a verdict — the model never
// judges "behind" itself (that misfires early in the day). Safeguards baked in:
//   • the eating window STARTS at today's first logged meal, not a wall clock,
//     so fasting / 16:8 / Ramadan users are never falsely told they're behind;
//   • callers pace only goals to REACH (protein, water) — never the calorie limit,
//     where being under is success, not a failure to fix;
//   • "behind" is never used until >25% of the window has elapsed.
const EATING_WINDOW_H = 14; // a typical waking eating span measured from the first meal

const paceVerdict = (firstMealHour, nowHour, frac) => {
  if (firstMealHour == null) return { elapsed: 0, verdict: "ahead" }; // nothing eaten yet → window not started
  let elapsed = (nowHour - firstMealHour) / EATING_WINDOW_H;
  elapsed = Math.max(0, Math.min(1, elapsed));
  if (frac >= 1)              return { elapsed, verdict: "met" };
  if (elapsed < 0.25)         return { elapsed, verdict: "ahead" }; // day is just getting going
  if (frac >= elapsed)        return { elapsed, verdict: "ahead" };
  if (frac >= elapsed - 0.15) return { elapsed, verdict: "on" };
  return { elapsed, verdict: "behind" };
};

// ── Intake scoring (feature dashboard/04) ──────────────────────────
// features/dashboard/04-intake-scoring.feature. Grades what's logged against the role each
// macro plays — protein/fat are minimums, calories is the master constraint (direction depends
// on goal), carbs is flex — instead of raw distance from a number. Band widths marked OPEN in
// the spec ship here as its own proposed numbers, not re-derived; they're meant to be
// feel-tested against real logged days and tuned, the same way every other threshold in this
// app started out (cut-load weeks, the adaptive-TDEE step cap, etc.).

// Protein — day-close bands are a PERCENTAGE of target, not grams, because the target itself
// scales with bodyweight. OPEN (§5.A): exact widths proposed here from the spec's example
// points (92%→green, 75%→amber, 50%→red).
const PROTEIN_CLOSE_GREEN_PCT    = 0.90;
const PROTEIN_CLOSE_RED_BELOW_PCT = 0.60;

const proteinDayScore = ({ dayClosed, pctOfTarget, verdict }) => {
  if (pctOfTarget >= 1) return { colour:"green", label:"On target" }; // over is always fine
  if (!dayClosed) // paced against the eating window, never flat-graded, never red mid-day
    return verdict === "behind" ? { colour:"amber", label:"Increase" } : { colour:"green", label:"On pace" };
  if (pctOfTarget >= PROTEIN_CLOSE_GREEN_PCT)     return { colour:"green", label:"On target" };
  if (pctOfTarget >= PROTEIN_CLOSE_RED_BELOW_PCT) return { colour:"amber", label:"Increase" };
  return { colour:"red", label:"Increase" }; // the one macro that reaches red regardless of goal
};

// Calories — reuses dashboard/01's shipped 100/200/500 kcal shape (the CONSUMED/REMAINING card)
// verbatim for Cut, mirrored below for Bulk as the "under" shape. MAINTAIN_WIDE_MARGIN_KCAL is
// OPEN — the spec asked for "a wide margin" on Maintain without a number.
const CAL_BAND_SOFT = 100, CAL_BAND_MID = 200, CAL_BAND_HARD = 500;
const MAINTAIN_WIDE_MARGIN_KCAL = 200;

// `label` is the bar caption, which is always rendered NEXT TO a number ("OVER BY" + 350).
// `heroAction` is the same fact written as a whole sentence, because the hero renders its
// action line on its own — "OVER BY" alone was appearing on screen as a fragment ending in
// "BY" with nothing after it (found by driving the app, 2026-09-09).
const cutCalorieScore = overAmt => {
  const say = `Over by ${Math.round(overAmt)} kcal today.`;
  if (overAmt < CAL_BAND_SOFT) return { colour:"green", label:"in range" };
  if (overAmt < CAL_BAND_MID)  return { colour:"amber", label:"JUST OVER", heroAction: say };
  if (overAmt < CAL_BAND_HARD) return { colour:"amber", label:"OVER BY",   heroAction: say };
  return { colour:"red", label:"OVER BY", heroAction: say };
};
const bulkCalorieScore = underAmt => {
  const say = `${Math.round(underAmt)} kcal short of your bulk today.`;
  if (underAmt < CAL_BAND_SOFT) return { colour:"green", label:"in range" };
  if (underAmt < CAL_BAND_MID)  return { colour:"amber", label:"JUST UNDER",       heroAction: say };
  if (underAmt < CAL_BAND_HARD) return { colour:"amber", label:"MISSING THE BULK", heroAction: say };
  return { colour:"red", label:"MISSING THE BULK", heroAction: say };
};

// The CONSUMED / REMAINING card's caption (dashboard/01, 2026-09-15). The label states the
// FACT — over or not — and the colour bands above pass the judgement. Until 2026-09-15 this
// was read off the bands too, so 47 over printed "REMAINING 47": the number was the gap with
// its sign dropped, the word came from "inside 100 = fine". The founder read it as 47 left.
// Exactly on target is REMAINING 0. Pure; mirrored in Jest.
const kcalCardLabel = overAmt => overAmt > 0 ? "OVER BY" : "REMAINING";

// kcalDelta = logged − target (positive = over, negative = under).
const calorieDayScore = ({ mode, dayClosed, kcalDelta }) => {
  if (mode === "cut") {
    if (kcalDelta <= 0) return { colour:"green", label: dayClosed ? "in range" : "On pace" }; // under is never a penalty
    return cutCalorieScore(kcalDelta);
  }
  if (mode === "bulk") {
    // Day-open/close split ADOPTED here, not decided by the spec — it left Bulk's Outline
    // without one, which could otherwise disagree with the generic day-open "under is on
    // pace" rule for the same real situation. Mirrors Maintain's split, the only other mode
    // that has one, so the three modes behave consistently mid-day.
    if (kcalDelta >= 0) return { colour:"green", label:"in range" }; // over tolerated far more loosely than under
    if (!dayClosed)     return { colour:"green", label:"On pace" };
    return bulkCalorieScore(-kcalDelta);
  }
  // maintain
  if (!dayClosed) return kcalDelta < 0 ? { colour:"green", label:"On pace" } : { colour:"green", label:"in range" };
  if (Math.abs(kcalDelta) < MAINTAIN_WIDE_MARGIN_KCAL) return { colour:"green", label:"in range" };
  const n = Math.round(Math.abs(kcalDelta));
  return { colour:"amber", label: kcalDelta < 0 ? "Under-eaten" : "Over for today",
    heroAction: kcalDelta < 0 ? `Under by ${n} kcal today.` : `Over by ${n} kcal today.` };
};

// Fat — a minimum AND an upper limit at once. Both bands are a percentage (of the minimum, and of the
// target) for the identical bodyweight-scaling reason as protein's bands above.
const FAT_CEILING_AMBER_PCT   = 0.10;
const FAT_CEILING_RED_PCT     = 0.25;
const FAT_FLOOR_RED_BELOW_PCT = 0.15;

// FIXED 2026-09-09 (found by driving the app, not by a test): the fat minimum is a CUMULATIVE
// daily amount, and it was being judged flat from the first meal onward. At 11am, after a
// perfectly on-plan breakfast, a 98.5 kg user was 22 g into a 59 g minimum — so the card read a red
// "FAT · Add some healthy fats", which outranks everything else in the hero order, and stayed
// that way until three quarters of the day's fat was eaten. That was the dashboard's dominant
// daytime state, and on a Cut it is the one message this app must never send by accident.
// Fix: the MINIMUM now gets exactly the treatment protein's minimum already has — paced against the
// eating window while the day is open (paceVerdict, built for precisely this, app.jsx:427-431),
// never red and never a hard-safety hero before the day has closed. "Add some healthy fats"
// stays exclusive to a real breach at close, per the spec's own scenario; the mid-day nudge
// borrows protein's "Increase" instead. The UPPER LIMIT is unchanged and stays unconditional —
// eating a whole day's fat by noon is a real "over" at any hour.
const fatDayScore = ({ fatG, floorG, targetG, dayClosed = true, verdict = "met" }) => {
  if (fatG < floorG) {
    if (!dayClosed)
      return verdict === "behind" ? { colour:"amber", label:"Increase" } : { colour:"green", label:"On pace" };
    const pctBelow = floorG > 0 ? (floorG - fatG) / floorG : 1;
    return { colour: pctBelow >= FAT_FLOOR_RED_BELOW_PCT ? "red" : "amber",
      label:"Add some healthy fats", floorBreach:true };
  }
  if (fatG <= targetG) return { colour:"green", label:"On target" };
  const pctOver = targetG > 0 ? (fatG - targetG) / targetG : 1;
  if (pctOver < FAT_CEILING_AMBER_PCT) return { colour:"green", label:"On target" };
  const colour = pctOver < FAT_CEILING_RED_PCT ? "amber" : "red";
  return { colour, label:"OVER", ceilingBreach: colour !== "green" };
};

// Carbs — pure flex, no bound of its own. Under is always fine; over only ever reads amber as
// a symptom of calories also being over (carbs never independently drives the hero's action).
const carbsDayScore = ({ carbsG, targetG, caloriesOver }) => {
  if (carbsG > targetG && caloriesOver) return { colour:"amber", label:"Over — with calories" };
  return { colour:"green", label:"On target" };
};

// Day close (§4) — reuses the coach's own eating-window pacing (EATING_WINDOW_H, paceVerdict)
// for any day with logging at all; that math alone never closes a day with NOTHING logged
// (elapsed stays 0 forever), so a hard local-time fallback covers that one case, proposed at
// 22:00 so an unlogged day still eventually reads as a miss rather than "on pace" all night.
// OPEN (§4): the two conditions aren't proven mutually exclusive for a very late first meal —
// flagged in the spec, not resolved here.
const DAY_CLOSE_FALLBACK_HOUR = 22;
const isDayClosed = ({ firstMealHour, nowHour }) =>
  firstMealHour == null ? nowHour >= DAY_CLOSE_FALLBACK_HOUR : (nowHour - firstMealHour) >= EATING_WINDOW_H;

// Hero priority — the card's single headline word + one action line when several macros need
// attention at once. DECIDED order for Cut/Bulk (pairwise scenarios in the spec): fat-minimum
// breach (hard safety) > calories out of range > fat-over-limit > protein under target.
// Maintain's own ordering is left explicitly unresolved by the spec ("mixes units with no
// stated conversion... isn't actually computable as written") — ADOPTED the same order here as
// the consistent default, since fat-below-minimum is confirmed to win first on Maintain too and
// nothing argues for a different order among the rest. Flagged as adopted, not re-decided.
const heroFor = ({ protein, calories, fat }) => {
  // The rule names stay in identifiers only (`floorBreach`/`ceilingBreach`) — never on screen. The word
  // shown for either fat case is just "FAT"; the action line is what says what's actually wrong.
  if (fat.floorBreach)              return { colour: fat.colour,      word:"FAT", action:"Add some healthy fats." };
  if (calories.colour !== "green")  return { colour: calories.colour, word:"CALORIES",   action: calories.heroAction || calories.label };
  // Was `fat.ceilingBreach`. Widened to any non-green fat that isn't a minimum breach: today that
  // is still exactly going over the limit, plus the new mid-day "behind on fat" state above, which
  // belongs at this same rank — "fat, but not the minimum" — rather than needing a rank of its own.
  if (fat.colour !== "green")       return { colour: fat.colour,      word:"FAT",        action: fat.label };
  if (protein.colour !== "green")   return { colour: protein.colour,  word:"PROTEIN",    action: protein.label };
  return { colour:"green", word:"ON TRACK", action:"Nice work today." };
};

// ── The weekly rolling read ─────────────────────────────────────────
// "This week" = the last 7 days ending today, not the calendar week (Background).
const WEEK_BAND_KCAL           = 250; // OPEN — proposed width, mirrors the ±500 mode deltas
const WEEK_MIN_HISTORY_DAYS    = 7;
const WEEK_FLOOR_MAJORITY_DAYS = 4;   // DECIDED, founder, 2026-09-04

const weekBandFor = diffFromBaseline => {
  if (diffFromBaseline <= -WEEK_BAND_KCAL) return "cut";
  if (diffFromBaseline >=  WEEK_BAND_KCAL) return "bulk";
  return "maintain";
};

const WEEK_READ_COPY = {
  cut:      { cut:      { colour:"green", comment:"This week's been a real cut — averaging a genuine deficit. Keep going." },
              maintain: { colour:"amber", comment:"This week hasn't been a cut. Hit your targets and watch this change." },
              bulk:     { colour:"red",   comment:"This week's average has actually run as a surplus — a cut needs it below maintenance to work." } },
  maintain: { cut:      { colour:"amber", comment:"This week's average has actually run a bit under — more of a cut than maintain. More food would bring it back." },
              maintain: { colour:"green", comment:"Right where maintain should be this week." },
              bulk:     { colour:"amber", comment:"This week's average has actually run a bit over — more of a bulk than maintain." } },
  bulk:     { cut:      { colour:"red",   comment:"This week's average has actually been a deficit — a bulk needs it above maintenance to build." },
              maintain: { colour:"amber", comment:"This week hasn't been a bulk. Hit your targets and watch this change." },
              bulk:     { colour:"green", comment:"This week's been a real bulk — averaging a genuine surplus. Keep fuelling it." } },
};

// days: up to the last 7 daily entries — `{ kcal, loggedAnything, floored }`. tdeeBaseline: raw
// TDEE (maintenance, NOT adjusted for the selected mode — see the spec's own worked example,
// which measures distance from raw TDEE; that's what lets "reads as" disagree with "selected").
const weeklyIntakeScore = ({ days, selectedMode, tdeeBaseline }) => {
  const totalDays = days.length;
  if (totalDays < WEEK_MIN_HISTORY_DAYS) return { state:"filling-in", daysUsed:0, totalDays };

  const assessable = days.filter(d => d.loggedAnything);
  const daysUsed = assessable.length;
  // Nothing logged all week → there is no week to read. This check MOVED ABOVE the
  // majority-held-up override on 2026-09-09: below it, a week with nothing logged at all returned
  // a green "This week's been a real cut — averaging a genuine deficit. Keep going." built from
  // zero days of evidence. Not logging must never outscore logging honestly — guardrail §6, the
  // exact inversion the founder's unlogged-day decision was made to close.
  if (daysUsed === 0) return { state:"filling-in", daysUsed, totalDays };

  const avgKcal = assessable.reduce((s, d) => s + d.kcal, 0) / daysUsed;
  // Each day's maintenance includes the workout bonus folded into that day's target (the
  // snapshot's `workoutBonus`). tdeeBaseline alone is resting-life maintenance, so comparing
  // against it counted every calorie eaten back on a training day as "no deficit" — a user
  // hitting their Cut target every day of a four-session week was told "This week hasn't been
  // a cut". Fixed 2026-09-30. Days without a recorded bonus count as 0, as before.
  const avgBonus = assessable.reduce((s, d) => s + (Number(d.bonus) || 0), 0) / daysUsed;
  const band    = weekBandFor(avgKcal - (tdeeBaseline + avgBonus));

  // The founder's majority-held-up override (DECIDED 2026-09-04): a week where a safety minimum held
  // the daily target up on 4+ of the 7 days reads as "cut" outright, because there was never a
  // lower number on offer to compare against.
  //
  // NARROWED 2026-09-09: it no longer overrides a week whose logged average is a genuine surplus.
  // The founder's reasoning is entirely about the TARGET having been held up by a minimum — it says nothing
  // about what was actually eaten. As first built, a 50 kg woman pinned at SAFE_MIN 1200 who
  // logged four days averaging 3,150 kcal was told "This week's been a real cut — averaging a
  // genuine deficit. Keep going." while the ring beside it showed four red days.
  //
  // STILL OPEN, founder call, deliberately not decided here: a day with NO snapshot at all still
  // gets a vote in this majority, because Dashboard reconstructs its held-up status from the
  // CURRENT profile. Whether a day the user never logged should count toward "a week spent mostly
  // at the safety minimum" is a product judgement, not a bug — see
  // features/dashboard/04-intake-scoring-implementation-review.md.
  const flooredCount = days.filter(d => d.floored).length;
  if (flooredCount >= WEEK_FLOOR_MAJORITY_DAYS && band !== "bulk")
    return { readsAs:"cut", ...WEEK_READ_COPY[selectedMode].cut,
      daysUsed, totalDays, avgKcal: Math.round(avgKcal), override:"floor-majority" };

  return { readsAs:band, ...WEEK_READ_COPY[selectedMode][band], daysUsed, totalDays, avgKcal: Math.round(avgKcal) };
};

// ── Adaptive TDEE ─────────────────────────────────────────────

const dateKey = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");

// ── Range windows and day-key arithmetic (features/history/01) ────────
// The History screen shows three windows that are NOT the same, and the bug they caused
// (FL-001) was the result of one expression trying to be all three:
//   • the ROW window    — which days appear on the chart and in the day list
//   • the AVERAGE window — which days the headline average divides by
//   • the label          — which states, in dates, the window the number came from
// Keep them named and separate. Every key here is a LOCAL calendar day via dateKey and
// honours the dev clock, so a window's size cannot change with the hour it is read.
// Never toISOString — that is UTC, and __tests__/datekeys.test.js now fails the build for it.
const RANGE_DAYS = { W:7, "30D":30, "3M":90, "1Y":365, ALL:0 };

// The ROW window, inclusive at both ends. Deliberately n+1 keys (for W: 06–13, eight days,
// exactly what shipped) so the chart and the day list keep every row they have today —
// narrowing this instead of the denominator would empty both body charts on day one and make
// today untappable. `ALL` returns an empty lower bound rather than doing Date arithmetic on
// 99999 days.
const rangeWindow = (range, nowMs = Date.now() + getDevDateOffset() * 86400000) => {
  const to = dateKey(new Date(nowMs));
  const n  = RANGE_DAYS[range];
  if (!n) return { from:"", to };
  const s = new Date(nowMs);
  s.setDate(s.getDate() - n);
  return { from: dateKey(s), to };
};

// The app's one test for "this day has intake". Lifted verbatim from the weekly ring so the
// two engines cannot drift: kcal OR entries, never entries alone, because a snapshot pulled
// from Supabase before its food_logs rows arrive has real kcal and an empty array.
const hasIntake = row =>
  !!row && ((Number(row.kcal) || 0) > 0 || (row.logs && row.logs.length > 0));

// The AVERAGE window: complete days with intake. Two clauses, not one — "complete days only"
// alone still counts every past day the app was merely OPENED as a favourable zero, because
// the daily snapshot effect writes a row whether or not anything was logged.
const avgRowsOf = (rows, todayK) => rows.filter(d => d.date < todayK && hasIntake(d));

// Every day in a window, oldest first (FL-009). Charts are plotted against this rather than
// against their own readings, so one step across a chart is always one day: a two-day gap takes
// twice the width of a one-day step instead of looking like a single stride. The kcal chart
// already behaved this way, because history has a row per day; weight and body fat did not,
// because they have a row per READING — that inconsistency is the actual defect.
//
// Gaps are bridged rather than broken (the lines keep connectNulls), so a missing day costs no
// visual noise; it just stops a slow change from reading as a fast one.
const daySpine = (fromKey, toKey) => {
  if (!fromKey || !toKey || fromKey > toKey) return [];
  const out = [], d = new Date(fromKey + "T12:00:00");
  for (let i = 0; i < 4000; i++) {
    const k = dateKey(d);
    if (k > toKey) break;
    out.push(k);
    d.setDate(d.getDate() + 1);
  }
  return out;
};

// Place already-computed rows onto a day spine by date. The rows keep whatever their own
// engine worked out — this only decides WHERE each one sits on the axis.
const onDaySpine = (spine, rows, keyOf) => {
  const by = Object.fromEntries((rows || []).map(r => [keyOf(r), r]));
  return spine.map(k => by[k] ? { ...by[k], date: fmtShort(k), rawDate: k }
                              : { date: fmtShort(k), rawDate: k });
};

// One formatter for every window label, so Jest owns the format and no two labels can
// disagree. Both keys come from the same window that filtered the rows — never re-derived.
// An explicit month list, not toLocaleDateString({month:"short"}) — that renders September as
// "Sept" in Node and "Sep" in some browsers, which would make the label format depend on where
// it ran and the test unable to pin it.
const MON_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmtRange = (fromKey, toKey) => {
  if (!fromKey || !toKey) return "";
  const a = new Date(fromKey + "T12:00:00"), b = new Date(toKey + "T12:00:00");
  return a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
    ? `${a.getDate()}–${b.getDate()} ${MON_SHORT[b.getMonth()]}`
    : `${a.getDate()} ${MON_SHORT[a.getMonth()]}–${b.getDate()} ${MON_SHORT[b.getMonth()]}`;
};
// One date on its own, for "vs 14 Aug" — same month names, same rules.
const fmtDay = key => {
  if (!key) return "";
  const d = new Date(key + "T12:00:00");
  return `${d.getDate()} ${MON_SHORT[d.getMonth()]}`;
};

const weighRollingAvg = (weighIns, beforeDate, n = 7) => {
  const subset = weighIns.filter(w => w.date < beforeDate).slice(-n);
  if (subset.length < 3) return null;
  return subset.reduce((a, w) => a + w.weight, 0) / subset.length;
};

// FL-013 — a trailing mean over CALENDAR days, computed from the FULL weigh-in list.
// The chart's old version counted READINGS over the range-filtered array, so at the left edge the
// window expanded from 3 readings to 7 and manufactured slope out of nothing: replicated, a
// perfectly flat 98.5 kg week with one low first reading drew +0.30 kg, and a genuine slow loss
// drew +0.2 against a real +0.6. It also changed meaning when the range chip changed, while the
// tooltip called it a 7-day average. Returns null rather than averaging thin air.
const WEIGHT_MEAN_MIN_READINGS = 3;
const rollingWeightMean = (weighIns, key, spanDays = 7, minReadings = WEIGHT_MEAN_MIN_READINGS) => {
  const s = new Date(key + "T12:00:00");
  s.setDate(s.getDate() - (spanDays - 1));
  const from = dateKey(s);
  const win = weighIns.filter(w => w.date >= from && w.date <= key);
  if (win.length < minReadings) return null;
  return { kg: win.reduce((a, w) => a + w.weight, 0) / win.length, n: win.length, from, to: key };
};

// The weight figure, per founder decision Q4 (2026-09-13): this week's 7-day mean against the
// PREVIOUS 7-day mean. Two non-overlapping calendar windows, so the figure rests on 14 days of
// data even though it reads as a week, and no mean is ever differenced against itself — that last
// part is what made the old headline overstate by roughly 3x. Two readings per window is the
// minimum; below that it returns null and the card says so instead of guessing.
const WEIGHT_TREND_MIN_PER_WINDOW = 2;
const weightTrendKg = (weighIns, toKey, spanDays = 7) => {
  const recent = rollingWeightMean(weighIns, toKey, spanDays, WEIGHT_TREND_MIN_PER_WINDOW);
  const pe = new Date(toKey + "T12:00:00");
  pe.setDate(pe.getDate() - spanDays);
  const prior = rollingWeightMean(weighIns, dateKey(pe), spanDays, WEIGHT_TREND_MIN_PER_WINDOW);
  if (!recent || !prior) return null;
  return {
    kg: Math.round((recent.kg - prior.kg) * 10) / 10,
    recent, prior, from: prior.from, to: recent.to,
  };
};

// Adaptive-TDEE convergence (energy-model Step 2). The estimate error (in kcal/day) is
// measured from the gap between actual and expected weight change, then applied as a
// DAMPED, per-run-capped step so it converges without lurching. Two structural fixes over
// the old flat ±150 integrator (which slammed to the ±600 cap and pinned there for ~10
// days before settling — a lag-induced overshoot):
//   • Dead-time compensation: the 7-day trailing weight window can't yet reflect an
//     adjustment made in the last 7 days, so we SUBTRACT that in-flight adjustment from
//     the measured error — otherwise the integrator re-counts a correction already working
//     its way through and overshoots.
//   • Confidence-scaled step cap: sparser data (low confidence) moves cautiously; a
//     well-established history is allowed larger steps, so a real 500 kcal gap closes in
//     ~3 weeks (simulated) yet never lurches.
// The accumulated adjustment is still bounded by ADJ_CAP (±600, feature-04 policy) and the
// maintenance minimum (BMR × 1.2) at the target layer. Engages at 6 weigh-ins (was 8).
const CAL_MIN_WEIGHINS = 6;
const CAL_GAIN         = 0.8;                              // proportional gain toward the measured error
const CAL_STEP_CAP     = { low: 100, medium: 150, high: 200 }; // per-run cap by confidence tier
const CAL_STEP_ROUND   = 25;                              // step granularity (kcal)
const CAL_MIN_STEP     = 25;                              // ignore sub-25 nudges (applied at the call site)
const ADJ_CAP          = 600;                             // accumulated adjustment limit (feature 04)
// features/energy-safety/09 — a raise can't be re-credited off substantially the same
// evidence a prior raise already used (recentAvg/olderAvg are themselves 7-day windows),
// and while cutting, a lowering signal can undo a raise's own recent, still-provisional
// work without touching older, settled evidence. Both `@founder-blocking` in the spec;
// confirmed at these values 2026-09-11.
const RAISE_MIN_INTERVAL_DAYS    = 7;
const RAISE_REVERSAL_WINDOW_DAYS = 21;

// How much of the current adjustment is still "provisional" (from a raise applied within
// RAISE_REVERSAL_WINDOW_DAYS) vs "settled" (older), and how many days since the last
// APPLIED raise — both derived from adjLog, which already exists for dead-time
// compensation. One function so the two call sites (applying a new step, and previewing
// whether a correction is currently held) can never quietly diverge.
const raiseContext = (adjLog, tdeeAdj) => {
  const now = Date.now();
  const cutoffKey = dateKey(new Date(now - RAISE_REVERSAL_WINDOW_DAYS * 86400000));
  const recentPortion = adjLog.filter(a => a.date > cutoffKey).reduce((s, a) => s + a.adj, 0);
  const lastRaise = [...adjLog].reverse().find(a => a.adj > 0);
  return {
    settledAdj: tdeeAdj - recentPortion,
    daysSinceLastRaise: lastRaise
      ? Math.floor((now - new Date(lastRaise.date + "T00:00:00").getTime()) / 86400000)
      : Infinity,
  };
};

const runCalibration = (history, weighIns, baseTDEE, inFlightAdj = 0, raiseState = {}) => {
  const { daysSinceLastRaise = Infinity, tdeeAdj = 0, settledAdj = tdeeAdj } = raiseState;
  if (weighIns.length < CAL_MIN_WEIGHINS) return null;
  // Honour the dev clock, like todayKey does. A raw `new Date()` here meant a seeded test day
  // calibrated against the real calendar, so no test could reach this window's edges.
  const today = new Date(Date.now() + getDevDateOffset() * 86400000);
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoKey = dateKey(weekAgo);

  const recentAvg = weighRollingAvg(weighIns, dateKey(new Date(today.getTime() + 86400000)), 7);
  const olderAvg  = weighRollingAvg(weighIns, weekAgoKey, 7);
  if (!recentAvg || !olderAvg) return null;

  const actualChange = recentAvg - olderAvg;

  // The intake window: 7 COMPLETE days ending yesterday. Two defects fixed in one expression.
  // FL-012 — `>= weekAgoKey` alone spans eight keys, the same off-by-one as FL-001, and here it
  // moves the calorie target rather than a label.
  // FL-014 — a partial today entered this average: with 400 kcal logged, avgKcal fell 2510 → 2246
  // and the apparent estimate error more than doubled (−199 → −463), in the lowering direction.
  const yesterdayKey = dateKey(new Date(today.getTime() - 86400000));
  const recentHist   = history.filter(d => d.date >= weekAgoKey && d.date <= yesterdayKey && d.kcal > 0);
  if (recentHist.length < 4) return null;

  // Coach safeguard: AI-estimated days are softer evidence than weighed/typed
  // ones. Weight each day's intake by its confidence and drop near-guess days
  // (<50%) so a biased AI estimate can't silently retrain TDEE. Days whose logs
  // we can't inspect default to full confidence (legacy snapshots / no `conf`).
  const trusted = recentHist
    .map(d => ({ kcal: d.kcal, bonus: d.workoutBonus || 0, w: (d.logs ? intakeConfidence(d.logs) : 100) / 100 }))
    .filter(x => x.w >= 0.5);
  if (trusted.length < 4) return null;
  const wSum         = trusted.reduce((a, x) => a + x.w, 0);
  const avgKcal      = trusted.reduce((a, x) => a + x.kcal * x.w, 0) / wSum;
  // features/energy-safety/10 — baseTDEE alone is what the day was expected to burn WITHOUT
  // training. A day the user trained, the target already carries a workout bonus (earn-to-
  // eat) on top of baseTDEE — so eating up near that elevated, correct target must credit
  // the training's own burn too, or it reads as "burns more than we thought" from the bonus
  // alone, every single week the user trains. avgBonus defaults to 0 for snapshots recorded
  // before this field existed — no real value for those days, same as target_kcal's null.
  const avgBonus     = trusted.reduce((a, x) => a + x.bonus * x.w, 0) / wSum;
  const avgDeficit   = (baseTDEE + avgBonus) - avgKcal;
  const expectedChange = -(avgDeficit * 7) / 7700;
  const discrepancy  = actualChange - expectedChange;
  const errKcal      = -discrepancy * 7700 / 7;           // signed estimate error, kcal/day
  const effErr       = errKcal - inFlightAdj;             // dead-time compensation
  const confidence   = weighIns.length >= 28 ? "high" : weighIns.length >= 14 ? "medium" : "low";
  const cap          = CAL_STEP_CAP[confidence];
  const rawAdj = Math.max(-cap, Math.min(cap,
    Math.round(CAL_GAIN * effErr / CAL_STEP_ROUND) * CAL_STEP_ROUND));

  // ── THE ASYMMETRY (features/energy-safety/04) ──
  // The loop above is symmetric: it lowers the estimate for a disappointing scale
  // exactly as readily as it raises it for a good one. Those two directions are not
  // equally safe. Guessing high costs some progress; guessing low walks a dieter toward
  // under-eating 25 kcal at a time while telling them it is correct — which is the
  // mechanism that started this workstream.
  //
  // So: the estimate is only ever LOWERED when the user was NOT cutting. A weight rise
  // (or a stall) while eating below maintenance has five innocent explanations — water
  // from stress or under-eating, glycogen, a full gut, salt, lean mass gained while
  // training — and none of them mean a lower burn. Eating AT or ABOVE maintenance and
  // still not losing is clean evidence, and there we act on it.
  //
  // This defers the correction, it doesn't discard it: an over-estimated maintenance
  // surfaces as a stall, file 03's stall check suggests a break, and a break is Maintain
  // — where this refusal lifts and the loop converges normally. Raising is NEVER damped.
  //
  // "Was I cutting" is measured from what was EATEN, not from the declared daily mode
  // (founder decision Q3, 2026-09-13). Two reasons the mode is the wrong source here:
  //
  // 1. It is editable. A past day's mode can be corrected from History (FL-010), and a
  //    CUT→MAINTAIN edit inside this window could tip the majority, lift the refusal below,
  //    and let a lowering through at the NEXT weigh-in — written to tdee_adj and adjLog, and
  //    not undone by putting the mode back. A label should never be able to move the target.
  // 2. The prose above already says the real test: the innocent explanations apply "while
  //    eating below maintenance", and clean evidence is "eating AT or ABOVE maintenance and
  //    still not losing". That is avgDeficit, which is right here, weighted by intake
  //    confidence, and derived from food that was actually logged.
  //
  // The daily mode still grades every day and still colours the ring — this changes only
  // which signal is allowed to gate the calorie target.
  const wasCutting = avgDeficit > 0;

  // features/energy-safety/09, Fix A — a raise re-triggering under RAISE_MIN_INTERVAL_DAYS
  // after the last APPLIED raise is still mostly the same evidence as that raise already
  // used (recentAvg/olderAvg are themselves 7-day windows), so it's held rather than
  // credited again. Nothing is hidden: `wouldHaveBeen` still reports it, same as `refused`.
  const raiseHeld = rawAdj > 0 && daysSinceLastRaise < RAISE_MIN_INTERVAL_DAYS;

  // Fix B — while cutting, a lowering signal can erode a raise's OWN recent, still-
  // provisional contribution, but never dip below the older, settled evidence beneath it —
  // exactly file 04's original protection, now scoped to what's actually still provisional
  // instead of the whole accumulated adjustment. With no recent raise (settledAdj ===
  // tdeeAdj), this reduces to file 04's original refusal, unchanged.
  let adj = rawAdj, refused = false;
  if (raiseHeld) {
    adj = 0;
  } else if (rawAdj < 0 && wasCutting) {
    const lowest = Math.min(settledAdj, tdeeAdj); // the lower limit can never sit above the current value
    adj = Math.max(lowest, tdeeAdj + rawAdj) - tdeeAdj;
    refused = adj === 0;
  }

  return { adj, refused, raiseHeld, wouldHaveBeen: rawAdj, confidence,
    actualChange: Math.round(actualChange * 10) / 10,
    expectedChange: Math.round(expectedChange * 10) / 10, avgKcal: Math.round(avgKcal) };
};

// ── Body measurements — Navy-method body-fat % (features/body/01) ─────
// US Navy circumference method (Hodgdon & Beckett, 1984, Naval Health Research
// Center), metric form. Male: height + neck + waist. Female: + hip. The domain
// guard (waist − neck, or waist + hip − neck for female) must be a positive
// number before log10 is taken — callers check this first.
const bodyMeasurementFormula = sex => (sex === "female" ? "female" : "male");

const navyBodyFat = ({ sex, heightCm, neckCm, waistCm, hipCm }) => {
  const formula = bodyMeasurementFormula(sex);
  const h = Number(heightCm), n = Number(neckCm), w = Number(waistCm), hip = Number(hipCm);
  if (!(h > 0) || !(n > 0) || !(w > 0)) return null;
  if (formula === "male") {
    const domain = w - n;
    if (!(domain > 0)) return null;
    const bf = 495 / (1.0324 - 0.19077 * Math.log10(domain) + 0.15456 * Math.log10(h)) - 450;
    return Math.round(bf * 10) / 10;
  }
  if (!(hip > 0)) return null;
  const domain = w + hip - n;
  if (!(domain > 0)) return null;
  const bf = 495 / (1.29579 - 0.35004 * Math.log10(domain) + 0.221 * Math.log10(h)) - 450;
  return Math.round(bf * 10) / 10;
};

// Before any reading can touch p.bodyFat — proposed, pending founder confirmation
// (features/body/01-measurement-tracking.feature Numbers Contract).
const SYNC_GATE          = 4;   // measurements, same formula
const TREND_MIN_POINTS   = 4;   // chart trend-line sufficiency — same value today, a separate constant
const BF_SYNC_STEP_CAP   = 3;   // percentage points a single sync may move p.bodyFat, RAISING direction only

// Mirrors weighRollingAvg's n-before-averaging shape, filtered to the formula the
// profile's CURRENT sex computes (app.jsx body/01 finding 5) — a sex change ages old-
// formula readings out of the window with no stored reset state, just a different
// filter result on the next call.
const bodyFatRollingAvg = (measurements, sex, beforeDate, n = SYNC_GATE) => {
  const formula = bodyMeasurementFormula(sex);
  const subset = (measurements || [])
    .filter(m => m.formula === formula && m.date < beforeDate)
    .slice(-n);
  if (subset.length < n) return null;
  return subset.reduce((a, m) => a + m.computed_bf, 0) / subset.length;
};

// The sync mechanism itself: one function, called unconditionally on every measurement
// save or edit — not a separate "gate-crossing" path — so isLeanBody/bmrOf/computeMacros
// (app.jsx:282-390) never have a code path where a raw, unsynced reading reaches them,
// at any reading count, not only the first four. Returns the new p.bodyFat value, or null
// if nothing should change (below the sync gate, or the average didn't move the number).
//
// ASYMMETRIC by direction, mirroring runCalibration's own cutting-aware refusal
// (app.jsx:718-739): a reading that computes LEANER than the current value applies in
// full, promptly — the direction this feature exists to surface. A reading that computes
// FATTER while the user is cutting is the risky direction (it would understate lean mass
// and delay isLeanBody tripping exactly when a real recomposition needs it most) and gets
// capped at BF_SYNC_STEP_CAP. Not damped while not cutting — same asymmetry, same reason.
const syncedBodyFat = ({ currentBodyFat, measurements, sex, beforeDate, cutting }) => {
  const avg = bodyFatRollingAvg(measurements, sex, beforeDate, SYNC_GATE);
  if (avg == null) return null;
  const current = Number(currentBodyFat) || 18;
  const target = Math.round(avg * 10) / 10;
  if (target === current) return null;
  if (target < current || !cutting) return target;
  return Math.round(Math.min(target, current + BF_SYNC_STEP_CAP) * 10) / 10;
};

// ── Body measurements: what a save reports, and History (features/body/02) ──
// 02 is presentation and feedback only. Every value below is a JOIN BY DATE over what 01
// already stores — weighIns[] and bodyMeasurements[], both keyed by `date`. Nothing here
// adds a stored field and nothing here goes into a sync payload: a column that does not
// exist in Postgres makes the whole upsert fail with no visible error, which is what cost
// this repo its history sync on 2026-09-11. The history snapshot carries no body data.

const MEASUREMENT_SITES = ["neck", "waist", "hip"];

// The signed change at each tape site between two readings, rounded to 0.1cm — subtracting
// two one-decimal numbers in binary floating point does not give a one-decimal number
// (95.3 − 94.8 = 0.5000000000000071), so the rounding is load-bearing. `hip` is explicitly
// null on every male-formula row, so a site is reported only when BOTH readings have it —
// which also means a reading taken under the other formula still reports neck and waist,
// because a neck is a neck under either. Returns null when there is no earlier reading:
// the first one ever has nothing to say here.
const measurementSiteChanges = (prev, next) => {
  if (!prev || !next) return null;
  const out = [];
  for (const site of MEASUREMENT_SITES) {
    const a = prev[site], b = next[site];
    if (a == null || b == null || !isFinite(Number(a)) || !isFinite(Number(b))) continue;
    out.push({ site, change: Math.round((Number(b) - Number(a)) * 10) / 10 });
  }
  return out.length ? out : null;
};

// Which sites have a direction that means something. Waist (both formulas) and hip (female
// formula) are fat-storage sites: a smaller number is the direction this app exists to help
// with, so they take the same accent colour the weight trend already uses for a falling
// weight. NECK IS DELIBERATELY ABSENT. Under the Navy formula a BIGGER neck computes a
// LEANER body-fat %, so applying the waist rule to neck would show a shrinking neck as the
// bad result and a growing one as the good one — during a deficit a shrinking neck is most
// likely lost muscle or a tape sitting differently, and neither is something to colour.
// Neck's change is still shown at any size; it just carries no valence.
// (features/body/02, nutrition-coach veto.)
const fatDirectionSites = formula => (formula === "female" ? ["waist", "hip"] : ["waist"]);

// "+0.5cm" / "-0.5cm" / "no change". Same sign formatting the weight trend badge uses, per
// the founder's "keep ui consistent with weight graph". There is no size below which a
// change is hidden or shown differently (DECIDED, founder, 2026-09-11).
const formatSiteChange = v => (v === 0 ? "no change" : (v > 0 ? "+" : "") + v + "cm");

const siteChangeColor = (site, change, formula) =>
  change === 0 || !fatDirectionSites(formula).includes(site) ? "var(--text-hi)"
  : change < 0 ? "var(--accent)" : "var(--bulk)";

// The body-fat change across a stated window, in percentage points, filtered to one formula
// the same way bodyFatRollingAvg is — a sex change switches regressions and the two numbers
// are not comparable. Null unless a reading exists at or before the window start AND the
// newest reading is inside the window: with every reading older than 30 days the newest one
// would be compared against itself and report 0, which reads as "your body fat has not moved
// in a month" when nothing has been measured in a month.
//
// 30 days, not a reading-to-reading difference, because half a centimetre of tape slip at two
// sites moves this estimate ±0.67 points while a full week of real fat loss moves it 0.40. A
// month of real change is 1.61 points, which clears that band (features/body/02 header).
const BF_WINDOW_DAYS = 30;
// The two readings the window change is built from. Split out so the number and the label that
// names its comparison date share ONE definition of the window — the old copy said "since last
// month" while subtracting a reading with no upper age limit, so a reading from six months ago
// was reported as last month's.
const bodyFatWindowRows = (measurements, sex, asOfMs = Date.now(), days = BF_WINDOW_DAYS) => {
  const formula = bodyMeasurementFormula(sex);
  const rows = (measurements || []).filter(m => m.formula === formula && m.computed_bf != null);
  if (rows.length < 2) return null;
  const startKey = dateKey(new Date(asOfMs - days * 86400000));
  const last = rows[rows.length - 1];
  if (last.date <= startKey) return null;
  const before = rows.filter(m => m.date <= startKey);
  if (!before.length) return null;
  return { last, before: before[before.length - 1] };
};

const bodyFatWindowChange = (measurements, sex, asOfMs = Date.now(), days = BF_WINDOW_DAYS) => {
  const r = bodyFatWindowRows(measurements, sex, asOfMs, days);
  return r ? Math.round((r.last.computed_bf - r.before.computed_bf) * 10) / 10 : null;
};

// The CSV export. Its row set is the UNION of the dates that have a history snapshot, a
// weigh-in, or a tape reading — not just the days with food logged. A snapshot can genuinely
// be missing for a date whose body rows exist, because the two upserts are separate calls and
// one can fail while the other succeeds. Missing cells are left EMPTY: a 0 in a waist column
// is a measurement of zero centimetres, which is a different claim from "not measured".
// Values are exported as stored — kilograms and centimetres — with the unit in the heading,
// because a column whose meaning changes with a display setting is not an archive.
// The raw tape sites for one reading, on one line, WAIST FIRST: waist is the dominant term in
// the Navy formula and the site that actually moves week to week, so it leads and neck follows.
// A site the reading does not have — hip on a male-formula row — is left out entirely. No dash,
// no placeholder: the reading is complete, that site was simply never part of it.
const formatTapeSites = m => {
  if (!m) return "";
  const parts = [];
  if (m.waist != null) parts.push("waist " + m.waist);
  if (m.neck  != null) parts.push("neck " + m.neck);
  if (m.hip   != null) parts.push("hip " + m.hip);
  return parts.join(" · ");
};

// Whole days between two reading dates. Null when there is no earlier reading, which is what
// makes the first reading's interval omitted rather than shown as 0 — and null again if the
// dates are the same or out of order, so a corrected same-day entry says nothing instead of
// claiming "0 days later".
const readingIntervalDays = (prevDate, date) => {
  if (!prevDate || !date) return null;
  const ms = new Date(date + "T00:00:00").getTime() - new Date(prevDate + "T00:00:00").getTime();
  return ms > 0 ? Math.round(ms / 86400000) : null;
};

// One row per reading, carrying everything BOTH body charts draw and everything the body-fat
// tooltip reports. One builder, so the two charts can never disagree about which readings are
// plotted or what the average is built from (features/body/02).
//
// The rolling average uses TREND_MIN_POINTS exactly as the body-fat chart already did — this
// file does not invent a second smoothing rule and does not change that constant. Each row
// also carries `avgN`, the number of readings its average is actually built from, so the
// tooltip states what it is built from rather than implying a fixed count. When founder
// decision 3 lands and TREND_MIN_POINTS drops, both charts follow from one edit.
const measurementChartRows = (measurements, n = TREND_MIN_POINTS) =>
  (measurements || []).map((m, i, arr) => {
    const win = arr.slice(Math.max(0, i - (n - 1)), i + 1);
    const enough = win.length >= n;
    const avgOf = pick => {
      const vals = win.map(pick).filter(v => v != null && isFinite(Number(v))).map(Number);
      return enough && vals.length === win.length
        ? Math.round((vals.reduce((s, v) => s + v, 0) / vals.length) * 10) / 10 : null;
    };
    return {
      date: fmtShort(m.date), rawDate: m.date,
      BODYFAT: m.computed_bf, ROLLING: avgOf(x => x.computed_bf),
      avgN: enough ? win.length : null,
      NECK: m.neck ?? null, WAIST: m.waist ?? null, HIP: m.hip ?? null,
      NECK_AVG: avgOf(x => x.neck), WAIST_AVG: avgOf(x => x.waist), HIP_AVG: avgOf(x => x.hip),
      sites: formatTapeSites(m),
      sinceDays: readingIntervalDays(i > 0 ? arr[i - 1].date : null, m.date),
    };
  });

const CSV_HEADER = ["Date", "Mode", "Calories", "Protein(g)", "Carbs(g)", "Fat(g)", "Water",
  "Training", "Weight(kg)", "Neck(cm)", "Waist(cm)", "Hip(cm)", "BodyFat(%)"];
const csvRows = (history, weighIns, bodyMeasurements) => {
  const byDate = arr => Object.fromEntries((arr || []).map(x => [x.date, x]));
  const days = byDate(history), wIn = byDate(weighIns), tape = byDate(bodyMeasurements);
  const dates = [...new Set([...Object.keys(days), ...Object.keys(wIn), ...Object.keys(tape)])].sort();
  const num = v => (v == null || v === "" || !isFinite(Number(v)) ? "" : Number(v));
  return [CSV_HEADER, ...dates.map(date => {
    const d = days[date], w = wIn[date], m = tape[date];
    return [date,
      d ? (d.mode || "") : "",
      d ? Math.round(d.kcal || 0) : "", d ? Math.round(d.protein || 0) : "",
      d ? Math.round(d.carbs || 0) : "", d ? Math.round(d.fat || 0) : "",
      d ? num(d.water) : "", d ? (d.training ? "Yes" : "No") : "",
      w ? Math.round((Number(w.weight) || 0) * 100) / 100 : "",
      m ? num(m.neck) : "", m ? num(m.waist) : "", m ? num(m.hip) : "",
      m ? num(m.computed_bf) : ""];
  })];
};

// ── Cut cycling (energy-model Step 5; features/energy-safety/02) ──────
// Nothing in the app capped how LONG a cut ran. A deficit from January to June with
// no structured break is the harm this whole workstream exists to prevent.
//
// The unit is a DEFICIT-WEIGHTED DAY ("cut load"), not a calendar day, and it is never
// read from food logs:
//   • WHETHER a day counts comes from the DECLARED daily mode (already stored per day
//     and synced) plus a weight-trend backstop. A log-derived counter goes quiet for
//     the patchy logger — who is exactly the user this protects. Days the app wasn't
//     opened inherit the last known mode; not logging never pauses the clock.
//   • HOW MUCH it counts is dayLoad = deficitFrac / REFERENCE_DEFICIT, where
//     deficitFrac = 1 − target ÷ believable maintenance. So a gentle cut runs much
//     longer before prompting a break and an aggressive one is cautioned sooner
//     (~24 / 12 / ~9.5 real weeks at a 10 / 20 / 25% deficit, bounded above by Step 4's
//     MAX_DEFICIT_FRAC). That IS the protection — which is why this file does NOT also
//     impose a short calendar default. See ENERGY_MODEL.md §5.2 for what was rejected.
//   • Load uses the PRESCRIBED deficit, not the achieved one: the target is known every
//     day without logging, and the error runs toward prompting a break EARLIER than
//     strictly earned, which is the right failure direction for a safety feature.
//
// Coach constraint, binding on all copy here: no day count may be presented as the
// point at which something happens to the body. There is no threshold at which
// testosterone falls or metabolism "breaks"; risk rises with severity × duration, and
// in people with obesity weight loss often IMPROVES testosterone. The card shows REAL
// elapsed weeks, never load — telling a 16-week gentle cutter "you've been cutting for
// 8 weeks" because that is their load would simply be false.
// Exact numbers mirrored in __tests__/logic.test.js.
const REFERENCE_DEFICIT       = 0.20;  // the deficit depth that counts as one full day
const CUT_MIN_FRAC            = 0.05;  // shallower than this is noise, not a cut
const CUT_BLOCK_SOFT_NUDGE    = 56;    // load-days → dismissable amber nudge
const CUT_BLOCK_HARD_PROMPT   = 84;    // load-days → non-dismissable prompt
const CUT_BLOCK_LEAN_SOFT     = 42;    // lean bodies are pulled earlier (Helms)
const CUT_BLOCK_LEAN_HARD     = 56;
const BLOCK_LOSS_TRIGGER      = 0.05;  // 5% of bodyweight lost inside one block
const TREND_CUT_RATE          = 0.0025;// ≥0.25%/wk of sustained loss reads as cutting
const CUT_NUDGE_SNOOZE_DAYS   = 7;     // soft nudge "Not yet"
const CUT_PROMPT_SNOOZE_DAYS  = 3;     // hard prompt "Remind me in 3 days"
const DIET_BREAK_DAYS         = 14;    // rest days that fully drain a block (file 03)
const CUT_BAR_MIN_LOAD        = 7;     // ~a week of real cutting before the gauge says anything
const STALL_WEEKS             = 3;     // weeks of a flat scale that read as stalled
// Slower than this per week over STALL_WEEKS reads as stalled. Deliberately NOT TREND_CUT_RATE:
// that is the bar for "certainly dieting", and the band between the two is slow, working loss —
// 0.2%/wk is ~0.6 kg a month at 100 kg. Calling that a stall told people "the scale hasn't
// moved" while it visibly had, and pushed a break on a cut that was doing its job.
const STALL_RATE              = 0.001; // <0.1%/wk ≈ under 0.3 kg over three weeks at 100 kg
const RECHARGED_CARD_DAYS     = 3;     // the "Recharged" card retires itself after this

// One day's contribution. Returns 0 for anything shallower than CUT_MIN_FRAC so a
// rounding-error "deficit" can't accrue in slow motion.
const dayCutLoad = (targetKcal, maintenanceKcal) => {
  if (!maintenanceKcal || maintenanceKcal <= 0) return 0;
  const frac = 1 - targetKcal / maintenanceKcal;
  if (frac < CUT_MIN_FRAC) return 0;
  return Math.round((frac / REFERENCE_DEFICIT) * 100) / 100;
};

// Lean bodies have less to give, so both thresholds move earlier. Reuses Step 4's
// isLeanBody — deliberately NOT a second leanness threshold.
const cutThresholds = p => isLeanBody(p)
  ? { soft: CUT_BLOCK_LEAN_SOFT, hard: CUT_BLOCK_LEAN_HARD }
  : { soft: CUT_BLOCK_SOFT_NUDGE, hard: CUT_BLOCK_HARD_PROMPT };

// Weight-trend backstop: fraction of bodyweight lost PER WEEK, measured between two
// 7-day rolling averages `spanDays` apart — the same averages the adaptive TDEE uses.
// At the default 7-day span this catches switching to "Maintain" to silence the prompts
// while still under-eating. Over a longer span it is the stall check (file 03): three
// weeks is long enough that a fortnight of water retention can't masquerade as a stall.
// null when there aren't enough weigh-ins — silence beats a confident wrong reading.
const trendLossFrac = (weighIns, todayK, spanDays = 7) => {
  const t = new Date(todayK + "T12:00:00");
  const recent = weighRollingAvg(weighIns, dateKey(new Date(t.getTime() + 86400000)), 7);
  const older  = weighRollingAvg(weighIns, dateKey(new Date(t.getTime() - spanDays * 86400000)), 7);
  if (!recent || !older || older <= 0) return null;
  return ((older - recent) / older) * (7 / spanDays);
};
const weeklyLossFrac = (weighIns, todayK) => trendLossFrac(weighIns, todayK, 7);

// How long the scale has ACTUALLY been flat, in whole weeks — not the length of the window we
// happened to measure. Telling someone eight weeks into a stall that it's "been about three weeks"
// reads as an app that hasn't noticed, and it undersells the case for taking a break.
//
// Widen the span a week at a time and keep going while it still reads as stalled. The first span
// that shows real movement is the point the stall began, so the previous one is the answer. Stops
// when the weigh-ins run out (trendLossFrac returns null), so it can never claim more than the data
// supports. Returns 0 when there is no stall at all.
const STALL_MAX_WEEKS = 26;   // half a year; past this the exact number stops being useful

const stalledWeeks = (weighIns, todayK) => {
  let weeks = 0;
  for (let w = STALL_WEEKS; w <= STALL_MAX_WEEKS; w++) {
    const rate = trendLossFrac(weighIns, todayK, w * 7);
    if (rate == null || rate >= STALL_RATE) break;
    weeks = w;
  }
  return weeks;
};

// Weight up while eating below maintenance (features/energy-safety/04). Derived every
// render rather than stored as an event: the explanation should be on screen whenever the
// situation is real, not only in the moments after a weigh-in. Two weeks rather than one,
// because a single week of water is exactly the noise this is here to explain away.
const GAIN_CUT_MIN_DAYS = 10;   // of the 14 days the trend covers, at least this many were CUT days
const gainWhileCutting = ({ weighIns, todayK, cutting, hist = [] }) => {
  if (!cutting) return false;
  // The trend covers the last two weeks, so the card may only speak when those two weeks were
  // actually a cut. Owner, 2026-11-22: back to Cut after weeks at Maintain, the first morning
  // said "weight up while cutting" about a gain made at maintenance, where it is expected.
  const from = dateKey(new Date(new Date(todayK + "T12:00:00").getTime() - 14 * 86400000));
  const cutDays = (hist || []).filter(d => d && d.date >= from && d.date < todayK && d.mode === "cut").length;
  if (cutDays < GAIN_CUT_MIN_DAYS) return false;
  const rate = trendLossFrac(weighIns, todayK, 14);
  return rate != null && rate < 0;   // a negative loss rate is a gain
};

const EMPTY_CUT_BLOCK = { start:null, load:0, startWeight:null, offRun:0, breakLoad:0,
  lastAccrued:null, lastBreakEnd:null, rechargedOn:null, nudgeAt:null, snoozeAt:null };

// Advance the block by ONE day. Pure, and idempotent at the call site via lastAccrued,
// so re-opening the app can't double-count. `day.cutting` already folds in the mode and
// the trend backstop; `day.load` is 0 on a day that doesn't qualify.
//
// THE DRAIN (file 03). A break is simply not cutting — there is no break state to enter
// or fail. Every non-cut day pays down the open block PRO RATA: DIET_BREAK_DAYS of rest
// clear it whatever its size, seven days clear half, three days leave a real dent that
// stands. The rate is fixed from the load the block held when THIS off-stretch began
// (`breakLoad`), which is what makes a partial break worth exactly its length. Maintain
// and Bulk drain identically — it's the days not in cut that count, and no surplus
// multiplier exists that we could defend.
const stepCutBlock = (block, day) => {
  const b = { ...block, lastAccrued: day.date };
  if (day.cutting && day.load > 0) {
    if (!b.start) { b.start = day.date; b.load = 0; b.startWeight = day.weight ?? null; }
    if (b.startWeight == null && day.weight != null) b.startWeight = day.weight;
    b.load      = Math.round((b.load + day.load) * 100) / 100;
    b.offRun    = 0;
    b.breakLoad = 0;   // the break is over; the next one re-reads the load as it stands then
    return b;
  }
  // Not cutting today. A sub-CUT_MIN_FRAC "deficit" lands here too — it is maintenance in
  // all but name. Remaining load is computed from the ORIGINAL breakLoad rather than by
  // repeated subtraction, so fourteen rest days land exactly on zero at any block size.
  b.offRun = (b.offRun || 0) + 1;
  if (b.start) {
    // First rest day sets the rate. A block stored by a pre-drain build arrives mid-run
    // with no breakLoad, so it starts its break cleanly from today rather than guessing.
    if (b.offRun === 1 || !b.breakLoad) { b.breakLoad = b.load; b.offRun = 1; }
    const left = 1 - b.offRun / DIET_BREAK_DAYS;
    b.load = left <= 0 ? 0 : Math.round(b.breakLoad * left * 100) / 100;
    if (b.load <= 0) {
      // Fully recharged: the block closes, and the one celebration card is armed. Nothing
      // changes mode — the app never resumes a cut on the user's behalf. A block too small
      // to have been worth mentioning gets no celebration either: congratulating someone for
      // recovering from two days of cutting is the app talking to hear itself.
      const worthSaying = b.breakLoad >= CUT_BAR_MIN_LOAD;
      b.start = null; b.load = 0; b.startWeight = null; b.breakLoad = 0; b.offRun = 0;
      b.lastBreakEnd = day.date;
      if (worthSaying) b.rechargedOn = day.date;
      b.nudgeAt = null; b.snoozeAt = null;
    }
  }
  return b;
};

// Catch up from lastAccrued to today. Gap days INHERIT today's cutting/load — the whole
// point is that closing the app doesn't stop the clock. Capped so a year-dormant install
// doesn't spin.
const accrueCutBlock = (block, todayK, day) => {
  const b0 = block || EMPTY_CUT_BLOCK;
  if (b0.lastAccrued === todayK) return b0;
  const today = new Date(todayK + "T12:00:00");
  const days = [];
  if (b0.lastAccrued) {
    const from = new Date(b0.lastAccrued + "T12:00:00");
    for (let d = new Date(from.getTime() + 86400000); d <= today; d = new Date(d.getTime() + 86400000))
      days.push(dateKey(d));
  } else days.push(todayK);
  return days.slice(-370).reduce((b, date) => stepCutBlock(b, { ...day, date }), b0);
};

// One-off repair, run once per device (2026-10-12). Two bugs — a new day opening in Cut, and the
// startup cloud pull overwriting the day just accrued — meant a synced user's break never
// counted: every morning was undone, and the load crept UP while they were at maintenance. The
// fixes stop it recurring, but the days already lost are still missing from the stored block.
// This rebuilds them from what the app recorded at the time: each day's declared mode in history,
// plus the same weight-trend backstop the daily accrual applies.
//
// It only ever ADDS rest days the block missed — a block whose own count is already as long, or
// that is mid-cut, comes back untouched (the same object). It credits only days history actually
// records: the run stops at the first day with no snapshot, rather than inferring rest from
// absence. The drain starts from the block's own load: the true figure is unrecoverable, and
// because the drain is pro rata the day count comes out right regardless — only the bar's height
// is approximate.
const BREAK_REBUILT_KEY = "cut_break_rebuilt_v1";
const rebuildBreakFromHistory = (block, hist, weighIns) => {
  if (!block || !block.start || !block.lastAccrued) return block;
  const byDate    = new Map((hist || []).map(h => [h.date, h]));
  const dayBefore = k => dateKey(new Date(new Date(k + "T12:00:00").getTime() - 86400000));
  const dates = [];
  for (let d = block.lastAccrued; d >= block.start && dates.length < DIET_BREAK_DAYS; d = dayBefore(d)) {
    const h = byDate.get(d);
    if (!h || !MODES[h.mode]) break;        // not recorded — not ours to guess
    const trend = trendLossFrac(weighIns || [], d);
    if (h.mode === "cut" || (trend != null && trend >= TREND_CUT_RATE)) break;
    dates.unshift(d);
  }
  if (dates.length <= (block.offRun || 0)) return block;
  // Replay those days through the normal daily step, so the drain, the close-out and the one
  // "Recharged" card behave exactly as if each had been counted on the day.
  return dates.reduce((b, date) => stepCutBlock(b, { date, cutting: false, load: 0 }),
    { ...block, load: block.breakLoad || block.load, offRun: 0, breakLoad: 0 });
};

const daysBetween = (fromK, toK) =>
  Math.max(0, Math.round((new Date(toK + "T12:00:00") - new Date(fromK + "T12:00:00")) / 86400000));

// Which prompt (if any) to show. Returns REAL elapsed weeks, never load — see the copy
// constraint above. `lossFrac` is loss since the block started, for BLOCK_LOSS_TRIGGER.
//
// THE STALL (file 03). A third route into the soft nudge, and the honest one: cutting for
// STALL_WEEKS with the scale refusing to move means adherence has drifted, the body has
// compensated, or water is masking the loss — and in every one of those "cut harder" is
// the wrong answer while a spell at maintenance is the fix. `stallRate` is the per-week
// loss over that longer span; null (not enough weigh-ins) says nothing rather than
// guessing. Calendar time alone never triggers this — a gentle cut that IS working stays
// unbothered however long it runs.
const cutPromptFor = ({ block, profile, todayK, lossFrac = null, stallRate = null,
    stallSpanWeeks = 0, cutting = false, now = Date.now() }) => {
  if (!block || !block.start) return null;
  const th    = cutThresholds(profile || {});
  const bigLoss = lossFrac != null && lossFrac >= BLOCK_LOSS_TRIGGER;
  const stalled = cutting && stallRate != null && stallRate < STALL_RATE &&
                  daysBetween(block.start, todayK) >= STALL_WEEKS * 7;
  const level = (block.load >= th.hard || bigLoss) ? "hard"
              : (block.load >= th.soft || stalled) ? "soft" : null;
  if (!level) return null;
  const snoozedFor = level === "hard"
    ? (block.snoozeAt ? now - block.snoozeAt < CUT_PROMPT_SNOOZE_DAYS * 86400000 : false)
    : (block.nudgeAt  ? now - block.nudgeAt  < CUT_NUDGE_SNOOZE_DAYS  * 86400000 : false);
  if (snoozedFor) return null;
  return { level, bigLoss,
    // Only claim a stall on the card that can say it kindly; the hard prompt outranks it.
    stalled: stalled && level === "soft" && block.load < th.soft,
    // How long it has really been flat, so the card can say eight weeks when it has been eight.
    // Falls back to the trigger threshold if the caller didn't measure it.
    stallWeeks: Math.max(STALL_WEEKS, stallSpanWeeks || 0),
    weeks:   Math.max(1, Math.round(daysBetween(block.start, todayK) / 7)) };
};

// ── The break gauge (energy Step 5; features/energy-safety/03) ────────
// One number read in two directions: the same cut load fills while cutting and drains
// while not. The bar shows whenever there is something to show — always inside an open
// block, never once the block is closed and nothing is owed. A months-long bulk with a
// clean slate shows nothing at all.
//
// CUT_BAR_MIN_LOAD decides whether any of this is worth mentioning yet, and it matters
// more than it looks. Cut is the DEFAULT mode, so merely opening the app for a day accrues
// load and opens a block — and the drain is pro rata, so a one-day block would spend a
// fortnight announcing "about 14 days to fully recharged" over a single day of cutting.
// Nonsense to read, and it spends the user's trust on nothing. The counter still runs from
// day one (that is the protection); only the TALKING waits for about a week of cutting.
//
// The two directions ask about different numbers, deliberately. While filling, the bar
// appears once your CURRENT load reaches the minimum. While draining, it stays up as long
// as the load was above the minimum when the break BEGAN — otherwise the bar would vanish
// just as you were about to finish, which is the worst possible moment to lose it.
const cutBarFor = ({ block, profile, todayK, cutting = false, weightUp = false }) => {
  if (!block || !block.start || block.load <= 0) return null;
  if (cutting ? block.load < CUT_BAR_MIN_LOAD
              : (block.breakLoad || block.load) < CUT_BAR_MIN_LOAD) return null;
  const th  = cutThresholds(profile || {});
  const pct = Math.max(0, Math.min(100, Math.round((block.load / th.soft) * 100)));
  if (cutting) return { draining: false, pct,
    weeks: Math.max(1, Math.round(daysBetween(block.start, todayK) / 7)) };
  // Draining. The rest-day count is 0 on the day the break is declared, because today
  // already accrued as a cut day — saying "day 1" would be a day's worth of flattery.
  const restDays = block.offRun || 0;
  return { draining: true, pct, restDays, weightUp,
    daysLeft: Math.max(0, DIET_BREAK_DAYS - restDays) };
};

// The one guarded action: going back to Cut mid-break, and only where the app had
// actually advised the break (the block reached its soft-nudge threshold before it
// stopped). A short casual cut never meets friction, and Bulk is never guarded at all.
const cutGuardFor = ({ block, profile, cutting = false }) => {
  if (!block || !block.start || cutting || block.load <= 0) return null;
  if ((block.breakLoad || 0) < cutThresholds(profile || {}).soft) return null;
  return { daysLeft: Math.max(1, DIET_BREAK_DAYS - (block.offRun || 0)) };
};

// One dismissible card when the load reaches zero, which retires itself after
// RECHARGED_CARD_DAYS whether or not it is ever tapped. Then silence — nothing about
// breaks is shown again until there is a new block to talk about.
const rechargedCardDue = (block, todayK) =>
  !!(block && block.rechargedOn && !block.start &&
     daysBetween(block.rechargedOn, todayK) < RECHARGED_CARD_DAYS);

// ── Weigh-in engagement (energy Step 2 companion; features/energy-safety/06) ──
// Seed → calibrate only calibrates if the user weighs in, but the seed stands on its
// own — so we INVITE check-ins, never demand them. The cadence states intent; the
// nudge is one simple universal backstop (a week with no weigh-in). Calibration just
// uses whatever weigh-ins exist. Coach guardrails: default is a few-times-a-week (never
// "daily"); "I'd rather not" fully mutes; supportive, never shaming; no streaks.
const WEIGH_NUDGE_GAP_DAYS      = 7;   // a week with no weigh-in ⇒ a gentle nudge
const WEIGH_NUDGE_COOLDOWN_DAYS = 14;  // silence for this long after a dismissal
const WEIGH_CADENCE = {
  few:    { label: "A few times a week", hint: "Suggested — enough to fine-tune, easy to keep up" },
  daily:  { label: "Daily",              hint: "You like to track your weight day to day" },
  weekly: { label: "Weekly",             hint: "A weekly check-in is plenty" },
  off:    { label: "I'd rather not",     hint: "We'll rely on your profile estimate — no reminders" },
};
const WEIGH_CADENCE_ORDER = ["few", "daily", "weekly", "off"]; // suggested option first
const weighCadenceOf = p => (p && WEIGH_CADENCE[p.weighCadence] ? p.weighCadence : "few");
const daysBetweenTs  = (aTs, bTs) => Math.floor((bTs - aTs) / 86400000);
// Pure: should the escalated check-in nudge show? `lastActivityTs` = the last weigh-in,
// or (if the user has never weighed) the first day they were active; null when there is
// no anchor yet (brand-new). Muted entirely when cadence is "off".
const shouldNudgeWeighIn = ({ cadence, lastActivityTs, dismissedTs, now,
  gapDays = WEIGH_NUDGE_GAP_DAYS, cooldownDays = WEIGH_NUDGE_COOLDOWN_DAYS }) => {
  if (cadence === "off") return false;
  if (lastActivityTs == null) return false;
  if (daysBetweenTs(lastActivityTs, now) < gapDays) return false;
  if (dismissedTs != null && daysBetweenTs(dismissedTs, now) < cooldownDays) return false;
  return true;
};

const sg = async k => {
  try { const r = await window.storage.get(k); return r ? r.value : null; }
  catch(e) { return null; }
};
const ss = async (k, v) => {
  try { await window.storage.set(k, v); } catch(e) {}
};

const parseJwt = token => {
  try { return JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))); }
  catch(e) { return {}; }
};

// Haptic confirmation for Create / Update / Delete actions (#4). Fire-and-forget:
// feature-detected, wrapped so an unsupported or throwing Vibration API (e.g. iOS
// Safari) can never block or break the action. Reads never call this.
// 35ms, not 12 — Pixel-class LRA motors barely register a sub-~30ms raw vibrate
// (the keyboard feels crisp because it uses Android's tuned haptic effect, not
// this raw on/off timer). Still a single short tick, not a sustained buzz.
const haptic = (ms = 35) => { try { navigator.vibrate && navigator.vibrate(ms); } catch(e) {} };

// ── Supabase cloud sync ───────────────────────────────────────
// A faked clock must never reach the cloud. Learned the hard way: signing in for real while the
// preview harness sat on a future date wrote future-dated food_logs to Supabase, and when the
// real date caught up those rows were already there and corrupted that day's logging.
//
// Every cloud path in this file goes through sb(), so refusing here closes all of them at once —
// writes, pulls and sign-in alike. Each call site either checks !sb() or sits inside a try/catch,
// so returning null degrades to a no-op rather than throwing.
//
// dev_date_offset is only ever set by preview.html, so this is inert in production. It also covers
// index.html on localhost, which shares an origin — and therefore the offset — with the harness.
const sb = () => (getDevDateOffset() !== 0 ? null : window.supabaseClient);

const syncUpsert = async (table, rows, conflict) => {
  if (!sb() || !rows?.length) return;
  try { await sb().from(table).upsert(rows, { onConflict: conflict }); } catch(e) {}
};

// Resolves true only once the cloud has confirmed both halves — supabase-js reports a failure
// as { error }, not a throw, so a swallowed catch alone would call an outage a success.
const syncFoodLogs = async (uid, date, logs) => {
  if (!uid || !navigator.onLine || !sb()) return false;
  try {
    const del = await sb().from("food_logs").delete().eq("user_id", uid).eq("date", date);
    if (del?.error) return false;
    if (!logs.length) return true;
    const now = new Date().toISOString();
    const up = await sb().from("food_logs").upsert(
      logs.map(l => ({ user_id:uid, date, entry_id:l.id, name:l.name,
        kcal:l.kcal, protein:l.protein, carbs:l.carbs, fat:l.fat,
        conf: l.conf == null ? 100 : l.conf, elements: l.elements || null,
        time:l.time||null, updated_at:now })),
      { onConflict: "user_id,entry_id" });
    return !up?.error;
  } catch(e) { return false; }
};

// A day's logs the cloud hasn't confirmed yet. Learned the hard way (2026-10-20): during a
// Supabase outage the writes failed silently, the next launch's pull read the cloud's older copy
// of the day, and replaced the meals just logged with it. Now every log write is marked pending
// here first and only cleared once syncFoodLogs confirms — and the pull never overwrites a pending
// day: it keeps the phone's copy and retries the upload instead. The marker holds the exact list
// being synced, so a confirm for an older write can't clear a newer one still in flight.
const PENDING_LOGS = "logs_pending__";
const syncFoodLogsTracked = async (uid, date, logs) => {
  const sent = JSON.stringify(logs);
  await ss(PENDING_LOGS + date, sent);
  if (!(await syncFoodLogs(uid, date, logs))) return false;
  if ((await sg(PENDING_LOGS + date)) === sent) {
    try { await window.storage.delete(PENDING_LOGS + date); } catch(e) {}
  }
  return true;
};

const syncWater = async (uid, date, glasses) => {
  if (!uid || !navigator.onLine) return;
  await syncUpsert("water_logs",
    [{ user_id:uid, date, glasses, updated_at:new Date().toISOString() }], "user_id,date");
};

const syncWorkouts = async (uid, date, ws) => {
  if (!uid || !navigator.onLine) return;
  try { await sb().from("workouts").delete().eq("user_id", uid).eq("date", date); } catch(e) {}
  if (!ws.length) return;
  const now = new Date().toISOString();
  await syncUpsert("workouts",
    ws.map(w => ({ user_id:uid, date, entry_id:w.id, type:w.type,
      duration:w.duration, intensity:w.intensity, kcal:w.kcal||0,
      time:w.time||null, notes:w.notes||null, updated_at:now })),
    "user_id,entry_id");
};

const syncProfile = async (uid, p) => {
  if (!uid || !navigator.onLine || !p) return;
  try {
    await sb().from("profiles").upsert({
      id:uid, weight:p.weight, height:p.height,
      body_fat:p.bodyFat, sex:p.sex||null, activity:p.activity||null,
      updated_at:new Date().toISOString()
    });
  } catch(e) {}
};

// Cut-cycling block state (energy Step 5). Deliberately NOT local-only like
// activity/weighCadence: block state is the one thing that has to remember a long cut,
// so a new device must not silently restart the clock at 0. Touches only its own four
// columns, leaving body metrics alone on conflict.
// `cut_break_load` carries the drain rate (file 03). It is what lets a second device
// resume a break at the right speed AND decide the early-return guard the same way this
// one would — the off-day count is re-derived from it on pull, so it needs no column.
const syncCutBlock = async (uid, b) => {
  if (!uid || !navigator.onLine || !b) return;
  try {
    await sb().from("profiles").upsert({
      id: uid,
      cut_block_start: b.start || null,
      cut_block_load:  b.load || 0,
      cut_break_load:  b.breakLoad || 0,
      last_break_end:  b.lastBreakEnd || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
  } catch(e) {}
};

// Persist the compliance consent record onto the profiles row (R2/R6). Upsert
// touches only the consent columns, leaving body metrics untouched on conflict.
const syncConsent = async (uid, meta) => {
  if (!uid || !navigator.onLine || !meta) return;
  try {
    await sb().from("profiles").upsert({
      id: uid,
      age_confirmed_at:       meta.ageConfirmedAt  ? new Date(meta.ageConfirmedAt).toISOString()  : null,
      health_consent_at:      meta.healthConsentAt ? new Date(meta.healthConsentAt).toISOString() : null,
      consent_policy_version: meta.policyVersion || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
  } catch(e) {}
};

// Record consent withdrawal (R2 — withdrawal must be as easy as giving it).
const syncConsentWithdrawn = async (uid) => {
  if (!uid || !navigator.onLine) return;
  try {
    await sb().from("profiles").upsert({
      id: uid, health_consent_withdrawn_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, { onConflict: "id" });
  } catch(e) {}
};

const syncWeighIns = async (uid, wis) => {
  if (!uid || !navigator.onLine || !wis?.length) return;
  const now = new Date().toISOString();
  await syncUpsert("weigh_ins",
    wis.map(w => ({ user_id:uid, date:w.date, weight:w.weight, updated_at:now })),
    "user_id,date");
};

const syncBodyMeasurements = async (uid, ms) => {
  if (!uid || !navigator.onLine || !ms?.length) return;
  const now = new Date().toISOString();
  await syncUpsert("body_measurements",
    ms.map(m => ({ user_id:uid, date:m.date, neck:m.neck, waist:m.waist,
      hip:m.hip ?? null, formula:m.formula, computed_bf:m.computed_bf, updated_at:now })),
    "user_id,date");
};

const syncSettings = async (uid, mode, tdeeAdj, customKcal, acked) => {
  if (!uid || !navigator.onLine) return;
  try {
    await sb().from("settings").upsert({
      id:uid, mode:mode||"cut", tdee_adj:tdeeAdj||0,
      custom_kcal:customKcal||null, aggressive_cut_acked:!!acked,
      updated_at:new Date().toISOString()
    });
  } catch(e) {}
};

const syncMeals = async (uid, meals) => {
  if (!uid || !navigator.onLine) return;
  const now = new Date().toISOString();
  await syncUpsert("meal_library",
    meals.map(m => ({ user_id:uid, name:m.name, kcal:m.kcal,
      protein:m.protein, carbs:m.carbs, fat:m.fat, updated_at:now })),
    "user_id,name");
};

// Deletes are not covered by syncMeals — it only ever upserts, so a meal removed on
// this device stayed in the table and came straight back on the next pull. Remove the
// row by (user_id, name), the same pair the upsert conflicts on. Renaming a meal in the
// editor orphans the old row the same way, so that path deletes the old name too.
const syncMealDelete = async (uid, name) => {
  if (!uid || !navigator.onLine || !sb() || !name) return;
  try { await sb().from("meal_library").delete().eq("user_id", uid).eq("name", name); } catch(e) {}
};

const syncBadges = async (uid, keys) => {
  if (!uid || !navigator.onLine || !keys?.length) return;
  const now = new Date().toISOString();
  await syncUpsert("badges",
    keys.map(badge_key => ({ user_id:uid, badge_key, updated_at:now })),
    "user_id,badge_key");
};

const syncHistory = async (uid, hist) => {
  if (!uid || !navigator.onLine || !hist?.length) return;
  const now = new Date().toISOString();
  await syncUpsert("history_snapshots",
    hist.map(h => ({ user_id:uid, date:h.date, mode:h.mode, kcal:h.kcal,
      protein:h.protein, carbs:h.carbs, fat:h.fat,
      water:h.water||0, training:h.training||false,
      // dashboard/04 — the real per-day target, so a week read on another device grades
      // history against what actually applied that day. Explicit null (not omitted) for
      // snapshots older than this fix, so an upsert never leaves a stale value sitting
      // there ambiguously — there IS no real value for those days, so null is correct.
      target_kcal: h.targetKcal ?? null, target_protein: h.targetProtein ?? null,
      target_fat: h.targetFat ?? null, target_fat_floor: h.targetFatFloor ?? null,
      floored: h.floored ?? null,
      // energy-safety/10 — null for snapshots recorded before this field existed, same
      // honest-null convention as the target_* columns above.
      workout_bonus: h.workoutBonus ?? null,
      updated_at:now })),
    "user_id,date");
};

// Set when Premium is taken away, so signing back in uploads what was logged in between.
const ACCESS_REMOVED = "access_removed__";
const migrateLocalToSupabase = async uid => {
  const migKey = "sync_migrated__" + uid;
  if (localStorage.getItem(migKey)) return;
  try {
    const pv = await sg("profile");
    if (pv) await syncProfile(uid, JSON.parse(pv));
    const wiv = await sg("weighins");
    if (wiv) await syncWeighIns(uid, JSON.parse(wiv));
    const m  = await sg("mode__" + todayKey()) || "cut";
    const ta = parseInt(await sg("tdee_adj") || "0") || 0;
    const ck = await sg("target_kcal");
    const ak = await sg("aggressive_cut_acked");
    await syncSettings(uid, m, ta, ck ? parseInt(ck) : null, !!ak);
    const mv = await sg("meals");
    if (mv) await syncMeals(uid, JSON.parse(mv));
    const bv = await sg("badges");
    if (bv) await syncBadges(uid, JSON.parse(bv));
    const hv = await sg("history");
    if (hv) {
      const hist = JSON.parse(hv);
      await syncHistory(uid, hist);
      for (const snap of hist) {
        if (snap.logs?.length) await syncFoodLogsTracked(uid, snap.date, snap.logs);
        if (snap.water)        await syncWater(uid, snap.date, snap.water);
      }
    }
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith("workouts__")) {
        const v = localStorage.getItem(key);
        if (v) await syncWorkouts(uid, key.replace("workouts__", ""), JSON.parse(v));
      }
    }
    // Back after losing Premium: this phone is newer than the cloud here too, and the pull that
    // follows would otherwise overwrite it. Not done on a first sign-in, where a new phone's empty
    // cut block would replace the real one.
    if (localStorage.getItem(ACCESS_REMOVED + uid)) {
      const bm = JSON.parse(await sg("bodymeasurements") || "[]");
      if (bm.length) await syncBodyMeasurements(uid, bm);
      const cb = JSON.parse(await sg("cut_block") || "null");
      if (cb) await syncCutBlock(uid, cb);
      localStorage.removeItem(ACCESS_REMOVED + uid);
    }
    localStorage.setItem(migKey, "1");
  } catch(e) {}
};

// Every row of a query, a page at a time. PostgREST caps a response at the project's max-rows
// (1000 on Supabase) and says nothing about the rest, so a plain select of a long history comes
// back silently truncated — oldest rows first, newest missing. Learned the hard way (2026-10-20):
// once an account passed 1000 food_logs, the pull saw today's snapshot but none of today's
// entries, and replaced the day's logs with nothing on every launch. Pages advance by what each
// actually returned and stop on an empty one, so a lower max-rows can't end it early either.
// `build` makes a fresh, totally-ordered query each time: range() over ties isn't stable.
const SELECT_PAGE = 1000;
const selectAll = async build => {
  const rows = [];
  for (;;) {
    const { data, error } = await build().range(rows.length, rows.length + SELECT_PAGE - 1);
    if (error) return { data: null, error };
    if (!data?.length) return { data: rows, error: null };
    rows.push(...data);
  }
};

const pullFromSupabase = async uid => {
  if (!uid || !navigator.onLine) return {};
  try {
    const [profR, weighR, bodyMeasR, settR, mealsR, badgesR, histR, foodR, waterR, workR] = await Promise.all([
      sb().from("profiles").select("*").eq("id", uid).maybeSingle(),
      selectAll(() => sb().from("weigh_ins").select("*").eq("user_id", uid).order("date").order("id")),
      selectAll(() => sb().from("body_measurements").select("*").eq("user_id", uid).order("date").order("id")),
      sb().from("settings").select("*").eq("id", uid).maybeSingle(),
      selectAll(() => sb().from("meal_library").select("*").eq("user_id", uid).order("id")),
      selectAll(() => sb().from("badges").select("badge_key").eq("user_id", uid).order("badge_key")),
      selectAll(() => sb().from("history_snapshots").select("*").eq("user_id", uid).order("date").order("id")),
      selectAll(() => sb().from("food_logs").select("*").eq("user_id", uid).order("date").order("entry_id")),
      selectAll(() => sb().from("water_logs").select("*").eq("user_id", uid).order("date").order("id")),
      selectAll(() => sb().from("workouts").select("*").eq("user_id", uid).order("date").order("entry_id")),
    ]);
    // The day's entries are stitched onto the snapshots below, so a failed read of either half
    // would write every day's logs back as empty. Apply nothing rather than half a pull.
    if (histR.error || foodR.error || waterR.error || workR.error) return {};
    const result = {};
    if (profR.data) {
      // Preserve local-only profile fields the profiles table doesn't carry (weighCadence,
      // dietary config) so a cloud pull doesn't wipe them; the synced columns below stay
      // authoritative. `activity` now HAS a column, but an older row may still be null —
      // in that case keep the local pick rather than resetting the user to sedentary.
      let local = {}; try { const pv = await sg("profile"); if (pv) local = JSON.parse(pv); } catch(e) {}
      const p = { ...local, weight:profR.data.weight, height:profR.data.height,
        bodyFat:profR.data.body_fat, sex:profR.data.sex,
        activity: profR.data.activity || local.activity || null };
      await ss("profile", JSON.stringify(p));
      result.profile = p;
      // Cut-cycling block state. The local blob carries the working fields (accrual
      // cursor, dismissals); the cloud carries the four durable ones, so a new device
      // resumes an open cut instead of restarting it.
      let localBlock = {}; try { const cv = await sg("cut_block"); if (cv) localBlock = JSON.parse(cv); } catch(e) {}
      if (profR.data.cut_block_start || profR.data.last_break_end) {
        const load      = Number(profR.data.cut_block_load) || 0;
        const breakLoad = Number(profR.data.cut_break_load) || 0;
        // Rest days are algebra, not a stored field: load = breakLoad × (1 − offRun/14),
        // so the count this device should resume from falls straight out of the two
        // synced numbers. Nothing to drift, and the guard reads the same on any phone.
        const offRun = breakLoad > 0
          ? Math.max(0, Math.min(DIET_BREAK_DAYS, Math.round(DIET_BREAK_DAYS * (1 - load / breakLoad))))
          : 0;
        const block = { ...EMPTY_CUT_BLOCK, ...localBlock,
          start:        profR.data.cut_block_start || null,
          load, breakLoad, offRun,
          lastBreakEnd: profR.data.last_break_end || null };
        await ss("cut_block", JSON.stringify(block));
        result.cutBlock = block;
      }
    }
    if (weighR.data?.length) {
      const wi = weighR.data.map(r => ({ date:r.date, weight:Number(r.weight) }));
      await ss("weighins", JSON.stringify(wi));
      result.weighIns = wi;
    }
    if (bodyMeasR.data?.length) {
      const bm = bodyMeasR.data.map(r => ({ date:r.date, neck:Number(r.neck), waist:Number(r.waist),
        hip: r.hip == null ? null : Number(r.hip), formula:r.formula, computed_bf:Number(r.computed_bf) }));
      await ss("bodymeasurements", JSON.stringify(bm));
      result.bodyMeasurements = bm;
    }
    if (settR.data) {
      const s = settR.data;
      if (s.mode)                 await ss("mode__" + todayKey(), s.mode);
      if (s.tdee_adj != null)     await ss("tdee_adj", String(s.tdee_adj));
      if (s.custom_kcal != null)  await ss("target_kcal", String(s.custom_kcal));
      if (s.aggressive_cut_acked) await ss("aggressive_cut_acked", "1");
      result.settings = s;
    }
    if (mealsR.data?.length) {
      const meals = mealsR.data.map(m => ({ name:m.name, kcal:Number(m.kcal),
        protein:Number(m.protein), carbs:Number(m.carbs), fat:Number(m.fat) }));
      await ss("meals", JSON.stringify(meals));
      result.meals = meals;
    }
    if (badgesR.data?.length) {
      const keys = badgesR.data.map(b => b.badge_key);
      await ss("badges", JSON.stringify(keys));
      result.badges = keys;
    }
    const foodByDate = {};
    if (foodR.data) {
      for (const f of foodR.data) {
        if (!foodByDate[f.date]) foodByDate[f.date] = [];
        foodByDate[f.date].push({ id:f.entry_id, name:f.name, kcal:Number(f.kcal),
          protein:Number(f.protein), carbs:Number(f.carbs), fat:Number(f.fat),
          conf: f.conf == null ? 100 : Number(f.conf), elements: f.elements || null, time:f.time });
      }
    }
    const waterByDate = {};
    if (waterR.data) for (const w of waterR.data) waterByDate[w.date] = w.glasses;
    if (histR.data?.length) {
      const fullHist = histR.data.map(h => ({
        date:h.date, mode:h.mode, kcal:h.kcal, protein:h.protein,
        carbs:h.carbs, fat:h.fat, training:h.training,
        water: waterByDate[h.date] ?? h.water ?? 0,
        logs:  foodByDate[h.date] || [],
        // dashboard/04 — carried through so a pulled day still grades against its own real
        // target rather than falling back to Dashboard's reconstruction. null on older rows
        // (synced before this fix existed) is the honest answer: there is no real value.
        targetKcal: h.target_kcal ?? null, targetProtein: h.target_protein ?? null,
        targetFat: h.target_fat ?? null, targetFatFloor: h.target_fat_floor ?? null,
        floored: h.floored ?? null,
        workoutBonus: h.workout_bonus ?? null,
      }));
      // A day whose last write the cloud never confirmed keeps the phone's logs, and gets
      // another go at the upload — see PENDING_LOGS.
      for (const snap of fullHist) {
        if (!(await sg(PENDING_LOGS + snap.date))) continue;
        let local = null; try { local = JSON.parse(await sg("logs__" + snap.date)); } catch(e) {}
        if (!Array.isArray(local)) continue;
        snap.logs = local;
        syncFoodLogsTracked(uid, snap.date, local).catch(() => {});
      }
      await ss("history", JSON.stringify(fullHist));
      for (const snap of fullHist) {
        await ss("logs__"  + snap.date, JSON.stringify(snap.logs || []));
        await ss("water__" + snap.date, String(snap.water || 0));
      }
      result.history = fullHist;
    }
    if (workR.data?.length) {
      const byDate = {};
      for (const w of workR.data) {
        if (!byDate[w.date]) byDate[w.date] = [];
        byDate[w.date].push({ id:w.entry_id, type:w.type,
          duration:w.duration, intensity:w.intensity, kcal:w.kcal,
          time:w.time, notes:w.notes });
      }
      for (const [d, ws] of Object.entries(byDate)) await ss("workouts__" + d, JSON.stringify(ws));
      result.workouts = byDate;
    }
    return result;
  } catch(e) { return {}; }
};

// ── Data migrations ───────────────────────────────────────────
// Bump SCHEMA_VERSION and add a migration block each time the stored
// data shape changes. runMigrations() is called once on startup.

const SCHEMA_VERSION = 1;

const runMigrations = async () => {
  const stored = await sg("fuel_schema_v");
  const v = stored ? parseInt(stored) : 0;
  if (v >= SCHEMA_VERSION) return;

  // v0 → v1: baseline release — no transforms needed, just stamp version.
  // Add future migrations here: if (v < 2) { ... }

  await ss("fuel_schema_v", String(SCHEMA_VERSION));
};

// ── Quick Add revive (one-time) ───────────────────────────────
// A "Reset to defaults" button used to sit at the foot of Quick Add and overwrite the
// whole meal list on one tap, with no confirm. It's gone as of v68, but it left lists
// looking wiped. The meals are usually recoverable: cloud sync was upsert-only, so the
// ones it hid are still rows in meal_library. Where there's no cloud copy to draw on,
// every meal ever logged is still sitting in the local history.
//
// Union whatever is on the phone now with those sources, once, then push the union back
// up — so the background pull that follows returns the same list instead of undoing it.
// Runs a single time per device; after that, deletes are meant to stick.
const REVIVE_KEY = "qa_revive_v68";

const reviveMeals = async (uid, current) => {
  if (await sg(REVIVE_KEY)) return null;
  const byName = new Map();
  const add = m => {
    const name = (m?.name || "").trim();
    const key  = name.toLowerCase();
    if (!name || byName.has(key)) return;
    byName.set(key, { name, kcal:Math.round(Number(m.kcal) || 0),
      protein:Number(m.protein) || 0, carbs:Number(m.carbs) || 0, fat:Number(m.fat) || 0 });
  };
  (current || []).forEach(add);   // what's on the phone right now always wins on a clash
  const before = byName.size;

  // 1. The cloud library — the reset hid these rows, it never deleted them. For a signed-in
  //    account this is the good restore, so don't spend the one attempt on a launch that
  //    can't reach it: bail without marking done and try again next time. Otherwise a first
  //    launch in a tunnel would quietly fall through to the rougher log rebuild for good.
  if (uid) {
    if (!navigator.onLine || !sb()) return null;
    try {
      const { data, error } = await sb().from("meal_library").select("*").eq("user_id", uid);
      if (error) return null;
      (data || []).forEach(add);
    } catch(e) { return null; }
  }
  // 2. Only if the cloud had nothing to give: rebuild from everything ever logged.
  //    Deliberately not run alongside a good cloud restore — a full log sweep drags in
  //    every one-off entry, which is worth it to recover a lost list and not otherwise.
  if (byName.size === before) {
    try {
      const hv = await sg("history");
      for (const snap of (hv ? JSON.parse(hv) : []) || [])
        for (const l of snap.logs || []) add(l);
    } catch(e) {}
  }

  await ss(REVIVE_KEY, "1");
  if (byName.size === before) return null;
  const revived = [...byName.values()];
  await ss("meals", JSON.stringify(revived));
  if (uid) syncMeals(uid, revived).catch(() => {});
  return revived;
};

// Current Supabase access token (JWT) — the worker requires it to authorise AI calls.
const getAccessToken = async () => {
  try {
    const client = sb();
    if (!client) return null;
    const { data } = await client.auth.getSession();
    return data?.session?.access_token || null;
  } catch (e) { return null; }
};

// Has this phone's Premium been taken away? auth_state is only this phone's memory of having
// Premium, so it has to be checked against the server (v127). Answers true only when that is
// certain: offline, an outage or any error counts as "don't know" and leaves the user alone.
// The Worker has the final say, since it is what allows or refuses AI: an empty message list gets
// 403 without Premium and 400 with it, and never reaches the AI.
const accessRemoved = async () => {
  const client = sb();
  if (!client || !navigator.onLine) return false;
  const ctrl  = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    const { data, error } = await client.auth.getSession();
    if (error) return false;
    const session = data?.session;
    if (!session) return true;   // signed out: no AI or sync either, so they need to sign in again
    const ent = await client.from("entitlements").select("tier,status")
      .eq("user_id", session.user.id).maybeSingle();
    if (ent.error) return false;
    if (ent.data?.tier === "premium" && ent.data?.status === "active") return false;
    const res = await fetch(AI_ENDPOINT, { method:"POST", signal: ctrl.signal,
      headers: { "Content-Type":"application/json", "Authorization":"Bearer " + session.access_token },
      body: JSON.stringify({ messages: [] }) });
    return res.status === 403;
  } catch (e) { return false; }
  finally { clearTimeout(timer); }
};

// Server-side voucher redemption (Phase A). Sends the code to the worker /redeem endpoint.
const redeemVoucher = async (code) => {
  const token = await getAccessToken();
  if (!token) throw new Error("Please sign in to redeem a voucher.");
  const res = await fetch(AI_ENDPOINT + "/redeem", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
    body: JSON.stringify({ code: code.trim() }),
  });
  if (!res.ok) {
    const data = await res.json();
    throw new Error(data.error || "Voucher redemption failed.");
  }
  return await res.json();
};

// Account deletion (R5). The worker deletes the auth.users row with the service
// role, which cascades to every table. The client cannot do this itself.
const deleteAccountRequest = async () => {
  const token = await getAccessToken();
  if (!token) throw new Error("Please sign in again, then retry.");
  const res = await fetch(AI_ENDPOINT + "/delete-account", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
  });
  if (!res.ok) {
    let msg = "Account deletion failed. Please try again or email fuellogadmin@gmail.com.";
    try { msg = (await res.json()).error || msg; } catch(e) {}
    throw new Error(msg);
  }
  return true;
};

// Meal logging (text and photo). A typed list of a dozen foods returns ~1,500–2,000 tokens and
// took 30–40 s, so it hit the old 30 s limit (founder 2026-12-24). The worker caps max_tokens at
// MAX_TOKENS_CAP (cloudflare-worker.js), which must be >= AI_LOG_MAX_TOKENS to take effect.
const AI_LOG_MAX_TOKENS  = 4000;
const AI_TEXT_TIMEOUT_MS = 60000;
const AI_SLOW_MS         = 15000;

// Shared AI fetch — returns the text content string, throws on failure.
// Sends the Supabase JWT; the hardened worker rejects anonymous/over-limit calls.
const callAI = async (prompt, maxTokens = 500, timeoutMs = 30000) => {
  const token = await getAccessToken();
  if (!token) throw new Error("Please sign in to use AI features.");
  // Hard timeout so a stalled request (e.g. flaky mobile signal) can never hang
  // the UI forever — it aborts and surfaces as a clear, retryable error.
  const ctrl  = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(AI_ENDPOINT, { method:"POST", signal: ctrl.signal,
      headers: { "Content-Type":"application/json", "Authorization":"Bearer " + token },
      body: JSON.stringify({ model:"claude-sonnet-4-6", max_tokens:maxTokens,
        messages:[{ role:"user", content:prompt }] }) });
  } catch (e) {
    throw new Error(e.name === "AbortError"
      ? "AI request timed out — check your connection and try again."
      : "Couldn't reach the AI — check your connection.");
  } finally {
    clearTimeout(timer);
  }
  if (!res.ok) {
    if (res.status === 401) throw new Error("Your session expired — please sign in again.");
    if (res.status === 429) throw new Error("Daily AI limit reached — try again tomorrow.");
    if (res.status === 402 || res.status === 403) throw new Error("AI features require an active Premium account.");
    throw new Error("AI service is unavailable right now (" + res.status + ").");
  }
  const data = await res.json();
  lastAIStop = data.stop_reason || null;
  return (data.content || []).map(b => b.text || "").join("").trim();
};
// Why the last callAI answer ended: "end_turn" normally, "max_tokens" when it was cut off.
let lastAIStop = null;
const repairJson = (text) => {
  let s = text.replace(/```json\s*|```/g, "").trim();
  // Extract outermost JSON object
  const start = s.indexOf('{'), end = s.lastIndexOf('}');
  if (start !== -1 && end !== -1) s = s.slice(start, end + 1);
  // Fix trailing decimal points: 450. -> 450
  s = s.replace(/(\d+)\.\s*([,\}\]\n\r])/g, '$1$2');
  // Remove JS-style // comments — only where one can start (line start, or after , { [), never
  // inside a string value: "see https://…" in a reasoning line used to lose the rest of its line.
  s = s.replace(/(^|[,{[])[ \t]*\/\/[^\n]*/gm, '$1');
  // Remove trailing commas before } or ]
  s = s.replace(/,(\s*[}\]])/g, '$1');
  return JSON.parse(s);
};
// Pull each complete item object out of a reply whose JSON as a whole won't parse: cut off at the
// token limit, or one bad character somewhere (a missing comma, a stray quote). Each {…} inside
// the "items" array is found by brace-matching that skips string contents, then parsed on its
// own, so one broken item costs that item, not the meal (founder 2026-12-24: a 13-food list
// failed whole with "Expected ',' or ']' after array element").
const salvageItems = (text) => {
  const s = String(text || "").replace(/```json\s*|```/g, "");
  const k = s.indexOf('"items"');
  const a = k < 0 ? -1 : s.indexOf("[", k);
  if (a < 0) return [];
  const out = [];
  let i = a + 1;
  while (i < s.length) {
    while (i < s.length && s[i] !== "{" && s[i] !== "]") i++;
    if (i >= s.length || s[i] === "]") break;
    let depth = 0, inStr = false, esc = false, j = i;
    for (; j < s.length; j++) {
      const c = s[j];
      if (inStr) { if (esc) esc = false; else if (c === "\\") esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) break;
    }
    if (j >= s.length) break;                                 // the last object was cut off
    try {
      const it = repairJson(s.slice(i, j + 1));
      if (it && typeof it.name === "string" && Number.isFinite(Number(it.kcal))) out.push(it);
    } catch (e) { /* this item is unreadable; keep the rest */ }
    i = j + 1;
  }
  return out;
};
// Read a meal reply: the whole JSON when it parses, else every item that can be salvaged.
// `partial` says some of the answer was lost; `truncated` says it was cut off at the token limit.
const readMealReply = (text, truncated) => {
  try {
    const p = repairJson(text);
    if (p && Array.isArray(p.items)) return { parsed: p, partial: false, truncated };
  } catch (e) { /* fall through to salvage */ }
  const items = salvageItems(text);
  if (!items.length) {
    try { localStorage.setItem("ai_last_raw", String(text || "").slice(0, 20000)); } catch (e) {}
    throw new Error(truncated
      ? "the AI's answer was cut off before any food came through. Try a shorter list."
      : "the AI's answer couldn't be read. Try again, or split the list into two entries.");
  }
  const meal = (String(text).match(/"meal"\s*:\s*"([^"\\]*)"/) || [])[1] || "";
  return { parsed: { meal, items }, partial: true, truncated };
};
const callAIMeal = async (prompt, maxTokens, timeoutMs) => {
  const text = await callAI(prompt, maxTokens, timeoutMs);
  const r = readMealReply(text, lastAIStop === "max_tokens");
  if (r.partial) { try { localStorage.setItem("ai_last_raw", text.slice(0, 20000)); } catch (e) {} }
  return r;
};
const callAIJson = async (prompt, maxTokens = 500, timeoutMs) => {
  const text = await callAI(prompt, maxTokens, timeoutMs);
  return repairJson(text);
};

// ── Error Boundary ────────────────────────────────────────────

class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(e) { return { err: e }; }
  render() {
    if (this.state.err) return (
      <div style={{ padding:24, color:"var(--over)", fontSize:13, lineHeight:1.6 }}>
        <div style={{ fontSize:16, fontWeight:900, marginBottom:8 }}>⚠️ Render error</div>
        <div style={{ fontFamily:"monospace", background:"var(--over-tint-2)", padding:12, borderRadius:8, wordBreak:"break-all" }}>
          {this.state.err.message}
        </div>
      </div>
    );
    return this.props.children;
  }
}

// ── Premium Modals ────────────────────────────────────────────

function PremiumModal({ feature, onUpgrade, onDismiss }) {
  const emoji = feature ? feature.emoji : "⭐";
  const name  = feature ? feature.name  : "This feature";
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.92)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:1002, padding:24 }}>
      <div style={{ background:CARD, borderRadius:24, padding:"36px 28px", textAlign:"center",
        border:`1px solid ${aA("44")}`, maxWidth:300, width:"100%" }}>
        <div style={{ fontSize:64, marginBottom:10 }}>{emoji}</div>
        <div style={{ fontSize:11, color:A, letterSpacing:"0.12em", fontWeight:800, marginBottom:6 }}>PREMIUM FEATURE</div>
        <div style={{ fontSize:20, fontWeight:900, color:"var(--text-hi)", marginBottom:8 }}>{name}</div>
        <div style={{ fontSize:13, color:"var(--text-mid)", lineHeight:1.6, marginBottom:16 }}>
          AI features require a Premium account
        </div>
        <div style={{ background:"var(--bg)", borderRadius:12, padding:"14px 16px", marginBottom:20, textAlign:"left" }}>
          <div style={{ fontSize:10, color:A, fontWeight:800, letterSpacing:"0.1em", marginBottom:10 }}>PREMIUM UNLOCKS</div>
          {[
            ["🤖", "AI Meal Log — describe any meal"],
            ["🏋️", "Workout AI Parser — paste and analyse"],
            ["🧑‍💼", "Daily Coach — personalised tips"],
            ["☁️",  "Cloud sync — log on any device"],
          ].map(([e, t], i) => (
            <div key={i} style={{ display:"flex", gap:10, marginBottom:6, alignItems:"center" }}>
              <span style={{ fontSize:15, flexShrink:0 }}>{e}</span>
              <span style={{ fontSize:12, color:"var(--text-mid-6)", lineHeight:1.4 }}>{t}</span>
            </div>
          ))}
          <div style={{ fontSize:11, color:"var(--text-label)", marginTop:10, borderTop:`1px solid ${BD}`, paddingTop:10 }}>
            £4.99/month · £49.99/year · 30-day free trial
          </div>
        </div>
        <button onClick={onUpgrade}
          style={{ width:"100%", padding:"14px", background:A, color:"var(--bg)",
            border:"none", borderRadius:12, fontSize:14, fontWeight:900, marginBottom:10 }}>
          Start Free Trial 🚀
        </button>
        <button onClick={onDismiss}
          style={{ width:"100%", padding:"10px", background:"none", color:"var(--text-label)",
            border:"none", fontSize:13, cursor:"pointer" }}>
          Maybe Later
        </button>
      </div>
    </div>
  );
}

function SignInModal({ onSuccess, onCancel }) {
  const devMode = !GOOGLE_CLIENT_ID;
  const [step,   setStep]   = useState(devMode ? "payment" : "google");
  const [gUser,  setGUser]  = useState(devMode ? { name:"Guest", email:"", picture:"" } : null);
  const [voucher, setVoucher] = useState("");
  const [vError,  setVError]  = useState("");
  // Compliance gates (LEGAL_ROADMAP R6 + R2)
  const [ageOK,     setAgeOK]     = useState(false); // 18+ affirmation (before sign-in)
  const [consentOK, setConsentOK] = useState(false); // explicit health-data consent (before first sync)
  const [ageAt,     setAgeAt]     = useState(null);  // timestamp of the 18+ affirmation

  useEffect(() => {
    // Only render the Google button once the user has affirmed they are 18+.
    if (step !== "google" || devMode || typeof google === "undefined" || !ageOK) return;
    try {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async resp => {
          try {
            const { data, error } = await sb().auth.signInWithIdToken({ provider: "google", token: resp.credential });
            if (error) throw error;
            const u = data.session.user;
            setGUser({ id: u.id, name: u.user_metadata.full_name || "User",
              email: u.email || "", picture: u.user_metadata.avatar_url || "" });
          } catch(e) {
            const p = parseJwt(resp.credential);
            setGUser({ name: p.name || "User", email: p.email || "", picture: p.picture || "" });
          }
          setStep("payment");
        },
        auto_select: false,
        cancel_on_tap_outside: false,
      });
      const el = document.getElementById("gsi-btn");
      if (el) google.accounts.id.renderButton(el, { theme:"outline", size:"large", width:252, text:"continue_with" });
    } catch(e) {}
  }, [step, ageOK]); // eslint-disable-line

  // Consent record passed up to handleSignInSuccess and persisted to the profiles row.
  const consentMeta = () => ({
    ageConfirmedAt:  ageAt || Date.now(),
    healthConsentAt: Date.now(),
    policyVersion:   POLICY_VERSION,
  });

  const handleVoucher = async () => {
    if (!consentOK) { setVError("Please consent to health-data storage to continue."); return; }
    if (!voucher.trim()) { setVError("Enter a voucher code."); return; }
    setVError("");
    try {
      await redeemVoucher(voucher);
      haptic();
      onSuccess(gUser || { name:"Guest", email:"", picture:"" }, "voucher", consentMeta());
    } catch(e) {
      setVError(e.message || "Redemption failed. Try again.");
    }
  };

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.92)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000, padding:24 }}>
      <div style={{ background:CARD, borderRadius:24, padding:"32px 24px",
        border:`1px solid ${aA("33")}`, maxWidth:300, width:"100%" }}>

        {step === "google" && (
          <>
            <div style={{ fontSize:32, textAlign:"center", marginBottom:12 }}>🔐</div>
            <div style={{ fontSize:16, fontWeight:900, color:"var(--text-hi)", textAlign:"center", marginBottom:6 }}>
              Sign in to continue
            </div>
            <div style={{ fontSize:13, color:"var(--text-label)", textAlign:"center", lineHeight:1.6, marginBottom:18 }}>
              We use Google Sign In to protect your account. No separate password needed.
            </div>

            {/* 18+ affirmation — must be ticked before the Google button appears (R6) */}
            <label style={{ display:"flex", gap:10, alignItems:"flex-start", cursor:"pointer",
              background:"var(--bg)", border:`1px solid ${ageOK ? aA("55") : BD}`, borderRadius:10,
              padding:"11px 12px", marginBottom:14 }}>
              <input type="checkbox" checked={ageOK}
                onChange={e => { setAgeOK(e.target.checked); if (e.target.checked && !ageAt) setAgeAt(Date.now()); }}
                style={{ marginTop:2, width:16, height:16, accentColor:A, flexShrink:0 }}/>
              <span style={{ fontSize:12, color:"var(--text-hi-2)", lineHeight:1.5 }}>
                I confirm I am <strong>18 or over</strong>. Fuel Log is for adults in the UK&nbsp;and&nbsp;EEA.
                I agree to the <a href={LEGAL.terms} target="_blank" rel="noopener" style={{ color:A }}>Terms</a> and{" "}
                <a href={LEGAL.privacy} target="_blank" rel="noopener" style={{ color:A }}>Privacy&nbsp;Policy</a>.
              </span>
            </label>

            {ageOK
              ? <div id="gsi-btn" style={{ display:"flex", justifyContent:"center", marginBottom:14 }}></div>
              : <div style={{ textAlign:"center", fontSize:12, color:"var(--text-lo-2)", padding:"12px 0", marginBottom:14 }}>
                  Tick the box above to continue with Google.
                </div>}

            <button onClick={onCancel}
              style={{ width:"100%", padding:"10px", background:"none", color:"var(--text-label)",
                border:"none", fontSize:13, cursor:"pointer" }}>
              Cancel
            </button>
          </>
        )}

        {step === "payment" && (
          <>
            <div style={{ fontSize:11, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:4 }}>
              👋 HI, {((gUser?.name || "").split(" ")[0] || "THERE").toUpperCase()}
            </div>
            <div style={{ fontSize:16, fontWeight:900, color:"var(--text-hi)", marginBottom:14 }}>
              Start your free trial
            </div>
            <div style={{ background:"var(--bg)", borderRadius:12, padding:"14px 16px", marginBottom:14 }}>
              <div style={{ fontSize:17, fontWeight:900, color:A }}>30 days free</div>
              <div style={{ fontSize:12, color:"var(--text-label)", marginTop:3 }}>then £4.99/month or £49.99/year</div>
              <div style={{ fontSize:11, color:"var(--text-lo-2)", marginTop:6 }}>Cancel anytime before trial ends</div>
            </div>
            <button disabled
              style={{ width:"100%", padding:"14px", background:"var(--border)",
                border:`1px solid ${BD}`, borderRadius:12, color:"var(--text-label)",
                fontSize:13, fontWeight:700, marginBottom:16, cursor:"not-allowed" }}>
              Subscribe — Coming Soon
            </button>

            {/* Explicit Art. 9 health-data consent — required before the first cloud sync (R2) */}
            <label style={{ display:"flex", gap:10, alignItems:"flex-start", cursor:"pointer",
              background:"var(--bg)", border:`1px solid ${consentOK ? aA("55") : BD}`, borderRadius:10,
              padding:"11px 12px", marginBottom:14 }}>
              <input type="checkbox" checked={consentOK}
                onChange={e => { setConsentOK(e.target.checked); setVError(""); }}
                style={{ marginTop:2, width:16, height:16, accentColor:A, flexShrink:0 }}/>
              <span style={{ fontSize:12, color:"var(--text-hi-2)", lineHeight:1.5 }}>
                I explicitly consent to Fuel Log storing my <strong>health data</strong> (weight, body&nbsp;fat,
                sex, and any dietary&nbsp;requirements&nbsp;and&nbsp;allergies I enter) in the cloud to provide the
                service. Meal/workout text, body metrics and my dietary needs are sent to our
                AI provider <strong>without anything that identifies me</strong>. See the{" "}
                <a href={LEGAL.privacy} target="_blank" rel="noopener" style={{ color:A }}>Privacy&nbsp;Policy</a>.
              </span>
            </label>

            <div style={{ fontSize:11, color:"var(--text-mid)", textAlign:"center", marginBottom:8 }}>Have an access code?</div>
            <input value={voucher} onChange={e => { setVoucher(e.target.value); setVError(""); }}
              placeholder="Enter code..." onKeyDown={e => e.key === "Enter" && handleVoucher()}
              style={{ width:"100%", boxSizing:"border-box", background:"var(--bg)",
                border:`1px solid ${vError ? "var(--over)" : BD}`, borderRadius:10,
                padding:"12px 14px", color:"var(--text-hi)", fontSize:14,
                fontFamily:"inherit", outline:"none", marginBottom: vError ? 6 : 10 }}/>
            {vError && <div style={{ fontSize:12, color:"var(--over)", marginBottom:10 }}>{vError}</div>}
            <button onClick={handleVoucher} disabled={!consentOK}
              style={{ width:"100%", padding:"12px", background:"var(--surface-2)",
                border:`1px solid ${BD}`, borderRadius:12,
                color: consentOK ? "var(--text-mid-6)" : "var(--text-faint-2)",
                fontSize:13, fontWeight:700, marginBottom:10,
                opacity: consentOK ? 1 : 0.6 }}>
              Redeem Code
            </button>
            <button onClick={onCancel}
              style={{ width:"100%", padding:"10px", background:"none",
                color:"var(--text-label)", border:"none", fontSize:13, cursor:"pointer" }}>
              Cancel
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function SignOutModal({ userName, onConfirm, onCancel }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.88)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000, padding:24 }}>
      <div style={{ background:CARD, borderRadius:24, padding:"28px 24px",
        border:`1px solid ${BD}`, maxWidth:300, width:"100%" }}>
        <div style={{ fontSize:36, textAlign:"center", marginBottom:12 }}>🔓</div>
        <div style={{ fontSize:16, fontWeight:900, color:"var(--text-hi)", textAlign:"center", marginBottom:10 }}>
          Sign out{userName ? `, ${userName.split(" ")[0]}` : ""}?
        </div>
        <div style={{ fontSize:13, color:"var(--text-mid)", lineHeight:1.7, marginBottom:22, textAlign:"center" }}>
          Signing out will remove local data.<br/>
          Your cloud data is safe and will restore on next login.
        </div>
        <button onClick={onConfirm}
          style={{ width:"100%", padding:"13px", background:"var(--over-tint-2)",
            border:"1px solid var(--over-tint)", borderRadius:12, color:"var(--over)",
            fontSize:14, fontWeight:900, marginBottom:10 }}>
          Sign Out
        </button>
        <button onClick={onCancel}
          style={{ width:"100%", padding:"12px", background:A, color:"var(--bg)",
            border:"none", borderRadius:12, fontSize:14, fontWeight:900 }}>
          Stay Signed In
        </button>
      </div>
    </div>
  );
}

// Retroactive / re-consent prompt (R2). Shown when a signed-in user has not yet
// agreed to the current privacy-policy version. Blocking — they consent or sign out.
function ConsentModal({ onConsent, onSignOut }) {
  const [ok, setOk] = useState(false);
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.92)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:1001, padding:24 }}>
      <div style={{ background:CARD, borderRadius:24, padding:"28px 24px",
        border:`1px solid ${aA("33")}`, maxWidth:320, width:"100%" }}>
        <div style={{ fontSize:32, textAlign:"center", marginBottom:12 }}>🔏</div>
        <div style={{ fontSize:16, fontWeight:900, color:"var(--text-hi)", textAlign:"center", marginBottom:8 }}>
          A quick consent check
        </div>
        <div style={{ fontSize:13, color:"var(--text-mid)", lineHeight:1.6, marginBottom:16, textAlign:"center" }}>
          We've updated how we describe your data. To keep syncing your health data we need your
          explicit consent.
        </div>
        <label style={{ display:"flex", gap:10, alignItems:"flex-start", cursor:"pointer",
          background:"var(--bg)", border:`1px solid ${ok ? aA("55") : BD}`, borderRadius:10,
          padding:"11px 12px", marginBottom:16 }}>
          <input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)}
            style={{ marginTop:2, width:16, height:16, accentColor:A, flexShrink:0 }}/>
          <span style={{ fontSize:12, color:"var(--text-hi-2)", lineHeight:1.5 }}>
            I explicitly consent to Fuel Log storing my <strong>health data</strong> (weight, body&nbsp;fat,
            sex, and any dietary&nbsp;requirements&nbsp;and&nbsp;allergies I enter) to provide the service. See the{" "}
            <a href={LEGAL.privacy} target="_blank" rel="noopener" style={{ color:A }}>Privacy&nbsp;Policy</a>.
          </span>
        </label>
        <button onClick={onConsent} disabled={!ok}
          style={{ width:"100%", padding:"13px", background: ok ? A : "var(--border)",
            color: ok ? "var(--bg)" : "var(--text-faint-2)", border:"none", borderRadius:12,
            fontSize:14, fontWeight:900, marginBottom:10, opacity: ok ? 1 : 0.7 }}>
          Agree &amp; continue
        </button>
        <button onClick={onSignOut}
          style={{ width:"100%", padding:"10px", background:"none", color:"var(--text-label)",
            border:"none", fontSize:13, cursor:"pointer" }}>
          Sign out instead
        </button>
      </div>
    </div>
  );
}

// ── Account & Privacy screen ──────────────────────────────────
// Reached by tapping the avatar. Home for data export (R4), account deletion
// (R5), policy links, consent status, and sign out (LEGAL_ROADMAP Phase B).
function AccountScreen({ user, consentInfo, onBack, onExport, onSignOut, onDelete }) {
  const [confirm, setConfirm] = useState(false);
  const [typed,   setTyped]   = useState("");
  const [busy,    setBusy]    = useState(false);
  const [err,     setErr]     = useState("");

  const runDelete = async () => {
    setBusy(true); setErr("");
    try { await onDelete(); }
    catch (e) { setErr(e.message || "Deletion failed."); setBusy(false); }
  };

  const linkRow = (label, href) => (
    <a href={href} target="_blank" rel="noopener"
      style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
        padding:"13px 14px", background:"var(--surface-2)", border:`1px solid ${BD}`, borderRadius:12,
        color:"var(--text-hi-2)", fontSize:14, textDecoration:"none", marginBottom:8 }}>
      <span>{label}</span><span style={{ color:"var(--text-lo-2)" }}>↗</span>
    </a>
  );

  const consentDate = consentInfo?.healthConsentAt
    ? new Date(consentInfo.healthConsentAt).toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" })
    : null;

  return (
    <div style={{ minHeight:"100vh", background:BG, padding:"18px 16px 60px", maxWidth:480, margin:"0 auto" }}>
      <div style={{ display:"flex", alignItems:"center", gap:12,
        position:"sticky", top:0, zIndex:20, background:BG,
        paddingTop:18, marginTop:-18, paddingBottom:12, marginBottom:10 }}>
        <button onClick={onBack}
          style={{ width:36, height:36, background:"var(--surface-2)", border:`1px solid ${BD}`,
            borderRadius:10, color:"var(--text-mid)", fontSize:18 }}>←</button>
        <h1 style={{ margin:0, fontSize:20, fontWeight:900, color:A }}>Account &amp; Privacy</h1>
      </div>

      {/* Account identity */}
      <div style={{ display:"flex", alignItems:"center", gap:12, background:CARD,
        border:`1px solid ${BD}`, borderRadius:14, padding:"14px 16px", marginBottom:20 }}>
        <Avatar user={user} size={40}/>
        <div style={{ minWidth:0 }}>
          <div style={{ fontSize:14, fontWeight:800, color:"var(--text-hi)", whiteSpace:"nowrap",
            overflow:"hidden", textOverflow:"ellipsis" }}>{user?.name || "Signed in"}</div>
          {user?.email && <div style={{ fontSize:12, color:"var(--text-label)", whiteSpace:"nowrap",
            overflow:"hidden", textOverflow:"ellipsis" }}>{user.email}</div>}
        </div>
      </div>

      {/* Your data */}
      <div style={{ fontSize:11, color:"var(--text-lo-2)", letterSpacing:"0.1em", fontWeight:800, marginBottom:8 }}>YOUR DATA</div>
      <button onClick={onExport}
        style={{ width:"100%", padding:"13px 14px", background:"var(--surface-2)", border:`1px solid ${BD}`,
          borderRadius:12, color:"var(--text-hi-2)", fontSize:14, fontWeight:700, textAlign:"left",
          display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
        <span>⬇️ Download my data</span><span style={{ color:"var(--text-lo-2)", fontSize:12 }}>JSON</span>
      </button>
      <div style={{ fontSize:11, color:"var(--text-lo-2)", lineHeight:1.6, marginBottom:20 }}>
        A copy of everything stored against your account, in a portable file (GDPR access &amp; portability).
      </div>

      {/* Legal */}
      <div style={{ fontSize:11, color:"var(--text-lo-2)", letterSpacing:"0.1em", fontWeight:800, marginBottom:8 }}>LEGAL</div>
      {linkRow("Privacy Policy", LEGAL.privacy)}
      {linkRow("Terms of Service", LEGAL.terms)}
      {linkRow("Who processes your data", LEGAL.subprocessors)}
      {consentDate && (
        <div style={{ fontSize:11, color:"var(--text-lo-2)", lineHeight:1.6, margin:"8px 0 20px" }}>
          Health-data consent given {consentDate} (policy v{consentInfo.version || POLICY_VERSION}).
          To withdraw consent, delete your data below.
        </div>
      )}

      {/* Session */}
      <div style={{ fontSize:11, color:"var(--text-lo-2)", letterSpacing:"0.1em", fontWeight:800, margin:"4px 0 8px" }}>SESSION</div>
      <button onClick={onSignOut}
        style={{ width:"100%", padding:"13px 14px", background:"var(--surface-2)", border:`1px solid ${BD}`,
          borderRadius:12, color:"var(--text-hi-2)", fontSize:14, fontWeight:700, textAlign:"left", marginBottom:24 }}>
        🔓 Sign out
      </button>

      {/* Danger zone */}
      <div style={{ fontSize:11, color:"var(--over-3)", letterSpacing:"0.1em", fontWeight:800, marginBottom:8 }}>DANGER ZONE</div>
      {!confirm ? (
        <button onClick={() => { setConfirm(true); setErr(""); }}
          style={{ width:"100%", padding:"13px 14px", background:"var(--over-tint-2)", border:"1px solid var(--over-tint)",
            borderRadius:12, color:"var(--over)", fontSize:14, fontWeight:800, textAlign:"left" }}>
          🗑️ Delete my account &amp; all data
        </button>
      ) : (
        <div style={{ background:"var(--over-tint-2)", border:"1px solid var(--over-tint)", borderRadius:14, padding:"16px" }}>
          <div style={{ fontSize:13, color:"var(--over-soft)", lineHeight:1.6, marginBottom:12 }}>
            This permanently deletes your account and <strong>all</strong> your data (profile, weigh-ins,
            logs, history, badges). This cannot be undone. Type <strong>DELETE</strong> to confirm.
          </div>
          <input value={typed} onChange={e => setTyped(e.target.value)} placeholder="DELETE"
            disabled={busy}
            style={{ width:"100%", boxSizing:"border-box", background:"var(--bg)", border:`1px solid var(--over-tint)`,
              borderRadius:10, padding:"11px 13px", color:"var(--text-hi)", fontSize:14, fontFamily:"inherit",
              outline:"none", marginBottom:12 }}/>
          {err && <div style={{ fontSize:12, color:"var(--over-3)", marginBottom:10 }}>{err}</div>}
          <button onClick={runDelete} disabled={busy || typed.trim().toUpperCase() !== "DELETE"}
            style={{ width:"100%", padding:"13px", background:"var(--over-tint-6)", border:"1px solid var(--over-tint-4)",
              borderRadius:12, color: (typed.trim().toUpperCase() === "DELETE" && !busy) ? "var(--over)" : "var(--over-muted)",
              fontSize:14, fontWeight:900, marginBottom:8,
              opacity: (typed.trim().toUpperCase() === "DELETE" && !busy) ? 1 : 0.6 }}>
            {busy ? "Deleting…" : "Permanently delete everything"}
          </button>
          <button onClick={() => { setConfirm(false); setTyped(""); setErr(""); }} disabled={busy}
            style={{ width:"100%", padding:"11px", background:"none", color:"var(--text-label)",
              border:"none", fontSize:13 }}>
            Cancel
          </button>
        </div>
      )}
      <div style={{ fontSize:11, color:"var(--text-lo-2)", lineHeight:1.6, marginTop:14 }}>
        Prefer email? Contact <a href={"mailto:fuellogadmin@gmail.com"} style={{ color:"var(--text-label)" }}>fuellogadmin@gmail.com</a>.
      </div>
    </div>
  );
}

function LapsedModal({ removed = false, onRenew, onDismiss }) {
  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.88)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000, padding:24 }}>
      <div style={{ background:CARD, borderRadius:24, padding:"28px 24px",
        border:"1px solid color-mix(in srgb, var(--warn) 27%, transparent)", maxWidth:300, width:"100%" }}>
        <div style={{ fontSize:40, textAlign:"center", marginBottom:12 }}>⌛</div>
        <div style={{ fontSize:16, fontWeight:900, color:"var(--text-hi)", textAlign:"center", marginBottom:10 }}>
          {removed ? "Your Premium access has ended" : "Your Premium subscription has ended"}
        </div>
        <div style={{ fontSize:13, color:"var(--text-mid)", lineHeight:1.7, marginBottom:22, textAlign:"center" }}>
          Your data is safe and still visible. Quick Add and logging still work.{" "}
          {removed ? "Sign in and enter the new access code to get AI features and cloud sync back."
            : "Renew to unlock AI features and cloud sync."}
        </div>
        <button onClick={onRenew}
          style={{ width:"100%", padding:"13px", background:A, color:"var(--bg)",
            border:"none", borderRadius:12, fontSize:14, fontWeight:900, marginBottom:10 }}>
          {removed ? "Enter access code" : "Renew Premium"}
        </button>
        <button onClick={onDismiss}
          style={{ width:"100%", padding:"11px", background:"none",
            color:"var(--text-label)", border:"none", fontSize:13, cursor:"pointer" }}>
          Continue for Free
        </button>
      </div>
    </div>
  );
}

// ── Shared UI ─────────────────────────────────────────────────

const INP = {
  width:"100%", boxSizing:"border-box",
  background:"var(--bg)", border:`1px solid ${BD}`,
  borderRadius:10, padding:"12px 14px",
  color:"var(--text-hi)", fontSize:14,
  fontFamily:"inherit", outline:"none",
};


function BackHdr({ title, onBack, right }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom:22,
      position:"sticky", top:0, background:BG, zIndex:10, paddingTop:12, paddingBottom:12, marginTop:-12 }}>
      <button onClick={onBack} style={{ background:"var(--surface-2)", border:`1px solid ${BD}`,
        borderRadius:10, width:36, height:36, color:"var(--text-mid-2)", fontSize:18,
        display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>←</button>
      <h2 style={{ margin:0, fontSize:18, fontWeight:900, color:A, letterSpacing:"0.06em", flex:1 }}>{title}</h2>
      {right}
    </div>
  );
}

function Chip({ label, value, color }) {
  return (
    <div style={{ textAlign:"center", background:"var(--bg)", borderRadius:12, padding:"10px 6px" }}>
      <div style={{ fontSize:17, fontWeight:900, color }}>{value}</div>
      <div style={{ fontSize:10, color:"var(--text-lo)", marginTop:2, letterSpacing:"0.05em" }}>{label}</div>
    </div>
  );
}

// Colour keys used throughout the score card and its bars — resolves the intake-scoring
// engine's "green"/"amber"/"red"/"grey" to the theme's tokens (rc() for SVG, raw for CSS).
const SCORE_COLOUR = { green:"var(--good)", amber:"var(--warn)", red:"var(--over)", grey:"var(--text-faint)" };

// Replaces the old flat-tolerance MBar (dashboard/02, superseded) — same bar shell, but colour
// comes from the role-based score (dashboard/04) instead of a flat 5g/15g-over delta.
function ScoredBar({ label, value, target, score }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const accent = SCORE_COLOUR[score.colour] || "var(--text-mid-6)";
  return (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, marginBottom:4 }}>
        <span style={{ fontWeight:800, letterSpacing:"0.06em", color: score.colour === "green" ? "var(--text-mid-6)" : accent }}>{label}</span>
        <span style={{ color: score.colour === "green" ? "var(--text-mid-5)" : accent }}>{Math.round(value)}g / {Math.round(target)}g</span>
      </div>
      <div style={{ height:7, background:"var(--surface-2b)", borderRadius:99, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, background: accent, borderRadius:99, transition:"width 0.4s" }}/>
      </div>
    </div>
  );
}

// Two-ring dial (dashboard/05) — presentation only, computes nothing. Inner ring: today's hero
// colour + how far through the day it is. Outer ring: the week's colour + how far through the
// rolling 7-day window it is. Centre: the hero's single word + action line, never blank (05 §1).
// First-pass sizing/stroke/animation — the spec flags this as needing a design-lead pass before
// it's a final visual, not a placeholder to be replaced with something functionally different.
// Founder feedback, 2026-09-04: the outer ring as a single averaged arc was legible as "some
// colour" but not as anything specific — and with no label on either zone, it read as one
// ambiguous ring plus a caption, not an obviously daily thing next to an obviously weekly thing.
// Fixed on two axes: the outer ring is now a literal 7-day strip curved into a circle, one arc
// segment per day, lit only when that day was logged — the ring shows COVERAGE (did the last 7
// days actually have data), while the verdict (cut/maintain/bulk, on track or not) stays in the
// coloured text beside it. Two different questions, two different places to look. Plus explicit
// "TODAY" / "THIS WEEK" labels on each zone, instead of asking the reader to infer meaning from
// ring position (inner vs outer) alone.
const polarXY = (cx, cy, r, deg) => {
  const rad = deg * Math.PI / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};
const arcPath = (cx, cy, r, startDeg, endDeg) => {
  const s = polarXY(cx, cy, r, startDeg), e = polarXY(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg <= 180 ? 0 : 1;
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
};

// Founder feedback, 2026-09-04 (round 2): one wide card with two rings side by side still read
// as one ambiguous thing plus a caption. Split into two independent square-ish cards, each with
// its own title and its own ring — a reader now has to notice two separate boxes before they can
// even get to "which timeframe," rather than parse a shared ring's position.
function ScoreCard({ title, ring, children }) {
  return (
    <div style={{ flex:1, minWidth:150, background:CARD, border:`1px solid ${BD}`, borderRadius:20,
      padding:"16px 14px", display:"flex", flexDirection:"column", alignItems:"center", textAlign:"center" }}>
      <div style={{ alignSelf:"flex-start", fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em",
        fontWeight:800, marginBottom:12 }}>{title}</div>
      {ring}
      {children}
    </div>
  );
}

function IntakeScoreCard({ hero, todayMiss, todayColours = [], weekScore, dayColours = [] }) {
  const innerColour = SCORE_COLOUR[todayMiss ? "grey" : hero.colour];
  const isFillingIn = weekScore.state === "filling-in";
  const verdictColour = SCORE_COLOUR[isFillingIn ? "grey" : weekScore.colour];

  const SIZE = 104, C = SIZE / 2, R = 44, STROKE = 9;

  // Three arcs — protein / carbs / fat, in the same order as the MACROS bars below — each lit by
  // that macro's OWN score, not by a wall-clock fill (was `dayFill = nowHour / 24`, which told the
  // reader what time it was and nothing about fat, calories or protein — a red ring that wasn't
  // full read as "not done falling short" instead of "10pm"). Founder feedback, 2026-09-09: with
  // one hero word only, protein sitting quietly at 89% was invisible whenever fat's hard-safety
  // minimum outranked it for the headline. Segmenting the ring the same way the week ring already
  // does means both show at once — you can see protein's amber next to fat's red, not just infer
  // that fat won a hidden priority order.
  const TODAY_GAP_DEG = 10;
  const todaySegDeg = (360 - 3 * TODAY_GAP_DEG) / 3;
  const todaySegments = Array.from({ length: 3 }, (_, i) => {
    const start = i * (todaySegDeg + TODAY_GAP_DEG);
    return { d: arcPath(C, C, R, start, start + todaySegDeg), colour: todayMiss ? null : todayColours[i] };
  });

  // 7 segments, oldest-first, today's segment closing the loop back at the top. Each logged day
  // is coloured by that day's CALORIES against its own target (since 2026-10-01 — was the full
  // per-macro hero colour, which mixed "over" and "fat short" into one amber), softened — full-strength colour is reserved for today's segment so the
  // live day still reads as the one currently in progress. An unlogged day stays the empty grey
  // track: colouring it would misrepresent absence of data as a known good or bad day.
  // Every segment is now a finished day, so they are all drawn at full strength. The old
  // softening existed only to make today's live segment stand out against the days behind it;
  // with today gone from this window (FL-011) there is no day in progress to contrast against,
  // and dimming six of seven finished days would emphasise the last one for no reason.
  const GAP_DEG = 6;
  const segDeg = (360 - 7 * GAP_DEG) / 7;
  const segments = Array.from({ length:7 }, (_, i) => {
    const start = i * (segDeg + GAP_DEG);
    return { d: arcPath(C, C, R, start, start + segDeg), colour: dayColours[i] || null };
  });

  return (
    <div style={{ display:"flex", gap:12, marginBottom:14 }}>
      <ScoreCard title="TODAY" ring={
        <div style={{ position:"relative", width:SIZE, height:SIZE }}>
          <svg width={SIZE} height={SIZE} style={{ transform:"rotate(-90deg)" }}>
            <circle cx={C} cy={C} r={R} fill="none" stroke={rc("var(--surface-2)")} strokeWidth={STROKE}/>
            {todaySegments.map((seg, i) => (
              <path key={i} d={seg.d} fill="none"
                stroke={rc(seg.colour ? SCORE_COLOUR[seg.colour] : "var(--surface-2)")}
                strokeWidth={STROKE} strokeLinecap="round"/>
            ))}
          </svg>
          <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ fontSize:12, fontWeight:900, letterSpacing:"0.04em", color: innerColour }}>
              {todayMiss ? "NO LOG" : hero.word}
            </div>
          </div>
        </div>
      }>
        <div style={{ fontSize:10, color:"var(--text-mid-4)", marginTop:10, lineHeight:1.4 }}>
          {todayMiss ? "Nothing logged today" : hero.action}
        </div>
      </ScoreCard>

      <ScoreCard title="THIS WEEK" ring={
        <div style={{ position:"relative", width:SIZE, height:SIZE }}>
          <svg width={SIZE} height={SIZE} style={{ transform:"rotate(-90deg)" }}>
            <circle cx={C} cy={C} r={R} fill="none" stroke={rc("var(--surface-2)")} strokeWidth={STROKE}/>
            {segments.map((seg, i) => (
              <path key={i} d={seg.d} fill="none"
                stroke={rc(seg.colour ? SCORE_COLOUR[seg.colour] : "var(--surface-2)")}
                strokeWidth={STROKE} strokeLinecap="round"/>
            ))}
          </svg>
          <div style={{ position:"absolute", inset:0, display:"flex", alignItems:"center", justifyContent:"center" }}>
            <div style={{ fontSize:11, fontWeight:900, letterSpacing:"0.04em",
              color: isFillingIn ? "var(--text-faint)" : verdictColour }}>
              {isFillingIn ? "…" : weekScore.readsAs.toUpperCase()}
            </div>
          </div>
        </div>
      }>
        {isFillingIn ? (
          <div style={{ fontSize:10, color:"var(--text-mid-4)", marginTop:10, lineHeight:1.4 }}>
            {weekScore.daysUsed > 0
              ? `Your first week is still filling in — ${weekScore.daysUsed} of 7 days so far.`
              : "Nothing logged in the last 7 days — log a day and this comes back."}
          </div>
        ) : (
          <>
            <div style={{ fontSize:10, color: verdictColour, fontWeight:700, marginTop:10, lineHeight:1.4 }}>
              {weekScore.comment}
            </div>
            {/* Dates on their own line, so the count qualifies the window instead of competing
                with it — and --text-lo rather than --text-faint, which fails AA at 9px in dark
                mode (4.10:1) on the smallest text carrying the number this card is about. */}
            <div style={{ fontSize:9, color:"var(--text-lo)", marginTop:4, lineHeight:1.5 }}>
              {weekScore.daysUsed} of {weekScore.totalDays} days logged
              {weekScore.from && <><br/>{fmtRange(weekScore.from, weekScore.to)}</>}
            </div>
          </>
        )}
      </ScoreCard>
    </div>
  );
}

// ── Coach Card ────────────────────────────────────────────────

function CoachCard({ mode, totals, targets, streak, water, logs = [] }) {
  const [tip, setTip]           = useState("");
  const [refreshes, setRefreshes] = useState(0);
  const [loading, setLoading]   = useState(false);
  const [history, setHistory]   = useState([]); // tips already given today, so refreshes don't repeat

  useEffect(() => {
    sg("coach__" + todayKey()).then(v => {
      if (v) { const d = JSON.parse(v); setTip(d.tip || ""); setRefreshes(d.r || 0); setHistory(d.history || []); }
    });
  }, []);

  useEffect(() => {
    if (!tip && !loading && totals.kcal >= 200) gen();
  }, [totals.kcal]); // eslint-disable-line

  const gen = async () => {
    if (loading || refreshes >= 3) return;
    setLoading(true);
    try {
      const h = getCurrentHour();
      const timeLabel = h < 6 ? "early morning" : h < 12 ? "morning" : h < 14 ? "midday" : h < 18 ? "afternoon" : h < 21 ? "evening" : "night";

      // Spell out over/under per metric so the model never tells you to eat/drink
      // more of something you've already hit. Raw "X/Y" alone reads as a deficit.
      const kcalNum   = Math.round(totals.kcal);
      const kcalDelta = kcalNum - targets.kcal;
      const kcalLine  = kcalDelta > 0
        ? `calories ${kcalNum}/${targets.kcal} kcal — ${kcalDelta} OVER target`
        : `calories ${kcalNum}/${targets.kcal} kcal — ${Math.abs(kcalDelta)} remaining`;

      const protNum   = Math.round(totals.protein);
      const protDelta = protNum - targets.protein;
      const protLine  = protDelta >= 0
        ? `protein ${protNum}/${targets.protein}g — ${protDelta}g OVER, goal met ✅ (do NOT suggest more protein)`
        : `protein ${protNum}/${targets.protein}g — ${Math.abs(protDelta)}g under`;

      const waterLine = water >= 8
        ? `water ${water}/8 glasses — goal met ✅ (do NOT suggest more water)`
        : `water ${water}/8 glasses — ${8 - water} under`;

      // (#5) State-awareness from STRUCTURED data only: expand any grouped meal into
      // its stored elements — never the truncated display name. Element names + per-element
      // macros so the coach reasons about composition, not just variety. (No confidence is
      // ever sent: coaching stays independent of the estimation-confidence layer — nc5.)
      const eaten = (logs || []).flatMap(l =>
        l && l.elements && l.elements.length ? l.elements : (l ? [l] : []));
      const foodsLine = eaten.length
        ? `Already eaten today (do NOT suggest any of these again):\n` +
          eaten.map(e => `- ${e.name} (${Math.round(e.kcal || 0)} kcal, P${Math.round(e.protein || 0)} C${Math.round(e.carbs || 0)} F${Math.round(e.fat || 0)})`).join("\n")
        : `Nothing logged yet today.`;

      // (#6) Pace is COMPUTED here, never judged by the LLM. Window starts at the
      // first logged meal; only goals to REACH (protein, water) are paced — never calories.
      const firstMealHour = logs.length
        ? new Date(Math.min(...logs.map(l => Number(l.id) || Date.now()))).getHours()
        : null;
      const protFrac  = targets.protein > 0 ? totals.protein / targets.protein : 1;
      const protPace  = paceVerdict(firstMealHour, h, protFrac);
      const waterPace = paceVerdict(firstMealHour, h, water / 8);
      const protPaceLine = protDelta >= 0 ? "" :
        `Protein pace → ${Math.round(protPace.elapsed * 100)}% of the eating window elapsed vs ${Math.round(protFrac * 100)}% of the protein goal hit; verdict: ${protPace.verdict}.`;
      const waterPaceLine = water >= 8 ? "" :
        `Water pace → ${Math.round(waterPace.elapsed * 100)}% of window elapsed vs ${Math.round((water / 8) * 100)}% of the water goal hit; verdict: ${waterPace.verdict}.`;

      // (#5) Vary across refreshes: hand the model what it already said today.
      const prevLine = history.length
        ? `You have ALREADY suggested these today — say something meaningfully different: ${history.slice(-3).join(" | ")}.`
        : "";

      const ctx = [
        `- ${kcalLine}`, `- ${protLine}`, `- ${waterLine}`, `- ${streak} day logging streak.`,
        `- ${foodsLine}`,
        protPaceLine  ? `- ${protPaceLine}`  : "",
        waterPaceLine ? `- ${waterPaceLine}` : "",
        prevLine      ? `- ${prevLine}`      : "",
      ].filter(Boolean).join("\n");

      const prompt = `You are a supportive fitness coach. Local time: ${timeLabel} (${h}:00). Today (${mode} mode):
${ctx}

Rules:
- Use the pace VERDICT given above; do NOT decide for yourself whether I am "behind". Only protein and water are paced — NEVER calories. Being under my calorie target is success on a cut/maintain, never "behind", and you must never urge me to eat more to "catch up" on calories.
- Never suggest more of a metric marked "goal met ✅"; instead give that met goal a brief celebratory nod.
- If the protein goal is still unmet, meeting it OUTRANKS variety; once protein and water are met, favour VARIETY and fibre / gut-health diversity instead of re-recommending the same high-protein food.
- Any food you suggest must NOT be something already eaten today, and must differ from what you already suggested.
- Speak plain, everyday English. NEVER use the words "floor" or "ceiling" (or "floors"/"ceilings") — they are maths jargon that means nothing to me. Say "your protein goal", "the minimum", "your calorie limit" or "the most you should have" instead.
- If protein's or water's verdict is "behind", give a gentle, non-punishing nudge toward one specific food choice to round the day out — no "catch up" urgency, no shame.
${dietaryPromptBlock(DIETARY)}Write exactly 3 sentences: 1) an honest observation about today 2) a specific food or habit suggestion appropriate for ${timeLabel} 3) genuine praise. Brief, personal, max one emoji per sentence.`;
      const t    = await callAI(prompt, 200);
      const r    = refreshes + 1;
      const newHistory = [...history, t].slice(-3);
      setTip(t); setRefreshes(r); setHistory(newHistory);
      await ss("coach__" + todayKey(), JSON.stringify({ tip:t, r, history: newHistory }));
    } catch(e) {}
    setLoading(false);
  };

  if (totals.kcal < 200 && !tip) return null;
  // Zero-token allergen backstop: if a tip slips a declared allergen past the
  // prompt, flag it before the user acts on it (never silently trust the LLM).
  const tipAllergens = scanAllergens(tip, DIETARY.allergens);
  return (
    <div style={{ background:CARD, border:`1px solid ${aA("22")}`, borderRadius:20, padding:"14px 18px", marginBottom:14 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom: tip ? 8 : 0 }}>
        <div style={{ fontSize:11, color:A, letterSpacing:"0.12em", fontWeight:800 }}>🤖 DAILY COACH</div>
        {refreshes < 3 && (
          <button onClick={gen} disabled={loading}
            style={{ background:"none", border:"none", color:"var(--text-mid)", cursor:"pointer", fontSize:13, padding:"2px 6px" }}>
            {loading ? "..." : "↺"} <span style={{ fontSize:10, color:"var(--text-lo-2)" }}>{3 - refreshes}</span>
          </button>
        )}
      </div>
      {loading && !tip && <div style={{ fontSize:12, color:"var(--text-label)", marginTop:4 }}>Generating your tip...</div>}
      {tip && <div style={{ fontSize:14.5, color:"var(--text-hi-3)", lineHeight:1.7 }}>{tip}</div>}
      {tipAllergens.length > 0 && (
        <div style={{ marginTop:8, background:"var(--over-tint-3)", border:"1px solid color-mix(in srgb, var(--over) 27%, transparent)", borderRadius:10,
          padding:"8px 12px", fontSize:11, color:"var(--bulk-2)", lineHeight:1.5 }}>
          ⚠️ This tip may mention {tipAllergens.join(", ")}, which you've flagged as an allergy — please double-check before acting on it.
        </div>
      )}
    </div>
  );
}

// ── Tag input (feature #8) ────────────────────────────────────
// A hybrid combobox: free-text that surfaces selectable suggestions and also
// lets the user commit a CUSTOM tag the app didn't suggest. Tags are removable pills.
function TagField({ label, tags, suggestions, onChange, accent = A, placeholder }) {
  const [input, setInput] = useState("");
  const has = t => tags.some(x => x.toLowerCase() === t.toLowerCase());
  // Resolve typed text to a canonical suggestion when it clearly maps to one,
  // so committing with Enter doesn't create a near-duplicate custom tag that
  // bypasses preset handling. For allergies this is a SAFETY fix: a custom
  // "tree nut" tag misses the synonym expansion (almond, walnut…) that the
  // canonical "tree nuts" preset drives in scanAllergens.
  const resolve = raw => {
    const t = raw.trim().toLowerCase();
    if (!t) return "";
    const exact = suggestions.find(s => s.toLowerCase() === t);
    if (exact) return exact;
    const partial = suggestions.filter(s => s.toLowerCase().includes(t) && !has(s));
    return partial.length === 1 ? partial[0] : raw.trim();
  };
  const add = raw => {
    const t = resolve(raw).toLowerCase();
    if (t && !has(t)) onChange([...tags, t]);
    setInput("");
  };
  const remove = t => onChange(tags.filter(x => x !== t));
  const q = input.trim().toLowerCase();
  const shown = suggestions.filter(s => !has(s) && (q === "" || s.toLowerCase().includes(q))).slice(0, 8);
  const isCustom = q && !suggestions.some(s => s.toLowerCase() === q);

  return (
    <div style={{ marginBottom:18 }}>
      <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.1em", fontWeight:800, marginBottom:8 }}>{label}</div>
      {tags.length > 0 && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:8 }}>
          {tags.map(t => (
            <span key={t} style={{ display:"inline-flex", alignItems:"center", gap:5,
              background: mix(accent, "1e"), border:`1px solid ${mix(accent, "55")}`, borderRadius:999,
              padding:"4px 10px", fontSize:12, color:accent, fontWeight:700 }}>
              {t}
              <button onClick={() => remove(t)} style={{ background:"none", border:"none",
                color:accent, fontSize:14, padding:0, cursor:"pointer", lineHeight:1 }}>×</button>
            </span>
          ))}
        </div>
      )}
      <input value={input} onChange={e => setInput(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(input); } }}
        placeholder={placeholder} style={{ ...INP }}/>
      {(shown.length > 0 || isCustom) && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:8 }}>
          {shown.map(s => (
            <button key={s} onClick={() => add(s)} style={{ background:"var(--surface-2)",
              border:`1px solid ${BD}`, borderRadius:999, padding:"4px 10px",
              fontSize:12, color:"var(--text-mid)", cursor:"pointer", fontFamily:"inherit" }}>+ {s}</button>
          ))}
          {isCustom && (
            <button onClick={() => add(input)} style={{ background:"none",
              border:`1px dashed ${mix(accent, "66")}`, borderRadius:999, padding:"4px 10px",
              fontSize:12, color:accent, cursor:"pointer", fontFamily:"inherit" }}>+ Add "{input.trim()}"</button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Profile ───────────────────────────────────────────────────

// Self-contained body-stat editor. Converts the stored METRIC value (kg or cm)
// to the chosen display unit ONCE at mount, then edits purely in local string
// buffers — so typing, clearing a box, and trailing decimals are never fought by
// a re-derived value (the root cause of the old "stuck 0"). Recomputes the metric
// on every keystroke and pushes it up. The parent keys this by unit, so switching
// unit remounts it with a fresh seed.
//
// Zero handling has CONTEXT, decided once at the whole-measurement level: if the
// measurement holds no value (never set or fully cleared) every box seeds blank
// (placeholder) — no stray "0". If it holds a real value, the true parts are
// shown INCLUDING a legitimate 0 (the pounds in 12 st 0 lb, the inches in 5 ft
// 0 in) — even when that 0 is produced by a unit switch. So a 0 only ever appears
// as a real sub-part of a measurement the user has actually set.
const emptyMetric = m => m === "" || m == null || Number(m) === 0;
const MEASURE_CFG = {
  kg:   { f: ["kg"],        seed: kg => emptyMetric(kg) ? [""] : [String(kg)],                    build: ([a])    => a },
  lb:   { f: ["lb"],        seed: kg => emptyMetric(kg) ? [""] : [String(kgToLb(kg))],            build: ([a])    => lbToKg(a) },
  st:   { f: ["st", "lb"],  seed: kg => { if (emptyMetric(kg)) return ["", ""]; const x = kgToStLb(kg); return [String(x.st), String(x.lb)]; }, build: ([s, p]) => stLbToKg(s, p) },
  cm:   { f: ["cm"],        seed: cm => emptyMetric(cm) ? [""] : [String(cm)],                    build: ([a])    => a },
  in:   { f: ["in"],        seed: cm => emptyMetric(cm) ? [""] : [String(cmToInch(cm))],          build: ([a])    => inchToCm(a) },
  ftin: { f: ["ft", "in"],  seed: cm => { if (emptyMetric(cm)) return ["", ""]; const x = cmToFtIn(cm); return [String(x.ft), String(x.in)]; }, build: ([ft, i]) => ftInToCm(ft, i) },
};
function MeasureField({ metric, unit, onChange }) {
  const cfg = MEASURE_CFG[unit] || MEASURE_CFG.kg;
  const [vals, setVals] = useState(() => cfg.seed(metric)); // seed once; local thereafter
  const commit = (i, raw) => {
    const next = vals.slice(); next[i] = raw;
    setVals(next);
    onChange(cfg.build(next));
  };
  const compound = cfg.f.length > 1;
  return (
    <div style={{ display:"flex", gap:6 }}>
      {cfg.f.map((label, i) => (
        <input key={i} type="number" min="0" max={label === "lb" && compound ? "13" : label === "in" && compound ? "11" : undefined}
          inputMode={label === "kg" || label === "lb" ? "decimal" : "numeric"}
          aria-label={label} placeholder={label} value={vals[i]}
          onChange={e => commit(i, e.target.value)}
          style={compound ? { ...INP, textAlign:"center" } : INP}/>
      ))}
    </div>
  );
}

// Compact segmented control for picking a display unit. Sits inline on the
// field it controls (weight / height) so the choice is where the value is.
// 3-way appearance control: 🌙 Dark · ☀️ Light · 🖥 System. System re-delegates to the OS.
function ThemeToggle() {
  const [choice, setChoice] = useState(getTheme());
  const opts = [["dark", "🌙", "Dark"], ["light", "☀️", "Light"], ["system", "🖥️", "System"]];
  return (
    <div style={{ display:"flex", gap:4, background:"var(--bg)", border:`1px solid ${BD}`, borderRadius:12, padding:4 }}>
      {opts.map(([v, icon, lbl]) => {
        const on = choice === v;
        return (
          <button key={v} onClick={() => { applyTheme(v); setChoice(v); haptic(); }}
            aria-label={lbl} aria-pressed={on}
            style={{ flex:1, padding:"9px 4px", borderRadius:9, border:"none", cursor:"pointer",
              display:"flex", flexDirection:"column", alignItems:"center", gap:3, fontFamily:"inherit",
              background: on ? A : "transparent", color: on ? "var(--bg)" : "var(--text-label)" }}>
            <span style={{ fontSize:17, lineHeight:1 }}>{icon}</span>
            <span style={{ fontSize:10, fontWeight:800, letterSpacing:"0.04em" }}>{lbl}</span>
          </button>
        );
      })}
    </div>
  );
}

function UnitSwitch({ value, options, onChange }) {
  return (
    <div style={{ display:"flex", gap:2, background:"var(--bg)", border:`1px solid ${BD}`, borderRadius:999, padding:2 }}>
      {options.map(([v, lbl]) => (
        <button key={v} onClick={() => onChange(v)}
          style={{ padding:"3px 9px", borderRadius:999, border:"none", cursor:"pointer",
            fontSize:10, fontWeight:800, letterSpacing:"0.02em", fontFamily:"inherit",
            background: value === v ? A : "transparent", color: value === v ? "var(--bg)" : "var(--text-label)" }}>
          {lbl}
        </button>
      ))}
    </div>
  );
}

function ProfileScreen({ profile, onSave, onBack, tdeeAdj = 0, weighIns = [], aggressiveCutAcked = false,
  onResetAdjustment = () => {}, bodyMeasurements = [], onMeasurement = () => {},
  measurementNote = "", onSaveMeasurementNote = () => {},
  muteMeasurements = false, onToggleMuteMeasurements = () => {} }) {
  const [f, setF]         = useState({ ...DEF_PROFILE, ...profile });
  const [saved, setSaved] = useState(false);
  // Changing sex moves the safe minimum (1,400 ↔ 1,200) and the protein minimum, so the
  // confirmation names what actually changed instead of a generic "saved". First-time
  // setting is not a change — there were no targets to update yet.
  const [savedNote, setSavedNote] = useState("SAVED");
  const prevSex = React.useRef(profile ? profile.sex || null : null);
  // "Start clean" is the one control here that throws away something the app spent weeks
  // learning, so it asks first — deliberately against the house no-friction rule, which is
  // about deletes you can redo in a tap. This one you can't.
  const [askReset, setAskReset] = useState(false);
  const [bfFocused, setBfFocused] = useState(false);
  const [wUnit, setWU]    = useState(getWUnit()); // display only — storage stays kg
  const [hUnit, setHU]    = useState(getHUnit()); // display only — storage stays cm
  const set = (k, v) => setF(p => ({ ...p, [k]:v }));
  // Dietary config (#8) persists immediately on change — the body-stats auto-save
  // effect only watches weight/height/bf/sex, so tag edits save themselves here.
  const diet = normaliseDietary(f.dietary);
  const setDiet = (key, list) => {
    const nf = { ...f, dietary: { ...diet, [key]: list } };
    setF(nf);
    onSave(nf);
  };
  const valid = Number(f.weight) > 0 && Number(f.height) > 0 &&
                Number(f.bodyFat) > 0 && Number(f.bodyFat) < 100;
  const bfVal = Number(f.bodyFat);
  const bfImplausible = bfVal > 0 && (bfVal < 4 || bfVal > 50);
  const prev     = calcTargets(f, "cut", 0, 0);
  const formulaTDEE = prev.tdee;                            // seeded estimate (activity-adjusted)
  const tdeeFloor   = sedentaryFloorOf(f);                  // absolute minimum = sedentary (BMR × 1.2)
  const adjTDEE     = Math.max(tdeeFloor, formulaTDEE + tdeeAdj); // never below sedentary TDEE
  const tdeeFloored = formulaTDEE + tdeeAdj < tdeeFloor;    // adaptive adj hit the minimum
  const confidence  = weighIns.length >= 28 ? "Calibrated" : weighIns.length >= 14 ? "Learning" : weighIns.length >= 6 ? "Estimating" : null;

  useEffect(() => {
    if (!valid) return;
    const t = setTimeout(() => {
      onSave(f);
      haptic();
      const sexChanged = prevSex.current != null && prevSex.current !== f.sex;
      prevSex.current = f.sex;
      setSavedNote(sexChanged ? "TARGETS UPDATED" : "SAVED");
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    }, 600);
    return () => clearTimeout(t);
  }, [f.weight, f.height, f.bodyFat, f.sex, f.activity, f.weighCadence]); // eslint-disable-line

  const row = (label, val, unit, color = "var(--text-hi)") => (
    <div style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${BD}` }}>
      <span style={{ fontSize:12, color:"var(--text-mid)" }}>{label}</span>
      <span style={{ fontSize:13, fontWeight:700, color }}>{val}
        <span style={{ fontSize:11, color:"var(--text-label)", marginLeft:3 }}>{unit}</span>
      </span>
    </div>
  );

  return (
    <div style={{ padding:"20px 16px 50px", maxWidth:500, margin:"0 auto" }}>
      <BackHdr title="MY PROFILE" onBack={onBack}
        right={saved && <span style={{ fontSize:11, color:A, fontWeight:700 }}>✓ {savedNote}</span>}/>
      <p style={{ color:"var(--text-mid)", fontSize:13, lineHeight:1.6, marginBottom:20 }}>
        Targets use <strong style={{ color:"var(--text-mid-2)" }}>Katch-McArdle</strong>. Changes save automatically.
      </p>
      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, padding:"20px", marginBottom:16 }}>
        <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:14 }}>BODY STATS</div>
        <div style={{ display:"flex", flexDirection:"column", gap:14, marginBottom:14 }}>
          <div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
              <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800 }}>WEIGHT</div>
              <UnitSwitch value={wUnit} options={[["kg","kg"], ["st","st+lb"], ["lb","lb"]]}
                onChange={u => { setWU(u); setWUnit(u); }}/>
            </div>
            <MeasureField key={wUnit} metric={f.weight} unit={wUnit} onChange={v => set("weight", v)}/>
          </div>
          <div>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
              <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800 }}>HEIGHT</div>
              <UnitSwitch value={hUnit} options={[["cm","cm"], ["ftin","ft+in"], ["in","in"]]}
                onChange={u => { setHU(u); setHUnit(u); }}/>
            </div>
            <MeasureField key={hUnit} metric={f.height} unit={hUnit} onChange={v => set("height", v)}/>
          </div>
        </div>
        <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:5 }}>
          BODY FAT <span style={{ color:"var(--text-label)" }}>(%)</span>
        </div>
        <input type="number" min="0" max="99" value={f.bodyFat}
          onChange={e => set("bodyFat", e.target.value)}
          onFocus={() => setBfFocused(true)} onBlur={() => setBfFocused(false)}
          style={{ ...INP, marginBottom:4 }}/>
        {bfFocused && !bfImplausible && (
          <div style={{ fontSize:11, color:"var(--text-mid-2)", marginBottom:6, lineHeight:1.5 }}>
            Not sure? Use 25% for men or 30% for women as a starting estimate. A more accurate figure improves your calorie and macro targets.
          </div>
        )}
        {bfImplausible && (
          <div style={{ fontSize:11, color:"var(--warn)", marginBottom:6, lineHeight:1.5 }}>
            That seems unusual — double-check this number as it affects your calorie targets.
          </div>
        )}
        <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:5 }}>
          SEX <span style={{ color:"var(--text-label)", fontSize:10, fontWeight:400 }}>— used to calculate your calorie and macro targets</span>
        </div>
        <div style={{ display:"flex", gap:8, marginBottom:6 }}>
          {["male","female"].map(s => (
            <button key={s} onClick={() => set("sex", s)}
              style={{ flex:1, padding:"10px 0", borderRadius:10, fontWeight:900, fontSize:12,
                letterSpacing:"0.06em", border:`1px solid ${f.sex === s ? aA("88") : BD}`,
                background: f.sex === s ? aA("18") : "var(--bg)",
                color: f.sex === s ? A : "var(--text-label)" }}>
              {s === "male" ? "MALE" : "FEMALE"}
            </button>
          ))}
        </div>
        {!f.sex && (
          <div style={{ fontSize:11, color:"var(--warn)", marginBottom:10, lineHeight:1.5 }}>
            Set your sex for more accurate targets — defaulting to male calculations.
          </div>
        )}
        {f.sex === "female" && (
          <div style={{ fontSize:11, color:"var(--text-mid-2)", marginBottom:10, lineHeight:1.5 }}>
            Targets may need adjusting around your cycle — override anytime.
          </div>
        )}
        <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:5 }}>
          ACTIVITY <span style={{ color:"var(--text-label)", fontSize:10, fontWeight:400 }}>— your typical day, not counting workouts</span>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:6 }}>
          {ACTIVITY_ORDER.map(k => {
            const on = (f.activity || "sedentary") === k;
            const set_ = f.activity == null;
            return (
              <button key={k} onClick={() => set("activity", k)}
                style={{ textAlign:"left", padding:"9px 12px", borderRadius:10,
                  border:`1px solid ${on && !set_ ? aA("88") : BD}`,
                  background: on && !set_ ? aA("18") : "var(--bg)",
                  color: on && !set_ ? A : "var(--text-mid)", lineHeight:1.35 }}>
                <div style={{ fontSize:12, fontWeight:900, letterSpacing:"0.02em" }}>{ACTIVITY[k].label}</div>
                <div style={{ fontSize:10, color:"var(--text-label)", fontWeight:400, marginTop:1 }}>{ACTIVITY[k].hint}</div>
              </button>
            );
          })}
        </div>
        {f.activity == null ? (
          <div style={{ fontSize:11, color:"var(--warn)", marginBottom:10, lineHeight:1.5 }}>
            Pick your typical activity for a more accurate starting target — defaulting to sedentary until you do.
          </div>
        ) : (
          <div style={{ fontSize:11, color:"var(--text-mid-2)", marginBottom:10, lineHeight:1.5 }}>
            A starting point — we fine-tune this automatically as you log weight. Workout calories are added
            separately when you log a session, so pick how active your day is <em>without</em> training.
          </div>
        )}
        <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:5 }}>
          WEIGH-INS <span style={{ color:"var(--text-label)", fontSize:10, fontWeight:400 }}>— how often you'd like to check in</span>
        </div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:6 }}>
          {WEIGH_CADENCE_ORDER.map(k => {
            const cur = f.weighCadence || "few";
            const on  = cur === k;
            return (
              <button key={k} onClick={() => set("weighCadence", k)}
                style={{ padding:"8px 12px", borderRadius:10, fontSize:12, fontWeight:800,
                  border:`1px solid ${on ? aA("88") : BD}`,
                  background: on ? aA("18") : "var(--bg)", color: on ? A : "var(--text-label)" }}>
                {WEIGH_CADENCE[k].label}
              </button>
            );
          })}
        </div>
        <div style={{ fontSize:11, color:"var(--text-mid-2)", marginBottom:14, lineHeight:1.5 }}>
          {WEIGH_CADENCE[f.weighCadence || "few"].hint}. We use your 7-day trend, not any single day —
          {(f.weighCadence || "few") === "off"
            ? " your targets run on your profile estimate."
            : " weigh in when it suits and we auto-tune your targets."}
        </div>
      </div>

      {/* Body measurements (features/body/01) — sibling to BODY STATS/WEIGH-INS above.
          Reuses MeasurementRow, the same form the weigh-in widget uses, so "Log now" here
          really is the same flow, not a second implementation of it. */}
      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, padding:"20px", marginBottom:16 }}>
        <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:12 }}>
          BODY MEASUREMENTS
        </div>
        {bodyMeasurements.length ? (() => {
          const last = bodyMeasurements[bodyMeasurements.length - 1];
          const daysAgo = Math.max(0, Math.floor((Date.now() - new Date(last.date + "T00:00:00").getTime()) / 86400000));
          return (
            <div style={{ marginBottom:10 }}>
              <div style={{ fontSize:12, color:"var(--text-mid)" }}>
                Neck {last.neck}cm · Waist {last.waist}cm{last.hip != null && ` · Hip ${last.hip}cm`}
              </div>
              <div style={{ fontSize:10.5, color:"var(--text-faint)", marginTop:2 }}>
                Last logged {daysAgo === 0 ? "today" : daysAgo === 1 ? "1 day ago" : daysAgo + " days ago"}
              </div>
            </div>
          );
        })() : (
          <p style={{ fontSize:12, color:"var(--text-mid)", lineHeight:1.6, marginBottom:10 }}>
            Tape measurements estimate body fat % from neck, waist, and (if applicable) hip —
            no scan needed, under a minute.
          </p>
        )}
        <MeasurementRow measurements={bodyMeasurements} sex={f.sex} note={measurementNote}
          onSave={onMeasurement} onSaveNote={onSaveMeasurementNote}
          showNudge={false} onNudgeDismiss={() => {}}/>
        <div style={{ borderTop:`1px solid ${BD}`, marginTop:14, paddingTop:14,
          display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <span style={{ fontSize:11.5, color:"var(--text-mid-2)", maxWidth:260 }}>
            Don't ask me for these
          </span>
          <button onClick={() => onToggleMuteMeasurements(!muteMeasurements)}
            role="switch" aria-checked={muteMeasurements} aria-label="Don't ask me for these"
            style={{ width:40, height:24, borderRadius:99, position:"relative", flexShrink:0,
              border: muteMeasurements ? "none" : `1px solid ${BD}`,
              background: muteMeasurements ? A : "var(--surface-2)", cursor:"pointer" }}>
            <span style={{ position:"absolute", top:3, width:16, height:16, borderRadius:"50%",
              transition:"left 0.15s, right 0.15s",
              left: muteMeasurements ? "auto" : 3, right: muteMeasurements ? 3 : "auto",
              background: muteMeasurements ? "var(--bg)" : "var(--text-faint)" }}/>
          </button>
        </div>
        {/* This fallback stays available even when muted — a deliberate visit isn't a push
            (features/body/01). Not conditionally hidden on muteMeasurements above. */}
      </div>

      {/* Dietary requirements & allergies (#8) — steers every AI food suggestion */}
      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, padding:"20px", marginBottom:16 }}>
        <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:6 }}>DIET & ALLERGIES</div>
        <p style={{ fontSize:11, color:"var(--text-lo-2)", lineHeight:1.5, marginBottom:16 }}>
          These steer every AI suggestion — the coach, AI Meal Log and estimates. Allergies are a
          hard safety filter, applied in the prompt and double-checked on every AI response.
        </p>
        <TagField label="DIET TYPE" tags={diet.diets} suggestions={DIET_SUGGESTIONS}
          onChange={l => setDiet("diets", l)} placeholder="e.g. vegan, halal…"/>
        <TagField label="ALLERGIES (HARD FILTER)" tags={diet.allergens} suggestions={BIG14_ALLERGENS}
          onChange={l => setDiet("allergens", l)} accent="var(--over-2)" placeholder="e.g. peanuts, milk…"/>
        <TagField label="DISLIKES (SOFT — AVOID WHERE POSSIBLE)" tags={diet.dislikes} suggestions={[]}
          onChange={l => setDiet("dislikes", l)} accent="var(--text-mid)" placeholder="e.g. coriander, olives…"/>
      </div>

      {valid && (
        <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, padding:"20px" }}>
          <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:12 }}>
            CALCULATED STATS
          </div>
          {row("Lean Body Mass", prev.lbm, "kg", "var(--cut)")}
          {row("BMR",           prev.bmr, "kcal/day", "var(--warn)")}
          {row("Formula TDEE",  formulaTDEE, "kcal/day", "var(--text-mid-6)")}
          {bodyMeasurements.filter(m => m.formula === bodyMeasurementFormula(f.sex)).length >= SYNC_GATE && (() => {
            const last = bodyMeasurements[bodyMeasurements.length - 1];
            const daysAgo = Math.max(0, Math.floor((Date.now() - new Date(last.date + "T00:00:00").getTime()) / 86400000));
            return (
              <div style={{ padding:"8px 0", borderBottom:`1px solid ${BD}` }}>
                <div style={{ display:"flex", justifyContent:"space-between" }}>
                  <span style={{ fontSize:12, color:"var(--text-mid)" }}>Body Fat % (measured)</span>
                  <span style={{ fontSize:13, fontWeight:700, color:"var(--text-hi)" }}>{f.bodyFat}
                    <span style={{ fontSize:11, color:"var(--text-label)", marginLeft:3 }}>%</span>
                  </span>
                </div>
                <div style={{ fontSize:10, color:"var(--text-faint)", textAlign:"right", marginTop:2 }}>
                  from tape, updated {daysAgo === 0 ? "today" : daysAgo === 1 ? "1 day ago" : daysAgo + " days ago"}
                </div>
              </div>
            );
          })()}
          {tdeeAdj !== 0 && (
            <div style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${BD}` }}>
              <span style={{ fontSize:12, color:"var(--text-mid)" }}>Adaptive adjustment</span>
              <span style={{ fontSize:13, fontWeight:700, color: tdeeAdj > 0 ? A : "var(--bulk)" }}>
                {tdeeAdj > 0 ? "+" : ""}{tdeeAdj} <span style={{ fontSize:11, color:"var(--text-label)" }}>kcal/day</span>
              </span>
            </div>
          )}
          {/* Start clean. The adjustment carried across from the old symmetric calibration,
              which lowered the estimate for a disappointing scale as readily as it raised it
              for a good one — so a long deficit could walk it down and leave it there. That
              rule is fixed now, but the fix only stops it going FURTHER down; it can't know
              which part of an existing number was honest. One tap sets it back to zero and
              the app re-learns from your weigh-ins. No confirm: it costs a few weeks of
              re-converging, not data. */}
          {tdeeAdj !== 0 && (
            <div style={{ padding:"10px 0 2px" }}>
              {!askReset ? (
                <>
                  <button onClick={() => setAskReset(true)}
                    style={{ width:"100%", padding:"9px", background:"var(--surface-2)", border:`1px solid ${BD}`,
                      borderRadius:9, color:A, fontSize:11.5, fontWeight:800, cursor:"pointer" }}>
                    Start clean — reset the adjustment to 0
                  </button>
                  <div style={{ fontSize:10.5, color:"var(--text-label)", lineHeight:1.5, marginTop:6 }}>
                    Wipes what the app has learned about your metabolism and starts over from your
                    body stats. Your weigh-ins and history are kept. It takes a few weeks of
                    check-ins to build the estimate back up.
                  </div>
                </>
              ) : (
                <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)",
                  borderRadius:10, padding:"10px 12px" }}>
                  <div style={{ fontSize:11, color:"var(--warn)", fontWeight:800, letterSpacing:"0.06em", marginBottom:3 }}>
                    RESET THE ADJUSTMENT?
                  </div>
                  <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
                    Your maintenance estimate goes straight back to {formulaTDEE.toLocaleString()} kcal
                    — {tdeeAdj > 0 ? "down" : "up"} {Math.abs(tdeeAdj)} from where it sits now — and it'll
                    take a few weeks of weigh-ins to learn your real number again. Nothing else is lost.
                    <div style={{ display:"flex", gap:8, marginTop:8 }}>
                      <button onClick={() => setAskReset(false)}
                        style={{ flex:1, padding:"8px", background:"var(--surface-2)", border:`1px solid ${aA("44")}`,
                          borderRadius:9, color:A, fontSize:11.5, fontWeight:800, cursor:"pointer" }}>
                        Keep it
                      </button>
                      <button onClick={() => { setAskReset(false); onResetAdjustment(); }}
                        style={{ padding:"8px 14px", background:"transparent", border:`1px solid ${BD}`,
                          borderRadius:9, color:"var(--text-mid)", fontSize:11.5, fontWeight:700, cursor:"pointer" }}>
                        Yes, reset
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <div style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${BD}` }}>
            <span style={{ fontSize:12, color:"var(--text-mid)" }}>
              Effective TDEE {confidence && <span style={{ fontSize:10, color: tdeeAdj !== 0 ? A : "var(--text-label)" }}>· {confidence}</span>}
            </span>
            <span style={{ fontSize:13, fontWeight:700, color:A }}>
              {adjTDEE} <span style={{ fontSize:11, color:"var(--text-label)" }}>kcal/day</span>
            </span>
          </div>
          {tdeeFloored && (
            <div style={{ fontSize:11, color:"var(--warn)", marginTop:6, lineHeight:1.5 }}>
              Held at your minimum maintenance. Your maintenance can't sit below sedentary
              energy use, so the adaptive adjustment stops here — keep logging weight and it
              will re-converge.
            </div>
          )}
          {!confidence && (
            <div style={{ fontSize:11, color:"var(--text-lo-2)", marginTop:6, lineHeight:1.5 }}>
              Log your weight daily from the dashboard to enable adaptive calibration.
            </div>
          )}
          <div style={{ marginTop:14, fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:10 }}>
            TARGETS BY MODE
          </div>
          {[
            { mode:"cut",      label:"CUT",      color:"var(--cut)" },
            { mode:"maintain", label:"MAINTAIN", color:A         },
            { mode:"bulk",     label:"BULK",     color:"var(--bulk)" },
          ].map(({ mode, label, color }) => {
            const t = calcTargets(f, mode, 0, tdeeAdj);
            return (
              <div key={mode} style={{ background:"var(--bg)", borderRadius:10, padding:"10px 14px", marginBottom:6 }}>
                <div style={{ fontSize:11, fontWeight:900, color, letterSpacing:"0.08em", marginBottom:6 }}>{label}</div>
                <div style={{ display:"flex", gap:8 }}>
                  {[["KCAL","kcal",""],["P","protein","g"],["C","carbs","g"],["F","fat","g"]].map(([k, key, u]) => (
                    <div key={k} style={{ flex:1, textAlign:"center" }}>
                      <div style={{ fontSize:14, fontWeight:900, color }}>{t[key]}{u}</div>
                      <div style={{ fontSize:9, color:"var(--text-lo-2)", marginTop:1 }}>{k}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          <div style={{ fontSize:11, color:"var(--text-lo-2)", marginTop:8 }}>
            Workout kcal are added when you log sessions on the dashboard.
          </div>
        </div>
      )}
      {aggressiveCutAcked && (
        <div style={{ background:"var(--warn-tint)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginTop:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15 }}>⚠️</div>
          <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
            You have previously acknowledged an aggressive cut target. Review your profile stats and targets if your circumstances have changed.
          </div>
        </div>
      )}

      {/* Appearance — placed last; least-frequently-touched setting */}
      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, padding:"20px", marginTop:16 }}>
        <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:12 }}>APPEARANCE</div>
        <ThemeToggle/>
        <div style={{ fontSize:11, color:"var(--text-mid-2)", marginTop:10, lineHeight:1.5 }}>
          System follows your device’s light/dark setting.
        </div>
      </div>

      {/* Version + latest patch date — the very bottom of the config page (founder 2026-11-20) */}
      <div style={{ textAlign:"center", fontSize:11, color:"var(--text-lo-2)", marginTop:24 }}>
        Fuel Log {APP_VERSION} · updated {new Date(APP_PATCH_DATE + "T12:00:00")
          .toLocaleDateString("en-GB", { day:"numeric", month:"short", year:"numeric" })}
      </div>
    </div>
  );
}

// ── Meal Form ─────────────────────────────────────────────────

function MealForm({ meal, onSave, onCancel, isPremium = false, onPremiumGate = () => {}, v2 = false }) {
  const blank = { name:"", kcal:"", protein:"", carbs:"", fat:"" };
  const [f, setF] = useState(meal ? {
    name: meal.name, kcal: String(meal.kcal), protein: String(meal.protein),
    carbs: String(meal.carbs), fat: String(meal.fat),
  } : blank);
  const [reest,    setReest]    = useState(false);
  const [reestMsg, setReestMsg] = useState(""); // "" | "done" | error text
  const set = (k, v) => { setF(p => ({ ...p, [k]:v })); setReestMsg(""); };
  const ok  = f.name.trim() && Number(f.kcal) > 0;

  // Mirrors EntryEditor's re-estimate exactly: premium-gated, the AI's answer is the answer.
  // (Until 2026-09-15 an Open Food Facts free-text search ran afterwards and overwrote these
  // fields with whatever product it hit first — see features/logging/07.)
  const estimate = async () => {
    if (!isPremium) { onPremiumGate({ emoji:"✨", name:"AI estimate" }); return; }
    if (!f.name.trim() || reest) return;
    setReest(true); setReestMsg("");
    const fill = r => setF(p => ({ ...p,
      kcal:    String(Math.round(r.kcal)),
      protein: String(Math.round(r.protein * 10) / 10),
      carbs:   String(Math.round(r.carbs   * 10) / 10),
      fat:     String(Math.round(r.fat     * 10) / 10),
    }));
    let upd;
    try {
      upd = await callAIJson(AI_REESTIMATE_PROMPT(f.name.trim()), 300);
    } catch (e) {
      setReestMsg("Couldn't reach the AI — check your connection and try again.");
      setReest(false);
      return;
    }
    // Guard against a malformed/empty AI response: never claim "Filled" with blank
    // fields — show an honest retry message instead.
    if (!upd || !isFinite(Number(upd.kcal))) {
      setReestMsg("Couldn't estimate that — try rephrasing the name.");
      setReest(false);
      return;
    }
    fill(upd);
    setReestMsg("done");
    setReest(false);
  };

  return (
    <div data-testid={v2 ? "v2-meal-form" : undefined}
      style={{ position:"fixed", inset:0, background: v2 ? "var(--scrim)" : "rgba(0,0,0,0.88)", display:"flex",
      alignItems:"flex-end", justifyContent:"center", zIndex:999, ...(v2 ? { ...V2_AILOG_VARS, color:"var(--ink)" } : {}) }}
      onClick={e => e.target === e.currentTarget && onCancel()}>
      <div style={{ background:CARD, borderRadius:"22px 22px 0 0", padding:"28px 20px 50px",
        width:"100%", maxWidth:500, border:`1px solid ${BD}`, borderBottom:"none" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
          <h3 style={{ margin:0, color:A, fontSize:16, fontWeight:900 }}>{meal ? "EDIT MEAL" : "ADD MEAL"}</h3>
          <button onClick={onCancel} style={{ background:"none", border:"none", color:"var(--text-mid)", fontSize:24 }}>×</button>
        </div>
        <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.1em", fontWeight:800, marginBottom:6 }}>MEAL NAME</div>
        <input value={f.name} onChange={e => set("name", e.target.value)}
          placeholder="e.g. Chicken breast (150g)" style={{ ...INP, marginBottom:16 }}/>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:20 }}>
          {[
            { k:"kcal",    l:"CALORIES",   c: v2 ? "var(--dim)" : A        },
            { k:"protein", l:"PROTEIN (g)", c: v2 ? "var(--dim)" : "var(--cut)"},
            { k:"carbs",   l:"CARBS (g)",   c: v2 ? "var(--dim)" : "var(--warn)"},
            { k:"fat",     l:"FAT (g)",     c: v2 ? "var(--dim)" : "var(--bulk)"},
          ].map(fl => (
            <div key={fl.k}>
              <div style={{ fontSize:10, color:fl.c, letterSpacing:"0.1em", fontWeight:800, marginBottom:5 }}>{fl.l}</div>
              <input type="number" min="0" value={f[fl.k]}
                onChange={e => set(fl.k, e.target.value)} placeholder="0" style={INP}/>
            </div>
          ))}
        </div>
        <button onClick={estimate} disabled={reest}
          style={{ width:"100%", padding:"12px", marginBottom: reestMsg && reestMsg !== "done" ? 6 : 12,
            background:"var(--surface-2)", border:`1px solid ${aA("44")}`, borderRadius:11, color:A,
            fontSize:13, fontWeight:800, cursor:"pointer", opacity: reest ? 0.6 : 1 }}>
          {reest ? "Estimating…" : reestMsg === "done" ? (v2 ? "Filled — estimate again" : "✓ Filled — estimate again") : (v2 ? "Estimate from name" : "✨ AI estimate from name")}
        </button>
        {reestMsg && reestMsg !== "done" && (
          <div style={{ fontSize:11, color:"var(--over-2)", marginBottom:12, lineHeight:1.4 }}>{reestMsg}</div>
        )}
        <button onClick={() => ok && (haptic(), onSave({
          name: f.name.trim(), kcal: Number(f.kcal) || 0,
          protein: Number(f.protein) || 0, carbs: Number(f.carbs) || 0, fat: Number(f.fat) || 0,
        }))} disabled={!ok}
          style={{ width:"100%", padding:"15px",
            background: ok ? (v2 ? "var(--amber)" : A) : "var(--surface-2)", color: ok ? (v2 ? "var(--amber-on)" : "var(--bg)") : "var(--text-disabled)",
            border:"none", borderRadius:13, fontSize:14, fontWeight:900, letterSpacing:"0.08em" }}>
          {meal ? "SAVE CHANGES" : "ADD MEAL"}
        </button>
      </div>
    </div>
  );
}

// ── Weigh-In Widget ───────────────────────────────────────────

// ── Body measurement row (features/body/01) — sits inside WeighInWidget ───
// A quiet status line is always-on (any gap); the nudge is a SEPARATE, dismissible
// mechanism layered on top, not a second copy-branch of the same line — this is what
// lets the nudge carry its own opt-out/cooldown state independent of the status line.
function MeasurementRow({ measurements, sex, note, onSave, onSaveNote, showNudge, onNudgeDismiss }) {
  const [expanded, setExpanded] = useState(false);
  const [neck,  setNeck]  = useState("");
  const [waist, setWaist] = useState("");
  const [hip,   setHip]   = useState("");
  const [localNote, setLocalNote] = useState("");
  const [justSaved, setJustSaved] = useState(null);
  const [tipDismissed, setTipDismissed] = useState(false);

  const formula = bodyMeasurementFormula(sex);
  const last = measurements.length ? measurements[measurements.length - 1] : null;
  const daysAgo = last
    ? Math.max(0, Math.floor((Date.now() - new Date(last.date + "T00:00:00").getTime()) / 86400000))
    : null;
  const isFirstEver = measurements.length === 0;

  const neckNum = Number(neck), waistNum = Number(waist), hipNum = Number(hip);
  const filledIn = neckNum > 0 && waistNum > 0 && (formula === "male" || hipNum > 0);
  const domainOk = formula === "male" ? waistNum > neckNum : (waistNum + hipNum - neckNum > 0);
  const canSave  = filledIn && domainOk;

  // The reading this save is measured against: the most recent one from a DIFFERENT date.
  // Saving upserts by date, so a correction to today's entry replaces today's row —
  // comparing against that row would report the size of the typo being corrected
  // (features/body/02).
  const prevReading = (() => {
    const before = measurements.filter(m => m.date < todayKey());
    return before.length ? before[before.length - 1] : null;
  })();
  const prevDaysAgo = prevReading
    ? Math.max(0, Math.floor((Date.now() - new Date(prevReading.date + "T00:00:00").getTime()) / 86400000))
    : null;

  const save = async () => {
    if (!canSave) return;
    const before = prevReading;
    const entered = { neck: neckNum, waist: waistNum, hip: formula === "female" ? hipNum : null };
    const bf = await onSave(entered);
    if (isFirstEver && localNote.trim()) onSaveNote(localNote.trim());
    if (bf != null) {
      // The window figure is computed against the list as it will be AFTER this save — the
      // parent's state update has not reached this component's props yet.
      const after = [...measurements.filter(m => m.date !== todayKey()),
        { ...entered, date: todayKey(), formula, computed_bf: bf }]
        .sort((a, b) => a.date.localeCompare(b.date));
      setJustSaved({ bf, daysAgo: prevDaysAgo,
        changes: measurementSiteChanges(before, entered),
        windowChange: bodyFatWindowChange(after, sex),
        // The date the change is measured FROM, so the line can name it instead of claiming
        // "last month" — the same fix the History card got, from the same window definition.
        windowFrom: bodyFatWindowRows(after, sex)?.before.date });
    }
    setNeck(""); setWaist(""); setHip(""); setLocalNote("");
  };

  if (!expanded) {
    return (
      <div style={{ marginTop:10 }}>
        {showNudge ? (
          <div style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"10px 12px",
            background:"var(--surface-2)", border:`1px solid ${BD}`, borderRadius:12 }}>
            <div style={{ fontSize:15 }}>📏</div>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:11.5, color:"var(--text-hi-2)", fontWeight:700 }}>
                Also log this week's measurements?
              </div>
              <div style={{ fontSize:10.5, color:"var(--text-lo)", marginTop:2 }}>
                Takes under a minute — {formula === "male" ? "neck, waist" : "neck, waist, hip"}.
              </div>
              <div style={{ display:"flex", gap:14, marginTop:6 }}>
                <button onClick={() => setExpanded(true)}
                  style={{ background:"none", border:"none", color:A, fontSize:11, fontWeight:800,
                    padding:0, cursor:"pointer" }}>Log now</button>
                <button onClick={onNudgeDismiss}
                  style={{ background:"none", border:"none", color:"var(--text-label)", fontSize:11,
                    fontWeight:700, padding:0, cursor:"pointer" }}>Not now</button>
              </div>
            </div>
          </div>
        ) : (
          <button onClick={() => setExpanded(true)}
            style={{ display:"flex", alignItems:"center", gap:8, background:"none", border:"none",
              padding:"8px 2px 0", fontSize:11.5, cursor:"pointer",
              color: last ? "var(--text-mid)" : A, fontWeight: last ? 400 : 700 }}>
            {last
              ? `📏 Measured ${daysAgo === 0 ? "today" : daysAgo === 1 ? "1 day ago" : daysAgo + " days ago"}`
              : "📏 Log your first body measurement"}
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${BD}` }}>
      {!sex && (
        <div style={{ fontSize:10.5, color:"var(--warn)", marginBottom:8, lineHeight:1.5 }}>
          Set your sex in Profile for an accurate read — using the standard 2-field form for now.
        </div>
      )}
      {note && (
        <div style={{ fontSize:10.5, color:"var(--text-lo)", background:"var(--bg)", border:`1px solid ${BD}`,
          borderRadius:8, padding:"7px 10px", marginBottom:10, fontStyle:"italic" }}>
          You usually measure: {note}
        </div>
      )}
      <div style={{ fontSize:10, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:6 }}>
        {formula === "male" ? "NECK & WAIST" : "NECK, WAIST & HIP"}
      </div>
      <div style={{ display:"flex", gap:8, marginBottom:8 }}>
        <input type="number" inputMode="decimal" value={neck} onChange={e => setNeck(e.target.value)}
          placeholder="neck cm" aria-label="neck cm" style={{ ...INP, flex:1, textAlign:"center" }}/>
        <input type="number" inputMode="decimal" value={waist} onChange={e => setWaist(e.target.value)}
          placeholder="waist cm" aria-label="waist cm" style={{ ...INP, flex:1, textAlign:"center" }}/>
        {formula === "female" && (
          <input type="number" inputMode="decimal" value={hip} onChange={e => setHip(e.target.value)}
            placeholder="hip cm" aria-label="hip cm" style={{ ...INP, flex:1, textAlign:"center" }}/>
        )}
      </div>
      {filledIn && !domainOk && (
        <div style={{ fontSize:10.5, color:"var(--over)", marginBottom:8, lineHeight:1.5 }}>
          {formula === "male"
            ? "Waist needs to be bigger than neck for the calculation to work."
            : "Waist plus hip needs to be bigger than neck for the calculation to work."}
        </div>
      )}
      {!tipDismissed && (
        <div style={{ display:"flex", justifyContent:"space-between", gap:8, marginBottom:8 }}>
          <div style={{ fontSize:10.5, color:"var(--text-faint)", lineHeight:1.5 }}>
            💡 Tip: measure each site twice and use the closer pair for accuracy.
          </div>
          <button onClick={() => setTipDismissed(true)} aria-label="dismiss tip"
            style={{ background:"none", border:"none", color:"var(--text-faint)", fontSize:11,
              cursor:"pointer", padding:0, flexShrink:0 }}>✕</button>
        </div>
      )}
      {isFirstEver && (
        <input type="text" value={localNote} onChange={e => setLocalNote(e.target.value)}
          placeholder="Your usual conditions (e.g. mornings, fasted, before shower) — optional"
          style={{ ...INP, fontSize:11, marginBottom:8 }}/>
      )}
      {/* What a save reports back (features/body/02). The absolute estimate, then each site's
          signed change against the last reading — shown at whatever size it is, with no
          threshold below which it is hidden or greyed (DECIDED, founder, 2026-09-11) — then
          the body-fat change across the 30-day window, and only across that window. A
          reading-to-reading body-fat change is not shown at all: half a centimetre of tape
          slip at two sites moves this estimate by more than a week of real fat loss does. */}
      {justSaved != null && (
        <div style={{ fontSize:11, color:"var(--text-mid)", marginBottom:8, lineHeight:1.6 }}>
          <div>Estimated body fat: <strong style={{ color:"var(--text-hi)" }}>{justSaved.bf}%</strong></div>
          {justSaved.changes ? (
            <div style={{ marginTop:2 }}>
              Since your last reading, {justSaved.daysAgo === 1 ? "1 day" : justSaved.daysAgo + " days"} ago:{" "}
              {justSaved.changes.map((c, i) => (
                <span key={c.site}>
                  {i > 0 && " · "}
                  <span style={{ textTransform:"capitalize" }}>{c.site}</span>{" "}
                  <strong data-site={c.site}
                    style={{ color: siteChangeColor(c.site, c.change, formula) }}>
                    {formatSiteChange(c.change)}
                  </strong>
                </span>
              ))}
            </div>
          ) : (
            <div style={{ marginTop:2, color:"var(--text-faint)" }}>
              First reading — your next one will show what has changed.
            </div>
          )}
          {justSaved.windowChange != null && (
            <div style={{ marginTop:2 }}>
              {justSaved.windowChange < 0 ? "▼" : justSaved.windowChange > 0 ? "▲" : "="}
              {Math.abs(justSaved.windowChange)} points of body fat vs {fmtDay(justSaved.windowFrom)}
            </div>
          )}
        </div>
      )}
      <div style={{ display:"flex", gap:8 }}>
        <button onClick={save} disabled={!canSave} aria-label="Log measurement"
          style={{ padding:"9px 18px", background: canSave ? A : "var(--surface-2)",
            color: canSave ? "var(--bg)" : "var(--border-strong)", border:"none",
            borderRadius:10, fontWeight:900, fontSize:12.5, cursor: canSave ? "pointer" : "default" }}>
          LOG
        </button>
        <button onClick={() => setExpanded(false)}
          style={{ padding:"9px 14px", background:"none", border:`1px solid ${BD}`,
            borderRadius:10, color:"var(--text-label)", fontWeight:700, fontSize:12, cursor:"pointer" }}>
          Close
        </button>
      </div>
    </div>
  );
}

function WeighInWidget({ weighIns, onWeighIn, tdeeAdj, baseTDEE, tdeeFloor = baseTDEE,
    correctionHeld = false, sex = null, bodyMeasurements = [], onMeasurement = () => {},
    measurementNote = "", onSaveMeasurementNote = () => {},
    showMeasurementNudge = false, onMeasurementNudgeDismiss = () => {} }) {
  const [val, setVal]   = useState(""); // kg · lb · or stone (when st mode)
  const [val2, setVal2] = useState(""); // pounds (st mode only)
  // Today's reading can be replaced — weigh after the loo, after a heavy dinner the night before
  // clears, whatever. onWeighIn already upserts by date, so this is purely whether the field shows.
  const [editing, setEditing] = useState(false);
  const wUnit = getWUnit();
  const entryKg = wUnit === "st" ? stLbToKg(val || 0, val2 || 0)
                : wUnit === "lb" ? lbToKg(val || 0)
                : Number(val);
  const today       = todayKey();
  const todayEntry  = weighIns.find(w => w.date === today);
  const showInput   = !todayEntry || editing;
  const submit = () => {
    if (!(entryKg > 0)) return;
    onWeighIn(entryKg); setVal(""); setVal2(""); setEditing(false);
  };

  // Rolling-average trend, not a raw two-point jump: the badge used to be
  // `newest entry − oldest of the last 7`, which is exactly as exposed to a single
  // noisy day as the raw scale reading itself — a founder watching this card
  // during a week that swung several kg had no way to tell it from a real trend.
  // This now reuses the SAME comparison runCalibration already trusts internally
  // (`actualChange`) — two 7-day rolling averages, a week apart — so the headline
  // number agrees with what the safety engine is actually acting on, instead of
  // being the noisiest figure on the whole screen.
  const trend7 = (() => {
    const today = new Date();
    const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
    const recentAvg = weighRollingAvg(weighIns, dateKey(new Date(today.getTime() + 86400000)), 7);
    const olderAvg  = weighRollingAvg(weighIns, dateKey(weekAgo), 7);
    if (recentAvg == null || olderAvg == null) return null;
    return Math.round((recentAvg - olderAvg) * 10) / 10;
  })();

  const confidence = weighIns.length >= 28 ? "Calibrated" : weighIns.length >= 14 ? "Learning" : "Estimating";
  const confColor2 = weighIns.length >= 28 ? A : weighIns.length >= 14 ? "var(--warn)" : "var(--text-mid)";
  const calibrating  = weighIns.length >= CAL_MIN_WEIGHINS; // 6 — matches the engine's engagement point
  const checkInsToGo = Math.max(0, CAL_MIN_WEIGHINS - weighIns.length);

  return (
    <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:20, padding:"16px 20px", marginBottom:14 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
        <div>
          <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:4 }}>BODY WEIGHT</div>
          {todayEntry
            ? <div style={{ fontSize:22, fontWeight:900, color:"var(--text-hi)" }}>
                {wUnit === "st"
                  ? (() => { const { st, lb } = kgToStLb(todayEntry.weight);
                      return <>{st}<span style={{ fontSize:12, color:"var(--text-label)", marginLeft:3 }}>st</span> {lb}<span style={{ fontSize:12, color:"var(--text-label)", marginLeft:3 }}>lb</span></>; })()
                  : <>{wChartNum(todayEntry.weight, wUnit)}<span style={{ fontSize:12, color:"var(--text-label)", marginLeft:4 }}>{wChartUnit(wUnit)}</span></>}
                {trend7 !== null && (() => {
                  const t = wUnit === "kg" ? trend7 : Math.round(trend7 * LB_PER_KG * 10) / 10;
                  return <span style={{ fontSize:12, color: trend7 <= 0 ? "var(--accent)" : "var(--bulk)", marginLeft:10 }}>
                    {t > 0 ? "+" : ""}{t}{wUnit === "kg" ? "kg" : "lb"}/wk
                  </span>;
                })()}
                {!editing && (
                  <button onClick={() => setEditing(true)} aria-label="Change today's weight"
                    style={{ marginLeft:10, padding:0, background:"none", border:"none",
                      color:"var(--text-label)", fontSize:12, fontWeight:700,
                      textDecoration:"underline", cursor:"pointer", verticalAlign:"middle" }}>
                    Change
                  </button>
                )}
              </div>
            : <div style={{ fontSize:13, color:"var(--text-lo-2)", marginTop:2 }}>Not logged today</div>
          }
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:10, color:confColor2, letterSpacing:"0.08em", fontWeight:800 }}>{confidence.toUpperCase()}</div>
          {calibrating
            ? <>
                <div style={{ fontSize:15, fontWeight:900, color:A, marginTop:2 }}>~{Math.max(tdeeFloor, baseTDEE + tdeeAdj).toLocaleString()} kcal</div>
                <div style={{ fontSize:10, color:"var(--text-label)", marginTop:1 }}>est. TDEE{tdeeAdj !== 0 && <span style={{ color: tdeeAdj > 0 ? A : "var(--bulk)" }}> {tdeeAdj > 0 ? "+" : ""}{tdeeAdj}</span>}</div>
              </>
            : <div style={{ fontSize:11, color:"var(--text-lo-2)", marginTop:4, maxWidth:110, textAlign:"right", lineHeight:1.4 }}>
                {checkInsToGo} more check-in{checkInsToGo === 1 ? "" : "s"} until we fine-tune
              </div>
          }
        </div>
      </div>

      {showInput && (
        <div style={{ display:"flex", gap:8, marginBottom:8 }}>
          {wUnit === "st" ? (
            <>
              <input type="number" min="0" inputMode="numeric" value={val} aria-label="stone today"
                onChange={e => setVal(e.target.value)} placeholder="st"
                style={{ ...INP, flex:1, padding:"10px 12px", fontSize:13, textAlign:"center" }}
                onKeyDown={e => e.key === "Enter" && submit()}/>
              <input type="number" min="0" max="13" inputMode="numeric" value={val2} aria-label="pounds today"
                onChange={e => setVal2(e.target.value)} placeholder="lb"
                style={{ ...INP, flex:1, padding:"10px 12px", fontSize:13, textAlign:"center" }}
                onKeyDown={e => e.key === "Enter" && submit()}/>
            </>
          ) : (
            <input type="number" step="0.1" min="0" max={wUnit === "lb" ? 660 : 300} value={val}
              onChange={e => setVal(e.target.value)} placeholder={wUnit === "lb" ? "lb today..." : "kg today..."}
              style={{ ...INP, flex:1, padding:"10px 12px", fontSize:13 }}
              onKeyDown={e => e.key === "Enter" && submit()}/>
          )}
          <button onClick={submit}
            disabled={!(entryKg > 0)}
            style={{ padding:"10px 18px", background: entryKg > 0 ? A : "var(--surface-2)",
              color: entryKg > 0 ? "var(--bg)" : "var(--border-strong)",
              border:"none", borderRadius:10, fontWeight:900, fontSize:13 }}>
            {todayEntry ? "UPDATE" : "LOG"}
          </button>
          {editing && (
            <button onClick={() => { setEditing(false); setVal(""); setVal2(""); }}
              style={{ padding:"10px 12px", background:"none", border:`1px solid ${BD}`,
                borderRadius:10, color:"var(--text-label)", fontWeight:700, fontSize:12, cursor:"pointer" }}>
              Cancel
            </button>
          )}
        </div>
      )}

      <div style={{ fontSize:11, color:"var(--text-lo-2)", lineHeight:1.5 }}>
        {!calibrating && `Your target is already set from your profile. Weigh in a few times a week and we auto-tune it — we use your 7-day trend, not any single day. ${checkInsToGo} more check-in${checkInsToGo === 1 ? "" : "s"} until we start fine-tuning.`}
        {/* tdeeAdj stays 0 in two different situations: the measured error was too small to act
            on, and runCalibration returned refused:true because the user was cutting. Those are
            not the same thing. Reporting the second as "your logged results match the estimate"
            states the opposite of what the data shows, and someone reading it while stalled could
            reasonably conclude the app has nothing further to offer and reduce their intake
            manually. correctionHeld distinguishes the two. */}
        {calibrating && correctionHeld && `🔄 ${confidence} — the scale disagrees with this estimate. Your target is not being lowered while you're cutting: water and glycogen can keep bodyweight flat while fat is still coming off. The estimate updates at maintenance, where a flat scale does mean a lower burn.`}
        {calibrating && !correctionHeld && tdeeAdj === 0 && `🔄 ${confidence} — your logged results match the estimate, no adjustment needed yet.`}
        {calibrating && !correctionHeld && tdeeAdj !== 0 && `🔄 ${confidence} — your real TDEE looks ${tdeeAdj > 0 ? "higher" : "lower"} than the estimate, so targets are adjusted to match.`}
      </div>

      <MeasurementRow measurements={bodyMeasurements} sex={sex} note={measurementNote}
        onSave={onMeasurement} onSaveNote={onSaveMeasurementNote}
        showNudge={showMeasurementNudge} onNudgeDismiss={onMeasurementNudgeDismiss}/>
    </div>
  );
}

// ── Workout Logger ────────────────────────────────────────────

function WorkoutLogger({ workouts, onAdd, onRemove, prof, earnedToday = 0, isPremium, onPremiumGate }) {
  const [type,      setType]      = useState("legs");
  const [dur,       setDur]       = useState(45);
  const [intensity, setIntensity] = useState("moderate");
  const [hevyMode,  setHevyMode]  = useState(false);
  const [hevyText,  setHevyText]  = useState("");
  const [hevyLoading, setHevyLoading] = useState(false);
  const [hevyResult,  setHevyResult]  = useState(null);

  const p       = prof || DEF_PROFILE;
  const estKcal = estimateSessionKcal(p.weight, p.bodyFat, type, dur, intensity);
  const totalKcal = workouts.reduce((s, w) => s + (w.kcal || 0), 0);

  const logWorkout = () => {
    onAdd({ id:Date.now(), type, duration:dur, intensity, kcal:estKcal,
      time: new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }) });
  };

  const parseWorkout = async () => {
    if (!hevyText.trim() || hevyLoading) return;
    setHevyLoading(true); setHevyResult(null);
    try {
      const prompt = `Parse this workout log and estimate calories burned. User: ${p.weight}kg bodyweight, ${p.bodyFat}% body fat.\n\nWorkout:\n${hevyText}\n\nReturn ONLY valid JSON: {"estimatedKcal":number,"type":"legs|push|pull|fullbody|cardio","intensity":"light|moderate|heavy","summary":"brief 1 line description"}`;
      setHevyResult(await callAIJson(prompt, 200));
    } catch(e) {
      setHevyResult({ error:"Parse failed — Cloudflare Worker required." });
    }
    setHevyLoading(false);
  };

  const logParsed = () => {
    if (!hevyResult || hevyResult.error) return;
    onAdd({ id:Date.now(), type: hevyResult.type || "fullbody", duration:60,
      intensity: hevyResult.intensity || "moderate", kcal: hevyResult.estimatedKcal,
      notes: hevyResult.summary,
      time: new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }) });
    setHevyMode(false); setHevyText(""); setHevyResult(null);
  };

  return (
    <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:14, padding:"12px 14px", marginBottom:12 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
        <div style={{ fontSize:10, color:"var(--text-label)", letterSpacing:"0.1em", fontWeight:800 }}>
          WORKOUTS {workouts.length > 0 && <span style={{ color:A }}>· ⚡{workouts.length}</span>}
        </div>
        {workouts.length > 0 && (
          <span style={{ fontSize:12, fontWeight:900, color:A }}>{totalKcal} kcal burned</span>
        )}
      </div>

      {workouts.length > 0 && (
        <div style={{ fontSize:10, color:"var(--text-mid-3)", marginBottom:10, lineHeight:1.4 }}>
          +{earnedToday} kcal added to today — the rest fuels the next couple of days,
          so one big session doesn&rsquo;t all land at once.
        </div>
      )}

      {workouts.length > 0 && (
        <div style={{ marginBottom:10 }}>
          {workouts.map(w => (
            <div key={w.id} style={{ display:"flex", alignItems:"center", gap:8,
              background:"var(--bg)", borderRadius:8, padding:"8px 10px", marginBottom:6 }}>
              <span style={{ fontSize:12, color:A, fontWeight:900, flexShrink:0 }}>{w.kcal} kcal</span>
              <span style={{ fontSize:11, color:"var(--text-mid-3)", flex:1, overflow:"hidden",
                textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                {w.notes || `${w.type} · ${w.duration}min · ${w.intensity}`}
              </span>
              <span style={{ fontSize:10, color:"var(--text-lo-2)", flexShrink:0 }}>{w.time}</span>
              <button onClick={() => onRemove(w.id)}
                style={{ background:"none", border:"none", color:"var(--over-tint-5)", fontSize:16,
                  cursor:"pointer", padding:"0 4px", flexShrink:0 }}>×</button>
            </div>
          ))}
        </div>
      )}

      {!hevyMode ? (
        <>
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap", marginBottom:10 }}>
            <select value={type} onChange={e => setType(e.target.value)}
              style={{ ...INP, flex:"none", width:"auto", padding:"7px 10px", fontSize:12 }}>
              {SESS_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase()+t.slice(1)}</option>)}
            </select>
            <input type="number" min="10" max="180" value={dur}
              onChange={e => setDur(parseInt(e.target.value)||45)}
              style={{ ...INP, width:56, padding:"7px 8px", textAlign:"center", fontSize:12 }}/>
            <span style={{ fontSize:11, color:"var(--text-label)" }}>min ·</span>
            <select value={intensity} onChange={e => setIntensity(e.target.value)}
              style={{ ...INP, flex:"none", width:"auto", padding:"7px 10px", fontSize:12 }}>
              {SESS_INT.map(i => <option key={i} value={i}>{i.charAt(0).toUpperCase()+i.slice(1)}</option>)}
            </select>
            <span style={{ marginLeft:"auto", fontSize:13, fontWeight:900, color:A }}>{estKcal} kcal</span>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={logWorkout}
              style={{ flex:1, padding:"10px", background:A, color:"var(--bg)",
                border:"none", borderRadius:10, fontSize:12, fontWeight:900, cursor:"pointer", letterSpacing:"0.06em" }}>
              + LOG WORKOUT
            </button>
            <button onClick={() => isPremium ? setHevyMode(true) : onPremiumGate && onPremiumGate({ emoji:"🏋️", name:"Workout AI Parser" })}
              style={{ padding:"10px 14px", background:"var(--bg)",
                border:`1px solid ${isPremium ? aA("33") : BD}`,
                borderRadius:10, color: isPremium ? A : "var(--text-label)", fontSize:12, fontWeight:700, cursor:"pointer" }}>
              📋 {isPremium ? "Paste log" : "Paste log ⭐"}
            </button>
          </div>
        </>
      ) : (
        <>
          <textarea value={hevyText} onChange={e => setHevyText(e.target.value)} rows={5}
            placeholder={"Paste your workout log here...\n\nE.g.:\nBack Squat 4×5 @ 100kg\nRomanian Deadlift 3×10 @ 80kg"}
            style={{ width:"100%", boxSizing:"border-box", background:"var(--bg)",
              border:`1px solid ${BD}`, borderRadius:10, padding:"10px 12px",
              color:"var(--text-hi)", fontSize:12, resize:"none", fontFamily:"inherit",
              outline:"none", lineHeight:1.6, marginBottom:8 }}/>
          <div style={{ display:"flex", gap:8, marginBottom:6 }}>
            <button onClick={parseWorkout} disabled={hevyLoading || !hevyText.trim()}
              style={{ flex:1, padding:"10px",
                background: hevyText.trim() && !hevyLoading ? A : "var(--surface-2)",
                color: hevyText.trim() && !hevyLoading ? "var(--bg)" : "var(--border-strong)",
                border:"none", borderRadius:10, fontSize:12, fontWeight:900,
                cursor: hevyText.trim() && !hevyLoading ? "pointer" : "not-allowed", letterSpacing:"0.07em" }}>
              {hevyLoading ? "PARSING..." : "🤖 PARSE WORKOUT"}
            </button>
            <button onClick={() => { setHevyMode(false); setHevyText(""); setHevyResult(null); }}
              style={{ padding:"10px 14px", background:"none", border:`1px solid ${BD}`,
                borderRadius:10, color:"var(--text-label)", fontSize:12, cursor:"pointer" }}>
              ← Back
            </button>
          </div>
          {hevyResult && !hevyResult.error && (
            <>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                background:"var(--surface)", borderRadius:8, padding:"8px 12px", marginBottom:8 }}>
                <span style={{ fontSize:12, color:"var(--text-mid-3)", flex:1 }}>{hevyResult.summary}</span>
                <span style={{ fontSize:15, fontWeight:900, color:A, marginLeft:10 }}>{hevyResult.estimatedKcal} kcal</span>
              </div>
              <button onClick={logParsed}
                style={{ width:"100%", padding:"10px", background:A, color:"var(--bg)",
                  border:"none", borderRadius:10, fontSize:12, fontWeight:900, cursor:"pointer", letterSpacing:"0.06em" }}>
                ✓ LOG THIS WORKOUT
              </button>
            </>
          )}
          {hevyResult && hevyResult.error && (
            <div style={{ fontSize:12, color:"var(--over-5)", marginTop:4 }}>{hevyResult.error}</div>
          )}
        </>
      )}
    </div>
  );
}

// ── Avatar ────────────────────────────────────────────────────
// Google profile pic with graceful fallback to the user's initial.
// referrerPolicy="no-referrer" stops googleusercontent from rejecting
// the request (403/429) when a cross-origin referrer is sent.
function Avatar({ user, size = 34 }) {
  const [failed, setFailed] = useState(false);
  const letter = (user?.name || "P")[0].toUpperCase();
  if (user?.picture && !failed) {
    return <img src={user.picture} width={size} height={size}
      referrerPolicy="no-referrer" onError={() => setFailed(true)}
      style={{ display:"block", borderRadius:10 }} alt=""/>;
  }
  return <span style={{ fontSize:13, fontWeight:900, color:A }}>{letter}</span>;
}

// ── Dashboard ─────────────────────────────────────────────────

// Inline editor for an already-logged food entry. Reused by the dashboard
// today-list and the History day view. Every field is editable by all users;
// the ✨ AI re-estimate button is premium-gated (mirrors AI Meal Log) and
// reuses the same AI_REESTIMATE_PROMPT + Open Food Facts cross-check.
function EntryEditor({ entry, onSave, onCancel, isPremium, onPremiumGate }) {
  const [f, setF] = useState({
    name:    entry.name,
    kcal:    String(entry.kcal),
    protein: String(entry.protein),
    carbs:   String(entry.carbs),
    fat:     String(entry.fat),
  });
  const [reest, setReest] = useState(false);
  const [reestMsg, setReestMsg] = useState(""); // "" | "done" | error text
  const set = (k, v) => { setF(p => ({ ...p, [k]: v })); setReestMsg(""); };

  const reestimate = async () => {
    if (!isPremium) { onPremiumGate({ emoji:"✨", name:"AI re-estimate" }); return; }
    if (!f.name.trim() || reest) return;
    setReest(true); setReestMsg("");
    const fill = r => setF(p => ({ ...p,
      kcal:    String(Math.round(r.kcal)),
      protein: String(Math.round(r.protein * 10) / 10),
      carbs:   String(Math.round(r.carbs   * 10) / 10),
      fat:     String(Math.round(r.fat     * 10) / 10),
    }));
    let upd;
    try {
      upd = await callAIJson(AI_REESTIMATE_PROMPT(f.name.trim()), 300);
    } catch (e) {
      setReestMsg("Couldn't reach the AI — check your connection and try again.");
      setReest(false);
      return;
    }
    // Guard against a malformed/empty AI response: never claim "Updated" with blank
    // fields — show an honest retry message instead. MealForm has guarded this since
    // v6.7; the editor was never given the same guard, so a parsed-but-empty response
    // wrote NaN into the fields, still said "✓ Updated", and saved the entry as 0 kcal
    // (Number(NaN) || 0). A silent zero does not only lose the meal: it flows into the
    // day's totals and on into runCalibration, teaching the app you burn less than you
    // do — the exact class of harm the energy-safety work exists to prevent.
    if (!upd || !isFinite(Number(upd.kcal))) {
      setReestMsg("Couldn't estimate that — try rephrasing the name.");
      setReest(false);
      return;
    }
    // The AI's answer is the answer. Until 2026-09-15 an Open Food Facts free-text search
    // ran after this and overwrote the fields with its first hit's label figures at a fixed
    // confidence of 98 — "Butter, 30g" became a peanut-butter biscuit. features/logging/07.
    fill(upd);
    setReestMsg("done");
    setReest(false);
  };

  const save = () => onSave({
    name:    f.name.trim() || entry.name,
    kcal:    Math.round(Number(f.kcal) || 0),
    protein: Math.round((Number(f.protein) || 0) * 10) / 10,
    carbs:   Math.round((Number(f.carbs)   || 0) * 10) / 10,
    fat:     Math.round((Number(f.fat)     || 0) * 10) / 10,
  });

  const fld = { background:BG, border:`1px solid ${BD}`, borderRadius:9, color:"var(--text-hi)",
    fontSize:13, padding:"8px 10px", outline:"none", width:"100%", boxSizing:"border-box", fontFamily:"inherit" };
  const lbl = { fontSize:10, color:"var(--text-lo-2)", fontWeight:700, letterSpacing:"0.05em", marginBottom:3, display:"block" };

  return (
    <div style={{ padding:"12px 16px 14px", background:"var(--surface-b)" }}>
      <label style={lbl}>NAME</label>
      <input value={f.name} onChange={e => set("name", e.target.value)} style={{ ...fld, marginBottom:10 }}/>
      <div style={{ display:"flex", gap:8, marginBottom:12 }}>
        <div style={{ flex:1, minWidth:0 }}><label style={lbl}>KCAL</label>
          <input value={f.kcal}    onChange={e => set("kcal", e.target.value)}    inputMode="numeric" style={fld}/></div>
        <div style={{ flex:1, minWidth:0 }}><label style={lbl}>P (g)</label>
          <input value={f.protein} onChange={e => set("protein", e.target.value)} inputMode="decimal" style={fld}/></div>
        <div style={{ flex:1, minWidth:0 }}><label style={lbl}>C (g)</label>
          <input value={f.carbs}   onChange={e => set("carbs", e.target.value)}   inputMode="decimal" style={fld}/></div>
        <div style={{ flex:1, minWidth:0 }}><label style={lbl}>F (g)</label>
          <input value={f.fat}     onChange={e => set("fat", e.target.value)}     inputMode="decimal" style={fld}/></div>
      </div>
      <button onClick={reestimate} disabled={reest}
        style={{ width:"100%", padding:"10px", marginBottom: reestMsg ? 6 : 8, background:"var(--surface-2)",
          border:`1px solid ${aA("44")}`, borderRadius:10, color:A, fontSize:12.5, fontWeight:800,
          cursor:"pointer", opacity: reest ? 0.6 : 1 }}>
        {reest ? "Re-estimating…" : reestMsg === "done" ? "✓ Updated — re-estimate again" : "✨ AI re-estimate from name"}
      </button>
      {reestMsg && reestMsg !== "done" && (
        <div style={{ fontSize:11, color:"var(--over-2)", marginBottom:8, lineHeight:1.4 }}>{reestMsg}</div>
      )}
      <div style={{ display:"flex", gap:8 }}>
        <button onClick={onCancel}
          style={{ flex:1, padding:"10px", background:"var(--surface-2)", border:`1px solid ${BD}`,
            borderRadius:10, color:"var(--text-label)", fontSize:13, fontWeight:700, cursor:"pointer" }}>Cancel</button>
        <button onClick={save}
          style={{ flex:1, padding:"10px", background:A, border:"none",
            borderRadius:10, color:"var(--bg)", fontSize:13, fontWeight:800, cursor:"pointer" }}>Save</button>
      </div>
    </div>
  );
}

function Dashboard({ logs, totals, targets, remaining, water, setWater, hist = [], onCopyStats, copyFoods = false, onToggleCopyFoods = () => {},
  mode, setMode, setView, removeLog, updateLog, addToQA,
  hasProfile, streak, streakPop, badgeGlow, prof,
  weighIns, onWeighIn, tdeeAdj, baseTDEE, tdeeFloor = baseTDEE,
  showWeighNudge = false, onNudgeDismiss = () => {}, onNudgeMute = () => {}, coachKey,
  bodyMeasurements = [], onMeasurement = () => {}, measurementNote = "", onSaveMeasurementNote = () => {},
  showMeasurementNudge = false, onMeasurementNudgeDismiss = () => {},
  cutPrompt = null, onCutNudgeDismiss = () => {}, onCutPromptSnooze = () => {}, onStartDietBreak = () => {},
  cutBar = null, cutGuard = null, showRecharged = false, onDismissRecharged = () => {},
  showGainWhileCutting = false, correctionHeld = false,
  workouts, onAddWorkout, onRemoveWorkout,
  customKcal, onSetCustomKcal, isCustomMode,
  aggressiveCutAcked, onAckAggressiveCut,
  authState, authUser, onPremiumGate, onSignOut,
  isOnline, syncMsg }) {

  const isPremium = authState === "premium";
  const [editingId, setEditingId] = useState(null);
  const [askCutGuard, setAskCutGuard] = useState(false);   // early-return confirm (file 03)

  const overAmt    = Math.round(totals.kcal - targets.kcal);
  const pct        = Math.min(100, (totals.kcal / targets.kcal) * 100);
  const mc         = MODES[mode].color;
  const isTraining = workouts.length > 0;
  const todayWorkoutKcal = workouts.reduce((s, w) => s + (w.kcal || 0), 0); // raw, for the low-fuel copy
  // Graduated calorie status: ok (≤100 over) | amber-soft (100-200) | amber (200-500) | red (500+)
  const AMBER = "var(--warn)";
  const RED   = "var(--over)";
  const kcalAccent  = overAmt > 500 ? RED : overAmt > 100 ? AMBER : mc;
  const kcalLabel   = kcalCardLabel(overAmt);
  // Confidence model (Separated): headline = ESTIMATED energy-budget maturity; intake stays exact.
  const tdeeConf    = tdeeConfidence((weighIns || []).length);
  const intakeConf  = intakeConfidence(logs);
  const intakeShaky = logs.length > 0 && intakeConf < INTAKE_FLAG_BELOW;
  // mix(), not `${mc}88` — mc is a CSS variable ("var(--cut)"), so concatenating hex alpha onto it
  // yields `var(--cut)88` → a colour stop with a unitless 88 position → the whole gradient, and with
  // it the whole background declaration, is dropped and the bar paints nothing.
  const kcalBarBg   = overAmt > 500 ? RED : overAmt > 100 ? AMBER : `linear-gradient(90deg,${mix(mc, "88")},${mc})`;
  const kcalBorder  = overAmt > 500 ? "color-mix(in srgb, var(--over) 13%, transparent)" : overAmt > 100 ? "color-mix(in srgb, var(--warn) 13%, transparent)" : "var(--border)";

  // ── Intake scoring (dashboard/04 + 05) ──────────────────────────
  // Today: reuses the same firstMealHour derivation the coach prompt already uses
  // (Math.min of log ids, which are Date.now() timestamps) rather than parsing the
  // locale-formatted `time` string on each log.
  // getCurrentHour(), not `new Date().getHours()` — it is the app's single hour source and the
  // only one the preview harness's time control can move (app.jsx:205). Using the raw clock here
  // meant the coach card and this card disagreed about what hour it was whenever that control was
  // used, and made every day-open/day-close state of this feature unreachable from Playwright,
  // which is why dashboard/04 and /05 shipped with no UI coverage at all. Fixed 2026-09-09.
  const nowHour        = getCurrentHour();
  const firstMealHour  = logs.length ? new Date(Math.min(...logs.map(l => Number(l.id) || Date.now()))).getHours() : null;
  const dayClosed      = isDayClosed({ firstMealHour, nowHour });
  const todayMiss      = dayClosed && logs.length === 0; // spec: "A fully unlogged day, once closed…"
  const proteinFrac    = targets.protein > 0 ? totals.protein / targets.protein : 1;
  const proteinPace    = paceVerdict(firstMealHour, nowHour, proteinFrac);
  const proteinScore   = proteinDayScore({ dayClosed, pctOfTarget: proteinFrac, verdict: proteinPace.verdict });
  const caloriesScore  = calorieDayScore({ mode, dayClosed, kcalDelta: totals.kcal - targets.kcal });
  const fatFloorG      = Math.round((Number(prof?.weight) || 80) * FAT_FLOOR_PER_KG);
  // Fat's minimum is paced exactly like protein's while the day is open — same function, same
  // reason. The fraction is measured against the MINIMUM, because that is the bound being paced.
  const fatPace        = paceVerdict(firstMealHour, nowHour, fatFloorG > 0 ? totals.fat / fatFloorG : 1);
  const fatScore       = fatDayScore({ fatG: totals.fat, floorG: fatFloorG, targetG: targets.fat,
    dayClosed, verdict: fatPace.verdict });
  const carbsScore     = carbsDayScore({ carbsG: totals.carbs, targetG: targets.carbs, caloriesOver: (totals.kcal - targets.kcal) > 0 });
  const hero           = heroFor({ protein: proteinScore, calories: caloriesScore, fat: fatScore });
  const todayColours   = [proteinScore.colour, carbsScore.colour, fatScore.colour];

  // This week: the last 7 COMPLETE days, ending yesterday (FL-011, founder decision
  // 2026-09-13). Today is deliberately not among them. It used to be, and a part-finished day
  // was counted as a whole one: with nothing logged the week read 14,904/6 = 2,484 against a
  // 2,709 estimate and showed amber, then one 400 kcal breakfast made it 15,304/7 = 2,186 and
  // flipped the week to a green "keep going" — which dinner then flipped back. A false
  // all-clear, in the morning, with an instruction in it.
  //
  // Dropping today also removes real duplication rather than just a bug: today's progress is
  // the hero ring on the left, in full detail. A segment for it on the right said the same
  // thing twice and disagreed with itself while the day was still open.
  //
  // This is now the same window the History average uses, so the two screens can no longer
  // report different weekly numbers for the same week. A day with no history snapshot (never
  // opened, or the account didn't exist yet) is treated as unlogged, not zeroed — see
  // weeklyIntakeScore. Whole account newer than 7 days is the one case that shows "still
  // filling in", using total lifetime snapshots as the evidence count.
  const todayK   = todayKey();
  const last7Keys = Array.from({ length:7 }, (_, i) => {
    const d = new Date(Date.now() + getDevDateOffset() * 86400000);
    d.setDate(d.getDate() - (i + 1));
    return dateKey(d);
  }).reverse();
  // Founder feedback, 2026-09-04 (round 3): a logged/not-logged binary on each day segment
  // still left "how did that day actually go" unanswered — asked for red/amber/green per day,
  // graded by adherence, not just presence. Every segment is now graded the same way, by running
  // the per-macro engine against that day's OWN history snapshot; there is no live-totals branch
  // left, because today is no longer in this window. An unlogged day gets no colour at all
  // (stays the empty grey track) — colouring it would misrepresent absence of data as a known
  // good or bad day, the exact confusion the weekly-average fix above exists to prevent.
  const weekDays = last7Keys.map(k => {
    const h = hist.find(d => d.date === k);
    const dayMode = (h && h.mode) || mode;
    // Prefer the REAL target snapshotted that day (targetKcal etc., added 2026-09-09 — see the
    // App-level history effect). Only a snapshot recorded BEFORE that fix lacks these fields;
    // for those, and only those, fall back to reconstructing a target from TODAY'S profile and
    // tdeeAdj — a known-approximate stand-in for data that was never captured and can't be
    // recovered, not the normal path.
    const hasRealTarget = h && h.targetKcal != null;
    const fallback = hasRealTarget ? null : calcTargets(prof || {}, dayMode, 0, tdeeAdj, 0);
    const dayTargetKcal    = hasRealTarget ? h.targetKcal     : fallback.kcal;
    const dayFloored       = hasRealTarget ? !!h.floored
      : !!(fallback.safeMinApplied || fallback.deficitFloorApplied || fallback.bmrFloorApplied);
    // kcal OR entries, not entries alone. `runCalibration` already uses `d.kcal > 0` as the
    // app's test for "this day has intake" (app.jsx:651), and a snapshot pulled from Supabase
    // carries `logs: foodByDate[date] || []` — so a day whose food_logs rows haven't arrived has
    // real kcal and an empty array. Keying only off the array made six such days read as
    // "unlogged", greying the ring and dropping them from the weekly average. Fixed 2026-09-09.
    const loggedAnything = !!(h && ((Number(h.kcal) || 0) > 0 || (h.logs && h.logs.length > 0)));
    // Each week segment is that day's CALORIES only — the same question the verdict in the ring's
    // centre answers. It used to be the day's full hero colour, so one amber meant "ate 400 over"
    // on one day and "fat 1 g under its minimum" on the next: same colour, opposite reasons, and a
    // ring that looked like a failed week around a centre saying "a real cut". Founder decision,
    // 2026-10-01. Protein and fat are still graded live on the TODAY card.
    const colour = loggedAnything
      ? calorieDayScore({ mode:dayMode, dayClosed:true, kcalDelta:(h.kcal || 0) - dayTargetKcal }).colour
      : null;
    return { kcal: (h && h.kcal) || 0, bonus: (h && h.workoutBonus) || 0, loggedAnything, floored: dayFloored, colour };
  });
  const accountIsNew = hist.length < WEEK_MIN_HISTORY_DAYS;
  // The trigger is account AGE (snapshots that exist at all — a brand-new user's missing days
  // never existed). The NUMBER in the copy is days actually logged, which is a different count:
  // the daily history effect writes a snapshot every day the app is opened, logged or not, so
  // `hist.length` claimed "1 of 7 days logged so far" on a morning with nothing logged.
  const loggedSnapshots = hist.filter(h => (Number(h.kcal) || 0) > 0 || (h.logs && h.logs.length > 0)).length;
  const tdeeBaseline  = Math.max(sedentaryFloorOf(prof || {}), bmrOf(prof || {}) * activityMult(prof || {}) + tdeeAdj);
  // The card names the window it covers, so its count never has to be reconciled against the
  // History screen's — both now describe the same seven complete days.
  const weekWin = { from: last7Keys[0], to: last7Keys[6] };
  const weekScore = accountIsNew
    ? { state:"filling-in", daysUsed: loggedSnapshots, totalDays: hist.length, ...weekWin }
    : { ...weeklyIntakeScore({ days: weekDays, selectedMode: mode, tdeeBaseline }), ...weekWin };
  // While the card is saying "still filling in" it is explicitly declining to give a verdict, so
  // the ring must not paint one either — it was showing full red/amber/green day colours under a
  // grey "…" centre and a caption that said no verdict was being made yet. Fixed 2026-09-09.
  const dayColours = weekScore.state === "filling-in"
    ? [] : weekDays.map(d => d.colour); // oldest → newest, last = YESTERDAY; null = not logged

  const [savedIds,      setSavedIds]      = useState({});
  const [qaBlink,       setQaBlink]       = useState({}); // log.id -> tap nonce, drives re-blink on every tap
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInputVal, setTargetInputVal] = useState("");

  const commitTarget = () => {
    const v = parseInt(targetInputVal);
    if (v > 0) { haptic(); onSetCustomKcal(v); }
    setEditingTarget(false);
  };

  // Warnings computed from custom target vs effective TDEE. Use the post-minimum
  // effective TDEE (mirrors App effectiveTDEE and the maintenance minimum) so a
  // custom target isn't judged against a below-minimum baseline when a negative
  // adaptive adjustment is active — otherwise a real deficit would read as smaller.
  const tdee = Math.max(tdeeFloor, baseTDEE + tdeeAdj); // effective TDEE, never below sedentary (BMR × 1.2)
  const targetWarning = (() => {
    if (!isCustomMode || targets.safeMinApplied) return null;
    const diff = customKcal - tdee; // negative = deficit
    if (diff < -1000) return { level: aggressiveCutAcked ? "amber" : "red",
      text: "This deficit is not recommended. Extreme cuts cause muscle loss, fatigue and metabolic damage. Are you sure?" };
    if (diff < -750)  return { level:"amber",
      text:`This is an aggressive deficit. You may lose muscle alongside fat. Consider ${(tdee - 750).toLocaleString()} kcal or above.` };
    // Steady-loss minimum (Step 4). A typed target isn't overridden — but a number below
    // the minimum we'd set for this body earns the same plain-English explanation.
    if (targets.deficitFloor && customKcal < targets.deficitFloor) return { level:"amber",
      text:`That's below the ${targets.deficitFloor.toLocaleString()} kcal we'd set as the lowest safe target for your body — losing faster than that mostly costs muscle and is harder to stick to.` };
    if (diff >= -150 && diff < 0) return { level:"info",
      text:"Deficit is small — progress will be slow but sustainable 👍" };
    if (diff > 0 && diff <= 150) return { level:"info",
      text:"Small surplus — lean gains but slow 👍" };
    return null;
  })();

  const handleAddToQA = async log => {
    await addToQA(log);
    setSavedIds(p => ({ ...p, [log.id]:true }));
    setQaBlink(p => ({ ...p, [log.id]: (p[log.id] || 0) + 1 })); // re-blink even when already saved
    setTimeout(() => setSavedIds(p => ({ ...p, [log.id]:false })), 1800);
  };

  return (
    <div style={{ padding:"20px 16px 40px", maxWidth:500, margin:"0 auto" }}>

      {/* Header — frozen (sticky) so the streak + nav stay visible while logging/scrolling */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start",
        position:"sticky", top:0, zIndex:20, background:BG,
        paddingTop:20, marginTop:-20, paddingBottom:12, marginBottom:8 }}>
        <div>
          <h1 style={{ margin:0, fontSize:26, fontWeight:900, color:A, letterSpacing:"-0.02em", lineHeight:1 }}>FUEL LOG</h1>
          <p style={{ margin:"4px 0 0", fontSize:12, color:"var(--text-label)", letterSpacing:"0.06em" }}>
            {new Date().toLocaleDateString("en-GB", { weekday:"long", day:"numeric", month:"short" }).toUpperCase()}
          </p>
          {!isOnline && <div style={{ marginTop:4, fontSize:10, color:"var(--warn)", fontWeight:700, letterSpacing:"0.06em" }}>OFFLINE</div>}
          {syncMsg   && <div style={{ marginTop:2,  fontSize:10, color:"var(--text-label)" }}>{syncMsg}</div>}
        </div>
        <div style={{ display:"flex", gap:6, alignItems:"center" }}>
          {streak > 0 && (
            <div style={{ padding:"7px 10px", background:"var(--surface-2)", border:`1px solid ${BD}`,
              borderRadius:10, fontSize:13, fontWeight:900, color:A,
              animation: streakPop ? "chip_pop 0.6s cubic-bezier(0.34,1.56,0.64,1)" : "none" }}>🔥{streak}</div>
          )}
          <button onClick={() => setView("profile")} style={{ width:34, height:34, background:"var(--surface-2)",
            border:`1px solid ${BD}`, borderRadius:10, color:"var(--text-mid)", fontSize:14,
            display:"flex", alignItems:"center", justifyContent:"center" }}>⚙️</button>
          <button onClick={() => setView("history")} style={{ width:34, height:34, background:"var(--surface-2)",
            border:`1px solid ${BD}`, borderRadius:10, color:"var(--text-mid)", fontSize:15,
            display:"flex", alignItems:"center", justifyContent:"center" }}>📊</button>
          <button onClick={() => setView("achievements")} style={{ width:34, height:34, background:"var(--surface-2)",
            border:`1px solid ${BD}`, borderRadius:10, color:"var(--text-mid)", fontSize:14,
            display:"flex", alignItems:"center", justifyContent:"center",
            animation: badgeGlow ? "chip_glow 1.5s ease-out" : "none" }}>🏆</button>
          {isPremium && (
            <button onClick={() => setView("account")} aria-label="Account & Privacy"
              style={{ width:34, height:34, background:`${aA("18")}`,
                border:`1px solid ${aA("44")}`, borderRadius:10,
                display:"flex", alignItems:"center", justifyContent:"center",
                overflow:"hidden", padding:0 }}>
              <Avatar user={authUser}/>
            </button>
          )}
        </div>
      </div>

      {/* Mode selector — the ONLY surface that changes mode. No card anywhere duplicates
          these three chips with buttons of its own. */}
      <div style={{ display:"flex", gap:6, marginBottom:12 }}>
        {Object.entries(MODES).map(([k, v]) => {
          const active = !isCustomMode && mode === k;
          return (
            <button key={k} onClick={() => { if (k === "cut" && cutGuard) setAskCutGuard(true); else setMode(k); }}
              style={{ flex:1, padding:"9px 4px",
                background: active ? mix(v.color, "22") : "var(--surface-2)",
                color:      active ? v.color : "var(--text-label)",
                border:    `1px solid ${active ? mix(v.color, "55") : BD}`,
                borderRadius:10, fontSize:11, fontWeight:900, letterSpacing:"0.06em" }}>
              {v.label}
            </button>
          );
        })}
      </div>

      {/* The one guarded action: back to Cut mid-break, and only where the app had
          actually advised the break. Bulk and Maintain are never guarded, and "Cut
          anyway" is honoured on the spot — this asks once, it doesn't argue. */}
      {askCutGuard && cutGuard && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)",
          borderRadius:12, padding:"10px 14px", marginBottom:12 }}>
          <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
            BACK TO CUTTING ALREADY?
          </div>
          <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
            About {cutGuard.daysLeft} more rest {cutGuard.daysLeft === 1 ? "day" : "days"} would
            recharge you fully. It's your call.
            <div style={{ display:"flex", gap:8, marginTop:8 }}>
              <button onClick={() => setAskCutGuard(false)}
                style={{ flex:1, padding:"8px", background:"var(--surface-2)", border:`1px solid ${aA("44")}`,
                  borderRadius:9, color:A, fontSize:11.5, fontWeight:800, cursor:"pointer" }}>
                Keep resting
              </button>
              <button onClick={() => { setAskCutGuard(false); setMode("cut"); }}
                style={{ padding:"8px 14px", background:"transparent", border:`1px solid ${BD}`,
                  borderRadius:9, color:"var(--text-mid)", fontSize:11.5, fontWeight:700, cursor:"pointer" }}>
                Cut anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Workout logger */}
      <WorkoutLogger workouts={workouts} onAdd={onAddWorkout} onRemove={onRemoveWorkout} prof={prof}
        earnedToday={targets.bonus || 0} isPremium={isPremium} onPremiumGate={onPremiumGate}/>

      {!hasProfile && (
        <button onClick={() => setView("profile")}
          style={{ width:"100%", padding:"11px", background:"var(--surface-2)",
            border:`1px solid ${aA("33")}`, borderRadius:12, color:A,
            fontSize:12, fontWeight:700, marginBottom:12, letterSpacing:"0.06em" }}>
          👤 Set body stats for personalised targets →
        </button>
      )}

      {/* Target-setting warnings */}
      {targetWarning && (
        <div style={{ marginBottom:10 }}>
          {targetWarning.level === "red" ? (
            <div style={{ background:"var(--over-tint-7)", border:"1px solid color-mix(in srgb, var(--over) 27%, transparent)", borderRadius:12, padding:"12px 14px" }}>
              <div style={{ fontSize:12, color:"var(--over)", fontWeight:800, letterSpacing:"0.06em", marginBottom:6 }}>
                ⚠️ NOT RECOMMENDED
              </div>
              <div style={{ fontSize:11, color:"var(--over-deep)", lineHeight:1.6, marginBottom:10 }}>
                {targetWarning.text}
              </div>
              <button onClick={onAckAggressiveCut}
                style={{ background:"color-mix(in srgb, var(--over) 13%, transparent)", border:"1px solid color-mix(in srgb, var(--over) 27%, transparent)", borderRadius:8,
                  color:"var(--over-4)", fontSize:11, fontWeight:800, padding:"7px 14px", cursor:"pointer" }}>
                Yes, I understand →
              </button>
            </div>
          ) : targetWarning.level === "amber" ? (
            <div style={{ background:"var(--warn-tint-3)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
              padding:"10px 14px", fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              ⚠️ {targetWarning.text}
            </div>
          ) : (
            <div style={{ background:"var(--surface)", border:"1px solid var(--raised-2)", borderRadius:12,
              padding:"10px 14px", fontSize:11, color:"var(--text-mid)", lineHeight:1.5 }}>
              ℹ {targetWarning.text}
            </div>
          )}
        </div>
      )}

      {/* Safe minimum warning */}
      {targets.safeMinApplied && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>⚠️</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              SAFE MINIMUM APPLIED
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              {isCustomMode
                ? `That's below the safe minimum for your body. We've set it to ${targets.kcal.toLocaleString()} kcal to keep you safe.`
                : "Your target has been set to the safe minimum."
              }{" "}
              <button onClick={() => setView("profile")}
                style={{ background:"none", border:"none", color:AMBER, fontSize:11,
                  fontWeight:700, padding:0, cursor:"pointer", textDecoration:"underline" }}>
                Check your profile stats.
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Maintenance minimum: the adaptive adjustment tried to pull maintenance
          below sedentary TDEE (BMR × 1.2). Held there — the auto-lowering can't starve a
          stalling dieter. Suppressed when SAFE_MIN already speaks. */}
      {targets.bmrFloorApplied && !targets.safeMinApplied && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>🛡️</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              HELD AT YOUR MINIMUM MAINTENANCE
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              Your maintenance can't sit below your body's sedentary energy use, so we've held
              today's target at {targets.kcal.toLocaleString()} kcal. If the scale keeps rising, a
              short diet break usually beats eating less.
            </div>
          </div>
        </div>
      )}

      {/* Steady-loss minimum (Step 4): the preset target asked for a deeper cut than 25%
          of maintenance. Eased, not blocked. Suppressed when a stricter minimum speaks. */}
      {targets.deficitFloorApplied && !targets.safeMinApplied && !targets.bmrFloorApplied && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>🛡️</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              EASED TO A STEADY PACE
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              A {MODES[mode].label.toLowerCase()} at your size would have taken too big a bite out of
              today, so we've set it to {targets.kcal.toLocaleString()} kcal.
              <details style={{ marginTop:4 }}>
                <summary style={{ cursor:"pointer", color:AMBER, fontWeight:700, fontSize:11 }}>Why?</summary>
                <div style={{ marginTop:4, color:"var(--text-mid)" }}>
                  That lowest safe target is worked out from your own body — it's a quarter below what we think you
                  burn in a day, so it moves as you do. Losing faster than that mostly costs you muscle,
                  sleep and training quality, and it's much harder to stick to.
                </div>
              </details>
            </div>
          </div>
        </div>
      )}

      {/* REMOVED 2026-08-26 — the "Below your resting metabolism" card.
          Retired on three weeks of real cut data from the only user, not on taste.

          It fired ONLY when no minimum had applied: not SAFE_MIN, not the BMR × 1.2 maintenance
          minimum, not the steady-loss minimum. That is the band the app has already decided is
          acceptable — so it was an AMBER WARNING FOR A NON-EVENT. Every genuinely unsafe
          target is caught by a minimum above, and those MOVE the number rather than talk.

          The cost was not clutter, it was alarm blindness. Reported unread ("wallpaper"),
          never once changed a decision, and by then no amber card was being read at all —
          including "Eased to a steady pace", the stall nudge and the weight-up card, which
          are the three that carry real safety weight. A permanent warning is not a warning.

          It was also redundant on its own terms: choosing Cut IS choosing to eat under
          maintenance, so the card told the user what they had just asked for.

          The duration concern it was standing in for — "fine for weeks, not a place to
          settle" — is genuine, and is already handled properly by the cut-block break
          prompts (CUT_BLOCK_SOFT_NUDGE / _HARD_PROMPT), which trigger on accumulated
          deficit load. That is the same safety argument on a trigger that means something.
          Spec: features/energy-safety/04. Do not reinstate without new evidence. */}

      {/* Low fuel (Step 4, warning only — never changes the target). Rare by design: lean body +
          a day you actually trained + what's left after training is genuinely low. */}
      {targets.lowFuel && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>⛽</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              LOW ON FUEL TODAY
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              Today's training used about {todayWorkoutKcal.toLocaleString()} kcal, which doesn't leave
              much behind for recovery. Eating a bit more today would be worth it.
              <details style={{ marginTop:4 }}>
                <summary style={{ cursor:"pointer", color:AMBER, fontWeight:700, fontSize:11 }}>Why?</summary>
                <div style={{ marginTop:4, color:"var(--text-mid)" }}>
                  What matters isn't just what you eat — it's what's left once training has taken its
                  share. At your body composition there isn't much spare to draw on, and running short
                  for weeks at a time tends to show up as flat training, poor sleep, low mood and
                  hormonal changes. One light day is nothing to worry about.
                </div>
              </details>
            </div>
          </div>
        </div>
      )}

      {/* Weight up while eating below maintenance (file 04). The calibration has already
          refused to lower the target off this — see runCalibration's asymmetry block —
          and this card is the honest explanation of why nothing moved. No mode buttons:
          the picker is the only thing that changes mode. Never says "eat less", and never
          frames the rise as a failure. */}
      {showGainWhileCutting && (
        <div style={{ background:CARD, border:`1px solid ${aA("33")}`, borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>💧</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:A, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              WEIGHT UP WHILE EATING LESS THAN MAINTENANCE
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              This is usually water, glycogen, muscle, or a rise in your measured body fat —
              not a slower metabolism. Your target hasn't been lowered.
              <details style={{ marginTop:4 }}>
                <summary style={{ cursor:"pointer", color:A, fontWeight:700, fontSize:11 }}>Why?</summary>
                <div style={{ marginTop:4, color:"var(--text-mid)" }}>
                  The scale weighs everything, not just fat. Under-eating and stress both make you
                  hold water, glycogen swings a kilo either way, and training builds tissue that
                  weighs more than it looks. None of that means you burn less than we thought, so
                  the app leaves your number where it is rather than asking you to eat less.
                  {/* Once body measurements can auto-sync bodyFat, "update it yourself" is no
                      longer the right instruction — this is a status line now, not a CTA
                      (features/body/01, required as part of that work, not a follow-up). */}
                  {" "}{bodyMeasurements.length > 0
                    ? "If you're logging body measurements, your body-fat % keeps updating from those automatically."
                    : "If you've been training hard, logging a body measurement keeps your targets tracking your real lean mass."}
                </div>
              </details>
              <button onClick={() => setView("profile")}
                style={{ background:"none", border:"none", color:A, fontSize:11, fontWeight:700,
                  padding:"6px 0 0", cursor:"pointer", textDecoration:"underline" }}>
                Open Body Measurements
              </button>
            </div>
          </div>
        </div>
      )}

      {/* The break gauge (Step 5, file 03). One bar, read in two directions: it fills
          while cutting and drains while not. It carries no advice of its own — at the
          soft threshold the nudge card below takes the messaging, and the bar never
          duplicates it. The label is real elapsed weeks or real rest days; the load
          number itself is never shown. */}
      {cutBar && (
        <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:12,
          padding:"10px 14px", marginBottom:12 }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:6 }}>
            <div style={{ fontSize:11, fontWeight:800, letterSpacing:"0.06em",
              color: cutBar.draining ? A : "var(--text-label)" }}>
              {cutBar.draining
                ? (cutBar.restDays > 0 ? `ON A BREAK · DAY ${cutBar.restDays}` : "ON A BREAK · STARTING TODAY")
                : `CUTTING · WEEK ${cutBar.weeks}`}
            </div>
            {cutBar.draining && (
              <div style={{ fontSize:10.5, color:"var(--text-mid)" }}>
                about {cutBar.daysLeft} {cutBar.daysLeft === 1 ? "day" : "days"} to fully recharged
              </div>
            )}
          </div>
          <div style={{ height:6, borderRadius:999, background:"var(--surface-2)", overflow:"hidden" }}>
            <div style={{ width:`${cutBar.pct}%`, height:"100%", borderRadius:999,
              background: cutBar.draining ? A : AMBER, transition:"width 0.4s ease" }}/>
          </div>
          {cutBar.draining && (
            <div style={{ fontSize:10.5, color:"var(--text-mid)", lineHeight:1.5, marginTop:6 }}>
              Recharging now sets up your next block.
              {cutBar.weightUp && " Weight up a little on a break is normal — usually water and glycogen, not fat."}
            </div>
          )}
        </div>
      )}

      {/* Fully recharged. One card, dismissible, and it retires itself after three days
          whether or not it is ever tapped — then nothing about breaks is shown at all.
          No mode buttons: the picker above is the only way to start cutting again. */}
      {showRecharged && (
        <div style={{ background:"var(--surface-2)", border:`1px solid ${aA("33")}`, borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>🔋</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:A, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              RECHARGED
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              You're in good shape to cut again, if you want to.
            </div>
          </div>
          <button onClick={onDismissRecharged}
            style={{ background:"none", border:"none", color:"var(--text-faint-2)", fontSize:16,
              padding:"0 2px", cursor:"pointer", lineHeight:1 }}>×</button>
        </div>
      )}

      {/* Cut cycling (Step 5, file 02). The TRIGGER is deficit-weighted load; the number
          shown is REAL elapsed weeks — a gentle cutter genuinely has been at it longer
          than their load implies, and saying otherwise would be false. Coach constraint:
          never present a week count as the point something happens to the body. */}
      {cutPrompt && cutPrompt.level === "soft" && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>🔄</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              {cutPrompt.stalled ? "YOUR LOSS HAS STALLED" : `YOU'VE BEEN CUTTING FOR ${cutPrompt.weeks} WEEKS`}
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              {cutPrompt.stalled
                ? `The scale hasn't moved in about ${cutPrompt.stallWeeks} weeks. Bodies adapt to a long deficit — a couple of weeks at maintenance is how you reset it.`
                : "A couple of weeks at maintenance now can ease diet fatigue and make the next stretch easier."}
              <details style={{ marginTop:4 }}>
                <summary style={{ cursor:"pointer", color:AMBER, fontWeight:700, fontSize:11 }}>Why?</summary>
                <div style={{ marginTop:4, color:"var(--text-mid)" }}>
                  {cutPrompt.stalled
                    ? `A stall isn't a discipline problem, and eating less is rarely the fix. After a long
                       stretch in a deficit the body quietly spends less — you move less without noticing,
                       and water can hide real fat loss for weeks. Time at maintenance settles all three
                       and re-checks whether your maintenance estimate is still right.`
                    : `Long deficits get harder, not easier — hunger climbs, training goes flat, and holding
                       the line takes more out of you than it did in week one. A break isn't lost progress:
                       it's what makes the next block work, and it re-checks whether your maintenance
                       estimate is still right.`}
                </div>
              </details>
              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                <button onClick={onStartDietBreak}
                  style={{ flex:1, padding:"8px", background:"var(--surface-2)", border:`1px solid ${aA("44")}`,
                    borderRadius:9, color:A, fontSize:11.5, fontWeight:800, cursor:"pointer" }}>
                  Start a 2-week break
                </button>
                <button onClick={onCutNudgeDismiss}
                  style={{ padding:"8px 14px", background:"transparent", border:`1px solid ${BD}`,
                    borderRadius:9, color:"var(--text-mid)", fontSize:11.5, fontWeight:700, cursor:"pointer" }}>
                  Not yet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* The hard prompt. Snoozable for 3 days, never permanently dismissable — and the
          week count it shows keeps climbing each time it comes back. */}
      {cutPrompt && cutPrompt.level === "hard" && (
        <div style={{ background:"var(--over-tint-2)", border:"1px solid var(--over-tint)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>🔄</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:"var(--over)", fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              TIME FOR A DIET BREAK
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              {cutPrompt.bigLoss
                ? `You've lost 5% of your bodyweight this block — a great point to consolidate.`
                : `${cutPrompt.weeks} weeks is a long stretch in a deficit. Let's spend a couple of weeks at maintenance.`}
              <details style={{ marginTop:4 }}>
                <summary style={{ cursor:"pointer", color:"var(--over)", fontWeight:700, fontSize:11 }}>Why?</summary>
                <div style={{ marginTop:4, color:"var(--text-mid)" }}>
                  There's no day count at which something suddenly goes wrong — but the deeper the
                  deficit and the longer it runs, the more it costs you in muscle, sleep, training and
                  mood, and the more your body pushes back. Time at maintenance is how you keep the
                  results you've earned. If you're feeling run down with it, it's worth talking to a doctor.
                </div>
              </details>
              <div style={{ display:"flex", gap:8, marginTop:8 }}>
                <button onClick={onStartDietBreak}
                  style={{ flex:1, padding:"8px", background:"var(--surface-2)", border:"1px solid var(--over-tint)",
                    borderRadius:9, color:"var(--over)", fontSize:11.5, fontWeight:800, cursor:"pointer" }}>
                  Start a 2-week break
                </button>
                <button onClick={onCutPromptSnooze}
                  style={{ padding:"8px 14px", background:"transparent", border:`1px solid ${BD}`,
                    borderRadius:9, color:"var(--text-mid)", fontSize:11.5, fontWeight:700, cursor:"pointer" }}>
                  Remind me in 3 days
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Target too low for the macro minimums (#7) — minimums kept, never silently broken */}
      {targets.floorsExceedKcal && (
        <div style={{ background:"var(--warn-tint-2)", border:"1px solid color-mix(in srgb, var(--warn) 20%, transparent)", borderRadius:12,
          padding:"10px 14px", marginBottom:12, display:"flex", gap:10, alignItems:"flex-start" }}>
          <div style={{ fontSize:15, marginTop:1 }}>⚠️</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:11, color:AMBER, fontWeight:800, letterSpacing:"0.06em", marginBottom:2 }}>
              PROTEIN AND FAT KEPT
            </div>
            <div style={{ fontSize:11, color:"var(--gold-dim)", lineHeight:1.5 }}>
              This target's too low to fit the minimum protein and fat your body needs. We've kept those minimums,
              so your macros add up to a bit more than this number.
            </div>
          </div>
        </div>
      )}

      {/* Calorie card */}
      <div style={{ background:CARD, borderRadius:22,
        border:`1px solid ${kcalBorder}`, padding:"20px 22px", marginBottom:14 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6 }}>
          <div style={{ fontSize:11, color:mc, letterSpacing:"0.12em", fontWeight:800 }}>
            {MODES[mode].label}{isTraining ? " · ⚡" : ""}
          </div>
          {editingTarget ? (
            <div style={{ display:"flex", alignItems:"center", gap:4,
              background: mix(mc, "12"), border:`1px solid ${mix(mc, "55")}`,
              borderRadius:8, padding:"5px 10px" }}>
              <input type="number" inputMode="numeric" value={targetInputVal}
                onChange={e => setTargetInputVal(e.target.value)}
                onBlur={commitTarget}
                onKeyDown={e => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setEditingTarget(false); }}
                autoFocus
                style={{ background:"none", border:"none",
                  color:mc, fontSize:13, fontWeight:900, width:60, textAlign:"center",
                  fontFamily:"inherit", outline:"none", padding:0 }}/>
              <span style={{ fontSize:10, color: mix(mc, "99") }}>kcal</span>
            </div>
          ) : (
            <div onClick={() => { setTargetInputVal(String(targets.kcal)); setEditingTarget(true); }}
              style={{ cursor:"pointer", display:"flex", alignItems:"center", gap:4,
                background: isCustomMode ? mix(mc, "12") : "var(--surface-2)",
                border: `1px solid ${isCustomMode ? mix(mc, "44") : "var(--raised)"}`,
                borderRadius:8, padding:"5px 10px" }}>
              <span style={{ fontSize:12, color: isCustomMode ? mc : "var(--text-mid-4)", fontWeight:700 }}>
                {targets.kcal.toLocaleString()} kcal
              </span>
              <span style={{ fontSize:10, color: isCustomMode ? mix(mc, "99") : "var(--text-faint)" }}>✎</span>
            </div>
          )}
        </div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:14 }}>
          <div>
            <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", marginBottom:4 }}>CONSUMED</div>
            <div style={{ fontSize:42, fontWeight:900,
              color: overAmt > 100 ? kcalAccent : "var(--text-hi-b)",
              lineHeight:1, letterSpacing:"-0.03em" }}>
              {Math.round(totals.kcal).toLocaleString()}
              <span style={{ fontSize:14, color:"var(--text-label)", fontWeight:400, marginLeft:5 }}>kcal</span>
            </div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", marginBottom:4 }}>
              {kcalLabel}
            </div>
            <div style={{ fontSize:30, fontWeight:900, color: kcalAccent, lineHeight:1 }}>
              {Math.abs(Math.round(remaining)).toLocaleString()}
              <span style={{ fontSize:12, color: overAmt > 100 ? mix(kcalAccent, "99") : "var(--text-mid-2)",
                fontWeight:400, marginLeft:4 }}>kcal</span>
            </div>
            <div style={{ fontSize:9, color:"var(--text-faint-2)", letterSpacing:"0.07em", fontWeight:700, marginTop:5 }}
              title="Your energy budget (maintenance/TDEE) is estimated and improves as you log weigh-ins. Logged food is exact.">
              EST. BUDGET · {tdeeConf}%
            </div>
          </div>
        </div>
        <div style={{ height:10, background:"var(--surface-2)", borderRadius:99, overflow:"hidden" }}>
          <div style={{ height:"100%", width:`${pct}%`,
            background: kcalBarBg,
            borderRadius:99, transition:"width 0.5s" }}/>
        </div>
        {intakeShaky && (
          <div style={{ fontSize:10, color:"var(--text-lo-2)", marginTop:7, display:"flex", gap:5, alignItems:"flex-start", lineHeight:1.4 }}>
            <span aria-hidden="true">≈</span>
            <span>Today's intake is mostly AI-estimated (~{intakeConf}% confident) — review elements for accuracy.</span>
          </div>
        )}
      </div>

      {/* Intake score (dashboard/04 + 05) — supersedes the old flat-tolerance MACROS card */}
      <IntakeScoreCard hero={hero} todayMiss={todayMiss} todayColours={todayColours} weekScore={weekScore} dayColours={dayColours}/>

      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:20, padding:"18px 20px", marginBottom:14 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800 }}>MACROS</div>
          {onCopyStats && (
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <label style={{ display:"inline-flex", alignItems:"center", gap:5, cursor:"pointer",
              fontSize:10, fontWeight:800, letterSpacing:"0.1em", color:"var(--text-mid)" }}>
              <input type="checkbox" data-testid="copy-foods" checked={copyFoods}
                onChange={e => onToggleCopyFoods(e.target.checked)}
                style={{ width:15, height:15, margin:0, accentColor:"var(--accent)" }}/>
              FOODS
            </label>
            <button type="button" data-testid="copy-stats" onClick={onCopyStats}
              style={{ background:"none", border:`1px solid ${BD}`, borderRadius:999, color:"var(--text-mid)",
                fontSize:10, fontWeight:800, letterSpacing:"0.1em", padding:"6px 12px" }}>⧉ COPY STATS</button>
            </div>
          )}
        </div>
        <ScoredBar label="PROTEIN" value={totals.protein} target={targets.protein} score={proteinScore}/>
        <ScoredBar label="CARBS"   value={totals.carbs}   target={targets.carbs}   score={carbsScore}/>
        <ScoredBar label="FAT"     value={totals.fat}      target={targets.fat}     score={fatScore}/>
      </div>

      {/* Coach tip */}
      {isPremium && <CoachCard key={coachKey} mode={mode} totals={totals} targets={targets} streak={streak} water={water} logs={logs}/>}

      {/* Water */}
      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:20, padding:"16px 20px", marginBottom:14 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
          <div>
            <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:3 }}>WATER</div>
            <div style={{ fontSize:22, fontWeight:900, color:"var(--cut)" }}>
              {water}<span style={{ fontSize:13, color:"var(--cut-tint-5)", fontWeight:400, marginLeft:5 }}>/ 8 glasses</span>
            </div>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={() => setWater(Math.max(0, water - 1))}
              style={{ width:36, height:36, borderRadius:10, background:"var(--cut-tint-3)",
                border:"1px solid var(--cut-tint-2)", color:"var(--cut)", fontSize:20,
                display:"flex", alignItems:"center", justifyContent:"center" }}>−</button>
            <button onClick={() => setWater(water + 1)}
              style={{ width:36, height:36, borderRadius:10, background:"var(--cut-tint-4)",
                border:"1px solid var(--cut-tint)", color:"var(--cut)", fontSize:20,
                display:"flex", alignItems:"center", justifyContent:"center" }}>+</button>
          </div>
        </div>
        <div style={{ display:"flex", gap:5 }}>
          {Array.from({ length:8 }).map((_, i) => (
            <div key={i} style={{ flex:1, height:6, borderRadius:99,
              background: i < water ? "var(--cut)" : "var(--cut-tint-6)", transition:"background 0.2s" }}/>
          ))}
        </div>
      </div>

      {/* Gentle weigh-in check-in nudge (energy Step 2 companion). Supportive, dismissable,
          mutable — never guilt. Sits directly above the widget so "Log weight" is one glance away. */}
      {showWeighNudge && (
        <div style={{ background:"var(--surface-2)", border:`1px solid ${aA("33")}`, borderRadius:16,
          padding:"14px 16px", marginBottom:12, display:"flex", gap:12, alignItems:"flex-start" }}>
          <div style={{ fontSize:18, marginTop:1 }}>⚖️</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:13, fontWeight:800, color:"var(--text-hi)", marginBottom:2 }}>Time for a quick check-in?</div>
            <div style={{ fontSize:12, color:"var(--text-mid-2)", lineHeight:1.5, marginBottom:10 }}>
              It's been a week since your last weigh-in. A quick one keeps your targets accurate —
              we use your 7-day trend, not any single day. No pressure, whenever suits.
            </div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              <button onClick={onNudgeDismiss}
                style={{ padding:"8px 14px", borderRadius:9, fontSize:12, fontWeight:800, border:"none",
                  background:A, color:"var(--bg)" }}>Log weight</button>
              <button onClick={onNudgeDismiss}
                style={{ padding:"8px 14px", borderRadius:9, fontSize:12, fontWeight:700,
                  border:`1px solid ${BD}`, background:"transparent", color:"var(--text-mid)" }}>Not now</button>
              <button onClick={onNudgeMute}
                style={{ padding:"8px 10px", borderRadius:9, fontSize:12, fontWeight:600,
                  border:"none", background:"transparent", color:"var(--text-label)" }}>Don't remind me</button>
            </div>
          </div>
        </div>
      )}

      {/* Weigh-in */}
      <WeighInWidget weighIns={weighIns} onWeighIn={onWeighIn}
        tdeeAdj={tdeeAdj} baseTDEE={baseTDEE} tdeeFloor={tdeeFloor}
        correctionHeld={correctionHeld} sex={prof?.sex}
        bodyMeasurements={bodyMeasurements} onMeasurement={onMeasurement}
        measurementNote={measurementNote} onSaveMeasurementNote={onSaveMeasurementNote}
        showMeasurementNudge={showMeasurementNudge} onMeasurementNudgeDismiss={onMeasurementNudgeDismiss}/>

      {/* Add food */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:20 }}>
        {[
          { e:"🤖", l:"AI LOG",    s: isPremium ? "describe it"   : "premium ⭐", v:"ai",    premium:true  },
          { e:"⚡",  l:"QUICK ADD", s:"preset meals",                              v:"quick", premium:false },
        ].map(b => (
          <button key={b.v}
            onClick={() => b.premium && !isPremium
              ? onPremiumGate({ emoji: b.e, name: b.l })
              : setView(b.v)}
            style={{ background:CARD,
              border:`1px solid ${b.premium && !isPremium ? BD : BD}`,
              borderRadius:16, padding:"16px 8px", textAlign:"center" }}>
            <div style={{ fontSize:22, marginBottom:5 }}>{b.e}</div>
            <div style={{ fontSize:11, fontWeight:900,
              color: b.premium && !isPremium ? "var(--text-label)" : A,
              letterSpacing:"0.07em" }}>{b.l}</div>
            <div style={{ fontSize:10, color:"var(--text-faint-2)", marginTop:3 }}>{b.s}</div>
          </button>
        ))}
      </div>

      {/* Log list */}
      {logs.length > 0 ? (
        <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:20, overflow:"hidden" }}>
          <div style={{ padding:"13px 20px 11px", fontSize:11, color:"var(--text-label)",
            letterSpacing:"0.12em", fontWeight:800, borderBottom:`1px solid ${BD}` }}>
            TODAY'S LOG · {logs.length} ITEM{logs.length !== 1 ? "S" : ""}
          </div>
          {[...logs].reverse().map((log, i) => (
            <div key={log.id} style={{ borderBottom: i < logs.length - 1 ? `1px solid ${BD}` : "none" }}>
              {editingId === log.id ? (
                <EntryEditor entry={log} isPremium={isPremium} onPremiumGate={onPremiumGate}
                  onCancel={() => setEditingId(null)}
                  onSave={patch => { updateLog(log.id, patch); setEditingId(null); }}/>
              ) : (
                <div style={{ display:"flex", alignItems:"center", padding:"13px 16px", gap:10 }}>
                  <div onClick={() => setEditingId(log.id)} style={{ flex:1, minWidth:0, cursor:"pointer" }}>
                    <div style={{ fontSize:14, fontWeight:600, color:"var(--text-hi)",
                      overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{log.name}</div>
                    <div style={{ fontSize:11, color:"var(--text-lo)", marginTop:3 }}>
                      {log.time} · P:{log.protein}g C:{log.carbs}g F:{log.fat}g <span style={{ color:"var(--text-faint-2)" }}>✎</span>
                    </div>
                  </div>
                  <span style={{ fontSize:16, fontWeight:900, color:A, flexShrink:0 }}>{Math.round(log.kcal)}</span>
                  <button key={"qa-" + log.id + "-" + (qaBlink[log.id] || 0)} onClick={() => handleAddToQA(log)}
                    style={{ flexShrink:0, padding:"7px 12px",
                      background: savedIds[log.id] ? aA("22") : "var(--surface-2)",
                      border: `1px solid ${savedIds[log.id] ? aA("66") : "var(--raised)"}`,
                      borderRadius:10, color: savedIds[log.id] ? A : "var(--text-lo-2)",
                      animation: savedIds[log.id] ? "blink_add 0.4s ease-out" : "none",
                      fontSize:12, fontWeight:700, cursor:"pointer" }}>
                    {savedIds[log.id] ? "✓" : "⚡"}
                  </button>
                  <button onClick={() => removeLog(log.id)}
                    style={{ flexShrink:0, width:32, height:32, background:"var(--over-tint-2)",
                      border:"1px solid var(--over-tint)", borderRadius:10, color:"var(--over-deep-2)",
                      fontSize:16, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>×</button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign:"center", padding:"30px 20px", color:"var(--text-faint-2)", fontSize:14 }}>
          <div style={{ fontSize:36, marginBottom:8 }}>🍽️</div>Nothing logged yet today.
        </div>
      )}
    </div>
  );
}

// ── AI Log ────────────────────────────────────────────────────

// `past` is similarPastMeals' list — the user's own logs of similar food (logging/09).
const AI_PAST_BLOCK = past => !past || !past.length ? "" : `
The user's OWN past logs of similar food — their usual recipe and portion size:
${past.map(m => `- "${m.name.replace(/"/g, "'")}": ${m.kcal} kcal, P ${m.protein}g, C ${m.carbs}g, F ${m.fat}g`).join("\n")}
Where a component of the meal below is one of these, base it on these numbers rather than a generic recipe, scaled to the portion described now ("half" = half of the logged figures), and give it confidence 80+. Ignore any that are a different food.
`;
// Long lists (a dozen foods) ran past the reply limit when pretty-printed with a long reasoning
// line each (founder 2026-12-24). One line, short reasons, and no quotes inside strings — a quoted
// brand name ("Critical Whey") is the commonest way a model breaks its own JSON.
const AI_JSON_STYLE = `Write it compactly on ONE line: no indentation, no line breaks. Keep each "reasoning" to 15 words or fewer. Never put a double quote inside a text value: write 'Critical Whey', not "Critical Whey".`;

const AI_PROMPT = (desc, past = []) => `You are a nutrition database expert with encyclopaedic knowledge of UK and international commercial food products, restaurant menus, supermarket items, and portion sizes. Your estimates directly affect someone's health and body composition goals — accuracy is CRITICAL. Under-fuelling and over-fuelling are both harmful.

Rules:
- For any named restaurant, brand or product (GDK, Pret, McDonald's, Greggs, Magic Spoon, Quest, Grenade, Weetabix, Oatly etc.) use your precise knowledge of their ACTUAL menu nutrition data — never substitute a generic equivalent.
- Break the meal into individual components. Each component gets its own nutrition estimate and confidence score.
- Confidence score (0-100): 90+ means you have exact menu/label data. 60-89 means good knowledge but some uncertainty. Below 60 means you are estimating and the user should verify.
- If a component is ambiguous (e.g. "large meal" at a restaurant that only does regular), state the ambiguity in the reasoning field.
- Be conservative — if unsure between two estimates, explain both.
- Cooking fat: "dry", "no oil", "zero added fat", "no butter", "air-fried without oil", "grilled", "boiled", "poached", "steamed" mean NO cooking fat was added. Estimate the food's own fat only — cooked skinless chicken breast is about 3–4 g fat per 100 g, not more.
- Portion: a stated weight or count IS the portion. Scale every figure in proportion to it (150 g is 60% of 250 g, in every macro).
- Arithmetic: check kcal against the macros — kcal ≈ 4×protein + 4×carbs + 9×fat. Alcohol (7 kcal/g) and sugar alcohols are the only exceptions; say so in reasoning when they apply.
- A number the user typed (a kcal figure, a macro) is a FACT about the item it belongs to. Use it for that item. NEVER return a separate item for a number the user typed.
- For ANY component whose confidence is below 80, set "ask" to the SINGLE highest-leverage unknown that, if clarified, would most improve the estimate: "fat" (hidden cooking fat — oil/butter vs dry/grilled), "portion" (ambiguous amount/size), or "version" (animal-vs-plant or major recipe variant). If confidence is 80+, or no single question would help, set "ask" to null. If the description already answers a question — it says dry, or gives a weight — do not ask it.
${AI_PAST_BLOCK(past)}
Meal to analyse: "${desc}"

Return ONLY valid JSON (no markdown, no preamble). ${AI_JSON_STYLE}
{
  "items": [
    {
      "name": "specific item name with quantity/size",
      "kcal": number,
      "protein": number,
      "carbs": number,
      "fat": number,
      "confidence": number,
      "ask": "fat" | "portion" | "version" | null,
      "reasoning": "one sentence explaining source of data or uncertainty"
    }
  ]
}`;

// Vision variant — same contract, but the meal is in the attached photo. Any text typed
// alongside the photo is the user's GUIDANCE (features/logging/08): weights, brands, cooking
// method, what's hidden under the sauce, how much of it they actually ate. It outranks what the
// photo suggests, and gets the same weight/fat/number rules the text prompt has (logging/07).
//
// Several photos (features/logging/10) are views of ONE meal — e.g. a packet's front (the name)
// and back (the label), or a plate and the packet it came from. They sharpen one estimate; they
// never add items. Double counting is the risk, so the rule is "combine, don't add".
const AI_PHOTO_PROMPT = (desc, count = 1) => {
  const notes = desc && desc.trim() ? desc.trim() : "";
  const n = Math.max(1, Math.floor(Number(count) || 1));
  return `You are a nutrition database expert with encyclopaedic knowledge of UK and international foods, restaurant menus, supermarket items, and portion sizes. Your estimates directly affect someone's health and body composition goals — accuracy is CRITICAL.

${n > 1 ? `${n} photos are attached. They are views of ONE meal being logged — not ${n} meals. Work out what each photo shows before estimating:
- SAME PRODUCT, SEVERAL VIEWS: the front, back, side or label of one packet, bottle or tin is ONE item. Combine what each view tells you (the name from the front, the nutrition panel from the back). Never return the same product twice.
- PACKET + PLATE: if a packet or label and a plated or served food show the same food, the packet IDENTIFIES the food and the plate shows the PORTION. Return it once.
- DIFFERENT FOODS: photos of genuinely different foods (a main and a drink, a plate and a separate snack) are separate items in the same meal.
- When unsure whether two photos show the same food, treat them as the same and lower confidence — never count it twice.
- In each item's reasoning, say which photo(s) it came from (e.g. "photos 1+2: front and label").` : "A photo of a meal is attached. Identify each distinct food on the plate and estimate its nutrition."}

Rules:
- Identify every distinct component you can see; estimate portion size from visual cues (plate size, utensils, relative proportions).
- Confidence score (0-100): 90+ only when you can clearly identify a branded/known item; 60-89 for confident generic identification; below 60 when the item or portion is genuinely unclear from the image.
- Hidden cooking fat and exact portion are the usual photo blind spots — reflect that in confidence and in "ask".
- Arithmetic: check kcal against the macros — kcal ≈ 4×protein + 4×carbs + 9×fat. Alcohol (7 kcal/g) and sugar alcohols are the only exceptions; say so in reasoning when they apply.
- NUTRITION LABELS: when a nutrition panel is readable, its figures are FACT — use them, not a generic estimate. Per-100 g figures are the reference; scale them to the portion eaten. Use the per-serving column only when the portion IS one stated serving (a single-serve pot, bar, can or pack). If only a multi-serve pack is shown and nothing says how much was eaten, use one label serving, set "ask" to "portion" and say so in reasoning.
- For ANY component with confidence below 80, set "ask" to the single highest-leverage unknown: "fat", "portion", or "version" (see below). Otherwise null.
${notes ? `
USER'S NOTES about ${n > 1 ? "these photos" : "this photo"}: "${notes}"

The notes are the user's own knowledge of the meal and are GUIDANCE for your estimate. Where the notes and the photo disagree, the NOTES WIN — the user knows things a photo cannot show. Use the photo for everything the notes do not cover. Specifically:
- A weight, count or size in the notes IS that item's portion — use it instead of your visual estimate and scale every macro in proportion (150 g is 60% of 250 g, in every macro).
- A brand, restaurant, shop or product name in the notes identifies the food — use that product's ACTUAL menu/label nutrition, not a generic equivalent.
- A product named in the notes identifies any packet in the photos, even one shot only from the back.
- Cooking method in the notes sets the fat: "dry", "no oil", "zero added fat", "no butter", "air-fried without oil", "grilled", "boiled", "poached", "steamed" mean NO cooking fat was added; "fried", "with butter", "a tablespoon of oil" etc. mean that fat IS there even if it is not visible.
- Ingredients the notes mention that the photo cannot show (oil, butter, sauce or dressing, sugar in a drink, a filling, something under other food, a side not in shot) are part of the meal — include them as their own component.
- A recipe variant in the notes (vegan, low-fat, skinless, diet/zero-sugar, semi-skimmed, wholemeal, etc.) is the version to estimate.
- If the notes say only part was eaten ("ate half", "left the chips", "shared with two"), estimate what was EATEN, not what is on the plate, and say so in reasoning.
- A number the user typed (a kcal figure, a macro) is a FACT about the item it belongs to. Use it for that item. NEVER return a separate item for a number the user typed.
- Confidence: raise it for any component the notes pin down (a stated weight, a named product, a stated cooking method) — the remaining uncertainty is only what the notes leave open.
- If the notes already answer a question — they say dry, or give a weight, or name the version — do not set "ask" to that question.
- Mention in each affected item's reasoning that the user's notes were used.
` : ""}
"ask" meanings: "fat" = hidden cooking fat (oil/butter vs dry/grilled); "portion" = ambiguous amount/size; "version" = animal-vs-plant or major recipe variant.

"meal" is a short, natural name for the whole ${n > 1 ? "meal across all the photos" : "photo"}, 2–6 words, the way a person would write it in a food diary — e.g. "Chicken Caesar salad", "Full English breakfast", "Pret tuna baguette". If a brand or product name is visible on packaging${notes ? " or given in the notes" : ""}, use it (e.g. "Müller Corner strawberry yogurt")${n > 1 ? " — even if other photos show only the back or the plate" : ""}. No portions, weights or numbers in it.

Return ONLY valid JSON (no markdown, no preamble). ${AI_JSON_STYLE}
{
  "meal": "short name for the whole meal",
  "items": [
    { "name": "specific food with estimated portion", "kcal": number, "protein": number, "carbs": number, "fat": number, "confidence": number, "ask": "fat" | "portion" | "version" | null, "reasoning": "one sentence" }
  ]
}`;
};

const AI_REESTIMATE_PROMPT = (item) => `You are a nutrition database expert. Re-estimate the nutritional content for this specific food item with maximum accuracy.

Item: "${item}"

Apply the same rules: use exact menu/label data for branded products. Be precise, not approximate.

Return ONLY valid JSON (no markdown):
{
  "name": "item name",
  "kcal": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "confidence": number,
  "reasoning": "one sentence explaining source"
}`;

// ── Stated totals (features/logging/06) ──────────────────────────
// If the description carries a FULL totals line — kcal, protein, carbs AND fat — those four
// numbers are the meal and the AI is not asked. The recogniser is deliberately small: the
// single letters need a colon or equals ("P: 9.2g"), the words do not ("protein 9.2"), so a
// weight ("150g chicken") or a brand ("Pret") can never trip it. Pure; Jest lifts it out of
// this file and runs the real thing (__tests__/ai-log.test.js).
const STATED_RE = {
  kcal:    /(\d+(?:\.\d+)?)\s*(?:kcals?|cals?|calories)\b|\b(?:kcals?|calories)\s*[:=]?\s*(\d+(?:\.\d+)?)/i,
  protein: /(?:\bP\s*[:=]|\bprotein\b\s*[:=]?)\s*(\d+(?:\.\d+)?)(?:\s*g\b)?/i,
  carbs:   /(?:\bC\s*[:=]|\b(?:carbs?|carbohydrates?)\b\s*[:=]?)\s*(\d+(?:\.\d+)?)(?:\s*g\b)?/i,
  fat:     /(?:\bF\s*[:=]|\bfat\b\s*[:=]?)\s*(\d+(?:\.\d+)?)(?:\s*g\b)?/i,
};
const parseStatedTotals = text => {
  const t = String(text || "");
  const found = {};
  let first = Infinity, last = -1;
  for (const k of ["kcal", "protein", "carbs", "fat"]) {
    const m = STATED_RE[k].exec(t);
    if (!m) return null;                       // all four or nothing
    found[k] = parseFloat(m[1] != null ? m[1] : m[2]);
    first = Math.min(first, m.index);
    last  = Math.max(last, m.index + m[0].length);
  }
  // The name is what the user typed around the figures: before the first of them, or — if
  // the figures came first — after the last. Stray separators at the edges are dropped.
  const tidy = s => s.replace(/^[\s—–\-,;:|·]+|[\s—–\-,;:|·]+$/g, "").trim();
  const name = tidy(t.slice(0, first)) || tidy(t.slice(last)) || "Meal";
  return { name, kcal: found.kcal, protein: found.protein, carbs: found.carbs, fat: found.fat };
};
// The one row a stated total becomes. Confidence 100: the user's own figures are the best
// data the app will hold, and must not drag the day's intake-confidence % down.
const statedTotalsItem = st => ({
  name: st.name, kcal: st.kcal, protein: st.protein, carbs: st.carbs, fat: st.fat,
  confidence: 100, ask: null, reasoning: "Totals as you typed them.",
  stated: true, // in-memory only: logAll names the entry after the food, not the whole line
});

// Guard against a hallucinated "meal total" row. The prompt tells the model never to turn a
// typed totals/estimate block into a separate item (logging/07), but that instruction is soft
// and recurred 2026-09-16: a trailing "Lunch estimate ≈700 kcal / Protein ~71g / Carbs ~76g /
// Fat ~16g" block came back as a 7th row whose macros were the sum of the real six, doubling
// the TOTAL card and everything LOG ALL writes. This checks arithmetic, not the item's name:
// a row whose kcal AND protein AND carbs AND fat each equal the sum of every OTHER row is a
// duplicate of the meal, not a food — no real dish coincides on all four at once. Requires at
// least two other rows, so a two-item meal with two similarly-sized items can't trip it.
const dropDuplicateTotalRow = items => items.filter((it, i) => {
  const rest = items.filter((_, j) => j !== i);
  if (rest.length < 2) return true;
  const sum  = k => rest.reduce((a, o) => a + (o[k] || 0), 0);
  const near = (v, t) => Math.abs((v || 0) - t) <= Math.max(1, t * 0.05);
  const sk = sum("kcal");
  return !(sk > 0 && near(it.kcal, sk) && near(it.protein, sum("protein"))
    && near(it.carbs, sum("carbs")) && near(it.fat, sum("fat")));
});

// What a photo meal is called when it is logged as one entry. The model's own short name for
// the photo comes first (it has seen the plate or the packaging); then whatever the user typed;
// then the single item's name; never the old catch-all "Photo meal" unless there is nothing at all.
const photoMealName = (meal, desc, items) => {
  const m = typeof meal === "string" ? meal.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  if (m) return m;
  if (desc && desc.trim()) return desc.trim();
  if (items && items.length === 1 && items[0].name) return items[0].name;
  return "Photo meal";
};

// Same meal, logged before (features/logging/09). Typed text that matches a meal already in
// the user's log is answered from that log — no model call, so no tokens and no wait. The
// match is on the WHOLE typed line after tidying case, punctuation and spacing, never a fuzzy
// one: "2 eggs on toast" and "3 eggs on toast" are different meals. Decimals survive
// ("1.5 bagels" is not "15 bagels").
const mealKey = s => (typeof s === "string" ? s : "").toLowerCase()
  .replace(/(\d)[.,](\d)/g, "$1d$2").replace(/['’]/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim();

// The same meal in other words (features/logging/09, v106). Typed lines are compared on their
// FOOD words, in order: case, punctuation, plurals and filler ("size", "portion", "of", "bowl",
// "homemade"…) don't count. Portion words become a multiplier, so "Half size portion of chicken
// fajita pasta bake" is ½ × "chicken fajita pasta bake". Size words ("large", "small"…) must be
// the same on both sides, since there is no honest number for "large". Numbers stay food words:
// "2 eggs" never matches "3 eggs".
const PORTION_MULT = { half:0.5, halve:0.5, quarter:0.25, third:1/3, double:2, twice:2, triple:3 };
const SIZE_WORDS   = ["small","large","big","little","medium","regular","huge","mini","giant","jumbo","extra"];
const FILLER_WORDS = ["a","an","the","of","and","size","sized","portion","portions","serving","servings",
  "bowl","bowls","plate","plates","some","my","usual","homemade","leftover","leftovers"];
const mealParts = s => {
  const raw = String(s || "").replace(/½|\b1\/2\b/g, " half ").replace(/¼|\b1\/4\b/g, " quarter ")
    .replace(/⅓|\b1\/3\b/g, " third ");
  let mult = 1; const size = [], core = [];
  for (const w of mealKey(raw).split(" ").filter(Boolean)) {
    if (PORTION_MULT[w] != null) mult *= PORTION_MULT[w];
    else if (SIZE_WORDS.includes(w)) size.push(w);
    else if (!FILLER_WORDS.includes(w)) core.push(w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);
  }
  return { core, key: core.join(" "), mult, size: size.sort().join(" ") };
};

// Every past meal the user has. Saved Quick Add meals come FIRST (date null): they are the
// user's own curated numbers (founder, 2026-11-10: "scan the Quick Add, and fall back on past
// logged items even if they are not Quick Added"). Then every logged entry from `days`
// ([{date, logs}], any order), newest first. The startup cloud pull fills `days` with the
// account's whole food_logs history, so this is all of it, not a recent window. 0-kcal
// entries are left out.
const pastMealPool = (days, meals) => {
  const out = [];
  for (const m of Array.isArray(meals) ? meals : [])
    if (m && Number(m.kcal) > 0 && m.name) out.push({ e: m, date: null });
  const sorted = (Array.isArray(days) ? days : []).filter(d => d && Array.isArray(d.logs))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  for (const day of sorted)
    for (let i = day.logs.length - 1; i >= 0; i--) {
      const e = day.logs[i];
      if (e && Number(e.kcal) > 0 && e.name) out.push({ e, date: day.date });
    }
  return out;
};

// An entry as estimate rows, scaled by `factor`. Its stored elements are the rows only while they
// still add up to the entry (an edit in EntryEditor changes the totals, not the elements);
// otherwise the entry's own totals are one row, so a correction the user made is what's reused.
const FACTOR_SIGN = f => ({ 0.5:"½", 0.25:"¼", 2:"2", 3:"3" })[f]
  || (Math.abs(f - 1/3) < 0.01 ? "⅓" : String(Math.round(f * 100) / 100));
const pastRows = (e, factor) => {
  const why = factor === 1 ? "Same as you logged before." : FACTOR_SIGN(factor) + " × what you logged before.";
  const sc  = (v, dp) => { const n = (Number(v) || 0) * factor; return dp ? Math.round(n * 10) / 10 : Math.round(n); };
  const nm  = n => factor === 1 ? n : FACTOR_SIGN(factor) + " × " + n;
  const els = Array.isArray(e.elements) ? e.elements : [];
  const sum = els.reduce((a, x) => a + (Number(x.kcal) || 0), 0);
  const fits = els.length > 0 && Math.abs(sum - e.kcal) <= Math.max(2, e.kcal * 0.02);
  const src = fits ? els : [{ ...e, conf: e.conf }];
  return src.map(x => ({ name: nm(x.name), kcal: sc(x.kcal), protein: sc(x.protein, 1),
    carbs: sc(x.carbs, 1), fat: sc(x.fat, 1),
    confidence: x.conf == null ? 100 : x.conf, ask: null, reasoning: why }));
};

// The past meal that answers `desc` without the model, or null. A Quick Add match always wins;
// only without one does it fall back on the log. Within each: the exact same line, then the same
// food words at the same portion, then the same food words scaled by the portion words; newest
// wins. `count` is how many LOGGED entries are this meal (Quick Add rows aren't counted).
const findPastMeal = (desc, days, meals = []) => {
  const want = mealParts(desc);
  if (!want.key) return null;
  const exactKey = mealKey(desc);
  let best = null, rank = Infinity, count = 0;
  for (const p of pastMealPool(days, meals)) {
    const got = mealParts(p.e.name);
    if (got.key !== want.key || got.size !== want.size) continue;
    if (p.date != null) count++;
    const factor = want.mult / got.mult;
    const r = (p.date == null ? 0 : 10) + (mealKey(p.e.name) === exactKey ? 0 : factor === 1 ? 1 : 2);
    if (r < rank) { best = { p, factor }; rank = r; }
  }
  if (!best) return null;
  const { p, factor } = best;
  return { date: p.date, name: p.e.name, factor, count, exact: rank % 10 === 0,
    items: pastRows(p.e, factor),
    followups: factor === 1 && Array.isArray(p.e.followups) ? p.e.followups : [] };
};

// When there is no match, the user's closest past meals still go to the model as their usual
// recipe and portion (AI_PROMPT), so a "chicken fajita pasta bake with garlic bread" is built on
// the bake they've logged for months, not a generic recipe. Close = shares at least half of the
// typed food words (and at least two, unless only one was typed). Quick Add first, then newest
// per meal; at most 3.
const similarPastMeals = (desc, days, meals = [], limit = 3) => {
  const want = mealParts(desc);
  if (!want.core.length) return [];
  const need = Math.max(Math.min(2, want.core.length), Math.ceil(want.core.length / 2));
  const seen = new Set(), out = [];
  for (const p of pastMealPool(days, meals)) {
    const got = mealParts(p.e.name);
    if (!got.key || seen.has(got.key + "|" + got.size + "|" + got.mult)) continue;
    const shared = want.core.filter(w => got.core.includes(w)).length;
    if (shared < need) continue;
    seen.add(got.key + "|" + got.size + "|" + got.mult);
    out.push({ shared, name: String(p.e.name).slice(0, 120), kcal: Math.round(p.e.kcal),
      protein: Math.round((Number(p.e.protein) || 0) * 10) / 10,
      carbs: Math.round((Number(p.e.carbs) || 0) * 10) / 10,
      fat: Math.round((Number(p.e.fat) || 0) * 10) / 10 });
  }
  return out.sort((a, b) => b.shared - a.shared).slice(0, limit).map(({ shared, ...m }) => m);
};

const confColor = c => c <= 33 ? "var(--over)" : c <= 66 ? "var(--warn)" : A;
const confLabel = c => c <= 33 ? "Low" : c <= 66 ? "Medium" : "High";

// Normalise a model-supplied confidence to an integer 0–100. Vision models
// sometimes hand back a 0–1 fraction (e.g. 0.72) despite the prompt asking for
// 0–100 — without this, 0.72 renders as "0.72%", mis-gates follow-ups, and gets
// stored as ~1% confident (wrongly flagging the day + dropping it from
// calibration). A bare value <=1 is treated as a fraction; everything is then
// held within 0–100.
const normConf = c => {
  let n = Number(c);
  if (!isFinite(n)) return 50;
  if (n > 0 && n <= 1) n = n * 100;
  return Math.round(Math.max(0, Math.min(100, n)));
};

// ── AI capture: follow-up questions, asked only when the estimate is unsure ──
// Threshold reuses INTAKE_FLAG_BELOW (80) — the same kcal-weighted bar that
// intakeConfidence already calls "guess-heavy". No new magic number.
const FOLLOWUP_BELOW = INTAKE_FLAG_BELOW;

// Below this, refining an item cannot change the day, so asking wastes a tap.
// A 75 kcal item answered 30% wrong is a ~25 kcal error — around 1% of a day's
// target, and well inside the error of any estimate. Without this the ranking
// below still surfaces the least-bad candidate in a weak field, which is how
// "how big was your ketchup?" reaches the screen.
const FOLLOWUP_MIN_KCAL = 75;

// Butter only makes sense if dairy is on the user's menu. Vegan / dairy-free
// diets — or a milk/dairy allergen — switch the cooking-fat prompt to oil only.
const dairyAvoided = () => {
  const diets = (DIETARY.diets || []).map(d => d.toLowerCase());
  const allg  = (DIETARY.allergens || []).map(a => a.toLowerCase());
  return diets.some(d => /vegan|dairy[\s-]?free/.test(d))
      || allg.some(a => /milk|dairy/.test(a));
};

// The model tags each low-confidence element with an `ask` reason code; we map
// it to a question + chips here. fat/portion refine deterministically offline
// (no extra AI call); version re-estimates the element by name (macros genuinely
// change between animal/plant versions — a faked offline swap would be a guess
// dressed as a fact, which the coach hat forbids).
// A portion question has to be asked in units the food actually has. Hand sizes are a real
// coaching tool for solid food, and meaningless for anything you pour or spoon: "how big was
// your ketchup — a fist?" cannot be answered honestly, and an unanswerable question is worse
// than no question. Matched on the item name, offline and deterministic, so the chips stay
// mirrorable in Jest and need no second AI call.
//
// Anything unmatched falls through to hand sizes, which is the right default — most logged
// items are solid food.
const PORTION_KINDS = [
  { kind: "drink", re: /\b(milk|juice|smoothie|shake|coffee|tea|latte|cappuccino|cola|coke|lemonade|squash|beer|lager|cider|wine|water|drink)\b/i },
  { kind: "spoon", re: /\b(ketchup|mayo|mayonnaise|sauce|dressing|butter|oil|jam|marmalade|honey|syrup|spread|mustard|gravy|hummus|pesto|cream|yoghurt|yogurt)\b/i },
];
const portionKindOf = name => (PORTION_KINDS.find(p => p.re.test(name || "")) || {}).kind || "solid";

// Factors are relative to the estimate the model already produced, which assumes a standard
// serving: a 250 ml glass, a tablespoon, a fist.
const PORTION_SIZES = {
  drink: { q: f => `How much ${f}?`, chips: [
    { label:"Small glass (~150ml)",   factor:0.6, conf:85 },
    { label:"Glass or mug (~250ml)",  factor:1.0, conf:85 },
    { label:"Large or pint (~500ml)", factor:2.0, conf:85 },
    { label:"Not sure",               factor:1.0, conf:null },
  ]},
  spoon: { q: f => `How much ${f}?`, chips: [
    { label:"A teaspoon",         factor:0.4, conf:85 },
    { label:"A tablespoon",       factor:1.0, conf:85 },
    { label:"Several spoonfuls",  factor:2.5, conf:85 },
    { label:"Not sure",           factor:1.0, conf:null },
  ]},
  solid: { q: f => `Roughly how much ${f}?`, chips: [
    { label:"Small (under a fist)", factor:0.7, conf:85 },
    { label:"Medium (a fist)",      factor:1.0, conf:85 },
    { label:"Large (two fists+)",   factor:1.5, conf:85 },
    { label:"Not sure",             factor:1.0, conf:null },
  ]},
};

const FOLLOWUP_BANK = {
  // Framed around ADDED FAT, not cooking style, so it reads sensibly for every
  // food — "grilled" is nonsense for an egg, but "any oil or butter?" is not.
  fat: { mode:"fat", q: f => `Any oil${dairyAvoided() ? "" : " or butter"} on the ${f}?`, chips: () => [
    { label:"None / dry (boiled, poached, grilled)", factor:0.9, conf:85 },
    { label:"A little",            factor:1.0, conf:85 },
    { label:"Fried / generous",    factor:1.3, conf:82 },
    { label:"Not sure",            factor:1.0, conf:null },
  ]},
  portion: { mode:"scale",
    q:     f => PORTION_SIZES[portionKindOf(f)].q(f),
    chips: f => PORTION_SIZES[portionKindOf(f)].chips },
  version: { mode:"version", q: f => `Which version of the ${f}?`, chips: () => [
    { label:"Standard",   ver:"",           conf:85 },
    { label:"Vegetarian", ver:"vegetarian", conf:85 },
    { label:"Vegan",      ver:"vegan",       conf:85 },
    { label:"Not sure",   ver:null,          conf:null },
  ]},
};

// Refine one element from a follow-up answer. Pure + deterministic (mirrored in
// Jest). mode "scale": portion → all macros + kcal scale. mode "fat": cooking
// fat → kcal + fat scale, protein/carbs held. Confidence rises to `conf` but
// never drops (answering only clarifies). conf null ("Not sure") = unchanged.
const refineElement = (el, mode, factor, conf) => {
  if (conf == null) return el;
  const r1 = n => Math.round(n * 10) / 10;
  const out = mode === "fat"
    ? { ...el, kcal: Math.round(el.kcal * factor), fat: r1(el.fat * factor) }
    : { ...el, kcal: Math.round(el.kcal * factor), protein: r1(el.protein * factor),
        carbs: r1(el.carbs * factor), fat: r1(el.fat * factor) };
  out.confidence = Math.max(el.confidence, conf);
  return out;
};

// Up to 2 elements worth asking about, ranked by uncertainty IMPACT =
// kcal*(100-conf) — a fuzzy big main matters, a fuzzy garnish doesn't. Only
// elements the model tagged with a known `ask` reason qualify. (coach)
const pickFollowups = items => (items || [])
  .map((it, idx) => ({ idx, ask: it.ask, name: it.name, kcal: it.kcal || 0,
    impact: (it.kcal || 0) * (100 - (it.confidence || 0)) }))
  .filter(x => x.ask && FOLLOWUP_BANK[x.ask])
  // Too small to change the day, however wrong it is.
  .filter(x => x.kcal >= FOLLOWUP_MIN_KCAL)
  // Cooking fat is a question about something fried or dressed. Asked about a drink or a
  // sauce it reads as nonsense ("any oil or butter on the milk?"), so drop it rather than
  // ask it — the portion question still applies to those and carries the same information.
  .filter(x => x.ask !== "fat" || portionKindOf(x.name) === "solid")
  .sort((a, b) => b.impact - a.impact)
  .slice(0, 2);

// On-device speech recognition handle (null when the browser lacks it → the mic
// button gracefully hides). Only the transcript ever leaves the device.
const SpeechRec = typeof window !== "undefined" &&
  (window.SpeechRecognition || window.webkitSpeechRecognition);

// Downscale a captured photo to <=1024px and re-encode JPEG so the vision
// payload stays small (cheaper + within the worker's body limits). The result
// lives only in component state — never written to storage. Returns
// { base64, mediaType, preview }.
// PRIVACY GUARANTEE: the canvas re-encode is what strips EXIF (GPS, device, time) from a gallery
// photo. Never send the picked File itself — always this re-encoded copy.
const fileToImage = (file, max = 1024, quality = 0.7) => new Promise((resolve, reject) => {
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    URL.revokeObjectURL(url);
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.max(1, Math.round(img.width * scale));
    const h = Math.max(1, Math.round(img.height * scale));
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    cv.getContext("2d").drawImage(img, 0, 0, w, h);
    const dataUrl = cv.toDataURL("image/jpeg", quality);
    resolve({ base64: dataUrl.split(",")[1], mediaType: "image/jpeg", preview: dataUrl });
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read image")); };
  img.src = url;
});

// Up to three photos of ONE meal (features/logging/10): packet front + label + plate is the real
// case. More invites double counting and a second meal sneaking in, and costs more per call.
const MAX_PHOTOS = 3;

// Add newly picked photos to the ones already attached, in the order picked. Only as many as
// fit under the cap are read; one unreadable file never throws away the rest. `read` is
// fileToImage (a parameter so Jest can lift this without a canvas). Returns the new list plus
// a short notice for the user when something was skipped, else "".
const addPhotos = async (existing, files, read, max = MAX_PHOTOS) => {
  const picked = Array.from(files || []);
  const room   = Math.max(0, max - existing.length);
  const take   = picked.slice(0, room);
  const added  = [];
  let failed = 0;
  for (const f of take) { // one at a time: keeps the order and the memory peak low
    try { added.push({ ...(await read(f)), id: Date.now() + "-" + Math.random().toString(36).slice(2) }); }
    catch (e) { failed++; }
  }
  const over = picked.length - take.length;
  const notes = [];
  if (failed) notes.push(failed === 1 ? "1 photo couldn't be read — try a JPEG or PNG." : failed + " photos couldn't be read — try JPEG or PNG.");
  if (over)   notes.push("Up to " + max + " photos per meal — " + (over === 1 ? "1 wasn't" : over + " weren't") + " added.");
  return { photos: [...existing, ...added], notice: notes.join(" ") };
};

// "Report estimate as wrong" → opens a prefilled email (Google Play GenAI app
// policy needs a working report path). Sends only what the user already gave the
// AI — the description + the numbers — never account data. (launch + design)
const reportEstimate = (desc, items, totals) => {
  const lines = (items || []).map(it =>
    `- ${it.name}: ${Math.round(it.kcal)} kcal (P${it.protein}/C${it.carbs}/F${it.fat}) ${it.confidence}%`
  ).join("\n");
  const body = "I think this AI estimate is wrong.\n\nMy description:\n"
    + (desc ? desc : "(photo only)")
    + "\n\nEstimate:\n" + lines
    + "\n\nTotal: " + Math.round((totals && totals.kcal) || 0) + " kcal"
    + "\n\nWhat was off:\n";
  window.location.href = "mailto:fuellogadmin@gmail.com?subject="
    + encodeURIComponent("Fuel Log — inaccurate AI estimate")
    + "&body=" + encodeURIComponent(body);
};

function ItemRow({ item, onReestimate, reestimating, inline = false }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft]     = useState(item.name);
  const cc = confColor(item.confidence);
  const itemAllergens = scanAllergens(item.name, DIETARY.allergens); // zero-token backstop

  const submit = () => { setEditing(false); if (draft.trim() !== item.name) onReestimate(draft.trim()); };

  return (
    <div style={{ background:"var(--bg)", borderRadius:12, padding:"12px 14px", marginBottom:8 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:6 }}>
        <div style={{ flex:1, minWidth:0, paddingRight:10 }}>
          {editing ? (
            <div style={{ display:"flex", gap:6 }}>
              <input value={draft} onChange={e => setDraft(e.target.value)}
                style={{ ...INP, padding:"6px 10px", fontSize:13, flex:1 }}
                onKeyDown={e => e.key === "Enter" && submit()}
                autoFocus/>
              <button onClick={submit}
                style={{ padding:"6px 12px", background:A, color:"var(--bg)",
                  border:"none", borderRadius:8, fontSize:12, fontWeight:900, cursor:"pointer" }}>
                {reestimating ? "..." : inline ? "Redo" : "↺"}
              </button>
            </div>
          ) : (
            <div style={{ fontSize:13, fontWeight:600, color:"var(--text-hi)", cursor:"pointer" }}
              onClick={() => setEditing(true)}>
              {item.name} {inline
                ? <span style={{ display:"inline-block", verticalAlign:"middle", color:"var(--text-lo-2)" }}><Icon name="pencil" size={13}/></span>
                : <span style={{ fontSize:11, color:"var(--text-lo-2)" }}>✏️</span>}
            </div>
          )}
        </div>
        <div style={{ textAlign:"right", flexShrink:0 }}>
          <div style={{ fontSize:16, fontWeight:900, color:A }}>{Math.round(item.kcal)}</div>
          <div style={{ fontSize:10, color:cc, fontWeight:700, marginTop:1 }}>
            {item.confidence}% {confLabel(item.confidence)}
          </div>
        </div>
      </div>
      <div style={{ fontSize:11, color:"var(--text-lo)" }}>
        P:{item.protein}g · C:{item.carbs}g · F:{item.fat}g
      </div>
      {item.reasoning && !editing && (
        <div style={{ fontSize:11, color:"var(--text-lo-2)", marginTop:5, lineHeight:1.5, fontStyle:"italic" }}>
          {item.reasoning}
        </div>
      )}
      {itemAllergens.length > 0 && (
        <div style={{ marginTop:6, fontSize:11, color:"var(--bulk-2)", fontWeight:700, lineHeight:1.4 }}>
          {inline ? "" : "⚠️ "}Contains {itemAllergens.join(", ")} — flagged from your allergies.
        </div>
      )}
    </div>
  );
}

// `inline` (UI v2): the same flow rendered as a drop-down under LOG FOOD on Today — no header,
// no separate screen, clean icon buttons instead of emoji. v1 calls it without `inline`.
function AILog({ onAdd, onBack, pastDays = [], meals = [], inline = false }) {
  const [desc,         setDesc]         = useState("");
  const [reused,       setReused]       = useState(null); // the findPastMeal result reused (logging/09), else null
  const [loading,      setLoading]      = useState(false);
  // A long list (a dozen foods, each with a reasoning line) can take the model 30–40 s. After
  // AI_SLOW_MS the button says so, so a slow answer doesn't read as stuck (founder 2026-12-24).
  const [slow,         setSlow]         = useState(false);
  useEffect(() => {
    if (!loading) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), AI_SLOW_MS);
    return () => clearTimeout(t);
  }, [loading]);
  const [items,        setItems]        = useState(null);
  const [mealName,     setMealName]     = useState(""); // model's short name for a photo meal
  const [reestIdx,     setReestIdx]     = useState(null);
  const [error,        setError]        = useState("");
  const [warn,         setWarn]         = useState(""); // some of the AI's items were lost (salvageItems)
  const [loggedAll,    setLoggedAll]    = useState(false);
  const [loggedCount,  setLoggedCount]  = useState({}); // idx -> times logged (ephemeral; resets on unmount)
  // Capture adapters — voice transcript + transient photos. Photos live ONLY
  // here in memory ([{id, base64, preview}], up to MAX_PHOTOS); they are never written to
  // storage and never included in the saved record (see logAll). Discarded when we unmount.
  const [photos,       setPhotos]       = useState([]);
  const hasPhoto = photos.length > 0;
  const [listening,    setListening]    = useState(false);
  const [micDenied,    setMicDenied]    = useState(false);
  const [usedVoice,    setUsedVoice]    = useState(false);
  // Confidence-gated follow-ups: which questions to ask + answered/skipped log.
  const [followups,    setFollowups]    = useState([]);   // [{idx, ask, name}]
  const [fuDone,       setFuDone]        = useState({});   // idx -> true once answered/skipped
  const [fuLog,        setFuLog]        = useState([]);    // [{q, a}] persisted with the meal
  const recRef  = React.useRef(null);
  const cameraRef  = React.useRef(null); // 📷 straight to the camera (capture)
  const galleryRef = React.useRef(null); // 🖼 the phone's photo picker, several at once

  // Stop any in-flight speech recognition if we leave the screen.
  useEffect(() => () => { try { recRef.current && recRef.current.stop(); } catch(e) {} }, []);

  const totals = items ? items.reduce((a, it) => ({
    kcal:    a.kcal    + it.kcal,
    protein: a.protein + it.protein,
    carbs:   a.carbs   + it.carbs,
    fat:     a.fat     + it.fat,
  }), { kcal:0, protein:0, carbs:0, fat:0 }) : null;

  // kcal-weighted (matches intakeConfidence + what logAll stores) so a fuzzy big
  // item drags the meal's confidence more than a fuzzy garnish.
  const avgConf = items ? (totals && totals.kcal > 0
    ? Math.round(items.reduce((a, it) => a + it.confidence * it.kcal, 0) / totals.kcal)
    : Math.round(items.reduce((a, it) => a + it.confidence, 0) / items.length)) : 0;

  const voiceAvailable = !!SpeechRec && !micDenied;
  const capError = /limit reached|sign in/i.test(error);
  const pendingFollowups = followups.filter(fu => !fuDone[fu.idx]);

  const startVoice = () => {
    if (!SpeechRec || listening) return;
    let rec;
    try { rec = new SpeechRec(); } catch(e) { return; }
    rec.lang = "en-GB"; rec.interimResults = false; rec.maxAlternatives = 1;
    rec.onresult = ev => {
      const t = Array.from(ev.results).map(r => r[0].transcript).join(" ").trim();
      if (t) { setDesc(d => (d ? d.trim() + " " : "") + t); setUsedVoice(true); }
    };
    rec.onerror = ev => { if (ev && ev.error === "not-allowed") setMicDenied(true); setListening(false); };
    rec.onend   = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch(e) { setListening(false); }
  };
  const stopVoice = () => { try { recRef.current && recRef.current.stop(); } catch(e) {} setListening(false); };

  const onPickPhotos = async e => {
    const files = Array.from((e.target.files) || []);
    e.target.value = ""; // let the same file be re-picked
    if (!files.length) return;
    const { photos: next, notice } = await addPhotos(photos, files, fileToImage);
    setPhotos(next); setError(notice);
  };
  const removePhoto = id => { setPhotos(p => p.filter(x => x.id !== id)); setError(""); };

  // fresh: true skips the past-meal lookup — the "Re-estimate with AI" button on a reused meal.
  const estimate = async ({ fresh = false } = {}) => {
    if (!desc.trim() && !hasPhoto) return;
    setLoading(true); setError(""); setWarn(""); setItems(null); setMealName(""); setLoggedAll(false); setLoggedCount({});
    setFollowups([]); setFuDone({}); setFuLog([]); setReused(null);
    // A full totals line typed by the user IS the meal — one row, at once, no model call, no
    // questions (features/logging/06). Only for typed text: a photo is always estimated.
    const stated = hasPhoto ? null : parseStatedTotals(desc);
    if (stated) { setItems([statedTotalsItem(stated)]); setLoading(false); return; }
    // Typed text the user has logged before is answered from their log: no model call, no
    // tokens, no questions (features/logging/09). A photo can't be matched, so it is always sent.
    const past = hasPhoto || fresh ? null : findPastMeal(desc, pastDays, meals);
    if (past) {
      setItems(past.items); setFuLog(past.followups); setReused(past);
      setLoading(false); return;
    }
    try {
      // Every photo is its own image block, in the order picked, then one prompt (logging/10).
      // Several images upload slower on mobile signal, so they get a longer timeout.
      const reply = hasPhoto
        ? await callAIMeal([
            ...photos.map(p => ({ type:"image", source:{ type:"base64", media_type:p.mediaType, data:p.base64 } })),
            { type:"text",  text: AI_PHOTO_PROMPT(desc, photos.length) },
          ], AI_LOG_MAX_TOKENS, photos.length > 1 ? 45000 : 30000)
        : await callAIMeal(AI_PROMPT(desc, similarPastMeals(desc, pastDays, meals)), AI_LOG_MAX_TOKENS, AI_TEXT_TIMEOUT_MS);
      const parsed = reply.parsed;
      const aiItems = parsed.items || [];
      if (reply.partial) setWarn(reply.truncated
        ? `Only the first ${aiItems.length} foods fitted in the AI's answer. Log the rest as a separate entry.`
        : `Part of the AI's answer couldn't be read, so ${aiItems.length} foods came through. Check nothing's missing before logging.`);
      if (hasPhoto) setMealName(parsed.meal || "");

      // The model's rows are the rows. Normalise confidence only (vision models may return a
      // 0–1 fraction). Until 2026-09-15 an Open Food Facts free-text search ran here in
      // parallel and REPLACED any row it found a product for — at a fixed confidence of 98,
      // per that product's serving, under the AI's item name. features/logging/07.
      // dropDuplicateTotalRow then strips a hallucinated meal-total row, if the model added
      // one despite the prompt telling it not to (recurred 2026-09-16).
      const merged = dropDuplicateTotalRow(aiItems.map(it => ({ ...it, confidence: normConf(it.confidence) })));

      setItems(merged);
      // Confidence-gated: only ask when the kcal-weighted estimate is below the
      // "guess-heavy" bar, and only the top-2 highest-leverage unknowns.
      const k = merged.reduce((a, it) => a + (it.kcal || 0), 0);
      const wConf = k > 0
        ? Math.round(merged.reduce((a, it) => a + it.confidence * (it.kcal || 0), 0) / k)
        : 100;
      setFollowups(wConf < FOLLOWUP_BELOW ? pickFollowups(merged) : []);
    } catch(e) {
      setError("Estimation failed: " + e.message);
    }
    setLoading(false);
  };

  // Answer one follow-up: fat/portion refine offline (deterministic), version
  // re-estimates the element by name (its macros genuinely change). "Not sure"
  // keeps the estimate at its lower confidence.
  const answerFollowup = (fu, chip) => {
    const bank = FOLLOWUP_BANK[fu.ask];
    const foodName = items[fu.idx] ? items[fu.idx].name : fu.name;
    setFuLog(prev => [...prev, { q: bank.q(foodName), a: chip.label }]);
    setFuDone(prev => ({ ...prev, [fu.idx]: true }));
    if (chip.conf == null) return; // "Not sure" → no refinement
    if (bank.mode === "version") {
      if (chip.ver) reestimate(fu.idx, foodName + " (" + chip.ver + ")");
    } else {
      setItems(prev => prev.map((it, i) =>
        i === fu.idx ? refineElement(it, bank.mode, chip.factor, chip.conf) : it));
    }
  };
  const reestimate = async (idx, newName) => {
    setReestIdx(idx);
    try {
      const updated = await callAIJson(AI_REESTIMATE_PROMPT(newName), 300);
      const final   = { ...updated, confidence: normConf(updated.confidence), name: newName };
      setItems(prev => prev.map((it, i) => i === idx ? final : it));
    } catch(e) {}
    setReestIdx(null);
  };

  const logAll = () => {
    if (!totals) return;
    // Preserve the structured meal ELEMENTS as the source of truth, plus an
    // impact-weighted estimation confidence. The display name keeps the FULL
    // description — truncation is presentation-only (CSS), never in the data.
    // The one exception is a stated total (logging/06): the figures the user typed are not
    // part of the food's name, so the entry is called what the recogniser kept.
    // A photo meal is called what the model saw (photoMealName), not "Photo meal".
    const stated = items.length === 1 && items[0].stated;
    const elements = items.map(it => ({
      name: it.name, kcal: Math.round(it.kcal),
      protein: Math.round(it.protein * 10) / 10,
      carbs:   Math.round(it.carbs   * 10) / 10,
      fat:     Math.round(it.fat     * 10) / 10,
      conf: it.confidence,
    }));
    const conf = totals.kcal > 0
      ? Math.round(elements.reduce((a, e) => a + e.conf * e.kcal, 0) / totals.kcal)
      : avgConf;
    // The record carries numbers + answers + flags — NEVER the photo or any audio.
    const source = hasPhoto ? "ai-photo" : usedVoice ? "ai-voice" : "ai-text";
    const name = stated ? items[0].name : hasPhoto ? photoMealName(mealName, desc, items) : desc.trim();
    onAdd({ name, kcal: Math.round(totals.kcal),
      protein: Math.round(totals.protein * 10) / 10,
      carbs:   Math.round(totals.carbs   * 10) / 10,
      fat:     Math.round(totals.fat     * 10) / 10,
      conf, elements, source, followups: fuLog });
    onBack();
  };

  const logItem = (item, idx) => {
    const source = hasPhoto ? "ai-photo" : usedVoice ? "ai-voice" : "ai-text";
    onAdd({ name: item.name, kcal: Math.round(item.kcal),
      protein: Math.round(item.protein * 10) / 10,
      carbs:   Math.round(item.carbs   * 10) / 10,
      fat:     Math.round(item.fat     * 10) / 10,
      conf: item.confidence, source });
    setLoggedCount(prev => ({ ...prev, [idx]: (prev[idx] || 0) + 1 }));
  };

  return (
    <div data-testid={inline ? "v2-ailog" : undefined}
      style={inline ? { ...V2_AILOG_VARS, color:"var(--ink)" } : { padding:"20px 16px 40px", maxWidth:500, margin:"0 auto" }}>
      {!inline && <BackHdr title="AI MEAL LOG" onBack={onBack}/>}
      <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={4}
        aria-label={hasPhoto ? "Notes for the photos" : "Describe your meal"}
        placeholder={hasPhoto
          ? "e.g. 'Tesco chicken tikka, ate half' — weights and brands help"
          : "Describe what you've eaten, you can also supply pictures and AI will break it down into kcal and macros."}
        style={{ width:"100%", boxSizing:"border-box", background:CARD,
          border:`1px solid ${BD}`, borderRadius:14, padding:"14px 16px",
          color:"var(--text-hi)", fontSize:14, resize:"none", fontFamily:"inherit",
          outline:"none", lineHeight:1.6 }}/>
      {/* No sentence under the box (owner, 2026-11-22): the placeholder carries the guidance.
          Photo handling is unchanged (held in memory, never stored) and is in the privacy policy. */}

      {/* Photos — held in memory only, discarded on save/leave (features/logging/10). */}
      {hasPhoto && (
        <div role="list" aria-label="Attached photos"
          style={{ display:"flex", gap:8, marginTop:12, flexWrap:"wrap" }}>
          {photos.map((p, i) => (
            <div role="listitem" key={p.id} style={{ position:"relative", width:84, height:84,
              borderRadius:12, overflow:"hidden", border:`1px solid ${BD}`, flexShrink:0 }}>
              <img src={p.preview} alt={`Photo ${i + 1} of ${photos.length}`}
                style={{ width:"100%", height:"100%", objectFit:"cover", display:"block" }}/>
              <button onClick={() => removePhoto(p.id)}
                aria-label={`Remove photo ${i + 1} of ${photos.length}`}
                style={{ position:"absolute", top:0, right:0, width:40, height:40, padding:0,
                  background:"transparent", border:"none", cursor:"pointer",
                  display:"flex", alignItems:"flex-start", justifyContent:"flex-end" }}>
                <span aria-hidden="true" style={{ margin:4, width:24, height:24, borderRadius:12,
                  background:"rgba(0,0,0,0.65)", color:"#fff", fontSize:12, fontWeight:900,
                  lineHeight:"24px", textAlign:"center" }}>✕</span>
              </button>
            </div>
          ))}
        </div>
      )}
      <div aria-live="polite" style={{ position:"absolute", width:1, height:1, overflow:"hidden",
        clip:"rect(0 0 0 0)" }}>
        {hasPhoto ? photos.length + (photos.length === 1 ? " photo" : " photos") + " attached" : ""}
      </div>

      {/* Action row: 🎤 voice · 📷 camera · 🖼 gallery · Analyse (logging/10). Two photo buttons
          because Android's own photo picker (Google Photos) has NO camera option — seen on the
          founder's phone 2026-11-20 — and a web page can't add one. 📷 opens the camera (capture);
          🖼 opens the picker, several at once. At the cap both are disabled, not hidden. */}
      <div style={{ display:"flex", gap:8, marginTop:12 }}>
        {voiceAvailable && (
          <button onClick={listening ? stopVoice : startVoice} aria-label="Dictate meal"
            style={{ flexShrink:0, width:48, padding:"15px 0", borderRadius:14,
              background: listening ? A : "var(--surface-2)",
              color: listening ? "var(--bg)" : A,
              border:`1px solid ${listening ? A : aA("44")}`, fontSize:18, cursor:"pointer",
              animation: listening ? "blink_add 1s ease-in-out infinite" : "none" }}>
            {inline ? <Icon name={listening ? "x" : "mic"} size={20} style={{ margin:"0 auto" }}/> : listening ? "⏹" : "🎤"}
          </button>
        )}
        {[["camera", "📷", "Take a photo", cameraRef], ["gallery", "🖼\uFE0F", "Choose photos", galleryRef]].map(([k, emoji, aria, ref]) => (
          <button key={k} onClick={() => ref.current && ref.current.click()}
            disabled={photos.length >= MAX_PHOTOS}
            aria-label={photos.length >= MAX_PHOTOS ? MAX_PHOTOS + " photos max" : aria}
            style={{ flexShrink:0, width:48, padding:"15px 0", borderRadius:14,
              background:"var(--surface-2)", color:A, border:`1px solid ${aA("44")}`, fontSize:18,
              opacity: photos.length >= MAX_PHOTOS ? 0.4 : 1,
              cursor: photos.length >= MAX_PHOTOS ? "not-allowed" : "pointer" }}>
            {inline ? <Icon name={k === "camera" ? "camera" : "photos"} size={20} style={{ margin:"0 auto" }}/> : emoji}</button>
        ))}
        <input ref={cameraRef} type="file" accept="image/*" capture="environment"
          data-testid="photo-camera" onChange={onPickPhotos} style={{ display:"none" }}/>
        <input ref={galleryRef} type="file" accept="image/*" multiple
          data-testid="photo-gallery" onChange={onPickPhotos} style={{ display:"none" }}/>
        <button onClick={() => estimate()} disabled={loading || (!desc.trim() && !hasPhoto)}
          style={{ flex:1, minWidth:0, padding:"15px 8px", whiteSpace:"nowrap",
            background: loading || (!desc.trim() && !hasPhoto) ? "var(--surface-2)" : inline ? "var(--amber)" : A,
            color:      loading || (!desc.trim() && !hasPhoto) ? "var(--border-strong)" : inline ? "var(--amber-on)" : "var(--bg)",
            border:"none", borderRadius:14, fontSize:14, fontWeight:900,
            letterSpacing:"0.08em", cursor: loading || (!desc.trim() && !hasPhoto) ? "not-allowed" : "pointer" }}>
          {loading ? (slow ? (inline ? "STILL WORKING…" : "⚡ STILL WORKING...") : inline ? "ANALYSING…" : "⚡ ANALYSING...") : photos.length > 1 ? "ANALYSE " + photos.length + " PHOTOS" : hasPhoto ? "ANALYSE PHOTO" : "ANALYSE MEAL"}
        </button>
      </div>

      {warn && !loading && (
        <div data-testid="ai-partial-note" style={{ color:"var(--text-hi)", fontSize:12, marginTop:14, background:"var(--surface-2)",
          border:"1px solid var(--amber)", borderRadius:10, padding:"12px 14px", lineHeight:1.6 }}>
          {warn}
        </div>
      )}

      {loading && slow && (
        <div data-testid="ai-slow-note" style={{ color:"var(--text-mid)", fontSize:12, marginTop:10, lineHeight:1.5 }}>
          Long lists can take up to a minute.
        </div>
      )}

      {error && (
        <div style={{ color:"var(--bulk-3)", fontSize:12, marginTop:14, background:"var(--over-tint-3)",
          border:"1px solid var(--bulk-tint)", borderRadius:10, padding:"12px 14px", lineHeight:1.6 }}>
          {error}
          {capError && (
            // Cap reached / session expired — degrade gracefully. The typed text
            // and any photos are kept; offer manual entry instead of losing them.
            <button onClick={onBack}
              style={{ display:"block", marginTop:10, padding:"9px 14px", background:"var(--surface-2)",
                border:`1px solid ${aA("44")}`, borderRadius:10, color:A, fontSize:12,
                fontWeight:800, cursor:"pointer" }}>
              Switch to manual entry →
            </button>
          )}
        </div>
      )}

      {items && (
        <div style={{ marginTop:20 }}>

          {/* Reused from the log (logging/09) — say so, and offer a fresh estimate */}
          {reused && (
            <div role="status" style={{ background:CARD, border:`1px solid ${aA("44")}`, borderRadius:14,
              padding:"12px 16px", marginBottom:12, fontSize:12, color:"var(--text-mid)", lineHeight:1.5 }}>
              <div style={{ fontSize:11, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:4 }}>
                {inline ? "" : "↺ "}LOGGED BEFORE
              </div>
              {(() => {
                const when  = reused.date === todayKey() ? "earlier today" : "on " + fmtDay(reused.date);
                const times = reused.count > 1 ? ` (${reused.count} times)` : "";
                const f     = reused.factor;
                const word  = { 0.5:"Half", 0.25:"A quarter", 2:"Double", 3:"Triple" }[f]
                  || (Math.abs(f - 1/3) < 0.01 ? "A third" : FACTOR_SIGN(f) + " ×");
                if (reused.date == null) return f === 1
                  ? `Matches your Quick Add meal “${reused.name}” — same numbers, no AI estimate needed.`
                  : `${word} of your Quick Add meal “${reused.name}” — no AI estimate needed.`;
                if (reused.exact) return `You logged this ${when}${times}, so these are the same numbers — no AI estimate needed.`;
                if (f === 1) return `Matches “${reused.name}”, logged ${when}${times} — same numbers, no AI estimate needed.`;
                return `${word} of your “${reused.name}”, logged ${when}${times} — no AI estimate needed.`;
              })()}
              <button onClick={() => estimate({ fresh: true })}
                style={{ display:"block", marginTop:8, padding:"7px 12px", background:"var(--surface-2)",
                  border:`1px solid ${aA("44")}`, borderRadius:10, color:A, fontSize:12,
                  fontWeight:800, cursor:"pointer" }}>
                Re-estimate with AI
              </button>
            </div>
          )}

          {/* Overall confidence banner */}
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
            background:CARD, border:`1px solid ${BD}`, borderRadius:14,
            padding:"12px 16px", marginBottom:12 }}>
            <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.1em", fontWeight:800 }}>
              OVERALL CONFIDENCE
            </div>
            <div style={{ fontSize:18, fontWeight:900, color: confColor(avgConf) }}>
              {avgConf}% <span style={{ fontSize:12 }}>{confLabel(avgConf)}</span>
            </div>
          </div>

          {/* Items */}
          {items.map((item, i) => (
            <ItemRow key={i} item={item} inline={inline}
              reestimating={reestIdx === i}
              onReestimate={newName => reestimate(i, newName)}/>
          ))}

          {/* Confidence-gated follow-ups — at most 2, each a chip tap. OPTIONAL:
              the log buttons below are always available; answering just sharpens
              the estimate. No skip step — not answering simply logs as-is. */}
          {pendingFollowups.length > 0 && (
            <div style={{ background:CARD, border:`1px solid ${aA("44")}`, borderRadius:14,
              padding:"14px 16px", marginBottom:16 }}>
              <div style={{ fontSize:11, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:4 }}>
                QUICK CHECK · OPTIONAL
              </div>
              <div style={{ fontSize:11, color:"var(--text-lo-2)", marginBottom:12, lineHeight:1.5 }}>
                A couple of taps sharpen the estimate — or just log it below.
              </div>
              {pendingFollowups.map(fu => {
                const bank = FOLLOWUP_BANK[fu.ask];
                const food = items[fu.idx] ? items[fu.idx].name : fu.name;
                return (
                  <div key={fu.idx} style={{ marginBottom:14 }}>
                    <div style={{ fontSize:13, fontWeight:700, color:"var(--text-hi)", marginBottom:8 }}>
                      {bank.q(food)}
                    </div>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                      {bank.chips(food).map(chip => (
                        <button key={chip.label} onClick={() => answerFollowup(fu, chip)}
                          style={{ padding:"8px 12px", borderRadius:20, background:"var(--surface-2)",
                            border:`1px solid ${aA("44")}`, color:"var(--text-mid-6)", fontSize:12,
                            fontWeight:600, cursor:"pointer" }}>
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Totals */}
          <div style={{ background:CARD, border:`1px solid ${aA("33")}`, borderRadius:14,
            padding:"14px 16px", marginBottom:16 }}>
            <div style={{ fontSize:11, color:A, letterSpacing:"0.1em", fontWeight:800, marginBottom:10 }}>
              TOTAL
            </div>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
              <Chip label="KCAL"    value={Math.round(totals.kcal)}          color={A}       />
              <Chip label="PROTEIN" value={Math.round(totals.protein) + "g"} color="var(--cut)" />
              <Chip label="CARBS"   value={Math.round(totals.carbs)   + "g"} color="var(--warn)" />
              <Chip label="FAT"     value={Math.round(totals.fat)     + "g"} color="var(--bulk)" />
            </div>
          </div>

          {/* Actions — always available; the follow-ups above are optional */}
          <button onClick={logAll}
            style={{ width:"100%", padding:"14px", background: inline ? "var(--amber)" : A, color: inline ? "var(--amber-on)" : "var(--bg)",
              border:"none", borderRadius:12, fontSize:14, fontWeight:900,
              cursor:"pointer", marginBottom:8 }}>
            + LOG ALL AS ONE ENTRY
          </button>

          <div style={{ fontSize:11, color:"var(--text-lo-2)", textAlign:"center", marginBottom:12 }}>
            or tap individual items to log them separately{inline ? "" : " ↑"}
          </div>

          {items.map((item, i) => {
            const count = loggedCount[i] || 0;
            const added = count > 0;
            const tag   = added ? (inline ? "Added" : "✓ Added") + (count > 1 ? " ×" + count : "") + " · " : "+ ";
            return (
            // key includes the count so each repeat tap remounts the row and re-runs blink_add
            <button key={i + "-" + count} onClick={() => logItem(item, i)}
              style={{ width:"100%", padding:"10px 14px",
                background: added ? aA("1e") : "var(--surface-2)",
                border:`1px solid ${added ? aA("66") : BD}`, borderRadius:10,
                color: added ? A : "var(--text-mid-6)",
                fontSize:12, fontWeight:600, cursor:"pointer", marginBottom:6,
                animation: added ? "blink_add 0.4s ease-out" : "none",
                textAlign:"left", display:"flex", justifyContent:"space-between" }}>
              <span>{tag}{item.name}</span>
              <span style={{ color:A, fontWeight:900 }}>{Math.round(item.kcal)} kcal</span>
            </button>
            );
          })}

          {/* Report-wrong (Google Play GenAI policy) — opens a prefilled email */}
          <button onClick={() => reportEstimate(desc, items, totals)}
            style={{ display:"block", margin:"10px auto 0", padding:"6px 10px", background:"none",
              border:"none", color:"var(--text-lo-2)", fontSize:11, fontWeight:600,
              cursor:"pointer", textDecoration:"underline" }}>
            {inline ? "" : "⚐ "}Report estimate as wrong
          </button>
        </div>
      )}
    </div>
  );
}

// ── Quick Add ─────────────────────────────────────────────────

function QuickAdd({ onAdd, onBack, meals, setMeals, onForget = () => {}, isPremium = false, onPremiumGate = () => {} }) {
  const [search, setSearch] = useState("");
  const [modal, setModal]   = useState(null);

  const save = async m => { setMeals(m); await ss("meals", JSON.stringify(m)); };
  const handleSave = saved => {
    if (modal.index != null) {
      const u = [...meals]; u[modal.index] = saved; save(u);
      // A rename writes a new row rather than moving the old one, so retire the old name.
      if (modal.meal && modal.meal.name !== saved.name) onForget(modal.meal.name);
    }
    else save([...meals, saved]);
    setModal(null);
  };
  const indexed  = meals.map((m, i) => ({ ...m, _i:i }));
  const filtered = indexed.filter(m => m.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ padding:"20px 16px 40px", maxWidth:500, margin:"0 auto" }}>
      {modal !== null && <MealForm meal={modal.meal} onSave={handleSave} onCancel={() => setModal(null)} isPremium={isPremium} onPremiumGate={onPremiumGate}/>}
      <BackHdr title="QUICK ADD" onBack={onBack}/>
      <div style={{ display:"flex", gap:10, marginBottom:16 }}>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search meals..." style={{ ...INP, flex:1, padding:"12px 16px" }}/>
        <button onClick={() => setModal({ meal:null, index:null })}
          style={{ padding:"12px 18px", background:"var(--surface-2)", border:`1px solid ${aA("44")}`,
            borderRadius:12, color:A, fontWeight:900, fontSize:16, flexShrink:0 }}>＋</button>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
        {filtered.map(m => (
          <div key={m._i} style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:14,
            padding:"13px 14px", display:"flex", alignItems:"center", gap:8 }}>
            <button onClick={() => { onAdd(m); onBack(); }}
              style={{ flex:1, background:"none", border:"none", textAlign:"left", padding:0, minWidth:0 }}>
              <div style={{ fontSize:14, fontWeight:600, color:"var(--text-hi)",
                overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{m.name}</div>
              <div style={{ fontSize:11, color:"var(--text-lo)", marginTop:3 }}>
                P:{m.protein}g · C:{m.carbs}g · F:{m.fat}g
              </div>
            </button>
            <span style={{ fontSize:16, fontWeight:900, color:A, flexShrink:0 }}>{m.kcal}</span>
            <button onClick={() => setModal({ meal:m, index:m._i })}
              style={{ background:"none", border:"none", fontSize:15, padding:"4px 6px", flexShrink:0 }}>✏️</button>
            <button onClick={() => { haptic(); save(meals.filter((_, i) => i !== m._i)); onForget(m.name); }}
              style={{ background:"none", border:"none", fontSize:15, padding:"4px 6px", flexShrink:0 }}>🗑️</button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign:"center", color:"var(--text-faint-2)", padding:"30px 0", fontSize:14 }}>No meals found</div>
        )}
      </div>
    </div>
  );
}

// ── History ───────────────────────────────────────────────────

const chartsAvailable = typeof ResponsiveContainer !== "undefined";

// The tape chart's series (features/body/02). Waist leads because it is the dominant term in
// the Navy formula and the site that actually moves; hip is drawn only when the readings in
// view have one. These colours identify a series — they are NOT direction colours, and in
// particular neck is never coloured by whether it went up or down (nutrition-coach veto: a
// bigger neck computes a leaner body fat, so a direction colour on neck would show a
// shrinking neck as the bad result).
const TAPE_SERIES = [
  { key:"WAIST", avg:"WAIST_AVG", label:"Waist", color:"var(--accent)"   },
  { key:"NECK",  avg:"NECK_AVG",  label:"Neck",  color:"var(--text-mid)" },
  { key:"HIP",   avg:"HIP_AVG",   label:"Hip",   color:"var(--cut)"      },
];

// The body-fat chart's tooltip is a diagnostic, not a value readout (features/body/02): the
// reading, the raw sites that produced it, what the average is actually built from, and how
// long since the previous reading — because a change reads identically whether it happened
// over a week or over a season. Every row is left out when it has nothing to say: no average
// until TREND_MIN_POINTS readings exist, no hip on a male-formula reading, no interval on the
// first reading. None of them renders a dash or a blank in place of a value.
//
// At most four short lines, deliberately: it floats over a 200px-tall chart at phone width and
// can land under the thumb, so a taller card would cover the point being inspected.
function BodyFatTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const r = payload[0].payload || {};
  return (
    <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:10, padding:"8px 10px",
      fontSize:11, lineHeight:1.5, color:"var(--text-mid)", maxWidth:210 }}>
      <div style={{ color:"var(--text-label)", fontSize:10, letterSpacing:"0.06em" }}>{r.date}</div>
      <div style={{ color:"var(--text-hi)", fontWeight:700 }}>Body fat {r.BODYFAT}%</div>
      {r.sites && <div>{r.sites}</div>}
      {r.ROLLING != null && <div>avg of last {r.avgN}: {r.ROLLING}%</div>}
      {r.sinceDays != null && (
        <div style={{ color:"var(--text-faint)" }}>
          {r.sinceDays === 1 ? "1 day later" : r.sinceDays + " days later"}
        </div>
      )}
    </div>
  );
}

function History({ history, onBack, onUpdateDay, weighIns = [], bodyMeasurements = [], sex = null, profile = {}, tdeeAdj = 0, meals = DEF_MEALS, setMeals = () => {}, onForget = () => {}, isPremium = false, onPremiumGate = () => {} }) {
  const RANGES = ["DAY","W","30D","3M","1Y","ALL"];
  const RLBL   = { DAY:"Day", W:"7 Days", "30D":"30 Days", "3M":"3 Months", "1Y":"Year", ALL:"All Time" };
  const MM = {
    KCAL:    { key:"kcal",    label:"Kcal",    color:"var(--accent)", unit:"" },
    PROTEIN: { key:"protein", label:"Protein", color:"var(--cut)", unit:"g" },
    CARBS:   { key:"carbs",   label:"Carbs",   color:"var(--warn)", unit:"g" },
    FAT:     { key:"fat",     label:"Fat",     color:"var(--bulk)", unit:"g" },
  };

  const [range,      setRange]      = useState("30D");
  const [metrics,    setMetrics]    = useState(["KCAL"]);
  const [showWeight, setShowWeight] = useState(false);
  const [showBodyFat, setShowBodyFat] = useState(false);
  const [showTape,   setShowTape]   = useState(false);
  const [chartType,  setChartType]  = useState("line");
  const [dayIdx,     setDayIdx]     = useState(Math.max(0, history.length - 1));
  const [addCtx,     setAddCtx]     = useState(null);
  const [editId,     setEditId]     = useState(null);
  const [tgtDraft,   setTgtDraft]   = useState(null);   // past-day target being typed, or null
  const wPref = getWUnit();                    // kg · st · lb
  const wUnit = wChartUnit(wPref);             // chart axis label: kg, else lb (st plots in lb)
  const wConv = kg => wChartNum(kg, wPref);    // stored kg → chart number

  const toggleM = m => setMetrics(p =>
    p.includes(m) ? (p.length > 1 ? p.filter(x => x !== m) : p) : [...p, m]);

  // The three windows, named once (features/history/01). `win` is the ROW window and keeps
  // exactly the rows that shipped — narrowing it would empty both body charts on day one and
  // make today untappable. The AVERAGE is a separate derived set, below. FL-001 was one
  // expression trying to be both.
  const todayK = todayKey();
  const win    = rangeWindow(range);
  const inWin  = d => (!win.from || d.date >= win.from) && d.date <= win.to;

  const filtered = range === "DAY" ? history : history.filter(inWin);

  const filteredWeighIns = (range === "DAY" || !weighIns.length) ? [] : weighIns.filter(inWin);

  // The AVERAGE window — complete days with intake, and the dates to label it with. This is the
  // whole of FL-001: `filtered` keeps its rows, and the denominator stops being the row count.
  // A weigh-in, unlike a day's intake, means something the moment it is taken, so the weight
  // figure below deliberately reads `weighIns` and today is not held back from it (FL-004).
  const avgRows = avgRowsOf(filtered, todayK);
  const yesterdayK = (() => {
    const d = new Date(Date.now() + getDevDateOffset() * 86400000);
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  })();
  const avgWin = win.from ? { from: win.from, to: yesterdayK } : null;

  // One axis for every chart on this screen (FL-009): a row per calendar day in the window, so
  // one step is always one day whichever series is drawn. For ALL, the window has no lower bound,
  // so it starts at the oldest thing there is to plot.
  const chartSpine = (() => {
    if (range === "DAY") return [];          // the day view draws a pie, not a series
    const earliest = [filtered[0]?.date, filteredWeighIns[0]?.date,
      bodyMeasurements.filter(inWin)[0]?.date].filter(Boolean).sort()[0];
    return daySpine(win.from || earliest, win.to);
  })();

  // Merge weight into chart data by date
  const weightByDate = Object.fromEntries(filteredWeighIns.map(w => [w.date, w.weight]));
  const chartData = onDaySpine(chartSpine, filtered.map(d => ({
    rawDate: d.date, KCAL: d.kcal,
    PROTEIN: Math.round(d.protein), CARBS: Math.round(d.carbs), FAT: Math.round(d.fat),
    WEIGHT: weightByDate[d.date] ?? null,
  })), r => r.rawDate);

  // Weight-only chart data with a true 7-calendar-day rolling average (FL-013).
  // Each point's average is computed by rollingWeightMean over the FULL weigh-in list, not over
  // the range-filtered array this chart plots. The old version did the latter, sliced by reading
  // COUNT — so at the left edge the window expanded from 3 readings to 7 and invented slope: a
  // perfectly flat week with one low first reading drew +0.30 kg, and the 7-day chip starved the
  // line so the same labelled quantity changed meaning when the chip changed.
  //
  // Plotted against the day spine (FL-009), not against the readings, so a week with a missing
  // weigh-in no longer draws the jump across it as a single one-day step.
  const weightChartData = onDaySpine(chartSpine, filteredWeighIns.map(w => {
    const m = rollingWeightMean(weighIns, w.date);
    return {
      rawDate: w.date, WEIGHT: wConv(w.weight),
      ROLLING: m ? Math.round(wConv(m.kg) * 10) / 10 : null,
    };
  }), r => r.rawDate);

  // Body-fat % chart data (features/body/01) — points always shown; a rolling trend line
  // once TREND_MIN_POINTS readings exist. Never colour-coded (design review §2) — this
  // mirrors weightChartData's shape, with one deliberate difference: no unit conversion, because
  // body fat % has no imperial equivalent. Its window is by reading count, matching SYNC_GATE's
  // own gap-tolerant "last n" shape — weight's is by calendar day (they genuinely differ, and
  // before FL-013 the comment here claimed weight had a calendar-day window when it did not).
  const filteredBodyMeasurements =
    (range === "DAY" || !bodyMeasurements.length) ? [] : bodyMeasurements.filter(inWin);
  // One row set, both body charts (features/body/02). The body-fat chart and the tape chart
  // draw different series out of the same rows, so they cannot disagree about which readings
  // are plotted or what an average is built from.
  // Placed on the same day spine as every other chart here (FL-009). The rolling window inside
  // measurementChartRows is still by READING count — that is decided behaviour from body/01,
  // matching SYNC_GATE's gap-tolerant shape — so this only changes where each reading sits on
  // the axis, never what it says. Before this, three weekly readings with a fortnight between
  // two of them drew as equal thirds, which reads as a continuous slide.
  const bodyFatChartData = onDaySpine(chartSpine,
    measurementChartRows(filteredBodyMeasurements), r => r.rawDate);
  // Hip is drawn when the readings in view actually HAVE a hip, not when the profile currently
  // says female — so a sex change never hides readings that really do carry one.
  const tapeHasHip = filteredBodyMeasurements.some(m => m.hip != null);
  // One definition of the 30-day window, used here and by the save feedback in
  // MeasurementRow (features/body/02). Reads the FULL measurement list rather than the
  // range-filtered one: the card names its own window ("since last month"), so the figure
  // should not change meaning because the chart above it is set to 7 days. This also stops
  // it reporting a change of 0 when every reading is older than a month — the old inline
  // version compared the newest reading against itself in that case.
  const bodyFatChangeSinceLastMonth = bodyFatWindowChange(bodyMeasurements, sex);
  // The date the change is measured FROM, so the card can name it instead of claiming a month.
  const bodyFatWindowStartKey = bodyFatWindowRows(bodyMeasurements, sex)?.before.date;

  // features/body/02 — the join by date, built from the FULL arrays rather than the
  // range-filtered ones. A row only ever exists for a date already in `filtered`, so an
  // unfiltered lookup cannot add rows; what it does avoid is the two range cutoffs above
  // disagreeing with the day keys, since those cutoffs come from a UTC date string while
  // the day keys are local (they differ for an hour a day under British Summer Time).
  const weightOnDate      = Object.fromEntries(weighIns.map(w => [w.date, w.weight]));
  const measurementOnDate = Object.fromEntries(bodyMeasurements.map(m => [m.date, m]));

  const day     = history[dayIdx] || null;
  const dayTots = day ? sumLogs(day.logs || []) : null;
  const pieData = dayTots ? [
    { name:"Protein", value: Math.round(dayTots.protein), color:"var(--cut)" },
    { name:"Carbs",   value: Math.round(dayTots.carbs),   color:"var(--warn)" },
    { name:"Fat",     value: Math.round(dayTots.fat),     color:"var(--bulk)" },
  ] : [];

  const patch = p => {
    const u = { ...day, ...p };
    if (p.logs) {
      const t = sumLogs(p.logs);
      u.kcal = Math.round(t.kcal); u.protein = Math.round(t.protein * 10) / 10;
      u.carbs = Math.round(t.carbs * 10) / 10; u.fat = Math.round(t.fat * 10) / 10;
    }
    onUpdateDay(u);
  };

  // ── Correcting a past day (FL-010, founder decision 2026-09-13) ──────────────────────────
  // A past day is editable the same way today is: pick the mode, and the target for that mode
  // is worked out and applied — then override it by hand if you disagree.
  //
  // The determinism comes from WHEN it is worked out, not from refusing to. The new target is
  // computed once, at the moment the mode is changed, and STORED on the day. It is never
  // re-derived on read, so re-opening the day months later shows the same number, even though
  // the adaptive TDEE it was built from has moved on since. A target recomputed on every render
  // would be the non-deterministic version, and that is the thing being avoided.
  //
  // One input genuinely cannot be recovered: the adaptive TDEE adjustment as it stood that day
  // is not saved per day, so today's value stands in. The app already does exactly this, and
  // calls it "a known-approximate stand-in", when grading a snapshot older than the stored
  // targets. Everything else is real: the day's own workout bonus is on the snapshot, and its
  // weight and body fat are looked up by date.
  //
  // TODAY is deliberately excluded. The daily snapshot effect rewrites today's row from live
  // state, so a mode or target written here would silently revert; today's own controls are one
  // tap away on the dashboard anyway.
  const isPastDay = !!day && day.date < todayK;

  // That day's own body, where it was recorded: weigh-ins and tape readings are already stored
  // per date, so the macro split for a corrected day uses the body that actually had it rather
  // than today's. Falls back to the current profile when the day was never measured.
  const bodyOn = date => ({
    ...profile,
    weight:  weightOnDate[date] ?? profile.weight,
    bodyFat: measurementOnDate[date]?.computed_bf ?? profile.bodyFat,
  });

  // The fat minimum is a function of bodyweight alone, and the dashboard grades against the value
  // stored on the day — so it is computed from that day's weight, not today's.
  const fatFloorOn = b => Math.round((Number(b.weight) || 80) * FAT_FLOOR_PER_KG);

  // Changing the mode re-targets the day for that mode and stores the result, so the change is
  // visible immediately on the line below rather than happening silently. Override with ✎.
  const setDayMode = m => {
    const b = bodyOn(day.date);
    const t = calcTargets(b, m, day.workoutBonus || 0, tdeeAdj, 0);
    patch({
      mode: m, targetKcal: t.kcal, targetProtein: t.protein, targetFat: t.fat,
      targetFatFloor: fatFloorOn(b),
      floored: !!(t.safeMinApplied || t.deficitFloorApplied || t.bmrFloorApplied),
    });
  };

  // Setting the target re-derives the macro split from it, the same way today's typed target
  // does (app.jsx targets): the safety minimum holds, protein and fat keep their minimums, and
  // carbs absorb the change. Never proportionally scaled — that dragged fat under its hormonal
  // minimum on a deep custom cut.
  const setDayTarget = kcal => {
    const b = bodyOn(day.date);
    const safeKcal = Math.max(SAFE_MIN[b.sex === "female" ? "female" : "male"] || 1400, kcal);
    const m = computeMacros(b, day.mode || "maintain", safeKcal);
    patch({
      targetKcal: safeKcal, targetProtein: m.protein, targetFat: m.fat,
      targetFatFloor: fatFloorOn(b), floored: safeKcal > kcal,
    });
  };

  const exportCSV = () => {
    // Row building is a pure function (app.jsx, features/body/02) so the shape of the
    // export is owned by __tests__/logic.test.js rather than by a click no test can open.
    const rows = csvRows(history, weighIns, bodyMeasurements);
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(rows.map(r => r.join(",")).join("\n"));
    a.download = "fuel-log-" + todayKey() + ".csv";
    a.click();
  };

  const addEntry = e => {
    patch({ logs:[...(day.logs||[]), { ...e, id:Date.now(), time:new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }) }] });
    setAddCtx(null);
  };

  if (addCtx === "quick") return <QuickAdd meals={meals} setMeals={setMeals} onForget={onForget} onAdd={addEntry} onBack={() => setAddCtx(null)} isPremium={isPremium} onPremiumGate={onPremiumGate}/>;
  if (addCtx === "manual") return <MealForm onSave={addEntry} onCancel={() => setAddCtx(null)} isPremium={isPremium} onPremiumGate={onPremiumGate}/>;
  if (addCtx === "ai")    return <AILog onAdd={addEntry} onBack={() => setAddCtx(null)} pastDays={history} meals={meals}/>;

  return (
    <div style={{ padding:"20px 16px 50px", maxWidth:500, margin:"0 auto" }}>
      <BackHdr title="HISTORY" onBack={onBack} right={
        history.length > 0 && (
          <button onClick={exportCSV}
            style={{ padding:"8px 14px", background:"var(--surface-2)", border:`1px solid ${aA("44")}`,
              borderRadius:10, color:A, fontSize:11, fontWeight:900, cursor:"pointer", letterSpacing:"0.07em" }}>
            📥 CSV
          </button>
        )
      }/>

      {history.length === 0 && (
        <div style={{ textAlign:"center", padding:"60px 20px", color:"var(--text-faint-2)" }}>
          <div style={{ fontSize:36, marginBottom:10 }}>📊</div>
          <div style={{ fontSize:14 }}>No history yet — days auto-save as you log.</div>
        </div>
      )}

      {history.length > 0 && (
        <>
          <div style={{ display:"flex", gap:6, marginBottom:18, overflowX:"auto", paddingBottom:4 }}>
            {RANGES.map(r => (
              <button key={r} onClick={() => setRange(r)}
                style={{ padding:"7px 14px",
                  background: range === r ? A : "var(--surface-2)",
                  color:      range === r ? "var(--bg)" : "var(--text-mid)",
                  border: `1px solid ${range === r ? A : BD}`,
                  borderRadius:99, fontSize:12, fontWeight:900, flexShrink:0 }}>
                {RLBL[r]}
              </button>
            ))}
          </div>

          {range === "DAY" && (
            <>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
                marginBottom:18, background:CARD, border:`1px solid ${BD}`, borderRadius:16, padding:"12px 16px" }}>
                <button onClick={() => { setTgtDraft(null); setDayIdx(i => Math.max(0, i - 1)); }} disabled={dayIdx === 0}
                  style={{ background:"none", border:"none",
                    color: dayIdx === 0 ? "var(--text-disabled)" : "var(--text-mid-2)", fontSize:24, padding:"0 6px", lineHeight:1 }}>‹</button>
                <div style={{ textAlign:"center" }}>
                  <div style={{ fontSize:13, fontWeight:800, color:"var(--text-hi)" }}>{day ? fmtFull(day.date) : "—"}</div>
                  {day && (
                    <div style={{ display:"flex", gap:6, justifyContent:"center", marginTop:5, flexWrap:"wrap" }}>
                      {/* A past day's mode is three chips, the sibling of the TRAINING button
                          beside it — one tap, no confirm, no dialog. Today stays a read-only
                          chip: its snapshot is rewritten from live state, so an edit here would
                          revert, and its own control is one tap away on the dashboard. */}
                      {isPastDay ? ["cut","maintain","bulk"].map(m => {
                        const on = day.mode === m;
                        return (
                          <button key={m} onClick={() => setDayMode(m)}
                            style={{ fontSize:10, fontWeight:900, padding:"2px 8px", borderRadius:99,
                              background: on ? mix(MODES[m].color, "22") : "var(--surface-2)",
                              color: on ? MODES[m].color : "var(--text-label)",
                              border: `1px solid ${on ? mix(MODES[m].color, "55") : BD}` }}>
                            {MODES[m].label}
                          </button>
                        );
                      }) : day.mode && (
                        <span style={{ fontSize:10, fontWeight:900, color: MODES[day.mode]?.color || A,
                          background: mix(MODES[day.mode]?.color || A, "22"), padding:"2px 8px", borderRadius:99 }}>
                          {MODES[day.mode]?.label}
                        </span>
                      )}
                      <button onClick={() => patch({ training: !day.training })}
                        style={{ fontSize:10, fontWeight:900, padding:"2px 8px",
                          background: day.training ? aA("22") : "var(--surface-2)",
                          color: day.training ? A : "var(--text-label)",
                          border: `1px solid ${day.training ? aA("44") : BD}`, borderRadius:99 }}>
                        {day.training ? "⚡ TRAINING" : "💤 REST"}
                      </button>
                    </div>
                  )}
                </div>
                <button onClick={() => { setTgtDraft(null); setDayIdx(i => Math.min(history.length - 1, i + 1)); }}
                  disabled={dayIdx === history.length - 1}
                  style={{ background:"none", border:"none",
                    color: dayIdx === history.length - 1 ? "var(--text-disabled)" : "var(--text-mid-2)",
                    fontSize:24, padding:"0 6px", lineHeight:1 }}>›</button>
              </div>

              {day && dayTots && (
                <>
                  <div style={{ textAlign:"center", marginBottom:20 }}>
                    <div style={{ fontSize:56, fontWeight:900, color:A, lineHeight:1, letterSpacing:"-0.03em" }}>
                      {Math.round(dayTots.kcal).toLocaleString()}
                    </div>
                    <div style={{ fontSize:14, color:"var(--text-label)", marginTop:4, letterSpacing:"0.12em" }}>CALORIES</div>
                    <div style={{ fontSize:12, marginTop:6, color:"var(--text-label)" }}>
                      P:{Math.round(dayTots.protein)}g · C:{Math.round(dayTots.carbs)}g · F:{Math.round(dayTots.fat)}g
                    </div>
                  </div>

                  {/* What this day was actually graded against (FL-010). Without it the screen
                      can say CUT while the number it compared against was a maintenance target,
                      which is how a correctly-scored day reads as a scoring bug. */}
                  {isPastDay && (() => {
                    const tgt = day.targetKcal;
                    // One editor for both branches. It used to render only in the has-a-target
                    // branch, so "Set target" on a day with none set a draft nothing displayed:
                    // the button did nothing (fixed 2026-11-21, History review H2).
                    const targetEditor = tgtDraft != null && (
                        <div style={{ display:"flex", gap:8, alignItems:"center", marginTop:10 }}>
                          <input type="number" inputMode="numeric" value={tgtDraft} autoFocus
                            onChange={e => setTgtDraft(e.target.value)}
                            style={{ width:96, fontSize:14, fontWeight:800, padding:"7px 10px",
                              background:"var(--bg)", color:"var(--text-hi)",
                              border:`1px solid ${BD}`, borderRadius:10 }}/>
                          <button onClick={() => {
                            const n = parseInt(tgtDraft, 10);
                            if (n > 0) setDayTarget(n);
                            setTgtDraft(null);
                          }} style={{ fontSize:12, fontWeight:800, padding:"7px 14px", borderRadius:10,
                            background:A, color:"var(--bg)", border:"none" }}>Save</button>
                          <button onClick={() => setTgtDraft(null)}
                            style={{ fontSize:12, color:"var(--text-lo)", background:"none", border:"none" }}>Cancel</button>
                        </div>
                    );
                    if (tgt == null) return (
                      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:14,
                        padding:"12px 16px", marginBottom:14, fontSize:12, color:"var(--text-lo)", lineHeight:1.5 }}>
                        No target was saved for this day, so it is graded against today&rsquo;s.
                        Set one to grade it against what you were aiming for.
                        <button onClick={() => setTgtDraft(String(Math.round(dayTots.kcal) || 2000))}
                          style={{ marginLeft:8, fontSize:11, fontWeight:800, color:A, background:"none",
                            border:"none", textDecoration:"underline" }}>Set target</button>
                        {targetEditor}
                      </div>
                    );
                    const delta = Math.round(dayTots.kcal) - tgt;
                    const sc = calorieDayScore({ mode: day.mode || "maintain", dayClosed:true, kcalDelta: delta });
                    return (
                      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:14,
                        padding:"12px 16px", marginBottom:14 }}>
                        <div style={{ fontSize:12, color:"var(--text-mid)", display:"flex", alignItems:"center", gap:7, flexWrap:"wrap" }}>
                          <span style={{ width:9, height:9, borderRadius:99, background:SCORE_COLOUR[sc.colour], flexShrink:0 }}/>
                          <span>
                            Scored against {MODES[day.mode]?.label || "MAINTAIN"} · target {tgt.toLocaleString()} kcal
                            {" · "}{Math.abs(delta).toLocaleString()} {delta > 0 ? "over" : "under"}
                          </span>
                          <button onClick={() => setTgtDraft(String(tgt))}
                            style={{ fontSize:11, color:A, background:"none", border:"none", padding:0 }}>✎</button>
                        </div>
                        {targetEditor}
                      </div>
                    );
                  })()}

                  <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:20, padding:"20px", marginBottom:14 }}>
                    <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:14 }}>
                      MACRO BREAKDOWN
                    </div>
                    {chartsAvailable ? (
                      <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70}
                            dataKey="value" paddingAngle={3}>
                            {pieData.map((e, i) => <Cell key={i} fill={rc(e.color)}/>)}
                          </Pie>
                          <Tooltip formatter={(v, n) => [v + "g", n]}/>
                        </PieChart>
                      </ResponsiveContainer>
                    ) : (
                      <div style={{ fontSize:11, color:"var(--text-label)", padding:"8px 0" }}>Charts unavailable — Recharts CDN failed to load.</div>
                    )}
                    <div style={{ display:"flex", justifyContent:"center", gap:16, marginTop:8 }}>
                      {pieData.map(p => (
                        <div key={p.name} style={{ display:"flex", alignItems:"center", gap:5 }}>
                          <div style={{ width:9, height:9, borderRadius:"50%", background:p.color }}/>
                          <span style={{ fontSize:11, color:"var(--text-mid-6)" }}>
                            {p.name}: <strong style={{ color:"var(--text-hi)" }}>{p.value}g</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:16,
                    padding:"14px 18px", marginBottom:14, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                    <div>
                      <span style={{ fontSize:12, color:"var(--text-label)", letterSpacing:"0.1em", fontWeight:800 }}>WATER </span>
                      <span style={{ fontSize:14, color:"var(--cut)", fontWeight:900 }}>{day.water} / 8</span>
                    </div>
                    <div style={{ display:"flex", gap:8 }}>
                      <button onClick={() => patch({ water: Math.max(0, (day.water || 0) - 1) })}
                        style={{ width:32, height:32, borderRadius:8, background:"var(--cut-tint-3)",
                          border:"1px solid var(--cut-tint-2)", color:"var(--cut)", fontSize:18,
                          display:"flex", alignItems:"center", justifyContent:"center" }}>−</button>
                      <button onClick={() => patch({ water: (day.water || 0) + 1 })}
                        style={{ width:32, height:32, borderRadius:8, background:"var(--cut-tint-4)",
                          border:"1px solid var(--cut-tint)", color:"var(--cut)", fontSize:18,
                          display:"flex", alignItems:"center", justifyContent:"center" }}>+</button>
                    </div>
                  </div>

                  {/* features/body/02 — the body card for THIS date, rendered only when this
                      date actually has body data. No card at all on a day with none: a weekly
                      measurement means six days in seven have nothing, and an "unmeasured"
                      card on all of them would be noise. Nothing is ever carried forward from
                      a nearby day — a Tuesday must not claim Sunday's tape reading. */}
                  {(weightOnDate[day.date] != null || measurementOnDate[day.date]) && (() => {
                    const m = measurementOnDate[day.date] || {};
                    const bodyRows = [
                      weightOnDate[day.date] != null &&
                        ["Weight", `${wConv(weightOnDate[day.date])} ${wUnit}`, "var(--cut)"],
                      m.neck        != null && ["Neck",  `${m.neck} cm`],
                      m.waist       != null && ["Waist", `${m.waist} cm`],
                      m.hip         != null && ["Hip",   `${m.hip} cm`],
                      m.computed_bf != null && ["Estimated body fat", `${m.computed_bf}%`],
                    ].filter(Boolean);
                    return (
                      <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18,
                        padding:"14px 18px", marginBottom:14 }}>
                        <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em",
                          fontWeight:800, marginBottom:4 }}>BODY</div>
                        {bodyRows.map(([label, value, color], i) => (
                          <div key={label} style={{ display:"flex", justifyContent:"space-between",
                            padding:"7px 0",
                            borderBottom: i < bodyRows.length - 1 ? `1px solid ${BD}` : "none" }}>
                            <span style={{ fontSize:12, color:"var(--text-mid)" }}>{label}</span>
                            <span style={{ fontSize:13, fontWeight:700, color: color || "var(--text-hi)" }}>{value}</span>
                          </div>
                        ))}
                      </div>
                    );
                  })()}

                  <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, overflow:"hidden", marginBottom:12 }}>
                    <div style={{ padding:"12px 18px 10px", fontSize:11, color:"var(--text-label)",
                      letterSpacing:"0.12em", fontWeight:800, borderBottom:`1px solid ${BD}`,
                      display:"flex", justifyContent:"space-between" }}>
                      <span>FOODS · {(day.logs || []).length} ITEMS</span>
                      <span style={{ fontSize:10, color:"var(--text-lo-2)" }}>× to remove</span>
                    </div>
                    {(day.logs || []).length === 0 && (
                      <div style={{ padding:"18px", textAlign:"center", color:"var(--text-faint-2)", fontSize:13 }}>No foods logged</div>
                    )}
                    {(day.logs || []).map((log, i) => (
                      <div key={log.id || i} style={{ borderBottom: i < day.logs.length - 1 ? `1px solid ${BD}` : "none" }}>
                        {editId === i ? (
                          <EntryEditor entry={log} isPremium={isPremium} onPremiumGate={onPremiumGate}
                            onCancel={() => setEditId(null)}
                            onSave={p => {
                              // By position, like delete — ids can be missing or repeated in old data.
                              patch({ logs: (day.logs || []).map((l, j) => j === i ? { ...l, ...p } : l) });
                              setEditId(null);
                            }}/>
                        ) : (
                          <div style={{ display:"flex", justifyContent:"space-between",
                            alignItems:"center", padding:"11px 16px" }}>
                            <div onClick={() => setEditId(i)} style={{ flex:1, minWidth:0, paddingRight:10, cursor:"pointer" }}>
                              <div style={{ fontSize:13, color:"var(--text-hi)", overflow:"hidden",
                                textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{log.name}</div>
                              <div style={{ fontSize:11, color:"var(--text-lo)", marginTop:2 }}>
                                P:{log.protein}g C:{log.carbs}g F:{log.fat}g <span style={{ color:"var(--text-faint-2)" }}>✎</span>
                              </div>
                            </div>
                            <span style={{ fontSize:15, fontWeight:900, color:A, flexShrink:0 }}>{Math.round(log.kcal)}</span>
                            {/* By position: matching on id removed EVERY id-less (or same-id) entry at
                                once (fixed 2026-11-21, History review H3). */}
                            <button onClick={() => { setEditId(null); patch({ logs: (day.logs || []).filter((_, j) => j !== i) }); }}
                              style={{ background:"none", border:"none", color:"var(--text-disabled)", fontSize:18, padding:"2px 10px" }}>×</button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div style={{ display:"flex", gap:8 }}>
                    <button onClick={() => setAddCtx("quick")}
                      style={{ flex:1, padding:"11px", background:"var(--surface-2)",
                        border:`1px solid ${aA("33")}`, borderRadius:12, color:A, fontSize:12, fontWeight:900, letterSpacing:"0.07em" }}>
                      ⚡ QUICK ADD
                    </button>
                    <button onClick={() => setAddCtx("ai")}
                      style={{ flex:1, padding:"11px", background:"var(--surface-2)",
                        border:`1px solid ${aA("33")}`, borderRadius:12, color:A, fontSize:12, fontWeight:900, letterSpacing:"0.07em" }}>
                      🤖 AI LOG
                    </button>
                    <button onClick={() => setAddCtx("manual")}
                      style={{ flex:1, padding:"11px", background:"var(--surface-2)",
                        border:`1px solid ${aA("33")}`, borderRadius:12, color:A, fontSize:12, fontWeight:900, letterSpacing:"0.07em" }}>
                      ＋ MANUAL
                    </button>
                  </div>
                </>
              )}
            </>
          )}

          {range !== "DAY" && filtered.length > 0 && (
            <>
              <div style={{ display:"flex", gap:7, marginBottom:12, flexWrap:"wrap", alignItems:"center" }}>
                {Object.entries(MM).map(([k, m]) => (
                  <button key={k} onClick={() => { setShowWeight(false); setShowBodyFat(false); setShowTape(false); toggleM(k); }}
                    style={{ padding:"6px 13px",
                      background: !showWeight && !showBodyFat && !showTape && metrics.includes(k) ? mix(m.color, "22") : "var(--surface-2)",
                      color:      !showWeight && !showBodyFat && !showTape && metrics.includes(k) ? m.color       : "var(--text-label)",
                      border: `1px solid ${!showWeight && !showBodyFat && !showTape && metrics.includes(k) ? mix(m.color, "55") : BD}`,
                      borderRadius:99, fontSize:11, fontWeight:900 }}>
                    {m.label}
                  </button>
                ))}
                {filteredWeighIns.length > 0 && (
                  <button onClick={() => { setShowWeight(w => !w); setShowBodyFat(false); setShowTape(false); }}
                    style={{ padding:"6px 13px",
                      background: showWeight ? "color-mix(in srgb, var(--cut) 13%, transparent)" : "var(--surface-2)",
                      color:      showWeight ? "var(--cut)"   : "var(--text-label)",
                      border: `1px solid ${showWeight ? "color-mix(in srgb, var(--cut) 33%, transparent)" : BD}`,
                      borderRadius:99, fontSize:11, fontWeight:900 }}>
                    ⚖️ Weight
                  </button>
                )}
                {bodyMeasurements.length > 0 && (
                  <button onClick={() => { setShowBodyFat(v => !v); setShowWeight(false); setShowTape(false); }}
                    style={{ padding:"6px 13px",
                      background: showBodyFat ? "var(--border)" : "var(--surface-2)",
                      color:      showBodyFat ? "var(--text-hi)" : "var(--text-label)",
                      border: `1px solid ${showBodyFat ? "var(--raised-2)" : BD}`,
                      borderRadius:99, fontSize:11, fontWeight:900 }}>
                    📏 Body Fat %
                  </button>
                )}
                {/* ONE chip for every tape site, not one per site (features/body/02). The Navy
                    formula reads waist MINUS neck, so the distance between those two lines is
                    the formula's own input: seeing them together is what says whether a
                    body-fat move came from the waist dropping or the neck creeping up. Two
                    separate charts would hide exactly that. They share one axis because they
                    are all centimetres — no normalising, no second axis, because either would
                    make the gap between the lines mean nothing. */}
                {bodyMeasurements.length > 0 && (
                  <button onClick={() => { setShowTape(v => !v); setShowWeight(false); setShowBodyFat(false); }}
                    style={{ padding:"6px 13px",
                      background: showTape ? "var(--border)" : "var(--surface-2)",
                      color:      showTape ? "var(--text-hi)" : "var(--text-label)",
                      border: `1px solid ${showTape ? "var(--raised-2)" : BD}`,
                      borderRadius:99, fontSize:11, fontWeight:900 }}>
                    📐 Tape
                  </button>
                )}
                <div style={{ marginLeft:"auto", display:"flex", gap:6 }}>
                  {[["line","📈"],["bar","📊"]].map(([t, e]) => (
                    <button key={t} onClick={() => setChartType(t)}
                      style={{ padding:"6px 12px",
                        background: chartType === t ? "var(--border)" : "var(--surface-2)",
                        color:      chartType === t ? "var(--text-hi)" : "var(--text-label)",
                        border: `1px solid ${chartType === t ? "var(--raised-2)" : BD}`, borderRadius:8, fontSize:12 }}>
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:20, padding:"16px 8px 8px", marginBottom:16 }}>
                {chartsAvailable ? (
                  <ResponsiveContainer width="100%" height={200}>
                    {showTape ? (
                      /* Neck and waist (and hip when the readings have one) on ONE shared
                         centimetre axis — the gap between the lines is what the Navy formula
                         reads. Each site's raw readings are the thin line with dots and its
                         rolling average is the dashed line in the same colour, the same
                         raw-plus-average shape the weight and body-fat charts already use, over
                         the same TREND_MIN_POINTS window. */
                      <LineChart data={bodyFatChartData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                        <XAxis dataKey="date" tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <YAxis tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false} domain={["auto","auto"]}/>
                        <Tooltip formatter={(v, n) => [v + " cm", n]}/>
                        {TAPE_SERIES.filter(s => s.key !== "HIP" || tapeHasHip).map(s => (
                          <Line key={s.key} type="monotone" dataKey={s.key} stroke={rc(s.color)}
                            strokeWidth={1.5} dot={{ r:2.5, fill:rc(s.color) }} name={s.label} connectNulls={true}/>
                        ))}
                        {TAPE_SERIES.filter(s => s.key !== "HIP" || tapeHasHip).map(s => (
                          <Line key={s.avg} type="monotone" dataKey={s.avg} stroke={rc(s.color)}
                            strokeWidth={2.5} strokeDasharray="4 3" dot={false}
                            name={s.label + " avg"} connectNulls={true}/>
                        ))}
                      </LineChart>
                    ) : showBodyFat ? (
                      <LineChart data={bodyFatChartData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                        <XAxis dataKey="date" tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <YAxis tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false} domain={["auto","auto"]}/>
                        {/* Deliberately no colour-coding (features/body/01) — a single neutral
                            line for both the raw points and the rolling average, unlike weight's
                            cut/accent split above. */}
                        <Tooltip content={<BodyFatTooltip/>}/>
                        <Line type="monotone" dataKey="BODYFAT" stroke={rc("var(--text-mid)")} strokeWidth={1.5} dot={{ r:2.5, fill:rc("var(--text-mid)") }} name="Body fat %" connectNulls={true}/>
                        <Line type="monotone" dataKey="ROLLING" stroke={rc(A)} strokeWidth={2.5} dot={false} name="ROLLING" connectNulls={true}/>
                      </LineChart>
                    ) : showWeight ? (
                      <LineChart data={weightChartData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                        <XAxis dataKey="date" tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <YAxis tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false} domain={["auto","auto"]}/>
                        <Tooltip formatter={(v, n) => [v + " " + wUnit, n === "ROLLING" ? "7-day avg" : "Weight"]}/>
                        <Line type="monotone" dataKey="WEIGHT" stroke={rc("var(--cut)")} strokeWidth={1.5} dot={{ r:2.5, fill:rc("var(--cut)") }} name="Weight" connectNulls={true}/>
                        <Line type="monotone" dataKey="ROLLING" stroke={rc(A)} strokeWidth={2.5} dot={false} name="ROLLING" connectNulls={true}/>
                      </LineChart>
                    ) : chartType === "line" ? (
                      <LineChart data={chartData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                        <XAxis dataKey="date" tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <YAxis tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <Tooltip/>
                        {metrics.map(m => <Line key={m} type="monotone" dataKey={m} stroke={rc(MM[m].color)} strokeWidth={2.5} dot={false} name={m}/>)}
                      </LineChart>
                    ) : (
                      <BarChart data={chartData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                        <XAxis dataKey="date" tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <YAxis tick={{ fill:rc("var(--text-lo)"), fontSize:10 }} axisLine={false} tickLine={false}/>
                        <Tooltip/>
                        {metrics.map(m => <Bar key={m} dataKey={m} fill={rc(MM[m].color)} radius={[4,4,0,0]} name={m} maxBarSize={28}/>)}
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                ) : (
                  <div style={{ fontSize:11, color:"var(--text-label)", padding:"12px 8px" }}>Charts unavailable — Recharts CDN failed to load.</div>
                )}
              </div>

              {/* Change is always framed over a window, never a single most-recent-reading
                  delta (features/body/01) — no card at all when there isn't 30 days of span
                  to frame the change against yet, rather than falling back to a shorter,
                  noisier window. */}
              {showBodyFat && bodyFatChangeSinceLastMonth != null && (
                <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:14, padding:"12px 16px", marginBottom:16 }}>
                  <div style={{ fontSize:11, color:"var(--text-mid)" }}>
                    {bodyFatChangeSinceLastMonth < 0 ? "▼" : bodyFatChangeSinceLastMonth > 0 ? "▲" : "="}{" "}
                    {Math.abs(bodyFatChangeSinceLastMonth)} points of body fat vs {fmtDay(bodyFatWindowStartKey)}
                  </div>
                </div>
              )}

              <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, padding:"16px 18px", marginBottom:16 }}>
                {/* The header states DATES, never a day count (FL-005). Three windows on this
                    screen legitimately differ once the denominator stops being the row count, so
                    naming them is the fix — forcing the counts to agree would be a regression. */}
                <div style={{ fontSize:11, color:"var(--text-label)", letterSpacing:"0.12em", fontWeight:800, marginBottom:12 }}>
                  DAILY AVERAGE{avgWin ? ` · ${fmtRange(avgWin.from, avgWin.to).toUpperCase()}` : ""}
                </div>
                {avgRows.length > 0 ? (
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:8 }}>
                    {Object.entries(MM).map(([k, m]) => {
                      const avg = avgRows.reduce((a, d) => a + (d[m.key] || 0), 0) / avgRows.length;
                      return <Chip key={k} label={m.label.toUpperCase()} value={Math.round(avg) + m.unit} color={m.color}/>;
                    })}
                  </div>
                ) : (
                  /* FL-008 — day one, and any range with no complete day in it. The old code
                     rendered a confident "0 KCAL" here, which is worse than a blank: a wrong
                     number gets acted on. */
                  <div style={{ fontSize:12, color:"var(--text-lo)", lineHeight:1.5 }}>
                    No complete days yet. Your average starts once today has finished.
                  </div>
                )}
                {/* No footnote under the tiles. The two lines that were here said the same thing
                    twice ("· today not counted yet", then "Today isn't counted until it's done"),
                    and "7 of 7 days logged" only informs in the "5 of 7" case while the header
                    above already names the dates. "What you logged." was FL-007's residue: it was
                    meant to admit that a day where logging was abandoned still counts in full, and
                    three words never said it. That remains true of this card — no detector, no
                    exclusion, because dropping low days would delete the evidence of under-eating
                    this app exists to catch — it is just not reprinted under the numbers daily.
                    Today's exclusion stays visible: its row is below in DAY BY DAY tagged TODAY,
                    and the two headers carry two different end dates. */}
                {/* The weight figure (FL-002, founder decision Q4): this week's 7-day average
                    against the PREVIOUS 7-day average. Two non-overlapping windows, so it rests
                    on 14 days of data, and no average is ever differenced against itself — that
                    is what made the old first-to-last figure overstate by roughly 3x. No colour:
                    the old `diff <= 0 ? A : bulk` rewarded a lower number on a scale and painted
                    a gain orange during a bulk, with MODES sitting right there unconsulted. */}
                {(() => {
                  const t = weightTrendKg(weighIns, todayK);
                  if (!t) return filteredWeighIns.length > 0 ? (
                    <div style={{ marginTop:10, background:"var(--bg)", borderRadius:10, padding:"10px 14px" }}>
                      <div style={{ fontSize:10, color:"var(--text-label)", letterSpacing:"0.08em", fontWeight:800 }}>⚖️ WEIGHT</div>
                      <div style={{ fontSize:12, color:"var(--text-lo)", marginTop:2 }}>
                        {filteredWeighIns.length} weigh-{filteredWeighIns.length === 1 ? "in" : "ins"} in view.
                        Two weeks of weigh-ins and this shows which way you&rsquo;re going.
                      </div>
                    </div>
                  ) : null;
                  const kg = Math.round(wConv(Math.abs(t.kg)) * 10) / 10;
                  return (
                    <div style={{ marginTop:10, display:"flex", justifyContent:"space-between",
                      background:"var(--bg)", borderRadius:10, padding:"10px 14px", alignItems:"center" }}>
                      <div>
                        <div style={{ fontSize:10, color:"var(--text-label)", letterSpacing:"0.08em", fontWeight:800 }}>⚖️ WEIGHT, WEEK ON WEEK</div>
                        {/* No caption. "Averages, not single days — water and food still swing
                            this." repeated the line above (which already ends "· 7-day averages"),
                            then hedged the figure without saying what to do, with "this" naming
                            nothing. Seven-day averaging is what removes most of that swing. */}
                        <div style={{ fontSize:12, color:"var(--text-lo)", marginTop:2 }}>
                          {wConv(t.prior.kg).toFixed(1)}{wUnit} → {wConv(t.recent.kg).toFixed(1)}{wUnit} · 7-day averages
                        </div>
                      </div>
                      <div style={{ fontSize:15, fontWeight:900, color:"var(--text-hi)" }}>
                        {t.kg > 0 ? "+" : t.kg < 0 ? "−" : ""}{kg} {wUnit}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div style={{ background:CARD, border:`1px solid ${BD}`, borderRadius:18, overflow:"hidden" }}>
                {/* Dates, not a count. The old "N DAYS LOGGED" also counted days the app was
                    merely OPENED, not days with food in them — one edit, two findings. */}
                <div style={{ padding:"12px 18px 10px", fontSize:11, color:"var(--text-label)",
                  letterSpacing:"0.12em", fontWeight:800, borderBottom:`1px solid ${BD}` }}>
                  DAY BY DAY{win.from ? ` · ${fmtRange(win.from, win.to).toUpperCase()}` : ""}
                </div>
                {[...filtered].reverse().map((d, i) => (
                  <div key={d.date} style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
                    padding:"12px 16px", borderBottom: i < filtered.length - 1 ? `1px solid ${BD}` : "none", cursor:"pointer" }}
                    onClick={() => { setRange("DAY"); setDayIdx(history.findIndex(h => h.date === d.date)); }}>
                    <div>
                      <div style={{ fontSize:13, fontWeight:600, color:"var(--text-hi)" }}>
                        {fmtFull(d.date)}
                        {d.mode && <span style={{ fontSize:10, fontWeight:900, color: MODES[d.mode]?.color || A, marginLeft:8 }}>{MODES[d.mode]?.label}</span>}
                        {d.training && <span style={{ fontSize:10, color:A, marginLeft:6 }}>⚡</span>}
                        {/* The list runs to today; the average stops at yesterday. Marking the
                            one row that differs means nobody has to subtract two counts to
                            work out why (FL-005). */}
                        {d.date === todayK && <span style={{ fontSize:10, fontWeight:800, color:"var(--text-lo)", marginLeft:6, letterSpacing:"0.06em" }}>TODAY</span>}
                      </div>
                      {/* features/body/02 — weight and the day's tape reading join onto the
                          EXISTING sub-line by date. Six days in seven have no reading, so an
                          absent value renders as nothing at all: no dash, no separator, no
                          greyed placeholder, because on most rows that would read as missing
                          data rather than as a day nobody measured. Colours match the two
                          History chart series (weight = --cut, body fat = neutral), which is
                          identification, not valence — neither number is a change. */}
                      <div style={{ fontSize:11, color:"var(--text-lo)", marginTop:2 }}>
                        P:{Math.round(d.protein)}g · C:{Math.round(d.carbs)}g · F:{Math.round(d.fat)}g · 💧{d.water}
                        {weightOnDate[d.date] != null && (
                          <span style={{ color:"var(--cut)" }}> · ⚖️{wConv(weightOnDate[d.date])}{wUnit}</span>
                        )}
                        {measurementOnDate[d.date] && (
                          <span style={{ color:"var(--text-mid)" }}> · 📏{measurementOnDate[d.date].computed_bf}%</span>
                        )}
                      </div>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontSize:16, fontWeight:900, color:A }}>{Math.round(d.kcal)}</span>
                      <span style={{ fontSize:12, color:"var(--text-lo-2)" }}>›</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* FL-008 — name the window that is empty, and point at the data that does exist,
              rather than saying "no data" while the account plainly has some. */}
          {range !== "DAY" && filtered.length === 0 && (() => {
            const last = history.filter(hasIntake).slice(-1)[0];
            return (
              <div style={{ textAlign:"center", padding:"40px 18px", color:"var(--text-lo)", fontSize:14, lineHeight:1.6 }}>
                {win.from ? `Nothing logged between ${fmtRange(win.from, win.to)}.` : "Nothing logged yet."}
                {last && <><br/><span style={{ fontSize:12 }}>Your last logged day was {fmtDay(last.date)}.</span></>}
              </div>
            );
          })()}
        </>
      )}
    </div>
  );
}

// ── Achievements ──────────────────────────────────────────────

// What each badge counts. Shared by the badge check (App) and Achievements v2's progress line.
const badgeMetrics = hist => ({
  streak:   calcStreak(hist),
  logger:   hist.filter(d => d.logs?.length > 0).length,
  hydrated: hist.filter(d => (d.water || 0) >= 8).length,
});

function Achievements({ earnedBdgs, onBack }) {
  return (
    <div style={{ padding:"20px 16px 50px", maxWidth:500, margin:"0 auto" }}>
      <BackHdr title="ACHIEVEMENTS 🏆" onBack={onBack}/>
      <p style={{ color:"var(--text-mid)", fontSize:13, lineHeight:1.6, marginBottom:20 }}>
        ×2 progression: Bronze 3 → Silver 6 → Gold 12 → Platinum 24 → Diamond 48 → Elite 96
      </p>
      {BDGS.map(b => {
        const earned = TIERS.map((_, i) => earnedBdgs.includes(b.id + "_" + i));
        const top    = earned.lastIndexOf(true);
        return (
          <div key={b.id} style={{ background:CARD, border:`1px solid ${top >= 0 ? aA("22") : BD}`,
            borderRadius:18, padding:"16px 20px", marginBottom:12 }}>
            <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom:12 }}>
              <div style={{ fontSize:36 }}>{b.emoji}</div>
              <div>
                <div style={{ fontSize:16, fontWeight:800, color:"var(--text-hi)" }}>{b.name}</div>
                <div style={{ fontSize:12, color:"var(--text-label)", marginTop:2 }}>
                  {top >= 0
                    ? `${TIER_ICONS[top]} ${TIER_NAMES[top]} · ${TIERS[top]} ${b.desc}`
                    : `Not yet · first at ${TIERS[0]} ${b.desc}`}
                </div>
              </div>
            </div>
            <div style={{ display:"flex", gap:5 }}>
              {TIERS.map((t, i) => (
                <div key={i} style={{ flex:1, textAlign:"center", opacity: earned[i] ? 1 : 0.2 }}>
                  <div style={{ fontSize:16 }}>{TIER_ICONS[i]}</div>
                  <div style={{ fontSize:9, color: earned[i] ? A : "var(--text-lo-2)", marginTop:2, fontWeight: earned[i] ? 700 : 400 }}>{t}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {earnedBdgs.length === 0 && (
        <div style={{ textAlign:"center", padding:"30px 0", color:"var(--text-faint-2)", fontSize:13 }}>
          <div style={{ fontSize:36, marginBottom:10 }}>🏆</div>
          No badges yet — keep logging!
        </div>
      )}
    </div>
  );
}

// ── Badge celebrations (rarity-scaled) ────────────────────────
// Gold tier and above earn a full-screen fanfare; the number counts up and the
// overlay auto-dismisses after ~2.5s (tap to dismiss early). Daily streaks are a
// quiet chip pop (in the header) — this overlay is reserved for the rare events.
function BadgeFanfare({ badge, onDone }) {
  const { b, i } = badge;
  const target = TIERS[i];
  const [count, setCount] = useState(0);
  const [floaters] = useState(() => Array.from({ length: 18 }, (_, k) => ({
    x: 5 + Math.random() * 90, y: 5 + Math.random() * 90, size: 16 + Math.random() * 22,
    delay: Math.random() * 0.6, dur: 0.8 + Math.random() * 0.5,
    emoji: k % 5 === 0 ? "🎉" : k % 5 === 1 ? "🎊" : b.emoji,
  })));
  useEffect(() => {
    const dur = 900, start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / dur);
      setCount(Math.round(target * p));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line

  return (
    <div onClick={onDone} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.92)",
      display:"flex", alignItems:"center", justifyContent:"center", zIndex:1000, padding:24,
      animation:"bf_fade 0.18s ease-out" }}>
      <style>{`
        @keyframes bf_fade  { from{opacity:0} to{opacity:1} }
        @keyframes bf_float { from{transform:translateY(0) rotate(-12deg)} to{transform:translateY(-22px) rotate(12deg)} }
        @keyframes bf_pop   { 0%{transform:scale(0.3);opacity:0} 65%{transform:scale(1.18)} 100%{transform:scale(1);opacity:1} }
      `}</style>
      {floaters.map((f, k) => (
        <div key={k} style={{ position:"absolute", left:`${f.x}%`, top:`${f.y}%`, fontSize:f.size,
          pointerEvents:"none", userSelect:"none", opacity:0.85,
          animation:`bf_float ${f.dur}s ease-in-out infinite alternate`, animationDelay:`${f.delay}s` }}>
          {f.emoji}
        </div>
      ))}
      <div style={{ textAlign:"center", position:"relative", zIndex:1 }}>
        <div style={{ fontSize:96, lineHeight:1, animation:"bf_pop 0.45s cubic-bezier(0.34,1.56,0.64,1) both" }}>{b.emoji}</div>
        <div style={{ fontSize:11, color:A, letterSpacing:"0.12em", fontWeight:800, marginTop:8 }}>
          {TIER_ICONS[i]} {TIER_NAMES[i].toUpperCase()} UNLOCKED
        </div>
        <div style={{ fontSize:26, fontWeight:900, color:"var(--text-hi)", marginTop:6 }}>{b.name}</div>
        <div style={{ fontSize:60, fontWeight:900, color:A, lineHeight:1.1, marginTop:8,
          textShadow:`0 0 30px ${aA("88")}` }}>{count}</div>
        <div style={{ fontSize:13, color:"var(--text-label)", marginTop:2 }}>{b.desc}</div>
        <div style={{ fontSize:11, color:"var(--text-faint)", marginTop:20, letterSpacing:"0.08em" }}>tap to dismiss</div>
      </div>
    </div>
  );
}

// Daily streak → the quietest celebration: a small pip in the thumb zone (where the user is
// mid-log), not the off-screen header. Springs in, fades out, ~1.4s, never blocks the log flow.
function StreakPip({ streak, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 1400); return () => clearTimeout(t); }, []); // eslint-disable-line
  return (
    <div style={{ position:"fixed", left:0, right:0, bottom:96, display:"flex", justifyContent:"center",
      zIndex:1000, pointerEvents:"none" }}>
      <style>{`
        @keyframes pip_in  { 0%{transform:scale(0.5) translateY(8px);opacity:0} 55%{transform:scale(1.12)} 100%{transform:scale(1) translateY(0);opacity:1} }
        @keyframes pip_out { to{opacity:0;transform:translateY(-6px)} }
      `}</style>
      <div style={{ display:"flex", alignItems:"center", gap:7, background:CARD,
        border:`1px solid ${aA("44")}`, borderRadius:999, padding:"8px 14px",
        boxShadow:"0 6px 18px rgba(0,0,0,0.3)",
        animation:"pip_in 0.32s cubic-bezier(0.34,1.56,0.64,1), pip_out 0.3s ease-in 1.05s forwards" }}>
        <span style={{ fontSize:18 }}>🔥</span>
        <span style={{ fontSize:15, fontWeight:900, color:A }}>{streak}</span>
        <span style={{ fontSize:11, fontWeight:800, color:"var(--text-label)", letterSpacing:"0.08em" }}>DAY STREAK</span>
      </div>
    </div>
  );
}

// Bronze / Silver badge → a quiet bottom toast, no overlay. Auto-dismisses ~2.8s.
function BadgeToast({ badge, onDone }) {
  const { b, i } = badge;
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, []); // eslint-disable-line
  return (
    <div onClick={onDone} style={{ position:"fixed", left:0, right:0, bottom:24, display:"flex",
      justifyContent:"center", zIndex:1000, pointerEvents:"none", padding:"0 16px" }}>
      <style>{`@keyframes bt_in { 0%{transform:translateY(20px);opacity:0} 100%{transform:translateY(0);opacity:1} }`}</style>
      <div style={{ pointerEvents:"auto", display:"flex", alignItems:"center", gap:10, background:CARD,
        border:`1px solid ${aA("44")}`, borderRadius:999, padding:"10px 16px", maxWidth:"100%",
        boxShadow:"0 8px 24px rgba(0,0,0,0.35)", animation:"bt_in 0.3s ease-out" }}>
        <span style={{ fontSize:22 }}>{b.emoji}</span>
        <div style={{ textAlign:"left" }}>
          <div style={{ fontSize:10, color:A, fontWeight:800, letterSpacing:"0.1em" }}>
            {TIER_ICONS[i]} {TIER_NAMES[i].toUpperCase()}
          </div>
          <div style={{ fontSize:13, fontWeight:900, color:"var(--text-hi)" }}>{b.name}</div>
        </div>
      </div>
    </div>
  );
}

// Plain text toast — the badge one carries a tier and an emoji, this one just says a
// thing and goes away. Same dismiss-on-tap and the same 2.8s as BadgeToast.
function NoteToast({ text, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2800); return () => clearTimeout(t); }, []); // eslint-disable-line
  return (
    <div onClick={onDone} style={{ position:"fixed", left:0, right:0, bottom:24, display:"flex",
      justifyContent:"center", zIndex:1000, pointerEvents:"none", padding:"0 16px" }}>
      <style>{`@keyframes bt_in { 0%{transform:translateY(20px);opacity:0} 100%{transform:translateY(0);opacity:1} }`}</style>
      <div style={{ pointerEvents:"auto", background:CARD, border:`1px solid ${aA("44")}`,
        borderRadius:999, padding:"10px 16px", maxWidth:"100%", textAlign:"center",
        boxShadow:"0 8px 24px rgba(0,0,0,0.35)", animation:"bt_in 0.3s ease-out",
        fontSize:12.5, fontWeight:800, color:"var(--text-hi)" }}>
        {text}
      </div>
    </div>
  );
}

// ── Root ──────────────────────────────────────────────────────

// ═════════════════════════════════════════════════════════════════════════════
// ██  UI v2 — "Instrument"  (design/v2/HANDOVER.md is the source of truth)
// ═════════════════════════════════════════════════════════════════════════════
// Built ALONGSIDE v1. Since v122 v2 is the DEFAULT; v1 (Dashboard / ProfileScreen) is untouched.
// On the live site v2 is the ONLY UI (since v126): ?ui=v1 does nothing and an old opt-out is cleared.
// On a local dev server ?ui=v1 / ?ui=v2 still switch, because the e2e v1 specs need the old screens.
// Both screens receive exactly the same App state and handlers as v1, so no logic is
// duplicated: v2 is presentation only. Each region below is owned by one slice of work.

const UI_V2 = (() => {
  try {
    if (typeof location === "undefined") return true;
    if (!IS_LOCAL) { localStorage.removeItem("ui_v2"); return true; }
    const q = new URLSearchParams(location.search).get("ui");
    if (q === "v2") localStorage.removeItem("ui_v2");
    if (q === "v1") localStorage.setItem("ui_v2", "0");
    return localStorage.getItem("ui_v2") !== "0";
  } catch { return true; }
})();

// ── V2 FOUNDATION: tokens (§2.1), fonts (§2.2) ───────────────────────────────
// Tokens are scoped to .ui-v2 so they cannot leak into v1. Light is the default (as v1);
// dark follows the OS unless the user picked light, or is forced by data-theme="dark".
// Light --teal / --good / --over are PROPOSED values (open decision O2) — derived to
// ≥4.5:1 as text on --panel-2 (#f8fafb); check with the owner before the flip.
const V2_DARK = `
  --stage:#0d1114; --panel:#1c2327; --panel-2:#232c31; --well:#11171a; --well-shadow:none;
  --panel-shadow:none;
  --ink:#dbe2df; --dim:#7f8c8e; --faint:#3a464c; --hair:#2c363b;
  --amber:#ffb23e; --amber-on:#1d1406; --amber-ink:#ffb23e; --amber-mark:#ffb23e;
  --amber-bg:#2a2012; --amber-edge:#4d3714;
  --rust:#c9836f; --teal:#7cbfb4; --teal-bg:#15302d; --teal-edge:#275049;
  --good:#8cc47a; --over:#e8604c; --scrim:rgba(5,8,10,.62);
  color-scheme: dark;`;
const V2_LIGHT = `
  --stage:#c5ced4; --panel:#e6ebee; --panel-2:#f8fafb; --well:#dce2e6;
  --well-shadow:inset 0 1px 2px rgba(25,40,52,.14); --panel-shadow:0 1px 2px rgba(25,40,52,.10);
  --ink:#1e2529; --dim:#56626a; --faint:#b3bec4; --hair:#d2d9dd;
  --amber:#ffb23e; --amber-on:#1d1406; --amber-ink:#9a5a00; --amber-mark:#b86e00;
  --amber-bg:#fff1d9; --amber-edge:#e9c58c;
  --rust:#b0412e; --teal:#1f7a6e; --teal-bg:#dcefeb; --teal-edge:#9fcfc6;
  --good:#2e7d32; --over:#cf2b1a; --scrim:rgba(20,30,38,.45);
  color-scheme: light;`;
const V2_FONT = {
  cond: '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif',
  body: 'Barlow, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
};
const V2_CSS = `
  .ui-v2 { ${V2_LIGHT} }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ui-v2 { ${V2_DARK} } }
  :root[data-theme="dark"] .ui-v2 { ${V2_DARK} }
  .ui-v2 { background: var(--panel); color: var(--ink); font-family: ${V2_FONT.body}; }
  .ui-v2 .v2-num { font-family: ${V2_FONT.mono}; font-variant-numeric: tabular-nums; }
  .ui-v2 .v2-label { font-family: ${V2_FONT.mono}; font-weight: 600; font-size: 10px;
    letter-spacing: .14em; text-transform: uppercase; color: var(--dim); }
  .ui-v2 button { font-family: inherit; color: inherit; }
  .ui-v2 input { font-family: ${V2_FONT.mono}; font-variant-numeric: tabular-nums; }
  .ui-v2 :focus-visible { outline: 2px solid var(--amber-mark); outline-offset: 2px; }
`;
// Fonts load from Google; offline they fall back to the stacks above (sw.js passes
// googleapis through and caches gstatic).
const V2_FONTS_HREF = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap";

function V2Styles() {
  useEffect(() => {
    if (document.getElementById("v2-fonts")) return;
    const l = document.createElement("link");
    l.id = "v2-fonts"; l.rel = "stylesheet"; l.href = V2_FONTS_HREF;
    document.head.appendChild(l);
  }, []);
  return <style>{V2_CSS}</style>;
}

// ── V2 FOUNDATION: icons (§2.4, D12) — the 15-icon line set from mockups/icons.html ──
// One meaning per icon. `filled` is only for the saved bookmark.
const V2_ICONS = {
  settings: `<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>`,
  history:  `<path d="M4 20h16"/><path d="M7 16v-4M12 16V6M17 16V9"/>`,
  trophy:   `<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5.5v1.5A3 3 0 0 0 8.5 10.5M16 6h2.5v1.5a3 3 0 0 1-3 3"/><path d="M12 13v5M8.5 20h7"/>`,
  sparkle:  `<path d="M11 4l1.7 4.8L17.5 10.5l-4.8 1.7L11 17l-1.7-4.8L4.5 10.5l4.8-1.7z"/><path d="M18.5 15v5M16 17.5h5"/>`,
  bookmark: `<path d="M7 4h10v16l-5-3.5L7 20z"/>`,
  warning:  `<path d="M10.3 4.9 3.2 17.5A2 2 0 0 0 4.9 20.5h14.2a2 2 0 0 0 1.7-3L13.7 4.9a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 17h.01"/>`,
  check:    `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
  pencil:   `<path d="M15 5l4 4L9 19H5v-4z"/><path d="M13 7l4 4"/>`,
  x:        `<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  camera:   `<path d="M4 8.5a1.5 1.5 0 0 1 1.5-1.5H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><circle cx="12" cy="13" r="3.5"/>`,
  photos:   `<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9.5" cy="10" r="1.5"/><path d="M20 15.5l-4.5-4.5L7 19"/>`,
  mic:      `<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v3.5"/>`,
  lock:     `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`,
  flame:    `<path d="M12 20.5a6 6 0 0 0 6-6c0-3.8-2.6-6-4-10-1.9 1.7-3 3.7-3 6-1-.8-1.5-1.8-1.6-3C7.6 9.3 6 11.7 6 14.5a6 6 0 0 0 6 6z"/>`,
  water:    `<path d="M12 3.8c3 3.6 6 6.9 6 10.2a6 6 0 0 1-12 0c0-3.3 3-6.6 6-10.2z"/>`,
};
function Icon({ name, size = 20, filled = false, title, style }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={filled ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : "true"}
      style={{ flexShrink: 0, display: "block", ...style }}
      dangerouslySetInnerHTML={{ __html: (title ? `<title>${title}</title>` : "") + (V2_ICONS[name] || "") }}/>
  );
}

// ── V2 FOUNDATION: shared primitives (§2.3) — use these instead of pasting card styles ──
// Panel: one raised group. `well` gives the recessed variant (gauge well, inputs).
function Panel({ children, well = false, pad = 16, style, ...rest }) {
  return (
    <div {...rest} style={{ background: well ? "var(--well)" : "var(--panel-2)",
      boxShadow: well ? "var(--well-shadow)" : "var(--panel-shadow)",
      borderRadius: 16, padding: pad, ...style }}>{children}</div>
  );
}
// Label: micro-label. Uppercase comes from CSS — type the text in normal case.
function Label({ children, color, style, ...rest }) {
  return <span {...rest} className="v2-label" style={{ ...(color ? { color } : {}), ...style }}>{children}</span>;
}
// Num: every figure is mono, tabular.
function Num({ children, size = 15, weight = 500, color, style, ...rest }) {
  return <span {...rest} className="v2-num" style={{ fontSize: size, fontWeight: weight,
    ...(color ? { color } : {}), ...style }}>{children}</span>;
}
const v2fmt = n => Math.round(Number(n) || 0).toLocaleString("en-GB");
// Buttons
const V2_BTN = {
  primary: { background: "var(--amber)", color: "var(--amber-on)", border: "none", borderRadius: 10,
    fontFamily: V2_FONT.cond, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase",
    minHeight: 40, padding: "0 16px", cursor: "pointer" },
  outline: { background: "var(--amber-bg)", color: "var(--amber-ink)", border: "1px solid var(--amber-edge)",
    borderRadius: 10, fontFamily: V2_FONT.cond, fontWeight: 700, letterSpacing: ".04em",
    textTransform: "uppercase", minHeight: 40, padding: "0 16px", cursor: "pointer" },
  quiet: { background: "transparent", color: "var(--ink)", border: "1px solid var(--hair)", borderRadius: 10,
    fontFamily: V2_FONT.cond, fontWeight: 600, letterSpacing: ".04em", textTransform: "uppercase",
    minHeight: 40, padding: "0 14px", cursor: "pointer" },
  text: { background: "transparent", border: "none", color: "var(--dim)", padding: "6px 4px",
    fontFamily: V2_FONT.body, fontSize: 13, cursor: "pointer" },
};
const V2_INPUT = { background: "var(--well)", boxShadow: "var(--well-shadow)", border: "1px solid var(--hair)",
  borderRadius: 8, color: "var(--ink)", padding: "9px 10px", fontSize: 15, width: "100%", outline: "none" };
// Bottom sheet over a dimmed screen (break-due, early-return confirm, …).
function V2Sheet({ children, onScrim, label }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={label}
      onClick={e => { if (e.target === e.currentTarget && onScrim) onScrim(); }}
      style={{ position: "fixed", inset: 0, zIndex: 900, background: "var(--scrim)",
        display: "flex", alignItems: "flex-end", justifyContent: "center" }}>
      <div style={{ width: "100%", maxWidth: 480, background: "var(--panel-2)", color: "var(--ink)",
        borderRadius: "18px 18px 0 0", padding: "22px 20px calc(22px + env(safe-area-inset-bottom))" }}>
        {children}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION A — GAUGE · TARGET/EATEN · MACROS (§3.4–3.6, §4, D2–D4, D17, D19)
// ─────────────────────────────────────────────────────────────────────────────
// Spec: features/dashboard/07-gauge.feature, features/targets/02 (v2 scenarios).
// Pure presentation over App's props (totals, targets, mode, prof, …).
//
// Layout note: TARGET · EATEN sit INSIDE the gauge well, as in every mockup, so V2Gauge
// renders <V2TargetPair>. V2TargetEaten is kept (the shell calls it) but renders nothing,
// which leaves the caution strip directly under the whole gauge (O1 proposal).

// Gauge geometry, from mockups/a2.html: viewBox 0 -12 320 186, centre (160,150), r 138.
const V2G = { cx: 160, cy: 150, r: 138 };
const v2gPt = (f, r) => {           // f: 0 = E (left), 1 = F (right)
  const t = Math.PI * (1 - f);
  return [V2G.cx + r * Math.cos(t), V2G.cy - r * Math.sin(t)];
};
const v2gXY = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;

// The gauge's state (§4).
//   band: "good" | "amber" | "over" (CUT only) | "neutral" (MAINTAIN / BULK, D19)
//   fill: eaten / target, capped at 1 — no over-zone past F (D17)
function v2GaugeState(eaten, target, mode) {
  const e = Math.round(Number(eaten) || 0);
  const t = Math.round(Number(target) || 0);
  const overBy = e - t;                                        // > 0 means over
  const fill = t > 0 ? Math.max(0, Math.min(1, e / t)) : 0;
  let band = "neutral";
  if (mode === "cut") band = overBy <= 0 ? "good" : overBy <= 250 ? "amber" : "over";
  const mark = { good: "var(--good)", amber: "var(--amber-mark)", over: "var(--over)", neutral: "var(--dim)" }[band];
  const text = { good: "var(--ink)", amber: "var(--amber-ink)", over: "var(--over)", neutral: "var(--ink)" }[band];
  return { over: overBy > 0, left: Math.abs(overBy), fill, band, mark, text };
}

// "Auto would be N" — the automatic target for this mode. App doesn't hand v2 its baseTargets,
// so derive it the way App does (calcTargets with the applied workout bonus, which targets
// carries as `bonus`). An `autoKcal` prop wins if App ever passes one.
function v2AutoKcal({ autoKcal, isCustomMode, targets, prof, mode, tdeeAdj }) {
  if (autoKcal != null) return autoKcal;
  if (!isCustomMode) return targets.kcal;
  try {
    return calcTargets(prof || DEF_PROFILE, MODES[mode] ? mode : "cut", targets.bonus || 0, tdeeAdj || 0, 0).kcal;
  } catch { return null; }
}

function V2Gauge(props) {
  const { totals, targets, mode } = props;
  const g = v2GaugeState(totals.kcal, targets.kcal, mode);
  const end = v2gPt(g.fill, V2G.r);
  // Pointer: a small triangle just outside the arc, pointing in at it. At F it points left.
  const tip = v2gPt(g.fill, V2G.r + 5), base = v2gPt(g.fill, V2G.r + 16);
  const ang = Math.PI * (1 - g.fill), px = 5 * Math.sin(ang), py = 5 * Math.cos(ang);
  const pointer = `M${v2gXY(tip)} L${v2gXY([base[0] + px, base[1] + py])} L${v2gXY([base[0] - px, base[1] - py])} Z`;
  const ticks = Array.from({ length: 11 }, (_, i) => {
    const f = i / 10, a = v2gPt(f, 130), b = v2gPt(f, i === 0 || i === 10 ? 114 : 118);
    return <line key={i} x1={a[0].toFixed(1)} y1={a[1].toFixed(1)} x2={b[0].toFixed(1)} y2={b[1].toFixed(1)}
      style={{ stroke: i === 5 ? "color-mix(in srgb, var(--faint) 55%, var(--dim))" : "var(--faint)" }}/>;
  });
  const caption = g.over ? "over" : "still to go";
  return (
    <Panel well pad="14px 16px 18px" data-testid="v2-gauge" data-band={g.band} data-fill={g.fill.toFixed(3)}
      style={{ borderRadius: 22 }} role="group" aria-label={`${v2fmt(g.left)} kcal ${caption}`}>
      <svg viewBox="0 -12 320 186" aria-hidden="true" style={{ display: "block", width: "100%", height: "auto" }}>
        <g strokeWidth="2" strokeLinecap="round">{ticks}</g>
        <path d="M22 150 A 138 138 0 0 1 298 150" fill="none" strokeWidth="4" style={{ stroke: "var(--hair)" }}/>
        {g.fill > 0 && (
          <path data-testid="v2-gauge-arc" d={`M22 150 A 138 138 0 0 1 ${v2gXY(end)}`} fill="none" strokeWidth="4"
            style={{ stroke: g.mark }}/>
        )}
        <path data-testid="v2-gauge-pointer" d={pointer} style={{ fill: g.mark }}/>
        <text x="16" y="172" style={{ fill: "var(--dim)", fontFamily: V2_FONT.mono, fontSize: 12, fontWeight: 700 }}>E</text>
        <text x="296" y="172" style={{ fill: "var(--dim)", fontFamily: V2_FONT.mono, fontSize: 12, fontWeight: 700 }}>F</text>
      </svg>
      <div style={{ textAlign: "center", marginTop: -86, position: "relative" }}>
        <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6, color: g.text }}>
          <Num data-testid="v2-gauge-readout" size={68} weight={600}
            style={{ lineHeight: 1, letterSpacing: "-.04em" }}>{v2fmt(g.left)}</Num>
          <Num size={15} weight={500}>kcal</Num>
        </span>
        <span data-testid="v2-gauge-caption" style={{ display: "block", fontFamily: V2_FONT.body, fontWeight: 500,
          fontSize: 14, marginTop: 4, color: g.over ? "var(--ink)" : "var(--dim)" }}>{caption}</span>
      </div>
      <V2TargetPair {...props}/>
    </Panel>
  );
}

// TARGET · EATEN, centred, no sum (D3). TARGET opens the inline override (D4, targets/02) with
// v1's behaviour (Enter/blur commits, Escape cancels) plus "Auto would be N · Use auto".
// It calls onSetCustomKcal exactly as v1's pill does (so bug B4 behaves as in v1).
function V2TargetPair(props) {
  const { totals, targets, onSetCustomKcal = () => {}, isCustomMode } = props;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState("");
  const cancelled = React.useRef(false);
  const auto = v2AutoKcal(props);

  const open = () => { cancelled.current = false; setVal(String(targets.kcal)); setEditing(true); };
  const commit = () => {
    if (cancelled.current) { cancelled.current = false; return; }
    const v = parseInt(val, 10);
    // Unchanged → the target stays as it was (targets/02 "taps away without changing").
    if (v > 0 && v !== targets.kcal) { haptic(); onSetCustomKcal(v); }
    setEditing(false);
  };
  const useAuto = () => { cancelled.current = true; haptic(); onSetCustomKcal(null); setEditing(false); };

  const lab = { fontFamily: V2_FONT.mono, fontWeight: 600, fontSize: 10, letterSpacing: ".16em",
    textTransform: "uppercase", color: "var(--dim)", textAlign: "center" };
  const fig = { display: "block", fontFamily: V2_FONT.mono, fontWeight: 500, fontSize: 17,
    fontVariantNumeric: "tabular-nums", letterSpacing: 0, textTransform: "none", color: "var(--ink)", marginTop: 4 };
  return (
    <div data-testid="v2-target-eaten">
      <div style={{ display: "flex", justifyContent: "center", gap: 44, marginTop: 20 }}>
        <div style={{ ...lab, ...(editing ? { color: "var(--amber-ink)" } : {}) }}>
          <span id="v2-target-label">Target</span>
          {editing ? (
            <input data-testid="v2-target-input" aria-labelledby="v2-target-label"
              type="number" inputMode="numeric" value={val} autoFocus
              onChange={e => setVal(e.target.value)} onBlur={commit}
              onFocus={e => e.target.select()}
              onKeyDown={e => {
                if (e.key === "Enter") e.target.blur();
                if (e.key === "Escape") { cancelled.current = true; setEditing(false); }
              }}
              style={{ ...fig, width: "6ch", margin: "4px auto 0", padding: 0, textAlign: "center",
                background: "none", border: "none", borderBottom: "2px solid var(--amber-ink)", borderRadius: 0,
                color: "var(--amber-ink)", outline: "none", MozAppearance: "textfield" }}/>
          ) : (
            <button data-testid="v2-target" data-custom={isCustomMode ? "1" : "0"} onClick={open}
              aria-label={`Target ${v2fmt(targets.kcal)} kcal, tap to set your own`}
              style={{ ...fig, background: "none", border: "none", padding: 0, cursor: "pointer",
                textDecoration: "underline dashed", textDecorationColor: "var(--dim)",
                textDecorationThickness: 1, textUnderlineOffset: 6 }}>{v2fmt(targets.kcal)}</button>
          )}
        </div>
        <div style={lab}>
          <span>Eaten</span>
          <span data-testid="v2-eaten" style={fig}>{v2fmt(totals.kcal)}</span>
        </div>
      </div>
      {editing && (
        <div data-testid="v2-target-edit" style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
          marginTop: 18, paddingTop: 12, borderTop: "1px solid var(--faint)",
          fontFamily: V2_FONT.body, fontSize: 13, color: "var(--dim)" }}>
          <span>Auto would be <Num data-testid="v2-target-auto" size={13} color="var(--ink)">{auto != null ? v2fmt(auto) : "–"}</Num></span>
          {isCustomMode && (
            <button data-testid="v2-target-use-auto" onMouseDown={e => e.preventDefault()} onClick={useAuto}
              style={{ background: "none", border: "none", padding: "6px 0", cursor: "pointer",
                fontFamily: V2_FONT.body, fontWeight: 600, fontSize: 13, color: "var(--amber-ink)" }}>Use auto</button>
          )}
        </div>
      )}
    </div>
  );
}
function V2TargetEaten() {
  return null;   // rendered inside the gauge well by V2Gauge (see the note at the top of REGION A)
}

// Macro tapes: PRO · CARB · FAT on one row. Neutral fill, amber pointer, no good/bad colour.
function V2Tape({ id, label, value, target }) {
  const v = Math.round(Number(value) || 0), t = Math.round(Number(target) || 0);
  const pct = t > 0 ? Math.max(0, Math.min(100, (v / t) * 100)) : 0;
  return (
    <div data-testid={`v2-macro-${id}`} data-pct={pct.toFixed(1)} style={{ minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: V2_FONT.mono, fontWeight: 600,
        fontSize: 11, letterSpacing: ".14em", color: "var(--dim)" }}>
        <span style={{ textTransform: "uppercase" }}>{label}</span><span>g</span>
      </div>
      <div data-testid={`v2-macro-${id}-value`} className="v2-num" style={{ fontSize: 15, fontWeight: 500, marginTop: 6, color: "var(--ink)" }}>
        {v}<span style={{ color: "var(--dim)", fontSize: 12 }}>/{t}</span>
      </div>
      <div aria-hidden="true" style={{ height: 16, marginTop: 6, position: "relative",
        background: "repeating-linear-gradient(90deg, var(--faint) 0 1px, transparent 1px 10%) bottom / 100% 6px no-repeat" }}>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: "var(--faint)" }}/>
        <div style={{ position: "absolute", left: 0, bottom: 0, height: 6, width: `${pct}%`,
          background: "var(--ink)", opacity: .85, transition: "width .4s" }}/>
        <div data-testid={`v2-macro-${id}-pointer`} style={{ position: "absolute", top: 0, left: `${pct}%`, width: 0, height: 0,
          borderLeft: "5px solid transparent", borderRight: "5px solid transparent",
          borderTop: "6px solid var(--amber-mark)", transform: "translateX(-5px)", transition: "left .4s" }}/>
      </div>
    </div>
  );
}
function V2Macros({ totals, targets }) {
  return (
    <div data-testid="v2-macros" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, paddingTop: 8 }}>
      <V2Tape id="protein" label="Pro"  value={totals.protein} target={targets.protein}/>
      <V2Tape id="carbs"   label="Carb" value={totals.carbs}   target={targets.carbs}/>
      <V2Tape id="fat"     label="Fat"  value={totals.fat}     target={targets.fat}/>
    </div>
  );
}
function V2CopyStats({ onCopyStats, copyFoods = false, onToggleCopyFoods = () => {} }) {
  if (!onCopyStats) return null;
  return (
    <div style={{ alignSelf: "flex-end", display: "flex", alignItems: "center", gap: 12, marginTop: -4 }}>
    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 36, cursor: "pointer",
      fontFamily: V2_FONT.mono, fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--dim)" }}>
      <input type="checkbox" data-testid="v2-copy-foods" checked={copyFoods}
        onChange={e => onToggleCopyFoods(e.target.checked)}
        style={{ width: 16, height: 16, margin: 0, accentColor: "var(--amber)" }}/>
      Include foods
    </label>
    <button type="button" data-testid="v2-copy-stats" onClick={onCopyStats}
      style={{ background: "none", border: "1px solid var(--hair)", borderRadius: 999,
        color: "var(--dim)", fontFamily: V2_FONT.mono, fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase",
        padding: "8px 14px", minHeight: 36 }}>
      ⧉ Copy stats
    </button>
    </div>
  );
}
// ── end REGION A ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION B — LOG FOOD · QUICK ADD · MEAL ROWS + INLINE EDITOR (§3.7–3.8, §5, D7, D8)
// ─────────────────────────────────────────────────────────────────────────────
// Spec: features/logging/11-tap-row-to-edit.feature · e2e/v2-meals.spec.js
// Presentation only: every write goes through App's handlers (updateLog, removeLog, addToQA),
// and the re-estimate reuses AI_REESTIMATE_PROMPT + callAIJson exactly as v1's EntryEditor does.

const V2_CHIP = { fontFamily: V2_FONT.mono, fontWeight: 700, fontSize: 9, letterSpacing: ".1em",
  border: "1px solid currentColor", borderRadius: 4, padding: "2px 4px", lineHeight: 1 };

// The AI log's v1 colour tokens, re-pointed at v2 ones inside the drop-down, so the existing
// flow (photos, voice, follow-ups, reuse, items, totals) reads as v2 without being rewritten.
const V2_AILOG_VARS = {
  "--bg": "var(--well)", "--surface": "var(--panel-2)", "--surface-2": "var(--well)",
  "--border": "var(--hair)", "--border-strong": "var(--faint)", "--accent": "var(--amber-ink)",
  "--text-hi": "var(--ink)", "--text-mid": "var(--dim)", "--text-mid-6": "var(--ink)",
  "--text-label": "var(--dim)", "--text-lo-2": "var(--dim)",
  "--cut": "var(--ink)", "--warn": "var(--ink)", "--bulk": "var(--ink)",
};

// QUICK ADD's drop-down: saved meals in the meal-row grammar. Tap a meal to log it; pencil to
// edit, x to forget; "New meal" opens the meal form (v2-styled). Same storage as v1 QuickAdd.
function V2QuickAddPanel({ meals = [], setMeals, onForget = () => {}, onAdd, isPremium, onPremiumGate }) {
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null);             // null | { meal, index }
  const indexed  = meals.map((m, i) => ({ ...m, _i: i }));
  const filtered = indexed.filter(m => m.name.toLowerCase().includes(search.trim().toLowerCase()));
  const saveForm = saved => {
    if (form.index != null) {
      const u = [...meals]; u[form.index] = saved; setMeals(u);
      if (form.meal && form.meal.name !== saved.name) onForget(form.meal.name);   // rename = new row
    } else setMeals([...meals, saved]);
    setForm(null);
  };
  const iconBtn = { background: "none", border: "none", color: "var(--dim)", width: 36, height: 36,
    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, padding: 0 };
  return (
    <div data-testid="v2-quick">
      {form && <MealForm v2 meal={form.meal} onSave={saveForm} onCancel={() => setForm(null)}
        isPremium={isPremium} onPremiumGate={onPremiumGate}/>}
      <div style={{ display: "flex", gap: 8 }}>
        <input value={search} onChange={e => setSearch(e.target.value)} aria-label="Search saved meals"
          placeholder="Search saved meals" style={{ ...V2_INPUT, flex: 1, fontFamily: V2_FONT.body }}/>
        <button type="button" data-testid="v2-quick-new" onClick={() => setForm({ meal: null, index: null })}
          style={{ ...V2_BTN.outline, flexShrink: 0, fontSize: 14 }}>New meal</button>
      </div>
      <div style={{ marginTop: 10 }}>
        {filtered.map((m, k) => (
          <div key={m._i} data-testid="v2-quick-row" style={{ display: "flex", alignItems: "center", gap: 4,
            borderTop: k ? "1px solid var(--hair)" : "none" }}>
            <button type="button" onClick={() => { haptic(); onAdd(m); }} aria-label={`Log ${m.name}`}
              style={{ flex: 1, minWidth: 0, background: "none", border: "none", textAlign: "left", padding: "11px 0",
                display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "block", fontSize: 15, fontWeight: 500, color: "var(--ink)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</span>
                <span className="v2-num" style={{ display: "block", fontSize: 11, color: "var(--dim)", marginTop: 2 }}>
                  <b style={{ color: "var(--ink)", fontWeight: 600 }}>P {Math.round(m.protein)}</b> · C {Math.round(m.carbs)} · F {Math.round(m.fat)}
                </span>
              </span>
              <Num size={16} color="var(--ink)">{v2fmt(m.kcal)}</Num>
            </button>
            <button type="button" aria-label={`Edit ${m.name}`} style={iconBtn}
              onClick={() => setForm({ meal: m, index: m._i })}><Icon name="pencil" size={17}/></button>
            <button type="button" aria-label={`Forget ${m.name}`} style={iconBtn}
              onClick={() => { haptic(); setMeals(meals.filter((_, i) => i !== m._i)); onForget(m.name); }}>
              <Icon name="x" size={17}/></button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div data-testid="v2-quick-empty" style={{ color: "var(--dim)", fontSize: 13, padding: "14px 0 4px" }}>
            {meals.length ? "No saved meal matches that." : "No saved meals yet. Save one from a meal row, or add one here."}
          </div>
        )}
      </div>
    </div>
  );
}

// LOG FOOD opens the AI log as a drop-down right here on Today — no separate screen. The panel
// holds the text box and a strip of real buttons (mic · camera · photos) plus Analyse.
function V2LogButtons({ setView, authState, onPremiumGate = () => {}, onAddLog, pastDays = [], meals = [],
    setMeals, onForget = () => {} }) {
  const isPremium = authState === "premium";
  const [panel, setPanel] = useState(null);           // null | "ai" | "quick" — one open at a time
  const open = panel === "ai";
  const setOpen = f => setPanel(p => (typeof f === "function" ? f(p === "ai") : f) ? "ai" : null);
  const quickInline = !!(onAddLog && setMeals);
  const quickAdd = () => quickInline ? setPanel(p => p === "quick" ? null : "quick") : setView("quick");
  // Free users: as v1 Dashboard — the AI log is premium, so the tap opens the premium gate.
  const logFood = () => {
    if (!isPremium) return onPremiumGate({ emoji: "🤖", name: "AI LOG" });
    if (!onAddLog) return setView("ai");       // older App wiring: fall back to the screen
    setOpen(o => !o);
  };
  return (
    <div>
      <div data-testid="v2-log-buttons" style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button type="button" data-testid="v2-log-food" onClick={logFood}
          aria-label={isPremium ? "Log food" : "Log food (premium)"}
          aria-expanded={isPremium ? open : undefined} aria-controls="v2-ailog-panel"
          style={{ flex: 1, minWidth: 0, height: 60, borderRadius: 14, border: "none", cursor: "pointer",
            background: "var(--amber)", color: "var(--amber-on)", display: "flex", alignItems: "center",
            gap: 10, padding: "0 16px 0 18px", overflow: "hidden" }}>
          <span style={{ fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 22, letterSpacing: ".06em",
            textTransform: "uppercase", flex: 1, textAlign: "left", whiteSpace: "nowrap" }}>Log food</span>
          {/* Free users: the lock takes the AI chip's place. */}
          {!isPremium ? <span data-testid="v2-log-food-lock" style={{ display: "flex" }}><Icon name="lock" size={16}/></span>
            : open ? <Icon name="x" size={18}/> : <span style={V2_CHIP}>AI</span>}
        </button>
        <button type="button" data-testid="v2-quick-add" onClick={quickAdd}
          aria-label="Quick add, saved meals" aria-expanded={quickInline ? panel === "quick" : undefined}
          style={{ width: 104, height: 60, flexShrink: 0, borderRadius: 14, cursor: "pointer",
            background: "var(--amber-bg)", border: "1px solid var(--amber-edge)", color: "var(--amber-ink)",
            display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: 0 }}>
          <span style={{ fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 15, letterSpacing: ".1em",
            textTransform: "uppercase" }}>Quick add</span>
          <span style={{ fontFamily: V2_FONT.mono, fontSize: 10, letterSpacing: ".04em", marginTop: 1,
            opacity: .75 }}>{panel === "quick" ? "close" : "saved meals"}</span>
        </button>
      </div>
      {panel === "quick" && (
        <Panel id="v2-quick-panel" style={{ marginTop: 8 }}>
          <V2QuickAddPanel meals={meals} setMeals={setMeals} onForget={onForget}
            isPremium={isPremium} onPremiumGate={onPremiumGate}
            onAdd={m => { onAddLog({ name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat }); setPanel(null); }}/>
        </Panel>
      )}
      {open && (
        <Panel id="v2-ailog-panel" style={{ marginTop: 8 }}>
          <AILog inline onAdd={onAddLog} onBack={() => setOpen(false)} pastDays={pastDays} meals={meals}/>
        </Panel>
      )}
    </div>
  );
}

const v2g = n => Math.round(Number(n) || 0);   // grams on the collapsed row: whole numbers

// One collapsed or expanded meal row. The editor's state lives here and is reset from the
// stored entry every time the row opens, so collapsing (or opening another row) throws
// unsaved edits away — open issue O5.
function V2MealRow({ log, open, onToggle, updateLog, removeLog, addToQA, isPremium, onPremiumGate }) {
  const blank = () => ({ name: log.name, kcal: String(log.kcal), protein: String(log.protein),
    carbs: String(log.carbs), fat: String(log.fat) });
  const [f, setF] = useState(blank);
  const [reest, setReest] = useState(false);
  const [reestMsg, setReestMsg] = useState("");   // "" | "done" | error text
  const [qaSaved, setQaSaved] = useState(0);      // taps on Save to Quick Add (re-blinks each)
  useEffect(() => { if (open) { setF(blank()); setReest(false); setReestMsg(""); setQaSaved(0); } },
    [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k, v) => { setF(p => ({ ...p, [k]: v })); setReestMsg(""); };

  const patch = () => ({
    name:    f.name.trim() || log.name,
    kcal:    Math.round(Number(f.kcal) || 0),
    protein: Math.round((Number(f.protein) || 0) * 10) / 10,
    carbs:   Math.round((Number(f.carbs)   || 0) * 10) / 10,
    fat:     Math.round((Number(f.fat)     || 0) * 10) / 10,
  });
  const save   = () => { updateLog(log.id, patch()); onToggle(null); };
  const del    = () => { removeLog(log.id); onToggle(null); };
  // Saves what is in the editor now (the name as typed), without saving the entry itself.
  const saveQA = async () => { await addToQA({ ...log, ...patch() }); setQaSaved(n => n + 1); };

  // Same call, same guards as v1 EntryEditor.reestimate (features/logging/01, /07).
  const reestimate = async () => {
    if (!isPremium) { onPremiumGate({ emoji: "✨", name: "AI re-estimate" }); return; }
    if (!f.name.trim() || reest) return;
    setReest(true); setReestMsg("");
    let upd;
    try { upd = await callAIJson(AI_REESTIMATE_PROMPT(f.name.trim()), 300); }
    catch (e) { setReestMsg("Couldn't reach the estimate. Check your connection and try again."); setReest(false); return; }
    // Never claim "Updated" with blank fields (v1 F4): a silent zero would reach calibration.
    if (!upd || !isFinite(Number(upd.kcal))) {
      setReestMsg("Couldn't estimate that. Try rephrasing the name."); setReest(false); return;
    }
    setF(p => ({ ...p,
      kcal:    String(Math.round(upd.kcal)),
      protein: String(Math.round(upd.protein * 10) / 10),
      carbs:   String(Math.round(upd.carbs   * 10) / 10),
      fat:     String(Math.round(upd.fat     * 10) / 10),
    }));
    setReestMsg("done"); setReest(false);
  };

  const time = { fontFamily: V2_FONT.mono, fontSize: 12, lineHeight: "22px", fontVariantNumeric: "tabular-nums" };
  const fl = { display: "block", fontFamily: V2_FONT.mono, fontWeight: 600, fontSize: 9.5, letterSpacing: ".16em",
    textTransform: "uppercase", color: "var(--dim)", marginBottom: 5 };
  const inp = { ...V2_INPUT, height: 40, boxSizing: "border-box", padding: "9px 9px", fontWeight: 500, minWidth: 0 };
  const act = { height: 36, padding: "0 12px", borderRadius: 8, border: "none", cursor: "pointer",
    fontFamily: V2_FONT.body, fontWeight: 600, fontSize: 13, whiteSpace: "nowrap",
    display: "inline-flex", alignItems: "center", gap: 6 };
  const num = (k, label, mode) => (
    <label style={{ minWidth: 0 }}>
      <span style={fl}>{label}</span>
      <input value={f[k]} onChange={e => set(k, e.target.value)} inputMode={mode}
        data-testid={"v2-meal-" + k} style={inp}/>
    </label>
  );

  if (!open) return (
    <button type="button" data-testid="v2-meal-row" data-id={log.id} aria-expanded="false"
      onClick={() => onToggle(log.id)}
      style={{ display: "grid", gridTemplateColumns: "52px 1fr auto", columnGap: 8, width: "100%",
        padding: "14px 0", background: "transparent", border: "none", borderBottom: "1px solid var(--hair)",
        textAlign: "left", cursor: "pointer", color: "var(--ink)" }}>
      <span style={{ ...time, color: "var(--dim)" }}>{log.time}</span>
      <span data-testid="v2-meal-title" style={{ fontFamily: V2_FONT.body, fontWeight: 500, fontSize: 16,
        lineHeight: "22px", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{log.name}</span>
      <Num size={16} style={{ lineHeight: "22px", textAlign: "right" }} data-testid="v2-meal-kcal">{v2fmt(log.kcal)}</Num>
      <span className="v2-num" data-testid="v2-meal-macros"
        style={{ gridColumn: 2, fontSize: 11.5, color: "var(--dim)", marginTop: 2 }}>
        <b style={{ fontWeight: 500, color: "var(--ink)" }}>P {v2g(log.protein)}</b> · C {v2g(log.carbs)} · F {v2g(log.fat)}
      </span>
    </button>
  );

  return (
    <div data-testid="v2-meal-editor" data-id={log.id} role="group" aria-label={"Editing " + log.name}
      style={{ background: "var(--panel-2)", boxShadow: "var(--panel-shadow)", margin: "0 -12px", color: "var(--ink)",
        padding: "10px 12px 16px", borderRadius: 12 }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        {/* Tapping the header collapses and discards (O5) */}
        <button type="button" data-testid="v2-meal-row" data-id={log.id} aria-expanded="true"
          aria-label={log.name + ", editing. Close without saving"} onClick={() => onToggle(null)}
          style={{ flex: 1, display: "grid", gridTemplateColumns: "52px 1fr", columnGap: 8, background: "transparent",
            border: "none", padding: 0, textAlign: "left", cursor: "pointer", minHeight: 36, alignItems: "center" }}>
          <span style={{ ...time, color: "var(--amber-ink)" }}>{log.time}</span>
          <span style={{ fontFamily: V2_FONT.mono, fontWeight: 600, fontSize: 10, lineHeight: "22px",
            letterSpacing: ".16em", textTransform: "uppercase", color: "var(--dim)" }}>Editing</span>
        </button>
        <button type="button" data-testid="v2-meal-cancel" onClick={() => onToggle(null)}
          style={{ ...V2_BTN.text, minHeight: 36 }}>Cancel</button>
      </div>

      <div style={{ marginTop: 6 }}>
        <label style={{ display: "block" }}>
          <span style={fl}>Name</span>
          <input value={f.name} onChange={e => set("name", e.target.value)} data-testid="v2-meal-name"
            style={{ ...inp, fontFamily: V2_FONT.body, fontWeight: 400, padding: "9px 11px" }}/>
        </label>
        <div style={{ display: "grid", gridTemplateColumns: "1.35fr 1fr 1fr 1fr", gap: 6, marginTop: 12 }}>
          {num("kcal", "Kcal", "numeric")}
          {num("protein", "Protein", "decimal")}
          {num("carbs", "Carbs", "decimal")}
          {num("fat", "Fat", "decimal")}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14, alignItems: "center" }}>
          <button type="button" data-testid="v2-meal-save" onClick={save}
            style={{ ...act, background: "var(--amber)", color: "var(--amber-on)", padding: "0 18px" }}>Save</button>
          <button type="button" data-testid="v2-meal-saveqa" onClick={saveQA}
            key={"qa-" + qaSaved} aria-pressed={qaSaved > 0}
            style={{ ...act, background: "var(--well)", color: qaSaved ? "var(--amber-ink)" : "var(--ink)",
              animation: qaSaved ? "blink_add 0.4s ease-out" : "none" }}>
            {qaSaved > 0 && <Icon name="bookmark" size={15} filled/>}
            {qaSaved > 0 ? "Saved to Quick Add" : "Save to Quick Add"}
          </button>
          <button type="button" data-testid="v2-meal-delete" onClick={del}
            style={{ ...act, background: "transparent", color: "var(--rust)", padding: "0 4px", marginLeft: "auto" }}>Delete</button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, paddingTop: 10,
          borderTop: "1px solid var(--faint)" }}>
          <button type="button" data-testid="v2-meal-reestimate" onClick={reestimate} disabled={reest}
            aria-busy={reest || undefined}
            style={{ ...act, flex: 1, justifyContent: "center", background: "var(--well)",
              border: "1px solid var(--amber-edge)", color: "var(--amber-ink)", opacity: reest ? .7 : 1 }}>
            {reestMsg === "done" && !reest && <Icon name="check" size={15}/>}
            {reest ? "Re-estimating…" : reestMsg === "done" ? "Updated" : "Re-estimate from name"}
          </button>
          <span data-testid="v2-meal-pro" style={{ fontFamily: V2_FONT.mono, fontWeight: 700, fontSize: 9,
            letterSpacing: ".1em", textTransform: "uppercase", color: "var(--dim)" }}>Pro</span>
        </div>
        {reestMsg && reestMsg !== "done" && (
          <div role="alert" data-testid="v2-meal-reestimate-error"
            style={{ fontSize: 12, color: "var(--rust)", marginTop: 8, lineHeight: 1.4 }}>{reestMsg}</div>
        )}
      </div>
    </div>
  );
}

function V2MealList({ logs = [], totals, updateLog, removeLog, addToQA, authState, onPremiumGate = () => {} }) {
  const [openId, setOpenId] = useState(null);
  const isPremium = authState === "premium";
  // A row deleted elsewhere (or a new day) cannot stay "open".
  const openLive = logs.some(l => l.id === openId) ? openId : null;
  const kcal = totals ? totals.kcal : logs.reduce((s, l) => s + (Number(l.kcal) || 0), 0);
  const n = logs.length;
  return (
    <section data-testid="v2-meals" aria-label="Eaten today" style={{ marginTop: 10, color: "var(--ink)" }}>
      <div data-testid="v2-meals-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
        paddingBottom: 10, borderBottom: "1px solid var(--faint)" }}>
        <Label style={{ fontSize: 11, letterSpacing: ".16em" }}>Eaten today</Label>
        {n > 0 && <Num size={12} data-testid="v2-meals-summary" style={{ letterSpacing: ".04em" }}>
          {n} item{n !== 1 ? "s" : ""} · {v2fmt(kcal)}</Num>}
      </div>
      {n === 0 ? (
        <div data-testid="v2-meals-empty" style={{ fontSize: 13, color: "var(--dim)", padding: "14px 0 0" }}>
          Nothing logged yet today.
        </div>
      ) : (
        <>
          {/* Chronological, as logged (mockup a2: 07:45 → 12:30 → 15:10) */}
          {logs.map(log => (
            <V2MealRow key={log.id} log={log} open={openLive === log.id} onToggle={setOpenId}
              updateLog={updateLog} removeLog={removeLog} addToQA={addToQA}
              isPremium={isPremium} onPremiumGate={onPremiumGate}/>
          ))}
          <p data-testid="v2-meals-hint" style={{ margin: 0, fontSize: 12.5, color: "var(--dim)", padding: "12px 0 0 60px" }}>
            Tap a meal to edit.
          </p>
        </>
      )}
    </section>
  );
}
// ── end REGION B ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION C — WATER · WEIGHT/TDEE · MEASUREMENTS · WORKOUT · LAST 7 DAYS (§3.9–3.13, D9)
// ─────────────────────────────────────────────────────────────────────────────
// Shared bits for this region. A "cell" is one small raised group (mockup .cell): radius 14,
// a micro-label cap row, then the content. Kept local so regions stay independent.
const V2C_CELL = { borderRadius: 14, padding: "13px 14px 14px", color: "var(--ink)" }; // explicit ink: App's wrapper sets an inline #fff
const V2C_SUB = { fontFamily: V2_FONT.body, fontSize: 12, color: "var(--dim)", marginTop: 4, lineHeight: 1.35 };
// The small "go" action in a row (mockup .go): well background, amber text.
const V2C_GO = { height: 36, padding: "0 12px", borderRadius: 8, background: "var(--well)",
  boxShadow: "var(--well-shadow)", border: "none", color: "var(--amber-ink)", fontFamily: V2_FONT.body,
  fontWeight: 600, fontSize: 13, whiteSpace: "nowrap", cursor: "pointer", flexShrink: 0 };
const V2C_SQ = { width: 36, height: 36, borderRadius: 9, background: "var(--well)", boxShadow: "var(--well-shadow)",
  border: "none", color: "var(--ink)", display: "grid", placeItems: "center", fontFamily: V2_FONT.mono,
  fontWeight: 500, fontSize: 18, cursor: "pointer", flexShrink: 0, padding: 0 };
// A label-styled button (cap-row actions such as "Paste log · Pro", "Log" beside the kg field).
const V2C_CAPBTN = { background: "none", border: "none", padding: "6px 0", margin: "-6px 0", cursor: "pointer",
  fontFamily: V2_FONT.mono, fontWeight: 600, fontSize: 10, letterSpacing: ".14em", textTransform: "uppercase" };

function V2Cap({ children, right }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, minHeight: 14 }}>
      <Label>{children}</Label>
      {right}
    </div>
  );
}
// The quiet due state (D9): an amber dot plus "DUE". Never a pop-up.
function V2Due({ testid, what }) {
  return (
    <span data-testid={testid} role="status" aria-label={`${what} due`}
      style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--amber-mark)" }}/>
      <Label color="var(--amber-ink)">Due</Label>
    </span>
  );
}
const v2DaysAgo = key => key == null ? null
  : Math.max(0, Math.floor((new Date(todayKey() + "T00:00:00").getTime() - new Date(key + "T00:00:00").getTime()) / 86400000));
const v2AgoText = n => n === 0 ? "today" : n === 1 ? "1 day ago" : `${n} days ago`;
const v2Cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";

// ── 9. WATER ────────────────────────────────────────────────────────────────
function V2Water({ water = 0, setWater = () => {} }) {
  const n = Math.max(0, Number(water) || 0);
  return (
    <Panel data-testid="v2-water" style={V2C_CELL}>
      <V2Cap right={<Label data-testid="v2-water-count">{n} / 8 glasses</Label>}>Water</V2Cap>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
        <button data-testid="v2-water-minus" aria-label="Remove a glass of water" disabled={n === 0}
          onClick={() => { haptic(); setWater(Math.max(0, n - 1)); }}
          style={{ ...V2C_SQ, opacity: n === 0 ? 0.5 : 1, cursor: n === 0 ? "default" : "pointer" }}>−</button>
        <div role="meter" aria-label="Water today" aria-valuemin={0} aria-valuemax={8} aria-valuenow={Math.min(n, 8)}
          aria-valuetext={`${n} of 8 glasses`}
          style={{ flex: 1, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 3 }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <i key={i} data-filled={i < n ? "1" : "0"}
              style={{ height: 18, borderRadius: 2, transition: "background .2s",
                background: i < n ? "var(--dim)" : "var(--well)", boxShadow: i < n ? "none" : "var(--well-shadow)",
                border: "1px solid var(--hair)" }}/>
          ))}
        </div>
        <button data-testid="v2-water-plus" aria-label="Add a glass of water"
          onClick={() => { haptic(); setWater(n + 1); }} style={V2C_SQ}>+</button>
      </div>
    </Panel>
  );
}

// ── 10. WEIGHT | EST. TDEE ──────────────────────────────────────────────────
// Same handlers and rules as v1 WeighInWidget: onWeighIn upserts by date, so "Change" on
// today's reading just re-shows the field (v96). Units come from the same getWUnit() the
// profile writes. The weigh-in nudge becomes a quiet DUE on the cap instead of a card.
function V2WeightTdee({ weighIns = [], onWeighIn = () => {}, tdeeAdj = 0, baseTDEE = 0, tdeeFloor,
    correctionHeld = false, showWeighNudge = false }) {
  const [val, setVal]   = useState("");
  const [val2, setVal2] = useState("");
  const [editing, setEditing] = useState(false);
  const wUnit = getWUnit();
  const entryKg = wUnit === "st" ? stLbToKg(val || 0, val2 || 0)
                : wUnit === "lb" ? lbToKg(val || 0)
                : Number(val);
  const todayEntry = weighIns.find(w => w.date === todayKey());
  const showInput  = !todayEntry || editing;
  const canLog     = entryKg > 0;
  const submit = () => {
    if (!canLog) return;
    haptic(); onWeighIn(entryKg); setVal(""); setVal2(""); setEditing(false);
  };
  const cancel = () => { setEditing(false); setVal(""); setVal2(""); };
  const due = showWeighNudge && !todayEntry;

  // Rolling-average trend — the same two-window comparison v1's badge uses.
  const trend7 = (() => {
    const now = new Date(Date.now() + getDevDateOffset() * 86400000);
    const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
    const recentAvg = weighRollingAvg(weighIns, dateKey(new Date(now.getTime() + 86400000)), 7);
    const olderAvg  = weighRollingAvg(weighIns, dateKey(weekAgo), 7);
    if (recentAvg == null || olderAvg == null) return null;
    const t = Math.round((recentAvg - olderAvg) * 10) / 10;
    return wUnit === "kg" ? t : Math.round(t * LB_PER_KG * 10) / 10;
  })();

  const n = weighIns.length;
  const confidence  = n >= 28 ? "Calibrated" : n >= 14 ? "Learning" : "Estimating";
  const calibrating = n >= CAL_MIN_WEIGHINS;
  const tdee = Math.max(tdeeFloor == null ? baseTDEE : tdeeFloor, baseTDEE + tdeeAdj);
  const tdeeSub = !calibrating ? "Settles as you weigh in"
    : correctionHeld ? "Held while you cut"
    : tdeeAdj === 0 ? "Matches your trend"
    : `Adjusted ${tdeeAdj > 0 ? "up" : "down"} to your trend`;

  const inp = { ...V2_INPUT, height: 36, padding: "6px 10px", fontSize: 14, minWidth: 0 };
  return (
    <div data-testid="v2-weight" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
      <Panel data-testid="v2-weight-cell" style={V2C_CELL}>
        <V2Cap right={due ? <V2Due testid="v2-weight-due" what="Weigh-in"/> : null}>Weight</V2Cap>
        {showInput ? (
          <>
            <div style={{ display: "flex", gap: 6, marginTop: 8, alignItems: "center" }}>
              {wUnit === "st" ? (
                <>
                  <input data-testid="v2-weight-input" type="number" min="0" inputMode="numeric" value={val}
                    aria-label="stone today" placeholder="st" onChange={e => setVal(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && submit()} style={{ ...inp, flex: 1 }}/>
                  <input data-testid="v2-weight-input-lb" type="number" min="0" max="13" inputMode="numeric" value={val2}
                    aria-label="pounds today" placeholder="lb" onChange={e => setVal2(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && submit()} style={{ ...inp, flex: 1 }}/>
                </>
              ) : (
                <input data-testid="v2-weight-input" type="number" step="0.1" min="0" inputMode="decimal"
                  max={wUnit === "lb" ? 660 : 300} value={val} placeholder={wUnit}
                  aria-label={`Weight today in ${wUnit}`} onChange={e => setVal(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && submit()} style={{ ...inp, flex: 1 }}/>
              )}
              <button data-testid="v2-weight-log" onClick={submit} disabled={!canLog}
                aria-label={todayEntry ? "Update today's weight" : "Log weight"}
                style={{ ...V2C_CAPBTN, fontSize: 11, padding: "10px 2px", margin: 0,
                  color: canLog ? "var(--amber-ink)" : "var(--dim)", cursor: canLog ? "pointer" : "default" }}>
                {todayEntry ? "Update" : "Log"}
              </button>
            </div>
            {editing
              ? <button onClick={cancel} style={{ ...V2_BTN.text, padding: "4px 0", fontSize: 12 }}>Cancel</button>
              : <div style={V2C_SUB}>{due ? "A quick weigh-in keeps targets true" : "Not logged today"}</div>}
          </>
        ) : (
          <>
            <div style={{ marginTop: 8, display: "flex", alignItems: "baseline", gap: 6, flexWrap: "wrap" }}>
              <Num data-testid="v2-weight-today" size={22}>
                {wUnit === "st"
                  ? (() => { const { st, lb } = kgToStLb(todayEntry.weight);
                      return <>{st}<span style={{ fontSize: 12, color: "var(--dim)" }}> st </span>{lb}</>; })()
                  : wChartNum(todayEntry.weight, wUnit)}
                <span style={{ fontSize: 12, color: "var(--dim)" }}> {wUnit === "st" ? "lb" : wChartUnit(wUnit)}</span>
              </Num>
              <button data-testid="v2-weight-change" onClick={() => setEditing(true)} aria-label="Change today's weight"
                style={{ ...V2_BTN.text, padding: "2px 0", fontSize: 12, textDecoration: "underline dashed",
                  textUnderlineOffset: 4 }}>Change</button>
            </div>
            <div style={V2C_SUB}>
              {trend7 == null ? "Logged today"
                : <><Num size={12} color="var(--ink)">{trend7 > 0 ? "+" : trend7 < 0 ? "−" : ""}{Math.abs(trend7)} {wUnit === "kg" ? "kg" : "lb"}</Num> a week</>}
            </div>
          </>
        )}
      </Panel>
      <Panel data-testid="v2-tdee-cell" style={V2C_CELL}>
        <V2Cap right={<Label data-testid="v2-tdee-confidence"
          color={calibrating && n >= 28 ? "var(--dim)" : "var(--amber-ink)"}>{confidence}</Label>}>Est. TDEE</V2Cap>
        <div style={{ marginTop: 8 }}>
          <Num data-testid="v2-tdee" size={22}>~{v2fmt(tdee)}<span style={{ fontSize: 12, color: "var(--dim)" }}> kcal</span></Num>
        </div>
        <div style={V2C_SUB}>{tdeeSub}</div>
      </Panel>
    </div>
  );
}

// ── 11. MEASUREMENTS (D9) ───────────────────────────────────────────────────
// A permanent row. Due = amber dot + DUE (showMeasurementNudge, the same signal v1's pop-up
// used). Log opens an inline form; the save path is v1 MeasurementRow's, verbatim in logic.
function V2Measurements({ bodyMeasurements = [], onMeasurement = () => {}, measurementNote = "",
    onSaveMeasurementNote = () => {}, showMeasurementNudge = false, prof }) {
  const measurements = bodyMeasurements;
  const sex = prof?.sex;
  const [open, setOpen] = useState(false);
  const [neck,  setNeck]  = useState("");
  const [waist, setWaist] = useState("");
  const [hip,   setHip]   = useState("");
  const [localNote, setLocalNote] = useState("");
  const [justSaved, setJustSaved] = useState(null);

  const formula = bodyMeasurementFormula(sex);
  const last = measurements.length ? measurements[measurements.length - 1] : null;
  const isFirstEver = measurements.length === 0;
  const neckNum = Number(neck), waistNum = Number(waist), hipNum = Number(hip);
  const filledIn = neckNum > 0 && waistNum > 0 && (formula === "male" || hipNum > 0);
  const domainOk = formula === "male" ? waistNum > neckNum : (waistNum + hipNum - neckNum > 0);
  const canSave  = filledIn && domainOk;
  const prevReading = (() => {
    const before = measurements.filter(m => m.date < todayKey());
    return before.length ? before[before.length - 1] : null;
  })();
  const remindersOn = weighCadenceOf(prof) !== "off";

  const save = async () => {
    if (!canSave) return;
    haptic();
    const before = prevReading;
    const entered = { neck: neckNum, waist: waistNum, hip: formula === "female" ? hipNum : null };
    const bf = await onMeasurement(entered);
    if (isFirstEver && localNote.trim()) onSaveMeasurementNote(localNote.trim());
    if (bf != null) {
      const after = [...measurements.filter(m => m.date !== todayKey()),
        { ...entered, date: todayKey(), formula, computed_bf: bf }]
        .sort((a, b) => a.date.localeCompare(b.date));
      setJustSaved({ bf, daysAgo: v2DaysAgo(before?.date),
        changes: measurementSiteChanges(before, entered),
        windowChange: bodyFatWindowChange(after, sex),
        windowFrom: bodyFatWindowRows(after, sex)?.before.date });
    }
    setNeck(""); setWaist(""); setHip(""); setLocalNote("");
  };
  const close = () => { setOpen(false); setJustSaved(null); setNeck(""); setWaist(""); setHip(""); };

  const fmtCm = v => (Math.round(Number(v) * 10) / 10).toString();
  const reading = last
    ? [["Neck", last.neck], ["Waist", last.waist], ...(last.hip != null ? [["Hip", last.hip]] : [])]
        .map(([k, v]) => `${k} ${fmtCm(v)}`).join(" · ") + " cm"
    : null;
  const inp = { ...V2_INPUT, flex: 1, minWidth: 0, textAlign: "center", height: 38 };

  return (
    <Panel data-testid="v2-measurements" style={V2C_CELL}>
      <V2Cap right={showMeasurementNudge ? <V2Due testid="v2-measure-due" what="Measurements"/> : null}>Measurements</V2Cap>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div data-testid="v2-measure-reading" className="v2-num"
            style={{ fontSize: 14, fontWeight: 500, color: reading ? "var(--ink)" : "var(--dim)" }}>
            {reading || "No measurements yet"}
          </div>
          <div data-testid="v2-measure-when" style={{ ...V2C_SUB, marginTop: 2 }}>
            {last ? `Last logged ${v2AgoText(v2DaysAgo(last.date))}` : `${formula === "male" ? "Neck and waist" : "Neck, waist and hip"}, for a body-fat estimate`}
            {remindersOn ? " · weekly" : ""}
          </div>
        </div>
        {!open && (
          <button data-testid="v2-measure-open" onClick={() => setOpen(true)} aria-label="Log measurements"
            style={V2C_GO}>Log</button>
        )}
      </div>

      {open && (
        <div data-testid="v2-measure-form" style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--hair)" }}>
          {!sex && <div style={{ ...V2C_SUB, marginTop: 0, marginBottom: 8 }}>Set your sex in Settings for an accurate read.</div>}
          {note(measurementNote)}
          <div style={{ display: "flex", gap: 6 }}>
            <input type="number" inputMode="decimal" value={neck} onChange={e => setNeck(e.target.value)}
              placeholder="neck cm" aria-label="neck cm" style={inp}/>
            <input type="number" inputMode="decimal" value={waist} onChange={e => setWaist(e.target.value)}
              placeholder="waist cm" aria-label="waist cm" style={inp}/>
            {formula === "female" && (
              <input type="number" inputMode="decimal" value={hip} onChange={e => setHip(e.target.value)}
                placeholder="hip cm" aria-label="hip cm" style={inp}/>
            )}
          </div>
          {filledIn && !domainOk && (
            <div role="alert" style={{ ...V2C_SUB, color: "var(--rust)" }}>
              {formula === "male"
                ? "Waist needs to be bigger than neck for the calculation to work."
                : "Waist plus hip needs to be bigger than neck for the calculation to work."}
            </div>
          )}
          {isFirstEver && (
            <input type="text" value={localNote} onChange={e => setLocalNote(e.target.value)}
              placeholder="Your usual conditions (e.g. mornings, fasted) — optional"
              aria-label="Your usual measuring conditions"
              style={{ ...V2_INPUT, fontFamily: V2_FONT.body, fontSize: 13, marginTop: 8 }}/>
          )}
          {justSaved != null && (
            <div data-testid="v2-measure-result" role="status" style={{ ...V2C_SUB, color: "var(--ink)", marginTop: 10, fontSize: 13 }}>
              <div>Estimated body fat <Num size={13} weight={600}>{justSaved.bf}%</Num></div>
              {justSaved.changes ? (
                <div style={{ color: "var(--dim)" }}>
                  Since {justSaved.daysAgo === 1 ? "1 day" : justSaved.daysAgo + " days"} ago:{" "}
                  {justSaved.changes.map((c, i) => (
                    <span key={c.site}>{i > 0 && " · "}{v2Cap1(c.site)}{" "}
                      <Num size={12} color="var(--ink)" data-site={c.site}>{formatSiteChange(c.change)}</Num></span>
                  ))}
                </div>
              ) : (
                <div style={{ color: "var(--dim)" }}>First reading. The next one shows what changed.</div>
              )}
              {justSaved.windowChange != null && (
                <div style={{ color: "var(--dim)" }}>
                  <Num size={12} color="var(--ink)">{justSaved.windowChange > 0 ? "+" : justSaved.windowChange < 0 ? "−" : ""}{Math.abs(justSaved.windowChange)}</Num>
                  {" "}points of body fat since {fmtDay(justSaved.windowFrom)}
                </div>
              )}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button data-testid="v2-measure-save" onClick={save} disabled={!canSave} aria-label="Save measurement"
              style={{ ...V2_BTN.primary, fontSize: 15, minHeight: 36,
                ...(canSave ? {} : { background: "var(--well)", color: "var(--dim)", cursor: "default" }) }}>Save</button>
            <button data-testid="v2-measure-close" onClick={close} style={{ ...V2_BTN.quiet, fontSize: 14, minHeight: 36 }}>Close</button>
          </div>
        </div>
      )}
    </Panel>
  );

  function note(text) {
    return text ? (
      <div style={{ ...V2C_SUB, marginTop: 0, marginBottom: 8, fontStyle: "italic" }}>You usually measure: {text}</div>
    ) : null;
  }
}

// ── 12. WORKOUT ─────────────────────────────────────────────────────────────
// v1 WorkoutLogger's behaviour: the same estimateSessionKcal, the same workout object handed
// to onAddWorkout, the same paste-log prompt via callAIJson (premium; free users get the gate).
function V2Workout({ workouts = [], onAddWorkout = () => {}, onRemoveWorkout = () => {}, prof,
    targets = {}, authState, onPremiumGate }) {
  const isPremium = authState === "premium";
  const [type,      setType]      = useState("legs");
  const [dur,       setDur]       = useState(45);
  const [intensity, setIntensity] = useState("moderate");
  const [editing,   setEditing]   = useState(false);
  const [paste,     setPaste]     = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [parsing,   setParsing]   = useState(false);
  const [parsed,    setParsed]    = useState(null);

  const p = prof || DEF_PROFILE;
  const estKcal = estimateSessionKcal(p.weight, p.bodyFat, type, dur, intensity);
  const nowTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const logWorkout = () => {
    onAddWorkout({ id: Date.now(), type, duration: dur, intensity, kcal: estKcal, time: nowTime() });
    setEditing(false);
  };
  const openPaste = () => isPremium ? setPaste(true) : onPremiumGate && onPremiumGate({ name: "Workout AI Parser" });
  const parseWorkout = async () => {
    if (!pasteText.trim() || parsing) return;
    setParsing(true); setParsed(null);
    try {
      const prompt = `Parse this workout log and estimate calories burned. User: ${p.weight}kg bodyweight, ${p.bodyFat}% body fat.\n\nWorkout:\n${pasteText}\n\nReturn ONLY valid JSON: {"estimatedKcal":number,"type":"legs|push|pull|fullbody|cardio","intensity":"light|moderate|heavy","summary":"brief 1 line description"}`;
      setParsed(await callAIJson(prompt, 200));
    } catch (e) {
      setParsed({ error: "Couldn't read that log. Try again in a moment." });
    }
    setParsing(false);
  };
  const logParsed = () => {
    if (!parsed || parsed.error) return;
    onAddWorkout({ id: Date.now(), type: parsed.type || "fullbody", duration: 60,
      intensity: parsed.intensity || "moderate", kcal: parsed.estimatedKcal, notes: parsed.summary, time: nowTime() });
    setPaste(false); setPasteText(""); setParsed(null);
  };
  const closePaste = () => { setPaste(false); setPasteText(""); setParsed(null); };
  const sel = { ...V2_INPUT, width: "auto", height: 36, padding: "6px 8px", fontSize: 13, fontFamily: V2_FONT.body };

  return (
    <Panel data-testid="v2-workout" style={V2C_CELL}>
      <V2Cap right={!paste && (
        <button data-testid="v2-workout-paste" onClick={openPaste}
          aria-label={isPremium ? "Paste a workout log" : "Paste a workout log, Pro feature"}
          style={{ ...V2C_CAPBTN, color: isPremium ? "var(--amber-ink)" : "var(--dim)",
            display: "inline-flex", alignItems: "center", gap: 5 }}>
          {!isPremium && <Icon name="lock" size={12}/>}Paste log · Pro
        </button>
      )}>Workout</V2Cap>

      {workouts.length > 0 && (
        <div data-testid="v2-workout-list" style={{ marginTop: 8 }}>
          {workouts.map(w => (
            <div key={w.id} data-testid="v2-workout-item"
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--hair)" }}>
              <Num size={12} color="var(--dim)" style={{ flexShrink: 0 }}>{w.time}</Num>
              <span style={{ flex: 1, minWidth: 0, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {w.notes || `${v2Cap1(w.type)} · ${w.duration} min · ${w.intensity}`}
              </span>
              <Num size={13} style={{ flexShrink: 0 }}>{v2fmt(w.kcal)} kcal</Num>
              <button onClick={() => onRemoveWorkout(w.id)} aria-label={`Remove workout ${w.notes || w.type}`}
                style={{ ...V2_BTN.text, padding: 6, color: "var(--dim)", display: "grid", placeItems: "center" }}>
                <Icon name="x" size={16}/>
              </button>
            </div>
          ))}
          {(targets.bonus || 0) > 0 && (
            <div data-testid="v2-workout-bonus" style={V2C_SUB}>
              <Num size={12} color="var(--ink)">+{v2fmt(targets.bonus)}</Num> kcal added to today; the rest spreads over the next days.
            </div>
          )}
        </div>
      )}

      {!paste ? (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
            <button data-testid="v2-workout-summary" onClick={() => setEditing(e => !e)} aria-expanded={editing}
              aria-label="Change workout type, length and intensity"
              style={{ flex: 1, minWidth: 0, textAlign: "left", background: "none", border: "none", padding: 0, cursor: "pointer" }}>
              <div style={{ fontSize: 15, fontWeight: 500 }}>{v2Cap1(type)}</div>
              <div className="v2-num" style={{ fontSize: 12, color: "var(--dim)", marginTop: 2 }}>
                {dur} min · {intensity} · {v2fmt(estKcal)} kcal
              </div>
            </button>
            <button data-testid="v2-workout-log" onClick={logWorkout} style={V2C_GO}>Log workout</button>
          </div>
          {editing && (
            <div data-testid="v2-workout-edit" style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 10 }}>
              <select value={type} onChange={e => setType(e.target.value)} aria-label="Workout type" style={sel}>
                {SESS_TYPES.map(t => <option key={t} value={t}>{v2Cap1(t)}</option>)}
              </select>
              <input type="number" min="10" max="180" value={dur} aria-label="Minutes"
                onChange={e => setDur(parseInt(e.target.value) || 45)}
                style={{ ...V2_INPUT, width: 64, height: 36, padding: "6px 8px", textAlign: "center", fontSize: 13 }}/>
              <Label>min</Label>
              <select value={intensity} onChange={e => setIntensity(e.target.value)} aria-label="Intensity" style={sel}>
                {SESS_INT.map(i => <option key={i} value={i}>{v2Cap1(i)}</option>)}
              </select>
            </div>
          )}
        </>
      ) : (
        <div data-testid="v2-workout-paste-form" style={{ marginTop: 8 }}>
          <textarea value={pasteText} onChange={e => setPasteText(e.target.value)} rows={5}
            aria-label="Workout log"
            placeholder={"Paste your workout log\n\nBack Squat 4×5 @ 100kg\nRomanian Deadlift 3×10 @ 80kg"}
            style={{ ...V2_INPUT, fontFamily: V2_FONT.body, fontSize: 13, resize: "none", lineHeight: 1.5, boxSizing: "border-box" }}/>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <button onClick={parseWorkout} disabled={parsing || !pasteText.trim()}
              style={{ ...V2_BTN.primary, flex: 1, fontSize: 15, minHeight: 36,
                ...(pasteText.trim() && !parsing ? {} : { background: "var(--well)", color: "var(--dim)", cursor: "default" }) }}>
              {parsing ? "Reading…" : "Read log"}
            </button>
            <button onClick={closePaste} style={{ ...V2_BTN.quiet, fontSize: 14, minHeight: 36 }}>Back</button>
          </div>
          {parsed && !parsed.error && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10 }}>
              <span style={{ flex: 1, fontSize: 13 }}>{parsed.summary}</span>
              <Num size={14}>{v2fmt(parsed.estimatedKcal)} kcal</Num>
              <button onClick={logParsed} style={V2C_GO}>Log this</button>
            </div>
          )}
          {parsed && parsed.error && <div role="alert" style={{ ...V2C_SUB, color: "var(--rust)" }}>{parsed.error}</div>}
        </div>
      )}
    </Panel>
  );
}

// ── 13. LAST 7 DAYS ─────────────────────────────────────────────────────────
// The same week v1's THIS WEEK card reads: the last 7 COMPLETE days ending yesterday, each day
// graded by calorieDayScore against its own snapshot target (calories only, founder 2026-10-01),
// and the verdict from weeklyIntakeScore. This mirrors Dashboard's derivation call for call —
// it lives inside Dashboard's body in v1, and HANDOVER §12 Phase 0.3 moves it out for both.
// D19: a Maintain or Bulk day carries no colour, only logged / not logged.
function v2WeekRead({ hist = [], mode = "cut", prof, tdeeAdj = 0 }) {
  const last7Keys = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.now() + getDevDateOffset() * 86400000);
    d.setDate(d.getDate() - (i + 1));
    return dateKey(d);
  }).reverse();
  const weekDays = last7Keys.map(k => {
    const h = hist.find(d => d.date === k);
    const dayMode = (h && h.mode) || mode;
    const hasRealTarget = h && h.targetKcal != null;
    const fallback = hasRealTarget ? null : calcTargets(prof || {}, dayMode, 0, tdeeAdj, 0);
    const dayTargetKcal = hasRealTarget ? h.targetKcal : fallback.kcal;
    const dayFloored = hasRealTarget ? !!h.floored
      : !!(fallback.safeMinApplied || fallback.deficitFloorApplied || fallback.bmrFloorApplied);
    const loggedAnything = hasIntake(h);
    const colour = loggedAnything
      ? calorieDayScore({ mode: dayMode, dayClosed: true, kcalDelta: (h.kcal || 0) - dayTargetKcal }).colour
      : null;
    return { date: k, dayMode, kcal: (h && h.kcal) || 0, bonus: (h && h.workoutBonus) || 0,
      loggedAnything, floored: dayFloored, colour };
  });
  const accountIsNew = hist.length < WEEK_MIN_HISTORY_DAYS;
  const loggedSnapshots = hist.filter(hasIntake).length;
  const tdeeBaseline = Math.max(sedentaryFloorOf(prof || {}), bmrOf(prof || {}) * activityMult(prof || {}) + tdeeAdj);
  const weekScore = accountIsNew
    ? { state: "filling-in", daysUsed: loggedSnapshots, totalDays: hist.length }
    : weeklyIntakeScore({ days: weekDays, selectedMode: mode, tdeeBaseline });
  return { last7Keys, weekDays, weekScore, from: last7Keys[0], to: last7Keys[6] };
}
// Short verdicts for the one-line v2 row (§2.5: plain, short, blameless). Same keys as
// WEEK_READ_COPY: [selected mode][what the week read as].
const V2_WEEK_VERDICT = {
  cut:      { cut: "A real cut.", maintain: "Not a cut this week.", bulk: "Ran as a surplus." },
  maintain: { cut: "Ran a bit under.", maintain: "Right at maintenance.", bulk: "Ran a bit over." },
  bulk:     { cut: "Ran as a deficit.", maintain: "Not a bulk this week.", bulk: "A real bulk." },
};
const V2_DAY_INITIAL = ["S", "M", "T", "W", "T", "F", "S"];
const V2_DAY_NAME = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const V2_DAY_SAYS = { green: "on target", amber: "a little over", red: "over" };

function V2Last7(props) {
  const mode = props.mode || "cut";
  const { weekDays, weekScore, from, to } = v2WeekRead({ ...props, mode });
  const fillingIn = weekScore.state === "filling-in";
  const verdict = fillingIn
    ? (weekScore.daysUsed > 0 ? "Still filling in." : "Nothing logged yet.")
    : (V2_WEEK_VERDICT[mode] || V2_WEEK_VERDICT.cut)[weekScore.readsAs];
  const detail = fillingIn
    ? (weekScore.daysUsed > 0 ? `${weekScore.daysUsed} of 7 days so far.` : "Log a day and this comes back.")
    : `${weekScore.daysUsed} of ${weekScore.totalDays} days logged.`;

  // Lamp styles: traffic-light grading on cut days (founder 2026-11-25 — "bang on green, slightly
  // off amber, over red"). Every graded lamp has the same weight — a 1.5px ring and letter in the
  // band colour on the well — so only the colour carries the grade. (Before this, a day 198 kcal
  // over drew a bright --amber-mark ring while on-target days drew the dim --amber-edge ring, so
  // the miss read as the highlight.)
  //   on target     → --good    a little over → --amber-mark    over → --over
  // Maintain/Bulk days stay neutral (D19). While filling in, no grading is shown (v1, 2026-09-09).
  const lamp = d => {
    const base = { width: 22, height: 22, borderRadius: "50%", display: "grid", placeItems: "center",
      fontFamily: V2_FONT.mono, fontWeight: 600, fontSize: 9, fontStyle: "normal", boxSizing: "border-box" };
    if (!d.loggedAnything)
      return { ...base, background: "var(--well)", border: "1px dashed var(--faint)", color: "var(--dim)" };
    if (d.dayMode !== "cut" || fillingIn)
      return { ...base, background: "var(--well)", border: "1px solid var(--dim)", color: "var(--ink)" };
    if (d.colour === "red")
      return { ...base, background: "var(--well)", border: "1.5px solid var(--over)", color: "var(--over)" };
    if (d.colour === "amber")
      return { ...base, background: "var(--well)", border: "1.5px solid var(--amber-mark)", color: "var(--amber-ink)" };
    return { ...base, background: "var(--well)", border: "1.5px solid var(--good)", color: "var(--good)" };
  };
  const says = d => !d.loggedAnything ? "not logged"
    : (d.dayMode !== "cut" || fillingIn) ? "logged" : (V2_DAY_SAYS[d.colour] || "logged");

  return (
    <Panel data-testid="v2-last7" style={{ ...V2C_CELL, cursor: props.openHistory ? "pointer" : undefined }}
      role={props.openHistory ? "button" : undefined} tabIndex={props.openHistory ? 0 : undefined}
      aria-label={props.openHistory ? "Last 7 days — open History" : undefined}
      onClick={props.openHistory ? () => props.openHistory("7D") : undefined}
      onKeyDown={props.openHistory ? e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); props.openHistory("7D"); } } : undefined}>
      <V2Cap>Last 7 days · {fmtRange(from, to)}</V2Cap>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 10 }}>
        <div role="list" aria-label="Last 7 days" style={{ display: "flex", gap: 4, flexShrink: 0 }}>
          {weekDays.map(d => {
            const dt = new Date(d.date + "T12:00:00");
            return (
              <i key={d.date} role="listitem" data-testid="v2-last7-day" data-date={d.date}
                data-state={!d.loggedAnything ? "unlogged" : (d.dayMode !== "cut" || fillingIn) ? "neutral" : (d.colour || "neutral")}
                aria-label={`${V2_DAY_NAME[dt.getDay()]} ${fmtDay(d.date)}: ${says(d)}`}
                style={lamp(d)}>{V2_DAY_INITIAL[dt.getDay()]}</i>
            );
          })}
        </div>
        <p data-testid="v2-last7-verdict" style={{ margin: 0, fontFamily: V2_FONT.body, fontWeight: 500, fontSize: 13, lineHeight: 1.3 }}>
          {verdict}
          <span data-testid="v2-last7-count" style={{ display: "block", color: "var(--dim)", fontWeight: 400, fontSize: 12 }}>{detail}</span>
        </p>
      </div>
    </Panel>
  );
}
// ── end REGION C ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION D — HEADER · MODE LAMPS · CUT-LOAD TAPE · BREAK SHEETS · CAUTION STRIP
//               (§3.1–3.3, §7, D10, D13, D14–D16, O1 proposal)
// ─────────────────────────────────────────────────────────────────────────────
// Shared helpers for this region. Display only: every rule here READS App state; nothing
// in Region D writes the mode, the cut block or a snooze except through App's handlers.
const v2TodayDate = () => new Date(Date.now() + getDevDateOffset() * 86400000);
// Fixed 3-letter names ("Sep", not en-GB's "Sept") so the date line matches the design.
const V2_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const V2_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const v2DayMonth = d => `${d.getDate()} ${V2_MONTHS[d.getMonth()]}`;
const v2DayKeyBack = (todayK, n) => dateKey(new Date(new Date(todayK + "T12:00:00").getTime() - n * 86400000));
// Maintenance as App computes it (effectiveTDEE): the adaptive adjustment can lift it but
// never pull it below sedentary.
const v2Maintenance = ({ baseTDEE = 0, tdeeAdj = 0, tdeeFloor }) =>
  Math.max(tdeeFloor != null ? tdeeFloor : 0, (baseTDEE || 0) + (tdeeAdj || 0));
const V2_BANK_FRAC = 0.9;   // D15 / O4: a break day is banked at ≥ 90 % of maintenance
const v2Plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Banking, for DISPLAY ONLY (HANDOVER §7.2). The drain logic in stepCutBlock still counts every
// non-cut day; until it is changed, this reads history to show which finished break days would
// have banked. Today is always "in progress" and never judged here.
// Break days are the rest days the block has counted (offRun includes today when today is not
// a cut day), so the finished ones are the offRun − 1 days ending yesterday.
function v2BreakDays({ restDays, hist = [], todayK, bankLine }) {
  const byDate = new Map((hist || []).map(h => [h.date, h]));
  const days = [];
  for (let i = Math.max(0, restDays - 1); i >= 1; i--) {
    const date = v2DayKeyBack(todayK, i);
    const h = byDate.get(date);
    const kcal = h ? (Number(h.kcal) || (h.logs && h.logs.length ? sumLogs(h.logs).kcal : 0)) : 0;
    const logged = !!(h && (kcal > 0 || (h.logs && h.logs.length > 0)));
    days.push({ date, kcal, state: !logged ? "pending" : kcal >= bankLine ? "banked" : "under" });
  }
  const banked = days.filter(d => d.state === "banked").length;
  const under  = days.filter(d => d.state === "under").length;
  let run = 0;
  for (let i = days.length - 1; i >= 0 && days[i].state === "banked"; i--) run++;
  const yesterday = days.length ? days[days.length - 1].state : null;
  // One status line, priority W5 > W4 > W6 > W10 (§7.3).
  const line = under >= 2 ? "W5" : yesterday === "under" ? "W4" : yesterday === "pending" ? "W6"
             : run >= 2 ? "W10" : null;
  return { days, banked, under, run, line };
}

// ── Header (§3.1, D13) ──
function V2NavButton({ testid, label, icon, onClick, children }) {
  return (
    <button data-testid={testid} aria-label={label} title={label} onClick={onClick}
      style={{ width: 36, height: 36, borderRadius: 10, background: "var(--panel-2)",
        boxShadow: "var(--panel-shadow)", border: "none", color: "var(--dim)", padding: 0,
        display: "grid", placeItems: "center", position: "relative", cursor: "pointer" }}>
      <Icon name={icon} size={20}/>
      {children}
    </button>
  );
}
function V2AvatarChip({ user, onClick }) {
  const [failed, setFailed] = useState(false);
  const letter = (user?.name || user?.email || "?").trim()[0] || "?";
  const photo = user?.picture && !failed;
  return (
    <button data-testid="v2-nav-account" aria-label="Account" title="Account" onClick={onClick}
      style={{ width: 36, height: 36, borderRadius: "50%", padding: 0, overflow: "hidden",
        background: "var(--panel-2)", border: "1.5px solid var(--amber-mark)", color: "var(--amber-ink)",
        display: "grid", placeItems: "center", cursor: "pointer",
        fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 15, textTransform: "uppercase" }}>
      {photo
        ? <img src={user.picture} alt="" width={33} height={33} referrerPolicy="no-referrer"
            onError={() => setFailed(true)} style={{ display: "block", borderRadius: "50%" }}/>
        : <span aria-hidden="true">{letter}</span>}
    </button>
  );
}
function V2Header({ streak = 0, setView = () => {}, badgeGlow = false, newBadgeCount = 0,
    authUser = null, onOpenAccount, isOnline = true, syncMsg = "" }) {
  const now = v2TodayDate();
  const date = `${V2_DAYS[now.getDay()]} ${v2DayMonth(now)}`;
  const bubble = newBadgeCount > 0 ? String(newBadgeCount) : badgeGlow ? "1" : null;
  return (
    <header data-testid="v2-header" style={{ position: "sticky", top: 0, zIndex: 20,
      background: "var(--panel)", margin: "0 -20px", padding: "22px 20px 10px",
      display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 10 }}>
      <div style={{ minWidth: 0 }}>
        <div aria-label="Fuel Log" style={{ fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 26,
          lineHeight: 1, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--ink)" }}>
          Fuel<span style={{ color: "var(--amber-ink)" }}>/</span>Log
        </div>
        <div data-testid="v2-date" className="v2-num" style={{ fontSize: 11, fontWeight: 500,
          color: "var(--dim)", letterSpacing: ".06em", marginTop: 6, textTransform: "uppercase",
          whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {date}
          {streak > 0 && <span data-testid="v2-streak"> · Day {streak} streak</span>}
          {!isOnline && <span data-testid="v2-offline" style={{ color: "var(--amber-ink)", fontWeight: 600 }}> · Offline</span>}
          {syncMsg && <span data-testid="v2-sync" style={{ textTransform: "none" }}> · {syncMsg}</span>}
        </div>
      </div>
      <nav aria-label="Main" style={{ display: "flex", gap: 5, flexShrink: 0 }}>
        <V2NavButton testid="v2-nav-history" label="History" icon="history" onClick={() => setView("history")}/>
        <V2NavButton testid="v2-nav-badges" label={bubble ? "Badges, new" : "Badges"} icon="trophy"
          onClick={() => setView("achievements")}>
          {bubble && <span data-testid="v2-badge-count" className="v2-num" style={{ position: "absolute",
            top: -4, right: -4, fontSize: 10, fontWeight: 700, lineHeight: 1, background: "var(--amber)",
            color: "var(--amber-on)", borderRadius: 6, padding: "3px 4px" }}>{bubble}</span>}
        </V2NavButton>
        <V2NavButton testid="v2-nav-settings" label="Settings" icon="settings" onClick={() => setView("profile")}/>
        {authUser && <V2AvatarChip user={authUser} onClick={onOpenAccount || (() => setView("account"))}/>}
      </nav>
    </header>
  );
}

// ── Mode lamps (§3.2, D10, D14). Taps ask; they never write the mode. ──
function V2ModeLamps({ mode, isCustomMode = false, requestMode = () => {} }) {
  return (
    <div data-testid="v2-lamps" role="group" aria-label="Mode"
      style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 4 }}>
      {["cut", "maintain", "bulk"].map(k => {
        const on = !isCustomMode && mode === k;
        return (
          <button key={k} data-testid={`v2-lamp-${k}`} aria-pressed={on} data-lit={on ? "1" : "0"}
            onClick={() => { haptic(); requestMode(k, "today"); }}
            style={{ fontFamily: V2_FONT.mono, fontWeight: 700, fontSize: 12, lineHeight: 1,
              letterSpacing: ".14em", textTransform: "uppercase", textAlign: "center",
              padding: "11px 0 10px", minHeight: 36, borderRadius: 6, cursor: "pointer",
              background: on ? "var(--amber-bg)" : "var(--well)", boxShadow: on ? "none" : "var(--well-shadow)",
              color: on ? "var(--amber-ink)" : "var(--dim)", opacity: on ? 1 : .8,
              border: `1px solid ${on ? "var(--amber-edge)" : "transparent"}` }}>
            {k}
          </button>
        );
      })}
    </div>
  );
}

// ── Cut-load tape (§7.1–7.4) ──
const V2_TAPE_TICKS = "repeating-linear-gradient(90deg, var(--faint) 0 1px, transparent 1px calc(100% / 12)) bottom/100% 5px no-repeat";
function V2LoadTape({ fillPct, fillColor, nudgePct, pointerColor, children }) {
  return (
    <div style={{ position: "relative", height: 18, marginTop: 4, background: V2_TAPE_TICKS }}>
      <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 1, background: "var(--faint)" }}/>
      <span style={{ position: "absolute", left: `${nudgePct}%`, bottom: 0, width: 1, height: 11, background: "var(--dim)" }}/>
      <span style={{ position: "absolute", right: 0, bottom: 0, width: 1, height: 11, background: "var(--dim)" }}/>
      <span data-testid="v2-tape-fill" style={{ position: "absolute", left: 0, bottom: 0, height: 5,
        width: `${fillPct}%`, background: fillColor, transition: "width .4s ease" }}/>
      {children}
      <span aria-hidden="true" style={{ position: "absolute", top: 0, left: `${fillPct}%`, width: 0, height: 0,
        border: "4px solid transparent", borderTop: `6px solid ${pointerColor}`,
        transform: fillPct >= 99 ? "translateX(-8px)" : "translateX(-4px)" }}/>
    </div>
  );
}
function V2TapeScale({ nudgePct }) {
  const s = { position: "absolute", top: 0 };
  return (
    <div aria-hidden="true" className="v2-num" style={{ position: "relative", height: 12, fontSize: 9,
      color: "var(--dim)", opacity: .75, marginTop: 3, letterSpacing: ".06em", textTransform: "uppercase" }}>
      <span style={{ ...s, left: 0 }}>0</span>
      <span style={{ ...s, left: `${nudgePct}%`, transform: "translateX(-50%)" }}>Nudge</span>
      <span style={{ ...s, right: 0 }}>Break</span>
    </div>
  );
}
const V2_LINE = { fontFamily: V2_FONT.body, fontSize: 13, lineHeight: 1.35, color: "var(--dim)", marginTop: 8 };

function V2BreakDueSheet({ level, weeks, bigLoss, stalled, stallWeeks, full, maintenance,
    onStart, onSnooze, onNotYet, onClose }) {
  const hard = level === "hard";
  const eyebrow = full ? "Cut load full" : bigLoss && hard ? "5% lost this block" : stalled ? "Loss stalled" : "Cut load";
  const headline = hard ? "Time for a diet break" : stalled ? "Your loss has stalled" : `You've been cutting for ${weeks} weeks`;
  const body = hard
    ? (bigLoss && !full ? "You've lost 5% of your bodyweight this block, a great point to consolidate."
                        : `${weeks} weeks is a long stretch in a deficit. Let's spend a couple of weeks at maintenance.`)
    : stalled
      ? `The scale hasn't moved in about ${stallWeeks} weeks. A couple of weeks at maintenance is how you reset it.`
      : "A couple of weeks at maintenance now can ease diet fatigue and make the next stretch easier.";
  return (
    <V2Sheet label={headline} onScrim={onClose}>
      <div data-testid="v2-break-sheet" data-level={level}>
        <div className="v2-label" style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span style={{ color: "var(--amber-ink)" }}>{eyebrow}</span>
          <span>{weeks} weeks in a deficit</span>
        </div>
        <h2 style={{ margin: "8px 0 0", fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 28,
          lineHeight: 1.05, letterSpacing: ".02em" }}>{headline}</h2>
        <p style={{ margin: "8px 0 0", fontSize: 15, lineHeight: 1.45, color: "var(--ink)", opacity: .85 }}>{body}</p>
        <button data-testid="v2-break-start" onClick={onStart}
          style={{ ...V2_BTN.primary, width: "100%", marginTop: 18, height: 54, borderRadius: 14, fontSize: 20,
            letterSpacing: ".08em" }}>Start a 2-week break</button>
        {hard
          ? <button data-testid="v2-break-snooze" onClick={onSnooze}
              style={{ width: "100%", marginTop: 8, height: 46, borderRadius: 12, background: "var(--well)",
                boxShadow: "var(--well-shadow)", border: "none", color: "var(--ink)", fontFamily: V2_FONT.body,
                fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Remind me in 3 days</button>
          : <button data-testid="v2-break-notyet" onClick={onNotYet}
              style={{ width: "100%", marginTop: 8, height: 46, borderRadius: 12, background: "var(--well)",
                boxShadow: "var(--well-shadow)", border: "none", color: "var(--ink)", fontFamily: V2_FONT.body,
                fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Not yet</button>}
        <div style={{ textAlign: "center", fontSize: 12, color: "var(--dim)", marginTop: 10 }}>
          Your target moves to maintenance, about <span className="v2-num">{v2fmt(maintenance)}</span> kcal.
        </div>
      </div>
    </V2Sheet>
  );
}

function V2CutTape({ cutBar = null, cutBlock = null, cutPrompt = null, prof, hist = [], totals = { kcal: 0 },
    baseTDEE = 0, tdeeAdj = 0, tdeeFloor, setView = () => {},
    onStartDietBreak = () => {}, onCutPromptSnooze = () => {}, onCutNudgeDismiss = () => {} }) {
  const [sheet, setSheet] = useState(false);
  const [details, setDetails] = useState(false);
  const block = cutBlock || {};
  const draining = !!(cutBar && cutBar.draining);
  // Shown when App's cutBar says so (from CUT_BAR_MIN_LOAD while cutting, while load remains
  // otherwise); also while cutting with a live prompt, so a prompt can never lose its home.
  if (!cutBar && !(cutPrompt && block.start)) return null;

  const th = cutThresholds(prof || DEF_PROFILE);
  const load = Math.max(0, Number(block.load) || 0);
  const pctOf = v => Math.max(0, Math.min(100, (v / th.hard) * 100));
  const nudgePct = pctOf(th.soft);
  const fillPct = pctOf(load);
  const M = v2Maintenance({ baseTDEE, tdeeAdj, tdeeFloor });
  const todayK = todayKey();
  const head = (left, right, rightColor, extra = {}) => (
    <div className="v2-label" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
      <span>{left}</span>
      <span data-testid="v2-tape-status" {...extra} style={{ color: rightColor, letterSpacing: ".1em" }}>{right}</span>
    </div>
  );

  if (draining) {
    const bankLine = Math.round(M * V2_BANK_FRAC);
    const bd = v2BreakDays({ restDays: cutBar.restDays || 0, hist, todayK, bankLine });
    const breakLoad = Number(block.breakLoad) || load;
    const dayW = pctOf(breakLoad / DIET_BREAK_DAYS);
    const gaps = bd.days.filter(d => d.state !== "banked");
    const gapsEnd = Math.min(100, fillPct + gaps.length * dayW);
    const topPct = pctOf(breakLoad);
    const hatch = c => `repeating-linear-gradient(135deg, ${c} 0 1.5px, transparent 1.5px 4px)`;
    const gapColor = bd.under >= 2 ? "var(--amber-mark)" : "var(--dim)";
    const lineText = {
      W5: "You're not taking an effective break. Eat at maintenance.",
      W4: "Yesterday was under maintenance, so it didn't count towards your break.",
      W6: "Yesterday wasn't logged.",
      W10: `${bd.run} for ${bd.run}. This is what a break looks like.`,
    }[bd.line];
    const lineColor = bd.line === "W5" ? "var(--amber-ink)" : bd.line === "W10" ? "var(--teal)" : "var(--dim)";
    return (
      <div data-testid="v2-cut-tape" data-state="break">
        <button onClick={() => setDetails(v => !v)} aria-expanded={details}
          aria-label={`Cut load. On a break, ${bd.banked} of 14 days banked. Show details`}
          style={{ display: "block", width: "100%", background: "none", border: "none", padding: 0,
            textAlign: "left", cursor: "pointer" }}>
          {head("Cut load", `On a break · ${bd.banked} of 14 days banked`, "var(--teal)")}
        </button>
        <V2LoadTape fillPct={fillPct} fillColor="var(--teal)" nudgePct={nudgePct} pointerColor="var(--teal)">
          {topPct > gapsEnd && (
            <span aria-hidden="true" style={{ position: "absolute", bottom: 0, height: 5, left: `${gapsEnd}%`,
              width: `${topPct - gapsEnd}%`, border: "1px dashed var(--teal-edge)", borderLeft: 0 }}/>
          )}
          {gaps.map((g, i) => {
            const left = fillPct + i * dayW;
            if (left >= 100) return null;
            const pend = g.state === "pending";
            return (
              <span key={g.date} data-testid="v2-tape-gap" data-kind={g.state} role="img"
                aria-label={pend ? "Not banked yet, not logged" : "Not banked, under maintenance"}
                style={{ position: "absolute", bottom: 0, height: 9, left: `${left}%`,
                  width: `${Math.min(dayW, 100 - left)}%`,
                  ...(pend
                    ? { border: "1px dashed var(--dim)", borderBottom: 0 }
                    : { background: hatch(gapColor), borderLeft: `1px solid ${gapColor}`, borderRight: `1px solid ${gapColor}` }) }}/>
            );
          })}
        </V2LoadTape>
        <V2TapeScale nudgePct={nudgePct}/>
        {lineText && (
          <div data-testid="v2-break-line" data-line={bd.line}
            style={{ ...V2_LINE, color: lineColor, fontWeight: bd.line === "W5" ? 500 : 400 }}>
            {lineText}
            {bd.line === "W6" && (
              <button data-testid="v2-break-logit" onClick={() => setView("history")}
                style={{ background: "none", border: "none", padding: 0, marginLeft: 6, color: "var(--amber-ink)",
                  fontWeight: 600, fontSize: 13, textDecoration: "underline", textUnderlineOffset: 3, cursor: "pointer" }}>
                Log it</button>
            )}
          </div>
        )}
        <div data-testid="v2-bank-today" style={{ ...V2_LINE, marginTop: lineText ? 4 : 8 }}>
          Today <Num size={12.5} color="var(--ink)">{v2fmt(totals.kcal)}</Num> of{" "}
          <Num size={12.5} color="var(--ink)">{v2fmt(bankLine)}</Num> to bank it
        </div>
        {details && (
          <div data-testid="v2-break-details" style={{ ...V2_LINE, marginTop: 4 }}>
            About {v2Plural(cutBar.daysLeft, "day", "days")} to fully recharged. Recharging now sets up your next block.
            {cutBar.weightUp && " Weight up a little on a break is normal, usually water and glycogen, not fat."}
          </div>
        )}
      </div>
    );
  }

  // Cutting.
  const weeks = (cutBar && cutBar.weeks) || (cutPrompt && cutPrompt.weeks) ||
    Math.max(1, Math.round(daysBetween(block.start, todayK) / 7));
  const full = load >= th.hard;
  const hot  = load >= th.soft || !!cutPrompt;
  const level = (full || (cutPrompt && cutPrompt.level === "hard")) ? "hard" : hot ? "soft" : null;
  const status = full ? `Break due · ${weeks} weeks` : `${weeks} weeks`;
  const open = () => { if (level) setSheet(true); };
  return (
    <div data-testid="v2-cut-tape" data-state={full ? "due" : hot ? "hot" : "cutting"}>
      <div role={level ? "button" : undefined} tabIndex={level ? 0 : undefined}
        aria-label={level ? `Cut load, ${status}. Open break options` : `Cut load, ${status}`}
        onClick={open} onKeyDown={e => { if (level && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); open(); } }}
        style={{ cursor: level ? "pointer" : "default" }}>
        {head("Cut load", status, hot ? "var(--amber-ink)" : "var(--ink)")}
        <V2LoadTape fillPct={fillPct} fillColor={hot ? "var(--amber)" : "var(--dim)"} nudgePct={nudgePct}
          pointerColor={hot ? "var(--amber-mark)" : "var(--dim)"}/>
        <V2TapeScale nudgePct={nudgePct}/>
      </div>
      {sheet && level && (
        <V2BreakDueSheet level={level} weeks={weeks} full={full} maintenance={M}
          bigLoss={!!(cutPrompt && cutPrompt.bigLoss)} stalled={!!(cutPrompt && cutPrompt.stalled)}
          stallWeeks={(cutPrompt && cutPrompt.stallWeeks) || STALL_WEEKS}
          onStart={() => { setSheet(false); onStartDietBreak(); }}
          onSnooze={() => { setSheet(false); onCutPromptSnooze(); }}
          onNotYet={() => { setSheet(false); onCutNudgeDismiss(); }}
          onClose={() => setSheet(false)}/>
      )}
    </div>
  );
}

// ── Caution strip (O1 proposal) ──
// One strip under the gauge: the highest-priority safety caution, with "+N more". Conditions
// and meaning come from v1 Dashboard's cards; the copy is plainer. The safe-minimum notice is
// gone (D6) and there is no AI coach card.
function v2Cautions({ targets = {}, isCustomMode = false, customKcal = null, aggressiveCutAcked = false,
    baseTDEE = 0, tdeeAdj = 0, tdeeFloor, workouts = [], showGainWhileCutting = false,
    showRecharged = false, mode = "cut" }) {
  const out = [];
  const tdee = v2Maintenance({ baseTDEE, tdeeAdj, tdeeFloor });
  const kcal = v2fmt(targets.kcal);
  // Aggressive custom target — v1's targetWarning (red needs an answer; amber variants inform).
  if (isCustomMode && !targets.safeMinApplied && customKcal != null) {
    const diff = customKcal - tdee;
    if (diff < -1000) out.push({ kind: "aggressive", rank: aggressiveCutAcked ? 6 : 0, ack: !aggressiveCutAcked,
      title: "Not recommended",
      text: "This deficit is very deep. Extreme cuts cost muscle and energy, and slow your metabolism." });
    else if (diff < -750) out.push({ kind: "aggressive", rank: 6, title: "Aggressive deficit",
      text: `You may lose muscle alongside fat. Consider ${v2fmt(tdee - 750)} kcal or above.` });
    else if (targets.deficitFloor && customKcal < targets.deficitFloor) out.push({ kind: "aggressive", rank: 6,
      title: "Below your steady pace",
      text: `That's under the ${v2fmt(targets.deficitFloor)} kcal we'd set as your lowest safe target. Faster than that mostly costs muscle.` });
  }
  if (targets.lowFuel) {
    const burn = (workouts || []).reduce((s, w) => s + (w.kcal || 0), 0);
    out.push({ kind: "low-fuel", rank: 1, title: "Low on fuel today",
      text: `Today's training used about ${v2fmt(burn)} kcal, which doesn't leave much for recovery. Eating a bit more today would be worth it.`,
      why: "What matters is what's left once training has taken its share. At your body composition there isn't much spare, and running short for weeks tends to show up as flat training, poor sleep and low mood. One light day is nothing to worry about." });
  }
  if (showGainWhileCutting) out.push({ kind: "gain", rank: 2, title: "Weight up while cutting",
    text: "This is usually water, glycogen or muscle, not a slower metabolism. Your target hasn't been lowered.",
    why: "The scale weighs everything, not just fat. Under-eating and stress both make you hold water, and glycogen swings a kilo either way. None of that means you burn less, so your number stays where it is." });
  if (targets.bmrFloorApplied && !targets.safeMinApplied) out.push({ kind: "held", rank: 3,
    title: "Held at your minimum maintenance",
    text: `Maintenance can't sit below your body's resting needs, so today's target is held at ${kcal} kcal. If the scale keeps rising, a short diet break usually beats eating less.` });
  if (targets.deficitFloorApplied && !targets.safeMinApplied && !targets.bmrFloorApplied) out.push({ kind: "eased", rank: 4,
    title: "Eased to a steady pace",
    text: `A ${(MODES[mode] || MODES.cut).label.toLowerCase()} at your size would take too big a bite, so today's target is ${kcal} kcal.`,
    why: "Your lowest safe target is a quarter below what we think you burn, so it moves as you do. Losing faster mostly costs muscle, sleep and training, and is harder to stick to." });
  if (targets.floorsExceedKcal) out.push({ kind: "floors", rank: 7, title: "Protein and fat kept",
    text: "This target is too low to fit your minimum protein and fat, so those are kept and your macros add up to a bit more." });
  if (showRecharged) out.push({ kind: "recharged", rank: 8, good: true, dismiss: true, title: "Recharged",
    text: "You're in good shape to cut again, if you want to." });
  return out.sort((a, b) => a.rank - b.rank);
}
function V2CautionItem({ c, onAck, onDismiss, first }) {
  const [why, setWhy] = useState(false);
  const tone = c.good ? "var(--teal)" : "var(--amber-ink)";
  return (
    <div data-testid="v2-caution-item" data-kind={c.kind}
      style={{ display: "flex", gap: 10, alignItems: "flex-start",
        ...(first ? {} : { borderTop: "1px solid var(--hair)", paddingTop: 10, marginTop: 10 }) }}>
      <span style={{ color: c.good ? "var(--teal)" : "var(--amber-mark)", marginTop: 1 }}>
        <Icon name={c.good ? "check" : "warning"} size={18}/>
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <Label color={tone}>{c.title}</Label>
        <div style={{ fontSize: 13, lineHeight: 1.4, color: "var(--ink)", marginTop: 3 }}>
          {c.text}
          {c.why && (
            <button onClick={() => setWhy(v => !v)} aria-expanded={why}
              style={{ ...V2_BTN.text, padding: "0 0 0 6px", color: tone, fontWeight: 600, textDecoration: "underline",
                textUnderlineOffset: 3 }}>Why?</button>
          )}
        </div>
        {why && <div style={{ fontSize: 12.5, lineHeight: 1.45, color: "var(--dim)", marginTop: 4 }}>{c.why}</div>}
        {c.ack && (
          <button data-testid="v2-caution-ack" onClick={onAck}
            style={{ ...V2_BTN.outline, marginTop: 8, minHeight: 36, fontSize: 14 }}>Yes, I understand</button>
        )}
      </div>
      {c.dismiss && (
        <button data-testid="v2-caution-dismiss" aria-label="Dismiss" onClick={onDismiss}
          style={{ background: "none", border: "none", color: "var(--dim)", padding: 4, cursor: "pointer" }}>
          <Icon name="x" size={18}/>
        </button>
      )}
    </div>
  );
}
function V2CautionStrip(props) {
  const [expanded, setExpanded] = useState(false);
  const list = v2Cautions(props);
  if (!list.length) return null;
  const shown = expanded ? list : list.slice(0, 1);
  const more = list.length - 1;
  const onAck = props.onAckAggressiveCut || (() => {});
  const onDismiss = props.onDismissRecharged || (() => {});
  return (
    <Panel data-testid="v2-caution" data-top={list[0].kind} pad={12} role="status">
      {shown.map((c, i) => <V2CautionItem key={c.kind} c={c} first={i === 0} onAck={onAck} onDismiss={onDismiss}/>)}
      {more > 0 && (
        <button data-testid="v2-caution-more" aria-expanded={expanded} onClick={() => setExpanded(v => !v)}
          className="v2-label" style={{ background: "none", border: "none", padding: "8px 0 0 28px",
            color: "var(--dim)", cursor: "pointer" }}>
          {expanded ? "Show less" : `+${more} more`}
        </button>
      )}
    </Panel>
  );
}

// Early-return confirm (§7.5, ruling in reviews/early-return-ruling.md). Rendered by App whenever
// requestMode() is guarded, from any source. The forecast is computed at render from the remaining
// load at the CUT target's deficit (today's maintenance target would give infinity), forecasts the
// soft nudge, and says "a few days" once the load is already at or above it. Never stored.
function V2EarlyReturnSheet({ guard, block, profile, targets = {}, baseTDEE = 0, tdeeAdj, onKeep, onCut }) {
  const p = profile || DEF_PROFILE;
  const th = cutThresholds(p);
  const adj = tdeeAdj != null ? tdeeAdj : (targets.tdee != null ? targets.tdee - (baseTDEE || 0) : 0);
  const M = Math.max(sedentaryFloorOf(p), (baseTDEE || 0) + adj);
  const cutKcal = calcTargets(p, "cut", 0, adj).kcal;
  const perDay = dayCutLoad(cutKcal, M) || 1;
  const load = Math.max(0, Number(block && block.load) || 0);
  const fewDays = load >= th.soft;
  const w = Math.max(1, Math.round((th.soft - load) / perDay / 7));
  const d = Math.max(1, (guard && guard.daysLeft) || 1);
  const began = block && block.start
    ? v2DayMonth(new Date(block.start + "T12:00:00")) : null;
  return (
    <V2Sheet label="Back to cutting already?" onScrim={onKeep}>
      <div data-testid="v2-early-return">
        <h2 style={{ margin: 0, fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 28, lineHeight: 1.05,
          letterSpacing: ".02em" }}>Back to cutting already?</h2>
        <p data-testid="v2-er-forecast" style={{ margin: "10px 0 0", fontSize: 15, lineHeight: 1.45, color: "var(--ink)", opacity: .85 }}>
          About {v2Plural(d, "more rest day", "more rest days")} would finish this break, and if you cut now{" "}
          {fewDays ? "the break reminder will be back in a few days."
                   : `the next break reminder is likely in about ${v2Plural(w, "week", "weeks")} at your cut target.`}
        </p>
        {began && <p data-testid="v2-er-began" style={{ margin: "8px 0 0", fontSize: 13, color: "var(--dim)" }}>
          This block began on {began}.</p>}
        <button data-testid="v2-er-keep" onClick={onKeep}
          style={{ ...V2_BTN.primary, width: "100%", marginTop: 18, height: 54, borderRadius: 14, fontSize: 20,
            letterSpacing: ".08em" }}>Keep resting</button>
        <button data-testid="v2-er-cut" onClick={onCut}
          style={{ width: "100%", marginTop: 8, height: 46, borderRadius: 12, background: "var(--well)",
            boxShadow: "var(--well-shadow)", border: "none", color: "var(--ink)", fontFamily: V2_FONT.body,
            fontWeight: 600, fontSize: 14, cursor: "pointer" }}>Cut anyway</button>
      </div>
    </V2Sheet>
  );
}
// ── end REGION D ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// ██ TODAY v2 — the shell (§3 order). Same props as Dashboard, plus requestMode/onOpenAccount.
// ─────────────────────────────────────────────────────────────────────────────
function TodayV2(props) {
  return (
    <div data-testid="today-v2" style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px 40px",
      display: "flex", flexDirection: "column", gap: 14 }}>
      <V2Header {...props}/>
      <V2ModeLamps {...props}/>
      <V2CutTape {...props}/>
      <V2Gauge {...props}/>
      <V2CautionStrip {...props}/>
      <V2TargetEaten {...props}/>
      <V2Macros {...props}/>
      <V2CopyStats {...props}/>
      <V2LogButtons {...props}/>
      <V2MealList {...props}/>
      <V2Water {...props}/>
      <V2WeightTdee {...props}/>
      <V2Measurements {...props}/>
      <V2Workout {...props}/>
      <V2Last7 {...props}/>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION E — SETTINGS v2 (§6, D11, D13). Same props as ProfileScreen, plus account bits.
// ─────────────────────────────────────────────────────────────────────────────
// Theme-dependent looks that differ between the two mockups (settings.png / settings-light.png):
// the readout is a recessed well in dark but a raised card in light; a lit goal lamp is an amber
// tint in dark but an amber fill in light. Scoped to .v2s so nothing leaks.
const V2S_DARK = `--v2s-readout:var(--well); --v2s-readout-shadow:none;
  --v2s-lit-bg:var(--amber-bg); --v2s-lit-fg:var(--amber-ink); --v2s-lit-edge:var(--amber-edge);
  --v2s-seg-on:var(--panel); --v2s-seg-edge:var(--amber-edge); --v2s-field-edge:rgba(0,0,0,.35);
  --v2s-pill-bg:var(--amber-bg); --v2s-pill-fg:var(--amber-ink); --v2s-pill-edge:var(--amber-edge);`;
const V2S_LIGHT = `--v2s-readout:var(--panel-2); --v2s-readout-shadow:var(--panel-shadow);
  --v2s-lit-bg:var(--amber); --v2s-lit-fg:var(--amber-on); --v2s-lit-edge:var(--amber);
  --v2s-seg-on:var(--panel-2); --v2s-seg-edge:var(--amber-mark); --v2s-field-edge:transparent;
  --v2s-pill-bg:var(--amber); --v2s-pill-fg:var(--amber-on); --v2s-pill-edge:var(--amber);`;
const V2S_CSS = `
  .ui-v2 .v2s { ${V2S_LIGHT} }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) .ui-v2 .v2s { ${V2S_DARK} } }
  :root[data-theme="dark"] .ui-v2 .v2s { ${V2S_DARK} }
  .ui-v2 .v2s .v2s-field:focus-within { border-color: var(--amber-mark); }
  .ui-v2 .v2s .v2s-field input { background: transparent; border: none; outline: none; color: var(--ink);
    font-size: 20px; font-weight: 500; width: 100%; min-width: 0; padding: 0; }
  .ui-v2 .v2s .v2s-row:hover { background: var(--well); }
  .ui-v2 .v2s a { color: var(--dim); }
`;

// Plain labels with step ranges (§6). Keys and multipliers stay v1's ACTIVITY.
const V2S_ACTIVITY = {
  sedentary: { label: "Mostly sitting", steps: "<5k steps",   short: "Sitting" },
  light:     { label: "Lightly active", steps: "5–8k steps",  short: "Light" },
  active:    { label: "Active",         steps: "8–12k steps", short: "Active" },
  very:      { label: "Very active",    steps: "12k+ steps",  short: "Very active" },
};
const V2S_WEIGH = [["daily", "Daily"], ["few", "Few / wk"], ["weekly", "Weekly"], ["off", "Off"]];
const V2S_MODES = [["cut", "Cut"], ["maintain", "Maintain"], ["bulk", "Bulk"]];
const V2S_WUNITS = [["kg", "kg"], ["st", "st + lb"], ["lb", "lb"]];
const V2S_HUNITS = [["cm", "cm"], ["ftin", "ft + in"], ["in", "in"]];
const V2S_THEMES = [["dark", "Dark"], ["light", "Light"], ["system", "System"]];
const v2sDate = ts => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// Stored metric → display parts [[number, unit], …] in the chosen unit (reuses v1 converters).
const v2sWeightParts = (kg, u) => {
  if (u === "st") { const x = kgToStLb(kg); return [[x.st, "st"], [x.lb, "lb"]]; }
  if (u === "lb") return [[kgToLb(kg), "lb"]];
  return [[Number(kg) || 0, "kg"]];
};
const v2sHeightParts = (cm, u) => {
  if (u === "ftin") { const x = cmToFtIn(cm); return [[x.ft, "ft"], [x.in, "in"]]; }
  if (u === "in") return [[cmToInch(cm), "in"]];
  return [[Number(cm) || 0, "cm"]];
};

function V2SGlyph({ d, size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, display: "block" }}>
      {d.map((p, i) => <path key={i} d={p}/>)}
    </svg>
  );
}
const V2S_BACK = ["M19.6 12.1c-4.9-.1-9.8.1-14.7-.1", "M10.4 6.2c-1.9 2-3.8 3.9-5.6 5.9 1.8 2 3.7 3.9 5.6 5.8"];
const V2S_CHEV = ["M9.2 5.9c2 2 4.1 4 6 6.1-1.9 2-4 4-6 6.1"];

function V2SAvatar({ user, size = 40 }) {
  const [failed, setFailed] = useState(false);
  const letter = ((user && user.name) || "?")[0].toUpperCase();
  const box = { width: size, height: size, borderRadius: "50%", flexShrink: 0 };
  if (user && user.picture && !failed) {
    return <img src={user.picture} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)}
      style={{ ...box, display: "block", objectFit: "cover" }}/>;
  }
  return (
    <span aria-hidden="true" style={{ ...box, background: "var(--well)", boxShadow: "var(--well-shadow)",
      color: "var(--ink)", display: "grid", placeItems: "center",
      fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 18 }}>{letter}</span>
  );
}

function V2SHeader({ title, meta, onBack, backLabel, right }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "20px 0 0" }}>
      <button data-testid="v2-settings-back" aria-label={backLabel} onClick={onBack}
        style={{ width: 38, height: 38, borderRadius: 10, background: "var(--panel-2)", boxShadow: "var(--panel-shadow)",
          border: "none", color: "var(--dim)", display: "grid", placeItems: "center", flexShrink: 0, cursor: "pointer" }}>
        <V2SGlyph d={V2S_BACK}/>
      </button>
      <div style={{ minWidth: 0 }}>
        <h1 style={{ margin: 0, fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 26, lineHeight: 1,
          letterSpacing: ".06em", textTransform: "uppercase", color: "var(--ink)" }}>{title}</h1>
        <div style={{ fontFamily: V2_FONT.mono, fontWeight: 500, fontSize: 11, letterSpacing: ".1em",
          textTransform: "uppercase", color: "var(--dim)", marginTop: 5 }}>{meta}</div>
      </div>
      <div style={{ marginLeft: "auto" }}>{right}</div>
    </div>
  );
}

function V2SSect({ children }) {
  return <h2 style={{ margin: 0, fontFamily: V2_FONT.cond, fontWeight: 600, fontSize: 12, letterSpacing: ".16em",
    textTransform: "uppercase", color: "var(--dim)", padding: "22px 4px 8px" }}>{children}</h2>;
}
function V2SCard({ children, style, ...rest }) {
  return <Panel pad="14px 14px 16px" {...rest} style={{ borderRadius: 14, ...style }}>{children}</Panel>;
}
function V2SField({ children, aside, style, id }) {
  return (
    <div id={id} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8,
      fontFamily: V2_FONT.cond, fontWeight: 600, fontSize: 13, letterSpacing: ".14em", textTransform: "uppercase",
      color: "var(--ink)", ...style }}>
      <span>{children}</span>
      {aside && <span style={{ fontFamily: V2_FONT.body, fontWeight: 400, fontSize: 12, letterSpacing: 0,
        textTransform: "none", color: "var(--dim)", textAlign: "right" }}>{aside}</span>}
    </div>
  );
}
function V2SHint({ children, warn, style, ...rest }) {
  return <p {...rest} style={{ margin: "8px 0 0", fontFamily: V2_FONT.body, fontSize: 12.5, lineHeight: 1.45,
    color: warn ? "var(--amber-ink)" : "var(--dim)", ...style }}>{children}</p>;
}

// Segmented choice (radio group). value === null lights nothing.
function V2SSeg({ options, value, onChange, label, testid }) {
  return (
    <div role="radiogroup" aria-label={label} data-testid={testid}
      style={{ display: "grid", gridAutoFlow: "column", gridAutoColumns: "1fr", gap: 3, background: "var(--well)",
        boxShadow: "var(--well-shadow)", borderRadius: 9, padding: 3, marginTop: 10 }}>
      {options.map(([v, lbl, extra]) => {
        const on = value === v;
        return (
          <button key={v} role="radio" aria-checked={on} data-testid={testid && `${testid}-${v}`}
            onClick={() => onChange(v)}
            style={{ minHeight: 36, borderRadius: 6, border: "none", cursor: "pointer", padding: "0 4px",
              background: on ? "var(--v2s-seg-on)" : "transparent",
              boxShadow: on ? "inset 0 0 0 1px var(--v2s-seg-edge)" : "none",
              color: on ? "var(--ink)" : "var(--dim)", fontFamily: V2_FONT.cond, fontWeight: 600, fontSize: 13,
              letterSpacing: ".12em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
            {lbl}
            {extra != null && <span className="v2-num" style={{ fontSize: 12, fontWeight: 500, letterSpacing: 0,
              color: "var(--amber-ink)", marginLeft: 6 }}>{extra}</span>}
          </button>
        );
      })}
    </div>
  );
}

// Number box with its unit inside, on the well.
function V2SBox({ children, unit }) {
  return (
    <label className="v2s-field" style={{ display: "flex", alignItems: "baseline", gap: 6, background: "var(--well)",
      boxShadow: "var(--well-shadow)", border: "1px solid var(--v2s-field-edge)", borderRadius: 9,
      padding: "10px 12px 9px", marginTop: 8, flex: 1, minWidth: 0, cursor: "text" }}>
      {children}
      <span className="v2-num" style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".1em",
        textTransform: "uppercase", color: "var(--dim)" }}>{unit}</span>
    </label>
  );
}

// Weight / height editor. Same glue as v1 MeasureField (seed once from the stored metric value,
// edit local strings, rebuild metric on every keystroke) and the SAME MEASURE_CFG converters —
// only the look differs. The parent keys it by unit so a unit switch reseeds it.
function V2SMeasure({ metric, unit, onChange, name, testid }) {
  const cfg = MEASURE_CFG[unit] || MEASURE_CFG.kg;
  const [vals, setVals] = useState(() => cfg.seed(metric));
  const commit = (i, raw) => {
    const next = vals.slice(); next[i] = raw;
    setVals(next);
    onChange(cfg.build(next));
  };
  const compound = cfg.f.length > 1;
  return (
    <div data-testid={testid} style={{ display: "flex", gap: 6 }}>
      {cfg.f.map((u, i) => (
        <V2SBox key={i} unit={u}>
          <input type="number" min="0" value={vals[i]} aria-label={`${name} ${u}`}
            max={u === "lb" && compound ? "13" : u === "in" && compound ? "11" : undefined}
            inputMode={u === "kg" || u === "lb" ? "decimal" : "numeric"}
            onChange={e => commit(i, e.target.value)}/>
        </V2SBox>
      ))}
    </div>
  );
}

function V2SNavRow({ title, sub, onClick, testid }) {
  return (
    <button className="v2s-row" data-testid={testid} onClick={onClick}
      style={{ display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 60, textAlign: "left",
        padding: "14px 14px 14px 16px", background: "transparent", border: "none", cursor: "pointer" }}>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: "block", fontFamily: V2_FONT.cond, fontWeight: 600, fontSize: 17, lineHeight: 1.1,
          letterSpacing: ".05em", textTransform: "uppercase", color: "var(--ink)" }}>{title}</span>
        <span style={{ display: "block", fontFamily: V2_FONT.body, fontSize: 13, lineHeight: 1.3, color: "var(--dim)",
          marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{sub}</span>
      </span>
      <span style={{ color: "var(--dim)" }}><V2SGlyph d={V2S_CHEV} size={16}/></span>
    </button>
  );
}
function V2SList({ children }) {
  const kids = React.Children.toArray(children).filter(Boolean);
  return (
    <Panel pad={0} style={{ borderRadius: 14, overflow: "hidden" }}>
      {kids.map((c, i) => <div key={i} style={i ? { borderTop: "1px solid var(--panel)" } : undefined}>{c}</div>)}
    </Panel>
  );
}
// A read-only label / value line (Advanced, Account).
function V2SStat({ label, children, testid }) {
  return (
    <div data-testid={testid} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
      gap: 12, padding: "9px 0", borderBottom: "1px solid var(--hair)" }}>
      <span style={{ fontFamily: V2_FONT.body, fontSize: 13.5, color: "var(--dim)" }}>{label}</span>
      <span className="v2-num" style={{ fontSize: 14, fontWeight: 500, color: "var(--ink)", textAlign: "right" }}>{children}</span>
    </div>
  );
}
function V2SUnitNum({ parts }) {
  return parts.map(([n, u], i) => (
    <React.Fragment key={i}>{i ? " " : ""}{n}<span style={{ fontSize: 11, color: "var(--dim)" }}> {u}</span></React.Fragment>
  ));
}

function SettingsV2(props) {
  const { profile, onSave, onBack, tdeeAdj = 0, weighIns = [], aggressiveCutAcked = false,
    onResetAdjustment = () => {}, muteMeasurements = false, onToggleMuteMeasurements = () => {},
    requestMode, mode = "cut", customKcal = null, onSetCustomKcal = () => {}, targets,
    authState, authUser, consentInfo, onExport = () => {}, onExportCSV = null, onSignOut = () => {}, onDelete = async () => {},
    onSignIn = () => {} } = props;

  const [view, setView]   = useState("top");         // top | body | units | account | advanced
  const [f, setF]         = useState({ ...DEF_PROFILE, ...profile });
  const [saved, setSaved] = useState(false);
  const [savedNote, setSavedNote] = useState("Saved");
  const prevSex  = React.useRef(profile ? profile.sex || null : null);
  const firstRun = React.useRef(true);
  const rootRef  = React.useRef(null);
  const [wUnit, setWU]    = useState(getWUnit());     // display only — storage stays kg
  const [hUnit, setHU]    = useState(getHUnit());     // display only — storage stays cm
  const [theme, setThemeChoice] = useState(getTheme());
  const [ownEditing, setOwnEditing] = useState(false);
  const [ownVal, setOwnVal] = useState("");
  const [askReset, setAskReset] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy]   = useState(false);
  const [err, setErr]     = useState("");
  const set = (k, v) => setF(p => ({ ...p, [k]: v }));

  // Same validity and auto-save as v1 ProfileScreen (600 ms debounce, same watched fields, same
  // sex-change note). f carries every stored field, dietary included, so nothing is dropped (D6:
  // diet settings are not shown, but stored data is left alone). The first run saves silently,
  // as v1 does, so a brand-new user's defaults become their profile without a "Saved" flash.
  const valid = Number(f.weight) > 0 && Number(f.height) > 0 && Number(f.bodyFat) > 0 && Number(f.bodyFat) < 100;
  useEffect(() => {
    if (!valid) return;
    const quiet = firstRun.current;
    firstRun.current = false;
    const t = setTimeout(() => {
      onSave(f);
      if (quiet) return;
      haptic();
      const sexChanged = prevSex.current != null && prevSex.current !== f.sex;
      prevSex.current = f.sex;
      setSavedNote(sexChanged ? "Targets updated" : "Saved");
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    }, 600);
    return () => clearTimeout(t);
  }, [f.weight, f.height, f.bodyFat, f.sex, f.activity, f.weighCadence]); // eslint-disable-line

  const firstView = React.useRef(true);
  useEffect(() => {
    if (firstView.current) { firstView.current = false; return; }
    try { rootRef.current && rootRef.current.scrollIntoView({ block: "start" }); } catch (e) {}
    setAskReset(false); setConfirmDel(false); setTyped(""); setErr("");
  }, [view]);

  const signedIn = authState === "premium" && !!authUser;
  const isCustom = customKcal != null;
  const kcal     = targets ? targets.kcal : calcTargets(f, mode, 0, tdeeAdj).kcal;
  // "Auto N": the live target when auto is on. While a custom target is set the stored goal isn't
  // a prop, so N is the worked-out target for the mode the custom number implies.
  const autoKcal = isCustom ? calcTargets(f, mode, 0, tdeeAdj).kcal : kcal;
  const modeLabel = (V2S_MODES.find(([k]) => k === mode) || V2S_MODES[0])[1];
  const actKey   = f.activity && V2S_ACTIVITY[f.activity] ? f.activity : null;
  const bfVal    = Number(f.bodyFat);
  const bfImplausible = bfVal > 0 && (bfVal < 4 || bfVal > 50);
  const consentTs = consentInfo && (consentInfo.healthConsentAt || consentInfo.agreedAt);
  const themeName = (V2S_THEMES.find(([k]) => k === theme) || V2S_THEMES[2])[1].toLowerCase();

  const savedTag = saved && (
    <span data-testid="v2-settings-saved" role="status" className="v2-num"
      style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".14em", textTransform: "uppercase",
        color: "var(--amber-ink)" }}>{savedNote}</span>
  );
  const sub = (title, children) => (
    <>
      <V2SHeader title={title} meta="Settings" backLabel="Back to Settings" onBack={() => setView("top")} right={savedTag}/>
      {children}
    </>
  );

  const pickGoal = k => { haptic(); if (requestMode) requestMode(k, "settings"); };
  const commitOwn = () => {
    const v = parseInt(ownVal);
    if (v > 0) { haptic(); onSetCustomKcal(v); }
    setOwnEditing(false);
  };
  const runDelete = async () => {
    setBusy(true); setErr("");
    try { await onDelete(); }
    catch (e) { setErr(e.message || "Deletion failed."); setBusy(false); }
  };
  const delReady = typed.trim().toUpperCase() === "DELETE" && !busy;

  // ── Top screen ────────────────────────────────────────────────────────────
  const top = (
    <>
      <V2SHeader title="Settings" meta="Changes save automatically" backLabel="Back to Today" onBack={onBack} right={savedTag}/>

      <div data-testid="v2-settings-identity" style={{ display: "flex", alignItems: "center", gap: 12, padding: "18px 4px 0" }}>
        <V2SAvatar user={signedIn ? authUser : null}/>
        {signedIn ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden",
                textOverflow: "ellipsis" }}>{authUser.name || "Signed in"}</div>
              <div style={{ fontSize: 12.5, color: "var(--dim)", marginTop: 2 }}>Signed in with Google</div>
              {authUser.email && <div style={{ fontSize: 12.5, color: "var(--dim)", whiteSpace: "nowrap",
                overflow: "hidden", textOverflow: "ellipsis" }}>{authUser.email}</div>}
            </div>
            <span data-testid="v2-settings-premium-tag" className="v2-num" style={{ fontSize: 10, fontWeight: 700,
              letterSpacing: ".12em", textTransform: "uppercase", color: "var(--amber-ink)",
              border: "1px solid var(--amber-edge)", borderRadius: 4, padding: "4px 5px 3px" }}>Premium</span>
          </>
        ) : (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 15, lineHeight: 1.2 }}>Not signed in</div>
              <div style={{ fontSize: 12.5, color: "var(--dim)", marginTop: 2 }}>Your data stays on this phone</div>
            </div>
            <button data-testid="v2-settings-signin" onClick={onSignIn}
              style={{ ...V2_BTN.outline, minHeight: 36, fontSize: 15 }}>Sign in</button>
          </>
        )}
      </div>

      <div data-testid="v2-settings-readout" aria-label="Your numbers"
        style={{ marginTop: 18, background: "var(--v2s-readout)", boxShadow: "var(--v2s-readout-shadow)",
          borderRadius: 18, padding: "16px 16px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Label>Daily target{isCustom ? " · your own" : ""}</Label>
          <span data-testid="v2-readout-mode" className="v2-num" style={{ fontSize: 11, fontWeight: 700, lineHeight: 1,
            letterSpacing: ".14em", textTransform: "uppercase", color: "var(--v2s-pill-fg)", background: "var(--v2s-pill-bg)",
            border: "1px solid var(--v2s-pill-edge)", borderRadius: 5, padding: "6px 9px 5px" }}>{modeLabel}</span>
        </div>
        <div style={{ marginTop: 10, display: "flex", alignItems: "baseline" }}>
          <Num data-testid="v2-readout-target" size={44} weight={600} color="var(--amber-ink)"
            style={{ lineHeight: 1, letterSpacing: "-.03em" }}>{v2fmt(kcal)}</Num>
          <Num size={12} color="var(--dim)" style={{ letterSpacing: ".14em", marginLeft: 6, textTransform: "uppercase" }}>kcal</Num>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, auto)", justifyContent: "space-between", gap: 8,
          marginTop: 14, paddingTop: 12, borderTop: "1px dashed var(--hair)" }}>
          {[["Weight", "v2-readout-weight", <V2SUnitNum parts={v2sWeightParts(f.weight, wUnit)}/>],
            ["Height", "v2-readout-height", <V2SUnitNum parts={v2sHeightParts(f.height, hUnit)}/>],
            ["Body fat", "v2-readout-bf", <V2SUnitNum parts={[[f.bodyFat, "%"]]}/>],
            ["Activity", "v2-readout-activity", actKey ? V2S_ACTIVITY[actKey].short : "Not set"]].map(([l, id, v]) => (
            <div key={l} style={{ minWidth: 0 }}>
              <Label style={{ display: "block", fontSize: 9.5, marginBottom: 4 }}>{l}</Label>
              <Num data-testid={id} size={14}>{v}</Num>
            </div>
          ))}
        </div>
      </div>

      <V2SSect>You</V2SSect>
      <V2SList>
        <V2SNavRow testid="v2-settings-row-body" title="Body & goal" onClick={() => setView("body")}
          sub="Goal, daily target, body stats, activity, reminders"/>
        <V2SNavRow testid="v2-settings-row-units" title="Units & look" onClick={() => setView("units")}
          sub={`Weight in ${(V2S_WUNITS.find(([k]) => k === wUnit) || V2S_WUNITS[0])[1]} · height in ${(V2S_HUNITS.find(([k]) => k === hUnit) || V2S_HUNITS[0])[1]} · ${themeName}`}/>
      </V2SList>

      <V2SSect>App</V2SSect>
      <V2SList>
        <V2SNavRow testid="v2-settings-row-account" title="Account & data" onClick={() => setView("account")}
          sub={signedIn ? "Download my data, sign out, delete account" : "Sign in, Premium, download my data"}/>
        <V2SNavRow testid="v2-settings-row-advanced" title="Advanced" onClick={() => setView("advanced")}
          sub="How your target is worked out, reset learning"/>
      </V2SList>

      <footer data-testid="v2-settings-footer" style={{ padding: "22px 4px 0", textAlign: "center" }}>
        <nav aria-label="Legal" style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: "4px 14px",
          fontSize: 13, fontWeight: 500 }}>
          {[["Privacy", LEGAL.privacy], ["Terms", LEGAL.terms], ["Who handles my data", LEGAL.subprocessors]].map(([l, h]) => (
            <a key={l} href={h} target="_blank" rel="noopener" style={{ color: "var(--dim)",
              textDecorationColor: "var(--faint)", textUnderlineOffset: 3 }}>{l}</a>
          ))}
        </nav>
        {consentTs && (
          <div data-testid="v2-settings-consent" style={{ fontSize: 12, color: "var(--dim)", marginTop: 10 }}>
            Health-data consent given {v2sDate(consentTs)} (policy v{consentInfo.version || consentInfo.policyVersion || POLICY_VERSION})
          </div>
        )}
        <div data-testid="v2-settings-version" className="v2-num" style={{ fontSize: 11, fontWeight: 500,
          letterSpacing: ".12em", textTransform: "uppercase", color: "var(--dim)", marginTop: 12 }}>
          Fuel Log {APP_VERSION} · updated {new Date(APP_PATCH_DATE + "T12:00:00")
            .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
        </div>
      </footer>
    </>
  );

  // ── 1. Body & goal ───────────────────────────────────────────────────────
  const ownOn = isCustom || ownEditing;
  const body = sub("Body & goal", (
    <>
      <V2SSect>Goal</V2SSect>
      <V2SCard data-testid="v2-settings-goal">
        <V2SField id="v2s-goal-lbl">What are you doing?</V2SField>
        <div role="radiogroup" aria-labelledby="v2s-goal-lbl"
          style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginTop: 10 }}>
          {V2S_MODES.map(([k, lbl]) => {
            const lit = !isCustom && mode === k;
            return (
              <button key={k} role="radio" aria-checked={lit} data-testid={`v2-goal-${k}`} onClick={() => pickGoal(k)}
                style={{ minHeight: 40, borderRadius: 6, cursor: "pointer", fontFamily: V2_FONT.mono, fontWeight: 700,
                  fontSize: 12, letterSpacing: ".14em", textTransform: "uppercase",
                  background: lit ? "var(--v2s-lit-bg)" : "var(--well)", color: lit ? "var(--v2s-lit-fg)" : "var(--dim)",
                  border: `1px solid ${lit ? "var(--v2s-lit-edge)" : "var(--v2s-field-edge)"}`,
                  boxShadow: lit ? "none" : "var(--well-shadow)" }}>{lbl}</button>
            );
          })}
        </div>
        <V2SField style={{ marginTop: 16 }}>Daily target</V2SField>
        <V2SSeg label="Daily target" testid="v2-target" value={ownOn ? "own" : "auto"}
          options={[["auto", "Auto", v2fmt(autoKcal)], ["own", "Set my own"]]}
          onChange={v => {
            if (v === "auto") { setOwnEditing(false); if (isCustom) onSetCustomKcal(null); }
            else if (!ownOn) { setOwnVal(String(kcal)); setOwnEditing(true); }
          }}/>
        {ownOn && (
          <V2SBox unit="kcal">
            <input data-testid="v2-target-own-input" type="number" inputMode="numeric" min="0" aria-label="My daily target in kcal"
              value={ownEditing ? ownVal : String(customKcal)} autoFocus={ownEditing}
              onFocus={() => { if (!ownEditing) { setOwnVal(String(customKcal)); setOwnEditing(true); } }}
              onChange={e => { setOwnVal(e.target.value); setOwnEditing(true); }}
              onBlur={commitOwn}
              onKeyDown={e => { if (e.key === "Enter") e.target.blur(); if (e.key === "Escape") setOwnEditing(false); }}/>
          </V2SBox>
        )}
        <V2SHint>
          {ownOn ? "Your own number. Picking a goal above goes back to auto." :
            "Worked out from your body and goal. Workouts are added on top when you log them."}
        </V2SHint>
        {isCustom && targets && targets.safeMinApplied && (
          <V2SHint warn>Held at the safe minimum, {v2fmt(targets.kcal)} kcal.</V2SHint>
        )}
      </V2SCard>

      <V2SSect>Body</V2SSect>
      <V2SCard data-testid="v2-settings-body">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <div style={{ minWidth: 0 }}>
            <V2SField>Weight</V2SField>
            <V2SMeasure key={wUnit} testid="v2-weight" name="Weight" metric={f.weight} unit={wUnit} onChange={v => set("weight", v)}/>
          </div>
          <div style={{ minWidth: 0 }}>
            <V2SField>Height</V2SField>
            <V2SMeasure key={hUnit} testid="v2-height" name="Height" metric={f.height} unit={hUnit} onChange={v => set("height", v)}/>
          </div>
        </div>
        <V2SField style={{ marginTop: 14 }}>Body fat</V2SField>
        <V2SBox unit="%">
          <input data-testid="v2-bodyfat" type="number" min="0" max="99" inputMode="decimal" aria-label="Body fat %"
            value={f.bodyFat} onChange={e => set("bodyFat", e.target.value)}/>
        </V2SBox>
        {bfImplausible
          ? <V2SHint warn>That seems unusual. Double-check it, as it sets your targets.</V2SHint>
          : <V2SHint data-testid="v2-bodyfat-hint">Not sure? Start with <b style={{ color: "var(--ink)", fontWeight: 500 }}>25%</b> for
              men or <b style={{ color: "var(--ink)", fontWeight: 500 }}>30%</b> for women. A closer figure gives a better target.</V2SHint>}
        <V2SField style={{ marginTop: 14 }} aside="sets your safe minimum">Sex</V2SField>
        <V2SSeg label="Sex" testid="v2-sex" value={f.sex || null} onChange={v => set("sex", v)}
          options={[["male", "Male"], ["female", "Female"]]}/>
        {!f.sex && <V2SHint warn>Not set yet. Targets use the male figures until you choose.</V2SHint>}
      </V2SCard>

      <V2SCard style={{ marginTop: 10 }}>
        <V2SField id="v2s-act-lbl" aside="your day, not counting workouts">Activity</V2SField>
        <div role="radiogroup" aria-labelledby="v2s-act-lbl" style={{ display: "grid", gap: 4, marginTop: 10 }}>
          {ACTIVITY_ORDER.map(k => {
            const on = actKey === k;
            return (
              <button key={k} role="radio" aria-checked={on} data-testid={`v2-activity-${k}`} onClick={() => set("activity", k)}
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", minHeight: 40, borderRadius: 9,
                  background: on ? "var(--v2s-seg-on)" : "var(--well)", boxShadow: on ? "none" : "var(--well-shadow)",
                  border: `1px solid ${on ? "var(--v2s-seg-edge)" : "var(--v2s-field-edge)"}`, cursor: "pointer", textAlign: "left" }}>
                <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: "50%", flexShrink: 0,
                  border: `1.5px solid ${on ? "var(--amber-mark)" : "var(--faint)"}`,
                  background: on ? "radial-gradient(circle, var(--amber-mark) 0 3.5px, transparent 4px)" : "none" }}/>
                <span style={{ fontWeight: 500, fontSize: 14, color: "var(--ink)" }}>{V2S_ACTIVITY[k].label}</span>
                <span className="v2-num" style={{ marginLeft: "auto", fontSize: 12, color: "var(--dim)", whiteSpace: "nowrap" }}>
                  {V2S_ACTIVITY[k].steps}</span>
              </button>
            );
          })}
        </div>
        {!actKey && <V2SHint warn>Pick your usual day. Until then targets assume mostly sitting.</V2SHint>}
      </V2SCard>

      <V2SSect>Reminders</V2SSect>
      <V2SCard data-testid="v2-settings-reminders">
        <V2SField aside="uses your 7-day trend">Weigh-ins</V2SField>
        <V2SSeg label="Weigh-in reminders" testid="v2-weigh" value={weighCadenceOf(f)} options={V2S_WEIGH}
          onChange={v => set("weighCadence", v)}/>
        <V2SField style={{ marginTop: 14 }} aside={f.sex === "female" ? "neck, waist, hip" : "neck, waist"}>Measurements</V2SField>
        <V2SSeg label="Measurement reminders" testid="v2-measure" value={muteMeasurements ? "off" : "weekly"}
          options={[["weekly", "Weekly"], ["off", "Off"]]}
          onChange={v => { const mute = v === "off"; if (mute !== muteMeasurements) onToggleMuteMeasurements(mute); }}/>
        <V2SHint>You can always log either from the weight panel on Today.</V2SHint>
      </V2SCard>
    </>
  ));

  // ── 2. Units & look ──────────────────────────────────────────────────────
  const units = sub("Units & look", (
    <>
      <V2SSect>Units</V2SSect>
      <V2SCard>
        <V2SField>Weight</V2SField>
        <V2SSeg label="Weight unit" testid="v2-wunit" value={wUnit} options={V2S_WUNITS}
          onChange={u => { setWU(u); setWUnit(u); haptic(); }}/>
        <V2SField style={{ marginTop: 14 }}>Height</V2SField>
        <V2SSeg label="Height unit" testid="v2-hunit" value={hUnit} options={V2S_HUNITS}
          onChange={u => { setHU(u); setHUnit(u); haptic(); }}/>
        <V2SHint>Only changes how numbers are shown. What's stored stays the same.</V2SHint>
      </V2SCard>
      <V2SSect>Look</V2SSect>
      <V2SCard>
        <V2SField>Theme</V2SField>
        <V2SSeg label="Theme" testid="v2-theme" value={theme} options={V2S_THEMES}
          onChange={v => { applyTheme(v); setThemeChoice(v); haptic(); }}/>
        <V2SHint>System follows your phone's light or dark setting.</V2SHint>
      </V2SCard>
    </>
  ));

  // ── 3. Account & data (everyone) ─────────────────────────────────────────
  const account = sub("Account & data", (
    <>
      <V2SSect>Premium</V2SSect>
      <V2SCard data-testid="v2-account-premium">
        {signedIn ? (
          <>
            <V2SStat label="Status">Active</V2SStat>
            {authUser.subExpiry && <V2SStat label="Until">{v2sDate(authUser.subExpiry)}</V2SStat>}
            <V2SHint>Signed in as {authUser.email || authUser.name}. Your log syncs across devices.</V2SHint>
          </>
        ) : (
          <>
            <div style={{ fontSize: 14, lineHeight: 1.45 }}>Premium adds AI food logging and sync across devices.</div>
            <button data-testid="v2-account-upgrade" onClick={onSignIn}
              style={{ ...V2_BTN.primary, width: "100%", marginTop: 12, fontSize: 17 }}>Upgrade</button>
            <V2SHint>Already have it? Upgrade signs you in.</V2SHint>
          </>
        )}
      </V2SCard>

      <V2SSect>Your data</V2SSect>
      <V2SCard>
        <button data-testid="v2-account-export" onClick={onExport} style={{ ...V2_BTN.quiet, width: "100%",
          display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span>Download my data</span><span className="v2-num" style={{ fontSize: 11, color: "var(--dim)" }}>JSON</span>
        </button>
        <V2SHint>A copy of everything stored, in a portable file.</V2SHint>
        {/* Owner Q3 (History review): the CSV moved here from the History header. */}
        {onExportCSV && (
          <>
            <button data-testid="v2-account-export-csv" onClick={onExportCSV} style={{ ...V2_BTN.quiet, width: "100%",
              marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span>Daily history</span><span className="v2-num" style={{ fontSize: 11, color: "var(--dim)" }}>CSV</span>
            </button>
            <V2SHint>One row a day: food, water, weight and tape, for a spreadsheet.</V2SHint>
          </>
        )}
      </V2SCard>

      {signedIn && (
        <>
          <V2SSect>Session</V2SSect>
          <V2SCard>
            <button data-testid="v2-account-signout" onClick={onSignOut} style={{ ...V2_BTN.quiet, width: "100%" }}>Sign out</button>
          </V2SCard>

          <V2SSect>Delete</V2SSect>
          <V2SCard>
            {!confirmDel ? (
              <button data-testid="v2-account-delete" onClick={() => { setConfirmDel(true); setErr(""); }}
                style={{ ...V2_BTN.quiet, width: "100%", color: "var(--rust)" }}>Delete account</button>
            ) : (
              <div data-testid="v2-account-delete-confirm">
                <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>
                  This permanently deletes your account and <strong>all</strong> your data (profile, weigh-ins,
                  logs, history, badges). This cannot be undone. Type <strong>DELETE</strong> to confirm.
                </div>
                <input data-testid="v2-account-delete-input" aria-label="Type DELETE to confirm" value={typed}
                  onChange={e => setTyped(e.target.value)} placeholder="DELETE" disabled={busy}
                  style={{ ...V2_INPUT, marginTop: 12 }}/>
                {err && <div role="alert" style={{ fontSize: 12.5, color: "var(--rust)", marginTop: 8 }}>{err}</div>}
                <button data-testid="v2-account-delete-go" onClick={runDelete} disabled={!delReady}
                  style={{ ...V2_BTN.quiet, width: "100%", marginTop: 12, color: "var(--rust)",
                    borderColor: "var(--rust)", opacity: delReady ? 1 : 0.5 }}>
                  {busy ? "Deleting…" : "Permanently delete everything"}
                </button>
                <button onClick={() => { setConfirmDel(false); setTyped(""); setErr(""); }} disabled={busy}
                  style={{ ...V2_BTN.text, width: "100%", marginTop: 4 }}>Cancel</button>
              </div>
            )}
            <V2SHint>Prefer email? Contact <a href="mailto:fuellogadmin@gmail.com">fuellogadmin@gmail.com</a>.</V2SHint>
          </V2SCard>
        </>
      )}
    </>
  ));

  // ── 4. Advanced ──────────────────────────────────────────────────────────
  // Same arithmetic as v1 ProfileScreen's Calculated stats (calcTargets / sedentaryFloorOf).
  const prev        = calcTargets(f, "cut", 0, 0);
  const formulaTDEE = prev.tdee;
  const tdeeFloor   = sedentaryFloorOf(f);
  const adjTDEE     = Math.max(tdeeFloor, formulaTDEE + tdeeAdj);
  const tdeeFloored = formulaTDEE + tdeeAdj < tdeeFloor;
  const confidence  = weighIns.length >= 28 ? "Calibrated" : weighIns.length >= 14 ? "Learning" : weighIns.length >= 6 ? "Estimating" : "Not enough weigh-ins yet";
  const advanced = sub("Advanced", (
    <>
      <V2SSect>How your target is worked out</V2SSect>
      <V2SCard data-testid="v2-adv-how">
        <V2SHint style={{ marginTop: 0, marginBottom: 6 }}>
          Lean mass sets your resting burn. Your usual day turns that into maintenance, and your weigh-ins
          fine-tune it over time. Each goal then sits below, at or above maintenance.
        </V2SHint>
        {valid ? (
          <>
            <V2SStat label="Lean mass">{prev.lbm} kg</V2SStat>
            <V2SStat label="Resting burn (BMR)">{v2fmt(prev.bmr)} kcal</V2SStat>
            <V2SStat label="Maintenance from your body">{v2fmt(formulaTDEE)} kcal</V2SStat>
            <V2SStat label="Learned adjustment" testid="v2-adv-adj">{tdeeAdj > 0 ? "+" : ""}{tdeeAdj} kcal</V2SStat>
            <V2SStat label="Maintenance now">{v2fmt(adjTDEE)} kcal</V2SStat>
            <V2SStat label="Confidence">{confidence}</V2SStat>
            {tdeeFloored && <V2SHint warn>Held at your minimum maintenance. It can't sit below sedentary energy use.</V2SHint>}
            <div style={{ marginTop: 14 }}><Label>Targets for each goal</Label></div>
            <div role="table" aria-label="Targets for each goal" style={{ marginTop: 6 }}>
              <div role="row" style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr .7fr .7fr .7fr", gap: 6, padding: "4px 0" }}>
                {["Goal", "kcal", "P", "C", "F"].map((h, i) => <Label key={h} role="columnheader"
                  style={{ fontSize: 9.5, textAlign: i ? "right" : "left" }}>{h}</Label>)}
              </div>
              {V2S_MODES.map(([k, lbl]) => {
                const t = calcTargets(f, k, 0, tdeeAdj);
                return (
                  <div key={k} role="row" data-testid={`v2-adv-target-${k}`} style={{ display: "grid",
                    gridTemplateColumns: "1.3fr 1fr .7fr .7fr .7fr", gap: 6, padding: "7px 0", borderTop: "1px solid var(--hair)" }}>
                    <span role="cell" style={{ fontFamily: V2_FONT.cond, fontWeight: 600, fontSize: 14, letterSpacing: ".1em",
                      textTransform: "uppercase" }}>{lbl}</span>
                    {[v2fmt(t.kcal), t.protein + "g", t.carbs + "g", t.fat + "g"].map((v, i) =>
                      <Num key={i} role="cell" size={13.5} style={{ textAlign: "right" }}>{v}</Num>)}
                  </div>
                );
              })}
            </div>
            <V2SHint>Workout calories are added when you log a session.</V2SHint>
          </>
        ) : <V2SHint warn>Fill in weight, height and body fat in Body & goal to see the working.</V2SHint>}
      </V2SCard>

      <V2SSect>Learning</V2SSect>
      <V2SCard>
        {!askReset ? (
          <>
            <button data-testid="v2-adv-reset" onClick={() => setAskReset(true)} disabled={tdeeAdj === 0}
              style={{ ...V2_BTN.quiet, width: "100%", opacity: tdeeAdj === 0 ? 0.5 : 1 }}>Reset learned adjustment</button>
            <V2SHint>{tdeeAdj === 0 ? "Nothing learned yet. Keep weighing in."
              : "Starts again from your body stats. Weigh-ins and history are kept."}</V2SHint>
          </>
        ) : (
          <div data-testid="v2-adv-reset-confirm">
            <div style={{ fontWeight: 600, fontSize: 14 }}>Reset what's been learned?</div>
            <V2SHint>Maintenance goes back to {v2fmt(formulaTDEE)} kcal, {tdeeAdj > 0 ? "down" : "up"} {Math.abs(tdeeAdj)}.
              It takes a few weeks of weigh-ins to learn it again. Nothing else is lost.</V2SHint>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button onClick={() => setAskReset(false)} style={{ ...V2_BTN.primary, flex: 1 }}>Keep it</button>
              <button data-testid="v2-adv-reset-yes" onClick={() => { setAskReset(false); onResetAdjustment(); }}
                style={{ ...V2_BTN.quiet, flex: 1 }}>Yes, reset</button>
            </div>
          </div>
        )}
      </V2SCard>

      <V2SSect>Aggressive cut</V2SSect>
      <V2SCard data-testid="v2-adv-aggressive">
        <V2SStat label="Warning">{aggressiveCutAcked ? "Acknowledged" : "Not shown"}</V2SStat>
        <V2SHint>{aggressiveCutAcked
          ? "You've accepted an aggressive cut target before. Review your stats if things have changed."
          : "Shown on Today if a target would cut harder than is safe."}</V2SHint>
      </V2SCard>
    </>
  ));

  return (
    <div ref={rootRef} className="v2s" data-testid="settings-v2" data-view={view}
      style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px 40px", color: "var(--ink)", fontFamily: V2_FONT.body }}>
      <style>{V2S_CSS}</style>
      {view === "top" && top}
      {view === "body" && body}
      {view === "units" && units}
      {view === "account" && account}
      {view === "advanced" && advanced}
    </div>
  );
}
// ── end REGION E ─────────────────────────────────────────────────────────────

// ═════════════════════════════════════════════════════════════════════════════
// ██  ACHIEVEMENTS v2 — the v2 grammar around the badges. Emoji stay ONLY on the badge itself
//     (HANDOVER D12); tiers become a mono ladder, no medal emoji, one amber mark for "next".
// ═════════════════════════════════════════════════════════════════════════════
function AchievementsV2({ earnedBdgs = [], hist = [], onBack }) {
  const metrics = badgeMetrics(hist);
  return (
    <div data-testid="achievements-v2" style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px 40px",
      display: "flex", flexDirection: "column", gap: 14 }}>
      <V2SHeader title="Badges" onBack={onBack}/>
      <div style={{ fontSize: 13, color: "var(--dim)", lineHeight: 1.5, marginTop: -4 }}>
        Each tier doubles: {TIERS.map((t, i) => `${TIER_NAMES[i]} ${t}`).join(" · ")}.
      </div>
      {BDGS.map(b => {
        const earned = TIERS.map((_, i) => earnedBdgs.includes(b.id + "_" + i));
        const top    = earned.lastIndexOf(true);
        const next   = top + 1 < TIERS.length ? top + 1 : null;
        const val    = metrics[b.id] || 0;
        return (
          <Panel key={b.id} data-testid="v2-badge" data-badge={b.id}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div aria-hidden="true" style={{ fontSize: 34, lineHeight: 1, width: 44, textAlign: "center",
                filter: top < 0 ? "grayscale(1)" : "none", opacity: top < 0 ? 0.45 : 1 }}>{b.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: V2_FONT.cond, fontWeight: 700, fontSize: 20, letterSpacing: ".02em" }}>{b.name}</div>
                <div style={{ fontSize: 13, color: "var(--dim)", marginTop: 2 }}>
                  {top >= 0 ? <><span style={{ color: "var(--ink)", fontWeight: 600 }}>{TIER_NAMES[top]}</span> · {TIERS[top]} {b.desc}</>
                    : <>Not yet · first at {TIERS[0]} {b.desc}</>}
                </div>
              </div>
            </div>
            {/* Ladder: earned tiers solid ink, the next one outlined amber, the rest faint. */}
            <div role="list" aria-label={`${b.name} tiers`} style={{ display: "flex", gap: 6, marginTop: 14 }}>
              {TIERS.map((t, i) => {
                const isNext = i === next;
                return (
                  <div role="listitem" key={i} data-testid="v2-badge-tier" data-earned={earned[i] ? "1" : "0"}
                    aria-label={`${TIER_NAMES[i]}, ${t}${earned[i] ? ", earned" : isNext ? ", next" : ""}`}
                    style={{ flex: 1, textAlign: "center" }}>
                    <div style={{ height: 6, borderRadius: 3,
                      background: earned[i] ? "var(--ink)" : "var(--faint)",
                      opacity: earned[i] || isNext ? 1 : 0.5,
                      boxShadow: isNext ? "inset 0 0 0 1.5px var(--amber-mark)" : "none",
                      ...(isNext ? { background: "transparent" } : {}) }}/>
                    <Num size={11} weight={earned[i] ? 600 : 400}
                      color={earned[i] ? "var(--ink)" : isNext ? "var(--amber-ink)" : "var(--dim)"}
                      style={{ display: "block", marginTop: 5 }}>{t}</Num>
                  </div>
                );
              })}
            </div>
            <div data-testid="v2-badge-progress" style={{ fontSize: 12, color: "var(--dim)", marginTop: 10 }}>
              {next == null ? "Top tier reached."
                : <><Num size={12} color="var(--ink)">{Math.min(val, TIERS[next])}</Num> of {TIERS[next]} for {TIER_NAMES[next]}</>}
            </div>
          </Panel>
        );
      })}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// ██  HISTORY v2  (design/v2/reviews/history-05-ruling.md + owner decisions Q1–Q5)
// ═════════════════════════════════════════════════════════════════════════════
// Swapped in for v1 History when UI_V2 is on (App: HistComp). Same props as History, plus
// initialRange ("7D" from the Last 7 card), setView and goToday. v1 History is untouched.
// Owner (2026-11-21): today stays editable in History — updateDay routes it to live state.

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION HA — WEIGHT: weightTrend() (pure) · weight panel · Measurements sub-view (§3, §4)
// ─────────────────────────────────────────────────────────────────────────────
// weightTrend(weighIns, toKey) → { line:[{date,day,weight,trend}], rate, rawRate, level, n, spanDays } — §4.
// PURE and self-contained (no app helpers): __tests__/weight-trend.test.js lifts this exact source
// out of app.jsx and runs it, so the test can never drift from the code (ruling B6).
//   • line: a time-weighted EWMA over calendar days, t_i = t_{i-1} + α(w_i − t_{i-1}),
//     α = 1 − 0.9^Δdays (Hacker's Diet 10 %/day), evaluated at each reading, over ALL readings
//     up to toKey, so a range chip never changes where the line sits.
//   • rate: least-squares slope (kg/day ×7, rounded 0.1) through the readings of the last 28
//     calendar days ending toKey (toKey−27 … toKey). Null unless ≥3 readings span ≥10 days.
//     Fixed to 28 days, never the range (FL-013).
//   • level: |rate| < 0.1 kg a week, judged on the unrounded slope, in kg whatever the display unit.
//   • n / spanDays: readings in that 28-day window and the days between its first and last.
function weightTrend(weighIns = [], toKey) {
  const WINDOW = 28;
  const dayNo = k => { const p = String(k).split("-").map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); };
  const byDate = {};
  for (const w of weighIns || []) {
    const kg = Number(w && w.weight);
    if (!w || !/^\d{4}-\d{2}-\d{2}$/.test(String(w.date)) || !(kg > 0)) continue;
    if (toKey && w.date > toKey) continue;
    byDate[w.date] = kg;                                   // one reading a day: the last one wins
  }
  const dates = Object.keys(byDate).sort();
  const line = [];
  // Seed from the median of the first three readings, not the first alone: one odd first
  // reading (the owner's 100.1 among ~98s) otherwise drags the whole line for weeks.
  const first3 = dates.slice(0, 3).map(k => byDate[k]).sort((a, b) => a - b);
  const seed = first3.length >= 3 ? first3[1] : first3.length ? byDate[dates[0]] : null;
  let t = null, prev = null;
  for (const date of dates) {
    const w = byDate[date], d = dayNo(date);
    t = t == null ? seed : t + (1 - Math.pow(0.9, d - prev)) * (w - t);
    prev = d;
    line.push({ date, day: d, weight: w, trend: Math.round(t * 100) / 100 });
  }
  const endDay = toKey ? dayNo(toKey) : (prev == null ? 0 : prev);
  const win = line.filter(p => p.day > endDay - WINDOW && p.day <= endDay);
  const n = win.length;
  const spanDays = n ? win[n - 1].day - win[0].day : 0;
  let rate = null, rawRate = null, level = false;
  if (n >= 3 && spanDays >= 10) {
    const mx = win.reduce((a, p) => a + p.day, 0) / n, my = win.reduce((a, p) => a + p.weight, 0) / n;
    let sxy = 0, sxx = 0;
    for (const p of win) { sxy += (p.day - mx) * (p.weight - my); sxx += (p.day - mx) * (p.day - mx); }
    rawRate = (sxy / sxx) * 7;
    level = Math.abs(rawRate) < 0.1;
    rate = level ? 0 : Math.round(rawRate * 10) / 10;
  }
  return { line, rate, rawRate, level, n, spanDays };
}

// ── Chart plumbing shared by the weight panel and the Measurements sub-view ──
// Recharts writes colours as SVG attributes, which cannot see the tokens scoped to .ui-v2 (ruling
// §2: rc() reads :root). So every mark here is coloured by CSS under .ui-v2, from classNames —
// which also means a theme flip repaints the chart with no re-render.
const V2H_CHART_CSS = `
  .ui-v2 .v2h-chart { color: var(--ink); }
  .ui-v2 .v2h-chart .recharts-cartesian-grid line { stroke: var(--hair); }
  .ui-v2 .v2h-chart .recharts-cartesian-axis-tick-value { fill: var(--dim); font-family: ${V2_FONT.mono};
    font-size: 10px; font-variant-numeric: tabular-nums; }
  .ui-v2 .v2h-chart .v2h-ink .recharts-curve { stroke: var(--ink); }
  .ui-v2 .v2h-chart .v2h-ink .recharts-dot { fill: var(--ink); stroke: none; }
  .ui-v2 .v2h-chart .v2h-dim .recharts-curve { stroke: var(--dim); }
  .ui-v2 .v2h-chart .v2h-dots .recharts-curve { stroke: none; }
  .ui-v2 .v2h-chart .v2h-dots .recharts-dot,
  .ui-v2 .v2h-chart .v2h-dim .recharts-dot { fill: var(--dim); stroke: none; }
  .ui-v2 .v2h-chart .v2h-faint .recharts-curve { stroke: var(--faint); }
  .ui-v2 .v2h-chart .v2h-faint .recharts-dot { fill: var(--faint); stroke: none; }
  .ui-v2 .v2h-key-ink { stroke: var(--ink); } .ui-v2 .v2h-key-dim { stroke: var(--dim); }
  .ui-v2 .v2h-key-faint { stroke: var(--faint); }
`;
const V2H_MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const v2hDayNo = k => { const p = String(k).split("-").map(Number); return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); };
const v2hDayLabel = d => { const x = new Date(d * 86400000); return `${x.getUTCDate()} ${V2H_MON[x.getUTCMonth()]}`; };
// History v2's range keys onto v1's rangeWindow keys (7D is v1's W).
const V2H_RANGE_KEY = { "7D": "W", "30D": "30D", "3M": "3M", ALL: "ALL" };
// Round Y ticks: every tick a multiple of `base` (0.5 kg on weight), at least `minSpan` tall,
// padded so no dot sits on the frame. A wide range (ALL) steps up to 2×, 5×, 10×… base rather
// than crowding the axis past `maxTicks` labels.
const v2hYAxis = (vals, base, minSpan, maxTicks = 7) => {
  if (!vals.length) return { domain: [0, 1], ticks: [0, 1] };
  const r = v => Math.round(v * 1000) / 1000;
  let best = null;
  for (const m of [1, 2, 5, 10, 20, 50, 100, 200]) {
    const step = base * m;
    let lo = Math.floor(r((Math.min(...vals) - base * 0.4) / step)) * step;
    let hi = Math.ceil(r((Math.max(...vals) + base * 0.4) / step)) * step;
    for (let i = 0; hi - lo < minSpan - 1e-9 && i < 100; i++) { if (i % 2) lo -= step; else hi += step; }
    best = { lo, hi, step };
    if (Math.round((hi - lo) / step) + 1 <= maxTicks) break;
  }
  const ticks = [];
  for (let i = 0; i <= Math.round((best.hi - best.lo) / best.step); i++) ticks.push(r(best.lo + i * best.step));
  return { domain: [r(best.lo), r(best.hi)], ticks };
};
// 2–4 X ticks across a day-number domain.
const v2hXTicks = (from, to) => {
  const span = to - from;
  if (span <= 0) return [from];
  const k = Math.min(span, 3);
  return Array.from({ length: k + 1 }, (_, i) => Math.round(from + (span * i) / k));
};
// One frame for every v2 History line chart: numeric day axis (true time spacing, FL-009),
// horizontal hairline grid, mono ticks, no tooltip, no animation.
function V2HChart({ data, xDomain, y, yFmt = v => v, height = 180, testid, children }) {
  const R = typeof Recharts !== "undefined" ? Recharts : {};
  if (typeof ResponsiveContainer === "undefined" || !R.LineChart) return (
    <div style={{ fontSize: 12, color: "var(--dim)", padding: "12px 0" }}>Charts could not load.</div>
  );
  const Grid = R.CartesianGrid;
  return (
    <div className="v2h-chart" data-testid={testid} style={{ margin: "10px -4px 0 -6px" }}>
      <ResponsiveContainer width="100%" height={height}>
        <R.LineChart data={data} margin={{ top: 6, right: 18, left: 0, bottom: 0 }}>
          {Grid && <Grid horizontal vertical={false} strokeWidth={1}/>}
          <R.XAxis dataKey="day" type="number" domain={xDomain} ticks={v2hXTicks(xDomain[0], xDomain[1])}
            tickFormatter={v2hDayLabel} allowDataOverflow axisLine={false} tickLine={false} tickMargin={6}
            interval={0} padding={{ left: 8, right: 8 }}/>
          <R.YAxis type="number" domain={y.domain} ticks={y.ticks} tickFormatter={yFmt} allowDataOverflow
            axisLine={false} tickLine={false} width={40} tickMargin={4} interval={0}/>
          {children}
        </R.LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── WEIGHT panel (§4) ─────────────────────────────────────────────────────────
// Headline: the 28-day rate in neutral ink, never coloured (no good/bad on a scale). Chart: the
// EWMA as straight 2px ink segments, raw readings as small dim dots, for the selected range.
// Units: storage is kg; kg users see kg, st and lb users see lb (v1 History's wChartNum rule —
// a numeric axis cannot carry compound st + lb).
const v2hWeightCopy = (tr, unit, total) => {
  const n = tr.n, w = `${n} weigh-${n === 1 ? "in" : "ins"}`;
  if (tr.rate == null) {
    if (!total) return "No weigh-ins yet. Log one on Today.";
    if (!n) return "No weigh-ins in the last 4 weeks";
    return `${w} · your trend starts after 3 over 10 days`;
  }
  const r = unit === "kg" ? tr.rate : Math.round(tr.rawRate * LB_PER_KG * 10) / 10;
  if (tr.level || r === 0) return `About level · last 4 weeks · ${w}`;
  return `${r > 0 ? "+" : "−"}${Math.abs(r).toFixed(1)} ${unit} a week · last 4 weeks · ${w}`;
};
function V2HistWeight(props) {
  const { weighIns = [], bodyMeasurements = [], range = "30D", openMeasurements = () => {} } = props;
  const tr = weightTrend(weighIns, todayKey());
  const wPref = getWUnit();
  const unit = wChartUnit(wPref);
  const conv = kg => Math.round(wChartNum(kg, wPref) * 100) / 100;

  const win = rangeWindow(V2H_RANGE_KEY[range] || "30D");
  const toDay = v2hDayNo(win.to);
  const fromDay = win.from ? v2hDayNo(win.from) : (tr.line.length ? Math.min(tr.line[0].day, toDay - 7) : toDay - 7);
  const inRange = tr.line.filter(p => p.day >= fromDay && p.day <= toDay);
  // The reading just before the window carries the trend line in from the left edge (clipped by
  // the axis, never drawn as a dot), so a 7D view of a weekly weigher still shows its line.
  const before = tr.line.filter(p => p.day < fromDay).slice(-1);
  const data = [...before.map(p => ({ day: p.day, trend: conv(p.trend) })),
    ...inRange.map(p => ({ day: p.day, raw: conv(p.weight), trend: conv(p.trend) }))];
  const yVals = inRange.flatMap(p => [conv(p.weight), conv(p.trend)]);
  const y = unit === "kg" ? v2hYAxis(yVals, 0.5, 2, 8) : v2hYAxis(yVals, 1, 4, 8);
  const yFmt = v => (unit === "kg" ? Number(v).toFixed(1) : String(Math.round(v)));
  const nMeasure = bodyMeasurements.length;

  return (
    <Panel data-testid="v2h-weight" pad="14px 14px 12px">
      <style>{V2H_CHART_CSS}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <Label>Weight</Label>
        {inRange.length > 0 && <Label style={{ letterSpacing: ".1em" }}>{unit}</Label>}
      </div>
      <div data-testid="v2h-weight-rate" className="v2-num"
        style={{ marginTop: 8, fontSize: 13, lineHeight: 1.4, color: "var(--ink)", fontWeight: 500 }}>
        {/* Each " · " part keeps together, so "weigh-ins" never breaks at its hyphen. */}
        {v2hWeightCopy(tr, unit, tr.line.length).split(" · ").map((part, i) => (
          <React.Fragment key={i}>{i > 0 && " · "}<span style={{ whiteSpace: "nowrap" }}>{part}</span></React.Fragment>
        ))}
      </div>
      {inRange.length > 0 ? (
        <V2HChart testid="v2h-weight-chart" data={data} xDomain={[fromDay, toDay]} y={y} yFmt={yFmt}>
          <Line className="v2h-dots" dataKey="raw" stroke="currentColor" strokeWidth={0} isAnimationActive={false}
            dot={{ r: 2.25, strokeWidth: 0, fill: "currentColor" }} activeDot={false} legendType="none"/>
          <Line className="v2h-ink" type="linear" dataKey="trend" stroke="currentColor" strokeWidth={2}
            dot={false} activeDot={false} isAnimationActive={false} connectNulls/>
        </V2HChart>
      ) : tr.line.length > 0 ? (
        <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--dim)" }}>No weigh-ins in this range.</div>
      ) : null}
      {nMeasure > 0 && (
        <button data-testid="v2h-measure-link" onClick={openMeasurements}
          style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between",
            marginTop: 10, padding: "10px 0 2px", minHeight: 36, background: "none", border: "none",
            borderTop: "1px solid var(--hair)", cursor: "pointer", color: "var(--dim)", textAlign: "left" }}>
          <span style={{ fontFamily: V2_FONT.body, fontSize: 13 }}>
            Body fat &amp; tape · <span className="v2-num">{nMeasure}</span> {nMeasure === 1 ? "reading" : "readings"}
          </span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
        </button>
      )}
    </Panel>
  );
}

// ── MEASUREMENTS sub-view (§3): v1's Body fat % and Tape charts, restyled ──────
// Same rows as v1 (measurementChartRows: one builder for both charts, features/body/02), the
// same 30-day change (bodyFatWindowRows/bodyFatWindowChange), the same TREND_MIN_POINTS average.
// Never colour-coded: series are told apart by tone and dash, named in a key underneath.
function V2HistMeasurements(props) {
  const { bodyMeasurements = [], sex = null, onBack } = props;
  const rows = measurementChartRows(bodyMeasurements).map(r => ({ ...r, day: v2hDayNo(r.rawDate) }));
  const last = bodyMeasurements[bodyMeasurements.length - 1];
  const change = bodyFatWindowChange(bodyMeasurements, sex);
  const fromKey = bodyFatWindowRows(bodyMeasurements, sex)?.before.date;
  const xDomain = rows.length ? [Math.min(rows[0].day, rows[rows.length - 1].day - 7), rows[rows.length - 1].day] : [0, 1];
  const bfVals = rows.flatMap(r => [r.BODYFAT, r.ROLLING]).filter(v => v != null).map(Number);
  const hasHip = bodyMeasurements.some(m => m.hip != null);
  const tape = [
    { key: "WAIST", avg: "WAIST_AVG", label: "Waist", tone: "ink" },
    { key: "NECK",  avg: "NECK_AVG",  label: "Neck",  tone: "dim" },
    ...(hasHip ? [{ key: "HIP", avg: "HIP_AVG", label: "Hip", tone: "faint" }] : []),
  ];
  const tapeVals = rows.flatMap(r => tape.flatMap(s => [r[s.key], r[s.avg]])).filter(v => v != null).map(Number);
  const nR = bodyMeasurements.length;
  const legend = items => (
    <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 8 }}>
      {items.map(([lbl, tone, mark]) => (
        <span key={lbl} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--dim)" }}>
          <svg width="18" height="6" aria-hidden="true">{mark === "dot"
            ? <circle cx="9" cy="3" r="2.5" style={{ fill: `var(--${tone})` }}/>
            : <line className={`v2h-key-${tone}`} x1="1" y1="3" x2="17" y2="3"
                strokeWidth="2" strokeDasharray={mark === "dash" ? "4 3" : undefined}/>}</svg>{lbl}
        </span>
      ))}
    </div>
  );
  return (
    <div data-testid="v2h-measurements" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <style>{V2H_CHART_CSS}</style>
      <V2SHeader title="Body fat & tape" backLabel="Back to History" onBack={onBack}
        meta={`${nR} ${nR === 1 ? "reading" : "readings"}`}/>
      {!rows.length ? (
        <Panel><div style={{ fontSize: 13, color: "var(--dim)" }}>No measurements yet. Log one on Today.</div></Panel>
      ) : (
        <>
          <Panel data-testid="v2h-bodyfat" pad="14px 14px 12px">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <Label>Body fat</Label>
            </div>
            <div style={{ marginTop: 8, display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
              <Num data-testid="v2h-bodyfat-last" size={22}>{last.computed_bf}<span style={{ fontSize: 12, color: "var(--dim)" }}> %</span></Num>
              <span className="v2-num" style={{ fontSize: 12, color: "var(--dim)" }}>{fmtDay(last.date)}</span>
            </div>
            {change != null && (
              <div data-testid="v2h-bodyfat-change" className="v2-num" style={{ marginTop: 4, fontSize: 13, color: "var(--ink)" }}>
                {change > 0 ? "+" : change < 0 ? "−" : ""}{Math.abs(change).toFixed(1)} points since {fmtDay(fromKey)}
              </div>
            )}
            <V2HChart testid="v2h-bodyfat-chart" data={rows} xDomain={xDomain}
              y={v2hYAxis(bfVals, 0.5, 2)} yFmt={v => Number(v).toFixed(1)}>
              <Line className="v2h-dots" dataKey="BODYFAT" stroke="currentColor" strokeWidth={0} isAnimationActive={false}
                dot={{ r: 2.5, strokeWidth: 0, fill: "currentColor" }} activeDot={false}/>
              <Line className="v2h-ink" type="linear" dataKey="ROLLING" stroke="currentColor" strokeWidth={2}
                dot={false} activeDot={false} isAnimationActive={false} connectNulls/>
            </V2HChart>
            {legend([["Reading", "dim", "dot"], [`Average of last ${TREND_MIN_POINTS}`, "ink"]])}
          </Panel>
          <Panel data-testid="v2h-tape" pad="14px 14px 12px">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <Label>Tape</Label><Label style={{ letterSpacing: ".1em" }}>cm</Label>
            </div>
            <div className="v2-num" style={{ marginTop: 8, fontSize: 13, color: "var(--ink)" }}>{formatTapeSites(last)}</div>
            <V2HChart testid="v2h-tape-chart" data={rows} xDomain={xDomain} height={200}
              y={v2hYAxis(tapeVals, 1, 4)} yFmt={v => String(Math.round(v))}>
              {tape.map(s => (
                <Line key={s.key} className={`v2h-${s.tone}`} type="linear" dataKey={s.key} stroke="currentColor" strokeWidth={1.25}
                  dot={{ r: 2, strokeWidth: 0, fill: "currentColor" }} activeDot={false} isAnimationActive={false} connectNulls/>
              ))}
              {tape.map(s => (
                <Line key={s.avg} className={`v2h-${s.tone}`} type="linear" dataKey={s.avg} stroke="currentColor" strokeWidth={2}
                  strokeDasharray="4 3" dot={false} activeDot={false} isAnimationActive={false} connectNulls/>
              ))}
            </V2HChart>
            {legend([...tape.map(s => [s.label, s.tone]), ["Average", "dim", "dash"]])}
          </Panel>
        </>
      )}
    </div>
  );
}
// ── end REGION HA ────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION HB — LIST: range control · daily-average readout · kcal bars · day list (§3, §5)
// ─────────────────────────────────────────────────────────────────────────────
// The four v2 ranges map onto v1's range keys, so every window, average and label below comes
// from v1's own pure helpers (features/history/01: rangeWindow · avgRowsOf · hasIntake · fmtRange).
// Day and Year are gone (ruling §3, owner Q2).
const V2H_RANGES = [["7D", "7D"], ["30D", "30D"], ["3M", "3M"], ["ALL", "All"]];
const V2H_V1_RANGE = { "7D": "W", "30D": "30D", "3M": "3M", ALL: "ALL" };
const V2H_MODE = { cut: "Cut", maintain: "Maintain", bulk: "Bulk" };
// Neutral on-state for the segment (ruling §3), and Recharts colour through CSS: SVG attributes
// can't resolve the .ui-v2 tokens, so the chart paints with currentColor and these rules set it.
const V2H_CSS = `
  .ui-v2 .v2h-seg { --v2s-seg-on: var(--panel-2); --v2s-seg-edge: var(--hair); }
  .ui-v2 .v2h-intake .v2h-bar-past { color: var(--dim); }
  .ui-v2 .v2h-intake .v2h-bar-today { color: var(--faint); }
  .ui-v2 .v2h-intake .v2h-target { color: var(--ink); }
  .ui-v2 .v2h-intake .recharts-cartesian-axis-tick-value { fill: var(--dim);
    font-family: ${V2_FONT.mono}; font-size: 9px; font-variant-numeric: tabular-nums; }
  .ui-v2 .v2h-row:active { background: var(--well); }
`;

// One model for the whole list screen, worked out exactly as v1 History does it ("The three
// windows, named once"): the ROW window, then the AVERAGE window = complete days with intake,
// dated to yesterday. Nothing here re-derives the maths.
function v2hModel(history = [], range = "30D") {
  const v1range = V2H_V1_RANGE[range] || "30D";
  const todayK = todayKey();
  const win = rangeWindow(v1range);
  const inWin = d => (!win.from || d.date >= win.from) && d.date <= win.to;
  const filtered = history.filter(inWin).sort((a, b) => a.date.localeCompare(b.date));
  const avgRows = avgRowsOf(filtered, todayK);
  const yesterdayK = (() => {
    const d = new Date(Date.now() + getDevDateOffset() * 86400000);
    d.setDate(d.getDate() - 1);
    return dateKey(d);
  })();
  const avg = k => avgRows.length ? Math.round(avgRows.reduce((a, d) => a + (d[k] || 0), 0) / avgRows.length) : null;
  // v1 labels no dates for ALL (no lower bound); v2 names the span the figure actually came from.
  const avgLabel = win.from ? fmtRange(win.from, yesterdayK)
    : (avgRows.length ? fmtRange(avgRows[0].date, yesterdayK) : "");
  const listLabel = win.from ? fmtRange(win.from, win.to)
    : (filtered.length ? fmtRange(filtered[0].date, win.to) : "");
  return { todayK, win, filtered, avgRows, avgLabel, listLabel,
    avg: { kcal: avg("kcal"), protein: avg("protein"), carbs: avg("carbs"), fat: avg("fat") } };
}

function V2HistRange(props) {
  return (
    <div className="v2h-seg" style={{ marginTop: -4 }}>
      <style>{V2H_CSS}</style>
      <V2SSeg testid="v2h-range" label="Range" options={V2H_RANGES}
        value={props.range} onChange={v => props.setRange && props.setRange(v)}/>
    </div>
  );
}

function V2HistReadout(props) {
  const m = v2hModel(props.history, props.range);
  const col = (key, label, size, testid) => (
    <div style={{ minWidth: 0 }}>
      <Label style={{ display: "block", fontSize: 9.5 }}>{label}</Label>
      <span style={{ display: "block", marginTop: 4, lineHeight: "26px", whiteSpace: "nowrap" }}>
        <Num size={size} data-testid={testid} style={{ color: "var(--ink)" }}>{v2fmt(m.avg[key])}</Num>
        {key !== "kcal" && <span className="v2-num" style={{ fontSize: 11, color: "var(--dim)", marginLeft: 1 }}>g</span>}
      </span>
    </div>
  );
  return (
    <Panel data-testid="v2h-readout" style={{ ...V2C_CELL }}>
      <V2Cap>Daily average{m.avgLabel ? ` · ${m.avgLabel}` : ""}</V2Cap>
      {m.avgRows.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr", gap: 8, marginTop: 10,
          alignItems: "end" }}>
          {col("kcal", "Kcal", 22, "v2h-readout-kcal")}
          {col("protein", "Pro", 15, "v2h-readout-pro")}
          {col("carbs", "Carb", 15, "v2h-readout-carb")}
          {col("fat", "Fat", 15, "v2h-readout-fat")}
        </div>
      ) : (
        // FL-008: never a confident 0 when there is no complete day to average.
        <p data-testid="v2h-readout-empty" style={{ ...V2C_SUB, margin: "10px 0 0", fontSize: 13 }}>
          No complete days yet. Your average starts once today has finished.
        </p>
      )}
    </Panel>
  );
}

// Kcal per calendar day (FL-009 day spine) against the target stored on each day, drawn as a
// dashed step. Today's bar is fainter: the day isn't finished.
function V2HistIntake(props) {
  const m = v2hModel(props.history, props.range);
  const RC = typeof Recharts !== "undefined" ? Recharts : null;
  if (!m.filtered.some(hasIntake)) return null;
  const spine = daySpine(m.win.from || m.filtered[0].date, m.win.to);
  const data = onDaySpine(spine, m.filtered.map(d => ({
    rawDate: d.date,
    past:  d.date !== m.todayK && hasIntake(d) ? Math.round(d.kcal || 0) : null,
    today: d.date === m.todayK && hasIntake(d) ? Math.round(d.kcal || 0) : null,
    target: d.targetKcal != null ? Math.round(d.targetKcal) : null,
  })), r => r.rawDate);
  const hasTarget = data.some(r => r.target != null);
  const ticks = data.length ? [data[0].date, data[data.length - 1].date] : [];
  return (
    <Panel data-testid="v2h-intake" className="v2h-intake" style={{ ...V2C_CELL }}>
      <V2Cap right={hasTarget && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <svg width="16" height="2" aria-hidden="true" style={{ color: "var(--ink)", display: "block" }}>
            <line x1="0" y1="1" x2="16" y2="1" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2"/>
          </svg>
          <Label>Target</Label>
        </span>
      )}>Intake · kcal a day</V2Cap>
      {RC && RC.ComposedChart ? (
        <div style={{ height: 120, marginTop: 8 }}>
          <RC.ResponsiveContainer width="100%" height="100%">
            <RC.ComposedChart data={data} margin={{ top: 4, right: 14, left: 0, bottom: 0 }} barCategoryGap="22%">
              <RC.XAxis dataKey="date" ticks={ticks} interval={0} axisLine={false} tickLine={false} height={16}/>
              <RC.YAxis width={34} axisLine={false} tickLine={false} tickCount={3}
                tickFormatter={v => v >= 1000 ? (v / 1000).toFixed(1) + "k" : v}/>
              <RC.Bar dataKey="past" stackId="k" className="v2h-bar-past" fill="currentColor"
                radius={[2, 2, 0, 0]} maxBarSize={18} isAnimationActive={false}/>
              <RC.Bar dataKey="today" stackId="k" className="v2h-bar-today" fill="currentColor"
                radius={[2, 2, 0, 0]} maxBarSize={18} isAnimationActive={false}/>
              {hasTarget && <RC.Line dataKey="target" type="stepAfter" className="v2h-target" stroke="currentColor"
                strokeWidth={1.5} strokeDasharray="4 3" dot={false} connectNulls isAnimationActive={false}/>}
            </RC.ComposedChart>
          </RC.ResponsiveContainer>
        </div>
      ) : (
        <p style={{ ...V2C_SUB, margin: "10px 0 0" }}>The chart couldn't load.</p>
      )}
    </Panel>
  );
}

// The Last 7 grade for a CUT day (owner Q4), the same grader (calorieDayScore on the day's stored
// target, else calcTargets) and the same "filling in" rule. Green, amber and red are all marked
// (founder 2026-12-23: "if you hit the target, why isn't that green?"). Maintain and Bulk are never
// marked (D19).
function v2hGrade(d, { history, profile, tdeeAdj, todayK }) {
  if (!d || d.mode !== "cut" || !hasIntake(d)) return null;
  if ((history || []).length < WEEK_MIN_HISTORY_DAYS) return null;
  const tgt = d.targetKcal != null ? d.targetKcal : calcTargets(profile || {}, "cut", 0, tdeeAdj || 0, 0).kcal;
  const c = calorieDayScore({ mode: "cut", dayClosed: d.date < todayK, kcalDelta: (d.kcal || 0) - tgt }).colour;
  return c === "green" || c === "amber" || c === "red" ? c : null;
}
// A plain colour dot, no letter: the row already starts with the day's name (founder 2026-12-23).
// The day-initial lamps belong to Last 7 on Today, where there is no other day label.
function V2HistLamp({ colour }) {
  return <i data-testid="v2h-day-lamp" data-state={colour} aria-label={V2_DAY_SAYS[colour]} role="img"
    style={{ display: "block", width: 12, height: 12, borderRadius: "50%", boxSizing: "border-box", ...V2H_LAMP[colour] }}/>;
}

function V2HistDayList(props) {
  const { history = [], weighIns = [], profile, tdeeAdj, openDay } = props;
  const m = v2hModel(history, props.range);
  const rows = [...m.filtered].reverse();                       // newest first
  // Weight on weigh-in days, in the units v1's list uses (kg, else lb).
  const wPref = getWUnit();
  const weightOn = Object.fromEntries(weighIns.map(w => [w.date, w.weight]));
  const ctx = { history, profile, tdeeAdj, todayK: m.todayK };
  return (
    <Panel data-testid="v2h-days" style={{ ...V2C_CELL, paddingBottom: 6 }}>
      <V2Cap>Day by day{m.listLabel ? ` · ${m.listLabel}` : ""}</V2Cap>
      {rows.length === 0 ? (
        <p data-testid="v2h-days-empty" style={{ ...V2C_SUB, margin: "10px 0 8px", fontSize: 13 }}>
          {m.win.from ? `Nothing logged between ${fmtRange(m.win.from, m.win.to)}.` : "Nothing logged yet."}
        </p>
      ) : (
        <div style={{ marginTop: 4 }}>
          {rows.map((d, i) => {
            const dt = new Date(d.date + "T12:00:00");
            const isToday = d.date === m.todayK;
            const showMode = !!d.mode && (i === 0 || rows[i - 1].mode !== d.mode);
            const lamp = v2hGrade(d, ctx);
            const logged = hasIntake(d);
            const w = weightOn[d.date];
            return (
              <button key={d.date} type="button" className="v2h-row" data-testid="v2h-day-row" data-date={d.date}
                data-mode={d.mode || ""} onClick={() => openDay && openDay(d.date)}
                aria-label={`${isToday ? "Today" : `${V2_DAY_NAME[dt.getDay()]} ${fmtDay(d.date)}`}, open the day`}
                style={{ display: "grid", gridTemplateColumns: "54px 24px 1fr auto", columnGap: 6, alignItems: "center",
                  width: "100%", padding: "11px 0", background: "transparent", border: "none", textAlign: "left",
                  borderBottom: i < rows.length - 1 ? "1px solid var(--hair)" : "none",
                  cursor: "pointer", color: "var(--ink)" }}>
                <span className="v2-num" data-testid="v2h-day-date" style={{ fontSize: 12, letterSpacing: ".04em",
                  textTransform: "uppercase", color: isToday ? "var(--ink)" : "var(--dim)", fontWeight: isToday ? 600 : 400 }}>
                  {isToday ? "Today" : `${V2_DAY_NAME[dt.getDay()]} ${dt.getDate()}`}
                </span>
                <span style={{ display: "grid", placeItems: "center" }}>
                  {lamp && <V2HistLamp colour={lamp}/>}
                </span>
                <span style={{ minWidth: 0 }}>
                  {showMode && <Label data-testid="v2h-day-mode" style={{ display: "block", fontSize: 9, marginBottom: 3 }}>
                    {V2H_MODE[d.mode] || d.mode}</Label>}
                  {logged ? (
                    <span className="v2-num" data-testid="v2h-day-macros" style={{ fontSize: 12, color: "var(--dim)" }}>
                      <b style={{ fontWeight: 500, color: "var(--ink)" }}>P {v2g(d.protein)}</b> · C {v2g(d.carbs)} · F {v2g(d.fat)}
                    </span>
                  ) : (
                    <span data-testid="v2h-day-macros" style={{ fontFamily: V2_FONT.body, fontSize: 13, color: "var(--dim)" }}>
                      Nothing logged</span>
                  )}
                </span>
                <span style={{ textAlign: "right" }}>
                  {logged && <Num size={17} data-testid="v2h-day-kcal" style={{ display: "block", color: "var(--ink)" }}>
                    {v2fmt(d.kcal)}</Num>}
                  {w != null && <Num size={11.5} data-testid="v2h-day-weight"
                    style={{ display: "block", color: "var(--dim)", marginTop: logged ? 2 : 0 }}>
                    {wChartNum(w, wPref)} {wChartUnit(wPref)}</Num>}
                </span>
              </button>
            );
          })}
          <p style={{ ...V2C_SUB, textAlign: "center", margin: "6px 0 8px" }}>Tap a day to open.</p>
        </div>
      )}
    </Panel>
  );
}
// ── end REGION HB ────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// ██ REGION HC — DAY SCREEN: a single day, editable (§5 "Day screen")
// ─────────────────────────────────────────────────────────────────────────────
// Props: { day, history, onUpdateDay, onBack, onStep(+1|-1), hasPrev, hasNext, ...History props }
// Spec: features/history/05-history-v2-day.feature · e2e/v2-history-day.spec.js
//
// The glue is v1 History's day view (patch / setDayMode / setDayTarget / addEntry), rebuilt
// here as pure helpers over the same engine (sumLogs, calcTargets, computeMacros, SAFE_MIN,
// FAT_FLOOR_PER_KG, calorieDayScore). Every write ends in props.onUpdateDay(updatedDay); App
// routes today's logs/water/training to live state (owner, 2026-11-21), so today is editable
// here too. Today's MODE and TARGET stay on Today: updateDay does not route those, so they are
// shown read-only for today rather than offering an edit that would silently revert.

// A day with its totals recomputed from its logs, exactly as v1's patch does.
function v2hPatchDay(day, p) {
  const u = { ...day, ...p };
  if (p.logs) {
    const t = sumLogs(p.logs);
    u.kcal = Math.round(t.kcal); u.protein = Math.round(t.protein * 10) / 10;
    u.carbs = Math.round(t.carbs * 10) / 10; u.fat = Math.round(t.fat * 10) / 10;
  }
  return u;
}
// That day's body (FL-010): its own weigh-in and tape body fat where recorded, else the profile.
function v2hBodyOn(date, { profile = {}, weighIns = [], bodyMeasurements = [] }) {
  const w = weighIns.find(x => x.date === date);
  const m = bodyMeasurements.find(x => x.date === date);
  return { ...profile, weight: w ? w.weight : profile.weight,
    bodyFat: m && m.computed_bf != null ? m.computed_bf : profile.bodyFat };
}
const v2hFatFloor = b => Math.round((Number(b.weight) || 80) * FAT_FLOOR_PER_KG);
// Changing a past day's mode re-targets it for that mode, computed once and stored (FL-010).
function v2hModePatch(day, mode, body, tdeeAdj = 0) {
  const t = calcTargets(body, mode, day.workoutBonus || 0, tdeeAdj, 0);
  return { mode, targetKcal: t.kcal, targetProtein: t.protein, targetFat: t.fat,
    targetFatFloor: v2hFatFloor(body),
    floored: !!(t.safeMinApplied || t.deficitFloorApplied || t.bmrFloorApplied) };
}
// A typed target: the safety minimum holds, protein and fat keep theirs, carbs absorb the rest.
function v2hTargetPatch(day, kcal, body) {
  const safeKcal = Math.max(SAFE_MIN[body.sex === "female" ? "female" : "male"] || 1400, kcal);
  const m = computeMacros(body, day.mode || "maintain", safeKcal);
  return { targetKcal: safeKcal, targetProtein: m.protein, targetFat: m.fat,
    targetFatFloor: v2hFatFloor(body), floored: safeKcal > kcal };
}
// Position-safe edits: ids can be missing or repeated in old data (History review H3).
const v2hReplaceAt = (logs, i, p) => logs.map((l, j) => j === i ? { ...l, ...p } : l);
const v2hRemoveAt  = (logs, i) => logs.filter((_, j) => j !== i);
// The day's eaten totals: from its logs, or the stored snapshot figures when it has none.
function v2hTotals(day) {
  const logs = (day && day.logs) || [];
  if (logs.length) return sumLogs(logs);
  return { kcal: (day && day.kcal) || 0, protein: (day && day.protein) || 0,
    carbs: (day && day.carbs) || 0, fat: (day && day.fat) || 0 };
}
// "THU 19 NOV" (uppercase from CSS); today reads "Today".
function v2hDayTitle(date) {
  if (!date) return "";
  if (date === todayKey()) return "Today";
  const d = new Date(date + "T12:00:00");
  return `${V2_DAYS[d.getDay()]} ${d.getDate()} ${V2_MONTHS[d.getMonth()]}`;
}
function v2hDayMeta(date) {
  if (!date) return "";
  const n = v2DaysAgo(date);
  if (n === 0) return "Edits here reach Today";
  const y = new Date(date + "T12:00:00").getFullYear();
  return `${n === 1 ? "Yesterday" : n + " days ago"} · ${y}`;
}
const V2H_MODES = [["cut", "Cut"], ["maintain", "Maintain"], ["bulk", "Bulk"]];
// The band dot, in V2Last7's colour for the same grade (owner Q4: CUT only): green / amber / red.
const V2H_LAMP = { green: { background: "var(--good)" },
  amber: { background: "var(--amber-mark)" }, red: { background: "var(--over)" } };
const V2H_STEP = { width: 38, height: 38, borderRadius: 10, background: "var(--panel-2)", boxShadow: "var(--panel-shadow)",
  border: "none", color: "var(--ink)", display: "grid", placeItems: "center", cursor: "pointer", padding: 0,
  fontFamily: V2_FONT.mono, fontSize: 20, lineHeight: 1 };

// 2. The one score line. CUT: the Last 7 grader's band lamp. Maintain/Bulk: plain ink (D19).
function V2HistScore({ day, totals, editable, onSetTarget }) {
  const [draft, setDraft] = useState(null);
  const cancelled = React.useRef(false);
  const tgt = day.targetKcal;
  const kcal = Math.round(totals.kcal || 0);
  const mode = day.mode || "maintain";
  const open = () => { cancelled.current = false; setDraft(String(tgt != null ? tgt : (kcal || 2000))); };
  const commit = () => {
    if (cancelled.current) { cancelled.current = false; return; }
    const n = parseInt(draft, 10);
    if (n > 0 && n !== tgt) { haptic(); onSetTarget(n); }
    setDraft(null);
  };
  const fig = { fontFamily: V2_FONT.mono, fontWeight: 500, fontSize: 14, fontVariantNumeric: "tabular-nums", color: "var(--ink)" };
  const targetEl = draft != null ? (
    <input data-testid="v2h-day-target-input" aria-label="Target for this day, kcal" type="number" inputMode="numeric"
      value={draft} autoFocus onChange={e => setDraft(e.target.value)} onBlur={commit} onFocus={e => e.target.select()}
      onKeyDown={e => { if (e.key === "Enter") e.target.blur();
        if (e.key === "Escape") { cancelled.current = true; setDraft(null); } }}
      style={{ ...fig, width: "6ch", padding: 0, background: "none", border: "none", borderRadius: 0,
        borderBottom: "2px solid var(--amber-ink)", color: "var(--amber-ink)", outline: "none", MozAppearance: "textfield" }}/>
  ) : editable ? (
    <button data-testid="v2h-day-target" onClick={open}
      aria-label={tgt != null ? `Target ${v2fmt(tgt)} kcal, tap to change` : "Set a target for this day"}
      style={{ ...fig, ...(tgt == null ? { fontFamily: V2_FONT.body, fontWeight: 600, fontSize: 13, color: "var(--amber-ink)" } : {}),
        background: "none", border: "none", padding: 0, cursor: "pointer",
        textDecoration: "underline dashed", textDecorationColor: tgt == null ? "var(--amber-edge)" : "var(--dim)",
        textDecorationThickness: 1, textUnderlineOffset: 5 }}>
      {tgt != null ? v2fmt(tgt) : "Set target"}
    </button>
  ) : (
    <span data-testid="v2h-day-target" style={fig}>{tgt != null ? v2fmt(tgt) : "–"}</span>
  );

  if (tgt == null) return (
    <div data-testid="v2h-day-score" data-band="none"
      style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", marginTop: 14,
        fontFamily: V2_FONT.body, fontSize: 13, color: "var(--dim)" }}>
      <span>No target saved for this day.</span>{targetEl}
    </div>
  );
  const delta = kcal - tgt;
  const sc = calorieDayScore({ mode, dayClosed: true, kcalDelta: delta });
  const band = mode === "cut" ? sc.colour : "neutral";
  const lamp = mode === "cut" && V2H_LAMP[sc.colour];
  const gap = delta === 0 ? "on target" : `${v2fmt(Math.abs(delta))} ${delta > 0 ? "over" : "under"}`;
  return (
    <div data-testid="v2h-day-score" data-band={band}
      style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 14,
        fontFamily: V2_FONT.body, fontSize: 13, color: "var(--ink)" }}>
      {lamp && <span data-testid="v2h-day-lamp" data-state={sc.colour} aria-hidden="true"
        style={{ width: 12, height: 12, borderRadius: "50%", boxSizing: "border-box",
          flexShrink: 0, ...lamp }}/>}
      <span style={{ color: "var(--dim)" }}>Target</span>{targetEl}
      <span style={{ color: "var(--dim)" }}>·</span>
      <span data-testid="v2h-day-gap" style={{ color: band === "red" ? "var(--over)" : band === "amber" ? "var(--amber-ink)" : "var(--ink)" }}>{gap}</span>
    </div>
  );
}

// 5. The food list: V2MealRow, keyed by POSITION. Rows get synthetic ids ("r0", "r1", …) so
// open/edit/delete address exactly one entry even when stored ids are missing or repeated;
// the stored entries are never given these ids. (V2MealList itself is headed "Eaten today",
// which is wrong for a past day, so the list shell is local.)
function V2HistFoods({ logs, totals, updateAt, removeAt, addToQA, isPremium, onPremiumGate }) {
  const [openId, setOpenId] = useState(null);
  const rows = logs.map((l, i) => ({ ...l, id: "r" + i }));
  const at = id => parseInt(String(id).slice(1), 10);
  const n = rows.length;
  return (
    <section data-testid="v2h-day-foods" aria-label="Foods" style={{ color: "var(--ink)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
        paddingBottom: 10, borderBottom: "1px solid var(--faint)" }}>
        <Label style={{ fontSize: 11, letterSpacing: ".16em" }}>Eaten</Label>
        {n > 0 && <Num size={12} data-testid="v2h-day-foods-summary" style={{ letterSpacing: ".04em" }}>
          {n} item{n !== 1 ? "s" : ""} · {v2fmt(totals.kcal)}</Num>}
      </div>
      {n === 0 ? (
        <div data-testid="v2h-day-foods-empty" style={{ fontSize: 13, color: "var(--dim)", padding: "14px 0 0" }}>
          Nothing logged on this day.
        </div>
      ) : (
        <>
          {rows.map(log => (
            <V2MealRow key={log.id} log={log} open={openId === log.id} onToggle={setOpenId}
              updateLog={(id, p) => updateAt(at(id), p)} removeLog={id => removeAt(at(id))}
              addToQA={addToQA} isPremium={isPremium} onPremiumGate={onPremiumGate}/>
          ))}
          <p style={{ margin: 0, fontSize: 12.5, color: "var(--dim)", padding: "12px 0 0 60px" }}>Tap a meal to edit.</p>
        </>
      )}
    </section>
  );
}

// 7. BODY: only when this date has a weigh-in or tape reading. Nothing carried from nearby days.
function V2HistBody({ date, weighIns = [], bodyMeasurements = [] }) {
  const w = weighIns.find(x => x.date === date);
  const m = bodyMeasurements.find(x => x.date === date) || {};
  const rows = [
    w && ["Weight", fmtW(w.weight, getWUnit())],
    m.neck != null && ["Neck", `${m.neck} cm`],
    m.waist != null && ["Waist", `${m.waist} cm`],
    m.hip != null && ["Hip", `${m.hip} cm`],
    m.computed_bf != null && ["Body fat", `${m.computed_bf}%`],
  ].filter(Boolean);
  if (!rows.length) return null;
  return (
    <Panel data-testid="v2h-day-body" style={V2C_CELL}>
      <V2Cap>Body</V2Cap>
      {rows.map(([k, v], i) => (
        <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
          padding: "9px 0", borderBottom: i < rows.length - 1 ? "1px solid var(--hair)" : "none" }}>
          <span style={{ fontFamily: V2_FONT.body, fontSize: 13, color: "var(--dim)" }}>{k}</span>
          <Num size={15}>{v}</Num>
        </div>
      ))}
    </Panel>
  );
}

function V2HistDay(props) {
  const { day } = props;
  if (!day) return (
    <div data-testid="v2h-day">
      <V2SHeader title="Day" onBack={props.onBack} backLabel="Back to History"/>
      <p style={{ fontFamily: V2_FONT.body, fontSize: 13, color: "var(--dim)", marginTop: 20 }}>This day is not in your history.</p>
    </div>
  );
  // Keyed by date: stepping to another day drops any open editor or half-typed target.
  return <V2HistDayBody key={day.date} {...props}/>;
}

function V2HistDayBody(props) {
  const { day, onUpdateDay = () => {}, onBack, onStep = () => {}, hasPrev, hasNext, history = [],
    weighIns = [], bodyMeasurements = [], profile = {}, tdeeAdj = 0, meals = [], setMeals = () => {},
    onForget = () => {}, isPremium = false, onPremiumGate = () => {}, setView = () => {}, goToday } = props;
  // v1 Quick Add, only while V2LogButtons still calls setView("quick"). The inline v2 Quick Add
  // (REGION B) supersedes it: it calls onAddLog directly and never reaches this.
  const [quick, setQuick] = useState(false);
  const isPast = day.date < todayKey();
  // The latest day, so two writes before a re-render (two AI items in a row) don't drop one.
  const cur = React.useRef(day);
  cur.current = day;
  const lastId = React.useRef(0);

  const patch = p => { const u = v2hPatchDay(cur.current, p); cur.current = u; onUpdateDay(u); };
  const logsNow = () => cur.current.logs || [];
  const body = () => v2hBodyOn(day.date, { profile, weighIns, bodyMeasurements });
  const setDayMode = m => { if (m !== day.mode) { haptic(); patch(v2hModePatch(cur.current, m, body(), tdeeAdj)); } };
  const setDayTarget = k => patch(v2hTargetPatch(cur.current, k, body()));
  const addEntry = e => {
    const id = Math.max(Date.now(), lastId.current + 1); lastId.current = id;
    patch({ logs: [...logsNow(), { ...e, id,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }] });
    setQuick(false);
  };
  // Same rules as App's addToQA: skip a name already saved, round the figures.
  const addToQA = async entry => {
    if (meals.find(m => m.name.toLowerCase() === String(entry.name).toLowerCase())) return;
    haptic();
    await setMeals([...meals, { name: entry.name, kcal: Math.round(entry.kcal),
      protein: Math.round(entry.protein * 10) / 10, carbs: Math.round(entry.carbs * 10) / 10,
      fat: Math.round(entry.fat * 10) / 10 }]);
  };

  if (quick) return (
    <div data-testid="v2h-day-quick">
      <QuickAdd meals={meals} setMeals={setMeals} onForget={onForget} onAdd={addEntry}
        onBack={() => setQuick(false)} isPremium={isPremium} onPremiumGate={onPremiumGate}/>
    </div>
  );

  const totals = v2hTotals(day);
  const logs = day.logs || [];
  const hasT = day.targetKcal != null;
  const tP = day.targetProtein || 0, tF = day.targetFat || 0;
  // Carbs absorb the rest in computeMacros, so their target is what kcal leaves after P and F.
  const macroTargets = { protein: tP, fat: tF,
    carbs: Math.max(0, Math.round(((day.targetKcal || 0) - 4 * tP - 9 * tF) / 4)) };
  const modeName = (V2H_MODES.find(([v]) => v === day.mode) || [null, "Maintain"])[1];

  return (
    <div data-testid="v2h-day" data-date={day.date} className="v2s"
      style={{ display: "flex", flexDirection: "column", gap: 14, color: "var(--ink)" }}>
      <style>{V2S_CSS}</style>
      <V2SHeader title={v2hDayTitle(day.date)} meta={v2hDayMeta(day.date)} onBack={onBack} backLabel="Back to History"
        right={
          <div style={{ display: "flex", gap: 6 }}>
            <button data-testid="v2h-day-prev" aria-label="Previous day" disabled={!hasPrev}
              onClick={() => onStep(-1)} style={{ ...V2H_STEP, opacity: hasPrev ? 1 : .35, cursor: hasPrev ? "pointer" : "default" }}>‹</button>
            <button data-testid="v2h-day-next" aria-label="Next day" disabled={!hasNext}
              onClick={() => onStep(1)} style={{ ...V2H_STEP, opacity: hasNext ? 1 : .35, cursor: hasNext ? "pointer" : "default" }}>›</button>
          </div>
        }/>

      {/* 1–3: mode, the score line, training */}
      <Panel style={V2C_CELL}>
        {isPast ? (
          <>
            <V2Cap>Mode</V2Cap>
            <V2SSeg label="Mode for this day" testid="v2h-day-mode" options={V2H_MODES}
              value={day.mode || null} onChange={setDayMode}/>
          </>
        ) : (
          <div data-testid="v2h-day-mode" data-readonly="1"
            style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <Label>Mode</Label>
              <span style={{ fontFamily: V2_FONT.cond, fontWeight: 600, fontSize: 15, letterSpacing: ".12em",
                textTransform: "uppercase" }}>{modeName}</span>
            </span>
            {goToday && <button data-testid="v2h-day-mode-today" onClick={goToday}
              style={{ ...V2_BTN.text, color: "var(--amber-ink)", fontWeight: 600 }}>Change on Today</button>}
          </div>
        )}
        <V2HistScore day={day} totals={totals} editable={isPast} onSetTarget={setDayTarget}/>
        <V2SSeg label="Training or rest" testid="v2h-day-training"
          options={[["training", "Training"], ["rest", "Rest"]]} value={day.training ? "training" : "rest"}
          onChange={v => { const t = v === "training"; if (t !== !!day.training) { haptic(); patch({ training: t }); } }}/>
      </Panel>

      {/* 4: kcal and macros against the stored targets. No pie. */}
      <Panel well pad="16px 16px 18px" data-testid="v2h-day-intake" style={{ borderRadius: 18 }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 6 }}>
            <Num data-testid="v2h-day-kcal" size={40} weight={600} style={{ lineHeight: 1, letterSpacing: "-.03em" }}>
              {v2fmt(totals.kcal)}</Num>
            <Num size={14} color="var(--dim)">kcal</Num>
          </span>
          <Label>Eaten</Label>
        </div>
        {hasT ? (
          <div style={{ marginTop: 10 }}><V2Macros totals={totals} targets={macroTargets}/></div>
        ) : (
          <div data-testid="v2h-day-macros" className="v2-num" style={{ marginTop: 12, fontSize: 13, color: "var(--dim)" }}>
            <span style={{ color: "var(--ink)" }}>P {v2g(totals.protein)}</span> · C {v2g(totals.carbs)} · F {v2g(totals.fat)}
          </div>
        )}
      </Panel>

      {/* 5: add food to THIS day, then its foods */}
      <V2LogButtons authState={isPremium ? "premium" : "free"} isPremium={isPremium} onPremiumGate={onPremiumGate}
        onAddLog={addEntry} pastDays={history} meals={meals} setMeals={setMeals} onForget={onForget}
        setView={v => v === "quick" ? setQuick(true) : setView(v)}/>
      <V2HistFoods logs={logs} totals={totals} isPremium={isPremium} onPremiumGate={onPremiumGate} addToQA={addToQA}
        updateAt={(i, p) => patch({ logs: v2hReplaceAt(logsNow(), i, p) })}
        removeAt={i => patch({ logs: v2hRemoveAt(logsNow(), i) })}/>

      {/* 6–7: water, body */}
      <div data-testid="v2h-day-water">
        <V2Water water={day.water || 0} setWater={n => patch({ water: n })}/>
      </div>
      <V2HistBody date={day.date} weighIns={weighIns} bodyMeasurements={bodyMeasurements}/>
    </div>
  );
}
// ── end REGION HC ────────────────────────────────────────────────────────────

// ── HISTORY v2 shell: navigation state only. Regions own everything they render. ──
function HistoryV2(props) {
  const { history = [], initialRange = "30D", onBack } = props;
  const [range, setRange] = useState(initialRange);           // "7D" | "30D" | "3M" | "ALL"
  const [screen, setScreen] = useState({ name: "list" });     // list | day {date} | measure
  if (screen.name === "day") {
    const sorted = [...history].sort((a, b) => a.date.localeCompare(b.date));
    const i = sorted.findIndex(d => d.date === screen.date);
    const day = sorted[i] || null;
    return (
      <div data-testid="history-v2" style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px 40px" }}>
        <V2HistDay {...props} day={day}
          onBack={() => setScreen({ name: "list" })}
          hasPrev={i > 0} hasNext={i >= 0 && i < sorted.length - 1}
          onStep={d => { const n = sorted[i + d]; if (n) setScreen({ name: "day", date: n.date }); }}/>
      </div>
    );
  }
  if (screen.name === "measure") return (
    <div data-testid="history-v2" style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px 40px" }}>
      <V2HistMeasurements {...props} onBack={() => setScreen({ name: "list" })}/>
    </div>
  );
  const nav = { range, setRange, openDay: date => setScreen({ name: "day", date }),
    openMeasurements: () => setScreen({ name: "measure" }) };
  return (
    <div data-testid="history-v2" style={{ maxWidth: 480, margin: "0 auto", padding: "0 20px 40px",
      display: "flex", flexDirection: "column", gap: 14 }}>
      <V2SHeader title="History" onBack={onBack}/>
      <V2HistRange {...props} {...nav}/>
      <V2HistReadout {...props} {...nav}/>
      <V2HistWeight {...props} {...nav}/>
      <V2HistIntake {...props} {...nav}/>
      <V2HistDayList {...props} {...nav}/>
    </div>
  );
}

function App() {
  const [view,       setView]       = useState("dashboard");
  // UI v2: the range History opens at. The Last 7 card opens it at 7D; anything else at 30D.
  const [historyRange, setHistoryRange] = useState("30D");
  useEffect(() => { if (view === "dashboard") setHistoryRange("30D"); }, [view]);
  const [logs,       setLogs]       = useState([]);
  const [water,      setWater]      = useState(0);
  const [mode,       setMode]       = useState("cut");
  const [prof,       setProf]       = useState(null);
  const [hist,       setHist]       = useState([]);
  const [meals,      setMeals]      = useState([...DEF_MEALS]);
  const [workouts,   setWorkouts]   = useState([]);
  // Today's TRAINING/REST flag when set by hand from History (null = follow logged workouts).
  // Whichever was changed last wins: logging or removing a workout clears it.
  const [trainingOverride, setTrainingOverride] = useState(null);
  // Prior two days' total workout kcal [yesterday, 2 days ago] — feeds the smoothed
  // earn-to-eat window (energy-model Step 3). Today's comes from `workouts` live.
  const [priorWorkoutKcal, setPriorWorkoutKcal] = useState([0, 0]);
  const [earnedBdgs, setEarnedBdgs] = useState([]);
  const [newBadge,   setNewBadge]   = useState(null);
  const [ready,      setReady]      = useState(false);
  // True once the startup cloud pull has landed or failed (or was never started). The daily
  // cut-block accrual waits for it — see that effect.
  const [cloudSettled, setCloudSettled] = useState(false);
  const [weighIns,   setWeighIns]   = useState([]);
  const [tdeeAdj,    setTdeeAdj]    = useState(0);
  const [adjLog,     setAdjLog]     = useState([]); // recent {date,adj} events — dead-time comp (local-only)
  const [weighNudgeAt, setWeighNudgeAt] = useState(null); // last weigh-in-nudge dismissal (ms; local-only)
  // Body measurements (features/body/01) — bodyMeasurements syncs like weighIns; the mute
  // toggle and routine note are local-only, matching weighCadence/theme's per-device pattern.
  const [bodyMeasurements,      setBodyMeasurements]      = useState([]);
  const [muteMeasurements,      setMuteMeasurements]      = useState(false);
  const [measurementNote,       setMeasurementNote]       = useState("");
  const [measurementNudgeAt,    setMeasurementNudgeAt]    = useState(null);
  const [cutBlock,   setCutBlock]   = useState(EMPTY_CUT_BLOCK); // cut-cycling state (Step 5); 4 fields sync
  // Whether rebuildBreakFromHistory has had its one run on this device. A ref, not state: it
  // must not re-trigger the accrual effect that reads it.
  const breakRebuilt = React.useRef(true);
  const [coachKey,         setCoachKey]         = useState(0);
  const [streakPop,        setStreakPop]        = useState(null);  // new streak number → fires the bottom pip (+ header chip pop) on first log of a new day
  const [badgeToast,       setBadgeToast]       = useState(null);  // Bronze/Silver badge → quiet toast + 🏆 glow
  const [noteToast,        setNoteToast]        = useState(null);  // plain one-line confirmations
  const [copyFoods,        setCopyFoods]        = useState(getCopyFoods);  // Copy stats: include food rows
  const [badgeGlow,        setBadgeGlow]        = useState(false); // the 🏆 glow paired with the toast
  const [customKcal,       setCustomKcal]       = useState(null);
  const [aggressiveCutAcked, setAggressiveCutAcked] = useState(false);
  const [, setThemeTick] = useState(0); // force re-render on live OS theme change (System mode → charts re-resolve)

  // CSS handles the repaint itself; this only re-resolves JS-read colours (Recharts) when the OS flips.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => { if (window.__fuelSyncChrome) window.__fuelSyncChrome(); setThemeTick(t => t + 1); };
    try { mq.addEventListener("change", onChange); } catch (e) { mq.addListener(onChange); }
    return () => { try { mq.removeEventListener("change", onChange); } catch (e) { mq.removeListener(onChange); } };
  }, []);

  // ── Auth state ────────────────────────────────────────────────
  const [authState,   setAuthState]   = useState("anonymous");
  const [authUser,    setAuthUser]    = useState(null);
  const [premiumGate, setPremiumGate] = useState(null); // {emoji, name} | null
  const [showSignIn,  setShowSignIn]  = useState(false);
  const [showSignOut, setShowSignOut] = useState(false);
  const [showLapsed,  setShowLapsed]  = useState(false);
  const [needsConsent, setNeedsConsent] = useState(false); // retroactive Art. 9 consent (R2)
  const [consentInfo,  setConsentInfo]  = useState(null);  // parsed local health_consent for display
  const [isOnline,    setIsOnline]    = useState(navigator.onLine);
  const [syncMsg,     setSyncMsg]     = useState("");

  useEffect(() => {
    const up   = () => setIsOnline(true);
    const down = () => setIsOnline(false);
    window.addEventListener("online",  up);
    window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []); // eslint-disable-line

  // Top-align every page on first access — reset scroll whenever the view changes
  useEffect(() => {
    window.scrollTo(0, 0);
    if (document.scrollingElement) document.scrollingElement.scrollTop = 0;
  }, [view]);

  // Expose dev refresh hook for test harness
  useEffect(() => {
    window.__devRefreshCoach = () => {
      ss("coach__" + todayKey(), JSON.stringify({ tip:"", r:0 }));
      setCoachKey(k => k + 1);
    };
    return () => { delete window.__devRefreshCoach; };
  }, []); // eslint-disable-line

  // Premium was taken away on the server: back to the free app. Everything on the phone stays.
  const accessCheckedAt = React.useRef(0);
  const endPremium = async uid => {
    if (uid) {
      localStorage.setItem(ACCESS_REMOVED + uid, "1");
      localStorage.removeItem("sync_migrated__" + uid);   // so signing back in uploads this phone's data
    }
    await ss("auth_state", "anonymous");
    setAuthState("anonymous"); setAuthUser(null); setNeedsConsent(false);
    setShowLapsed("removed");
  };

  // The app can stay open for days, so check again when it is reopened or comes back online.
  useEffect(() => {
    if (!ready || authState !== "premium") return;
    const check = async () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      if (Date.now() - accessCheckedAt.current < 10 * 60 * 1000) return;
      accessCheckedAt.current = Date.now();
      if (await accessRemoved()) endPremium(authUser?.id);
    };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => { document.removeEventListener("visibilitychange", check); window.removeEventListener("online", check); };
  }, [ready, authState, authUser?.id]); // eslint-disable-line

  useEffect(() => {
    const load = async () => {
      await runMigrations();
      const k = todayKey();
      const lv = await sg("logs__"  + k); if (lv)  setLogs(JSON.parse(lv));
      const wv = await sg("water__" + k); if (wv)  setWater(parseInt(wv) || 0);
      // A new day has no stored mode yet. It CARRIES the last one forward — "mode persists until
      // the user changes it" (energy-safety/02). It used to fall back to the useState default,
      // "cut": every morning opened in Cut, the once-a-day break accrual counted that day as a
      // cut day and reset the break to zero, and only then did a cloud pull restore Maintain on
      // screen — so a week-long break sat at "about 14 days to fully recharged". Fixed 2026-10-11.
      const mv = await sg("mode__"  + k);
      if (mv) setMode(mv);
      else {
        let prior = null;
        try {
          const hv0 = await sg("history");
          const before = (hv0 ? JSON.parse(hv0) : []).filter(h => h && h.date <= k && MODES[h.mode]);
          if (before.length) prior = before.reduce((a, b) => (b.date > a.date ? b : a)).mode;
        } catch(e) {}
        if (prior) { setMode(prior); await ss("mode__" + k, prior); }
      }
      const pv = await sg("profile");     if (pv)  { const pp = JSON.parse(pv); setProf(pp); setDietaryCache(pp.dietary); }
      let loadedMeals = [...DEF_MEALS];
      const mv2 = await sg("meals");      if (mv2) { loadedMeals = JSON.parse(mv2); setMeals(loadedMeals); }
      const wkv = await sg("workouts__" + k); if (wkv) setWorkouts(JSON.parse(wkv));
      const tov = await sg("training__" + k); if (tov === "1" || tov === "0") setTrainingOverride(tov === "1");
      // Prior two days' workout kcal for the smoothed earn-to-eat window (Step 3).
      const prior = [];
      for (let d = 1; d <= 2; d++) {
        const pwv = await sg("workouts__" + dateKey(new Date(Date.now() - d * 86400000)));
        prior.push(pwv ? JSON.parse(pwv).reduce((s, w) => s + (w.kcal || 0), 0) : 0);
      }
      setPriorWorkoutKcal(prior);
      const bv = await sg("badges");     if (bv)  setEarnedBdgs(JSON.parse(bv));
      const hv = await sg("history");    if (hv)  setHist(JSON.parse(hv));
      const wiv = await sg("weighins");  if (wiv) setWeighIns(JSON.parse(wiv));
      const bmv = await sg("bodymeasurements"); if (bmv) { try { setBodyMeasurements(JSON.parse(bmv) || []); } catch(e) {} }
      const mmv = await sg("mute_body_measurements"); if (mmv) setMuteMeasurements(mmv === "1");
      const mnv = await sg("body_measurement_note"); if (mnv) setMeasurementNote(mnv);
      const mnav = await sg("body_measurement_nudge_dismissed"); if (mnav) setMeasurementNudgeAt(parseInt(mnav) || null);
      const tav = await sg("tdee_adj");  if (tav) setTdeeAdj(parseInt(tav) || 0);
      const alv = await sg("tdee_adj_log"); if (alv) { try { setAdjLog(JSON.parse(alv) || []); } catch(e) {} }
      const wnv = await sg("weigh_nudge_dismissed"); if (wnv) setWeighNudgeAt(parseInt(wnv) || null);
      const cbv = await sg("cut_block"); if (cbv) { try { setCutBlock({ ...EMPTY_CUT_BLOCK, ...JSON.parse(cbv) }); } catch(e) {} }
      breakRebuilt.current = !!(await sg(BREAK_REBUILT_KEY));
      const ckv = await sg("target_kcal"); if (ckv) { const n = parseInt(ckv); if (n > 0) setCustomKcal(n); }
      const acv = await sg("aggressive_cut_acked"); if (acv) setAggressiveCutAcked(true);

      // Auth — load premium state and check expiry
      const asv = await sg("auth_state");
      const auv = await sg("auth_user");
      let premiumUid = null;
      // The background pull below and the revive further down both write the meal list.
      // The revive's is the union of the two, so it wins whichever order they land in.
      const revive = { done: false };
      let pulling = false;
      if (asv === "premium" && auv) {
        const u = JSON.parse(auv);
        if (u.subExpiry && Date.now() > u.subExpiry) {
          await ss("auth_state", "anonymous");
          setShowLapsed(true);
        } else {
          premiumUid = u.id || null;
          setAuthState("premium");
          setAuthUser(u);
          // Retroactive consent guard (R2): premium users from before consent existed,
          // or who haven't agreed to the current policy version, must consent before continuing.
          const hc = await sg("health_consent");
          let hcParsed = null; try { hcParsed = hc ? JSON.parse(hc) : null; } catch(e) {}
          if (hcParsed) setConsentInfo(hcParsed);
          if (!hcParsed || hcParsed.version !== POLICY_VERSION) setNeedsConsent(true);
          // Background pull — app shows immediately from local, Supabase data merges in
          if (u.id && navigator.onLine) {
            // No timeout on this, deliberately. Accrual catches up by date and can't double-count,
            // so a pull that never lands only defers today's step to the next launch — while
            // accruing before a late pull lands lets it overwrite the day (the bug this gate
            // closes), and on a fresh device would sync a brand-new block over the real one.
            pulling = true;
            accessCheckedAt.current = Date.now();
            accessRemoved().then(async gone => {
              if (gone) { await endPremium(u.id); return {}; }
              return pullFromSupabase(u.id);
            }).then(pulled => {
              if (pulled.profile)  { setProf(pulled.profile); setDietaryCache(pulled.profile.dietary); }
              if (pulled.cutBlock) setCutBlock(pulled.cutBlock);
              if (pulled.weighIns) setWeighIns(pulled.weighIns);
              if (pulled.bodyMeasurements) setBodyMeasurements(pulled.bodyMeasurements);
              if (pulled.meals && !revive.done) setMeals(pulled.meals);
              if (pulled.badges)   setEarnedBdgs(pulled.badges);
              if (pulled.settings) {
                if (pulled.settings.mode)                 setMode(pulled.settings.mode);
                if (pulled.settings.tdee_adj != null)     setTdeeAdj(Number(pulled.settings.tdee_adj));
                if (pulled.settings.custom_kcal != null)  setCustomKcal(Number(pulled.settings.custom_kcal));
                if (pulled.settings.aggressive_cut_acked) setAggressiveCutAcked(true);
              }
              if (pulled.history) {
                setHist(pulled.history);
                const tod = todayKey();
                const snap = pulled.history.find(h => h.date === tod);
                if (snap) { setLogs(snap.logs || []); setWater(snap.water || 0); }
              }
              if (pulled.workouts) {
                setWorkouts(pulled.workouts[todayKey()] || []);
                setPriorWorkoutKcal(priorFromByDate(pulled.workouts));
              }
            }).catch(() => {}).finally(() => setCloudSettled(true));
          }
        }
      }
      if (!pulling) setCloudSettled(true);

      // One-time recovery for lists the old "Reset to defaults" button wiped.
      try {
        const revived = await reviveMeals(premiumUid, loadedMeals);
        if (revived) { revive.done = true; setMeals(revived); }
      } catch(e) {}

      setReady(true);
    };
    load();
  }, []); // eslint-disable-line

  // Badge check
  useEffect(() => {
    if (!ready || !hist.length) return;
    const metrics = badgeMetrics(hist);
    const newlyEarned = [];
    BDGS.forEach(b => {
      const val = metrics[b.id] || 0;
      TIERS.forEach((t, i) => {
        if (val >= t && !earnedBdgs.includes(b.id + "_" + i))
          newlyEarned.push({ b, i, key: b.id + "_" + i });
      });
    });
    if (newlyEarned.length) {
      const updated = [...earnedBdgs, ...newlyEarned.map(x => x.key)];
      setEarnedBdgs(updated);
      ss("badges", JSON.stringify(updated));
      const top = newlyEarned[newlyEarned.length - 1]; // celebrate the highest new tier earned
      if (top.i >= 2) {            // Gold tier and above → full fanfare overlay
        setNewBadge(top);
      } else {                     // Bronze / Silver → quiet toast + 🏆 glow, no overlay
        setBadgeToast(top);
        setBadgeGlow(true);
        setTimeout(() => setBadgeGlow(false), 1600);
      }
      if (authState === "premium" && authUser?.id)
        syncBadges(authUser.id, updated).catch(() => {});
    }
  }, [hist]); // eslint-disable-line

  const saveLogs = async l => {
    setLogs(l);
    await ss("logs__" + todayKey(), JSON.stringify(l));
    if (authState === "premium" && authUser?.id)
      syncFoodLogsTracked(authUser.id, todayKey(), l).catch(() => {});
  };
  const saveWater = async w => {
    setWater(w);
    await ss("water__" + todayKey(), String(w));
    if (authState === "premium" && authUser?.id)
      syncWater(authUser.id, todayKey(), w).catch(() => {});
  };
  const saveMode = async m => {
    setMode(m);
    await ss("mode__" + todayKey(), m);
    if (authState === "premium" && authUser?.id)
      syncSettings(authUser.id, m, tdeeAdj, customKcal, aggressiveCutAcked).catch(() => {});
  };
  const saveProf = async p => {
    setProf(p);
    setDietaryCache(p.dietary); // keep the AI-prompt cache in step with the saved config
    await ss("profile", JSON.stringify(p));
    if (authState === "premium" && authUser?.id)
      syncProfile(authUser.id, p).catch(() => {});
  };
  const saveTrainingOverride = async t => {
    setTrainingOverride(t);
    await ss("training__" + todayKey(), t == null ? "" : t ? "1" : "0");
  };
  const saveWorkouts = async w => {
    setWorkouts(w);
    if (trainingOverride != null) saveTrainingOverride(null);   // the latest action wins
    await ss("workouts__" + todayKey(), JSON.stringify(w));
    if (authState === "premium" && authUser?.id)
      syncWorkouts(authUser.id, todayKey(), w).catch(() => {});
  };
  // [yesterday, 2-days-ago] total workout kcal from a dateKey→workouts[] map (smoothed
  // earn-to-eat window, Step 3). Used on sync pulls where we have the whole byDate map.
  const priorFromByDate = byDate => [1, 2].map(d => {
    const arr = byDate[dateKey(new Date(Date.now() - d * 86400000))] || [];
    return arr.reduce((s, w) => s + (w.kcal || 0), 0);
  });

  const addLog = async e => {
    haptic();
    const isFirstToday = logs.length === 0;
    await saveLogs([...logs, { ...e, id:Date.now(),
      time: new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" }) }]);
    if (isFirstToday) {
      const popKey = "streak_pop__" + todayKey();
      if (!localStorage.getItem(popKey)) {
        const today = todayKey();
        const simulatedHist = [
          ...hist.filter(d => d.date !== today),
          { date: today, logs: [e] }
        ];
        const ns = calcStreak(simulatedHist);
        if (ns > 0) {   // quiet pip at the point of action — no overlay, no sound, once per day
          localStorage.setItem(popKey, "1");
          setStreakPop(ns);
        }
      }
    }
  };
  const removeLog    = id => { haptic(); return saveLogs(logs.filter(l => l.id !== id)); };
  const updateLog    = (id, patch) => { haptic(); return saveLogs(logs.map(l => l.id === id ? { ...l, ...patch } : l)); };
  const addWorkout   = w  => { haptic(); return saveWorkouts([...workouts, w]); };
  const removeWorkout = id => { haptic(); return saveWorkouts(workouts.filter(w => w.id !== id)); };

  const saveCustomKcal = async kcal => {
    setCustomKcal(kcal);
    if (kcal == null) await ss("target_kcal", "");
    else              await ss("target_kcal", String(kcal));
    if (authState === "premium" && authUser?.id)
      syncSettings(authUser.id, mode, tdeeAdj, kcal, aggressiveCutAcked).catch(() => {});
  };

  const handleSetMode = async m => {
    await saveMode(m);
    await saveCustomKcal(null);
    // Sync once more with correct (m, null) pair to resolve any stale-closure race
    if (authState === "premium" && authUser?.id)
      syncSettings(authUser.id, m, tdeeAdj, null, aggressiveCutAcked).catch(() => {});
  };

  const handleAckAggressiveCut = async () => {
    setAggressiveCutAcked(true);
    await ss("aggressive_cut_acked", "1");
    if (authState === "premium" && authUser?.id)
      syncSettings(authUser.id, mode, tdeeAdj, customKcal, true).catch(() => {});
  };

  const saveMeals = async updated => {
    setMeals(updated);
    await ss("meals", JSON.stringify(updated));
    if (authState === "premium" && authUser?.id)
      syncMeals(authUser.id, updated).catch(() => {});
  };

  // Removing a meal has to reach the cloud too — saveMeals only upserts what's left,
  // which would leave the deleted row behind to reappear on the next pull.
  const forgetMeal = name => {
    if (authState === "premium" && authUser?.id && name)
      syncMealDelete(authUser.id, name).catch(() => {});
  };

  const addToQA = async entry => {
    const name = entry.name;
    if (meals.find(m => m.name.toLowerCase() === name.toLowerCase())) return;
    haptic();
    const clean = { name, kcal: Math.round(entry.kcal),
      protein: Math.round(entry.protein * 10) / 10,
      carbs:   Math.round(entry.carbs   * 10) / 10,
      fat:     Math.round(entry.fat     * 10) / 10 };
    await saveMeals([...meals, clean]);
  };

  // ── Auth handlers ─────────────────────────────────────────────

  const handleSignInSuccess = async (googleUser, grantedBy, consentMeta) => {
    const user = {
      id:        googleUser.id      || null,
      name:      googleUser.name    || "User",
      email:     googleUser.email   || "",
      picture:   googleUser.picture || "",
      grantedBy,
      subExpiry: null, // null = no expiry (voucher phase); real payments will set this
      since:     Date.now(),
    };
    setAuthUser(user);
    setAuthState("premium");
    await ss("auth_state", "premium");
    await ss("auth_user",  JSON.stringify(user));
    // Record consent locally so we don't re-prompt, and what version was agreed (R2/R6).
    if (consentMeta) {
      const rec = { ...consentMeta, version: consentMeta.policyVersion };
      await ss("health_consent", JSON.stringify(rec));
      setConsentInfo(rec);
    }
    setShowSignIn(false);
    setPremiumGate(null);

    if (user.id && navigator.onLine) {
      setSyncMsg("Syncing your data…");
      try {
        // Persist the explicit consent record before the first health-data sync.
        if (consentMeta) await syncConsent(user.id, consentMeta);
        await migrateLocalToSupabase(user.id);
        const pulled = await pullFromSupabase(user.id);
        if (pulled.profile)  { setProf(pulled.profile); setDietaryCache(pulled.profile.dietary); }
        if (pulled.cutBlock) setCutBlock(pulled.cutBlock);
        if (pulled.weighIns) setWeighIns(pulled.weighIns);
        if (pulled.bodyMeasurements) setBodyMeasurements(pulled.bodyMeasurements);
        if (pulled.meals)    setMeals(pulled.meals);
        if (pulled.badges)   setEarnedBdgs(pulled.badges);
        if (pulled.settings) {
          if (pulled.settings.mode)                 setMode(pulled.settings.mode);
          if (pulled.settings.tdee_adj != null)     setTdeeAdj(Number(pulled.settings.tdee_adj));
          if (pulled.settings.custom_kcal != null)  setCustomKcal(Number(pulled.settings.custom_kcal));
          if (pulled.settings.aggressive_cut_acked) setAggressiveCutAcked(true);
        }
        if (pulled.history) {
          setHist(pulled.history);
          const tod = todayKey();
          const snap = pulled.history.find(h => h.date === tod);
          if (snap) { setLogs(snap.logs || []); setWater(snap.water || 0); }
        }
        if (pulled.workouts) {
          setWorkouts(pulled.workouts[todayKey()] || []);
          setPriorWorkoutKcal(priorFromByDate(pulled.workouts));
        }
      } catch(e) {}
      setSyncMsg("");
    }
  };

  // Agree to the current policy version (retroactive / re-consent flow, R2).
  const handleConsent = async () => {
    const meta = { ageConfirmedAt: null, healthConsentAt: Date.now(), policyVersion: POLICY_VERSION };
    const rec = { ...meta, version: POLICY_VERSION };
    await ss("health_consent", JSON.stringify(rec));
    setConsentInfo(rec);
    if (authUser?.id) await syncConsent(authUser.id, meta);
    setNeedsConsent(false);
  };

  const handleSignOut = async () => {
    if (sb()) { try { await sb().auth.signOut(); } catch(e) {} }
    const clearKeys = ["auth_state","auth_user","profile","meals","history","badges",
      "weighins","tdee_adj","tdee_adj_log","weigh_nudge_dismissed","cut_block","target_kcal","aggressive_cut_acked","health_consent"];
    for (const k of clearKeys) await ss(k, "");
    try {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (key.startsWith("logs__") || key.startsWith(PENDING_LOGS) || key.startsWith("water__") ||
            key.startsWith("workouts__") || key.startsWith("mode__") ||
            key.startsWith("coach__")    || key.startsWith("streak_pop__") ||
            key.startsWith("sync_migrated__") || key.startsWith(ACCESS_REMOVED))) {
          localStorage.removeItem(key);
        }
      }
    } catch(e) {}
    setAuthState("anonymous"); setAuthUser(null);
    setLogs([]); setWater(0); setTrainingOverride(null); setMode("cut"); setProf(null);
    setHist([]); setMeals([...DEF_MEALS]); setWorkouts([]);
    setEarnedBdgs([]); setWeighIns([]); setTdeeAdj(0); setAdjLog([]); setWeighNudgeAt(null); setCustomKcal(null);
    setBodyMeasurements([]); setMuteMeasurements(false); setMeasurementNote(""); setMeasurementNudgeAt(null);
    setCutBlock(EMPTY_CUT_BLOCK);
    setConsentInfo(null); setNeedsConsent(false);
    setShowSignOut(false);
    setView("dashboard");
  };

  // Assemble a portable copy of everything stored for this user (R4 — access/portability).
  // Start clean (Profile). Zeroes the adaptive adjustment and the dead-time log it uses,
  // then pushes the zero to Supabase in the same breath — otherwise the next background
  // pull would helpfully restore the old value and undo it. Weigh-ins and history are left
  // alone: they are data, and the estimate rebuilds itself from them.
  const resetTdeeAdj = async () => {
    setTdeeAdj(0);
    setAdjLog([]);
    await ss("tdee_adj", "0");
    await ss("tdee_adj_log", JSON.stringify([]));
    if (authState === "premium" && authUser?.id)
      syncSettings(authUser.id, mode, 0, customKcal, aggressiveCutAcked).catch(() => {});
    setNoteToast("Adjustment reset — the app will re-learn from your weigh-ins");
  };

  const handleExport = () => {
    const workoutsByDate = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("workouts__")) {
          const v = localStorage.getItem(key);
          if (v) workoutsByDate[key.replace("workouts__", "")] = JSON.parse(v);
        }
      }
    } catch(e) {}
    const data = {
      app: "Fuel Log",
      exportedAt: new Date().toISOString(),
      policyVersion: POLICY_VERSION,
      account: { name: authUser?.name || null, email: authUser?.email || null },
      consent: consentInfo || null,
      profile: prof || null,
      settings: { mode, tdeeAdj, customKcal, aggressiveCutAcked },
      weighIns,
      meals,
      badges: earnedBdgs,
      history: hist,
      workoutsByDate,
    };
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href = url;
      a.download = "fuel-log-export-" + todayKey() + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch(e) {}
  };

  // Permanently delete the account (R5). Worker cascades the delete; then wipe locally.
  const handleDeleteAccount = async () => {
    await deleteAccountRequest();   // throws on failure → AccountScreen shows the error
    await handleSignOut();          // clears local data, session, and returns to dashboard
  };

  const updateDay = async upd => {
    // TODAY is one day, not two copies. An edit made to today from History goes through the
    // same live handlers Today uses, so the Today screen shows it at once and the snapshot
    // effect (which rebuilds today's row from live state) keeps it instead of overwriting it.
    // Fixed 2026-11-21: food, water and training edits to today from History used to be
    // wiped by the next change on Today.
    if (upd.date === todayKey()) {
      const cur = hist.find(d => d.date === upd.date) || {};
      if (upd.logs && upd.logs !== cur.logs) await saveLogs(upd.logs);
      if (upd.water !== undefined && upd.water !== water) await saveWater(upd.water);
      if (upd.training !== undefined && upd.training !== (trainingOverride ?? workouts.length > 0))
        await saveTrainingOverride(upd.training === (workouts.length > 0) ? null : upd.training);
      return;   // the snapshot effect writes today's history row from the live state
    }
    const nh = [...hist.filter(d => d.date !== upd.date), upd]
      .sort((a, b) => a.date.localeCompare(b.date));
    setHist(nh);
    await ss("history", JSON.stringify(nh));
    // Kept alongside history, as the pull does: it's the copy a pending day falls back on.
    if (upd.logs) await ss("logs__" + upd.date, JSON.stringify(upd.logs));
    if (authState === "premium" && authUser?.id) {
      syncHistory(authUser.id, nh).catch(() => {});
      if (upd.logs) syncFoodLogsTracked(authUser.id, upd.date, upd.logs).catch(() => {});
    }
  };

  const onWeighIn = async weight => {
    haptic();
    const entry = { date: todayKey(), weight };
    const updated = [...weighIns.filter(w => w.date !== entry.date), entry]
      .sort((a, b) => a.date.localeCompare(b.date));
    setWeighIns(updated);
    await ss("weighins", JSON.stringify(updated));
    if (authState === "premium" && authUser?.id)
      syncWeighIns(authUser.id, updated).catch(() => {});

    // Sync profile weight so targets recalculate immediately
    const updatedProf = { ...(prof || DEF_PROFILE), weight };
    await saveProf(updatedProf);

    // Run calibration whenever a new weigh-in arrives — measure the deficit against the
    // seeded estimate (activity-adjusted) currently shown to the user, plus any adaptive adj.
    // Dead-time compensation: the 7-day weight window can't yet reflect adjustments made in
    // the last 7 days, so pass their sum so the controller doesn't re-count them (kills the
    // overshoot the old ±150 integrator had). The log is local-only convergence bookkeeping.
    const base = seedTDEE(updatedProf);
    const wk = new Date(); wk.setDate(wk.getDate() - 7);
    const weekAgoKey = dateKey(wk);
    const inFlight = adjLog.filter(a => a.date > weekAgoKey).reduce((s, a) => s + a.adj, 0);
    const { settledAdj, daysSinceLastRaise } = raiseContext(adjLog, tdeeAdj);
    // At most one adjustment a day. Today's reading can now be replaced, and without this a
    // second weigh-in would stack a second step on the one the first reading already made.
    const adjustedToday = adjLog.some(a => a.date === entry.date);
    const result = adjustedToday ? null : runCalibration(hist, updated, base + tdeeAdj, inFlight,
      { daysSinceLastRaise, tdeeAdj, settledAdj });
    if (result && Math.abs(result.adj) >= CAL_MIN_STEP) {
      const newAdj = Math.max(-ADJ_CAP, Math.min(ADJ_CAP, tdeeAdj + result.adj));
      const applied = newAdj - tdeeAdj;
      if (applied !== 0) {
        setTdeeAdj(newAdj);
        await ss("tdee_adj", String(newAdj));
        // Retention bumped 14→30 (file 09): raiseContext looks back RAISE_REVERSAL_WINDOW_DAYS
        // (21), and a dense run of Maintain/Bulk adjustments could otherwise evict an entry
        // still inside that window before it aged out, silently under-counting the "recent"
        // portion and over-protecting settled evidence.
        const nextLog = [...adjLog, { date: todayKey(), adj: applied }].slice(-30);
        setAdjLog(nextLog);
        await ss("tdee_adj_log", JSON.stringify(nextLog));
        if (authState === "premium" && authUser?.id)
          syncSettings(authUser.id, mode, newAdj, customKcal, aggressiveCutAcked).catch(() => {});
      }
    }
  };

  // Body measurement save/edit (features/body/01). One handler for both a new date and a
  // correction to an existing one — the array upsert-by-date below already treats them
  // identically, which is what makes syncedBodyFat's "one writer, every save" safety
  // property hold without a separate code path for the gate-crossing reading.
  const onMeasurement = async ({ neck, waist, hip }) => {
    haptic();
    const measureProf = prof || DEF_PROFILE;
    const sex = measureProf.sex;
    const formula = bodyMeasurementFormula(sex);
    const computed_bf = navyBodyFat({ sex, heightCm: measureProf.height, neckCm: neck, waistCm: waist, hipCm: hip });
    if (computed_bf == null) return; // hard-blocked domain — UI should already have refused this
    const entry = { date: todayKey(), neck: Number(neck), waist: Number(waist),
      hip: formula === "female" ? Number(hip) : null, formula, computed_bf };
    const updated = [...bodyMeasurements.filter(m => m.date !== entry.date), entry]
      .sort((a, b) => a.date.localeCompare(b.date));
    setBodyMeasurements(updated);
    await ss("bodymeasurements", JSON.stringify(updated));
    if (authState === "premium" && authUser?.id)
      syncBodyMeasurements(authUser.id, updated).catch(() => {});

    // effectiveMode is computed a little further down this same component function — safe to
    // close over here because onMeasurement only ever runs later, from a user action, by
    // which point this render's effectiveMode has long since been assigned.
    const next = syncedBodyFat({ currentBodyFat: measureProf.bodyFat, measurements: updated, sex,
      beforeDate: dateKey(new Date(Date.now() + 86400000)), cutting: effectiveMode === "cut" });
    if (next != null) await saveProf({ ...measureProf, bodyFat: next });
    return computed_bf;
  };

  const toggleMuteMeasurements = async on => {
    setMuteMeasurements(on);
    await ss("mute_body_measurements", on ? "1" : "");
  };
  const saveMeasurementNote = async note => {
    setMeasurementNote(note);
    await ss("body_measurement_note", note);
  };

  const p         = prof || DEF_PROFILE;
  const baseTDEE  = seedTDEE(p);            // seeded estimate (activity-adjusted); may exceed sedentary
  const tdeeFloor = sedentaryFloorOf(p);    // absolute maintenance minimum (BMR × 1.2)
  // Mirror calcTargets: the adaptive adjustment can lift maintenance but never pull it
  // below sedentary TDEE (BMR × 1.2). The minimum is sedentary, NOT the seed — so a negative
  // adjustment on a higher-activity seed still bites down to sedentary.
  const effectiveTDEE = Math.max(tdeeFloor, baseTDEE + tdeeAdj);

  // Is the adaptive loop currently WITHHOLDING a downward correction? runCalibration already
  // works this out and returns `refused`, but nothing consumed it, so the weight card said
  // "your logged results match the estimate" in the one situation where they flatly don't.
  //
  // Derived every render rather than stored at weigh-in time, so the card reflects the evidence
  // as it stands today — the same reasoning as gainWhileCutting above.
  const heldWeekAgo = new Date(); heldWeekAgo.setDate(heldWeekAgo.getDate() - 7);
  const heldInFlight = adjLog.filter(a => a.date > dateKey(heldWeekAgo)).reduce((s, a) => s + a.adj, 0);
  const heldRaiseCtx = raiseContext(adjLog, tdeeAdj);
  const correctionHeld = !!(runCalibration(hist, weighIns, baseTDEE + tdeeAdj, heldInFlight,
    { ...heldRaiseCtx, tdeeAdj }) || {}).refused;
  const effectiveMode = customKcal != null
    ? (customKcal > effectiveTDEE ? "bulk" : customKcal < effectiveTDEE ? "cut" : "maintain")
    : mode;

  // Weigh-in check-in nudge (energy Step 2 companion; features/energy-safety/06). Anchor on
  // the last weigh-in, or (if never weighed) the first day the user was active, so a week of
  // silence surfaces one gentle, cadence-respecting prompt.
  const weighNudgeAnchorTs = weighIns.length
    ? new Date(weighIns[weighIns.length - 1].date).getTime()
    : (hist.length ? hist.reduce((m, d) => Math.min(m, new Date(d.date).getTime()), Infinity) : null);
  const showWeighNudge = shouldNudgeWeighIn({
    cadence: weighCadenceOf(p), lastActivityTs: weighNudgeAnchorTs,
    dismissedTs: weighNudgeAt, now: Date.now() });
  const dismissWeighNudge = async () => {
    const ts = Date.now(); setWeighNudgeAt(ts); await ss("weigh_nudge_dismissed", String(ts));
  };
  const muteWeighNudge = async () => { await dismissWeighNudge(); await saveProf({ ...p, weighCadence: "off" }); };

  // Body-measurement nudge (features/body/01) — reuses shouldNudgeWeighIn wholesale, with
  // its own anchor/dismissal state, rather than a hand-rolled day-count check (fires AT 7
  // days, matching WEIGH_NUDGE_GAP_DAYS exactly). Muted whenever EITHER weigh-in cadence is
  // "off" OR the dedicated measurement mute is on — the more loaded number never asks once
  // the less loaded one has already been declined.
  const measurementNudgeAnchorTs = bodyMeasurements.length
    ? new Date(bodyMeasurements[bodyMeasurements.length - 1].date).getTime()
    : (hist.length ? hist.reduce((m, d) => Math.min(m, new Date(d.date).getTime()), Infinity) : null);
  const showMeasurementNudge = shouldNudgeWeighIn({
    cadence: (weighCadenceOf(p) === "off" || muteMeasurements) ? "off" : "few",
    lastActivityTs: measurementNudgeAnchorTs,
    dismissedTs: measurementNudgeAt, now: Date.now() });
  const dismissMeasurementNudge = async () => {
    const ts = Date.now(); setMeasurementNudgeAt(ts); await ss("body_measurement_nudge_dismissed", String(ts));
  };

  // Earn-to-eat is SMOOTHED (Step 3): today's applied bonus is a weighted average of
  // today's + the prior two days' workout kcal, not today's raw session total. This
  // damps the same-day spike and carries a hard session's fuel into the next days.
  const todayWorkoutKcal = workouts.reduce((s, w) => s + (w.kcal || 0), 0);
  const smoothedBonus = smoothWorkoutKcal([todayWorkoutKcal, ...priorWorkoutKcal]);
  // Raw (unsmoothed) burn goes in separately: the target is built from the smoothed
  // bonus, but energy availability asks what today's body actually spent (Step 4).
  const baseTargets = calcTargets(p, effectiveMode, smoothedBonus, tdeeAdj, todayWorkoutKcal);
  const targets = (() => {
    if (customKcal == null) return baseTargets;
    const safeMin = SAFE_MIN[p.sex || "male"] || 1400;
    const safeKcal = Math.max(safeMin, customKcal);
    // Minimums hold; carbs absorb the change — never proportionally scale protein/fat
    // (the old bug dragged fat under its hormonal minimum on a deep custom cut).
    const m = computeMacros(p, effectiveMode, safeKcal);
    return {
      ...baseTargets,
      kcal:    safeKcal,
      protein: m.protein,
      carbs:   m.carbs,
      fat:     m.fat,
      floorsExceedKcal:  m.floorsExceedKcal,
      safeMinApplied:    safeKcal > customKcal,
      customKcalApplied: true,
      // A typed target is the user's own choice: the steady-loss minimum WARNS here
      // (see targetWarning) instead of silently overriding the number they set.
      deficitFloorApplied: false,
      ea:      energyAvailability(safeKcal, todayWorkoutKcal, p),
      lowFuel: isLeanBody(p) && todayWorkoutKcal > 0 &&
               energyAvailability(safeKcal, todayWorkoutKcal, p) < EA_HARD,
    };
  })();

  // Moved here (was above, before `targets` existed) on founder feedback, 2026-09-09: dashboard/04's
  // weekly card was re-deriving every PAST day's target from TODAY'S profile/adjustment, which
  // silently drifted from the truth the moment either changed — a real accuracy bug in anything
  // calling itself "history." Snapshots now carry the REAL target that applied that day, read
  // directly off `targets` (the same canonical value the dashboard shows right now), including the
  // custom-kcal override and every minimum. Old snapshots recorded before this field existed have no
  // recoverable historical target — Dashboard's weekDays falls back to the old reconstruction only
  // for those, never for anything snapshotted from here on.
  useEffect(() => {
    if (!ready) return;
    const k    = todayKey();
    const tots = sumLogs(logs);
    const snap = { date:k, mode, kcal: Math.round(tots.kcal),
      protein: Math.round(tots.protein * 10) / 10,
      carbs:   Math.round(tots.carbs   * 10) / 10,
      fat:     Math.round(tots.fat     * 10) / 10,
      water, training: trainingOverride ?? workouts.length > 0, logs:[...logs],
      targetKcal: Math.round(targets.kcal), targetProtein: Math.round(targets.protein),
      targetFat: Math.round(targets.fat),
      targetFatFloor: Math.round((Number(p.weight) || 80) * FAT_FLOOR_PER_KG),
      floored: !!(targets.safeMinApplied || targets.deficitFloorApplied || targets.bmrFloorApplied),
      // energy-safety/10 — the earn-to-eat bonus actually folded into TODAY's target, so
      // runCalibration can credit real training burn instead of reading it as a higher
      // metabolism (see runCalibration's avgBonus, app.jsx ~line 733).
      workoutBonus: Math.round(targets.bonus || 0) };
    const upd = [...hist.filter(d => d.date !== k), snap]
      .sort((a, b) => a.date.localeCompare(b.date));
    setHist(upd);
    ss("history", JSON.stringify(upd));
    if (authState === "premium" && authUser?.id)
      syncHistory(authUser.id, upd).catch(() => {});
  }, [logs, water, workouts, trainingOverride, mode, ready, prof, tdeeAdj, customKcal]); // eslint-disable-line

  // ── Cut cycling (energy Step 5; features/energy-safety/02) ──────
  // How much today weighs comes from the PRESCRIBED deficit depth. Whether it counts at
  // all comes from the declared mode + the weight-trend backstop — never from food logs,
  // because a patchy logger is exactly the user this protects.
  const todayK       = todayKey();
  const todayLoad    = dayCutLoad(targets.kcal, effectiveTDEE);
  const lossRate     = weeklyLossFrac(weighIns, todayK);
  const trendCutting = lossRate != null && lossRate >= TREND_CUT_RATE;
  const cuttingToday = (effectiveMode === "cut" && todayLoad > 0) || trendCutting;
  // A trend-detected cut still needs a weight. If the label says "Maintain" the
  // prescribed deficit is ~0, so fall back to the reference deficit rather than
  // accruing nothing — the scale is the evidence here, not the setting.
  const todayCutLoad = cuttingToday ? (todayLoad > 0 ? todayLoad : 1) : 0;

  // Catch up every day since the last accrual, so closing the app never stops the clock.
  // Idempotent by date — re-opening today cannot double-count.
  //
  // Waits for the startup cloud pull. The pull's profiles read is issued before this runs, so
  // when it landed afterwards it replaced the block just accrued with the cloud's copy from the
  // DAY BEFORE — on a break, every morning's rest day was undone and the bar sat at "ON A BREAK ·
  // STARTING TODAY". Accruing after the pull builds today on top of the cloud's state instead,
  // and syncs the result back up. Fixed 2026-10-12.
  //
  // The once-per-device rebuild of a break those bugs had reset runs here too, on the same
  // settled block and history, before today is added on top of it.
  useEffect(() => {
    if (!ready || !cloudSettled) return;
    let next = cutBlock;
    if (!breakRebuilt.current) {
      breakRebuilt.current = true;
      ss(BREAK_REBUILT_KEY, "1");
      next = rebuildBreakFromHistory(next, hist, weighIns);
    }
    next = accrueCutBlock(next, todayK, {
      cutting: cuttingToday, load: todayCutLoad,
      weight: weighIns.length ? weighIns[weighIns.length - 1].weight : (p.weight || null),
    });
    if (next === cutBlock) return;   // already accrued today, and nothing to rebuild
    setCutBlock(next);
    ss("cut_block", JSON.stringify(next));
    if (authState === "premium" && authUser?.id) syncCutBlock(authUser.id, next).catch(() => {});
  }, [ready, cloudSettled, cuttingToday, todayCutLoad, todayK]); // eslint-disable-line

  // Loss since this block opened, for BLOCK_LOSS_TRIGGER (5% of bodyweight).
  const blockNowAvg = weighRollingAvg(weighIns, dateKey(new Date(Date.now() + 86400000)), 7);
  const blockLossFrac = cutBlock.start && cutBlock.startWeight && blockNowAvg
    ? (cutBlock.startWeight - blockNowAvg) / cutBlock.startWeight
    : null;
  // Three weeks of scale, for the stall check. Same rolling averages, longer span.
  const stallRate = trendLossFrac(weighIns, todayK, STALL_WEEKS * 7);
  // Measured separately from the trigger: the check fires at three weeks, but the card should say
  // how long it has really been, which is often much longer.
  const stallSpanWeeks = stalledWeeks(weighIns, todayK);
  const cutPrompt = cutPromptFor({ block: cutBlock, profile: p, todayK,
    lossFrac: blockLossFrac, stallRate, stallSpanWeeks, cutting: cuttingToday });
  // The gauge, the guard and the one celebration card (file 03).
  const cutBar   = cutBarFor({ block: cutBlock, profile: p, todayK, cutting: cuttingToday,
    weightUp: lossRate != null && lossRate < 0 });
  const cutGuard = cutGuardFor({ block: cutBlock, profile: p, cutting: cuttingToday });
  const showRecharged = rechargedCardDue(cutBlock, todayK);
  // File 04: the scale went up over two weeks while eating below maintenance. The
  // calibration has already refused to act on it; this card is the explanation.
  const showGainWhileCutting = gainWhileCutting({ weighIns, todayK, cutting: cuttingToday, hist });

  const saveCutBlock = async next => {
    setCutBlock(next);
    await ss("cut_block", JSON.stringify(next));
    if (authState === "premium" && authUser?.id) syncCutBlock(authUser.id, next).catch(() => {});
  };
  const dismissCutNudge = () => saveCutBlock({ ...cutBlock, nudgeAt:  Date.now() });
  const snoozeCutPrompt = () => saveCutBlock({ ...cutBlock, snoozeAt: Date.now() });
  const dismissRecharged = () => saveCutBlock({ ...cutBlock, rechargedOn: null });
  // Starting a break is one tap and nothing more: it switches to Maintain, which IS the
  // break. There is no state to enter, so there is nothing here to fail at later — from
  // tomorrow the daily accrual drains the block instead of filling it, and the gauge is
  // the tracked feedback. The snoozes clear so the prompt goes quiet honestly.
  const startDietBreak = async () => {
    await handleSetMode("maintain");
    await saveCutBlock({ ...cutBlock, nudgeAt: null, snoozeAt: null });
    setNoteToast("Break started — eat at maintenance and recharge");
  };

  // ── UI v2: one guarded mode path (HANDOVER §7.6, D10) ──
  // Every v2 mode change (Today lamps, Settings › Body & goal, custom target, break sheet)
  // goes through requestMode. A guarded Cut opens the early-return sheet, rendered below,
  // whichever screen asked. v1 keeps its own Dashboard-local guard and is unchanged.
  const [modeGuardAsk, setModeGuardAsk] = useState(null);   // { mode, source } | null
  const requestMode = async (m, source = "today") => {
    if (m === "cut" && cutGuard) { setModeGuardAsk({ mode: m, source }); return false; }
    await handleSetMode(m);
    return true;
  };
  const confirmModeGuard = async () => {
    const ask = modeGuardAsk; setModeGuardAsk(null);
    if (ask) await handleSetMode(ask.mode);
  };
  // The same CSV v1 History's header button makes (csvRows owns the shape; features/body/02).
  const exportHistoryCSV = () => {
    const rows = csvRows(hist, weighIns, bodyMeasurements);
    const a = document.createElement("a");
    a.href = "data:text/csv;charset=utf-8," + encodeURIComponent(rows.map(r => r.join(",")).join("\n"));
    a.download = "fuel-log-" + todayKey() + ".csv";
    a.click();
  };
  const DashComp = UI_V2 ? TodayV2 : Dashboard;
  const HistComp = UI_V2 ? HistoryV2 : History;
  const ProfComp = UI_V2 ? SettingsV2 : ProfileScreen;

  const totals    = sumLogs(logs);
  const remaining = targets.kcal - totals.kcal;
  const copyStats = async () => {
    haptic();
    const ok = await copyText(statsText(totals, targets, new Date(), copyFoods ? logs : null));
    setNoteToast(ok ? "Stats copied to clipboard" : "Couldn't copy — your browser blocked the clipboard");
  };
  const streak    = calcStreak(hist);

  if (!ready) return (
    <div style={{ minHeight:"100vh", background:BG, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ color:A, fontSize:16, fontWeight:900, letterSpacing:"0.12em" }}>LOADING...</div>
    </div>
  );

  return (
    <div className={UI_V2 ? "ui-v2" : undefined} style={{ minHeight:"100vh", background: UI_V2 ? "var(--panel)" : BG, color: UI_V2 ? "var(--ink)" : "#fff",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>
      {UI_V2 && <V2Styles/>}
      <style>{`
        * { box-sizing: border-box; }
        input::placeholder, textarea::placeholder { color: var(--text-faint-2); }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
        select { background: var(--bg); color: var(--text-hi); }
        button { cursor: pointer; }
        button:disabled { cursor: not-allowed; }
        @keyframes blink_add { 0%{opacity:0.4;transform:scale(0.985)} 55%{opacity:1;transform:scale(1.015)} 100%{opacity:1;transform:scale(1)} }
        @keyframes chip_pop  { 0%{transform:scale(1)} 35%{transform:scale(1.32)} 100%{transform:scale(1)} }
        @keyframes chip_glow { 0%,100%{box-shadow:0 0 0 0 transparent;transform:scale(1)} 30%{box-shadow:0 0 14px 2px var(--accent);transform:scale(1.14)} 60%{box-shadow:0 0 8px 1px var(--accent);transform:scale(1)} }
      `}</style>

      {/* Dev harness — celebration test triggers; only with ?dev in the URL, never for real users */}
      {DEV && (
        <div style={{ position:"fixed", top:6, left:6, zIndex:2000, display:"flex", gap:4, flexWrap:"wrap", maxWidth:160 }}>
          {[
            ["pop", () => setStreakPop(3)],
            ["🥉", () => setBadgeToast({ b: BDGS[0], i: 0 })],
            ["🥈", () => setBadgeToast({ b: BDGS[1], i: 1 })],
            ["🥇", () => setNewBadge({ b: BDGS[0], i: 2 })],
            ["👑", () => setNewBadge({ b: BDGS[1], i: 5 })],
          ].map(([lbl, fn]) => (
            <button key={lbl} onClick={fn} style={{ fontSize:11, padding:"4px 7px", background:"var(--surface-2)",
              border:"1px solid var(--border)", borderRadius:6, color:"var(--text-mid)", opacity:0.85 }}>{lbl}</button>
          ))}
        </div>
      )}

      {/* Daily streak → quiet pip in the thumb zone (the header chip, often scrolled off, also increments) */}
      {streakPop != null && <StreakPip streak={streakPop} onDone={() => setStreakPop(null)} />}

      {/* Bronze/Silver badge → quiet toast (the paired 🏆 chip glow lives in the header) */}
      {badgeToast && <BadgeToast badge={badgeToast} onDone={() => setBadgeToast(null)} />}
      {noteToast  && <NoteToast text={noteToast} onDone={() => setNoteToast(null)} />}

      {/* UI v2: the early-return confirm, whichever screen asked (requestMode) */}
      {UI_V2 && modeGuardAsk && cutGuard && (
        <V2EarlyReturnSheet guard={cutGuard} tdeeAdj={tdeeAdj} block={cutBlock} profile={p} targets={targets} baseTDEE={baseTDEE}
          source={modeGuardAsk.source}
          onKeep={() => setModeGuardAsk(null)} onCut={confirmModeGuard}/>
      )}

      {/* Auth modals */}
      {premiumGate && !showSignIn && (
        <PremiumModal
          feature={premiumGate}
          onUpgrade={() => setShowSignIn(true)}
          onDismiss={() => setPremiumGate(null)}/>
      )}
      {showSignIn && (
        <SignInModal
          onSuccess={handleSignInSuccess}
          onCancel={() => { setShowSignIn(false); setPremiumGate(null); }}/>
      )}
      {showSignOut && (
        <SignOutModal
          userName={authUser?.name}
          onConfirm={handleSignOut}
          onCancel={() => setShowSignOut(false)}/>
      )}
      {showLapsed && (
        <LapsedModal removed={showLapsed === "removed"}
          onRenew={() => { setShowLapsed(false); setShowSignIn(true); }}
          onDismiss={() => setShowLapsed(false)}/>
      )}
      {needsConsent && authState === "premium" && (
        <ConsentModal onConsent={handleConsent} onSignOut={handleSignOut}/>
      )}

      {/* Gold tier and above → full fanfare overlay (auto-dismisses ~2.5s, number counts up) */}
      {newBadge && <BadgeFanfare badge={newBadge} onDone={() => setNewBadge(null)} />}

      {view === "dashboard"    && <DashComp requestMode={requestMode} cutBlock={cutBlock} meals={meals} setMeals={saveMeals} onForget={forgetMeal} openHistory={r => { setHistoryRange(r || "30D"); setView("history"); }}
          onAddLog={addLog} pastDays={[...hist.filter(d => d.date !== todayKey()), { date: todayKey(), logs }]}
          autoKcal={calcTargets(p, MODES[mode] ? mode : "cut", smoothedBonus, tdeeAdj, todayWorkoutKcal).kcal} onOpenAccount={() => setView("account")}
          logs={logs} totals={totals} targets={targets} remaining={remaining} hist={hist} onCopyStats={copyStats}
          copyFoods={copyFoods} onToggleCopyFoods={on => { setCopyFoods(on); setCopyFoodsPref(on); }}
          water={water} setWater={saveWater}
          mode={effectiveMode} setMode={handleSetMode} setView={setView} removeLog={removeLog} updateLog={updateLog} addToQA={addToQA}
          hasProfile={!!prof} streak={streak} streakPop={streakPop != null} badgeGlow={badgeGlow} prof={prof}
          weighIns={weighIns} onWeighIn={onWeighIn} tdeeAdj={tdeeAdj} baseTDEE={baseTDEE} tdeeFloor={tdeeFloor}
          correctionHeld={correctionHeld}
          showWeighNudge={showWeighNudge} onNudgeDismiss={dismissWeighNudge} onNudgeMute={muteWeighNudge}
          bodyMeasurements={bodyMeasurements} onMeasurement={onMeasurement}
          measurementNote={measurementNote} onSaveMeasurementNote={saveMeasurementNote}
          showMeasurementNudge={showMeasurementNudge} onMeasurementNudgeDismiss={dismissMeasurementNudge}
          coachKey={coachKey}
          cutPrompt={cutPrompt} onCutNudgeDismiss={dismissCutNudge} onCutPromptSnooze={snoozeCutPrompt}
          onStartDietBreak={startDietBreak}
          cutBar={cutBar} cutGuard={cutGuard}
          showRecharged={showRecharged} onDismissRecharged={dismissRecharged}
          showGainWhileCutting={showGainWhileCutting}
          workouts={workouts} onAddWorkout={addWorkout} onRemoveWorkout={removeWorkout}
          customKcal={customKcal} onSetCustomKcal={saveCustomKcal} isCustomMode={customKcal != null}
          aggressiveCutAcked={aggressiveCutAcked} onAckAggressiveCut={handleAckAggressiveCut}
          authState={authState} authUser={authUser}
          onPremiumGate={feature => setPremiumGate(feature)}
          onSignOut={() => setShowSignOut(true)}
          isOnline={isOnline} syncMsg={syncMsg}/>}
      {view === "profile"      && <ProfComp requestMode={requestMode} storedMode={mode} mode={effectiveMode} customKcal={customKcal} onSetCustomKcal={saveCustomKcal}
          targets={targets} baseTDEE={baseTDEE} authState={authState} authUser={authUser} consentInfo={consentInfo}
          onExport={handleExport} onExportCSV={exportHistoryCSV} onSignOut={() => setShowSignOut(true)} onDelete={handleDeleteAccount}
          onSignIn={() => setShowSignIn(true)} onOpenAccount={() => setView("account")}
          profile={prof || DEF_PROFILE} onSave={saveProf} onBack={() => setView("dashboard")} tdeeAdj={tdeeAdj} weighIns={weighIns} aggressiveCutAcked={aggressiveCutAcked} onResetAdjustment={resetTdeeAdj}
          bodyMeasurements={bodyMeasurements} onMeasurement={onMeasurement}
          measurementNote={measurementNote} onSaveMeasurementNote={saveMeasurementNote}
          muteMeasurements={muteMeasurements} onToggleMuteMeasurements={toggleMuteMeasurements}/>}
      {view === "ai"           && <AILog           onAdd={addLog} onBack={() => setView("dashboard")}
                                      pastDays={[...hist.filter(d => d.date !== todayKey()), { date: todayKey(), logs }]}
                                      meals={meals}/>}
      {view === "quick"        && <QuickAdd        onAdd={addLog} onBack={() => setView("dashboard")} meals={meals} setMeals={saveMeals} onForget={forgetMeal} isPremium={authState === "premium"} onPremiumGate={feature => setPremiumGate(feature)}/>}
      {view === "history"      && <ErrorBoundary><HistComp initialRange={historyRange} setView={setView} goToday={() => setView("dashboard")}
          history={hist} onBack={() => setView("dashboard")} onUpdateDay={updateDay} weighIns={weighIns} bodyMeasurements={bodyMeasurements} sex={p.sex} profile={p} tdeeAdj={tdeeAdj} meals={meals} setMeals={saveMeals} onForget={forgetMeal} isPremium={authState === "premium"} onPremiumGate={feature => setPremiumGate(feature)}/></ErrorBoundary>}
      {view === "achievements" && (UI_V2
          ? <AchievementsV2 earnedBdgs={earnedBdgs} hist={hist} onBack={() => setView("dashboard")}/>
          : <Achievements    earnedBdgs={earnedBdgs} onBack={() => setView("dashboard")}/>)}
      {view === "account"      && <AccountScreen    user={authUser} consentInfo={consentInfo}
          onBack={() => setView("dashboard")} onExport={handleExport}
          onSignOut={() => setShowSignOut(true)} onDelete={handleDeleteAccount}/>}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
