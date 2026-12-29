import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 860 }, reducedMotion: "reduce" });

async function openSample(page: Page, title: string) {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill(title);
  await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: "阅读示例" }).click();
  return page.locator('.reading-book [aria-live="polite"][aria-atomic="true"]');
}

async function expectAtCorner(ribbon: Locator, paper: Locator, side: "left" | "right") {
  await expect(ribbon).toBeVisible();
  await expect.poll(async () => {
    const tab = await ribbon.boundingBox();
    const sheet = await paper.boundingBox();
    if (!tab || !sheet) return false;
    const centerX = tab.x + tab.width / 2;
    const fromEdge = side === "left" ? centerX - sheet.x : sheet.x + sheet.width - centerX;
    return fromEdge >= 0 && fromEdge < sheet.width / 3 && Math.abs(tab.y - sheet.y) < 16;
  }).toBe(true);
}

test("the page ribbons disappear on printed end pages and the closed 3D cover", async ({ page }) => {
  const counter = await openSample(page, "活着");
  const ribbons = page.locator(".reader-page-ribbon:visible");
  const coverScene = page.locator(".reading-book [data-book-mesh]");
  await expect(counter).toHaveText("1–2 / 4");
  await expect(ribbons).toHaveCount(2);
  const rightPage = page.locator('.reader-page-ribbon[data-side="right"]:visible');
  await rightPage.click();
  await expect(rightPage).toHaveAttribute("aria-pressed", "true");
  await expect(coverScene).toHaveCount(0);
  const next = page.getByRole("button", { name: "下一页", exact: true });
  await next.click();
  await expect(counter).toHaveText("3–4 / 4");
  await next.click();
  await expect(counter).toHaveText(/后记.*版本记录/);
  await expect(ribbons).toHaveCount(0);
  await next.click();
  await expect(counter).toHaveText(/后环衬.*封底内页/);
  await expect(ribbons).toHaveCount(0);

  // The last printed spread turns into the 3D case by tapping its outside edge.
  const endpaper = page.locator('.bookFlipStage [data-book-matter="back-inside-cover"]:visible');
  const sheet = endpaper.locator('xpath=ancestor::*[contains(@class,"bookFlipContent")]');
  const box = await sheet.boundingBox();
  if (!box) throw new Error("The back inside cover must have a printed surface");
  await sheet.click({ position: { x: box.width - 3, y: box.height / 2 } });
  await expect(page.locator(".reading-book")).toHaveAttribute("data-book-view", "back");
  await expect(page.getByRole("button", { name: "书脊", exact: true })).toBeVisible();
  await expect(coverScene).toBeVisible();
  await expect(ribbons).toHaveCount(0);
  await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: /^书签/ }).click();
  const saved = page.getByRole("tabpanel", { name: "书签" }).getByRole("button", { name: /^跳转到/ });
  await expect(saved).toBeVisible();
  await expect(page.getByRole("button", { name: /^(夹书签|已夹签)$/ })).toHaveCount(0);
  await saved.click();
  await expect(page.locator(".reading-book")).toHaveAttribute("data-book-view", "pages");
  await expect(counter).toHaveText("1–2 / 4");
  await expect(rightPage).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => page.locator(".reader-book-viewport").evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
});

test("each facing page retains its own bookmark when switching to a single page", async ({ page }) => {
  const counter = await openSample(page, "云端邮局");
  await expect(counter).toHaveText("1–2 / 6");
  const paper = (src: string) => page.locator(`.bookFlipStage .bookFlipContent:has(img[src*="${src}"]):visible`);
  const left = page.locator('.reader-page-ribbon[data-side="left"]:visible');
  const right = page.locator('.reader-page-ribbon[data-side="right"]:visible');
  await expectAtCorner(left, paper("cloud-post-01"), "left");
  await expectAtCorner(right, paper("cloud-post-02"), "right");
  await right.click();
  await expect(right).toHaveAttribute("aria-pressed", "true");
  await expect(left).toHaveAttribute("aria-pressed", "false");
  await left.press("Space");
  await expect(left).toHaveAttribute("aria-pressed", "true");
  await left.press("Space");
  await expect(left).toHaveAttribute("aria-pressed", "false");
  await expect(right).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await expect(counter).toHaveText("3–4 / 6");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(counter).toHaveText(/^\d+ \/ 6$/);
  const collection = page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: /^书签/ });
  await collection.click();
  const entries = page.getByRole("tabpanel", { name: "书签" });
  await expect(entries.getByRole("button", { name: /^跳转到/ })).toHaveCount(1);
  await expect(entries).toContainText("第 2 页");
  await entries.getByRole("button", { name: /^跳转到/ }).click();
  await expect(counter).toHaveText("2 / 6");
  const saved = page.getByRole("button", { name: "取下当前书签", exact: true });
  await expectAtCorner(saved, paper("cloud-post-02"), "right");
  await saved.click();
  await expect(page.getByRole("button", { name: "在当前位置夹书签", exact: true })).toHaveAttribute("aria-pressed", "false");
  await collection.click();
  await expect(entries.getByRole("button", { name: /^跳转到/ })).toHaveCount(0);
});
