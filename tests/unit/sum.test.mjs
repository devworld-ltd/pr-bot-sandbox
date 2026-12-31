import { test } from "node:test";
import assert from "node:assert/strict";
import { sum } from "../../src/sum.mjs";

test("sum은 두 수를 더해 돌려준다", () => {
  assert.equal(sum(2, 3), 5);
  assert.equal(sum(-1, 1), 0);
});

test("sum은 첫째 인수가 숫자가 아니면 TypeError를 던진다", () => {
  assert.throws(() => sum("1", 2), TypeError);
  assert.throws(() => sum(null, 2), TypeError);
  assert.throws(() => sum(undefined, 2), TypeError);
});

test("sum은 둘째 인수가 숫자가 아니면 TypeError를 던진다", () => {
  assert.throws(() => sum(1, "2"), TypeError);
  assert.throws(() => sum(1, {}), TypeError);
  assert.throws(() => sum(1), TypeError);
});
