import assert from "node:assert/strict";
import { test } from "node:test";
import { mul } from "../../src/mul.mjs";

test("두 수를 곱한다", () => {
  assert.equal(mul(3, 4), 12);
  assert.equal(mul(-2, 5), -10);
  assert.equal(mul(0, 7), 0);
  assert.equal(mul(1.5, 2), 3);
});

test("첫째 인자가 숫자가 아니면 TypeError를 던진다", () => {
  for (const bad of ["2", null, undefined, {}]) assert.throws(() => mul(bad, 3), TypeError);
});

test("둘째 인자가 숫자가 아니면 TypeError를 던진다", () => {
  for (const bad of ["2", null, undefined, {}]) assert.throws(() => mul(3, bad), TypeError);
});
