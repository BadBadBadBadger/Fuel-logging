// A long typed list must not time out at 30 s, and a slow answer must say it's still working.
//
// The founder's report (2026-12-24): a dozen foods typed into AI LOG (whey, cottage cheese, a curry,
// stollen, Turkish delight, fruit, crisps, biscuits, stout, spirits) failed with "AI request timed
// out". The model needs ~30–40 s to write that many rows; the app gave up at 30. Typed entries now
// wait 60 s (AI_TEXT_TIMEOUT_MS), ask for up to 4,000 tokens, and after 15 s (AI_SLOW_MS) the
// button reads STILL WORKING with a one-line note under it.
//
// The clock is Playwright's fake one, so the test runs in a moment rather than half a minute.
// Nothing leaves the machine: a fake session token and the worker route held open locally.

const { test, expect } = require("@playwright/test");
const { open } = require("./harness");

const AI_ENDPOINT = "https://fuellog.adriandavidrichards.workers.dev";
const ITEM = { name: "300g fat-free cottage cheese", kcal: 216, protein: 36, carbs: 12, fat: 1.5,
  confidence: 85, ask: null, reasoning: "e2e fixture" };

test("a slow typed list says it is still working and is not cut off at 30 s", async ({ page }) => {
  await page.clock.install();
  await open(page, { premium: true });
  let release, sent = "";
  await page.route(AI_ENDPOINT, async route => {
    sent = route.request().postData() || "";
    await new Promise(r => { release = r; });
    await route.fulfill({ status: 200, contentType: "application/json",
      body: JSON.stringify({ content: [{ text: JSON.stringify({ items: [ITEM] }) }] }) }).catch(() => {});
  });
  await page.evaluate(() => {
    window.supabaseClient = {
      auth: { getSession: async () => ({ data: { session: { access_token: "e2e-fake-token" } } }) },
    };
  });
  await page.getByRole("button", { name: /AI LOG/ }).click();
  await page.getByRole("textbox").first().fill("300g fat free cottage cheese, a long list of other things");
  await page.getByRole("button", { name: /ANALYSE MEAL/ }).click();
  await expect(page.getByRole("button", { name: /ANALYSING/ })).toBeVisible();
  await expect(page.getByTestId("ai-slow-note")).toHaveCount(0);

  await page.clock.fastForward(16_000);
  await expect(page.getByRole("button", { name: /STILL WORKING/ })).toBeVisible();
  await expect(page.getByTestId("ai-slow-note")).toHaveText("Long lists can take up to a minute.");
  expect(JSON.parse(sent).max_tokens).toBe(4000);

  // Past the old 30 s limit: still waiting, no timeout error.
  await page.clock.fastForward(20_000);
  await expect(page.getByText(/timed out/i)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /STILL WORKING/ })).toBeVisible();

  release();
  await expect(page.getByText("300g fat-free cottage cheese").first()).toBeVisible();
  await expect(page.getByTestId("ai-slow-note")).toHaveCount(0);
});
