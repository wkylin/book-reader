import assert from "node:assert/strict";
import test from "node:test";
import { silenceThreeClockWarning } from "../src/infrastructure/threeWarnings.ts";

test("silences only the three Clock deprecation warning", () => {
  const calls = [];
  const target = { warn: (...args) => calls.push(args) };
  silenceThreeClockWarning(target);
  silenceThreeClockWarning(target);
  target.warn("THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.");
  target.warn("THREE.WebGLRenderer: something else", { detail: 1 });
  assert.deepEqual(calls, [["THREE.WebGLRenderer: something else", { detail: 1 }]]);
});
