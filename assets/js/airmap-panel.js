// Rowdy AirMap detail-panel helpers (original). Browser global + Node export.
(function (root) {
  function progressPercent(flownKm, remainKm) { var t = flownKm + remainKm; return t ? Math.round(flownKm / t * 100) : 0; }
  function actionBarHtml() { return ["3D","Route","More","Follow","Share"].map(function (l) { return '<button type="button" data-am="' + l.toLowerCase() + '">' + l + "</button>"; }).join(""); }
  var api = { progressPercent: progressPercent, actionBarHtml: actionBarHtml };
  if (typeof module !== "undefined") module.exports = api;
  root.RowdyAirMapPanel = api;
})(typeof window !== "undefined" ? window : globalThis);
