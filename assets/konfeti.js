/* SudoFlame konfeti: bulmaca bitince kısa bir konfeti patlaması. Harici kütüphane yok.
 * Kullanım: window.SFKonfeti()  — "hareketi azalt" ayarı açıksa hiçbir şey yapmaz. */
(function () {
  'use strict';
  var RENK = ['#6b3bff', '#b39bff', '#ff7a1a', '#ffc93c', '#ff5f8a', '#2ee6b0', '#63c3ff'];
  var SURE = 2600; // ms

  window.SFKonfeti = function (kaynak) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);

    // patlama merkezi: verilen öğenin ortası, yoksa ekranın ortası
    var cx = W / 2, cy = H * 0.45;
    if (kaynak && kaynak.getBoundingClientRect) { var r = kaynak.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }

    var parca = [], adet = Math.min(170, Math.round(W / 3) + 60);
    for (var i = 0; i < adet; i++) {
      var aci = Math.random() * Math.PI * 2, hiz = 6 + Math.random() * 11;
      parca.push({
        x: cx, y: cy, vx: Math.cos(aci) * hiz, vy: Math.sin(aci) * hiz - 7,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4,
        c: RENK[i % RENK.length], yuvarlak: Math.random() < 0.3
      });
    }
    var bas = performance.now();
    function kare(t) {
      var gecen = t - bas, s = Math.min(1, gecen / SURE);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = s < 0.7 ? 1 : 1 - (s - 0.7) / 0.3;
      for (var k = 0; k < parca.length; k++) {
        var p = parca[k];
        p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.yuvarlak) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.283); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 2)), p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1);
        ctx.restore();
      }
      if (s < 1) requestAnimationFrame(kare); else cv.remove();
    }
    requestAnimationFrame(kare);
  };
})();
