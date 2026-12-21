// Rowdy FlightRadar - original flight tracker by Rowdy AI.
// Map: Apple MapKit JS if window.ROWDY_MAPKIT_TOKEN is set, otherwise an
// honest Apple Maps-style OpenStreetMap/Leaflet fallback (labeled, not Apple).
// Planes: original SVG airplane icon, rotated by heading; click for details.
// Flights: tries free live feeds (adsb.lol, then OpenSky); else labeled demo.
// AI chat: Rowdy APIv2 POST /chat {message, history}.
(function () {
  var APIV2 = "https://apiv2.areturns13.workers.dev";
  var DEMO = [
    { id: "ROWDY1", callsign: "ROWDY1", from: "DFW Dallas", to: "ORD Chicago", lat: 35.2, lon: -93.4, altFt: 35000, speedKt: 452, heading: 42, aircraft: "A320 (demo)" },
    { id: "PALM25", callsign: "PALM25", from: "LAX Los Angeles", to: "JFK New York", lat: 38.9, lon: -104.8, altFt: 37000, speedKt: 468, heading: 78, aircraft: "B737 (demo)" },
    { id: "JI101", callsign: "JI101", from: "IAH Houston", to: "ATL Atlanta", lat: 31.4, lon: -88.9, altFt: 33000, speedKt: 441, heading: 65, aircraft: "A321 (demo)" },
    { id: "WALLY7", callsign: "WALLY7", from: "DEN Denver", to: "SFO San Francisco", lat: 39.6, lon: -114.2, altFt: 36000, speedKt: 455, heading: 262, aircraft: "B787 (demo)" },
    { id: "BOT404", callsign: "BOT404", from: "MIA Miami", to: "BOS Boston", lat: 32.8, lon: -78.5, altFt: 34000, speedKt: 449, heading: 28, aircraft: "A330 (demo)" },
    { id: "ROWDY9", callsign: "ROWDY9", from: "SEA Seattle", to: "PHX Phoenix", lat: 42.1, lon: -117.3, altFt: 35000, speedKt: 447, heading: 158, aircraft: "B737 (demo)" }
  ];
  var flights = [], source = "demo", map = null, markers = {};
  var listEl = document.querySelector("[data-flight-list]");
  var detailEl = document.querySelector("[data-flight-detail]");
  var statusEl = document.querySelector("[data-data-status]");
  var searchEl = document.querySelector("[data-search]");
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]; }); }
  function initMap() {
    var badge = document.querySelector("[data-map-badge]");
    if (window.ROWDY_MAPKIT_TOKEN && window.mapkit) {
      if (badge) badge.textContent = "Map: Apple Maps via MapKit JS";
      return;
    }
    if (badge) badge.innerHTML = "Map: <strong>Apple Maps-style OpenStreetMap fallback</strong> (not Apple Maps). Add a MapKit JS token for real Apple Maps.";
    if (!window.L || !document.getElementById("map")) return;
    map = L.map("map", { zoomControl: false }).setView([39.5, -98.35], 4);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18
    }).addTo(map);
  }
  // Original airplane icon (drawn for Rowdy, pointing north), rotated by heading.
  function planeIcon(heading) {
    var svg = '<svg width="34" height="34" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M50 4 L58 34 L92 62 L92 72 L58 60 L58 82 L70 92 L70 98 L50 94 L30 98 L30 92 L42 82 L42 60 L8 72 L8 62 L42 34 Z" ' +
      'fill="#f5a800" stroke="#7a5200" stroke-width="3" stroke-linejoin="round"/></svg>';
    return L.divIcon({
      className: "plane-wrap",
      html: '<div class="plane-icon" style="transform:rotate(' + Math.round(heading || 0) + 'deg)">' + svg + "</div>",
      iconSize: [34, 34], iconAnchor: [17, 17]
    });
  }
  function render() {
    var q = (searchEl && searchEl.value || "").trim().toLowerCase();
    var shown = flights.filter(function (f) {
      return !q || (f.callsign + " " + (f.from || "") + " " + (f.to || "") + " " + (f.aircraft || "")).toLowerCase().includes(q);
    }).slice(0, 80);
    if (statusEl) statusEl.innerHTML = source === "live"
      ? '<span class="pill live">● LIVE</span> Live feed · ' + flights.length + " flights"
      : '<span class="pill demo">● DEMO DATA</span> Live feed unavailable · ' + flights.length + " demo flights (labeled)";
    if (listEl) listEl.innerHTML = shown.map(function (f) {
      return '<button class="flight" data-flight="' + esc(f.id) + '"><span><b>' + esc(f.callsign) + '</b><br><span class="muted">' + esc(f.from || "—") + " → " + esc(f.to || "—") + '</span></span><span class="muted">' + Math.round(f.altFt || 0).toLocaleString() + " ft<br>" + Math.round(f.speedKt || 0) + " kt</span></button>";
    }).join("") || '<p class="muted">No flights match.</p>';
    if (listEl) listEl.querySelectorAll("[data-flight]").forEach(function (b) {
      b.addEventListener("click", function () { select(b.getAttribute("data-flight"), true); });
    });
    if (map && window.L) {
      Object.keys(markers).forEach(function (k) { map.removeLayer(markers[k]); });
      markers = {};
      shown.forEach(function (f) {
        if (f.lat == null || f.lon == null) return;
        var m = L.marker([f.lat, f.lon], { icon: planeIcon(f.heading || 0), title: f.callsign }).addTo(map);
        m.bindPopup("<b>✈️ " + esc(f.callsign) + "</b><br>" + esc(f.from || "") + " → " + esc(f.to || "") + "<br>" + Math.round(f.altFt || 0).toLocaleString() + " ft · " + Math.round(f.speedKt || 0) + " kt · heading " + Math.round(f.heading || 0) + "°");
        m.on("click", function () { select(f.id, false); });
        markers[f.id] = m;
      });
    }
  }
  function select(id, pan) {
    var f = flights.find(function (x) { return x.id === id; });
    if (!f || !detailEl) return;
    detailEl.innerHTML = "<h3>✈️ " + esc(f.callsign) + "</h3>" +
      "<p><strong>" + esc(f.from || "Unknown origin") + " → " + esc(f.to || "Unknown destination") + "</strong></p>" +
      '<table><tr><td>Aircraft</td><td>' + esc(f.aircraft || "—") + "</td></tr>" +
      "<tr><td>Altitude</td><td>" + Math.round(f.altFt || 0).toLocaleString() + " ft</td></tr>" +
      "<tr><td>Speed</td><td>" + Math.round(f.speedKt || 0) + " kt</td></tr>" +
      "<tr><td>Heading</td><td>" + Math.round(f.heading || 0) + "°</td></tr>" +
      "<tr><td>Position</td><td>" + Number(f.lat).toFixed(3) + ", " + Number(f.lon).toFixed(3) + "</td></tr>" +
      "<tr><td>Data</td><td>" + (source === "live" ? "Live feed" : "Demo (labeled)") + "</td></tr></table>" +
      '<p><button class="btn" data-ask-flight>Ask Rowdy AI about this flight</button></p>';
    detailEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    var ask = detailEl.querySelector("[data-ask-flight]");
    if (ask) ask.addEventListener("click", function () {
      askAI("Tell me about flight " + f.callsign + " from " + (f.from || "?") + " to " + (f.to || "?") + ", currently at " + Math.round(f.altFt || 0) + " ft doing " + Math.round(f.speedKt || 0) + " kt. Any travel tips for this route?");
    });
    if (pan && map && f.lat != null) { map.setView([f.lat, f.lon], 6); if (markers[id]) markers[id].openPopup(); }
  }
  function parseAdsb(data) {
    return (data.ac || []).filter(function (a) { return a.lat != null && a.lon != null && a.alt_baro !== "ground"; })
      .slice(0, 250).map(function (a) {
        return { id: a.hex, callsign: (a.flight || a.r || a.hex || "").trim(), from: a.r || "", to: "",
          lat: a.lat, lon: a.lon, altFt: typeof a.alt_baro === "number" ? a.alt_baro : 0,
          speedKt: a.gs || 0, heading: a.track || 0, aircraft: a.t || "Live ADS-B" };
      });
  }
  function parseOpenSky(data) {
    return (data.states || []).filter(function (s) { return s[5] != null && s[6] != null && !s[8]; })
      .slice(0, 250).map(function (s) {
        return { id: s[0], callsign: (s[1] || s[0] || "").trim() || s[0], from: s[2] || "", to: "",
          lon: s[5], lat: s[6], altFt: (s[7] || 0) * 3.28084, speedKt: (s[9] || 0) * 1.94384,
          heading: s[10] || 0, aircraft: "Live ADS-B" };
      });
  }
  function load() {
    if (statusEl) statusEl.textContent = "Loading flights…";
    fetch("https://api.adsb.lol/v2/lat/39.5/lon/-98.35/dist/250")
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { var p = parseAdsb(d); if (!p.length) throw new Error("empty"); flights = p; source = "live"; render(); })
      .catch(function () {
        return fetch("https://opensky-network.org/api/states/all?lamin=24&lomin=-125&lamax=50&lomax=-66")
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
          .then(function (d) { var p = parseOpenSky(d); if (!p.length) throw new Error("empty"); flights = p; source = "live"; render(); });
      })
      .catch(function () { flights = DEMO.slice(); source = "demo"; render(); });
  }
  var chatLog = document.querySelector("[data-chat-log]");
  var chatForm = document.querySelector("[data-chat-form]");
  function askAI(question) {
    if (!chatLog) return;
    chatLog.textContent = "You: " + question + "\n\nRowdy AI is thinking…";
    var context = flights.slice(0, 8).map(function (f) { return f.callsign + " " + (f.from || "") + "->" + (f.to || "") + " " + Math.round(f.altFt || 0) + "ft"; }).join("; ");
    fetch(APIV2 + "/chat", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "You are Rowdy AI's flight assistant (travel/flight division; CEO Ji, Boss Wally, Manager Coding Bot). Current " + source + " flights: " + context + ".\n\nUser: " + question, history: [] })
    }).then(function (r) { return r.json(); }).then(function (d) {
      chatLog.textContent = "You: " + question + "\n\nRowdy AI: " + (d.reply || "No reply.");
    }).catch(function () {
      chatLog.textContent = "You: " + question + "\n\nRowdy AI: APIv2 is unreachable right now. The map and flight list still work.";
    });
  }
  if (chatForm) chatForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var input = chatForm.querySelector("input");
    if (input.value.trim()) { askAI(input.value.trim()); input.value = ""; }
  });
  if (searchEl) searchEl.addEventListener("input", render);
  var refresh = document.querySelector("[data-refresh]");
  if (refresh) refresh.addEventListener("click", load);
  var locate = document.querySelector("[data-locate]");
  if (locate) locate.addEventListener("click", function () {
    if (navigator.geolocation && map) navigator.geolocation.getCurrentPosition(function (p) {
      map.setView([p.coords.latitude, p.coords.longitude], 7);
    });
  });
  initMap(); load();
  setInterval(load, 60000);
})();
