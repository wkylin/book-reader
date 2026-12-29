import { expect, test } from "@playwright/test";
import JSZip from "jszip";

async function illustratedEpub() {
  const zip = new JSZip();
  zip.file("mimetype", "application/epub+zip");
  zip.file("META-INF/container.xml", `<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
    <rootfiles><rootfile full-path="EPUB/book.opf" media-type="application/oebps-package+xml"/></rootfiles>
  </container>`);
  zip.file("EPUB/book.opf", `<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id">
    <metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">garden</dc:identifier>
    <dc:title>图解花园</dc:title><dc:language>zh-CN</dc:language></metadata><manifest>
    <item id="chapter" href="chapters/garden.xhtml" media-type="application/xhtml+xml"/>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="picture" href="images/sprout.svg" media-type="image/svg+xml"/></manifest>
    <spine><itemref idref="chapter"/></spine></package>`);
  zip.file("EPUB/nav.xhtml", `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
    <head><title>索引</title></head><body><nav epub:type="toc"><ol>
    <li><a href="chapters/garden.xhtml">播种</a></li>
    <li><a href="chapters/garden.xhtml#sprout">嫩芽插图</a></li>
    <li><a href="chapters/garden.xhtml#legend">生长说明</a></li>
    </ol></nav></body></html>`);
  zip.file("EPUB/chapters/garden.xhtml", `<html xmlns="http://www.w3.org/1999/xhtml"><head><title>播种</title></head>
    <body><p>泥土中的种子开始生长。</p><figure id="sprout"><img src="../images/sprout.svg" alt="一片绿色的新叶"/>
    <figcaption id="legend">图一　新叶舒展开来。</figcaption></figure><p>第二天再次浇水。</p></body></html>`);
  zip.file("EPUB/images/sprout.svg", `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80">
    <ellipse cx="60" cy="40" rx="44" ry="22" fill="green"/></svg>`);
  return zip.generateAsync({ type: "nodebuffer" });
}

test("EPUB preserves the illustration, its caption and navigation anchors in reading order", async ({ page }) => {
  await page.setViewportSize({ width: 520, height: 790 });
  const missingHardcoverStyles: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/esm-styles/")) missingHardcoverStyles.push(request.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "导入书籍", exact: true }).click();
  await page.getByRole("dialog").locator('input[type="file"]').setInputFiles({
    name: "图解花园.epub", mimeType: "application/epub+zip", buffer: await illustratedEpub(),
  });
  const selection = page.getByRole("region", { name: "当前选中的书" });
  await expect(selection.getByRole("heading", { name: "图解花园" })).toBeVisible();
  await selection.getByRole("button", { name: /^(开始)?阅读$/ }).click();
  const directory = page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: "目录" });
  await directory.click();
  await page.getByRole("button", { name: /嫩芽插图.*正文片段 2/ }).click();
  const drawing = page.locator('.reader-stage-inner .book-image-page img[alt="一片绿色的新叶"]:visible').first();
  await expect(drawing).toBeVisible();
  await expect.poll(() => drawing.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(120);

  await page.getByRole("button", { name: "在当前位置夹书签" }).click();
  await directory.click();
  await page.getByRole("button", { name: /生长说明.*正文片段 3/ }).click();
  await expect(page.locator('.reader-stage-inner .book-text-body:visible').filter({ hasText: "图一　新叶舒展开来。" }).first())
    .toContainText("第二天再次浇水。");

  await page.getByRole("navigation", { name: "阅读工具" }).getByRole("button", { name: /^书签/ }).click();
  await page.getByRole("button", { name: /^跳转到/ }).click();
  await expect(drawing).toBeVisible();
  await expect(page.getByRole("button", { name: "取下当前书签" })).toBeVisible();
  expect(missingHardcoverStyles).toEqual([]);
});
