// 할 일 완료 표시 e2e. 떠 있는 서버(127.0.0.1:PORT)를 HTTP로 부른다.
// 서버의 목록은 시험끼리 함께 쓰므로 직접 추가한 항목의 번호로만 판단한다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const BASE = `http://127.0.0.1:${process.env.PORT || 3000}`;
const NOT_FOUND = { error: "없는 할 일입니다" };

async function call(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  return { status: res.status, body: await res.json() };
}

async function addTodo(label) {
  const title = `${label} ${randomUUID()}`;
  const res = await call("POST", "/todos", { title });
  assert.equal(res.status, 201);
  assert.ok(Number.isInteger(res.body.id));
  assert.deepEqual(res.body, { id: res.body.id, title, done: false });
  return res.body;
}

const complete = (id) => call("POST", `/todos/${id}/complete`);
const reopen = (id) => call("POST", `/todos/${id}/reopen`);

async function listItems() {
  const res = await call("GET", "/todos");
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.items));
  return res.body.items;
}

/** 목록에서 번호가 같은 항목이 하나뿐인지 확인하고 돌려준다 */
function pick(items, id) {
  const found = items.filter((t) => t.id === id);
  assert.equal(found.length, 1, `번호 ${id}인 항목은 하나여야 한다`);
  return found[0];
}

async function assertDone(todo, done) {
  assert.deepEqual(pick(await listItems(), todo.id), { id: todo.id, title: todo.title, done });
}

function assertMarked(res, todo, done) {
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { id: todo.id, title: todo.title, done });
}

async function missingId() {
  const items = await listItems();
  return Math.max(0, ...items.map((t) => t.id)) + 1_000_000;
}

test("SC-1 새로 추가한 할 일은 완료가 아니고, 목록의 모든 항목에 참/거짓 done이 있다", async () => {
  const a = await addTodo("SC-1");

  const items = await listItems();
  for (const item of items) assert.equal(typeof item.done, "boolean", `번호 ${item.id}의 done`);
  assert.deepEqual(pick(items, a.id), { id: a.id, title: a.title, done: false });

  // POST /todos 의 실패 경우(기존 동작): 빈 제목은 400
  const invalid = await call("POST", "/todos", { title: "" });
  assert.equal(invalid.status, 400);
  assert.deepEqual(Object.keys(invalid.body), ["error"]);
  assert.equal(typeof invalid.body.error, "string");
});

test("SC-2 완료 표시를 하면 목록에서 완료로 나온다", async () => {
  const a = await addTodo("SC-2");

  assertMarked(await complete(a.id), a, true);
  await assertDone(a, true);
});

test("SC-3 완료한 할 일을 되돌리면 완료가 아닌 것으로 나오고, 다시 완료할 수 있다", async () => {
  const a = await addTodo("SC-3");
  assertMarked(await complete(a.id), a, true);
  await assertDone(a, true);

  assertMarked(await reopen(a.id), a, false);
  await assertDone(a, false);

  assertMarked(await complete(a.id), a, true);
  await assertDone(a, true);
});

test("SC-4 하나를 완료하거나 되돌려도 다른 할 일의 완료 여부는 그대로다", async () => {
  const a = await addTodo("SC-4 A");
  const b = await addTodo("SC-4 B");
  const c = await addTodo("SC-4 C");
  const doneOf = async () => {
    const items = await listItems();
    return [a, b, c].map((t) => pick(items, t.id).done);
  };
  assertMarked(await complete(c.id), c, true);

  assertMarked(await complete(a.id), a, true);
  assert.deepEqual(await doneOf(), [true, false, true]);

  assertMarked(await reopen(a.id), a, false);
  assert.deepEqual(await doneOf(), [false, false, true]);
});

test("SC-5 이미 완료인 할 일에 다시 완료 표시를 해도 성공한다", async () => {
  const a = await addTodo("SC-5");
  assertMarked(await complete(a.id), a, true);

  assertMarked(await complete(a.id), a, true);
  await assertDone(a, true);
});

test("SC-6 완료가 아닌 할 일을 되돌려도 성공한다", async () => {
  const a = await addTodo("SC-6");

  assertMarked(await reopen(a.id), a, false);
  await assertDone(a, false);
});

test("SC-7 없는 번호에 완료 표시를 요청하면 404다", async () => {
  const a = await addTodo("SC-7");
  const n = await missingId();

  const res = await complete(n);
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, NOT_FOUND);

  assert.ok(!(await listItems()).some((t) => t.id === n));
  await assertDone(a, false);
});

test("SC-8 없는 번호에 되돌리기를 요청하면 404다", async () => {
  const a = await addTodo("SC-8");
  assertMarked(await complete(a.id), a, true);
  const n = await missingId();

  const res = await reopen(n);
  assert.equal(res.status, 404);
  assert.deepEqual(res.body, NOT_FOUND);

  assert.ok(!(await listItems()).some((t) => t.id === n));
  await assertDone(a, true);
});

test("SC-9 형식이 다른 번호로 요청하면 404이고 어떤 할 일도 바뀌지 않는다", async () => {
  const a = await addTodo("SC-9");

  for (const id of ["0", "abc", `0${a.id}`]) {
    for (const action of ["complete", "reopen"]) {
      const res = await call("POST", `/todos/${id}/${action}`);
      assert.equal(res.status, 404, `${id}/${action}`);
      assert.equal(typeof res.body.error, "string", `${id}/${action}`);
    }
  }
  await assertDone(a, false);
});
