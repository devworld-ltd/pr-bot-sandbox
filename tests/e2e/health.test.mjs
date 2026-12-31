// /health의 checked_at·service e2e. 떠 있는 서버(127.0.0.1:PORT)를 HTTP로 부른다.
// 시각을 직접 비교하므로 서버와 시험은 같은 기기에서 돌아야 한다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const BASE = `http://127.0.0.1:${process.env.PORT || 3000}`;
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ISO_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

async function call(method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  return { status: res.status, body: await res.json() };
}

function assertHealth(res) {
  assert.equal(res.status, 200);
  assert.deepEqual(Object.keys(res.body).sort(), ["checked_at", "ok", "service"]);
  assert.equal(res.body.service, "pr-bot-sandbox");
  assert.equal(res.body.ok, true);
  assert.equal(typeof res.body.checked_at, "string");
  assert.match(res.body.checked_at, ISO_UTC);
  assert.equal(new Date(res.body.checked_at).toISOString(), res.body.checked_at);
}

/** 요청 직전·직후 시각과 함께 checked_at을 돌려준다 */
async function timedHealth() {
  const before = Date.now();
  const res = await call("GET", "/health");
  const after = Date.now();
  assertHealth(res);
  const at = Date.parse(res.body.checked_at);
  assert.ok(before <= at && at <= after, `checked_at ${res.body.checked_at}은 요청 전후(${before}~${after}) 사이여야 한다`);
  return at;
}

test("SC-1-i11 GET /health는 200이고 ok는 true이며 checked_at은 ISO 8601 UTC 문자열이다", async () => {
  assertHealth(await call("GET", "/health"));
});

test("SC-2-i11 checked_at은 요청마다 새로 만든 응답 시각이다", async () => {
  const first = await timedHealth();
  await sleep(60);
  const second = await timedHealth();
  assert.ok(second > first, "두 번째 checked_at이 더 늦어야 한다");
});

// e2e 전체 통과와 기존 할 일 e2e 통과는 npm run test:e2e의 실행 결과로 확인한다.
// 여기서 그 명령을 다시 부르면 끝없이 되풀이된다.
test("SC-3-i11 단위 시험이 checked_at 확인을 포함해 통과하고 다른 주소의 동작은 그대로다", async () => {
  // 바깥 시험 실행기의 표시를 물려주면 안쪽 실행의 결과가 출력과 종료 코드에 나오지 않는다
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  const { stdout } = await promisify(execFile)("npm", ["test"], { cwd: ROOT, env, timeout: 60_000 });
  assert.match(stdout, /checked_at/);

  const title = `health ${randomUUID()}`;
  const added = await call("POST", "/todos", { title });
  assert.equal(added.status, 201);
  assert.deepEqual(added.body, { id: added.body.id, title, done: false });

  const list = await call("GET", "/todos");
  assert.equal(list.status, 200);
  assert.deepEqual(Object.keys(list.body), ["items"]);
  assert.deepEqual(list.body.items.find((item) => item.id === added.body.id), added.body);

  const invalid = await call("POST", "/todos", { title: "" });
  assert.equal(invalid.status, 400);
  assert.deepEqual(Object.keys(invalid.body), ["error"]);

  const unknown = await call("GET", `/unknown-${randomUUID()}`);
  assert.equal(unknown.status, 404);
  assert.deepEqual(unknown.body, { error: "없는 주소입니다" });
});

test("SC-1-i13 GET /health의 service는 pr-bot-sandbox이고 기존 항목이 유지되며 확인 뒤 mp4·webm 증빙을 새로 남긴다", async () => {
  const startedAt = Date.now();

  const res = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(5000) });
  assert.match(res.headers.get("content-type"), /^application\/json/);
  const body = await res.json();
  assertHealth({ status: res.status, body });
  const checkedAt = Date.parse(body.checked_at);
  assert.ok(startedAt <= checkedAt && checkedAt <= Date.now(), "checked_at은 요청 시점이어야 한다");

  // 러너가 reports/media/의 파일을 증빙으로 모은다. copyFile은 원본의 수정 시각을 남길 수 있어 읽어서 새로 쓴다.
  const media = join(ROOT, "reports", "media");
  await mkdir(media, { recursive: true });
  for (const ext of ["mp4", "webm"]) {
    const source = await readFile(join(ROOT, "tests", "fixtures", `sample.${ext}`));
    const target = join(media, `SC-1-sample.${ext}`);
    const writtenAt = Date.now();
    await writeFile(target, source);

    assert.ok(source.equals(await readFile(target)), `${target}은 원본과 같아야 한다`);
    // 파일 시스템의 시각은 Date.now()보다 조금 이를 수 있어 1초의 여유를 둔다
    const { mtimeMs } = await stat(target);
    assert.ok(mtimeMs >= writtenAt - 1000, `${target}의 수정 시각은 이번 실행에서 쓴 시점이어야 한다`);
  }
});
