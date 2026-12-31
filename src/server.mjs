// 할 일 API. 주소는 README에 적는다.
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { Todos } from "./todos.mjs";

const send = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
};

async function readJson(req) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 10_000) return null;
  }
  try { return JSON.parse(text); } catch { return null; }
}

export function createApp(todos = new Todos()) {
  return createServer(async (req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    if (req.method === "GET" && pathname === "/health") return send(res, 200, { ok: true, checked_at: new Date().toISOString(), service: "pr-bot-sandbox" });
    if (req.method === "GET" && pathname === "/todos") return send(res, 200, { items: todos.list() });
    if (req.method === "POST" && pathname === "/todos") {
      const item = todos.add((await readJson(req))?.title);
      return item ? send(res, 201, item) : send(res, 400, { error: "title은 1~100자여야 합니다" });
    }
    const mark = req.method === "POST" && pathname.match(/^\/todos\/([1-9]\d*)\/(complete|reopen)$/);
    if (mark) {
      const item = todos.setDone(Number(mark[1]), mark[2] === "complete");
      return item ? send(res, 200, item) : send(res, 404, { error: "없는 할 일입니다" });
    }
    return send(res, 404, { error: "없는 주소입니다" });
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  createApp().listen(Number(process.env.PORT || 3000), "127.0.0.1");
}
