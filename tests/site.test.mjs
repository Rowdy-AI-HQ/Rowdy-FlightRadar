import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { join } from "node:path";

const execFileAsync = promisify(execFile);
const read = p => readFileSync(p, "utf8");
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === ".git" || name === "node_modules") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
test("all JavaScript files parse", async () => {
  const files = walk(".").filter(p => /\.(js|mjs)$/.test(p));
  assert.ok(files.length > 5);
  for (const file of files) await execFileAsync(process.execPath, ["--check", file]);
});
test("product is Rowdy AirMap, repo URL slug kept", () => {
  assert.match(read("docs/index.html"), /<title>Rowdy AirMap/);
  assert.match(read("README.md"), /^# Rowdy AirMap/m);
  for (const f of walk("docs").concat(["README.md"])) {
    if (!/\.(html|js|md)$/.test(f)) continue;
    const text = read(f).replace(/Rowdy-FlightRadar|Flightradar24/g, "");
    assert.ok(!text.includes("FlightRadar"), f + " still says FlightRadar");
  }
});
test("detail panel, worldwide, ATC, settings, playback, bookmarks, search exist", () => {
  const js = read("docs/assets/airmap.js");
  for (const s of ["3D", "Route", "More", "Follow", "Share", "Pensacola", "liveatc.net", "v2/world", "airportPanel", "settingsPanel", "playbackPanel", "bookmarksPanel", "searchPanel", "drawTrail"]) assert.ok(js.includes(s), s);
  assert.ok(read("docs/index.html").includes("assets/airmap.js"));
});
test("professional folders have real files", () => {
  for (const p of ["src/flight-utils.js", "assets/css/airmap.css", "assets/js/airmap-panel.js", "data/airports.json", "data/airlines.json", "data/centers.json", "tests/flight-utils.test.mjs", "docs/index.html", "worker/adsb-proxy.js", "app/main.js", "app/package.json", ".github/workflows/ci.yml", ".github/workflows/release.yml"]) assert.ok(existsSync(p), p);
});
test("worker worldwide endpoint dedupes", () => {
  const w = read("worker/adsb-proxy.js");
  assert.ok(w.includes("/v2/world"));
  assert.ok(w.includes("byHex"));
});

test("audit: no placeholder/stub/repeated files, real helpers", () => {
  const files = walk(".").filter(p => !p.startsWith(".git") && !p.endsWith(".nojekyll") && !p.endsWith("tests/site.test.mjs"));
  assert.ok(files.length >= 45, "expected at least 45 real files (50 incl. dotfiles), got " + files.length);
  const seen = new Map();
  for (const f of files) {
    const text = read(f);
    assert.ok(text.trim().length > 20, f + " is empty/stub");
    assert.ok(!/lorem ipsum|TODO: implement|FIXME: stub|placeholder text/i.test(text), f + " has placeholder/stub text");
    if (/.(js|mjs|css|json)$/.test(f)) {
      assert.ok(!seen.has(text), f + " duplicates " + seen.get(text));
      seen.set(text, f);
    }
  }
  assert.match(read("assets/js/airmap-panel.js"), /actionBarHtml/);
  assert.match(read("docs/assets/airmap.js"), /Success — Cloudflare proxy live/);
  assert.match(read("docs/assets/airmap.js"), /Listen live/);
  assert.match(read("docs/assets/airmap.js"), /Happening now/);
  assert.match(read("docs/assets/flights.js"), /v2\/lat\//);
});
