/* SudoFlame küçük sudoku üreticisi (4×4 ve 6×6, çocuklar için). Tek çözümlü bulmaca üretir.
 * KucukGen.generate(n, ipucuSayisi, tohum) -> { givens, solution }  (n: 4 ya da 6)
 * Çocuk oyunu (oyna.js) ve yazdırılabilir sudoku (yazdir.js) kullanır. */
(function (root) {
  'use strict';
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function boxDims(n) { return n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3]; } // [satır, sütun]
  function smallGen(n, clues, seed) {
    var rnd = mulberry(seed), bd = boxDims(n), N = n * n;
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function ok(b, i, v) {
      var r = (i / n) | 0, c = i % n, br = r - r % bd[0], bc = c - c % bd[1];
      for (var k = 0; k < n; k++) if (b[r * n + k] === v || b[k * n + c] === v) return false;
      for (var rr = br; rr < br + bd[0]; rr++) for (var cc = bc; cc < bc + bd[1]; cc++) if (b[rr * n + cc] === v) return false;
      return true;
    }
    function fill(b) {
      var i = b.indexOf(0); if (i < 0) return true;
      var nums = shuffle(Array.from({ length: n }, function (_, k) { return k + 1; }));
      for (var k = 0; k < n; k++) if (ok(b, i, nums[k])) { b[i] = nums[k]; if (fill(b)) return true; }
      b[i] = 0; return false;
    }
    function count(b, lim) {
      var i = b.indexOf(0); if (i < 0) return 1;
      var t = 0;
      for (var v = 1; v <= n && t < lim; v++) if (ok(b, i, v)) { b[i] = v; t += count(b, lim - t); }
      b[i] = 0; return t;
    }
    var sol = new Array(N).fill(0); fill(sol);
    var puz = sol.slice(), order = shuffle(Array.from({ length: N }, function (_, k) { return k; })), left = N;
    for (var k = 0; k < N && left > clues; k++) {
      var p = order[k], bk = puz[p]; puz[p] = 0;
      if (count(puz.slice(), 2) !== 1) puz[p] = bk; else left--;
    }
    return { givens: puz, solution: sol };
  }

  root.KucukGen = { generate: smallGen, boxDims: boxDims, CLUES: { 4: 6, 6: 14 } };
})(this);
