const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname, "../assets/experiments.js"), "utf8");
let now = 100000;
const record = { id: "history", mode: "simulation", status: "done", offset: 100, anchor: 0, speed: 24 };
const original = JSON.stringify(record);
const ctx = {
  Date: { now: () => now },
  R: { manual: () => false },
  C: {
    clone: value => JSON.parse(JSON.stringify(value)),
    duration: () => 100,
    elapsed: r => Math.min(100, r.offset + (r.status === "running" ? (now - r.anchor) / 1000 * r.speed : 0))
  },
  current: () => ({ r: record }),
  refreshLive: () => {},
};
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
vm.createContext(ctx);
vm.runInContext(section("  let replay=null;", "  function stashDraft") +
  section("  function toggleReplay", "  function replayControls") +
  section("  function seekReplay", "  function stepper") +
  ";globalThis.actions={toggleReplay,seekReplay,get:()=>replay};", ctx);
const { actions, C } = ctx;
actions.toggleReplay(record);
let r = actions.get().run;
assert.equal(r.speed, 1);
assert.equal(C.elapsed(r), 0);
now += 3500;
actions.toggleReplay(record);
assert.equal(r.status, "paused");
assert.equal(C.elapsed(r), 3.5);
now += 5000;
assert.equal(C.elapsed(r), 3.5, "Paused playback stays frozen");
actions.seekReplay(60);
assert.equal(r.status, "paused", "Scrubbing preserves pause");
actions.toggleReplay(record);
now += 2000;
assert.equal(C.elapsed(r), 62, "Resume continues from the selected position");
actions.seekReplay(70);
assert.equal(r.status, "running", "Scrubbing during playback keeps playing");
actions.seekReplay(100);
assert.equal(r.status, "done");
actions.toggleReplay(record);
assert.equal(C.elapsed(actions.get().run), 0, "Play at the end restarts");
assert.equal(JSON.stringify(record), original, "Playback never changes the historical record");
assert.doesNotMatch(source, /replay-return/);
console.log("PASS: replay pause/resume, scrub states, restart and historical data isolation.");
