var $ = function (id) { return document.getElementById(id); };
var last = null;
var SCEN = {
  rand: "acak (rata-rata)",
  sorted: "sudah terurut",
  near: "hampir terurut",
  rev: "terurut terbalik"
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function timeIt(fn, data, mode, unique, reps) {
  var n = data.length;
  var batch = n <= 20 ? 1000 : n <= 100 ? 200 : n <= 500 ? 30 : 1;
  var total = 0, ok = true, sortedSample = null;

  for (var k = 0; k < reps; k++) {
    var copies = new Array(batch);
    for (var b = 0; b < batch; b++) copies[b] = data.slice();

    var t0 = performance.now();
    try {
      for (b = 0; b < batch; b++) fn(copies[b], 0, n - 1, mode, unique);
    } catch (e) {
      if (e instanceof RangeError || (e && e.name === "RangeError")) return { ms: null, overflow: true };
      throw e;
    }
    total += (performance.now() - t0) / batch;

    if (k === 0) {
      if (!isSorted(copies[0], unique)) ok = false;
      sortedSample = copies[0];
    }
  }
  return { ms: total / reps, ok: ok, sample: sortedSample };
}

function fmtMs(ms) {
  if (ms < 0.01) return ms.toFixed(5);
  if (ms < 1) return ms.toFixed(4);
  return ms.toFixed(2);
}

function cell(r) {
  if (!r) return "-";
  if (r.overflow) return '<span class="err">Stack overflow</span>';
  return fmtMs(r.ms) + (r.ok === false ? ' <span class="err">(tidak terurut)</span>' : "");
}

function renderSummary() {
  var el = $("summary");
  if (!last || !last.rows.length) { el.hidden = true; return; }
  var hasOverflow = last.rows.some(function (x) { return (x.re && x.re.overflow) || (x.it && x.it.overflow); });
  var allOk = last.rows.every(function (x) {
    return (!x.it || x.it.ok !== false) && (!x.re || x.re.ok !== false);
  });
  var theory = (last.mode === "last" && (last.scen === "sorted" || last.scen === "rev"))
    ? "Kasus terburuk teoretis O(n²) — pivot elemen terakhir pada data terurut/terbalik"
    : "Kasus rata-rata teoretis O(n log n)";
  var note = allOk ? '<span class="ok">Validasi: seluruh hasil terurut benar.</span>' : '<span class="err">Validasi: ditemukan hasil belum terurut.</span>';
  if (hasOverflow) note += ' <span class="err">Terjadi stack overflow pada versi rekursif (kedalaman call stack melebihi batas JS), sedangkan stack eksplisit iteratif tetap berjalan.</span>';
  else if (!last.unique && (last.scen === "sorted" || last.scen === "rev") && last.mode === "last") {
    note += " Catatan: karena nilai Age memiliki banyak duplikat (13–89), kedalaman rekursi jauh di bawah n. Pilih kunci 'Usia + ID' untuk melihat kasus terburuk murni O(n²).";
  }
  el.innerHTML = "<strong>" + theory + ".</strong> " + note;
  el.hidden = false;
}

function renderPreview() {
  var el = $("preview");
  if (!last || !last.sample || !last.sample.length) {
    el.innerHTML = '<p class="empty">Sampel 10 rekam medis pasien terurut (berdasarkan usia) akan tampil di sini setelah pengujian.</p>';
    return;
  }
  var take = last.sample.slice(0, 10);
  var h = '<table class="rec"><thead><tr><th>#</th><th>ID</th><th>Nama Pasien</th><th>Usia</th><th>Kondisi Medis</th><th>Tgl Masuk</th><th>Rumah Sakit</th></tr></thead><tbody>';
  take.forEach(function (rec, idx) {
    h += "<tr><td>" + (idx + 1) + "</td><td>" + rec.id + "</td><td>" + esc(rec.name) + "</td><td>" + rec.age + "</td><td>" + esc(rec.condition) + "</td><td>" + esc(rec.admissionDate) + "</td><td>" + esc(rec.hospital) + "</td></tr>";
  });
  h += "</tbody></table>";
  if (last.sample.length > 10) {
    h += '<p class="empty">Menampilkan 10 dari ' + last.sample.length.toLocaleString("id-ID") + " rekam medis pasien terurut (usia " + last.sample[0].age + " s.d. " + last.sample[last.sample.length - 1].age + " tahun).</p>";
  }
  el.innerHTML = h;
}

function render() {
  if (!last) return;
  var h = '<table class="num"><thead><tr><th>n</th><th>Iteratif (ms)</th><th>Rekursif (ms)</th><th>Rekursif / Iteratif</th></tr></thead><tbody>';
  last.rows.forEach(function (x) {
    var ratio = (x.it && x.re && x.it.ms > 0 && x.re.ms > 0) ? (x.re.ms / x.it.ms).toFixed(2) + "x" : "-";
    h += "<tr><td>" + x.n + '</td><td class="it">' + cell(x.it) + '</td><td class="re">' + cell(x.re) + "</td><td>" + ratio + "</td></tr>";
  });
  $("tbl").innerHTML = h + "</tbody></table>";
  $("ctitle").textContent = "Grafik running time: data " + SCEN[last.scen] + ", pivot " + (last.mode === "med" ? "median dari tiga" : "elemen terakhir");

  var css = getComputedStyle(document.documentElement), series = [];
  function mk(key, name, color) {
    series.push({
      name: name,
      color: css.getPropertyValue(color).trim(),
      values: last.rows.map(function (x) { return x[key] && x[key].ms != null ? x[key].ms : null; }),
      overflow: last.rows.map(function (x) { return !!(x[key] && x[key].overflow); })
    });
  }
  if (last.algo !== "re") mk("it", "Iteratif (Stack)", "--it");
  if (last.algo !== "it") mk("re", "Rekursif", "--re");
  drawChart($("chart"), {
    labels: last.rows.map(function (x) { return x.n; }),
    series: series,
    log: $("log").checked
  });
  renderSummary();
  renderPreview();
}

$("log").addEventListener("change", render);
window.addEventListener("resize", render);

$("csv").addEventListener("change", function (e) {
  var f = e.target.files[0];
  csvRecords = null;
  if (!f) {
    $("csv-info").innerHTML = 'Sumber data aktif: <strong>Data sintetis (usia 13–89)</strong>. Unggah <code>healthcare_dataset.csv</code> untuk memakai data rekam medis pasien Kaggle.';
    return;
  }
  var rd = new FileReader();
  rd.onload = function () {
    try {
      csvRecords = parseCsvRecords(String(rd.result));
      $("csv-info").innerHTML = 'Sumber data aktif: <strong>' + esc(f.name) + '</strong> (' + csvRecords.length.toLocaleString("id-ID") + ' rekam medis pasien dimuat).';
      $("status").textContent = "Dataset siap diuji.";
    } catch (err) {
      csvRecords = null;
      $("csv-info").innerHTML = '<span class="err">Gagal membaca ' + esc(f.name) + ': ' + esc(err.message) + '. Pastikan file memiliki kolom Age.</span>';
    }
  };
  rd.readAsText(f);
});

$("dl").addEventListener("click", function () {
  if (!last) return;
  var out = "n,iteratif_ms,rekursif_ms,skenario,pivot,kunci\n";
  last.rows.forEach(function (x) {
    function v(r) { return !r ? "" : r.overflow ? "stack_overflow" : r.ms; }
    out += x.n + "," + v(x.it) + "," + v(x.re) + "," + last.scen + "," + last.mode + "," + (last.unique ? "age_id" : "age") + "\n";
  });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([out], { type: "text/csv" }));
  a.download = "hasil-" + last.scen + "-" + last.mode + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
});

