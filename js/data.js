// Pembuatan data uji dan pembacaan CSV.
var csvAges = null;

function rng(seed) { // generator acak berbenih agar hasil bisa diulang
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function makeData(n, scen) {
  var r = rng(12345 + n), ages = new Array(n), i;
  for (i = 0; i < n; i++) {
    ages[i] = csvAges ? csvAges[Math.floor(r() * csvAges.length)] : 13 + Math.floor(r() * 77);
  }
  if (scen !== "rand") ages.sort(function (x, y) { return x - y; });
  if (scen === "rev") ages.reverse();
  if (scen === "near") {
    var k = Math.ceil(n * 0.05);
    for (i = 0; i < k; i++) swap(ages, Math.floor(r() * n), Math.floor(r() * n));
  }
  return ages.map(function (a, idx) { return { id: idx, age: a }; });
}

function splitCsvLine(s) {
  return s.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(function (c) {
    return c.replace(/,$/, "").replace(/^"|"$/g, "");
  });
}

function parseAges(text) {
  var lines = text.split(/\r?\n/).filter(Boolean);
  var head = splitCsvLine(lines[0]).map(function (c) { return c.trim().toLowerCase(); });
  var ix = head.indexOf("age");
  if (ix < 0) throw new Error("kolom Age tidak ditemukan");
  var ages = [];
  for (var i = 1; i < lines.length; i++) {
    var v = parseInt(splitCsvLine(lines[i])[ix], 10);
    if (!isNaN(v)) ages.push(v);
  }
  if (!ages.length) throw new Error("tidak ada nilai usia yang valid");
  return ages;
}
