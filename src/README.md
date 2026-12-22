# src - Rowdy AirMap source helpers

Shared, tested flight math: haversine distance, route progress,
dedupe-by-hex (worldwide proxy), nearest airport, formatting.

- flight-utils.js - pure functions, no dependencies.
- The deployed website lives in docs/ (GitHub Pages) and bundles the
  same formulas in docs/assets/airmap.js so it works with no build step.
- Tests: npm test from the repo root (see tests/).
