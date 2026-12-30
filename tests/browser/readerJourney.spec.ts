import { expect, test, type Page } from "@playwright/test";

const selected = (page: Page) => page.getByRole("region", { name: "当前选中的书" });

async function importBook(page: Page, name: string, mimeType: string, buffer: Buffer) {
  await page.getByRole("button", { name: "导入书籍", exact: true }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({ name, mimeType, buffer });
  await expect(selected(page).getByRole("heading")).toHaveText(name.replace(/\.[^.]+$/, ""));
}

function samplePdf() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Count 3 /Kids [3 0 R 5 0 R 7 0 R] >>",
  ];
  for (let i = 0; i < 3; i++) {
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 320] /Resources << >> /Contents ${4 + 2 * i} 0 R >>`);
    const paint = `${i / 4} 0.4 0.3 rg 20 40 200 ${100 + i * 40} re f\n`;
    objects.push(`<< /Length ${paint.length} >>\nstream\n${paint}endstream`);
  }
  let pdf = "%PDF-1.4\n";
  const offsets = ["0000000000 65535 f "];
  for (const [index, obj] of objects.entries()) {
    offsets.push(`${String(pdf.length).padStart(10, "0")} 00000 n `);
    pdf += `${index + 1} 0 obj\n${obj}\nendobj\n`;
  }
  const start = pdf.length;
  return Buffer.from(pdf + `xref\n0 ${offsets.length}\n${offsets.join("\n")}\ntrailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
}

