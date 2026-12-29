import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../../src/server.mjs";

test("/health는 ok, service와 요청마다 새로 만든 ISO 8601 checked_at을 준다", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-01-01T00:00:00.000Z") });
  const app = createApp();
  await new Promise((resolve) => app.listen(0, "127.0.0.1", resolve));
  t.after(() => app.close());
  const health = async () => {
    const res = await fetch(`http://127.0.0.1:${app.address().port}/health`);
    return [res.status, await res.json()];
  };

  t.mock.timers.setTime(Date.parse("2026-01-02T03:04:05.006Z"));
  assert.deepEqual(await health(), [200, { ok: true, checked_at: "2026-01-02T03:04:05.006Z", service: "pr-bot-sandbox" }]);
  t.mock.timers.setTime(Date.parse("2026-01-02T03:04:06.007Z"));
  assert.deepEqual(await health(), [200, { ok: true, checked_at: "2026-01-02T03:04:06.007Z", service: "pr-bot-sandbox" }]);
});
