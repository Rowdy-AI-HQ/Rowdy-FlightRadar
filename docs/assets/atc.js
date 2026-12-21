// Rowdy FlightRadar ATC audio.
// LiveATC.net streams are NOT embedded (their terms restrict rebroadcast /
// embedding). Play opens the airport's LiveATC page in a new tab where the
// real-time audio plays; Pause/Stop closes that tab. Clearly labeled link-out.
(function () {
  var AIRPORTS = [
    ["KDFW", "DFW — Dallas/Fort Worth, TX"], ["KORD", "ORD — Chicago O'Hare, IL"],
    ["KATL", "ATL — Atlanta, GA"], ["KLAX", "LAX — Los Angeles, CA"],
    ["KJFK", "JFK — New York, NY"], ["KDEN", "DEN — Denver, CO"],
    ["KSFO", "SFO — San Francisco, CA"], ["KMIA", "MIA — Miami, FL"],
    ["KBOS", "BOS — Boston, MA"], ["KSEA", "SEA — Seattle, WA"],
    ["KPHX", "PHX — Phoenix, AZ"], ["KIAH", "IAH — Houston, TX"],
    ["KLAS", "LAS — Las Vegas, NV"], ["KMCO", "MCO — Orlando, FL"],
    ["KEWR", "EWR — Newark, NJ"], ["KCLT", "CLT — Charlotte, NC"]
  ];
  var select = document.querySelector("[data-atc-airport]");
  if (!select) return;
  var playBtn = document.querySelector("[data-atc-play]");
  var pauseBtn = document.querySelector("[data-atc-pause]");
  var status = document.querySelector("[data-atc-status]");
  var link = document.querySelector("[data-atc-link]");
  var playerTab = null;
  AIRPORTS.forEach(function (a) {
    var opt = document.createElement("option");
    opt.value = a[0]; opt.textContent = a[1];
    select.appendChild(opt);
  });
  function url() { return "https://www.liveatc.net/search/?icao=" + select.value; }
  function label() { return select.options[select.selectedIndex].textContent; }
  function update() {
    if (link) { link.href = url(); link.textContent = "Open " + label() + " on LiveATC.net ↗"; }
    if (status && !playerTab) status.textContent = "Ready: " + label() + " — press Play ATC to open real-time audio on LiveATC.net (external).";
  }
  select.addEventListener("change", update);
  if (playBtn) playBtn.addEventListener("click", function () {
    playerTab = window.open(url(), "rowdy-atc");
    if (status) status.innerHTML = "🎧 Playing (external): <strong>" + label() + "</strong> on LiveATC.net — pick a feed there (Tower/Ground/Approach). Press Pause / Stop here to close it.";
    playBtn.disabled = true;
    if (pauseBtn) pauseBtn.disabled = false;
  });
  if (pauseBtn) pauseBtn.addEventListener("click", function () {
    if (playerTab && !playerTab.closed) playerTab.close();
    playerTab = null;
    if (status) status.textContent = "⏸ Stopped. Select an airport and press Play ATC to listen again.";
    playBtn.disabled = false;
    pauseBtn.disabled = true;
  });
  update();
})();
