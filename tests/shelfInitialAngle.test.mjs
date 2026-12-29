import assert from "node:assert/strict";
import { access, readFile, realpath } from "node:fs/promises";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import config from "../vite.config.ts";

test("InteractiveBook is consumed through public APIs without build-time adapters", async () => {
  assert.equal(config.plugins.some((entry) => /interactive-book/i.test(entry.name ?? "")), false);
  assert.equal("optimizeDeps" in config && "rolldownOptions" in (config.optimizeDeps ?? {}), false);
  await assert.rejects(access(fileURLToPath(new URL("../build/interactiveBookAdapters.ts", import.meta.url))));

  const mediaPath = await realpath(fileURLToPath(import.meta.resolve("@w.ui/wui-react/media")));
  const source = await readFile(mediaPath, "utf8");
  assert.doesNotMatch(source, /miniCssF|esm-styles\//);
  for (const token of [
    "data-book-source-index",
    "data-book-source-offset",
    "data-book-source-end",
    "data-book-selectable",
    "data-book-pan",
    "data-book-reading-settings-trigger",
  ]) {
    assert.ok(source.includes(token), `installed InteractiveBook must expose ${token}`);
  }
  const css = await readFile(fileURLToPath(import.meta.resolve("@w.ui/wui-react/style.css")), "utf8");
  assert.match(css, /wui-hardcoverScene-module__scene--/);
});
