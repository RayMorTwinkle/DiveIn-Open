(() => {
  "use strict";
  const $ = (selector) => document.querySelector(selector);
  const { initial, remaining, transition, durations } = window.DiveClock;
  const names = { focus: "专注", short: "短休息", long: "长休息" };
  const storageKey = "divein.open.clock.v1";
  const lan = $('meta[name="divein-host"]').content === "lan";
  function loadSolo() {
    try {
      const s = JSON.parse(localStorage.getItem(storageKey));
      if (s && Object.hasOwn(durations, s.mode) && Number.isFinite(s.left) && s.left >= 0 &&
          s.left <= durations[s.mode] && (s.until === null || Number.isFinite(s.until)) &&
          Number.isSafeInteger(s.revision) && s.revision >= 0) return s;
    } catch { /* Some file:// and privacy modes disable storage. */ }
    return initial();
  }
  let solo = loadSolo();
  let room = null;
  let roomEpoch = 0;
  let joining = false;
  let pending = false;
  let polling = false;
  let online = false;
  function current() { return room ? room.state : solo; }
  function time() { return room ? performance.now() + room.offset : Date.now(); }
  function paint() {
    const s = current();
    const left = remaining(s, time());
    const seconds = Math.ceil(left / 1000);
    const active = s.until !== null && left > 0;
    const started = active || left < durations[s.mode];
    $("#digits").textContent = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    $("#scope").textContent = (room ? "同网 · " : "单机 · ") + names[s.mode];
    $("#phase").textContent = !left ? "本段完成" : active ? "计时中" : started ? "已暂停" : "准备就绪";
    $("#toggle").textContent = active ? "暂停计时" : !left ? "再来一段" : started ? "继续计时" : "开始" + names[s.mode];
    $(".dial").classList.toggle("running", active);
    const disabled = pending || joining || Boolean(room && !online);
    $("#toggle").disabled = $("#reset").disabled = disabled;
    for (const b of document.querySelectorAll("[data-mode]")) {
      b.setAttribute("aria-pressed", String(b.dataset.mode === s.mode));
      b.disabled = disabled;
    }
  }
  function soloAction(action) {
    solo = transition(solo, action, time());
    try { localStorage.setItem(storageKey, JSON.stringify(solo)); } catch { /* Session still runs in memory. */ }
  }
  async function request(path, options) {
    const start = performance.now();
    const response = await fetch(path, { ...options, cache: "no-store", signal: AbortSignal.timeout(5000) });
    const data = await response.json();
    if (!response.ok && response.status !== 409) {
      const error = new Error(data.error || "请求失败");
      error.status = response.status;
      throw error;
    }
    const offset = data.now - (start + performance.now()) / 2;
    return { code: data.code, state: data.state, offset, start, conflict: response.status === 409 };
  }
  function post(data) {
    return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) };
  }
  function setNetwork(message) { $("#net-msg").textContent = message; }
  function accept(snap) {
    if (room && (snap.state.revision < room.state.revision ||
        (snap.state.revision === room.state.revision && snap.start < room.start))) return false;
    room = snap;
    online = true;
    return true;
  }
  function leave(message = "已回到单机计时。") {
    ++roomEpoch;
    room = null;
    online = pending = joining = false;
    $("#joined").hidden = true;
    $("#lobby").hidden = !lan;
    if (lan) history.replaceState(null, "", location.pathname);
    setNetwork(message);
    paint();
  }
  function failure(err) {
    if (err.status === 404) return leave("原房间已关闭，已恢复单机计时。");
    online = false;
    setNetwork("连接中断，暂按最后快照显示。正在重新连接…");
  }
  async function enter(code) {
    if (joining || room) return;
    joining = true;
    $("#create").disabled = $("#join button").disabled = true;
    setNetwork(code ? "正在加入…" : "正在创建…");
    paint();
    try {
      const snap = code ? await request("/api/rooms/" + code) : await request("/api/rooms", post({}));
      ++roomEpoch;
      accept(snap);
      $("#room-code").textContent = snap.code;
      $("#joined").hidden = false;
      $("#lobby").hidden = true;
      history.replaceState(null, "", "?room=" + snap.code);
      setNetwork("房间已连接，可分享当前页面地址。");
    } catch (err) { setNetwork(err.status === 404 ? "房间不存在，请检查六位房间码。" : "无法连接房间服务，请检查同网地址。"); }
    finally { joining = false; $("#create").disabled = $("#join button").disabled = false; paint(); }
  }
  async function poll() {
    if (!room || polling || pending || document.hidden) return;
    polling = true;
    const epoch = roomEpoch;
    try {
      const snap = await request("/api/rooms/" + room.code);
      if (epoch === roomEpoch && accept(snap)) setNetwork("房间已连接，可分享当前页面地址。");
    } catch (err) { if (epoch === roomEpoch) failure(err); }
    finally { polling = false; paint(); }
  }
  async function command(action) {
    if (pending || joining) return;
    if (!room) { soloAction(action); paint(); return; }
    if (!online) return;
    pending = true;
    const epoch = roomEpoch;
    paint();
    try {
      const snap = await request("/api/rooms/" + room.code, post({ action, revision: room.state.revision }));
      if (epoch === roomEpoch) {
        accept(snap);
        setNetwork(snap.conflict ? "伙伴已先更新，已载入最新计时。" : "房间计时已更新。");
      }
    } catch (err) { if (epoch === roomEpoch) failure(err); }
    finally { if (epoch === roomEpoch) pending = false; paint(); }
  }
  $("#toggle").onclick = () => command(current().until !== null && remaining(current(), time()) > 0 ? "pause" : "start");
  $("#reset").onclick = () => command("reset");
  for (const b of document.querySelectorAll("[data-mode]")) b.onclick = () => command(b.dataset.mode);
  $("#create").onclick = () => enter();
  $("#join").onsubmit = (e) => { e.preventDefault(); enter($("#code").value); };
  $("#leave").onclick = () => leave();
  $("#guide").hidden = lan;
  $("#lobby").hidden = !lan;
  const invite = new URLSearchParams(location.search).get("room");
  if (lan && /^\d{6}$/.test(invite)) enter(invite);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { poll(); paint(); } });
  window.addEventListener("pageshow", () => { poll(); paint(); });
  setInterval(poll, 1200);
  setInterval(() => { if (!document.hidden) paint(); }, 250);
  paint();

  let audio = null;
  let enabled = false;
  function setVolume() {
    const v = Number($("#volume").value) / 100;
    $("#level").textContent = $("#volume").value + "%";
    if (audio) audio.gain.gain.setTargetAtTime(enabled ? v * v * .35 : 0, audio.ctx.currentTime, .025);
  }
  function setTone() {
    if (audio) audio.filter.frequency.setTargetAtTime($("#tone").value === "deep" ? 450 : audio.ctx.sampleRate / 2, audio.ctx.currentTime, .08);
  }
  function makeAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    const ctx = new Audio();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = .707;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    return { ctx, gain, filter };
  }
  $("#listen").onclick = async () => {
    const button = $("#listen");
    button.disabled = true;
    try {
      if (!audio) audio = makeAudio();
      if (!enabled) await audio.ctx.resume();
      enabled = !enabled;
      setTone();
      setVolume();
      if (!enabled) {
        await new Promise(resolve => setTimeout(resolve, 160));
        await audio.ctx.suspend();
      }
      button.textContent = enabled ? "关闭声音" : "开启声音";
      button.setAttribute("aria-pressed", String(enabled));
      $("#audio-msg").textContent = "";
    } catch { $("#audio-msg").textContent = "此浏览器暂时无法播放声音。"; }
    finally { button.disabled = false; }
  };
  $("#tone").onchange = setTone;
  $("#volume").oninput = setVolume;
})();
