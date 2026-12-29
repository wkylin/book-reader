import { expect, test, type CDPSession } from "@playwright/test";

async function corners(session: CDPSession, root: number, face: string) {
  const { nodeId } = await session.send("DOM.querySelector", { nodeId: root, selector: `.shelf-book.is-active ${face}` });
  const { model } = await session.send("DOM.getBoxModel", { nodeId });
  const [x1, y1, x2, y2, x3, y3, x4, y4] = model.border;
  return { topLeft: { x: x1, y: y1 }, topRight: { x: x2, y: y2 },
    bottomRight: { x: x3, y: y3 }, bottomLeft: { x: x4, y: y4 } };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

for (const width of [390, 1280]) {
  test(`selected book shows a narrow spine joined to its receding cover at ${width}px`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 820 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "查看 瓦尔登湖", exact: true }).click();
    await expect(page.getByRole("region", { name: "当前选中的书" }).getByRole("heading")).toHaveText("瓦尔登湖");
    await page.locator(".shelf-book.is-active").evaluate(async (book) => {
      await Promise.allSettled(book.getAnimations({ subtree: true }).map((animation) => animation.finished));
    });

    // A bounding rectangle would hide a split binding or a flat, untilted front.
    const session = await context.newCDPSession(page);
    const { root } = await session.send("DOM.getDocument");
    const cover = await corners(session, root.nodeId, ".shelf-book-cover");
    const spine = await corners(session, root.nodeId, ".shelf-book-spine");
    const coverWidth = cover.topRight.x - cover.topLeft.x;
    const thickness = (spine.topRight.x - spine.topLeft.x) / coverWidth;

    expect(coverWidth).toBeGreaterThan((cover.bottomLeft.y - cover.topLeft.y) * .45);
    expect(thickness).toBeGreaterThan(.02);
    expect(thickness).toBeLessThan(.16);
    expect(distance(spine.topRight, cover.topLeft)).toBeLessThan(2);
    expect(distance(spine.bottomRight, cover.bottomLeft)).toBeLessThan(2);
    expect(cover.topRight.y - cover.topLeft.y).toBeGreaterThan(.5);
    expect(cover.bottomLeft.y - cover.bottomRight.y).toBeGreaterThan(.5);
  });
}
