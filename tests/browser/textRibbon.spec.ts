import { expect, test } from "@playwright/test";

test("a text bookmark follows its original passage through reflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 720 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const text = Array.from({ length: 140 }, (_, index) =>
    `花圃第${index + 1}行🌱，雨后的薄荷抽出了新叶。`).join("");
  await page.getByRole("button", { name: "导入书籍", exact: true }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({
    name: "花圃手记.txt", mimeType: "text/plain", buffer: Buffer.from(text),
  });
  const selected = page.getByRole("region", { name: "当前选中的书" });
  await expect(selected.getByRole("heading")).toHaveText("花圃手记");
  await selected.locator(".shelf-detail-open").click();

  const paper = page.locator(".bookFlipStage > .--simple:not([inert]) > .bookFlipContent");
  const face = paper.locator("[data-book-source-face]");
  const turn = page.getByRole("button", { name: "下一页", exact: true });
  await expect(face).toHaveAttribute("data-book-source-offset", "0");
  for (let index = 0; index < 2; index += 1) {
    const before = await face.getAttribute("data-book-source-offset");
    await turn.click();
    await expect(face).not.toHaveAttribute("data-book-source-offset", before!);
  }
  const anchor = Number(await face.getAttribute("data-book-source-offset"));
  expect(anchor).toBeGreaterThan(0);
  const source = await face.getAttribute("data-book-source-face");
  const excerpt = Array.from(await face.locator(".book-text-body").innerText()).slice(0, 16).join("");
  const ribbon = paper.locator(".reader-page-ribbon");
  await ribbon.click();
  await expect(ribbon).toHaveAttribute("aria-pressed", "true");
  await expect(ribbon).toBeFocused();

  await page.getByRole("button", { name: "设置", exact: true }).click();
  await page.getByRole("slider", { name: "字号", exact: true }).press("End");
  await page.getByRole("button", { name: "关闭面板" }).click();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(ribbon).toHaveCount(2);
  await turn.click();
  await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: /^书签/ }).click();
  const entry = page.getByRole("tabpanel", { name: "书签" }).getByRole("button", { name: /^跳转到/ });
  await expect(entry).toContainText(excerpt);
  await entry.click();

  const marked = paper.filter({ has: page.locator('.reader-page-ribbon[aria-pressed="true"]') });
  const markedFace = marked.locator("[data-book-source-face]");
  await expect(markedFace).toHaveAttribute("data-book-source-face", source!);
  expect(Number(await markedFace.getAttribute("data-book-source-offset"))).toBeLessThanOrEqual(anchor);
  const remaining = Number(await markedFace.getAttribute("data-book-source-end")) - anchor;
  expect(remaining).toBeGreaterThan(0);
  // After reflow, the saved passage may continue onto the facing or next page.
  const visibleExcerpt = Array.from(excerpt).slice(0, remaining).join("");
  await expect(markedFace.locator(".book-text-body")).toContainText(visibleExcerpt);

  // Mark and then remove only the facing page's bookmark.
  const otherSide = await paper.locator('.reader-page-ribbon[aria-pressed="false"]').getAttribute("data-side");
  const otherRibbon = paper.locator(`.reader-page-ribbon[data-side="${otherSide}"]`);
  await otherRibbon.click();
  await expect(otherRibbon).toHaveAttribute("aria-pressed", "true");
  await otherRibbon.click();
  await expect(otherRibbon).toHaveAttribute("aria-pressed", "false");
  await expect(otherRibbon).toBeFocused();
  await expect(markedFace.locator(".book-text-body")).toContainText(visibleExcerpt);
});