$("run").addEventListener("click", function () {
  var sizes = $("sizes").value.split(/[,\s]+/).map(Number).filter(function (n) { return n >= 1 && isFinite(n); }).map(Math.floor);
  if (!sizes.length) {
    $("status").innerHTML = '<span class="err">Isi minimal satu ukuran data, misalnya 10, 100, 1000.</span>';
    return;
  }
  sizes = sizes.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
  var reps = Math.min(20, Math.max(1, parseInt($("reps").value, 10) || 5));
  var algo = document.querySelector("input[name=algo]:checked").value;
  var scen = $("scen").value;
  var mode = $("pivot").value;
  var unique = $("keymode").value === "unique";

  var btn = $("run");
  btn.disabled = true;
  $("dl").disabled = true;
  last = { algo: algo, scen: scen, mode: mode, unique: unique, rows: [], sample: null };

  var i = 0;
  (function step() {
    if (i >= sizes.length) {
      btn.disabled = false;
      $("dl").disabled = false;
      $("status").textContent = "Selesai. Rata-rata dari " + reps + " pengulangan.";
      render();
      return;
    }
    var n = sizes[i];
    $("status").textContent = "Menguji n = " + n + " (" + (i + 1) + "/" + sizes.length + ")";
    setTimeout(function () {
      var data = makeData(n, scen, unique);
      var row = { n: n };
      if (algo !== "re") row.it = timeIt(qsIter, data, mode, unique, reps);
      if (algo !== "it") row.re = timeIt(qsRec, data, mode, unique, reps);
      last.sample = (row.it && row.it.sample) || (row.re && row.re.sample) || last.sample;
      if (row.it) delete row.it.sample;
      if (row.re) delete row.re.sample;
      last.rows.push(row);
      render();
      i++;
      step();
    }, 20);
  })();
});
