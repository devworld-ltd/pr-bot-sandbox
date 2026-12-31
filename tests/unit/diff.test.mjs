import assert from "node:assert/strict";
import { test } from "node:test";
import { diff } from "../../src/diff.mjs";

test("첫째 수에서 둘째 수를 뺀다", () => {
  assert.equal(diff(5, 3), 2);
  assert.equal(diff(3, 5), -2);
});

test("첫째 인자가 숫자가 아니면 TypeError를 던진다", () => {
  for (const bad of ["5", null, undefined, {}]) assert.throws(() => diff(bad, 3), TypeError);
});

test("둘째 인자가 숫자가 아니면 TypeError를 던진다", () => {
  for (const bad of ["3", null, {}]) assert.throws(() => diff(5, bad), TypeError);
  assert.throws(() => diff(5), TypeError);
});
