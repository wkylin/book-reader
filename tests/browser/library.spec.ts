import { expect, test, type Page } from "@playwright/test";

async function importText(page: Page, title: string) {
  await page.getByRole("button", { name: "导入书籍", exact: true }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({
    name: title + ".txt", mimeType: "text/plain", buffer: Buffer.from("第一章 春日\n" + "窗边的薄荷舒展了新叶。".repeat(60)),
  });
  await expect(page.getByRole("region", { name: "当前选中的书" }).getByRole("heading")).toHaveText(title);
}

async function openNotes(page: Page, title: string) {
  await page.getByRole("textbox", { name: "搜索书名" }).fill(title);
  await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: /^(开始|继续)阅读$/ }).click();
  await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: /书签/ }).click();
  await page.getByRole("tab", { name: /笔记/ }).click();
}

async function addNote(page: Page, title: string) {
  await page.getByRole("button", { name: "在当前位置写笔记" }).click();
  await page.getByRole("textbox", { name: "标题", exact: true }).fill(title);
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.getByRole("tabpanel").getByText(title)).toBeVisible();
}

test("two existing tabs keep independent imports and notes on the same book", async ({ page, context }) => {
  const second = await context.newPage();
  for (const tab of [page, second]) {
    await tab.emulateMedia({ reducedMotion: "reduce" });
    await tab.goto("/");
    await expect(tab.getByRole("heading", { name: "示例书架" })).toBeAttached();
  }
  await importText(page, "春日札记");
  await importText(second, "夏日札记");
  for (const tab of [page, second]) {
    await tab.reload();
    await expect(tab.getByRole("button", { name: /我的书架\s*2/ })).toBeVisible();
    await openNotes(tab, "春日札记");
  }
  await addNote(page, "来自第一窗");
  await addNote(second, "来自第二窗");
  await page.reload();
  await openNotes(page, "春日札记");
  for (const title of ["来自第一窗", "来自第二窗"]) {
    await expect(page.getByRole("tabpanel").getByText(title)).toBeVisible();
  }
});
