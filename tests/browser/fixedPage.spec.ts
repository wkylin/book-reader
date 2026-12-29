import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });

test("a zoomed comic can turn pages by touch in focus mode", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("云端邮局");
  const selection = page.getByRole("region", { name: "当前选中的书" });
  await expect(selection.getByRole("heading", { name: "云端邮局" })).toBeVisible();
  await selection.getByRole("button", { name: /^(阅读示例|阅读)$/ }).tap();

  await page.getByRole("button", { name: "设置", exact: true }).tap();
  await page.getByRole("slider", { name: "缩放比例" }).press("ArrowRight");
  await expect(page.getByRole("slider", { name: "缩放比例" })).toHaveAttribute("aria-valuetext", "125%");
  await page.getByRole("switch", { name: "隐藏阅读工具栏" }).tap();
  await page.getByRole("button", { name: "关闭面板" }).tap();
  await expect(page.getByRole("button", { name: "退出专注阅读" })).toBeVisible();
  const counter = page.locator('.reading-book [aria-live="polite"][aria-atomic="true"]');
  const next = page.getByRole("button", { name: "下一页", exact: true });
  for (const number of [2, 3, 4]) {
    await next.tap();
    await expect(counter).toHaveText(new RegExp("^" + number + "\\s*/\\s*6$"));
  }
});
