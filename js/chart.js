// Grafik garis sederhana di canvas (tanpa library, jalan offline).
function niceStep(x) {
  if (!(x > 0)) return 1;
  var e = Math.pow(10, Math.floor(Math.log10(x))), f = x / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
}
function fmtTick(v) {
  return v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v >= 0.01 ? v.toFixed(2) : v.toExponential(0);
}

// o = { labels:[n...], series:[{name,color,values:[ms|null], overflow:[bool]}], log:bool }
function drawChart(cv, o) {
  var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  cv.width = w * dpr; cv.height = h * dpr;
  var g = cv.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  var css = getComputedStyle(document.documentElement);
  var mute = css.getPropertyValue("--mute").trim(), line = css.getPropertyValue("--line").trim(), bad = css.getPropertyValue("--bad").trim();
  g.font = "12px system-ui, sans-serif";
  var L = 56, R = 12, T = 30, B = 40, pw = w - L - R, ph = h - T - B, vals = [];
  o.series.forEach(function (s) { s.values.forEach(function (v) { if (v != null) vals.push(o.log ? Math.max(v, 1e-4) : v); }); });
  if (!vals.length) { g.fillStyle = mute; g.fillText("Belum ada data", L, T + 20); return; }
  var lo, hi, ticks = [], mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
  if (o.log) {
    lo = Math.pow(10, Math.floor(Math.log10(mn))); hi = Math.pow(10, Math.ceil(Math.log10(mx)));
    if (hi <= lo) hi = lo * 10;
    for (var p = lo; p <= hi * 1.0001; p *= 10) ticks.push(p);
  } else {
    var st = niceStep(mx / 4); lo = 0; hi = Math.ceil(mx / st) * st || 1;
    for (var t = 0; t <= hi + 1e-9; t += st) ticks.push(t);
  }
  function Y(v) {
    if (o.log) { v = Math.max(v, 1e-4); return T + ph * (1 - (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo))); }
    return T + ph * (1 - (v - lo) / (hi - lo));
  }
  var n = o.labels.length;
  function X(i) { return L + (n === 1 ? pw / 2 : pw * i / (n - 1)); }

  g.strokeStyle = line; g.fillStyle = mute; g.lineWidth = 1; g.textAlign = "right"; g.textBaseline = "middle";
  ticks.forEach(function (v) {
    var y = Math.round(Y(v)) + .5;
    g.beginPath(); g.moveTo(L, y); g.lineTo(L + pw, y); g.stroke();
    g.fillText(fmtTick(v), L - 8, y);
  });
  g.textAlign = "center"; g.textBaseline = "top";
  o.labels.forEach(function (lb, i) { g.fillText(lb, X(i), T + ph + 8); });
  g.fillText("ukuran data (n)", L + pw / 2, h - 16);
  g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText("ms", 4, 14);

  var lx = L;
  o.series.forEach(function (s) {
    g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = 2;
    g.beginPath(); var pen = false;
    s.values.forEach(function (v, i) {
      if (v == null) { pen = false; return; }
      if (!pen) { g.moveTo(X(i), Y(v)); pen = true; } else g.lineTo(X(i), Y(v));
    });
    g.stroke();
    s.values.forEach(function (v, i) { if (v != null) { g.beginPath(); g.arc(X(i), Y(v), 3, 0, 6.3); g.fill(); } });
    s.overflow.forEach(function (f, i) { if (f) { g.fillStyle = bad; g.textAlign = "center"; g.fillText("\u00d7", X(i), T + 12); } });
    g.fillStyle = s.color; g.fillRect(lx, 4, 10, 10);
    g.fillStyle = mute; g.textAlign = "left"; g.fillText(s.name, lx + 14, 13);
    lx += 14 + g.measureText(s.name).width + 18;
  });
  if (o.series.some(function (s) { return s.overflow.some(Boolean); })) {
    g.fillStyle = bad; g.textAlign = "left"; g.fillText("\u00d7 stack overflow", lx, 13);
  }
}
