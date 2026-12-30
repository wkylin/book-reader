import { expect, test, type Page } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 860 }, reducedMotion: "reduce" });

async function openBook(page: Page) {
  await page.goto("/");
  await page.getByRole("textbox", { name: "搜索书名" }).fill("深度工作");
  await page.getByRole("region", { name: "当前选中的书" }).getByRole("button", { name: "阅读示例" }).click();
  return page.getByRole("navigation", { name: "阅读工具" });
}

test("page shortcuts follow focus between the book, toolbar and directory", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const toolbar = await openBook(page);
  const pages = page.getByRole("region", { name: "书页", exact: true });
  const counter = pages.getByRole("progressbar", { name: "阅读进度" });
  await expect(pages).toBeFocused();
  const initial = await counter.getAttribute("aria-valuenow");
  await page.keyboard.press("ArrowRight");
  await expect(counter).not.toHaveAttribute("aria-valuenow", initial!);
  const progress = await counter.getAttribute("aria-valuenow");

  const directory = toolbar.getByRole("button", { name: "目录" });
  await directory.focus();
  await directory.press("ArrowRight");
  await directory.press("Home");
  await expect(pages.locator(".reading-book")).toHaveAttribute("data-book-view", "pages");
  await expect(counter).toHaveAttribute("aria-valuenow", progress!);

  await directory.press("Enter");
  await page.keyboard.press("Escape");
  await expect(directory).toBeFocused();
  await directory.press("Enter");
  await page.getByRole("button", { name: /写在最后/ }).click();
  await expect(pages).toBeFocused();
  await page.getByRole("button", { name: "返回刚才位置" }).click();
  await expect(pages).toBeFocused();
  await expect(counter).toHaveAttribute("aria-valuenow", progress!);
});

test("keyboard reading continues after an animated turn temporarily disables its button", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page);
  const pages = page.getByRole("region", { name: "书页", exact: true });
  await expect(pages).toBeFocused();
  const next = pages.getByRole("button", { name: "下一页", exact: true });
  const counter = pages.getByRole("progressbar", { name: "阅读进度" });
  const first = await counter.getAttribute("aria-valuenow");
  await next.press("Enter");
  await expect(counter).not.toHaveAttribute("aria-valuenow", first!);
  await expect(next).toBeFocused();
  const second = await counter.getAttribute("aria-valuenow");
  await page.keyboard.press("ArrowRight");
  await expect(counter).not.toHaveAttribute("aria-valuenow", second!);
});

test("reading records can be reordered and Escape dismisses the sort menu before the panel", async ({ page }) => {
  const toolbar = await openBook(page);
  await page.getByRole("button", { name: "夹上左页书签" }).click();
  await page.getByRole("button", { name: "夹上右页书签" }).click();
  await toolbar.getByRole("button", { name: /^书签/ }).click();
  const records = page.getByRole("tabpanel", { name: "书签" }).getByRole("button", { name: /^跳转到/ });
  await expect(records).toHaveText([/正文片段 1/, /正文片段 2/]);

  const sort = page.getByRole("combobox", { name: "阅读记录排序" });
  const recordSearch = page.getByRole("searchbox", { name: "搜索阅读记录" });
  await recordSearch.click();
  await expect(recordSearch).toHaveCSS("outline-style", "none");
  await sort.click();
  await page.getByRole("option", { name: "按时间" }).click();
  await expect(records).toHaveText([/正文片段 2/, /正文片段 1/]);
  await sort.click();
  await expect(page.getByRole("option", { name: "按时间" })).toHaveAttribute("aria-selected", "true");
  await sort.press("Home");
  await sort.press("Escape");
  await expect(sort).toBeFocused();
  await expect(sort).toHaveAttribute("aria-expanded", "false");
  await expect(records).toHaveText([/正文片段 2/, /正文片段 1/]);
  await sort.press("Escape");
  await expect(sort).toBeHidden();
});

test("fragment numbers can be stepped, typed and submitted with Enter on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const toolbar = await openBook(page);
  await toolbar.getByRole("button", { name: "目录" }).click();
  const navSearch = page.getByRole("searchbox", { name: "搜索目录或正文" });
  await navSearch.click();
  await expect(navSearch).toHaveCSS("outline-style", "none");
  await page.getByRole("button", { name: "片段", exact: true }).click();
  const number = page.getByRole("spinbutton", { name: "跳至片段" });
  await number.click();
  await expect(number).toHaveCSS("outline-style", "none");
  const jump = page.getByRole("button", { name: "跳转", exact: true });
  await expect(jump).toBeDisabled();
  await number.fill("2");
  await page.getByRole("button", { name: "减一" }).click();
  await expect(number).toHaveValue("1");
  await expect(page.getByRole("button", { name: "减一" })).toBeDisabled();
  await number.press("ArrowUp");
  await expect(number).toHaveValue("2");
  await page.getByRole("button", { name: "加一" }).click();
  await expect(number).toHaveValue("3");
  await number.fill("5");
  await expect(jump).toBeDisabled();
  await number.fill("4");
  await expect(page.getByRole("button", { name: "加一" })).toBeDisabled();
  await number.press("Enter");
  await expect(page.locator(".reader-toolbar-book")).toContainText("写在最后");
  await expect(number).toBeHidden();
});

