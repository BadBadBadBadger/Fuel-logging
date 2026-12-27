// Premium taken away on the server (voucher revoked) reaches the phone (v127).
//
// auth_state lives on the phone, so before v127 a revoked user kept looking like Premium for ever.
// Now the app checks when it opens. It must never lock anyone out by mistake, and must never lose
// what they log in between.

const { test, expect } = require("@playwright/test");
const { seed, PROFILE, installFakeCloud } = require("./harness");

const UID = "u1";
const TODAY = "2026-12-27";
const USER = { id: UID, name: "T", email: "t@example.com", picture: "", subExpiry: null, since: 0 };
const food = (id, name) => ({ id, name, kcal: 400, protein: 20, carbs: 50, fat: 9, conf: 100, elements: null, time: "08:00" });
const NOTICE = "Your Premium access has ended";

async function start(page, { status = "active", session = true, worker = 403, sessionError = false } = {}) {
  await installFakeCloud(page, {
    profiles: [{ id: UID, weight: PROFILE.weight, height: PROFILE.height, body_fat: PROFILE.bodyFat, sex: PROFILE.sex }],
    history_snapshots: [{ user_id: UID, date: TODAY, mode: "cut", kcal: 400, protein: 20, carbs: 50, fat: 9, training: false, water: 0 }],
    food_logs: [{ user_id: UID, date: TODAY, entry_id: 1, name: "Test porridge", kcal: 400, protein: 20, carbs: 50, fat: 9, conf: 100, time: "08:00" }],
    entitlements: status ? [{ user_id: UID, tier: "premium", status }] : [],
  });
  await page.addInitScript(({ uid, session, sessionError }) => {
    window.supabaseClient.auth.getSession = async () => ({
      data: { session: session ? { access_token: "tok", user: { id: uid } } : null },
      error: sessionError ? { message: "network" } : null });
  }, { uid: UID, session, sessionError });
  const calls = [];
  await page.route("**/*.workers.dev/**", route => {
    calls.push(route.request().postDataJSON());
    return worker === "down" ? route.abort() : route.fulfill({ status: worker, json: { error: "x" } });
  });
  await page.clock.setFixedTime(new Date(TODAY + "T12:00:00"));
  await seed(page, { profile: PROFILE, premium: USER, logs: [food(1, "Test porridge")], extra: { qa_revive_v68: "1" } });
  await page.goto("/preview.html?ui=v2");
  await expect(page.getByTestId("v2-log-food")).toBeVisible({ timeout: 15_000 });
  return calls;
}
const authState = page => page.evaluate(() => localStorage.getItem("auth_state"));

for (const [name, opts] of [
  ["revoked", { status: "inactive" }],
  ["never had the server record", { status: null }],
  ["signed out of the server", { session: false }],
]) {
  test(`${name}: put out of Premium, told why, food kept`, async ({ page }) => {
    await start(page, opts);
    await expect(page.getByText(NOTICE)).toBeVisible();
    await expect(page.getByText("still work. Sign in and enter the new access code")).toBeVisible();
    expect(await authState(page)).toBe("anonymous");
    await page.getByText("Continue for Free").click();
    await expect(page.getByTestId("v2-log-food-lock")).toBeVisible();
    await expect(page.getByText("Test porridge")).toBeVisible();
  });
}

for (const [name, opts, asked] of [
  ["active access", { status: "active" }, 0],
  ["the Worker still allows them", { status: null, worker: 400 }, 1],
  ["the Worker can't be reached", { status: "inactive", worker: "down" }, 1],
  ["the sign-in check failed", { session: false, sessionError: true }, 0],
]) {
  test(`${name}: stays Premium`, async ({ page }) => {
    const calls = await start(page, opts);
    await page.waitForTimeout(2500);
    await expect(page.getByText(NOTICE)).toHaveCount(0);
    expect(await authState(page)).toBe("premium");
    expect(calls).toEqual(Array(asked).fill({ messages: [] }));
  });
}

test("food logged after losing Premium survives getting it back", async ({ page }) => {
  await start(page, { status: "inactive" });
  await page.getByText("Continue for Free").click();
  await page.getByTestId("v2-quick-add").click();
  await page.getByText("Chicken breast (150g)").first().click();
  await page.waitForTimeout(700);
  await page.evaluate(uid => migrateLocalToSupabase(uid).then(() => pullFromSupabase(uid)), UID);
  const { cloud, local, flag } = await page.evaluate(d => ({
    cloud: JSON.parse(sessionStorage.getItem("__fake_cloud")).food_logs.map(r => r.name),
    local: JSON.parse(localStorage.getItem("logs__" + d)).map(r => r.name),
    flag: localStorage.getItem("access_removed__u1"),
  }), TODAY);
  expect(cloud).toContain("Chicken breast (150g)");
  expect(local).toEqual(expect.arrayContaining(["Test porridge", "Chicken breast (150g)"]));
  expect(flag).toBeNull();
});

test("reopening the app later checks again", async ({ page }) => {
  await start(page, { status: "active" });
  await page.waitForTimeout(2000);
  await page.evaluate(() => {
    const d = JSON.parse(sessionStorage.getItem("__fake_cloud"));
    d.entitlements[0].status = "inactive";
    sessionStorage.setItem("__fake_cloud", JSON.stringify(d));
  });
  await page.clock.setFixedTime(new Date(TODAY + "T12:11:00"));
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByText(NOTICE)).toBeVisible();
});
