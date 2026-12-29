import { expect, test } from "@playwright/test";

test("the shelf leaves room for a preview without stretching on a large screen", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const shelf = page.locator(".shelf-showcase");
  const shelfHeight = () => shelf.evaluate(element => element.getBoundingClientRect().height);
  const detail = page.getByRole("region", { name: "当前选中的书" });
  await page.getByRole("button", { name: "查看 月亮与六便士", exact: true }).click();
  await expect(detail.getByRole("heading")).toHaveText("月亮与六便士");
  const cover = shelf.locator(".shelf-book.is-active .shelf-book-cover");
  await expect(cover).toBeInViewport({ ratio: 0.99 });
  const largeHeight = await shelfHeight();
  expect(largeHeight).toBeLessThanOrEqual(376);
  await expect.poll(() => cover.evaluate(el => {
    const frame = el.closest(".shelf-showcase")!.getBoundingClientRect();
    const headroom = el.getBoundingClientRect().top - frame.top;
    return headroom > 0 && headroom < 80;
  }), { message: "the selected cover settles close to the top of its shelf" }).toBe(true);

  await detail.getByRole("button", { name: "预览", exact: true }).click();
  await expect(page.getByRole("group", { name: "《月亮与六便士》预览" })).toBeInViewport({ ratio: 0.99 });
  expect(await shelfHeight()).toBeCloseTo(largeHeight, 0);
  const query = page.getByRole("textbox", { name: "搜索书名" });
  await query.fill("一本不存在的书");
  await expect(shelf.getByRole("heading", { name: "没有找到这本书" })).toBeVisible();
  expect(await shelfHeight()).toBeCloseTo(largeHeight, 0);

  await query.fill("");
  await page.setViewportSize({ width: 1280, height: 600 });
  await expect.poll(shelfHeight).toBeLessThan(largeHeight);
  await expect(cover).toBeInViewport({ ratio: 0.99 });
  await expect(detail.getByRole("button", { name: "阅读示例" })).toBeInViewport({ ratio: 1 });
});

test("cancelled imports cannot add a book or close a subsequent import dialog", async ({ page }) => {
  await page.addInitScript(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      if (this.name === "cancelled.txt") {
        await new Promise<void>((resolve) => {
          document.documentElement.dataset.fileRead = "pending";
          window.addEventListener("release-file-read", () => resolve(), { once: true });
        });
      }
      return read.call(this);
    };
  });
  await page.goto("/");
  const open = page.getByRole("button", { name: "导入书籍", exact: true });
  const dialog = page.getByRole("dialog", { name: "导入书籍" });
  await open.click();
  await expect(dialog.getByRole("button", { name: "关闭" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "取消" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "关闭" })).toBeFocused();
  await dialog.locator('input[type="file"]').setInputFiles({ name: "cancelled.txt", mimeType: "text/plain", buffer: Buffer.from("这本书应当取消。") });
  await expect(page.locator("html")).toHaveAttribute("data-file-read", "pending");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await expect(dialog).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("release-file-read")));
  await dialog.locator('input[type="file"]').setInputFiles({ name: "第二本.txt", mimeType: "text/plain", buffer: Buffer.from("春天到了。") });
  await expect(page.getByRole("heading", { name: "第二本", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^我的书架 1$/ })).toBeVisible();
  await expect(page.locator(".shelf-book")).toHaveCount(1);
});

test("personal books can be removed, restored in place, and recovered from a downloaded backup", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const shelfTitle = page.getByRole("heading", { level: 1, name: "在书页间，安放时光。", exact: true });
  await expect(shelfTitle).toBeVisible();
  await page.getByRole("button", { name: "导入书籍", exact: true }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({
    name: "旅行手记.txt", mimeType: "text/plain", buffer: Buffer.from("第一章\n海边的岩石。\n第二章\n在山间露营。"),
  });
  const detail = page.getByRole("region", { name: "当前选中的书" });
  await expect(detail.getByRole("heading", { name: "旅行手记" })).toBeVisible();
  await expect(page.getByRole("button", { name: "从书架移除 旅行手记" })).toHaveCount(0);
  await detail.getByRole("button", { name: "开始阅读" }).click();
  await page.getByRole("button", { name: "在当前位置夹书签" }).click();
  await page.getByRole("button", { name: "书架", exact: true }).click();
  await expect(detail.getByText(/1 枚书签/)).toBeVisible();
  await expect(detail.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await expect(shelfTitle).toBeVisible();
  await expect(page.getByRole("group", { name: "我的书架概况" })).toBeVisible();
  await expect(page.getByRole("button", { name: /继续阅读《旅行手记》/ })).toBeVisible();
  await page.getByRole("button", { name: "管理", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出备份" }).click();
  const backup = testInfo.outputPath("shelf.zip");
  await (await download).saveAs(backup);
  const remove = async () => {
    await page.getByRole("button", { name: "从书架移除 旅行手记" }).click();
    const notice = page.getByRole("dialog");
    await expect(notice).toContainText("1 条书签或标注");
    await notice.getByRole("button", { name: "移除书籍" }).click();
    await expect(page.getByRole("heading", { name: "书架还空着" })).toBeVisible();
  };
  await remove();
  await page.getByRole("button", { name: "撤销", exact: true }).click();
  await expect(detail.getByText(/1 枚书签/)).toBeVisible();
  await page.getByRole("button", { name: "管理", exact: true }).click();
  await remove();
  await page.getByRole("button", { name: "关闭移除提示" }).click();
  await page.getByRole("button", { name: "管理", exact: true }).click();
  await page.getByLabel("选择书库备份").setInputFiles(backup);
  await expect(page.getByRole("status")).toContainText("已恢复 1 本书");
  await expect(detail.getByText(/1 枚书签/)).toBeVisible();
  await page.getByLabel("选择书库备份").setInputFiles(backup);
  await expect(page.getByRole("status")).toContainText("跳过 1 本已有藏书");
  await page.reload();
  await expect(detail.getByText(/1 枚书签/)).toBeVisible();
  await page.getByRole("button", { name: /^示例书架/ }).click();
  await expect(shelfTitle).toBeVisible();
  await expect(page.getByRole("group", { name: "示例书架概况" })).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(shelfTitle).toBeVisible();
  const resume = page.getByRole("button", { name: /继续阅读《旅行手记》/ });
  await expect(resume).toBeVisible();
  const [statsBox, resumeBox] = await Promise.all([
    page.getByRole("group", { name: "示例书架概况" }).boundingBox(),
    resume.boundingBox(),
  ]);
  expect(statsBox && resumeBox).toBeTruthy();
  expect(statsBox!.x + statsBox!.width).toBeLessThanOrEqual(resumeBox!.x);
  await page.setViewportSize({ width: 390, height: 844 });
  await resume.click();
  await expect(page.getByRole("navigation", { name: "阅读工具" })).toBeVisible();
  await expect(page.locator(".reader-toolbar-book")).toContainText("旅行手记");
});
