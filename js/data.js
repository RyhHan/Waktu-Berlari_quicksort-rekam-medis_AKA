// Pembuatan data uji rekam medis dan pembacaan CSV Kaggle (healthcare_dataset.csv).
var csvRecords = null;
var SYNTH_COND = ["Asthma", "Cancer", "Diabetes", "Hypertension", "Obesity", "Arthritis"];

function rng(seed) { // generator acak berbenih agar hasil dapat direproduksi
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function pickSourceRecords(n, r) {
  var out = new Array(n), i;
  if (csvRecords && csvRecords.length) {
    var total = csvRecords.length;
    if (n <= total) {
      // Pilih n rekam medis unik dari dataset menggunakan sparse Fisher-Yates O(n)
      var used = Object.create(null);
      for (i = 0; i < n; i++) {
        var j = i + Math.floor(r() * (total - i));
        var idxJ = used[j] !== undefined ? used[j] : j;
        var idxI = used[i] !== undefined ? used[i] : i;
        used[j] = idxI;
        var rec = csvRecords[idxJ];
        out[i] = {
          id: rec.id,
          name: rec.name,
          age: rec.age,
          condition: rec.condition,
          admissionDate: rec.admissionDate,
          hospital: rec.hospital
        };
      }
    } else {
      for (i = 0; i < n; i++) {
        var s = csvRecords[Math.floor(r() * total)];
        out[i] = {
          id: i + 1,
          name: s.name,
          age: s.age,
          condition: s.condition,
          admissionDate: s.admissionDate,
          hospital: s.hospital
        };
      }
    }
    return out;
  }

  for (i = 0; i < n; i++) {
    out[i] = {
      id: i + 1,
      name: "Pasien Sintetis #" + (i + 1),
      age: 13 + Math.floor(r() * 77),
      condition: SYNTH_COND[Math.floor(r() * SYNTH_COND.length)],
      admissionDate: "-",
      hospital: "Data Simulasi"
    };
  }
  return out;
}

function makeData(n, scen, unique) {
  var r = rng(12345 + n);
  var records = pickSourceRecords(n, r);
  if (scen !== "rand") {
    records.sort(function (x, y) { return cmpRec(x, y, unique); });
  }
  if (scen === "rev") {
    records.reverse();
  }
  if (scen === "near") {
    var k = Math.max(1, Math.ceil(n * 0.05));
    if (n > 1) {
      for (var i = 0; i < k; i++) {
        swap(records, Math.floor(r() * n), Math.floor(r() * n));
      }
    }
  }
  return records;
}

function splitCsvLine(s) {
  var matches = s.match(/("([^"]|"")*"|[^,]*)(,|$)/g);
  if (!matches) return [];
  return matches.map(function (c) {
    return c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"').trim();
  });
}

function parseCsvRecords(text) {
  var lines = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
  if (lines.length < 2) throw new Error("file CSV kosong atau tidak memiliki baris data");
  var head = splitCsvLine(lines[0]).map(function (c) { return c.toLowerCase(); });
  var ixAge = head.indexOf("age");
  if (ixAge < 0) throw new Error("kolom Age tidak ditemukan");

  var ixName = head.indexOf("name");
  var ixCond = head.indexOf("medical condition");
  var ixDate = head.indexOf("date of admission");
  var ixHosp = head.indexOf("hospital");

  var records = [];
  for (var i = 1; i < lines.length; i++) {
    var cols = splitCsvLine(lines[i]);
    var age = parseInt(cols[ixAge], 10);
    if (isNaN(age)) continue;
    records.push({
      id: records.length + 1,
      name: ixName >= 0 && cols[ixName] ? cols[ixName] : "Pasien #" + (records.length + 1),
      age: age,
      condition: ixCond >= 0 && cols[ixCond] ? cols[ixCond] : "-",
      admissionDate: ixDate >= 0 && cols[ixDate] ? cols[ixDate] : "-",
      hospital: ixHosp >= 0 && cols[ixHosp] ? cols[ixHosp] : "-"
    });
  }
  if (!records.length) throw new Error("tidak ada nilai usia yang valid");
  return records;
}
