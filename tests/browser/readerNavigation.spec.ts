import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 860 }, reducedMotion: "reduce" });

for (const pinned of [false, true]) {
  test(`the ${pinned ? "pinned" : "unpinned"} directory previews keyboard seeks before jumping`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("textbox", { name: "搜索书名" }).fill("深度工作");
    await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: "阅读示例" }).click();
    await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: "目录" }).click();
    if (pinned) await page.getByRole("button", { name: "固定目录", exact: true }).click();

    const slider = page.getByRole("slider", { name: "阅读进度刻度" });
    const start = await slider.inputValue();
    const chapter = page.locator(".reader-toolbar-book");
    const original = await chapter.innerText();
    const goToLast = start !== "3";
    await slider.press(goToLast ? "Home" : "End");
    await slider.press(goToLast ? "ArrowRight" : "ArrowLeft");
    await slider.press(goToLast ? "End" : "Home");
    await expect(slider).toBeFocused();
    await expect(slider).toHaveAttribute("aria-valuetext", goToLast ? "正文片段 4" : "正文片段 1");
    expect(await chapter.innerText()).toBe(original);

    const commit = page.getByRole("button", { name: /跳至此处/ });
    await expect(commit).toBeVisible();
    if (pinned) {
      await slider.press("Tab");
      await expect(commit).toBeFocused();
      await commit.press("Enter");
      await expect(slider).toBeFocused();
    } else {
      await slider.press("Enter");
      await expect(slider).toBeHidden();
    }
    await expect(chapter).toContainText(goToLast ? "写在最后" : "栖页试读");
  });
}
