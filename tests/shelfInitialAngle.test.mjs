import assert from "node:assert/strict";
import { readFile, realpath } from "node:fs/promises";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import config, { extendCoverArtworkToBookJoint, extendInteractiveBookInitialAngles, extendInteractiveBookReadingLocations } from "../vite.config.ts";

test("InteractiveBook accepts the shelf angle on its initial render", async () => {
  const path = await realpath(fileURLToPath(import.meta.resolve("@w.ui/wui-react/media")));
  const source = await readFile(path, "utf8");
  const plugin = extendInteractiveBookInitialAngles();
  const transformed = await plugin.transform.call({ error(message) { throw new Error(message); } }, source, path);
  assert.equal(typeof transformed, "string");

  const clamps = transformed.match(/vn=Number\.isFinite\(ke\)\?([^:]+):4,xn=Number\.isFinite\(we\)\?([^:]+):24/);
  assert.ok(clamps, "the installed component's initial-angle calculation must be present");
  const initialAngles = new Function("ke", "we", `return [${clamps[1]}, -(${clamps[2]})]`);
  assert.deepEqual(initialAngles(-7.75, -81), [-7.75, 81]);
  assert.deepEqual(initialAngles(6, 24), [6, -24]);

  assert.ok(config.plugins.some((entry) => entry.name === plugin.name));
  assert.ok(config.optimizeDeps.rolldownOptions.plugins.some((entry) => entry.name === plugin.name));
});

test("the cover artwork continues across the 3D book joint", async () => {
  const mediaPath = await realpath(fileURLToPath(import.meta.resolve("@w.ui/wui-react/media")));
  const path = join(dirname(mediaPath), "chunks/597.922393c6.js");
  const source = await readFile(path, "utf8");
  const plugin = extendCoverArtworkToBookJoint();
  const transformed = await plugin.transform.call({ error(message) { throw new Error(message); } }, source, path);
  assert.equal(typeof transformed, "string");
  assert.ok(transformed.includes('new h({map:$,color:$?"#fff":I,roughness:.92,side:c})'));
  assert.ok(transformed.includes("4===i?Math.max(0,Math.min(1,(n-M)/(T-M)))"));
  assert.ok(config.plugins.some((entry) => entry.name === plugin.name));
  assert.ok(config.optimizeDeps.rolldownOptions.plugins.some((entry) => entry.name === plugin.name));
});

test("InteractiveBook adapter resolves exact source faces and continuation offsets", async () => {
  const path = await realpath(fileURLToPath(import.meta.resolve("@w.ui/wui-react/media")));
  const source = await readFile(path, "utf8");
  const plugin = extendInteractiveBookReadingLocations();
  const transformed = await plugin.transform.call({ error(message) { throw new Error(message); } }, source, path);
  assert.equal(typeof transformed, "string");
  const resolver = transformed.match(/const qiyueResolveFace=(position=>\{[\s\S]*?\n\});/);
  assert.ok(resolver, "source face resolver must be applied");
  const resolve = new Function("Ri", "position", `return (${resolver[1]})(position)`);
  const faces = [{ sourceIndex: 0, start: 0 }, { sourceIndex: 0, start: 90 }, { sourceIndex: 1, start: 0 }, { sourceIndex: 2, start: 0 }];
  assert.equal(resolve(faces, { index: 0, offset: 89 }), 0);
  assert.equal(resolve(faces, { index: 0, offset: 90 }), 1);
  assert.equal(resolve(faces, { index: 1, offset: 0 }), 2);
  assert.equal(resolve(faces, { index: 2, offset: 0 }), 3);
  assert.ok(transformed.includes("flipToSource:position"));
  assert.ok(config.plugins.some((entry) => entry.name === plugin.name));
  assert.ok(config.optimizeDeps.rolldownOptions.plugins.some((entry) => entry.name === plugin.name));
});
