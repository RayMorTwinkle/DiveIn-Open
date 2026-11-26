import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createServer } from "../server.mjs";
import clock from "../docs/clock.js";

async function fixture(t) {
  let time = 0;
  const server = createServer({ now: () => time });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = "http://127.0.0.1:" + server.address().port;
  const api = async (path, options) => {
    const res = await fetch(origin + path, options);
    return { status: res.status, data: await res.json() };
  };
  const post = (body) => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  async function open() {
    const { status, data } = await api("/api/rooms", post({}));
    assert.equal(status, 201);
    assert.match(data.code, /^\d{6}$/);
    return "/api/rooms/" + data.code;
  }
  return { origin, api, post, open, advance: ms => { time += ms; } };
}

test("在一次回调中跨过整段专注，抵达截止点后可重新开始", () => {
  const running = clock.transition(clock.initial(), "start", 1000);
  assert.equal(clock.remaining(running, 1000 + 667123), 832877);
  assert.equal(clock.remaining(running, 1000 + 1700000), 0);
  const next = clock.transition(running, "start", 1900000);
  assert.equal(clock.remaining(next, 1900000), clock.durations.focus);
});

test("加入者与创建者共享快照；暂停后再继续保留毫秒余量", async (t) => {
  const f = await fixture(t);
  const path = await f.open();
  const start = await f.api(path, f.post({ action: "start", revision: 0 }));
  f.advance(42557);
  const guest = await f.api(path);
  assert.deepEqual(guest.data.state, start.data.state);
  assert.equal(clock.remaining(guest.data.state, guest.data.now), 1457443);
  const pause = await f.api(path, f.post({ action: "pause", revision: 1 }));
  f.advance(9000);
  const resume = await f.api(path, f.post({ action: "start", revision: 2 }));
  assert.equal(clock.remaining(resume.data.state, resume.data.now), pause.data.state.left);
});

test("两个同版本命令并发时只接受一个，迟到或重发可取回权威状态", async (t) => {
  const f = await fixture(t);
  const path = await f.open();
  const commands = await Promise.all(["short", "long"].map(action => f.api(path, f.post({ action, revision: 0 }))));
  assert.deepEqual(commands.map(x => x.status).sort(), [200, 409]);
  assert.deepEqual(commands[0].data.state, commands[1].data.state);
  const replay = await f.api(path, f.post({ action: "start", revision: 0 }));
  assert.equal(replay.status, 409);
  assert.equal(replay.data.state.revision, 1);
});

test("房间彼此隔离；空闲回收；未知操作无副作用", async (t) => {
  const f = await fixture(t);
  const a = await f.open();
  const b = await f.open();
  await f.api(a, f.post({ action: "short", revision: 0 }));
  assert.equal((await f.api(b)).data.state.mode, "focus");
  assert.equal((await f.api(a, f.post({ action: "other", revision: 1 }))).status, 400);
  assert.equal((await f.api(a)).data.state.revision, 1);
  f.advance(86400001);
  assert.equal((await f.api(a)).status, 404);
});

test("本地入口启用同网控件，文件服务支持媒体范围读取", async (t) => {
  const { origin } = await fixture(t);
  const page = await fetch(origin);
  assert.match(await page.text(), /name="divein-host" content="lan"/);
  const range = await fetch(origin + "/clock.js", { headers: { Range: "bytes=0-9" } });
  assert.equal(range.status, 206);
  assert.equal((await range.arrayBuffer()).byteLength, 10);
  assert.equal((await fetch(origin + "/server.mjs")).status, 404);
});
