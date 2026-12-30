import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });

test("adjusting type keeps the current text visible above the mobile settings sheet", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("月亮与六便士");
  await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: "阅读示例" }).tap();
  await expect(page.locator('.book-journey[data-phase="reading"]')).toBeVisible();

  const paragraph = page.locator(".bookFlipStage .book-text-page p:visible").first();
  const beforeText = await paragraph.innerText();
  await page.getByRole("button", { name: "设置", exact: true }).tap();
  const sheet = page.getByRole("dialog", { name: "阅读设置" });
  const font = sheet.getByRole("slider", { name: "字号", exact: true });
  await expect(font).toBeInViewport({ ratio: 1 });
  await expect(sheet.getByRole("slider", { name: "行间距", exact: true })).toBeInViewport({ ratio: 1 });
  await font.press("ArrowRight");
  await expect(paragraph).toHaveCSS("font-size", await font.getAttribute("aria-valuetext") ?? "");
  await expect(paragraph).toHaveText(beforeText);
  const textBounds = await paragraph.boundingBox();
  expect(textBounds!.y + textBounds!.height).toBeLessThan((await sheet.boundingBox())!.y);

  const tilt = sheet.getByRole("slider", { name: "书本倾角" });
  await expect(tilt).toBeHidden();
  await sheet.getByText("装帧与翻页", { exact: true }).tap();
  await expect(tilt).toBeVisible();
});
