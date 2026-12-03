/*
  Raio-X · entrada com campo magnético.
  Adaptado de "CTA Campo Magnético" © 2026 Upward Creative Academy (licença: uso em projetos próprios e de clientes;
  proibido revender ou redistribuir como template). Versão do Comercial PRG: cores do sistema e alvo que muda
  (o botão "Procurar agora" e, depois, a caixa de busca).

  Uso: RaioX.ligar(escopo) depois de desenhar a tela. Procura .rx-palco; o alvo do campo é o elemento .rx-alvo dentro dele.
  RaioX.medir() quando o alvo mudar de tamanho ou de lugar.
*/
(function () {
  var FAR = [51, 70, 122], H1 = [57, 179, 240], H2 = [228, 251, 255];
  var TONES = [];
  for (var t = 0; t < 7; t++) {
    var f = t / 6, A = f < .5 ? FAR : H1, B = f < .5 ? H1 : H2, u = f < .5 ? f / .5 : (f - .5) / .5;
    TONES.push('rgb(' + Math.round(A[0] + (B[0] - A[0]) * u) + ',' + Math.round(A[1] + (B[1] - A[1]) * u) + ',' + Math.round(A[2] + (B[2] - A[2]) * u) + ')');
  }
  var still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  var jaAbriu = false; // a abertura do campo (traços crescendo) só acontece na primeira vez da sessão
  var atual = null;

  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

  function ligar(escopo) {
    var root = (escopo || document).querySelector('.rx-palco');
    if (!root || root.dataset.rxOn) return;
    root.dataset.rxOn = '1';
    if (atual) atual.parar();
    var cv = root.querySelector('.rx-cv'), ctx = cv && cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    root.classList.add('rx-js');

    // anel de texto em volta do botão
    function anel() {
      var a = root.querySelector('.rx-anel');
      if (!a || a.childElementCount) return;
      var txt = (a.getAttribute('data-texto') || '').toUpperCase().split('');
      txt.forEach(function (ch, i) { var b = document.createElement('b'); b.textContent = ch === ' ' ? ' ' : ch; b.style.transform = 'rotate(' + (i * 360 / txt.length).toFixed(2) + 'deg)'; a.appendChild(b); });
    }
    anel();

    // títulos que se revezam
    var tits = [].slice.call(root.querySelectorAll('.rx-tit')), ti = 0, timer = 0;
    function trocar() {
      if (tits.length < 2 || document.hidden) return;
      tits[ti].classList.remove('rx-on'); tits[ti].setAttribute('aria-hidden', 'true');
      ti = (ti + 1) % tits.length;
      tits[ti].classList.add('rx-on'); tits[ti].removeAttribute('aria-hidden');
    }
    if (!still) timer = setInterval(trocar, 5200);

    var W = 1, H = 1, dpr = 1, BX = 0, BY = 0, BR = 120, N = 0, X, Y, ANG, AV, LEN, raf = 0, last = 0, clock = 0;
    var visible = true, openAt = jaAbriu ? -10 : 0.15, GAP = coarse ? 30 : 26;
    var px = -1e4, py = -1e4, pOn = 0, ptrT = -1e9, waves = [], nextWave = 2.4, gx = 0, gy = 0;

    function medir() {
      if (!root.isConnected) return;
      var alvo = root.querySelector('.rx-alvo') || root;
      var rr = root.getBoundingClientRect(), sr = alvo.getBoundingClientRect();
      W = Math.max(1, rr.width); H = Math.max(1, rr.height);
      BX = sr.left - rr.left + sr.width / 2; BY = sr.top - rr.top + sr.height / 2;
      BR = cl(Math.min(sr.width, sr.height) / 2, 60, 150);
      dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var cols = Math.ceil(W / GAP) + 1, rows = Math.ceil(H / GAP) + 1, ox = (W - (cols - 1) * GAP) / 2, oy = (H - (rows - 1) * GAP) / 2, i = 0;
      var velhoN = N, vX = X, vY = Y, vA = ANG;
      N = cols * rows; X = new Float32Array(N); Y = new Float32Array(N); ANG = new Float32Array(N); AV = new Float32Array(N); LEN = new Float32Array(N);
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) { X[i] = ox + c * GAP; Y[i] = oy + r * GAP; ANG[i] = Math.atan2(BY - Y[i], BX - X[i]); i++; }
      // mesmo tamanho de grade: os traços continuam de onde estavam e giram até o alvo novo
      if (velhoN === N && vA) for (i = 0; i < N; i++) if (vX[i] === X[i] && vY[i] === Y[i]) ANG[i] = vA[i];
      if (!raf) draw(1);
    }

    function draw(dt) {
      var open = still ? 1 : cl((clock - openAt) / 1.6, 0, 1), e = 1 - Math.pow(1 - open, 3), i, k;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      if (e <= 0) return;
      var qp = .9 * pOn, rad = BR * .9, paths = [[], [], [], [], [], [], []];
      var kk = still ? 1 : 1 - Math.exp(-dt * 9), s8 = Math.min(.034, dt);
      for (i = 0; i < N; i++) {
        var x = X[i], y = Y[i], dx = BX - x, dy = BY - y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2) || 1;
        if (d < rad) continue;
        var s = BR * BR / d2, fx = dx / d * s, fy = dy / d * s, st = s, push = 0;
        if (qp > .01) { var ex = px - x, ey = py - y, ed = Math.sqrt(ex * ex + ey * ey + 400), sp = qp * Math.pow(150 / ed, 3); fx += ex / ed * sp; fy += ey / ed * sp; st += Math.min(1.2, sp) * .8; }
        for (k = 0; k < waves.length; k++) { var wv = waves[k], wx = x - wv.x, wy = y - wv.y, wd = Math.sqrt(wx * wx + wy * wy) || 1, rg = wd - wv.r, g = Math.exp(-rg * rg / 1800) * wv.a; if (g > .01) { fx += wx / wd * g * 2.4; fy += wy / wd * g * 2.4; push += g; } }
        var ta = Math.atan2(fy, fx), da = ta - ANG[i];
        da = da - Math.round(da / 6.2832) * 6.2832;
        if (still) ANG[i] = ta; else { AV[i] += (da * 120 - AV[i] * 14) * s8; ANG[i] += AV[i] * s8; }
        var str = Math.min(1, st * 1.1 + push * .8), len = (3 + 11 * str + push * 6) * e;
        LEN[i] += (len - LEN[i]) * kk;
        var L = LEN[i], ca = Math.cos(ANG[i]) * L / 2, sa = Math.sin(ANG[i]) * L / 2, pull = Math.min(7, str * 7 + push * 5) * e, cx = x + dx / d * pull, cy = y + dy / d * pull;
        paths[Math.min(6, Math.floor(str * 6.99))].push(cx - ca, cy - sa, cx + ca, cy + sa);
      }
      ctx.lineCap = 'round';
      for (k = 0; k < 7; k++) {
        var P = paths[k]; if (!P.length) continue;
        ctx.strokeStyle = TONES[k]; ctx.globalAlpha = (.5 + k * .08) * e; ctx.lineWidth = 1.1 + k * .16;
        ctx.beginPath(); for (i = 0; i < P.length; i += 4) { ctx.moveTo(P[i], P[i + 1]); ctx.lineTo(P[i + 2], P[i + 3]); } ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    function onda(x, y) { if (waves.length < 4) waves.push({ x: x == null ? BX : x, y: y == null ? BY : y, r: 0, a: 1 }); }
    function step(dt, now) {
      var idle = now - ptrT > 2600;
      var tx = BX + Math.cos(clock * .55) * BR * 2.1, ty = BY + Math.sin(clock * .83) * BR * 1.15;
      if (idle) { var k = 1 - Math.exp(-dt * 2); gx += (tx - gx) * k; gy += (ty - gy) * k; px = gx; py = gy; } else { gx = px; gy = py; }
      pOn += ((idle ? .75 : 1) - pOn) * (1 - Math.exp(-dt * 3));
      if (idle && clock > nextWave) { onda(); nextWave = clock + 6; }
      for (var i = waves.length - 1; i >= 0; i--) { var w = waves[i]; w.r += dt * 520; w.a = Math.max(0, 1 - w.r / Math.max(W, H)); if (w.a <= 0) waves.splice(i, 1); }
    }
    function pode() { return root.isConnected && visible && !still && !document.hidden; }
    function frame(now) {
      raf = 0;
      if (!root.isConnected) { parar(); return; }
      if (!pode()) return;
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; clock += dt;
      if (clock - openAt > 1.6) jaAbriu = true;
      step(dt, now); draw(dt);
    }
    function start() { if (!raf && pode()) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    function local(e) { var r = root.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; ptrT = performance.now(); }
    root.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') local(e); }, { passive: true });
    root.addEventListener('pointerleave', function () { ptrT = performance.now() - 2000; }, { passive: true });
    root.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('a, button, input, textarea, select, label, .rx-caixa')) return;
      local(e); onda(px, py);
    }, { passive: true });

    var ro = window.ResizeObserver ? new ResizeObserver(function () { medir(); }) : null;
    if (ro) ro.observe(root); else addEventListener('resize', medir);
    var io = window.IntersectionObserver ? new IntersectionObserver(function (en) { visible = en[en.length - 1].isIntersecting; if (visible) start(); }, { threshold: [0, .05] }) : null;
    if (io) io.observe(root);
    function vis() { if (!document.hidden) start(); }
    document.addEventListener('visibilitychange', vis);

    function parar() {
      cancelAnimationFrame(raf); raf = 0; clearInterval(timer);
      if (ro) ro.disconnect(); if (io) io.disconnect();
      document.removeEventListener('visibilitychange', vis);
      if (atual && atual.root === root) atual = null;
    }
    atual = { root: root, parar: parar, medir: medir, onda: onda };
    medir();
    setTimeout(medir, 400);
    if (still) draw(1); else start();
  }

  window.RaioX = {
    ligar: ligar,
    medir: function () { if (atual) { atual.medir(); } },
    onda: function () { if (atual) atual.onda(); },
  };
})();
