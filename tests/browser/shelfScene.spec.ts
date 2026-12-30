import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 820 }, reducedMotion: "reduce" });

test("the selected shelf book opens as a rotatable 3D cover without disturbing the shelf", async ({ page }) => {
  await page.goto("/");
  const detail = page.getByRole("region", { name: "当前选中的书" });
  const scene = page.locator(".shelf-book.is-active .shelf-book-3d.is-ready");
  const controls = page.getByRole("group", { name: "书本 3D 视角" });

  await expect(scene).toBeVisible();
  await expect(scene.locator("canvas")).toBeVisible();
  await expect(controls).toBeVisible();

  await controls.getByRole("button", { name: "俯视", exact: true }).click();
  await expect(controls.getByRole("button", { name: "俯视", exact: true })).toHaveAttribute("aria-pressed", "true");
  const threeQuarter = controls.getByRole("button", { name: "3/4", exact: true });
  await threeQuarter.click();
  await expect(threeQuarter).toHaveAttribute("aria-pressed", "true");
  const front = controls.getByRole("button", { name: "正面", exact: true });
  const surface = scene.locator("[data-book-preview-surface]");
  await front.click();
  await expect(surface).toHaveCSS("--book-preview-yaw", "0deg");
  await expect(surface).toHaveCSS("--book-preview-pitch", "0deg");

  // Dragging the cover rotates it instead of switching to another shelf book.
  const title = await detail.getByRole("heading").textContent();
  const cover = scene.locator("[data-book-cover-trigger]");
  const box = await cover.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2 + 90, box!.y + box!.height / 2 - 24, { steps: 8 });
  await page.mouse.up();
  await expect(detail.getByRole("heading")).toHaveText(title ?? "");
  await expect(front).toHaveAttribute("aria-pressed", "false");
  await expect(surface).not.toHaveCSS("--book-preview-yaw", "0deg");
  await expect(surface).not.toHaveCSS("--book-preview-pitch", "0deg");

  // Choosing the same preset again must move the book as well as the button state.
  await front.click();
  await expect(front).toHaveAttribute("aria-pressed", "true");
  await expect(surface).toHaveCSS("--book-preview-yaw", "0deg");
  await expect(surface).toHaveCSS("--book-preview-pitch", "0deg");

  await detail.getByRole("button", { name: "预览", exact: true }).click();
  await expect(page.getByRole("group", { name: `《${title}》预览` })).toBeVisible();
  await expect(scene).toBeHidden();
  await detail.getByRole("button", { name: "收起", exact: true }).click();
  await expect(scene).toBeVisible();
  await expect(controls).toBeVisible();

  // The space vacated by the face must still accept the shelf's drag-to-browse gesture.
  await controls.getByRole("button", { name: "书脊", exact: true }).click();
  await expect(surface).toHaveCSS("--book-preview-yaw", "90deg");
  const gapX = box!.x + box!.width * 0.8;
  const gapY = box!.y + box!.height / 2;
  await page.mouse.move(gapX, gapY);
  await page.mouse.down();
  await page.mouse.move(gapX - 52, gapY, { steps: 8 });
  await page.mouse.up();
  await expect(detail.getByRole("heading")).toHaveText("瓦尔登湖");
});

