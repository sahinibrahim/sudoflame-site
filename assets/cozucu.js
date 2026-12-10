/* SudoFlame sudoku çözücü: bulmacayı gir, tamamını çöz ya da adım adım ipucu al. */
(function () {
  'use strict';
  var root = document.getElementById('cozucu');
  if (!root || !window.SudokuGen) return;
  var board = root.querySelector('.cz-board'), msg = root.querySelector('.cz-msg'), inputs = [];
  var ORNEK = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';

  for (var i = 0; i < 81; i++) {
    var el = document.createElement('input');
    var r = (i / 9) | 0, c = i % 9;
    el.type = 'text'; el.inputMode = 'numeric'; el.maxLength = 1; el.autocomplete = 'off';
    el.setAttribute('aria-label', (r + 1) + '. satır ' + (c + 1) + '. sütun');
    if (c % 3 === 2 && c < 8) el.classList.add('br');
    if (r % 3 === 2 && r < 8) el.classList.add('bb');
    el.dataset.i = i;
    board.appendChild(el); inputs.push(el);
  }

  function say(t, cls) { msg.textContent = t; msg.className = 'cz-msg' + (cls ? ' ' + cls : ''); }
  function read() { return inputs.map(function (el) { var v = +el.value; return v >= 1 && v <= 9 ? v : 0; }); }
  function write(b, given) {
    b.forEach(function (v, k) {
      var el = inputs[k];
      el.classList.remove('s', 'h', 'bad');
      el.value = v ? v : '';
      if (given && v && !given[k]) el.classList.add('s');
    });
  }

  function cand(b, i) {
    var r = (i / 9) | 0, c = i % 9, used = 0, k;
    for (k = 0; k < 9; k++) used |= (1 << b[r * 9 + k]) | (1 << b[k * 9 + c]);
    var br = r - r % 3, bc = c - c % 3;
    for (var rr = br; rr < br + 3; rr++) for (var cc = bc; cc < bc + 3; cc++) used |= 1 << b[rr * 9 + cc];
    return ~used & 0x3FE;
  }
  function bits(x) { var o = []; for (var n = 1; n <= 9; n++) if (x & (1 << n)) o.push(n); return o; }

  function conflicts(b) {
    var bad = [];
    for (var i = 0; i < 81; i++) {
      if (!b[i]) continue;
      var v = b[i]; b[i] = 0;
      if (!(cand(b, i) & (1 << v))) bad.push(i);
      b[i] = v;
    }
    return bad;
  }

  function solve(b) {
    var best = -1, bc = 0, bn = 10;
    for (var i = 0; i < 81; i++) {
      if (b[i]) continue;
      var x = cand(b, i), n = bits(x).length;
      if (!n) return false;
      if (n < bn) { best = i; bc = x; bn = n; if (n === 1) break; }
    }
    if (best < 0) return true;
    for (var v = 1; v <= 9; v++) {
      if (!(bc & (1 << v))) continue;
      b[best] = v;
      if (solve(b)) return true;
    }
    b[best] = 0;
    return false;
  }

  // Ön kontrol: çakışma, en az 17 rakam, çözüm sayısı
  function check(b) {
    inputs.forEach(function (el) { el.classList.remove('bad', 'h'); });
    var bad = conflicts(b);
    if (bad.length) { bad.forEach(function (k) { inputs[k].classList.add('bad'); }); say('Kırmızı hücrelerde aynı satır, sütun ya da kutuda tekrar eden rakam var.', 'err'); return false; }
    var filled = b.filter(Boolean).length;
    if (filled === 81) { say('Bulmaca zaten tamamen dolu ve kurallara uygun. 🎉', 'ok'); return false; }
    var cnt = window.SudokuGen.countSolutions(b.slice(), 2);
    if (cnt === 0) { say('Bu bulmacanın çözümü yok. Girdiğin rakamları kontrol et.', 'err'); return false; }
    return cnt;
  }

  var ROW = function (i) { return ((i / 9) | 0) + 1; }, COL = function (i) { return (i % 9) + 1; };

  // Bir sonraki mantıklı adımı bul: tek aday ya da gizli tekli
  function nextStep(b) {
    var i, k;
    for (i = 0; i < 81; i++) if (!b[i]) { var cs = bits(cand(b, i)); if (cs.length === 1) return { i: i, v: cs[0], why: 'tek aday: bu hücreye yalnızca ' + cs[0] + ' gelebilir' }; }
    var units = [];
    for (k = 0; k < 9; k++) {
      var row = [], col = [], box = [];
      for (var j = 0; j < 9; j++) { row.push(k * 9 + j); col.push(j * 9 + k); box.push((((k / 3) | 0) * 3 + ((j / 3) | 0)) * 9 + (k % 3) * 3 + j % 3); }
      units.push([row, (k + 1) + '. satırda'], [col, (k + 1) + '. sütunda'], [box, (k + 1) + '. kutuda']);
    }
    for (var u = 0; u < units.length; u++) {
      for (var v = 1; v <= 9; v++) {
        var spots = units[u][0].filter(function (p) { return !b[p] && (cand(b, p) & (1 << v)); });
        var placed = units[u][0].some(function (p) { return b[p] === v; });
        if (!placed && spots.length === 1) return { i: spots[0], v: v, why: 'gizli tekli: ' + units[u][1] + ' ' + v + ' rakamının gidebileceği tek yer burası' };
      }
    }
    return null;
  }

  root.addEventListener('input', function (e) {
    var el = e.target; if (el.tagName !== 'INPUT') return;
    el.value = el.value.replace(/[^1-9]/g, '').slice(-1);
    el.classList.remove('s', 'h', 'bad');
    if (el.value) { var nx = inputs[+el.dataset.i + 1]; if (nx) nx.focus(); }
    say('');
  });
  root.addEventListener('keydown', function (e) {
    var el = e.target; if (el.tagName !== 'INPUT') return;
    var i = +el.dataset.i, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
    if (d !== undefined && inputs[i + d]) { inputs[i + d].focus(); e.preventDefault(); }
    if (e.key === 'Backspace' && !el.value && inputs[i - 1]) { inputs[i - 1].focus(); }
  });

  var given = null;
  root.addEventListener('click', function (e) {
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.dataset.act, b = read();
    if (act === 'clear') { given = null; write(new Array(81).fill(0)); say(''); inputs[0].focus(); return; }
    if (act === 'example') { given = null; write(ORNEK.split('').map(Number)); say('Örnek bulmaca yüklendi. Şimdi “Çöz” ya da “İpucu” düğmesine bas.'); return; }
    if (act === 'random') {
      var diff = window.SudokuGen.DIFF[a.dataset.diff || 'HARD'];
      var g = window.SudokuGen.generate(diff, BigInt(Math.floor(Math.random() * 2147483646) + 1));
      given = null; write(g.givens); say(diff.title + ' bir bulmaca yüklendi.'); return;
    }
    var filled = b.filter(Boolean).length;
    if (filled < 17) { say('Önce bulmacanın rakamlarını gir. Tek çözümlü bir sudokuda en az 17 rakam bulunur.', 'err'); return; }
    var cnt = check(b); if (!cnt) return;
    if (act === 'solve') {
      var g0 = given || b.slice(), s = b.slice(); solve(s); write(s, g0); given = null;
      say(cnt > 1 ? 'Çözüldü, ama dikkat: bu bulmacanın birden fazla çözümü var. Biri gösterildi.' : 'Çözüldü! Mor rakamlar çözücünün bulduklarıdır. ✓', cnt > 1 ? 'err' : 'ok');
    } else if (act === 'hint') {
      if (!given) given = b.slice();
      var st = nextStep(b), i, v, why;
      if (st) { i = st.i; v = st.v; why = st.why; }
      else { var s2 = b.slice(); solve(s2); for (i = 0; i < 81; i++) if (!b[i]) break; v = s2[i]; why = 'bu adım için ileri teknikler gerekiyor (aday notları, çiftler, X-Wing)'; }
      inputs[i].value = v; inputs[i].classList.add('h'); inputs[i].focus();
      say(ROW(i) + '. satır, ' + COL(i) + '. sütun → ' + v + ' (' + why + ')', 'ok');
    }
  });
})();
