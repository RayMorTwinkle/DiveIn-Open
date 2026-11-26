import http from "node:http";
import { networkInterfaces } from "node:os";
import { randomInt } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import clock from "./docs/clock.js";

const docs = fileURLToPath(new URL("./docs/", import.meta.url));
const mime = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mp4": "video/mp4", ".md": "text/plain; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".txt": "text/plain; charset=utf-8" };
const actions = new Set(["start", "pause", "reset", ...Object.keys(clock.durations)]);
const day = 86400000;

function json(res, status, value) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(value));
}
async function readJson(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1024) throw new Error("large");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}

async function serveFile(req, res, path) {
  const root = await realpath(docs);
  let file, info;
  try {
    file = await realpath(resolve(root, "." + (path === "/" ? "/index.html" : path)));
    if (!file.startsWith(root + sep)) throw new Error("outside docs");
    info = await stat(file);
    if (!info.isFile()) throw new Error("directory");
  } catch {
    return json(res, 404, { error: "文件不存在" });
  }
  const type = mime[extname(file)] ?? "application/octet-stream";
  if (file === resolve(root, "index.html")) {
    const page = (await readFile(file, "utf8")).replace('name="divein-host" content="static"', 'name="divein-host" content="lan"');
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
    return res.end(req.method === "HEAD" ? undefined : page);
  }
  // Video players use byte ranges to seek without downloading the full film again.
  const range = req.headers.range && /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
  const start = range ? Number(range[1]) : 0;
  const end = range && range[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1;
  if (range && (start > end || start >= info.size)) {
    res.writeHead(416, { "Content-Range": "bytes */" + info.size });
    return res.end();
  }
  const headers = { "Content-Type": type, "Content-Length": end - start + 1, "Accept-Ranges": "bytes" };
  if (range) headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === "HEAD" || !info.size) return res.end();
  const stream = createReadStream(file, { start, end });
  stream.on("error", () => res.destroy());
  res.on("close", () => stream.destroy());
  stream.pipe(res);
}

export function createServer({ now = () => Math.round(performance.timeOrigin + performance.now()) } = {}) {
  const rooms = new Map();
  return http.createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
      const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
      if (!path.startsWith("/api/")) {
        if (!["GET", "HEAD"].includes(req.method)) return json(res, 405, { error: "请求方式不支持" });
        return await serveFile(req, res, path);
      }
      const origin = req.headers.origin;
      if (req.method === "POST" && ((origin && new URL(origin).host !== req.headers.host) || req.headers["content-type"]?.split(";")[0] !== "application/json")) {
        return json(res, 403, { error: "请从房间页面操作" });
      }
      if (path === "/api/rooms" && req.method === "POST") {
        for (const [code, room] of rooms) if (now() - room.seen > day) rooms.delete(code);
        if (rooms.size >= 512) return json(res, 503, { error: "房间已满，请稍后再试" });
        let code;
        do { code = String(randomInt(100000, 1000000)); } while (rooms.has(code));
        const room = { state: clock.initial(), seen: now() };
        rooms.set(code, room);
        return json(res, 201, { code, state: room.state, now: now() });
      }
      const match = /^\/api\/rooms\/(\d{6})$/.exec(path);
      const room = match && rooms.get(match[1]);
      if (!room || now() - room.seen > day) return json(res, 404, { error: "房间不存在或已关闭" });
      room.seen = now();
      const snapshot = () => ({ code: match[1], state: room.state, now: now() });
      if (req.method === "GET") return json(res, 200, snapshot());
      if (req.method !== "POST") return json(res, 405, { error: "请求方式不支持" });
      let command;
      try { command = await readJson(req); } catch { return json(res, 400, { error: "无效命令" }); }
      if (!actions.has(command?.action) || !Number.isSafeInteger(command?.revision)) {
        return json(res, 400, { error: "无效命令" });
      }
      if (command.revision !== room.state.revision) return json(res, 409, snapshot());
      room.state = clock.transition(room.state, command.action, now());
      return json(res, 200, snapshot());
    } catch {
      if (!res.headersSent) json(res, 400, { error: "请求无效" });
      else res.destroy();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 4178);
  const host = process.env.HOST || "0.0.0.0";
  const server = createServer();
  server.on("error", (err) => { console.error("启动失败", err.code || err.message); process.exitCode = 1; });
  server.listen(port, host, () => {
    const bound = server.address().port;
    console.log(`DiveIn · http://localhost:${bound}`);
    if (host === "0.0.0.0") {
      for (const nic of Object.values(networkInterfaces()).flat()) {
        if (nic?.family === "IPv4" && !nic.internal) console.log(`同网设备可尝试 http://${nic.address}:${bound}`);
      }
    }
  });
}