test.describe("touch shelf", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("a swipe on the cover scrolls vertically or rotates horizontally", async ({ page }) => {
    await page.goto("/");
    // The sample shelf fits one viewport. Give it room to scroll so this
    // exercises native browser scrolling as well as the book's rotation.
    await page.addStyleTag({ content: "body { padding-bottom: 300px; }" });
    const scene = page.locator(".shelf-book.is-active .shelf-book-3d.is-ready");
    const surface = scene.locator("[data-book-preview-surface]");
    const cover = scene.locator("[data-book-cover-trigger]");
    await expect(cover).toBeVisible();
    const initialYaw = await surface.evaluate((node) => getComputedStyle(node).getPropertyValue("--book-preview-yaw"));
    const initialPitch = await surface.evaluate((node) => getComputedStyle(node).getPropertyValue("--book-preview-pitch"));
    const session = await page.context().newCDPSession(page);

    const swipe = async (dx: number, dy: number, target = cover) => {
      const box = (await target.boundingBox())!;
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      for (let step = 1; step <= 8; step += 1) {
        await session.send("Input.dispatchTouchEvent", {
          type: "touchMove", touchPoints: [{ x: x + dx * step / 8, y: y + dy * step / 8 }],
        });
      }
      await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };

    await swipe(2, -80);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(surface).toHaveCSS("--book-preview-pitch", initialPitch);
    await expect(surface).toHaveCSS("--book-preview-yaw", initialYaw);
    await cover.scrollIntoViewIfNeeded();
    await swipe(68, 2);
    await expect(surface).not.toHaveCSS("--book-preview-yaw", initialYaw);
    await expect(page.locator(".book-journey")).toHaveCount(0);

    // Swiping a neighboring spine browses the shelf. Its suppressed click
    // must not eat the next intentional tap on the newly selected cover.
    await swipe(-60, 0, page.locator(".shelf-book.is-active + .shelf-book .shelf-book-trigger"));
    const detail = page.getByRole("region", { name: "当前选中的书" });
    await expect(detail.getByRole("heading")).toHaveText("瓦尔登湖");
    await cover.tap();
    await expect(page.locator(".reader-toolbar-book strong")).toHaveText("瓦尔登湖");
  });

  test("only the visible spine opens the book when viewed edge-on", async ({ page }) => {
    await page.goto("/");
    const controls = page.getByRole("group", { name: "书本 3D 视角" });
    const scene = page.locator(".shelf-book.is-active .shelf-book-3d.is-ready");
    const spine = controls.getByRole("button", { name: "书脊", exact: true });
    const title = await page.getByRole("region", { name: "当前选中的书" }).getByRole("heading").innerText();
    await spine.tap();
    await expect(scene.locator("[data-book-preview-surface]")).toHaveCSS("--book-preview-yaw", "90deg");

    // Pick points in the original cover's slot, independent of the hit target's bounds.
    const slot = await scene.boundingBox();
    expect(slot).not.toBeNull();
    const centerX = slot!.x + slot!.width / 2;
    const centerY = slot!.y + slot!.height / 2;
    for (const fraction of [-0.25, 0.25]) {
      await page.touchscreen.tap(centerX + slot!.width * fraction, centerY);
      await expect(page.locator(".book-journey")).toHaveCount(0);
      await expect(spine).toHaveAttribute("aria-pressed", "true");
    }
    await page.touchscreen.tap(centerX, centerY);
    await expect(page.locator(".reader-toolbar-book strong")).toHaveText(title);
  });
});

test("the 3D cover opens the reader and the shelf falls back to the flat cover while editing", async ({ page }) => {
  await page.goto("/");
  const detail = page.getByRole("region", { name: "当前选中的书" });
  const scene = page.locator(".shelf-book.is-active .shelf-book-3d.is-ready");
  await expect(scene).toBeVisible();
  const title = await detail.getByRole("heading").textContent();

  await page.locator(".shelf-book.is-active .shelf-book-3d [data-book-cover-trigger]").click({ position: { x: 80, y: 120 } });
  await expect(page.locator(".book-journey")).toBeVisible();
  await expect(page.locator(".reader-toolbar-book strong")).toHaveText(title ?? "");
  await page.getByRole("button", { name: "书架", exact: true }).click();
  await expect(page.locator(".book-journey")).toHaveCount(0);
  await expect(scene).toBeVisible();

  await page.getByRole("button", { name: "管理", exact: true }).click();
  await expect(page.locator(".shelf-book-3d")).toHaveCount(0);
  await expect(page.locator(".shelf-3d-controls")).toHaveCount(0);
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await expect(scene).toBeVisible();
});

test("without WebGL the flat cover remains interactive and opens the reader", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type.includes("webgl")) return null;
      return (original as (...rest: unknown[]) => RenderingContext | null).call(this, type, ...args);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  await page.goto("/");
  await expect(page.locator(".shelf-book-3d")).toHaveCount(0);
  const cover = page.locator(".shelf-book.is-active .shelf-book-cover");
  await expect(cover).toBeVisible();
  await page.locator(".shelf-book.is-active .shelf-book-trigger").click();
  await expect(page.locator(".reader-toolbar-book strong")).toHaveText("百年孤独");
});
