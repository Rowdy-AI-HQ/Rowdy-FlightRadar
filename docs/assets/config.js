// Rowdy FlightRadar configuration.
//
// APPLE MAPS (MapKit JS) - ACTION NEEDED FROM JI:
// Paste a MapKit JS token (JWT) below to switch the map from the labeled
// OpenStreetMap fallback to real Apple Maps. How Ji gets one:
//   1. Apple Developer account (developer.apple.com) - paid membership.
//   2. Certificates, Identifiers & Profiles -> Identifiers -> create a
//      Maps ID (e.g. maps.com.rowdyai.flightradar).
//   3. Keys -> create a key with MapKit JS enabled; download the .p8 key
//      (only downloadable once) and note the Key ID + Team ID.
//   4. Sign a JWT: header {alg:"ES256", kid:KEY_ID, typ:"JWT"},
//      payload {iss:TEAM_ID, iat:now, exp:now+180days, origin:"https://rowdy-ai-hq.github.io"}
//      signed with the .p8 private key. Apple docs: "Creating a Maps Token".
//   5. Paste that JWT as MAPKIT_TOKEN below and commit. The site then loads
//      MapKit JS from Apple and renders real Apple Maps with plane annotations.
// SECURITY: never commit the .p8 private key. The JWT is short-lived and
// origin-restricted; regenerate before it expires (ideally server-side).
window.ROWDY_CONFIG = {
  MAPKIT_TOKEN: "", // <-- Ji: paste MapKit JS JWT here
  REFRESH_MS: 20000, // real-time ADS-B refresh interval
  CENTER: { lat: 39.5, lon: -98.35 },
};
window.ROWDY_MAPKIT_TOKEN = window.ROWDY_CONFIG.MAPKIT_TOKEN;