for (const width of [390, 1280]) {
  test(`waiting jacket and return flight land on the selected book at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.goto("/");
    await selected(page).getByRole("button", { name: "下一本书" }).click();
    const title = await selected(page).getByRole("heading").innerText();
    await selected(page).getByRole("button", { name: "预览", exact: true }).click();

    // Pause the production reader chunk to exercise the real pending state.
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.route(/\/ReadingView-[\w-]+\.js$/, async (route) => { await gate; await route.continue(); });
    await page.locator(".shelf-book.is-preview .shelf-preview-read").click();
    const opening = page.locator(".journey-opening");
    try {
      await expect(opening.locator(".journey-caption strong")).toHaveText(title);
      await expect(opening.locator(".journey-jacket img")).toBeVisible();
      await expect(opening.getByRole("status")).toContainText(/编排|分页/);
    } finally { release(); }
    await expect(opening).toHaveCount(0);
    if (width === 1280) await page.setViewportSize({ width: 1050, height: 760 });
    // Listen before the click: the entire flyback is shorter than a normal assertion retry interval.
    const arrival = page.waitForFunction(() => {
      const node = document.querySelector<HTMLElement>(".return-flight[data-flying]");
      const effect = node?.getAnimations()[0]?.effect as KeyframeEffect | undefined;
      const cover = document.querySelector(".shelf-book[data-book-returning] .shelf-book-cover")?.getBoundingClientRect();
      if (!node || !effect || !cover) return null;
      const end = new DOMMatrix(String(effect.getKeyframes().at(-1)?.transform));
      const style = getComputedStyle(node);
      return { error: Math.max(
        Math.abs(parseFloat(style.left) + end.e - cover.left),
        Math.abs(parseFloat(style.top) + end.f - cover.top),
        Math.abs(parseFloat(style.width) * end.a - cover.width),
        Math.abs(parseFloat(style.height) * end.d - cover.height),
      ) };
    }, undefined, { timeout: 5000 });
    await page.getByRole("button", { name: "书架", exact: true }).click();
    expect((await (await arrival).jsonValue()).error).toBeLessThan(2);
    await expect(page.locator(".book-journey")).toHaveCount(0);
    await expect(selected(page).getByRole("heading")).toHaveText(title);
    await expect(page.locator(".shelf-book.is-active .shelf-book-trigger")).toBeFocused();
  });
}

test("reduced motion skips the flight and a PDF resumes at the exact single page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await importBook(page, "色块手册.pdf", "application/pdf", samplePdf());
  await selected(page).locator(".shelf-detail-open").click();
  const details = page.locator(".reader-toolbar-book");
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(details).toContainText("第 2 页");
  await page.getByRole("button", { name: "书架", exact: true }).click();
  await expect(page.locator(".return-flight")).toHaveCount(0);
  await page.reload();
  await page.locator(".library-resume").click();
  await expect(page.locator('.book-journey[data-phase="reading"]')).toBeVisible();
  await expect(details).toContainText("第 2 页");
});

test("a reflowed text selection stays highlighted at its original chapter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 830 });
  await page.goto("/");
  const paragraphs = Array.from({ length: 9 }, (_, i) => `第${i + 1}章 札记\n\n窗边第${i + 1}盆薄荷刚长出两片新叶。\n\n`);
  await importBook(page, "窗边札记.txt", "text/plain", Buffer.from(paragraphs.join("")));
  await selected(page).locator(".shelf-detail-open").click();
  await page.getByRole("button", { name: "下一页" }).click();
  const body = page.locator(".book-text-body:visible").filter({ hasText: "窗边第2盆" }).first();
  await expect(body).toBeVisible();
  // Mobile selection handles feed the same native Selection API as this range.
  await body.locator("p").filter({ hasText: "窗边第2盆" }).first().evaluate((p) => {
    const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    const node = walker.nextNode()!;
    const range = document.createRange();
    range.setStart(node, 0);
    range.setEnd(node, 5);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
  });
  await page.getByRole("button", { name: "高亮", exact: true }).click();
  await page.getByRole("button", { name: "设置", exact: true }).click();
  await page.getByRole("slider", { name: "字号", exact: true }).press("ArrowRight");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "书架", exact: true }).click();
  await expect(page.locator(".book-journey")).toHaveCount(0);
  await page.reload();
  await page.locator(".library-resume").click();
  await expect(page.locator(".reader-stage-inner mark[data-reader-highlight]:visible").first()).toHaveText("窗边第2盆");
});

test("returning during a slow open discards the pending reader", async ({ page }) => {
  await page.goto("/");
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/ReadingView-[\w-]+\.js$/, async route => { await pending; await route.continue(); });
  await selected(page).locator(".shelf-detail-open").click();
  try {
    await page.getByRole("button", { name: "返回书架" }).click();
    await expect(page.locator(".book-journey")).toHaveCount(0);
  } finally { release(); }
  await selected(page).getByRole("button", { name: "下一本书" }).click();
  const next = await selected(page).getByRole("heading").innerText();
  await selected(page).locator(".shelf-detail-open").click();
  await expect(page.locator('.book-journey[data-phase="reading"] .reader-toolbar-book')).toContainText(next);
});

test("the closing comic uses the current image from inside the book", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 810 });
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("云端邮局");
  await selected(page).locator(".shelf-detail-open").click();
  await page.getByRole("button", { name: "下一页" }).click();
  const current = page.locator('.reader-stage-inner [class*="pageImage--"] img:visible').first();
  await expect(current).toHaveAttribute("src", /cloud-post-02/);
  const imageDuringFold = page.waitForFunction(() => document.querySelector<HTMLImageElement>(".return-paper img")?.currentSrc || null);
  await page.getByRole("button", { name: "书架", exact: true }).click();
  expect(await (await imageDuringFold).jsonValue()).toMatch(/cloud-post-02/);
  await expect(page.locator(".book-journey")).toHaveCount(0);
});

test("closing the title spread carries both printed pages into the fold", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("云端邮局");
  await selected(page).locator(".shelf-detail-open").click();
  const counter = page.locator('.reading-book [aria-live="polite"][aria-atomic="true"]');
  await expect(counter).toHaveText("1–2 / 6");
  await expect(page.locator(".journey-opening")).toHaveCount(0);
  for (const spread of [/目录/, /版权页/]) {
    await page.getByRole("button", { name: "上一页", exact: true }).click();
    await expect(counter).toHaveText(spread);
  }
  const spreadDuringFold = page.waitForFunction(() => {
    const left = document.querySelector('.return-verso [data-book-matter="title"]');
    const right = document.querySelector('.return-paper [data-book-matter="copyright"]');
    return left?.textContent?.includes("云端邮局") && right?.textContent?.includes("CBZ");
  }, undefined, { timeout: 5000 });
  await page.getByRole("button", { name: "书架", exact: true }).click();
  await spreadDuringFold;
  await expect(page.locator(".book-journey")).toHaveCount(0);
});

test("closing the book returns to its cover in the reader instead of leaving for the shelf", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("活着");
  await selected(page).locator(".shelf-detail-open").click();
  const book = page.locator(".reading-book");
  await expect(book).toHaveAttribute("data-book-view", "pages");

  await book.getByRole("button", { name: "合上书籍", exact: true }).click();
  await expect(book).toHaveAttribute("data-book-view", "front");
  await expect(book.locator('[data-interactive-book-viewport]')).toHaveAttribute("data-book-open", "false");
  await expect(page.locator(".book-journey")).toHaveCount(1);
  await expect(page.locator(".reader-toolbar-book")).toContainText("活着");

  await book.locator('[data-book-cover-trigger]').click();
  await expect(book).toHaveAttribute("data-book-view", "pages");
  await expect(book.locator('[data-interactive-book-viewport]')).toHaveAttribute("data-book-open", "true");

  await book.getByRole("button", { name: "合上书籍", exact: true }).click();
  await expect(book).toHaveAttribute("data-book-view", "front");
  await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: "目录" }).click();
  await page.getByRole("button", { name: /正文片段 1/ }).click();
  await expect(book).toHaveAttribute("data-book-view", "pages");

  await book.getByRole("button", { name: "合上书籍", exact: true }).click();
  await expect(book).toHaveAttribute("data-book-view", "front");
  await page.getByRole("button", { name: "书架", exact: true }).click();
  await expect(page.locator(".book-journey")).toHaveCount(0);
});

test("aria-hidden never covers the focused control while the journey changes phases", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.addInitScript(() => {
    const violations: string[] = [];
    (window as Window & { __ariaHiddenFocusViolations?: string[] }).__ariaHiddenFocusViolations = violations;
    new MutationObserver((records) => {
      for (const record of records) {
        if (record.type !== "attributes" || !(record.target instanceof HTMLElement)) continue;
        const target = record.target;
        const active = document.activeElement;
        if (target.getAttribute("aria-hidden") === "true" && active && active !== target && target.contains(active)) {
          violations.push(`${target.className} -> ${active.tagName}.${active.className}`);
        }
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["aria-hidden"] });
  });
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("小王子");
  await selected(page).getByRole("button", { name: /^(阅读示例|阅读)$/ }).click();
  await expect(page.locator(".reading-book")).toHaveAttribute("data-book-view", "pages");
  await expect(page.getByRole("region", { name: "书页", exact: true })).toBeFocused();
  await page.locator(".reader-shelf-back").click();
  await expect(page.locator(".book-journey")).toHaveCount(0);
  const violations = await page.evaluate(() => (window as Window & { __ariaHiddenFocusViolations?: string[] }).__ariaHiddenFocusViolations);
  expect(violations).toEqual([]);
});
