/* SudoFlame yazdırılabilir sudoku: seçilen zorlukta A4 sayfası ve çözüm sayfası üretir. */
(function () {
  'use strict';
  var root = document.getElementById('yazdir');
  if (!root || !window.SudokuGen) return;
  var diffSel = root.querySelector('[name=zorluk]'), cntSel = root.querySelector('[name=adet]'),
    sheet = root.querySelector('.pr-sheet.puz'), solSheet = root.querySelector('.pr-sheet.sol'), head = root.querySelector('.pr-head');
  var D = window.SudokuGen.DIFF;

  var KIDS = { K4: { n: 4, title: '4×4 çocuk' }, K6: { n: 6, title: '6×6 çocuk' } };

  function grid(arr, n) {
    var g = document.createElement('div'), bd = n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3];
    g.className = 'pr-grid pr-n' + n;
    g.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
    g.style.gridTemplateRows = 'repeat(' + n + ',minmax(0,1fr))';
    arr.forEach(function (v, i) {
      var s = document.createElement('span'), r = (i / n) | 0, c = i % n;
      if ((c + 1) % bd[1] === 0 && c < n - 1) s.className = 'br';
      if ((r + 1) % bd[0] === 0 && r < n - 1) s.className += ' bb';
      if (c === n - 1) s.className += ' lc';
      if (r === n - 1) s.className += ' lr';
      s.textContent = v || ''; g.appendChild(s);
    });
    return g;
  }

  function make() {
    var dk = diffSel.value, n = +cntSel.value, kid = KIDS[dk], diff = kid || D[dk], size = kid ? kid.n : 9, today = new Date();
    sheet.innerHTML = ''; solSheet.innerHTML = '';
    sheet.className = 'pr-sheet puz ' + (n === 1 ? 'c1' : 'c2') + (n === 6 ? ' c6' : '');
    head.textContent = 'SudoFlame · ' + diff.title + ' Sudoku · ' + today.toLocaleDateString('tr-TR') + ' · sudoflame.com';
    for (var k = 0; k < n; k++) {
      var seed = Math.floor(Math.random() * 2147483646) + 1;
      var g = kid ? window.KucukGen.generate(size, window.KucukGen.CLUES[size], seed) : window.SudokuGen.generate(diff, BigInt(seed));
      var it = document.createElement('div'); it.className = 'pr-item';
      var h = document.createElement('h3'); h.textContent = (k + 1) + '. ' + diff.title + ' sudoku';
      it.appendChild(h); it.appendChild(grid(g.givens, size)); sheet.appendChild(it);
      var si = document.createElement('div'); si.className = 'pr-item';
      var sh = document.createElement('h3'); sh.textContent = (k + 1) + '. bulmacanın çözümü';
      si.appendChild(sh); si.appendChild(grid(g.solution, size)); solSheet.appendChild(si);
    }
  }

  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'new') make();
    if (a.dataset.act === 'print') window.print();
  });
  diffSel.addEventListener('change', make);
  cntSel.addEventListener('change', make);
  var h = { '#kolay': 'EASY', '#orta': 'MEDIUM', '#zor': 'HARD', '#uzman': 'EXPERT', '#4x4': 'K4', '#6x6': 'K6' }[location.hash];
  if (h) diffSel.value = h;
  make();
})();
