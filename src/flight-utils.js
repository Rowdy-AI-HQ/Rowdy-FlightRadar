// Rowdy AirMap shared flight math (original). Used by tests; the live
// site bundles the same formulas in docs/assets/airmap.js.
export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371, p = Math.PI / 180;
  const a = Math.sin((lat2 - lat1) * p / 2), b = Math.sin((lon2 - lon1) * p / 2);
  const h = a * a + Math.cos(lat1 * p) * Math.cos(lat2 * p) * b * b;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function routeProgress(origin, dest, pos) {
  const flownKm = haversineKm(origin.lat, origin.lon, pos.lat, pos.lon);
  const remainKm = haversineKm(pos.lat, pos.lon, dest.lat, dest.lon);
  const totalKm = flownKm + remainKm;
  return { flownKm, remainKm, totalKm, percent: totalKm ? Math.round(flownKm / totalKm * 100) : 0 };
}
export function dedupeByHex(list) {
  const byHex = new Map();
  for (const a of list || []) {
    if (!a || !a.hex) continue;
    const prev = byHex.get(a.hex);
    if (!prev || (a.seen_pos ?? 999) < (prev.seen_pos ?? 999)) byHex.set(a.hex, a);
  }
  return [...byHex.values()];
}
export function nearestAirport(airports, lat, lon) {
  let best = null, bd = Infinity;
  for (const a of airports) { const d = haversineKm(lat, lon, a.lat, a.lon); if (d < bd) { bd = d; best = { ...a, km: d }; } }
  return best;
}
export function formatFt(ft) { return ft == null ? "-" : Math.round(ft).toLocaleString("en-US") + " ft"; }
export function formatKt(kt) { return kt == null ? "-" : Math.round(kt) + " kt"; }
