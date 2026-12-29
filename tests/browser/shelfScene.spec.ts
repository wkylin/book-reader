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
  await controls.getByRole("button", { name: "3/4", exact: true }).click();
  await expect(controls.getByRole("button", { name: "3/4", exact: true })).toHaveAttribute("aria-pressed", "true");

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
  await expect(controls.getByRole("button", { name: "3/4", exact: true })).toHaveAttribute("aria-pressed", "false");

  await detail.getByRole("button", { name: "预览", exact: true }).click();
  await expect(page.getByRole("group", { name: `《${title}》预览` })).toBeVisible();
  await expect(scene).toBeHidden();
  await detail.getByRole("button", { name: "收起", exact: true }).click();
  await expect(scene).toBeVisible();
  await expect(controls).toBeVisible();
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
