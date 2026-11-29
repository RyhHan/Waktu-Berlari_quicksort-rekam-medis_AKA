var $ = function (id) { return document.getElementById(id); };
var last = null;
var SCEN = { rand: "acak", sorted: "sudah terurut", near: "hampir terurut", rev: "terurut terbalik" };

function timeIt(fn, data, mode, reps) {
  var total = 0, ok = true;
  for (var k = 0; k < reps; k++) {
    var c = data.slice(), t0 = performance.now();
    try { fn(c, 0, c.length - 1, mode); }
    catch (e) { if (e instanceof RangeError) return { ms: null, overflow: true }; throw e; }
    total += performance.now() - t0;
    if (k === 0 && !isSorted(c)) ok = false;
  }
  return { ms: total / reps, ok: ok };
}

function cell(r) {
  if (!r) return "-";
  if (r.overflow) return '<span class="err">Stack overflow</span>';
  return (r.ms < 1 ? r.ms.toFixed(4) : r.ms.toFixed(2)) + (r.ok === false ? ' <span class="err">(tidak terurut)</span>' : "");
}

function render() {
  if (!last) return;
  var h = "<table><thead><tr><th>n</th><th>Iteratif</th><th>Rekursif</th><th>Rekursif / Iteratif</th></tr></thead><tbody>";
  last.rows.forEach(function (x) {
    var ratio = (x.it && x.re && x.it.ms && x.re.ms) ? (x.re.ms / x.it.ms).toFixed(2) + "x" : "-";
    h += "<tr><td>" + x.n + '</td><td class="it">' + cell(x.it) + '</td><td class="re">' + cell(x.re) + "</td><td>" + ratio + "</td></tr>";
  });
  $("tbl").innerHTML = h + "</tbody></table>";
  $("ctitle").textContent = "Grafik running time: data " + SCEN[last.scen] + ", pivot " + (last.mode === "med" ? "median dari tiga" : "elemen terakhir");
  var css = getComputedStyle(document.documentElement), series = [];
  function mk(key, name, color) {
    series.push({ name: name, color: css.getPropertyValue(color).trim(),
      values: last.rows.map(function (x) { return x[key] && x[key].ms != null ? x[key].ms : null; }),
      overflow: last.rows.map(function (x) { return !!(x[key] && x[key].overflow); }) });
  }
  if (last.algo !== "re") mk("it", "Iteratif", "--it");
  if (last.algo !== "it") mk("re", "Rekursif", "--re");
  drawChart($("chart"), { labels: last.rows.map(function (x) { return x.n; }), series: series, log: $("log").checked });
}

$("log").addEventListener("change", render);
window.addEventListener("resize", render);

$("csv").addEventListener("change", function (e) {
  var f = e.target.files[0]; csvAges = null;
  if (!f) { $("status").textContent = "Memakai usia acak buatan aplikasi."; return; }
  var rd = new FileReader();
  rd.onload = function () {
    try { csvAges = parseAges(String(rd.result)); $("status").textContent = "Dataset dimuat: " + csvAges.length + " baris usia."; }
    catch (err) { $("status").innerHTML = '<span class="err">Gagal membaca file: ' + err.message + ". Pastikan CSV memiliki kolom Age.</span>"; }
  };
  rd.readAsText(f);
});

$("dl").addEventListener("click", function () {
  if (!last) return;
  var out = "n,iteratif_ms,rekursif_ms\n";
  last.rows.forEach(function (x) {
    function v(r) { return !r ? "" : r.overflow ? "stack_overflow" : r.ms; }
    out += x.n + "," + v(x.it) + "," + v(x.re) + "\n";
  });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([out], { type: "text/csv" }));
  a.download = "hasil-" + last.scen + "-" + last.mode + ".csv";
  a.click(); URL.revokeObjectURL(a.href);
});

$("run").addEventListener("click", function () {
  var sizes = $("sizes").value.split(/[,\s]+/).map(Number).filter(function (n) { return n >= 1 && isFinite(n); }).map(Math.floor);
  if (!sizes.length) { $("status").innerHTML = '<span class="err">Isi minimal satu ukuran data, misalnya 10, 100, 1000.</span>'; return; }
  sizes = sizes.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  var reps = Math.min(20, Math.max(1, parseInt($("reps").value, 10) || 5));
  var algo = document.querySelector("input[name=algo]:checked").value, scen = $("scen").value, mode = $("pivot").value;
  var btn = $("run"); btn.disabled = true; $("dl").disabled = true;
  last = { algo: algo, scen: scen, mode: mode, rows: [] };
  var i = 0;
  (function step() {
    if (i >= sizes.length) {
      btn.disabled = false; $("dl").disabled = false;
      $("status").textContent = "Selesai. Rata-rata dari " + reps + " pengulangan."; render(); return;
    }
    var n = sizes[i]; $("status").textContent = "Menguji n = " + n + " (" + (i + 1) + "/" + sizes.length + ")";
    setTimeout(function () {
      var data = makeData(n, scen), row = { n: n };
      if (algo !== "re") row.it = timeIt(qsIter, data, mode, reps);
      if (algo !== "it") row.re = timeIt(qsRec, data, mode, reps);
      last.rows.push(row); render(); i++; step();
    }, 20);
  })();
});
render();
