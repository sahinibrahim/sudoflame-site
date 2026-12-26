/*
 * SudoFlame "Sudoku Oyna" motoru: sınırsız, rastgele bulmaca.
 * Kullanım: <section id="play" class="sf" data-mode="EASY"> ... </section>
 * Modlar: EASY, MEDIUM, HARD, EXPERT (9×9, sudoku-gen.js ile) ve K4, K6 (çocuklar için 4×4 / 6×6).
 * İçerideki [data-mode] düğmeleri modu sayfa içinde değiştirir.
 * Her modun yarım kalan oyunu ve istatistiği bu tarayıcıda (localStorage) saklanır.
 * Günlük sudoku (daily.js) bundan bağımsızdır; ona dokunma, uygulamayla aynı bulmacayı vermesi gerekir.
 */
(function () {
  'use strict';
  var root = document.getElementById('play');
  if (!root) return;

  var MODES = {
    EASY: { n: 9, title: 'Kolay', emoji: '🌱' },
    MEDIUM: { n: 9, title: 'Orta', emoji: '🔥' },
    HARD: { n: 9, title: 'Zor', emoji: '⚡' },
    EXPERT: { n: 9, title: 'Uzman', emoji: '💎' },
    K4: { n: 4, title: '4×4', emoji: '🐣', clues: 6 },
    K6: { n: 6, title: '6×6', emoji: '🧸', clues: 14 }
  };

  function load(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function fmtTime(s) { var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function newSeed() { return Math.floor(Math.random() * 2147483646) + 1; }

  // 4×4 ve 6×6 üretici: assets/kucuk-gen.js (window.KucukGen)
  function boxDims(n) { return n === 4 ? [2, 2] : n === 6 ? [2, 3] : [3, 3]; } // [satır, sütun]
  function makePuzzle(mode, seed) {
    var m = MODES[mode];
    if (m.n === 9) { var g = window.SudokuGen.generate(window.SudokuGen.DIFF[mode], BigInt(seed)); return { givens: g.givens, solution: g.solution }; }
    return window.KucukGen.generate(m.n, m.clues, seed);
  }

  var $ = function (s) { return root.querySelector(s); };
  var boardEl = $('.sf-board'), padEl = $('.sf-pad'), timeEl = $('[data-time]'), mistEl = $('[data-mist]'),
    winsEl = $('[data-wins]'), diffEl = $('[data-diff]'), noteBtn = $('[data-act=note]'), winEl = $('.sf-win');
  var mode = root.dataset.mode in MODES ? root.dataset.mode : 'EASY';
  var n, bd, P, S, sel = -1, noteMode = false, timer = null, cells = [], padBtns = [];

  // URL'de #kolay, #orta, #zor, #uzman varsa o modla aç (yalnız mod düğmesi olan sayfada)
  (function () {
    var h = { '#kolay': 'EASY', '#orta': 'MEDIUM', '#zor': 'HARD', '#uzman': 'EXPERT', '#4x4': 'K4', '#6x6': 'K6' }[location.hash];
    if (h && root.querySelector('button[data-mode="' + h + '"]')) mode = h;
  })();

  // Paylaşılan bulmaca: ?bulmaca=zor-12345 (mod-tohum). Aynı tohum her zaman aynı bulmacayı verir.
  // Ayrı bir anahtarda saklanır ki bağlantıyı açan kişinin yarım kalan kendi oyunu silinmesin.
  var SLUG = { EASY: 'kolay', MEDIUM: 'orta', HARD: 'zor', EXPERT: 'uzman', K4: '4x4', K6: '6x6' };
  var shared = 0; // oynanan paylaşılan bulmacanın tohumu, yoksa 0
  (function () {
    var q = /[?&]bulmaca=([a-z0-9]+)-(\d{1,10})(?=&|$)/.exec(location.search);
    if (!q) return;
    var md = Object.keys(SLUG).filter(function (k) { return SLUG[k] === q[1]; })[0], seed = +q[2];
    if (!md || seed < 1 || seed > 2147483646) return;
    if (md !== mode && !root.querySelector('button[data-mode="' + md + '"]')) return;
    mode = md;
    var own = load('sf-play-' + md);
    if (!own || own.seed !== seed) shared = seed; // kendi oyunuysa kaldığı yerden sürer
  })();
  function leaveShared() {
    shared = 0;
    if (/[?&]bulmaca=/.test(location.search)) history.replaceState(null, '', location.pathname);
  }

  function key() { return 'sf-play-' + mode + (shared ? '-paylasilan' : ''); }
  function stats() { return load('sf-play-stats') || {}; }

  function buildBoard() {
    boardEl.innerHTML = ''; padEl.innerHTML = ''; cells = []; padBtns = [];
    boardEl.style.gridTemplateColumns = 'repeat(' + n + ',minmax(0,1fr))';
    boardEl.style.gridTemplateRows = 'repeat(' + n + ',minmax(0,1fr))';
    padEl.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
    root.classList.remove('sf-n4', 'sf-n6', 'sf-n9'); root.classList.add('sf-n' + n);
    for (var i = 0; i < n * n; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sf-cell'; b.dataset.i = i;
      b.addEventListener('click', function () { select(+this.dataset.i); });
      boardEl.appendChild(b); cells.push(b);
    }
    for (var v = 1; v <= n; v++) {
      var pb = document.createElement('button');
      pb.type = 'button'; pb.className = 'sf-num'; pb.dataset.n = v;
      pb.innerHTML = v + '<small></small>';
      pb.setAttribute('aria-label', v + ' yaz');
      pb.addEventListener('click', function () { input(+this.dataset.n); });
      padEl.appendChild(pb); padBtns.push(pb);
    }
  }

  function fresh(seed) { return { seed: seed, v: null, notes: null, t: 0, m: 0, h: 0, done: false, undo: [] }; }

  function start(newMode, forceNew) {
    stopTimer(); sel = -1;
    if (newMode) mode = newMode;
    var m = MODES[mode];
    if (n !== m.n) { n = m.n; bd = boxDims(n); buildBoard(); }
    S = forceNew ? null : load(key());
    if (!S || !S.seed || !S.v || S.v.length !== n * n || (shared && S.seed !== shared)) S = fresh(shared || newSeed());
    P = makePuzzle(mode, S.seed);
    if (!S.v) { S.v = P.givens.slice(); S.notes = new Array(n * n).fill(0); }
    diffEl.textContent = m.emoji + ' ' + m.title;
    root.querySelectorAll('button[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false'); });
    winEl.hidden = true;
    persist(); render();
    if (S.done) showWin(); else startTimer();
  }

  function persist() { var c = Object.assign({}, S); c.undo = S.undo.slice(-60); save(key(), c); }

  function peers(i) {
    var r = (i / n) | 0, c = i % n, br = r - r % bd[0], bc = c - c % bd[1], out = [];
    for (var k = 0; k < n; k++) { out.push(r * n + k); out.push(k * n + c); }
    for (var rr = br; rr < br + bd[0]; rr++) for (var cc = bc; cc < bc + bd[1]; cc++) out.push(rr * n + cc);
    return out;
  }

  function render() {
    var selVal = sel >= 0 ? S.v[sel] : 0, peer = {};
    if (sel >= 0) peers(sel).forEach(function (p) { peer[p] = 1; });
    var counts = new Array(n + 1).fill(0);
    for (var i = 0; i < n * n; i++) {
      var el = cells[i], v = S.v[i], given = P.givens[i] !== 0, wrong = v && v !== P.solution[i];
      var r = (i / n) | 0, c = i % n;
      if (v && !wrong) counts[v]++;
      el.className = 'sf-cell' + ((c + 1) % bd[1] === 0 && c < n - 1 ? ' br' : '') + ((r + 1) % bd[0] === 0 && r < n - 1 ? ' bb' : '') +
        (c === n - 1 ? ' lc' : '') + (r === n - 1 ? ' lr' : '') +
        (given ? ' g' : '') + (wrong ? ' bad' : '') + (i === sel ? ' sel' : peer[i] ? ' peer' : '') +
        (selVal && v === selVal && i !== sel ? ' same' : '');
      if (v) { el.textContent = v; el.setAttribute('aria-label', (r + 1) + '. satır ' + (c + 1) + '. sütun: ' + v + (wrong ? ', hatalı' : '')); }
      else if (S.notes[i]) {
        var h = '<span class="nt" style="grid-template-columns:repeat(' + (n === 4 ? 2 : 3) + ',1fr)">';
        for (var k = 1; k <= n; k++) h += '<i>' + ((S.notes[i] & (1 << k)) ? k : '') + '</i>';
        el.innerHTML = h + '</span>';
        el.setAttribute('aria-label', (r + 1) + '. satır ' + (c + 1) + '. sütun: boş, notlu');
      } else { el.textContent = ''; el.setAttribute('aria-label', (r + 1) + '. satır ' + (c + 1) + '. sütun: boş'); }
    }
    padBtns.forEach(function (b, k) {
      var left = n - counts[k + 1];
      b.querySelector('small').textContent = left > 0 ? left : '';
      b.classList.toggle('full', left <= 0);
    });
    noteBtn.classList.toggle('on', noteMode);
    noteBtn.setAttribute('aria-pressed', noteMode ? 'true' : 'false');
    timeEl.textContent = fmtTime(S.t);
    mistEl.textContent = S.m;
    if (winsEl) winsEl.textContent = (stats()[mode] || {}).w || 0;
  }

  function select(i) { sel = i; render(); if (i >= 0) cells[i].focus({ preventScroll: true }); }
  function pushUndo(i) { S.undo.push([i, S.v[i], S.notes[i]]); }

  function input(v) {
    if (S.done || sel < 0 || P.givens[sel] !== 0 || v > n) return;
    if (noteMode) {
      if (S.v[sel]) return;
      pushUndo(sel); S.notes[sel] ^= 1 << v;
    } else {
      if (S.v[sel] === v) return;
      pushUndo(sel); S.v[sel] = v; S.notes[sel] = 0;
      if (v !== P.solution[sel]) S.m++;
      else peers(sel).forEach(function (p) { if (S.notes[p] & (1 << v)) S.notes[p] &= ~(1 << v); });
    }
    persist(); render(); checkWin();
  }

  function erase() {
    if (S.done || sel < 0 || P.givens[sel] !== 0 || (!S.v[sel] && !S.notes[sel])) return;
    pushUndo(sel); S.v[sel] = 0; S.notes[sel] = 0; persist(); render();
  }

  function undo() {
    if (S.done || !S.undo.length) return;
    var u = S.undo.pop(); S.v[u[0]] = u[1]; S.notes[u[0]] = u[2]; sel = u[0]; persist(); render();
  }

  function hint() {
    if (S.done) return;
    var i = sel;
    if (i < 0 || P.givens[i] !== 0 || S.v[i] === P.solution[i]) {
      i = -1;
      for (var k = 0; k < n * n; k++) if (S.v[k] !== P.solution[k]) { i = k; break; }
    }
    if (i < 0) return;
    pushUndo(i); S.v[i] = P.solution[i]; S.notes[i] = 0; S.h++;
    var v = P.solution[i];
    peers(i).forEach(function (p) { if (S.notes[p] & (1 << v)) S.notes[p] &= ~(1 << v); });
    sel = i; persist(); render(); checkWin();
  }

  function checkWin() {
    for (var i = 0; i < n * n; i++) if (S.v[i] !== P.solution[i]) return;
    S.done = true; stopTimer();
    var st = stats(), s = st[mode] || { w: 0, best: 0 };
    s.w++; if (!S.h && (!s.best || S.t < s.best)) s.best = S.t;
    st[mode] = s; save('sf-play-stats', st);
    persist(); sel = -1; render(); showWin(true);
    // konfeti yalnız data-konfeti olan oyunda (şimdilik çocuk sudokusu)
    if (root.hasAttribute('data-konfeti') && window.SFKonfeti) window.SFKonfeti(boardEl);
  }

  function showWin(isNew) {
    var s = stats()[mode] || {};
    winEl.hidden = false;
    winEl.querySelector('[data-wtime]').textContent = fmtTime(S.t);
    winEl.querySelector('[data-wmist]').textContent = S.m;
    winEl.querySelector('[data-whint]').textContent = S.h;
    var best = winEl.querySelector('[data-wbest]');
    if (best) best.textContent = s.best ? fmtTime(s.best) : '–';
    if (isNew) winEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function shareText() {
    var m = MODES[mode];
    return 'SudoFlame ' + m.title + ' Sudoku ' + m.emoji + '\n✅ ' + fmtTime(S.t) + (S.m ? ' · ❌ ' + S.m : ' · hatasız') + (S.h ? ' · 💡 ' + S.h : '') +
      '\n' + location.origin + location.pathname + '?bulmaca=' + SLUG[mode] + '-' + S.seed;
  }

  function startTimer() {
    stopTimer();
    timer = setInterval(function () {
      if (document.hidden || S.done) return;
      S.t++; timeEl.textContent = fmtTime(S.t);
      if (S.t % 5 === 0) persist();
    }, 1000);
  }
  function stopTimer() { if (timer) clearInterval(timer); timer = null; }

  root.addEventListener('click', function (e) {
    var md = e.target.closest('button[data-mode]');
    if (md && md.dataset.mode in MODES) { if (md.dataset.mode !== mode) { persist(); leaveShared(); start(md.dataset.mode); } return; }
    var a = e.target.closest('[data-act]'); if (!a) return;
    var act = a.dataset.act;
    if (act === 'note') { noteMode = !noteMode; render(); }
    else if (act === 'erase') erase();
    else if (act === 'undo') undo();
    else if (act === 'hint') hint();
    else if (act === 'new') {
      // paylaşılan bulmacadan çıkınca yarım kalan kendi oyununa dön, yoksa yeni bulmaca aç
      var back = shared; leaveShared();
      var own = back ? load(key()) : null;
      start(null, !(own && !own.done));
    }
    else if (act === 'reset') { S = fresh(S.seed); S.v = P.givens.slice(); S.notes = new Array(n * n).fill(0); persist(); winEl.hidden = true; render(); startTimer(); }
    else if (act === 'share') {
      var txt = shareText();
      if (navigator.share) navigator.share({ text: txt }).catch(function () { });
      else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { a.textContent = 'Kopyalandı ✓'; });
    }
  });

  boardEl.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k >= '1' && k <= '9') { input(+k); e.preventDefault(); return; }
    if (k === 'Backspace' || k === 'Delete' || k === '0') { erase(); e.preventDefault(); return; }
    if (k === 'n' || k === 'N') { noteMode = !noteMode; render(); return; }
    if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { undo(); e.preventDefault(); return; }
    var d = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, ArrowDown: 4 }[k];
    if (d) {
      var cur = sel < 0 ? 0 : sel, r = (cur / n) | 0, c = cur % n;
      if (d === 1) c = (c + n - 1) % n; else if (d === 2) c = (c + 1) % n; else if (d === 3) r = (r + n - 1) % n; else r = (r + 1) % n;
      select(r * n + c); e.preventDefault();
    }
  });

  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !S.done) persist(); });

  root.classList.add('ready');
  start();
})();
