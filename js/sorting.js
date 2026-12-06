// Quick Sort dengan kunci usia pasien (Age) menggunakan partisi Lomuto.
function swap(a, i, j) { var t = a[i]; a[i] = a[j]; a[j] = t; }

function cmpRec(x, y, unique) {
  if (x.age !== y.age) return x.age - y.age;
  return unique ? x.id - y.id : 0;
}

function partition(a, lo, hi, mode, unique) {
  if (mode === "med") { // median dari tiga, median dipindah ke posisi hi
    var m = (lo + hi) >> 1;
    if (cmpRec(a[m], a[lo], unique) < 0) swap(a, m, lo);
    if (cmpRec(a[hi], a[lo], unique) < 0) swap(a, hi, lo);
    if (cmpRec(a[hi], a[m], unique) < 0) swap(a, hi, m);
    swap(a, m, hi);
  }
  var pivot = a[hi], pAge = pivot.age, pId = pivot.id, i = lo - 1, tmp;
  for (var j = lo; j < hi; j++) {
    var cur = a[j];
    if (cur.age < pAge || (unique && cur.age === pAge && cur.id < pId)) {
      i++;
      if (i !== j) { tmp = a[i]; a[i] = cur; a[j] = tmp; }
    }
  }
  if (i + 1 !== hi) { tmp = a[i + 1]; a[i + 1] = a[hi]; a[hi] = tmp; }
  return i + 1;
}

// Versi rekursif
function qsRec(a, lo, hi, mode, unique) {
  if (lo < hi) {
    var p = partition(a, lo, hi, mode, unique);
    qsRec(a, lo, p - 1, mode, unique);
    qsRec(a, p + 1, hi, mode, unique);
  }
}

// Versi iteratif dengan stack eksplisit (push partisi lebih besar dulu agar kedalaman stack O(log n))
function qsIter(a, lo, hi, mode, unique) {
  var st = [lo, hi];
  while (st.length) {
    hi = st.pop();
    lo = st.pop();
    if (lo < hi) {
      var p = partition(a, lo, hi, mode, unique);
      var leftLen = p - 1 - lo;
      var rightLen = hi - (p + 1);
      if (leftLen > rightLen) {
        if (lo < p - 1) st.push(lo, p - 1);
        if (p + 1 < hi) st.push(p + 1, hi);
      } else {
        if (p + 1 < hi) st.push(p + 1, hi);
        if (lo < p - 1) st.push(lo, p - 1);
      }
    }
  }
}

function isSorted(a, unique) {
  for (var i = 1; i < a.length; i++) {
    if (cmpRec(a[i - 1], a[i], unique) > 0) return false;
  }
  return true;
}
