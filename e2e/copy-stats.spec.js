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

for (const ui of ["v2", "v1"]) {
  test(`${ui}: Include foods adds each food row, and the tick survives a reload`, async ({ page }) => {
    const pre = ui === "v2" ? "v2-" : "";
    await seed(page, { profile: PROFILE, logs });
    await page.goto(`/preview.html?ui=${ui}`);
    const box = page.getByTestId(`${pre}copy-foods`);
    await expect(box).not.toBeChecked();
    await box.check();

    await page.reload();
    await expect(page.getByTestId(`${pre}copy-foods`)).toBeChecked();
    await page.getByTestId(`${pre}copy-stats`).click();
    const lines = (await page.evaluate(() => navigator.clipboard.readText())).split("\n");
    expect(lines.slice(5)).toEqual([
      "",
      "Foods:",
      "- Porridge — 412 kcal · P 22 · C 60 · F 9",
      "- Chicken wrap — 1,100 kcal · P 70 · C 90 · F 40",
    ]);

    // Untick → back to totals only, and that is remembered too
    await page.getByTestId(`${pre}copy-foods`).uncheck();
    await page.reload();
    await expect(page.getByTestId(`${pre}copy-foods`)).not.toBeChecked();
    await page.getByTestId(`${pre}copy-stats`).click();
    expect((await page.evaluate(() => navigator.clipboard.readText())).split("\n")).toHaveLength(5);
  });
}
