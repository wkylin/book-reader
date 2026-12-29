import { expect, test, type Page } from "@playwright/test";

const paper = '[data-interactive-book-viewport][data-book-open="true"]';

async function readSample(page: Page, title: string) {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill(title);
  const selection = page.getByRole("region", { name: "当前选中的书" });
  await expect(selection.getByRole("heading")).toHaveText(title);
  await selection.getByRole("button", { name: /^(阅读示例|阅读)$/ }).click();
  await expect(page.locator('.book-journey[data-phase="reading"]')).toBeVisible();
}

const desktop = { width: 1512, height: 800 };
const phone = { width: 390, height: 844 };

for (const [device, viewport] of Object.entries({ desktop, phone })) {
  test.describe(device, () => {
    test.use({ viewport, isMobile: device === "phone", hasTouch: device === "phone", reducedMotion: "reduce" });

    test("the fitted pages and navigation stay together without a blank scroll range", async ({ page }) => {
      await readSample(page, "月亮与六便士");
      const next = page.getByRole("button", { name: "下一页", exact: true });
      const spread = page.locator(paper);
      async function expectFittedSpread() {
        await expect(spread).toBeInViewport({ ratio: 0.99 });
        await expect(next).toBeInViewport({ ratio: 1 });
        for (const container of ["html", ".reader-stage", ".reader-book-viewport"]) {
          const dimensions = await page.locator(container).evaluate((element) => {
            element.scrollTop = element.scrollHeight;
            return {
              scrollHeight: element.scrollHeight,
              clientHeight: element.clientHeight,
              bottomScrollTop: element.scrollTop,
            };
          });
          expect(dimensions.scrollHeight - dimensions.clientHeight, container).toBeLessThanOrEqual(1);
          expect(dimensions.bottomScrollTop, container).toBeLessThanOrEqual(1);
        }
        await expect(spread).toBeInViewport({ ratio: 0.99 });
        await expect(next).toBeInViewport({ ratio: 1 });
      }
      await expectFittedSpread();
      const counter = page.locator('.reading-book [aria-live="polite"][aria-atomic="true"]');
      const initialPage = await counter.innerText();
      await next.click();
      await expect(counter).not.toHaveText(initialPage);
      await expectFittedSpread();
    });
  });
}

test.describe("zoomed comic", () => {
  test.use({ viewport: phone, isMobile: true, hasTouch: true, reducedMotion: "reduce" });

  test("the enlarged page can still be panned to its bottom right corner", async ({ page }) => {
    await readSample(page, "云端邮局");
    await page.getByRole("button", { name: "设置", exact: true }).click();
    await page.getByRole("slider", { name: "缩放比例" }).press("End");
    await page.getByRole("button", { name: "关闭面板" }).click();
    const viewport = page.locator(".reader-book-viewport");
    const spread = page.locator(paper);
    await expect.poll(async () => (await spread.boundingBox())?.height ?? 0).toBeGreaterThan(phone.height);
    // Wheel input exercises the scroll owner used by the reader. Clipping everything
    // would also remove the empty range, but leave the enlarged artwork unreachable.
    await page.mouse.move(phone.width / 2, phone.height / 2);
    await page.mouse.wheel(4000, 4000);
    await expect.poll(() => viewport.evaluate((element) =>
      element.scrollLeft > 0 && element.scrollTop > 0 &&
      element.scrollHeight - element.clientHeight - element.scrollTop <= 1 &&
      element.scrollWidth - element.clientWidth - element.scrollLeft <= 1,
    )).toBe(true);
    const visible = await viewport.boundingBox();
    const art = await spread.boundingBox();
    expect(visible).not.toBeNull();
    expect(art).not.toBeNull();
    const bottom = art!.y + art!.height;
    const right = art!.x + art!.width;
    expect(bottom).toBeGreaterThan(visible!.y);
    expect(bottom).toBeLessThanOrEqual(visible!.y + visible!.height + 1);
    expect(right).toBeGreaterThan(visible!.x);
    expect(right).toBeLessThanOrEqual(visible!.x + visible!.width + 1);
  });
});
