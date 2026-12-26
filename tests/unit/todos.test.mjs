import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../../src/server.mjs";
import { Todos } from "../../src/todos.mjs";

test("완료·되돌리기 주소는 바뀐 할 일을 주고, 없는 번호면 404다", async (t) => {
  const app = createApp();
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  t.after(() => app.close());
  const call = async (method, path, body) => {
    const res = await fetch(`http://127.0.0.1:${app.address().port}${path}`, { method, body });
    return [res.status, await res.json()];
  };
  const item = { id: 1, title: "우유 사기" };

  assert.deepEqual(await call("POST", "/todos", JSON.stringify({ title: "우유 사기" })), [201, { ...item, done: false }]);
  assert.deepEqual(await call("POST", "/todos/1/complete"), [200, { ...item, done: true }]);
  assert.deepEqual(await call("GET", "/todos"), [200, { items: [{ ...item, done: true }] }]);
  assert.deepEqual(await call("POST", "/todos/1/reopen"), [200, { ...item, done: false }]);
  assert.deepEqual(await call("GET", "/todos"), [200, { items: [{ ...item, done: false }] }]);
  for (const action of ["complete", "reopen"]) {
    assert.deepEqual(await call("POST", `/todos/2/${action}`), [404, { error: "없는 할 일입니다" }]);
  }
});

test("할 일을 추가하면 번호를 붙여 목록에 넣는다", () => {
  const todos = new Todos();
  assert.deepEqual(todos.add(" 우유 사기 "), { id: 1, title: "우유 사기", done: false });
  assert.equal(todos.add("책 읽기").id, 2);
  assert.deepEqual(todos.list().map((t) => t.title), ["우유 사기", "책 읽기"]);
});

test("제목이 비었거나 100자를 넘으면 추가하지 않는다", () => {
  const todos = new Todos();
  for (const bad of ["", "  ", undefined, 3, "가".repeat(101)]) assert.equal(todos.add(bad), null);
  assert.deepEqual(todos.list(), []);
});

test("할 일 하나만 완료로 바꾸고 다시 되돌린다", () => {
  const todos = new Todos();
  todos.add("우유 사기");
  todos.add("책 읽기");
  const done = () => todos.list().map((t) => t.done);
  assert.deepEqual(done(), [false, false]);
  assert.deepEqual(todos.setDone(1, true), { id: 1, title: "우유 사기", done: true });
  assert.deepEqual(done(), [true, false]);
  assert.equal(todos.setDone(1, true).done, true);
  assert.equal(todos.setDone(1, false).done, false);
  assert.equal(todos.setDone(1, false).done, false);
  assert.deepEqual(done(), [false, false]);
});

test("없는 번호의 완료 여부는 바꾸지 않는다", () => {
  const todos = new Todos();
  todos.add("우유 사기");
  assert.equal(todos.setDone(2, true), null);
  assert.equal(todos.setDone(2, false), null);
  assert.equal(todos.list()[0].done, false);
});
