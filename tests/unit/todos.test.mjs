import assert from "node:assert/strict";
import { test } from "node:test";
import { Todos } from "../../src/todos.mjs";

test("할 일을 추가하면 번호를 붙여 목록에 넣는다", () => {
  const todos = new Todos();
  assert.deepEqual(todos.add(" 우유 사기 "), { id: 1, title: "우유 사기" });
  assert.equal(todos.add("책 읽기").id, 2);
  assert.deepEqual(todos.list().map((t) => t.title), ["우유 사기", "책 읽기"]);
});

test("제목이 비었거나 100자를 넘으면 추가하지 않는다", () => {
  const todos = new Todos();
  for (const bad of ["", "  ", undefined, 3, "가".repeat(101)]) assert.equal(todos.add(bad), null);
  assert.deepEqual(todos.list(), []);
});
