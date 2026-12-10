/* SudoFlame yazdırılabilir sudoku: seçilen zorlukta A4 sayfası ve çözüm sayfası üretir. */
(function () {
  'use strict';
  var root = document.getElementById('yazdir');
  if (!root || !window.SudokuGen) return;
  var diffSel = root.querySelector('[name=zorluk]'), cntSel = root.querySelector('[name=adet]'),
    sheet = root.querySelector('.pr-sheet.puz'), solSheet = root.querySelector('.pr-sheet.sol'), head = root.querySelector('.pr-head');
  var D = window.SudokuGen.DIFF;

  function grid(arr) {
    var g = document.createElement('div'); g.className = 'pr-grid';
    arr.forEach(function (v) { var s = document.createElement('span'); s.textContent = v || ''; g.appendChild(s); });
    return g;
  }

  function make() {
    var dk = diffSel.value, n = +cntSel.value, diff = D[dk], today = new Date();
    sheet.innerHTML = ''; solSheet.innerHTML = '';
    sheet.className = 'pr-sheet puz ' + (n === 1 ? 'c1' : 'c2') + (n === 6 ? ' c6' : '');
    head.textContent = 'SudoFlame · ' + diff.title + ' Sudoku · ' + today.toLocaleDateString('tr-TR') + ' · sudoflame.com';
    for (var k = 0; k < n; k++) {
      var g = window.SudokuGen.generate(diff, BigInt(Math.floor(Math.random() * 2147483646) + 1));
      var it = document.createElement('div'); it.className = 'pr-item';
      var h = document.createElement('h3'); h.textContent = (k + 1) + '. ' + diff.title + ' sudoku';
      it.appendChild(h); it.appendChild(grid(g.givens)); sheet.appendChild(it);
      var si = document.createElement('div'); si.className = 'pr-item';
      var sh = document.createElement('h3'); sh.textContent = (k + 1) + '. bulmacanın çözümü';
      si.appendChild(sh); si.appendChild(grid(g.solution)); solSheet.appendChild(si);
    }
  }

  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'new') make();
    if (a.dataset.act === 'print') window.print();
  });
  diffSel.addEventListener('change', make);
  cntSel.addEventListener('change', make);
  var h = { '#kolay': 'EASY', '#orta': 'MEDIUM', '#zor': 'HARD', '#uzman': 'EXPERT' }[location.hash];
  if (h) diffSel.value = h;
  make();
})();
