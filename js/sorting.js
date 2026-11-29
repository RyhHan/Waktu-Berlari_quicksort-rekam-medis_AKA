// Quick Sort dengan kunci usia (age). Partisi Lomuto.
function swap(a, i, j) { var t = a[i]; a[i] = a[j]; a[j] = t; }

function partition(a, lo, hi, mode) {
  if (mode === "med") { // median dari tiga, median dipindah ke posisi hi
    var m = (lo + hi) >> 1;
    if (a[m].age < a[lo].age) swap(a, m, lo);
    if (a[hi].age < a[lo].age) swap(a, hi, lo);
    if (a[hi].age < a[m].age) swap(a, hi, m);
    swap(a, m, hi);
  }
  var p = a[hi].age, i = lo - 1;
  for (var j = lo; j < hi; j++) {
    if (a[j].age < p) { i++; swap(a, i, j); }
  }
  swap(a, i + 1, hi);
  return i + 1;
}

// Versi rekursif
function qsRec(a, lo, hi, mode) {
  if (lo < hi) {
    var p = partition(a, lo, hi, mode);
    qsRec(a, lo, p - 1, mode);
    qsRec(a, p + 1, hi, mode);
  }
}

// Versi iteratif dengan stack eksplisit
function qsIter(a, lo, hi, mode) {
  var st = [lo, hi];
  while (st.length) {
    hi = st.pop(); lo = st.pop();
    if (lo < hi) {
      var p = partition(a, lo, hi, mode);
      st.push(lo, p - 1, p + 1, hi);
    }
  }
}

function isSorted(a) {
  for (var i = 1; i < a.length; i++) if (a[i - 1].age > a[i].age) return false;
  return true;
}
