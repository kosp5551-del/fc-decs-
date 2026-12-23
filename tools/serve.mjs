// 개발용 서버. 옵션이 없으면 실제 Firebase에 연결합니다.
//   --mock   가짜 Firebase로 공유 모드를 시험합니다.
//   --local  이 브라우저에만 저장하는 모드로 엽니다.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { DataTree } from "../js/storage/DataTree.js";

const ROOT = normalize(fileURLToPath(new URL("..", import.meta.url)));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };

/** 메모리에만 저장하는 가짜 Firebase */
class MockDatabase {
  #rooms = new Map();

  #room(id) {
    if (!this.#rooms.has(id)) this.#rooms.set(id, { tree: new DataTree(), listeners: new Set() });
    return this.#rooms.get(id);
  }

  async handle(id, request, response) {
    const room = this.#room(id);
    if (request.method === "PATCH") {
      let body = "";
      for await (const chunk of request) body += chunk;
      const changes = JSON.parse(body);
      room.tree.patch(changes);
      for (const listener of room.listeners) MockDatabase.#send(listener, "patch", changes);
      response.end(body);
      return;
    }
    response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
    MockDatabase.#send(response, "put", room.tree);
    room.listeners.add(response);
    request.on("close", () => room.listeners.delete(response));
  }

  static #send(response, event, data) {
    response.write(`event: ${event}\ndata: ${JSON.stringify({ path: "/", data })}\n\n`);
  }
}

async function sendFile(pathname, response) {
  try {
    const file = normalize(join(ROOT, decodeURIComponent(pathname === "/" ? "/index.html" : pathname)));
    if (!file.startsWith(ROOT) || file.includes(`${sep}.git`)) throw new Error("forbidden");
    const content = await readFile(file);
    response.writeHead(200, {
      "Content-Type": `${TYPES[extname(file)] ?? "application/octet-stream"}; charset=utf-8`,
      "Cache-Control": "no-store",
    });
    response.end(content);
  } catch {
    response.writeHead(404).end("Not found");
  }
}

const database = process.argv.includes("--mock") ? new MockDatabase() : null;
const configOverride = database ? "location.origin" : process.argv.includes("--local") ? '""' : null;
const port = Number(process.env.PORT) || 4173;

createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://localhost");
  const room = database && /^\/rooms\/([^/]+)\.json$/.exec(pathname)?.[1];
  if (room) return database.handle(room, request, response);
  if (configOverride && pathname === "/js/config.js") {
    response.writeHead(200, { "Content-Type": TYPES[".js"], "Cache-Control": "no-store" });
    return response.end(`export const DATABASE_URL = ${configOverride};`);
  }
  return sendFile(pathname, response);
}).listen(port, "127.0.0.1", () => console.log(`http://localhost:${port}${database ? " (공유 모드 시험)" : ""}`));
