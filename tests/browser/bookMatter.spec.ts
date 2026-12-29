import { expect, test, type Locator, type Page } from "@playwright/test";

test.use({ reducedMotion: "reduce" });

async function openComic(page: Page) {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("云端邮局");
  await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: "阅读示例" }).click();
  return page.locator('.reading-book [aria-live="polite"][aria-atomic="true"]');
}

async function jumpToLastPage(page: Page) {
  await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: "目录" }).click();
  await page.getByRole("button", { name: /尾声 · 寄往山谷/ }).click();
}

function matter(page: Page, kind: string) {
  // The pagination engine also mounts an offscreen copy for measuring its text.
  return page.locator(`.bookFlipStage [data-book-matter="${kind}"]:visible`);
}

async function paperInsets(element: Locator) {
  return element.evaluate((node) => {
    const page = node.closest(".bookFlipContent")!.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return [box.left - page.left, page.right - box.right, box.top - page.top, page.bottom - box.bottom];
  });
}

async function expectClearOfEdges(candidates: Locator) {
  const elements = candidates.filter({ visible: true });
  await expect(elements.first()).toBeVisible();
  for (const element of await elements.all()) {
    await expect.poll(async () => Math.min(...await paperInsets(element)), {
      message: `space to the closest paper edge for ${await element.textContent()}`,
    }).toBeGreaterThan(10);
  }
}

for (const width of [390, 1280]) {
  test(`front and back matter sit inside the paper and the end actions work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const counter = await openComic(page);
    const turn = async (direction: "上一页" | "下一页", destination: RegExp) => {
      await page.getByRole("button", { name: direction, exact: true }).click();
      await expect(counter).toHaveText(destination);
    };

    const single = width < 760;
    await expect(counter).toHaveText(single ? /^1 \/ 6$/ : /^1–2 \/ 6$/);
    const art = page.locator('.bookFlipStage [class*="pageImage--"] img:visible').first();
    expect(Math.max(...(await paperInsets(art)).map(Math.abs)), "the comic art fills its page").toBeLessThan(2);
    await turn("上一页", /目录/);
    if (single) await turn("上一页", /卷首/);
    await turn("上一页", /版权页/);
    const copyright = matter(page, "copyright");
    await expectClearOfEdges(copyright.locator('p, dt, dd, [class*="__footer--"]'));

    await jumpToLastPage(page);
    await expect(counter).toHaveText(single ? /^6 \/ 6$/ : /^5–6 \/ 6$/);
    await turn("下一页", /后记/);
    await expectClearOfEdges(matter(page, "afterword").locator('h2, p, [class*="__footer--"]'));
    if (single) await turn("下一页", /版本记录/);
    const colophon = matter(page, "colophon");
    await expectClearOfEdges(colophon.locator("p, dt, dd, button"));
    await turn("下一页", /后环衬/);
    const notes = matter(page, "back-endpaper");
    await expectClearOfEdges(notes.locator("h2, button"));
    await notes.getByRole("button", { name: "写下第一则笔记" }).click();
    const editor = page.getByRole("textbox", { name: "笔记", exact: true });
    await expect(editor).toBeVisible();
    if (!single) {
      await editor.fill("送抵山谷的最后一封信。");
      await page.getByRole("button", { name: "保存", exact: true }).click();
    }
    await page.getByRole("button", { name: "关闭面板" }).click();
    if (!single) {
      await expect(notes.getByText("送抵山谷的最后一封信。", { exact: true })).toBeVisible();
      await notes.getByRole("button", { name: /查看笔记/ }).click();
      await expect(page.getByRole("tabpanel").getByText("送抵山谷的最后一封信。", { exact: true }).first()).toBeVisible();
      await page.getByRole("button", { name: "关闭面板" }).click();
    }
    if (single) await turn("下一页", /封底内页/);
    const bookplate = matter(page, "back-inside-cover");
    await expectClearOfEdges(bookplate.locator('[class*="__plate--"], button'));
    if (single) {
      await bookplate.getByRole("button", { name: "从头阅读" }).click();
      await expect(counter).toHaveText("封面内页");
    } else {
      await bookplate.getByRole("button", { name: "返回目录" }).click();
      await expect(counter).toContainText("目录");
    }
  });
}

test("a short landscape screen reaches the notebook without fragmenting brief end matter", async ({ page }) => {
  await page.setViewportSize({ width: 745, height: 440 });
  const counter = await openComic(page);
  await jumpToLastPage(page);
  await expect(counter).toHaveText("6 / 6");
  const next = page.getByRole("button", { name: "下一页", exact: true });

  for (const [kind, label] of [["afterword", "后记"], ["colophon", "版本记录"]]) {
    await next.click();
    await expect(counter).toContainText(label);
    await expect(matter(page, kind)).toBeVisible();
    const parts = (await counter.innerText()).match(/(\d+)\s*\/\s*(\d+)$/);
    const pageCount = parts ? Number(parts[2]) : 1;
    expect(pageCount, `${label} fits within two short pages`).toBeLessThanOrEqual(2);
    if (pageCount === 2) {
      await next.click();
      await expect(counter).toContainText("2/2");
      await expect(matter(page, kind)).toHaveAttribute("data-book-matter-part", "1");
    }
    if (kind === "colophon") {
      await expectClearOfEdges(matter(page, kind).getByRole("button"));
    }
  }
  await next.click();
  await expect(matter(page, "back-endpaper").getByRole("button", { name: "写下第一则笔记" })).toBeVisible();
});
