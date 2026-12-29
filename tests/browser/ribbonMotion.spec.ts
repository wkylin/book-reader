import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 860 } });

test("page ribbons stay visible through corner curls and page turns", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("活着");
  await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: "阅读示例" }).click();
  const counter = page.locator('.reading-book [aria-live="polite"][aria-atomic="true"]');
  await expect(counter).toHaveText("1–2 / 4");
  const visibleRibbons = () => page.locator(".reader-page-ribbon").evaluateAll((elements) =>
    elements.filter((element) => getComputedStyle(element).display !== "none").length);
  await expect.poll(visibleRibbons).toBe(2);

  const stage = page.locator(".bookFlipStage");
  const box = await stage.boundingBox();
  if (!box) throw new Error("flip stage missing");
  await page.mouse.move(box.x + box.width - 8, box.y + box.height - 8);
  await expect(page.locator("[data-book-animating]")).toHaveCount(1);
  expect(await visibleRibbons()).toBeGreaterThanOrEqual(2);

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator("[data-book-animating]")).toHaveCount(0);
  await expect.poll(visibleRibbons).toBe(2);

  await page.evaluate(() => {
    const store = window as typeof window & { __ribbonMinimum?: number };
    store.__ribbonMinimum = Infinity;
    const sample = () => {
      if (document.querySelector("[data-book-animating]")) {
        const visible = [...document.querySelectorAll(".bookFlipStage .reader-page-ribbon")]
          .filter((element) => getComputedStyle(element).display !== "none").length;
        store.__ribbonMinimum = Math.min(store.__ribbonMinimum ?? Infinity, visible);
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await expect(counter).toHaveText("3–4 / 4");
  const minimum = await page.evaluate(() => (window as typeof window & { __ribbonMinimum?: number }).__ribbonMinimum);
  expect(minimum).toBeGreaterThanOrEqual(2);
  await expect.poll(visibleRibbons).toBe(2);
});
