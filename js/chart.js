// Grafik garis running time di canvas (skala sumbu X proporsional terhadap n, jalan offline).
function niceStep(x) {
  if (!(x > 0)) return 1;
  var e = Math.pow(10, Math.floor(Math.log10(x))), f = x / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
}

function fmtTick(v) {
  return v >= 100 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v >= 0.01 ? v.toFixed(2) : v.toExponential(0);
}

function fmtInt(v) {
  return v >= 1000 ? Math.round(v).toLocaleString("id-ID") : String(Math.round(v));
}

// o = { labels:[n...], series:[{name,color,values:[ms|null], overflow:[bool]}], log:bool }
function drawChart(cv, o) {
  var dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  cv.width = w * dpr;
  cv.height = h * dpr;
  var g = cv.getContext("2d");
  g.setTransform(dpr, 0, 0, dpr, 0, 0);

  var css = getComputedStyle(document.documentElement);
  var mute = css.getPropertyValue("--mute").trim();
  var line = css.getPropertyValue("--line").trim();
  var bad = css.getPropertyValue("--bad").trim();
  g.font = "12px system-ui, sans-serif";

  var L = 62, R = 18, T = 32, B = 44, pw = w - L - R, ph = h - T - B;
  var vals = [];
  o.series.forEach(function (s) {
    s.values.forEach(function (v) {
      if (v != null) vals.push(o.log ? Math.max(v, 1e-4) : v);
    });
  });

  if (!vals.length) {
    g.fillStyle = mute;
    g.fillText("Belum ada data untuk ditampilkan.", L, T + 20);
    return;
  }

  var lo, hi, yTicks = [], mx = Math.max.apply(null, vals), mn = Math.min.apply(null, vals);
  if (o.log) {
    lo = Math.pow(10, Math.floor(Math.log10(mn)));
    hi = Math.pow(10, Math.ceil(Math.log10(mx)));
    if (hi <= lo) hi = lo * 10;
    for (var p = lo; p <= hi * 1.0001; p *= 10) yTicks.push(p);
  } else {
    var st = niceStep(mx / 4);
    lo = 0;
    hi = Math.ceil(mx / st) * st || 1;
    for (var t = 0; t <= hi + 1e-9; t += st) yTicks.push(t);
  }

  function Y(v) {
    if (o.log) {
      v = Math.max(v, 1e-4);
      return T + ph * (1 - (Math.log10(v) - Math.log10(lo)) / (Math.log10(hi) - Math.log10(lo)));
    }
    return T + ph * (1 - (v - lo) / (hi - lo));
  }

  var xMaxData = Math.max.apply(null, o.labels);
  var xStep = niceStep((xMaxData || 1) / 5);
  var xMax = Math.ceil((xMaxData || 1) / xStep) * xStep || 1;
  if (xMaxData === 1 && o.labels.length === 1) { xMax = 2; xStep = 1; }
  var xTicks = [];
  for (var xt = 0; xt <= xMax + 1e-9; xt += xStep) xTicks.push(xt);

  function X(nVal) {
    return L + pw * (nVal / xMax);
  }

  // Grid & ticks horizontal (Y)
  g.strokeStyle = line;
  g.fillStyle = mute;
  g.lineWidth = 1;
  g.textAlign = "right";
  g.textBaseline = "middle";
  yTicks.forEach(function (v) {
    var y = Math.round(Y(v)) + 0.5;
    g.beginPath();
    g.moveTo(L, y);
    g.lineTo(L + pw, y);
    g.stroke();
    g.fillText(fmtTick(v), L - 8, y);
  });

  // Grid & ticks vertikal (X proporsional terhadap n)
  g.textAlign = "center";
  g.textBaseline = "top";
  xTicks.forEach(function (v) {
    var x = Math.round(X(v)) + 0.5;
    g.beginPath();
    g.moveTo(x, T);
    g.lineTo(x, T + ph);
    g.strokeStyle = line;
    g.stroke();
    g.fillStyle = mute;
    g.fillText(fmtInt(v), x, T + ph + 8);
  });

  g.fillStyle = mute;
  g.fillText("ukuran data (n)", L + pw / 2, h - 16);
  g.textAlign = "left";
  g.textBaseline = "alphabetic";
  g.fillText(o.log ? "ms (log)" : "ms", 4, 14);

  // Garis dan titik tiap seri
  var lx = L;
  o.series.forEach(function (s) {
    g.strokeStyle = s.color;
    g.fillStyle = s.color;
    g.lineWidth = 2;
    g.beginPath();
    var pen = false;
    s.values.forEach(function (v, i) {
      if (v == null) { pen = false; return; }
      var px = X(o.labels[i]), py = Y(v);
      if (!pen) { g.moveTo(px, py); pen = true; } else g.lineTo(px, py);
    });
    g.stroke();

    s.values.forEach(function (v, i) {
      if (v != null) {
        g.beginPath();
        g.arc(X(o.labels[i]), Y(v), 3.2, 0, Math.PI * 2);
        g.fill();
      }
    });

    s.overflow.forEach(function (f, i) {
      if (f) {
        g.fillStyle = bad;
        g.textAlign = "center";
        g.fillText("\u00d7", X(o.labels[i]), T + 14);
      }
    });

    g.fillStyle = s.color;
    g.fillRect(lx, 4, 10, 10);
    g.fillStyle = mute;
    g.textAlign = "left";
    g.fillText(s.name, lx + 14, 13);
    lx += 14 + g.measureText(s.name).width + 18;
  });

  if (o.series.some(function (s) { return s.overflow.some(Boolean); })) {
    g.fillStyle = bad;
    g.textAlign = "left";
    g.fillText("\u00d7 stack overflow", lx, 13);
  }
}
