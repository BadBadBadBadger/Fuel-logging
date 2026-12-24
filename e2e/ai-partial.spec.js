// A meal reply that won't parse whole still logs the foods that came through, with a plain note.
//
// The founder's report (2026-12-24): a 13-food typed list failed whole with "Estimation failed:
// Expected ',' or ']' after array element in JSON at position 5009". salvageItems now keeps every
// complete item; the note says whether the answer was cut off or partly unreadable.
// Nothing leaves the machine: a fake session token and the worker route fulfilled locally.

const { test, expect } = require("@playwright/test");
const { open } = require("./harness");

const AI_ENDPOINT = "https://fuellog.adriandavidrichards.workers.dev";
const item = (name, kcal) => ({ name, kcal, protein: 5, carbs: 10, fat: 2, confidence: 85, ask: null, reasoning: "e2e" });

async function analyse(page, text, stop) {
  await open(page, { premium: true });
  await page.route(AI_ENDPOINT, route => route.fulfill({ status: 200, contentType: "application/json",
    body: JSON.stringify({ stop_reason: stop, content: [{ text }] }) }));
  await page.evaluate(() => {
    window.supabaseClient = {
      auth: { getSession: async () => ({ data: { session: { access_token: "e2e-fake-token" } } }) },
    };
  });
  await page.getByRole("button", { name: /AI LOG/ }).click();
  await page.getByRole("textbox").first().fill("whey, cottage cheese, orange and lots more");
  await page.getByRole("button", { name: /ANALYSE MEAL/ }).click();
}

test("an answer cut off at the limit keeps the complete foods and says to log the rest", async ({ page }) => {
  const whole = JSON.stringify({ items: [item("Whey double scoop", 240), item("Cottage cheese 300g", 216), item("Navel orange", 70)] });
  await analyse(page, whole.slice(0, whole.indexOf("Navel") + 8), "max_tokens");
  await expect(page.getByText("Cottage cheese 300g").first()).toBeVisible();
  await expect(page.getByText(/Estimation failed/)).toHaveCount(0);
  await expect(page.getByTestId("ai-partial-note")).toHaveText(/Only the first 2 foods fitted/);
});

test("one unreadable item doesn't sink the rest", async ({ page }) => {
  const whole = JSON.stringify({ items: [item("Whey double scoop", 240), item("Tangerine", 35)] }).replace("},{", "}\n{");
  await analyse(page, whole, "end_turn");
  await expect(page.getByText("Tangerine").first()).toBeVisible();
  await expect(page.getByTestId("ai-partial-note")).toHaveText(/couldn't be read, so 2 foods came through/);
});