test("the host settings drawer and the component settings panel stay in sync", async ({ page }) => {
  const toolbar = await openBook(page);
  const drawer = page.locator(".reader-panel--settings");
  const internal = page.locator("[data-book-reading-settings]");

  await toolbar.getByRole("button", { name: "设置", exact: true }).click();
  await expect(drawer).toBeVisible();
  const drawerFont = drawer.getByRole("slider", { name: "字号", exact: true });
  await drawerFont.press("End");
  await expect(drawerFont).toHaveAttribute("aria-valuetext", "32px");
  await drawer.getByRole("button", { name: "关闭面板" }).click();
  await expect(drawer).toBeHidden();

  await page.getByTitle("阅读设置").click();
  await expect(internal).toBeVisible();
  const internalFont = internal.getByRole("slider", { name: "字号", exact: true });
  await expect(internalFont).toHaveAttribute("aria-valuetext", "32px");
  await internalFont.press("Home");
  await expect(internalFont).toHaveAttribute("aria-valuetext", "12px");
  await internal.getByRole("button", { name: /深夜墨页/ }).click();
  await expect(internal.getByRole("button", { name: /深夜墨页/ })).toHaveAttribute("aria-pressed", "true");
  await internal.getByRole("button", { name: "关闭阅读设置" }).click();
  await expect(internal).toBeHidden();

  await toolbar.getByRole("button", { name: "设置", exact: true }).click();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("slider", { name: "字号", exact: true })).toHaveAttribute("aria-valuetext", "12px");
  await expect(drawer.getByRole("button", { name: /深夜墨页/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".reader-toolbar-button.is-active")).toHaveCount(1);
  await drawer.getByRole("button", { name: "关闭面板" }).click();
  await expect(drawer).toBeHidden();
});

test("the tilt angle stays legible while hovering or adjusting the slider", async ({ page }) => {
  await openBook(page);
  await expect(page.locator(".reading-book")).toHaveAttribute("data-book-view", "pages");
  await expect(page.locator(".reading-book")).toHaveAttribute("data-book-pagination-ready", "true");
  await page.waitForTimeout(300);
  const control = page.locator('[class*="openTiltControl"]');
  const angle = control.locator("span");
  await expect(angle).toHaveText("0°");
  await control.hover();
  await page.waitForTimeout(100);
  await expect.poll(() => control.evaluate((label) => label.matches(":hover"))).toBe(true);
  const colors = await control.evaluate((label) => {
    const shell = document.querySelector<HTMLElement>(".reader-shell")!;
    const probe = document.createElement("span");
    probe.style.color = getComputedStyle(shell).getPropertyValue("--reader-accent");
    document.body.appendChild(probe);
    const accent = getComputedStyle(probe).color;
    probe.remove();
    return { color: getComputedStyle(label.querySelector("span")!).color, accent };
  });
  expect(colors.color).toBe(colors.accent);
  const slider = control.getByRole("slider", { name: "调整阅读倾角" });
  await slider.focus();
  await expect(angle).toHaveText("0°");
  await slider.press("ArrowRight");
  await expect(angle).toHaveText("1°");
});

test("the directory pin button reflects the pinned state", async ({ page }) => {
  const toolbar = await openBook(page);
  await toolbar.getByRole("button", { name: "目录", exact: true }).click();
  const pin = page.getByRole("button", { name: "固定目录", exact: true });
  await expect(pin).toHaveAttribute("aria-pressed", "false");
  await expect(pin.locator("svg")).toHaveClass(/lucide-pin-off/);
  await pin.click();
  const unpin = page.getByRole("button", { name: "取消固定目录", exact: true });
  await expect(unpin).toHaveAttribute("aria-pressed", "true");
  await expect(unpin.locator("svg")).toHaveClass(/lucide-pin/);
  await expect(unpin.locator("svg")).not.toHaveClass(/lucide-pin-off/);
  await expect(page.locator(".reader-body")).toHaveClass(/is-directory-pinned/);
});

test("the component settings panel is vertically centered on phones", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openBook(page);
  await page.getByTitle("阅读设置").click();
  const panel = page.locator("[data-book-reading-settings]");
  await expect(panel).toBeVisible();
  const box = await panel.boundingBox();
  expect(box).not.toBeNull();
  const center = box!.y + box!.height / 2;
  expect(Math.abs(center - 844 / 2)).toBeLessThanOrEqual(2);
});
