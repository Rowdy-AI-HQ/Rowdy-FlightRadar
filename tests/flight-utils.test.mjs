import test from "node:test";
import assert from "node:assert/strict";
import { haversineKm, routeProgress, dedupeByHex, nearestAirport } from "../src/flight-utils.js";

test("haversine Pensacola to Atlanta is about 430 km", () => {
  const d = haversineKm(30.473, -87.187, 33.64, -84.43);
  assert.ok(d > 380 && d < 480, String(d));
});
test("route progress midpoint is near 50 percent", () => {
  const p = routeProgress({lat:30,lon:-87}, {lat:34,lon:-84}, {lat:32,lon:-85.5});
  assert.ok(p.percent >= 40 && p.percent <= 60);
});
test("dedupe by hex keeps freshest", () => {
  const out = dedupeByHex([{hex:"abc",seen_pos:9},{hex:"abc",seen_pos:1},{hex:"def",seen_pos:2}]);
  assert.equal(out.length, 2);
  assert.equal(out.find(a => a.hex === "abc").seen_pos, 1);
});
test("nearest airport finds Pensacola", () => {
  const best = nearestAirport([{code:"PNS",lat:30.473,lon:-87.187},{code:"ATL",lat:33.64,lon:-84.43}], 30.4, -87.2);
  assert.equal(best.code, "PNS");
});
