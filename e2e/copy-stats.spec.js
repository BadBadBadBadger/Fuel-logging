// Copy stats (v120, owner 2026-12-03): one tap on Today copies calories and macros to the clipboard.
const { test, expect } = require("@playwright/test");
const { seed, PROFILE } = require("./harness");

test.use({ permissions: ["clipboard-read", "clipboard-write"] });

const logs = [
  { id: 1, name: "Porridge", kcal: 412.4, protein: 21.6, carbs: 60.2, fat: 9.4 },
  { id: 2, name: "Chicken wrap", kcal: 1100, protein: 70, carbs: 90, fat: 40 },
];

for (const ui of ["v2", "v1"]) {
  test(`${ui}: Copy stats puts today's calories and macros on the clipboard`, async ({ page }) => {
    await seed(page, { profile: PROFILE, logs });
    await page.goto(`/preview.html?ui=${ui}`);
    await page.getByTestId(ui === "v2" ? "v2-copy-stats" : "copy-stats").click();
    await expect(page.getByText("Stats copied to clipboard")).toBeVisible();

    const text = await page.evaluate(() => navigator.clipboard.readText());
    const lines = text.split("\n");
    expect(lines[0]).toMatch(/^Fuel Log · /);
    expect(lines[1]).toMatch(/^Calories: 1,512 \/ [\d,]+ kcal$/);
    expect(lines[2]).toMatch(/^Protein: 92 \/ \d+ g$/);
    expect(lines[3]).toMatch(/^Carbs: 150 \/ \d+ g$/);
    expect(lines[4]).toMatch(/^Fat: 49 \/ \d+ g$/);
  });
}
