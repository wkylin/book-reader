import assert from "node:assert/strict";
import test from "node:test";
import { createLibrarySaveQueue } from "../src/app/librarySaveQueue.ts";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

test("library snapshots are saved in submission order", async () => {
  const firstStarted = deferred();
  const finishFirst = deferred();
  const calls = [];
  const enqueue = createLibrarySaveQueue(async (books) => {
    calls.push(books);
    if (calls.length === 1) {
      firstStarted.resolve();
      await finishFirst.promise;
    }
  });
  const first = [{ id: "old" }];
  const second = [{ id: "new" }];
  const firstSave = enqueue(first);
  const secondSave = enqueue(second);
  await firstStarted.promise;
  await Promise.resolve();
  assert.deepEqual(calls, [first]);
  finishFirst.resolve();
  await Promise.all([firstSave, secondSave]);
  assert.deepEqual(calls, [first, second]);
});

test("a failed write is reported and does not block later saves", async () => {
  const calls = [];
  const enqueue = createLibrarySaveQueue(async (books) => {
    calls.push(books[0].id);
    if (books[0].id === "bad") throw new Error("storage unavailable");
  });
  const failed = enqueue([{ id: "bad" }]);
  const later = enqueue([{ id: "good" }]);
  await assert.rejects(failed, /storage unavailable/);
  await later;
  assert.deepEqual(calls, ["bad", "good"]);
});

test("pending snapshots coalesce into the latest write while the first is in flight", async () => {
  const firstStarted = deferred();
  const finishFirst = deferred();
  const lastStarted = deferred();
  const finishLast = deferred();
  const calls = [];
  const enqueue = createLibrarySaveQueue(async (books) => {
    calls.push(books[0].id);
    if (calls.length === 1) {
      firstStarted.resolve();
      await finishFirst.promise;
    } else {
      lastStarted.resolve();
      await finishLast.promise;
    }
  });
  const first = enqueue([{ id: "first" }]);
  await firstStarted.promise;
  let secondDone = false;
  let thirdDone = false;
  const second = enqueue([{ id: "second" }]).then(() => { secondDone = true; });
  const third = enqueue([{ id: "third" }]).then(() => { thirdDone = true; });
  finishFirst.resolve();
  await lastStarted.promise;
  assert.deepEqual(calls, ["first", "third"]);
  assert.equal(secondDone, false);
  assert.equal(thirdDone, false);
  finishLast.resolve();
  await Promise.all([first, second, third]);
  assert.equal(secondDone, true);
  assert.equal(thirdDone, true);
});

test("a failed coalesced write rejects every caller waiting for it", async () => {
  const started = deferred();
  const finishFirst = deferred();
  const enqueue = createLibrarySaveQueue(async (books) => {
    if (books[0].id === "first") {
      started.resolve();
      await finishFirst.promise;
    } else {
      throw new Error("quota exceeded");
    }
  });
  const first = enqueue([{ id: "first" }]);
  await started.promise;
  const second = enqueue([{ id: "second" }]);
  const third = enqueue([{ id: "third" }]);
  const errors = Promise.all([
    assert.rejects(second, /quota exceeded/),
    assert.rejects(third, /quota exceeded/),
  ]);
  finishFirst.resolve();
  await Promise.all([first, errors]);
});
