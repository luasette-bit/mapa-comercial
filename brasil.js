/* Texto Fenda · © 2026 Upward Creative Academy · uso liberado em projetos próprios e de clientes (adaptado: cores e fonte do sistema) */
(function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    var FS = [
      'precision highp float;',
      'uniform sampler2D uA,uB;uniform vec2 uRes;uniform float uMid,uX,uAmp,uSig,uDpr,uL,uR,uPad;uniform vec3 uGlow;',
      'void main(){',
      '  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);',
      '  float h=uAmp*exp(-pow(p.x-uX,2.)/(2.*uSig*uSig));',            // meia abertura da fenda neste x
      '  h*=smoothstep(uL+uPad*.2,uL+uPad*2.6,p.x)*(1.-smoothstep(uR-uPad*2.6,uR-uPad*.2,p.x));',  // fecha nas pontas da palavra
      '  float d=p.y-uMid;',
      '  float sy=d<0.?p.y+h:p.y-h;',                                    // metade de cima sobe, de baixo desce
      '  vec4 o=texture2D(uA,vec2(p.x,sy)/uRes);',
      '  float e=exp(-abs(sy-uMid)/(2.5*uDpr));',                        // perto do corte: borda acesa
      '  float lit=.14+.86*min(1.,h/(5.*uDpr));',
      '  o.rgb=mix(o.rgb,(uGlow+vec3(.35))*o.a,e*lit*.9);',
      '  vec4 i=texture2D(uB,p/uRes);',
      '  float k=clamp(abs(d)/max(h,.001),0.,1.);',
      '  i.rgb+=uGlow*pow(k,5.)*.55*i.a;',                               // a luz fica mais forte junto às bordas
      '  i*=smoothstep(0.,2.*uDpr,h);',
      '  float m=smoothstep(h-uDpr,h+uDpr,abs(d));',
      '  gl_FragColor=mix(i,o,m);',
      '}'].join('\n');
    function hex(c) { var m = /#?([0-9a-f]{6})/i.exec(c || ''); var n = m ? parseInt(m[1], 16) : 0xff2a2a; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
    window.MBX_FENDA = function (h2) {
      if (h2.dataset.upwOn) return; h2.dataset.upwOn = '1';
      var word = h2.textContent.trim(), inner = h2.getAttribute('data-inner') || '';
      if (inner) { var sr = document.createElement('span'); sr.className = 'upw-slit__sr'; sr.textContent = ' — ' + inner; h2.appendChild(sr); }
      var cv = document.createElement('canvas'); cv.className = 'upw-slit__c'; cv.setAttribute('aria-hidden', 'true');
      var gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl) return;
      function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
      h2.appendChild(cv); h2.classList.add('is-on');
      gl.useProgram(pr);
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      var U = {}; ['uA', 'uB', 'uRes', 'uMid', 'uX', 'uAmp', 'uSig', 'uDpr', 'uGlow', 'uL', 'uR', 'uPad'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      function tex(unit) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); ['TEXTURE_WRAP_S', 'TEXTURE_WRAP_T'].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, gl[k], gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }
      var tA = tex(0), tB = tex(1); gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1);

      var W = 1, H = 1, dpr = 1, fs = 100, mid = 0, maxAmp = 0, glow = [1, .16, .16], tL = 0, tR = 1;
      function paint() { // desenha as duas camadas (fora e dentro) e manda para a placa de vídeo
        if (!h2.isConnected || !isFinite(parseFloat(getComputedStyle(h2).fontSize))) return;
        var r = cv.getBoundingClientRect(), cs = getComputedStyle(h2);
        dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(1, Math.round(r.width * dpr)); H = Math.max(1, Math.round(r.height * dpr));
        cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
        fs = parseFloat(cs.fontSize) * dpr; glow = hex(cs.getPropertyValue('--upw-red'));
        var f1 = cs.getPropertyValue('--upw-font').trim() || 'Impact', f2 = cs.getPropertyValue('--upw-font-2').trim() || 'Georgia, serif';
        var A = document.createElement('canvas'), B = document.createElement('canvas'); A.width = B.width = W; A.height = B.height = H;
        var a = A.getContext('2d'), b = B.getContext('2d');
        a.font = '800 ' + fs + 'px ' + f1; a.textAlign = 'center'; a.textBaseline = 'alphabetic';
        if ('letterSpacing' in a) a.letterSpacing = (fs * -.02) + 'px';
        var capH = a.measureText('H').actualBoundingBoxAscent || fs * .72, base = H / 2 + capH / 2, capTop = base - capH;
        mid = base - capH / 2; // linha do corte: meio das maiúsculas (acentos ficam fora da conta)
        var g = a.createLinearGradient(0, capTop, 0, base); g.addColorStop(0, cs.getPropertyValue('--upw-text').trim() || '#f3eee6'); g.addColorStop(1, cs.getPropertyValue('--upw-text-2').trim() || '#cbbfae');
        a.fillStyle = g; a.fillText(word, W / 2, base);
        var tw = a.measureText(word).width; tL = W / 2 - tw / 2; tR = W / 2 + tw / 2;
        maxAmp = fs * .3;
        var cav = b.createLinearGradient(0, mid - maxAmp, 0, mid + maxAmp), cc = cs.getPropertyValue('--upw-cavity').trim() || '#2a0606';
        cav.addColorStop(0, '#000'); cav.addColorStop(.5, cc); cav.addColorStop(1, '#000');
        b.fillStyle = cav; b.fillRect(0, 0, W, H);
        if (inner) {
          var isz = fs * (parseFloat(cs.getPropertyValue('--upw-inner')) || .44); b.font = '600 ' + isz + 'px ' + f2; b.textAlign = 'center'; b.textBaseline = 'middle';
          b.shadowColor = cs.getPropertyValue('--upw-red').trim() || '#ff2a2a'; b.shadowBlur = isz * .35;
          b.fillStyle = cs.getPropertyValue('--upw-red').trim() || '#ff2a2a'; b.fillText(inner, W / 2, mid + isz * .04);
          b.shadowBlur = 0; b.fillStyle = 'rgba(225,245,255,.6)'; b.fillText(inner, W / 2, mid + isz * .04);
        }
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tA); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, A);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, B);
      }
      var X = 0, Amp = 0, Sig = 100, Xt = 0, At = 0, St = 100, px = 0, py = 0, over = false, lastReal = -1e9, tear = -1e9, raf = 0, visible = false, lastT = 0, auto = 0, nextTear = 0;
      function render() {
        gl.uniform2f(U.uRes, W, H); gl.uniform1f(U.uMid, mid); gl.uniform1f(U.uX, X); gl.uniform1f(U.uAmp, Amp); gl.uniform1f(U.uSig, Math.max(1, Sig)); gl.uniform1f(U.uDpr, dpr);
        gl.uniform3f(U.uGlow, glow[0], glow[1], glow[2]); gl.uniform1f(U.uL, tL); gl.uniform1f(U.uR, tR); gl.uniform1f(U.uPad, fs * .22);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      paint();
      if (reduce) { X = W / 2; Amp = maxAmp * .8; Sig = W * .5; render(); new ResizeObserver(function () { paint(); X = W / 2; Amp = maxAmp * .8; Sig = W * .5; render(); }).observe(h2); return; }
      X = Xt = W / 2; Sig = St = Math.max(70 * dpr, W * .12);
      function frame(t) {
        raf = 0; if (!visible) { lastT = 0; return; }
        var dt = lastT ? Math.min(.05, (t - lastT) / 1000) : 1 / 60; lastT = t;
        var narrow = Math.max(70 * dpr, W * .12);
        if (t - lastReal > 2000) { // piloto automático
          auto += dt; Xt = W * (.5 + .4 * Math.sin(auto * .62)); At = maxAmp * .7; St = narrow;
          if (t > nextTear) { tear = t; nextTear = t + 5600; }
        } else if (over) { Xt = px; var dy = Math.abs(py - mid); At = maxAmp * Math.max(.3, 1 - dy / (fs * .95)); St = narrow; }
        else At = 0;
        if (t - tear < 1500) { At = maxAmp * 1.05; St = W * 1.4; } // rasgo: a palavra abre inteira
        X += (Xt - X) * Math.min(1, dt * 7); Amp += (At - Amp) * Math.min(1, dt * 6); Sig += (St - Sig) * Math.min(1, dt * (St > Sig ? 3.2 : 5));
        render();
        if (Math.abs(At - Amp) > .3 || Math.abs(Xt - X) > .5 || Math.abs(St - Sig) > 1 || t - lastReal > 2000 || t - tear < 1600) raf = requestAnimationFrame(frame); else lastT = 0;
      }
      function kick() { if (!raf && visible) raf = requestAnimationFrame(frame); }
      function point(e) { var r = cv.getBoundingClientRect(); px = (e.clientX - r.left) * dpr; py = (e.clientY - r.top) * dpr; }
      h2.addEventListener('pointermove', function (e) { point(e); over = true; lastReal = performance.now(); kick(); });
      h2.addEventListener('pointerleave', function () { over = false; kick(); });
      h2.addEventListener('pointerdown', function (e) { point(e); lastReal = performance.now(); tear = performance.now(); kick(); });
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { lastT = 0; kick(); } }).observe(h2);
      var lw = 0; if (window.ResizeObserver) new ResizeObserver(function () { var w = h2.clientWidth; if (w !== lw) { lw = w; paint(); render(); kick(); } }).observe(h2);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { paint(); render(); kick(); });
      nextTear = performance.now() + 2600;
    };
  })();

/* Mapeamento Brasil (v225)
   Abertura (PRG Software conquistando o Brasil) → botão abre a tela cheia com três abas:
   Planejar (mapa de satélite: escolher estado e cidades e pedir o mapeamento), Subir lote (conferência antes de entrar no sistema)
   e Administradoras (estado › cidade › cartões com donos, telefones, endereço e sistema).
   Dados reais: view mapa, socios, status das fichas (pxPorCnpj), pedidos_mapeamento e lotes_mapeamento. */
(function () {
  "use strict";
  let A = null, raiz = null;
  const M = { rows: null, brutas: null, carregando: false, erro: "", geoUF: null, geoMun: new Map(), aberto: false, aba: "plan",
    pedidos: [], lotes: [], loteSel: null, decis: {}, uf: null, sel: new Set(), prof: "A",
    ad: { uf: null, cid: null, bc: "", ba: "", st: "todas", nv: "todos", sis: "todos", vista: "cartao", ver: 20 } };
  const COLS = "cnpj,cnpj_basico,razao_social,nome_fantasia,uf,municipio,municipio_ibge,bairro,logradouro,numero,complemento,cep,data_inicio,telefone1,telefone2,tel_status,whatsapp,email,email_status,site,site_situacao,sistema,sistema_status,sistema_marcado,lat,lon,geo_precisao,nota";
  const UFN = { AC: "Acre", AL: "Alagoas", AM: "Amazonas", AP: "Amapá", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MG: "Minas Gerais", MS: "Mato Grosso do Sul", MT: "Mato Grosso", PA: "Pará", PB: "Paraíba", PE: "Pernambuco", PI: "Piauí", PR: "Paraná", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RO: "Rondônia", RR: "Roraima", RS: "Rio Grande do Sul", SC: "Santa Catarina", SE: "Sergipe", SP: "São Paulo", TO: "Tocantins" };
  const CAP = { AC: "Rio Branco", AL: "Maceió", AM: "Manaus", AP: "Macapá", BA: "Salvador", CE: "Fortaleza", DF: "Brasília", ES: "Vitória", GO: "Goiânia", MA: "São Luís", MG: "Belo Horizonte", MS: "Campo Grande", MT: "Cuiabá", PA: "Belém", PB: "João Pessoa", PE: "Recife", PI: "Teresina", PR: "Curitiba", RJ: "Rio de Janeiro", RN: "Natal", RO: "Porto Velho", RR: "Boa Vista", RS: "Porto Alegre", SC: "Florianópolis", SE: "Aracaju", SP: "São Paulo", TO: "Palmas" };
  const DDD = { AC: [68], AL: [82], AM: [92, 97], AP: [96], BA: [71, 73, 74, 75, 77], CE: [85, 88], DF: [61], ES: [27, 28], GO: [61, 62, 64], MA: [98, 99], MG: [31, 32, 33, 34, 35, 37, 38], MS: [67], MT: [65, 66], PA: [91, 93, 94], PB: [83], PE: [81, 87], PI: [86, 89], PR: [41, 42, 43, 44, 45, 46], RJ: [21, 22, 24], RN: [84], RO: [69], RR: [95], RS: [51, 53, 54, 55], SC: [47, 48, 49], SE: [79], SP: [11, 12, 13, 14, 15, 16, 17, 18, 19], TO: [63] };
  const SITE_RUIM = new Set(["sem_site", "email_do_contador", "fora_do_ar"]);
  const G = { falei: "f", demo: "f", nao: "f", tentei: "t" };
  const COR = { f: "#1E9E5A", t: "#E0A100" };
  const SAT = "geo/sat-br.jpg?v=1", SATB = [[-52, -100], [22, -8]];
  const $ = (s, r = document) => r.querySelector(s);
  const so = (t) => String(t || "").replace(/\D/g, "");
  const reduz = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (v) => A.esc(v), fmt = (n) => A.fmtN(n);
  const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

  /* ------------------------------------------------------------------ dados */
  function preparar(lista) {
    const st = A.statusPorCnpj();
    return lista.map((r) => {
      const tel = !!(r.telefone1 || r.telefone2) && r.tel_status !== "errado", wpp = !!r.whatsapp, mail = !!r.email && r.email_status !== "errado", site = !!r.site && !SITE_RUIM.has(r.site_situacao);
      const n = tel + wpp + mail + site, nv = !n ? "" : site && tel && (wpp || mail) ? "A" : n >= 2 ? "B" : "C";
      const s = st.get(so(r.cnpj)), g = s ? G[s.s] || "n" : "n", sis = A.sistemaDe(r).nome || "";
      const score = (nv === "A" ? 30 : nv === "B" ? 20 : nv === "C" ? 10 : 0) + (g === "n" ? 8 : g === "t" ? 4 : 0) + (/superl/i.test(sis) ? 5 : sis ? 3 : 0) + (r.nota || 0) / 20;
      return { r, nv, g, txt: s ? s.txt : "Nunca tentei", sis, tel, wpp, mail, site, score, cod: String(r.municipio_ibge || ""), geo: r.lat != null && ["rua", "endereco", "bairro"].includes(r.geo_precisao) };
    });
  }
  function assinatura() { let s = ""; A.statusPorCnpj().forEach((v, k) => { s += k + v.s; }); return (M.brutas ? M.brutas.length : 0) + "|" + s.length + "|" + hashS(s); }
  function hashS(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
  function recalcular(forcar) { if (!M.brutas) return false; const sg = assinatura(); if (!forcar && sg === M.sig && M.rows) return false; M.sig = sg; M.rows = preparar(M.brutas); M.cache = new Map(); return true; }
  async function carregar(forcar) {
    if (M.carregando || (M.brutas && !forcar)) return;
    M.carregando = true; M.erro = "";
    try {
      await A.garantirLig();
      const [rows, geo, br] = await Promise.all([
        A.tudo(() => A.sb.from("mapa").select(COLS).eq("removido", false).neq("referencia_receita", "exemplo").eq("situacao", "ATIVA").order("cnpj"), "mbx-brasil"),
        M.geoUF || fetch("geo/uf.json?v=1").then((r) => r.json()),
        M.geoBR || fetch("geo/br.json?v=1").then((r) => r.json()).catch(() => null),
      ]);
      M.brutas = rows; M.geoUF = geo; M.geoBR = br; recalcular(true);
      await carregarMapeadas();
      carregarFila();
    } catch (e) { console.error(e); M.erro = "Não consegui carregar o mapeamento agora. Verifique a internet e tente de novo."; }
    finally { M.carregando = false; desenhar(); }
  }
  // v232: só as administradoras que entraram pelos meus mapeamentos (empresas.lote_id)
  async function carregarMapeadas() {
    const { data, error } = await A.sb.rpc("mapeadas");
    M.mapeadas = new Map((error ? [] : data || []).map((x) => [so(x.cnpj), x])); M.cache = new Map();
  }
  async function carregarFila() {
    const [p, l] = await Promise.all([
      A.sb.from("pedidos_mapeamento").select("*").neq("status", "cancelado").order("criado_em", { ascending: false }).limit(40),
      A.sb.from("lotes_mapeamento").select("id,pedido_id,uf,titulo,preparado_por,status,criado_em,linhas").eq("status", "conferir").order("criado_em", { ascending: false }).limit(10),
    ]);
    M.pedidos = p.data || []; M.lotes = l.data || [];
    if (M.loteSel && !M.lotes.some((x) => x.id === M.loteSel)) M.loteSel = null;
    const bd = $("#mbx-badge"); if (bd) { bd.textContent = M.lotes.length; bd.hidden = !M.lotes.length; }
    if (M.aberto) { if (M.aba === "plan") lado(); else if (M.aba === "lote") lote(); }
  }
  async function geoMun(uf) {
    if (M.geoMun.has(uf)) return M.geoMun.get(uf);
    const p = fetch(`geo/mun-${uf}.json?v=1`).then((r) => r.json()).then((g) => {
      // capital e região: municípios com centro a até ~45 km do centro da capital
      const fs = g.features, cap = fs.find((f) => f.properties.n === CAP[uf]), cc = cap ? centro(cap.geometry) : null;
      fs.forEach((f) => { const c = centro(f.geometry); f.properties.cap = !!cap && f === cap; f.properties.rm = !!cc && Math.hypot(c[0] - cc[0], c[1] - cc[1]) < 0.42; f.properties.ctr = c; });
      return g;
    }).catch(() => null);
    M.geoMun.set(uf, p); const d = await p; M.geoMun.set(uf, d); return d;
  }
  function centro(g) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const anda = (c) => (typeof c[0] === "number" ? (x0 = Math.min(x0, c[0]), x1 = Math.max(x1, c[0]), y0 = Math.min(y0, c[1]), y1 = Math.max(y1, c[1])) : c.forEach(anda)); anda(g.coordinates); return [(x0 + x1) / 2, (y0 + y1) / 2]; }
  // v232: o Planejar mostra só o que veio dos meus mapeamentos (o mapeamento antigo do sistema fica fora desta página)
  const vis = () => { const m = M.mapeadas || new Map(); return (M.rows || []).filter((x) => m.has(so(x.r.cnpj))); };
  const comCanal = () => vis().filter((x) => x.nv);
  function porUF() { const m = new Map(); comCanal().forEach((x) => m.set(x.r.uf, (m.get(x.r.uf) || 0) + 1)); return m; }
  function porCod(uf) { if (M.cache && M.cache.has(uf)) return M.cache.get(uf); const m = new Map(); vis().filter((x) => x.r.uf === uf).forEach((x) => { if (!m.has(x.cod)) m.set(x.cod, []); m.get(x.cod).push(x); }); if (M.cache) M.cache.set(uf, m); return m; }
  const NOMES = new Map();
  const nomeCid = (cod, r) => NOMES.get(String(cod)) || A.titulo((r && r.municipio) || "Sem cidade");

  /* ------------------------------------------------------------- moldura */
  function montar(el, api) {
    A = api; if (!el) return;
    if (el === raiz && el.childElementCount) { atualizar(); return; }
    raiz = el;
    if (!M.brutas) { carregar(); desenhar(); return; }
    recalcular();
    desenhar();
  }
  // chegaram dados no sistema: só mexe no que mudou, uma vez por quadro, sem perder rolagem nem filtros
  let atuT = 0;
  function atualizar() {
    if (atuT) return;
    atuT = setTimeout(() => { atuT = 0;
      if (!M.brutas || !recalcular()) return;
      if (!M.aberto || !tela || !document.body.contains(tela)) return;
      if (map) { estilos(); luzes(); }
      if (M.aba === "adm") admDesenha();
    }, 120);
  }
  // saiu da página Mapeamento Brasil: tira a tela cheia (volta igual quando entrar de novo)
  function sair() {
    document.body.classList.remove("mbx-aberto");
    if (tela) { try { if (map) map.remove(); } catch (e) { /* */ } map = null; camUF = camMun = camRot = camLuz = marcaAdm = null; tela.remove(); tela = null; }
  }
  function desenhar() {
    if (!raiz || !document.body.contains(raiz)) return;
    if (M.erro) { raiz.innerHTML = `<div class="cartao vazio">${esc(M.erro)} <button type="button" class="btn btn-sec" id="mbx-rec">Tentar de novo</button></div>`; $("#mbx-rec").onclick = () => carregar(true); return; }
    if (!M.rows) { raiz.innerHTML = `<div class="cartao vazio">Carregando o mapeamento do Brasil…</div>`; return; }
    pagina();
    if (M.aberto) { if (!tela || !document.body.contains(tela)) abrir(true); else document.body.classList.add("mbx-aberto"); }
  }

  /* ---------------------------------------------- v232 · página simples */
  const P = { uf: "", cid: "", q: "", st: "todas", nv: "todos", ver: 30, imp: null };
  function mapeadasRows() { const m = M.mapeadas || new Map(); return (M.rows || []).filter((x) => m.has(so(x.r.cnpj))); }
  function pagina() {
    if (!raiz) return;
    const todas = mapeadasRows(), pend = M.lotes || [];
    raiz.innerHTML = `<div class="mbs">
      <header class="mbs-top"><div><h1>Mapeamento Brasil</h1><p>As administradoras que eu mapeei para você, conferidas na Receita uma a uma.</p></div>
        <div class="mbs-acoes"><button type="button" class="mbs-b2" id="mbs-plan">Planejar mapeamento</button>
          <label class="mbs-b1"><svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4"/></svg>Importar planilha<input type="file" accept=".json,.csv,text/csv,application/json" hidden id="mbs-arq"></label></div></header>
      ${!todas.length && !pend.length ? `<section class="mbs-passos"><div><b>1</b><span>Eu te mando a planilha do mapeamento (arquivo .json).</span></div><div><b>2</b><span>Você clica em <strong>Importar planilha</strong> e escolhe o arquivo.</span></div><div><b>3</b><span>Confere o resumo e clica em <strong>Importar</strong>. Elas aparecem aqui embaixo.</span></div></section>` : ""}
      <div id="mbs-imps">${pend.map(impHtml).join("")}</div>
      <section class="mbs-lista" id="mbs-lista">${listaHtml(todas)}</section></div>`;
    $("#mbs-arq").onchange = (e) => { const f = e.target.files[0]; if (f) enviarArquivo(f); };
    $("#mbs-plan").onclick = () => { M.aba = "plan"; abrir(); };
    pend.forEach(ligarImp); ligarLista();
  }
  // resumo da planilha antes de importar
  const conf = new Map();
  function impHtml(L_) {
    const c = conf.get(L_.id); if (!c) { geoMun(String(L_.uf).toUpperCase()).then((g) => { conf.set(L_.id, conferir(L_, g)); pagina(); }); return `<section class="mbs-imp" data-imp="${L_.id}"><p>Conferindo a planilha ${esc(L_.titulo)}…</p></section>`; }
    const dec = (M.decis[L_.id] = M.decis[L_.id] || {}), st = (r) => (r.st === "y" && dec[r.i]) || r.st, k = (s) => c.res.filter((r) => st(r) === s).length;
    const y = c.res.filter((r) => r.st === "y" && !dec[r.i]), entra = k("v") + k("a") + k("c");
    return `<section class="mbs-imp" data-imp="${L_.id}"><div class="mbs-imp-cab"><div><span class="k">Planilha para importar</span><h3>${esc(L_.titulo)}</h3><p>${fmt(L_.linhas.length)} administradoras no arquivo</p></div></div>
      <div class="mbs-imp-n"><div><b>${k("v")}</b><span>novas, prontas para entrar</span></div><div><b>${k("a")}</b><span>já estavam no sistema: só completo o que falta</span></div>${y.length ? `<div class="y"><b>${y.length}</b><span>precisam de você</span></div>` : ""}${k("d") ? `<div><b>${k("d")}</b><span>repetidas no arquivo: ficam de fora</span></div>` : ""}</div>
      ${y.map((r) => `<div class="mbs-dec"><div><b>${esc(A.titulo(r.x.nome_fantasia || r.x.razao_social || ""))}</b><span>${esc(r.probs.join(" · "))}</span></div><div><button type="button" data-ok="${r.i}">Aceitar</button><button type="button" data-fora="${r.i}">Deixar de fora</button></div></div>`).join("")}
      <div class="mbs-imp-pe"><button type="button" class="mbs-b3" data-descarta>Descartar planilha</button><button type="button" class="mbs-b1" data-importa ${y.length || !entra ? "disabled" : ""}>${y.length ? `Decida ${y.length} acima para importar` : `Importar ${fmt(entra)} administradora${entra === 1 ? "" : "s"}`}</button></div></section>`;
  }
  function ligarImp(L_) {
    const el = raiz.querySelector(`[data-imp="${L_.id}"]`), c = conf.get(L_.id); if (!el || !c) return;
    const dec = (M.decis[L_.id] = M.decis[L_.id] || {}), st = (r) => (r.st === "y" && dec[r.i]) || r.st;
    el.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = () => { dec[b.dataset.ok] = "v"; pagina(); }));
    el.querySelectorAll("[data-fora]").forEach((b) => (b.onclick = () => { dec[b.dataset.fora] = "x"; pagina(); }));
    el.querySelector("[data-descarta]").onclick = async (e) => { if (!confirm("Descartar esta planilha? Nenhuma administradora dela entra no sistema.")) return; e.currentTarget.disabled = true; const { error } = await A.sb.rpc("descartar_lote", { p_lote: L_.id }); if (error) { A.toast("Não deu para descartar agora."); e.currentTarget.disabled = false; return; } conf.delete(L_.id); await carregarFila(); pagina(); };
    const imp = el.querySelector("[data-importa]");
    imp.onclick = async () => {
      imp.disabled = true;
      const aceitas = c.res.filter((r) => ["v", "a", "c"].includes(st(r))).map((r) => r.i), novas = c.res.filter((r) => aceitas.includes(r.i) && !r.ja).map((r) => so(r.x.cnpj));
      for (let i = 0; i < novas.length; i += 10) { imp.textContent = `Buscando donos e telefones na Receita ${Math.min(novas.length, i + 10)} de ${novas.length}…`; await A.receita(novas.slice(i, i + 10)); }
      imp.textContent = "Importando…";
      const { data, error } = await A.sb.rpc("importar_lote", { p_lote: L_.id, p_linhas: aceitas });
      if (error) { console.error(error); A.toast("Não deu para importar. Nada foi perdido: tente de novo."); imp.disabled = false; imp.textContent = "Importar"; return; }
      conf.delete(L_.id); A.toast(`Pronto: ${fmt(data.novas)} novas e ${fmt(data.completadas)} completadas. Elas estão na lista abaixo.`);
      M.brutas = null; await carregar(true); await carregarFila(); pagina(); const l = $("#mbs-lista"); if (l) l.scrollIntoView({ behavior: "smooth", block: "start" });
    };
  }
  // a lista das mapeadas: estado, cidade, busca e situação
  function listaHtml(todas) {
    if (!todas.length) return `<div class="mbs-vazio"><b>Nenhuma administradora mapeada ainda.</b><span>Quando você importar uma planilha, elas aparecem aqui, separadas por estado e cidade.</span></div>`;
    const ufs = [...new Set(todas.map((x) => x.r.uf))].sort(), cids = [...new Map(todas.filter((x) => !P.uf || x.r.uf === P.uf).map((x) => [x.cod, nomeCid(x.cod, x.r)])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
    const l = todas.filter((x) => (!P.uf || x.r.uf === P.uf) && (!P.cid || x.cod === P.cid) && (P.st === "todas" || x.g === P.st) && (P.nv === "todos" || x.nv === P.nv) && (!P.q || passaQ(x)));
    const grupos = new Map(); l.sort((a, b) => a.r.uf.localeCompare(b.r.uf) || nomeCid(a.cod, a.r).localeCompare(nomeCid(b.cod, b.r)) || A.nomeEmp(a.r).localeCompare(A.nomeEmp(b.r))).forEach((x) => { const k = x.r.uf + "|" + x.cod; if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(x); });
    const ch = (c, v, t) => `<button type="button" class="${P[c] === v ? "on" : ""}" data-c="${c}" data-v="${v}">${t}</button>`;
    let n = 0;
    return `<div class="mbs-lista-cab"><h2>Administradoras mapeadas <em>${fmt(todas.length)}</em></h2>
      <div class="mbs-filtros"><input id="mbs-q" placeholder="Buscar por nome, dono ou telefone" value="${esc(P.q)}">
        <select id="mbs-uf"><option value="">Todos os estados</option>${ufs.map((u) => `<option value="${u}" ${u === P.uf ? "selected" : ""}>${UFN[u] || u}</option>`).join("")}</select>
        <select id="mbs-cid"><option value="">Todas as cidades</option>${cids.map(([c, nm]) => `<option value="${c}" ${c === P.cid ? "selected" : ""}>${esc(nm)}</option>`).join("")}</select></div>
      <div class="mbs-chips"><span>Situação</span>${ch("st", "todas", "Todas")}${ch("st", "n", "Nunca tentei")}${ch("st", "t", "Tentei")}${ch("st", "f", "Já falei")}<span>Nível</span>${ch("nv", "todos", "Todos")}${ch("nv", "A", "A")}${ch("nv", "B", "B")}${ch("nv", "C", "C")}</div></div>
      ${!l.length ? '<div class="mbs-vazio"><b>Nenhuma com esses filtros.</b></div>' : [...grupos.entries()].map(([k, xs]) => { if (n >= P.ver) return ""; const [uf] = k.split("|"); const mostra = xs.slice(0, Math.max(0, P.ver - n)); n += mostra.length;
        return `<div class="mbs-grupo"><h3>${esc(nomeCid(xs[0].cod, xs[0].r))} <span>${UFN[uf] || uf} · ${fmt(xs.length)}</span></h3>${mostra.map(linha).join("")}</div>`; }).join("")}
      ${l.length > P.ver ? `<button type="button" class="mbs-b2 mbs-mais" id="mbs-mais">Mostrar mais ${fmt(Math.min(30, l.length - P.ver))} de ${fmt(l.length - P.ver)}</button>` : ""}`;
  }
  // uma linha por administradora: nome, donos, contato e ficha, sem nada sobrando
  function linha(a) {
    const r = a.r, nome = A.nomeEmp(r), soc = A.sociosDe(r.cnpj_basico), tels = a.tel ? [r.telefone1, r.telefone2].filter(Boolean) : [];
    const wpp = r.whatsapp || tels.find((t) => { const d = so(t); return d.length === 11 && d[2] === "9"; });
    const bt = (h, t, c) => `<a class="mbs-ct${c ? " " + c : ""}" href="${h}" ${/^http/.test(h) ? 'target="_blank" rel="noopener"' : ""}>${t}</a>`;
    return `<article class="mbs-l"><div class="mbs-l-n"><b>${esc(nome)}</b><span>${esc([r.bairro && A.titulo(r.bairro), "CNPJ " + cnpjF(r.cnpj)].filter(Boolean).join(" · "))}</span><em class="si ${SIT[a.g][1]}">${SIT[a.g][0]}</em></div>
      <div class="mbs-l-d"><small>Donos</small>${soc.length ? soc.slice(0, 3).map((s) => `<span>${esc(A.titulo(s.nome))}</span>`).join("") + (soc.length > 3 ? `<span class="nada">+${soc.length - 3}</span>` : "") : '<span class="nada">Buscando na Receita…</span>'}</div>
      <div class="mbs-l-c"><small>Contato</small>${tels.map((t) => `<span class="tel">${esc(t)}</span>`).join("") || '<span class="nada">Sem telefone</span>'}
        <div class="mbs-l-bt">${tels[0] ? bt("tel:" + so(tels[0]), "Ligar") : ""}${wpp ? bt("https://wa.me/55" + so(wpp), "WhatsApp", "w") : ""}${a.mail ? bt("mailto:" + r.email, "E-mail") : ""}${a.site ? bt(/^http/.test(r.site) ? r.site : "https://" + r.site, "Site") : ""}</div></div>
      <div class="mbs-l-a"><button type="button" class="mbs-b1" data-ficha="${esc(r.cnpj)}">Abrir ficha</button></div></article>`;
  }
  function passaQ(x) { const q = norm(P.q), soc = A.sociosDe(x.r.cnpj_basico).map((s) => s.nome).join(" "); return norm([A.nomeEmp(x.r), x.r.razao_social, x.r.bairro, soc].join(" ")).includes(q) || (so(P.q).length >= 4 && [x.r.telefone1, x.r.telefone2, x.r.whatsapp].some((t) => so(t).includes(so(P.q)))); }
  let qT = 0;
  function ligarLista() {
    const el = $("#mbs-lista"); if (!el) return;
    const redesenha = () => { el.innerHTML = listaHtml(mapeadasRows()); ligarLista(); };
    const q = $("#mbs-q"); if (q) q.oninput = () => { clearTimeout(qT); qT = setTimeout(() => { P.q = q.value; P.ver = 30; const p = q.selectionStart; redesenha(); const n = $("#mbs-q"); n.focus(); n.setSelectionRange(p, p); }, 150); };
    const u = $("#mbs-uf"); if (u) u.onchange = () => { P.uf = u.value; P.cid = ""; P.ver = 30; redesenha(); };
    const c = $("#mbs-cid"); if (c) c.onchange = () => { P.cid = c.value; P.ver = 30; redesenha(); };
    el.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { P[b.dataset.c] = b.dataset.v; P.ver = 30; redesenha(); }));
    const m = $("#mbs-mais"); if (m) m.onclick = () => { P.ver += 30; redesenha(); };
    const xs = mapeadasRows(); if (xs.length) A.socios(xs.map((x) => x.r.cnpj_basico)).then(() => { if (!el.dataset.soc) { el.dataset.soc = "1"; redesenha(); } });
    el.querySelectorAll("[data-ficha]").forEach((b) => (b.onclick = async () => { const x = xs.find((y) => y.r.cnpj === b.dataset.ficha); if (!x) return; b.disabled = true; try { await A.abrirFicha(x.r); } finally { b.disabled = false; } }));
    el.querySelectorAll("[data-mapa]").forEach((b) => (b.onclick = () => { const x = xs.find((y) => y.r.cnpj === b.dataset.mapa); if (!x) return; M.aba = "plan"; abrir(); verNoMapa(x); }));
  }
  // de dentro do Planejar, "ver administradoras" volta para a lista já filtrada
  function irLista(uf, cod, busca) { P.uf = uf || ""; P.cid = cod || ""; P.q = busca || ""; P.ver = 30; if (M.aberto) fechar(); pagina(); const l = $("#mbs-lista"); if (l) setTimeout(() => l.scrollIntoView({ behavior: "smooth", block: "start" }), 80); }

  /* ------------------------------------------------------------- abertura */
  function abertura() {
    const ufs = [...porUF().entries()].sort((a, b) => b[1] - a[1]), tot = comCanal().length, cids = new Set(comCanal().map((x) => x.r.uf + x.cod)).size, max = ufs.length ? ufs[0][1] : 1;
    return `<div class="mbx">
      <header class="abre"><div class="topo-abre"><img src="marca/prg-software.png?v=1" alt="PRG Software" width="151" height="73"><span class="ao-vivo"><i></i>Prospecção ao vivo</span></div>
        <canvas id="mbx-noite" aria-hidden="true"></canvas>
        <div class="palco"><p class="quem"><b>PRG Software</b> conquistando o</p><h1 class="upw-slit" id="mbx-fenda" data-inner="estado por estado">BRASIL</h1>
          <p class="sub">O mapeamento comercial das administradoras de condomínio do país inteiro. Cada ponto de luz no mapa é uma delas.</p><a class="desce" href="#mbx-ato1"><i></i>Role para ver</a></div></header>
      <section class="ato" id="mbx-ato1"><span class="cena rv"><i></i>Capítulo 1 · O mapa</span><h2 class="rv" style="--d:.1s">O país inteiro <em>no radar da PRG.</em></h2>
        <p class="lead rv" style="--d:.2s">Administradoras com pelo menos um canal de contato, encontradas, conferidas e colocadas no mapa, uma por uma.</p>
        <div class="nums"><div class="rv" style="--d:.15s"><b data-conta="${tot}">0</b><span>administradoras mapeadas</span></div><div class="rv" style="--d:.25s"><b data-conta="${ufs.length}">0</b><span>estados com mapeamento</span></div><div class="rv" style="--d:.35s"><b data-conta="${cids}">0</b><span>cidades com mapeamento</span></div></div></section>
      <section class="ato" style="padding-top:20px"><span class="cena rv"><i></i>Capítulo 2 · As frentes</span><h2 class="rv" style="--d:.1s">Onde a PRG <em>já chegou.</em></h2>
        <div class="frentes">${ufs.slice(0, 6).map(([u, n], i) => `<div class="frente rv" style="--d:${i * 0.07}s;--p:${(n / max).toFixed(3)}"><span class="ord">${i + 1}</span><span class="nome">${UFN[u] || u}<small><i></i></small></span><span class="q">${fmt(n)}<span>administradoras</span></span></div>`).join("")}</div>
        ${ufs.length > 6 ? `<p class="mbx-mais rv">E mais <b>${ufs.length - 6} estados</b> com as primeiras administradoras: ${ufs.slice(6).map(([u]) => u).join(", ")}.</p>` : ""}
        <div class="cta-fim rv"><button type="button" class="entrar2" id="mbx-abrir">Abrir o Mapeamento Brasil<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><small>Escolha o que vamos mapear, confira os lotes antes de entrarem e veja todas as administradoras.</small></div></section></div>`;
  }
  let noiteRaf = 0;
  function ligarAbertura() {
    $("#mbx-abrir").onclick = () => abrir();
    const fd = $("#mbx-fenda"); if (fd && window.MBX_FENDA) try { window.MBX_FENDA(fd); } catch (e) { console.warn(e); }
    // entradas e contadores
    const conta = (el) => { const fim = +el.dataset.conta; if (reduz()) { el.textContent = fmt(fim); return; } const t0 = performance.now(); const f = (now) => { const k = Math.min(1, (now - t0) / 2000), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(Math.round(fim * e)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add("vista"); e.target.querySelectorAll("[data-conta]").forEach(conta); io.unobserve(e.target); }), { threshold: 0.2 });
    raiz.querySelectorAll(".mbx .rv").forEach((el) => io.observe(el));
    noite();
  }
  function noite() {
    const cv = $("#mbx-noite"); if (!cv || !M.geoUF) return; const cx = cv.getContext("2d");
    const K = Math.cos((-15 * Math.PI) / 180); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const anda = (c, f) => (typeof c[0] === "number" ? f(c) : c.forEach((x) => anda(x, f)));
    M.geoUF.features.forEach((s) => anda(s.geometry.coordinates, ([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
    const com = porUF(), pts = comCanal().filter((x) => x.r.lat != null).map((x) => [x.r.lon, x.r.lat]);
    let W, H, dpr, es, ox, oy, pontos = [], fundo, t0 = performance.now(), vis = true;
    const P = ([x, y]) => [ox + (x - x0) * K * es, oy + (y1 - y) * es];
    function medir() {
      dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W || !H) return; cv.width = W * dpr; cv.height = H * dpr;
      const mw = (x1 - x0) * K, mh = y1 - y0; es = Math.min((W * 0.92) / mw, (H * 0.88) / mh); ox = (W - mw * es) / 2; oy = (H - mh * es) / 2 + 10;
      pontos = pts.map((p) => { const [x, y] = P(p); return { x, y, f: Math.random() * 6.28, v: 0.6 + Math.random() * 1.6, d: ((p[0] - x0) / (x1 - x0)) * 1.6 + Math.random() * 0.5 }; });
      fundo = document.createElement("canvas"); fundo.width = cv.width; fundo.height = cv.height; const f = fundo.getContext("2d"); f.scale(dpr, dpr);
      M.geoUF.features.forEach((s) => { f.beginPath(); anda(s.geometry.type === "Polygon" ? [s.geometry.coordinates] : s.geometry.coordinates, () => {}); (s.geometry.type === "Polygon" ? [s.geometry.coordinates] : s.geometry.coordinates).forEach((pl) => pl.forEach((an) => an.forEach((q, i) => { const [x, y] = P(q); i ? f.lineTo(x, y) : f.moveTo(x, y); })));
        const tem = com.has(s.properties.uf); f.fillStyle = tem ? "rgba(57,179,240,.12)" : "rgba(255,255,255,.04)"; f.fill("evenodd"); f.strokeStyle = tem ? "rgba(57,179,240,.45)" : "rgba(255,255,255,.16)"; f.lineWidth = 0.9; f.stroke(); });
    }
    function quadro(now) {
      noiteRaf = 0; if (!document.body.contains(cv)) return; const t = (now - t0) / 1000; if (!W) return;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); cx.globalAlpha = Math.min(1, t / 1.4); cx.drawImage(fundo, 0, 0, W, H); cx.globalAlpha = 1; cx.globalCompositeOperation = "lighter";
      for (const p of pontos) { const a = reduz() ? 1 : Math.max(0, Math.min(1, (t - 0.9 - p.d) / 0.8)); if (!a) continue; const tw = 0.55 + 0.45 * Math.sin(t * p.v + p.f);
        cx.fillStyle = `rgba(57,179,240,${0.025 * a * tw})`; cx.beginPath(); cx.arc(p.x, p.y, 5, 0, 6.283); cx.fill(); cx.fillStyle = `rgba(200,236,255,${0.22 * a * tw})`; cx.fillRect(p.x - 0.7, p.y - 0.7, 1.4, 1.4); }
      cx.globalCompositeOperation = "source-over";
      if (!reduz() && vis && !M.aberto) noiteRaf = requestAnimationFrame(quadro);
    }
    medir(); cancelAnimationFrame(noiteRaf); quadro(performance.now());
    new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis && !noiteRaf && !reduz() && !M.aberto) noiteRaf = requestAnimationFrame(quadro); }).observe(cv);
    if (window.ResizeObserver) new ResizeObserver(() => { medir(); if (!noiteRaf) quadro(performance.now()); }).observe(cv);
    M.noite = () => { if (!noiteRaf && !reduz() && document.body.contains(cv)) noiteRaf = requestAnimationFrame(quadro); };
  }

  /* ------------------------------------------------- tela cheia com as abas */
  let tela = null;
  function abrir(sem) {
    M.aberto = true; cancelAnimationFrame(noiteRaf); noiteRaf = 0;
    document.body.classList.add("mbx-aberto");
    if (tela && document.body.contains(tela)) tela.remove();
    tela = document.createElement("div"); tela.id = "mbx-mt"; tela.className = "mt"; tela.setAttribute("role", "dialog"); tela.setAttribute("aria-label", "Mapeamento Brasil");
    tela.innerHTML = `<header class="mt-topo"><img src="marca/prg-software.png?v=1" alt="PRG Software" class="mt-logo"><div class="mt-tit"><b>Mapeamento Brasil</b><span>Comercial PRG</span></div>
      <nav class="mt-abas" role="tablist"><button type="button" data-aba="plan" role="tab">Planejar</button><button type="button" data-aba="lote" role="tab">Subir lote <em id="mbx-badge" ${M.lotes.length ? "" : "hidden"}>${M.lotes.length}</em></button><button type="button" data-aba="adm" role="tab">Administradoras</button></nav>
      <button type="button" class="mt-volta" id="mbx-volta">← Voltar para a lista</button></header>
      <section class="mt-plan" id="mbx-plan"><div class="mt-mapa"><div id="mt-map"></div><div class="mt-trilha" id="mt-trilha"></div><div class="mt-leg" id="mt-leg"></div><div class="mt-fonte" id="mt-fonte"></div></div><aside class="mt-lado" id="mt-lado"></aside></section>
      <section class="mt-lote" id="mbx-lote" hidden></section><section class="mt-adm" id="mbx-adm" hidden></section><div class="mt-toast" id="mt-toast"></div>`;
    document.body.appendChild(tela);
    tela.querySelectorAll("[data-aba]").forEach((b) => (b.onclick = () => aba(b.dataset.aba)));
    $("#mbx-volta").onclick = fechar;
    // entrada: a tela abre a partir do botão, o mapa se acomoda e o painel chega em seguida
    M.entrando = !sem && !reduz();
    if (M.entrando) { const bt = $("#mbx-abrir"), r = bt ? bt.getBoundingClientRect() : null; tela.style.setProperty("--ox", r ? `${r.left + r.width / 2}px` : "50%"); tela.style.setProperty("--oy", r ? `${r.top + r.height / 2}px` : "50%"); tela.classList.add("entra"); }
    else tela.classList.add("sem-anim");
    requestAnimationFrame(() => requestAnimationFrame(() => tela.classList.add("on")));
    map = null; aba(M.aba, true);
    setTimeout(() => { M.entrando = false; tela && tela.classList.remove("entra"); }, 2200);
  }
  function fechar() {
    M.aberto = false; if (!tela) return; tela.classList.remove("on"); document.body.classList.remove("mbx-aberto");
    const t = tela, mp = map; tela = null; map = null; camUF = camMun = camRot = camLuz = marcaAdm = null; setTimeout(() => { try { if (mp) mp.remove(); } catch (e) { /* */ } t.remove(); }, 450);
    pagina();
  }
  function aba(k) {
    if (k !== "plan") { if (k === "adm") irLista(D.uf, D.cid, D.ba); else { if (M.aberto) fechar(); pagina(); const s = $("#mbs-imps"); if (s) setTimeout(() => s.scrollIntoView({ behavior: "smooth" }), 80); } return; }
    M.aba = k; tela.querySelectorAll("[data-aba]").forEach((b) => b.classList.toggle("on", b.dataset.aba === k));
    $("#mbx-plan").hidden = k !== "plan"; $("#mbx-lote").hidden = k !== "lote"; $("#mbx-adm").hidden = k !== "adm";
    if (k === "plan") { if (!map) planMontar(); else setTimeout(() => map && map.invalidateSize(), 50); }
    else if (k === "lote") lote();
    else admMostrar();
  }
  function toast(t) { const e = $("#mt-toast"); if (!e) return A.toast(t); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 3000); }

  /* ------------------------------------------------------------- planejar */
  let map = null, camUF = null, camMun = null, camRot = null, camLuz = null, marcaAdm = null;
  function planMontar() {
    const el = $("#mt-map"); if (!el || !window.L) return;
    rendG = null; rendL = null; map = L.map(el, { zoomControl: false, zoomSnap: 0.25, minZoom: 3.5, maxZoom: 18, maxBounds: L.latLngBounds([[-40, -90], [12, -20]]), maxBoundsViscosity: 0.9, attributionControl: true });
    map.attributionControl.setPrefix(false);
    // v228: camadas do estado que levanta (sombra embaixo, estado com as cidades em cima) e das luzes por cima de tudo
    map.createPane("mt-sombra").style.zIndex = 405; map.createPane("mt-lev").style.zIndex = 420;
    rendLev = L.svg({ pane: "mt-lev", padding: 0.5 }); rendSom = L.svg({ pane: "mt-sombra", padding: 0.5 });
    camLev = L.layerGroup().addTo(map); levUF = null;
    L.control.zoom({ position: "bottomright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(map);
    // v227: mapa claro e limpo, só o Brasil (malhas do IBGE), com um halo suave em volta do contorno do país
    if (M.geoBR) L.geoJSON(M.geoBR, { renderer: rendGeo(), interactive: false, style: { color: "#0A1847", opacity: 0.05, weight: 18, fill: false } }).addTo(map);
    if (M.geoBR) L.geoJSON(M.geoBR, { renderer: rendGeo(), interactive: false, style: { color: "#0A1847", opacity: 0.07, weight: 7, fill: false } }).addTo(map);
    camUF = L.geoJSON(M.geoUF, { renderer: rendGeo(), style: estUF, onEachFeature: (f, l) => {
      l.on("mouseover", () => { if (f.properties.uf !== M.uf) levantar(f, l); });
      l.on("mouseout", () => baixarDepois());
      l.on("click", () => { cliqueCamada = Date.now(); if (M.uf !== f.properties.uf) irUF(f.properties.uf); });
      l.bindTooltip(() => { const k = porUF().get(f.properties.uf) || 0; return `<b>${esc(f.properties.n)}</b> · ${k ? fmt(k) + " adms mapeadas" : "ainda não mapeado"}`; }, { sticky: true, className: "mt-dica", direction: "top", offset: [0, -10] });
    } }).addTo(map);
    camRot = L.layerGroup().addTo(map); camLuz = L.layerGroup().addTo(map);
    luzes(); siglas();
    const bb = camUF.getBounds(); map.setMaxBounds(bb.pad(0.35));
    if (M.uf) irUF(M.uf, true);
    else if (M.entrando && !reduz()) { map.fitBounds(bb, { padding: [14, 14] }); const z = map.getZoom(); map.setZoom(z - 0.75, { animate: false }); setTimeout(() => map && !M.uf && map.flyToBounds(bb, { padding: [14, 14], duration: 1.4, easeLinearity: 0.2 }), 260); }
    else map.fitBounds(bb, { padding: [14, 14] });
    map.setMinZoom(Math.max(2, map.getBoundsZoom(bb, false, L.point(14, 14)) - 1.25));
    // v231: voltar ao Brasil sem precisar do botão: clicar fora do estado, apertar Esc ou afastar o zoom
    map.on("click", () => { if (M.uf && Date.now() - cliqueCamada > 300) irBR(); });
    map.on("zoomend", () => { if (M.uf && M.zUF && !M.voando && map.getZoom() < M.zUF - 1.25) irBR(); });
    lado(); legenda(); trilha();
  }
  let cliqueCamada = 0;
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape" || !M.aberto || M.aba !== "plan" || !map || !M.uf || document.querySelector(".gaveta")) return; if (map._popup && map.hasLayer(map._popup)) { map.closePopup(); return; } irBR(); });
  // o estado aberto não responde ao mouse (só as cidades dele); os outros continuam clicáveis
  function ativos() { if (camUF) camUF.eachLayer((l) => { l.options.interactive = l.feature.properties.uf !== M.uf; }); }
  // cor que o estado tem no mapa do Brasil (para ele continuar azul quando você entra nele)
  function corUF(u) { const k = porUF().get(u) || 0, max = Math.max(1, ...porUF().values()); return k ? tom(k, max) : "#E2E9F3"; }
  const FORTE = ["#6FA0E8", "#4A84DC", "#2F68CC", "#1F4FAE", "#173E8C"];
  let rendG = null, rendL = null, rendLev = null, rendSom = null, camLev = null, levUF = null, levBase = null, levT = 0, levTok = 0;
  // passar o mouse num estado: ele levanta com sombra e mostra as cidades; dá para clicar direto na cidade
  function levantar(f, l) {
    clearTimeout(levT); const u = f.properties.uf; if (levUF === u || !map) return;
    baixar(); levUF = u; levTok++;
    // v230: o estado dá um pulinho no lugar (uma cópia por cima, com as bolinhas dele, para elas nunca sumirem)
    const cor = estUF(f).fillColor;
    L.geoJSON(f, { renderer: rendSom, interactive: false, style: { stroke: false, fillColor: "#0A1847", fillOpacity: 1 } }).addTo(camLev);
    L.geoJSON(f, { renderer: rendLev, interactive: false, style: { color: "#FFFFFF", weight: 2.4, fillColor: mistura(cor, "#FFFFFF", 0.1), fillOpacity: 1 } }).addTo(camLev);
    comCanal().filter((x) => x.r.uf === u && x.r.lat != null && x.geo).forEach((x) => L.circleMarker([x.r.lat, x.r.lon], { renderer: rendLev, radius: 2.3, color: "#fff", weight: 0.7, fillColor: PONTO[x.g] || PONTO.n, fillOpacity: 1, interactive: false }).addTo(camLev));
    ["mt-lev", "mt-sombra"].forEach((n) => { const p = map.getPane(n); p.classList.remove("pula"); void p.offsetWidth; p.classList.add("pula"); });
  }
  function baixarDepois() { clearTimeout(levT); levT = setTimeout(baixar, 60); }
  function mistura(a, b, k) { const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = h(a), y = h(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); }
  function baixar() { clearTimeout(levT); levUF = null; levTok++; if (camLev) camLev.clearLayers(); if (map) ["mt-lev", "mt-sombra"].forEach((n) => map.getPane(n) && map.getPane(n).classList.remove("pula")); }
  // cartão da cidade: números e envio do mapeamento que eu entregar
  function cartaoCidade(uf, m, ll) {
    const c = String(m.properties.c), l = (porCod(uf).get(c) || []).filter((x) => x.nv), f = l.filter((x) => x.g === "f").length, te = l.filter((x) => x.g === "t").length, nome = m.properties.n;
    const html = `<div class="cc"><span class="cc-k">${UFN[uf]}</span><h4>${esc(nome)}</h4>
      ${l.length ? `<div class="cc-n"><div><b>${fmt(l.length)}</b><span>administradoras</span></div><div><b class="f">${fmt(f)}</b><span>já falei</span></div><div><b class="t">${fmt(te)}</b><span>tentei</span></div><div><b>${fmt(l.length - f - te)}</b><span>nunca tentei</span></div></div>` : `<p class="cc-vz">Ainda sem administradoras mapeadas.</p>`}
      <label class="cc-env"><svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4"/></svg>Enviar mapeamento<input type="file" accept=".json,.csv,text/csv,application/json" hidden></label>
      <small class="cc-d">O arquivo que eu te entregar (.json ou .csv). Ele passa pela conferência antes de entrar.</small></div>`;
    const pp = L.popup({ className: "mt-cc", maxWidth: 340, minWidth: 300, offset: [0, -6], autoPanPadding: [30, 30] }).setLatLng(ll).setContent(html).openOn(map);
    const inp = pp.getElement() && pp.getElement().querySelector("input[type=file]");
    if (inp) inp.onchange = () => { const arq = inp.files[0]; if (!arq) return; map.closePopup(pp); enviarArquivo(arq, { uf, cod: c, nome }); };
  }
  const rendGeo = () => rendG || (rendG = L.canvas({ padding: 0.4, tolerance: 2 }));
  function luzes() {
    if (!camLuz) return; camLuz.clearLayers();
    const rend = rendGeo();
    comCanal().filter((x) => x.r.lat != null && x.geo && (!M.uf || x.r.uf === M.uf)).forEach((x) => {
      const c = L.circleMarker([x.r.lat, x.r.lon], { renderer: rend, radius: M.uf ? 4 : 2.3, color: "#fff", weight: M.uf ? 1.4 : 0.7, fillColor: PONTO[x.g] || PONTO.n, fillOpacity: 1 }).addTo(camLuz);
      c.bindTooltip(() => `<b>${esc(A.nomeEmp(x.r))}</b> · ${esc(nomeCid(x.cod, x.r))}`, { className: "mt-dica", direction: "top", offset: [0, -6] });
      c.on("click", () => { cliqueCamada = Date.now(); aba("adm"); admIr(x.r.uf, x.cod, A.nomeEmp(x.r)); });
    });
  }
  // cores do mapa claro: cinza-azulado sem mapeamento; azul do sistema mais forte conforme a quantidade
  const PONTO = { n: "#1B2E6B", t: "#E0A100", f: "#1E9E5A" };
  const ESCALA = ["#CFE0F7", "#A9C9F2", "#7FAEEB", "#5590E0", "#3271D2", "#1F57B8"];
  const tom = (k, max) => ESCALA[Math.min(ESCALA.length - 1, Math.floor((Math.log(1 + k) / Math.log(1 + max)) * ESCALA.length))];
  function estUF(f) {
    const u = f.properties.uf, k = porUF().get(u) || 0, max = Math.max(1, ...porUF().values());
    if (!M.uf) return { color: "#FFFFFF", weight: 1.3, fillColor: k ? tom(k, max) : "#E2E9F3", fillOpacity: 1 };
    if (u === M.uf) return { color: "#0A1847", weight: 2, fill: false };
    return { color: "#FFFFFF", weight: 1, fillColor: mistura(corUF(u), "#F3F6FB", 0.72), fillOpacity: 1 };
  }
  function estMun(f) {
    const p = f.properties, k = (porCod(M.uf).get(String(p.c)) || []).filter((x) => x.nv).length;
    if (M.sel.has(String(p.c))) return { color: "#B57E00", weight: 1.6, fillColor: "#F6C453", fillOpacity: 1 };
    if (k) return { color: "#FFFFFF", weight: 0.8, fillColor: FORTE[Math.min(FORTE.length - 1, Math.floor((Math.log(1 + k) / Math.log(121)) * FORTE.length))], fillOpacity: 1 };
    return { color: "#FFFFFF", weight: 0.8, fillColor: mistura(corUF(M.uf) === "#E2E9F3" ? "#CFE0F7" : corUF(M.uf), "#FFFFFF", 0.5), fillOpacity: 1 };
  }
  function estilos() { if (camUF) { camUF.setStyle(estUF); ativos(); } if (camMun) camMun.setStyle(estMun); }
  function siglas() { camRot.clearLayers(); if (M.uf) return; const ufs = porUF(), max = Math.max(1, ...ufs.values()); camUF.eachLayer((l) => L.tooltip({ permanent: true, direction: "center", className: "mt-sig" + (ESCALA.indexOf(tom(ufs.get(l.feature.properties.uf) || 0, max)) >= 3 && ufs.get(l.feature.properties.uf) ? " claro" : ""), interactive: false }).setLatLng(l.getBounds().getCenter()).setContent(l.feature.properties.uf).addTo(camRot)); }
  async function irUF(u, sem) {
    baixar(); M.uf = u; M.sel.clear(); camUF.setStyle(estUF); ativos(); camRot.clearLayers();
    if (camMun) { map.removeLayer(camMun); camMun = null; }
    let b; camUF.eachLayer((l) => { if (l.feature.properties.uf === u) b = l.getBounds(); });
    if (b) { M.zUF = map.getBoundsZoom(b, false, L.point(24, 24)); M.voando = true; map.once("moveend", () => { M.voando = false; }); sem ? map.fitBounds(b, { padding: [24, 24] }) : map.flyToBounds(b, { padding: [24, 24], duration: reduz() ? 0 : 1.3 }); }
    lado(); legenda(); trilha();
    const g = await geoMun(u); if (M.uf !== u || !map || !g) return;
    g.features.forEach((f) => NOMES.set(String(f.properties.c), f.properties.n));
    camMun = L.geoJSON(g, { renderer: rendGeo(), style: estMun, onEachFeature: (f, l) => {
      const c = String(f.properties.c);
      l.on("mouseover", () => l.setStyle({ weight: 2.2, color: "#0A1847" })); l.on("mouseout", () => camMun && camMun.resetStyle(l));
      l.on("click", (e) => { cliqueCamada = Date.now(); cartaoCidade(u, f, e.latlng); });
      l.bindTooltip(() => { const k = (porCod(M.uf).get(c) || []).filter((x) => x.nv).length; return `<b>${esc(f.properties.n)}</b> · ${k ? fmt(k) + " adms mapeadas" : "não mapeada"}${M.sel.has(c) ? " · no pedido" : ""}`; }, { sticky: true, className: "mt-dica", direction: "top", offset: [0, -10] });
      if (f.properties.cap) L.tooltip({ permanent: true, direction: "top", className: "mt-cap", offset: [0, -4], interactive: false }).setLatLng(l.getBounds().getCenter()).setContent(`<i></i>${esc(f.properties.n)}`).addTo(camRot);
    } }).addTo(map);
    luzes();
    lado();
  }
  function irBR() { baixar(); M.uf = null; M.sel.clear(); if (camMun) { map.removeLayer(camMun); camMun = null; } if (marcaAdm) { map.removeLayer(marcaAdm); marcaAdm = null; } camRot.clearLayers(); camUF.setStyle(estUF); ativos(); siglas(); luzes(); map.flyToBounds(camUF.getBounds(), { padding: [14, 14], duration: reduz() ? 0 : 1.1 }); lado(); legenda(); trilha(); }
  function trilha() { const t = $("#mt-trilha"); if (!t) return; t.innerHTML = `<button type="button" class="${M.uf ? "" : "atual"}" data-n="br">Brasil</button>` + (M.uf ? `<span>›</span><button type="button" class="atual">${UFN[M.uf]}</button><em class="dica-v">Clique fora do estado ou aperte Esc para voltar</em>` : ""); t.querySelector('[data-n="br"]').onclick = irBR; }
  function legenda() {
    const el = $("#mt-leg"); if (!el) return;
    el.innerHTML = M.uf ? `<span><i style="background:#2F68CC"></i>Já mapeada</span><span><i style="background:#F6C453"></i>No pedido</span><span><i style="background:#D3E1F6"></i>Ainda não mapeada</span><span><i class="pt" style="background:#1B2E6B"></i>Nunca tentei</span><span><i class="pt" style="background:#E0A100"></i>Tentei</span><span><i class="pt" style="background:#1E9E5A"></i>Já falei</span>`
      : `<span class="esc"><em>Menos</em>${ESCALA.map((c) => `<i style="background:${c}"></i>`).join("")}<em>Mais administradoras</em></span><span><i style="background:#E2E9F3"></i>Sem mapeamento</span><span><i class="pt" style="background:#1B2E6B"></i>Administradora</span>`;
  }
  const ETAPA = { pedido: [1, "Pedido", "Aguardando o mapeamento"], mapeando: [2, "Mapeando", "Estou mapeando"], conferir: [3, "Pronto para conferir", "Lote esperando você"], importado: [4, "Importado", ""] };
  function filaHtml() {
    const l = M.pedidos.slice(0, 12);
    return `<div class="fila"><h4>Fila de mapeamento <small>o que eu vou mapear para você</small></h4>${l.length ? l.map((p) => { const e = ETAPA[p.status] || ETAPA.pedido, lt = M.lotes.find((x) => x.pedido_id === p.id);
      return `<div class="ped"><div class="t">${esc(p.titulo)}</div><div class="s">${(p.cidades || []).length} cidade${(p.cidades || []).length === 1 ? "" : "s"} · ${p.profundidade === "A" ? "só as maiores (nível A)" : "todas com canal"} · pedido em ${new Date(p.criado_em).toLocaleDateString("pt-BR")}</div>
        <div class="etapas4">${[1, 2, 3, 4].map((i) => `<i class="${i <= e[0] ? (e[0] === 4 ? "ok" : "f") : ""}"></i>`).join("")}</div>
        <div class="st"><span>${e[1]}${e[2] ? ` · <b>${e[2]}</b>` : ""}</span>${lt ? `<button type="button" data-lote="${lt.id}">Conferir lote</button>` : p.status === "pedido" ? `<button type="button" data-cancela="${p.id}">Cancelar</button>` : ""}</div></div>`; }).join("") : '<p class="vazio2" style="padding:0">Nenhum pedido ainda. Escolha um estado no mapa e marque as cidades.</p>'}</div>`;
  }
  function lado() {
    const el = $("#mt-lado"); if (!el) return;
    if (!M.uf) {
      const ufs = porUF(), tot = comCanal().length, cids = new Set(comCanal().map((x) => x.r.uf + x.cod)).size, max = Math.max(1, ...ufs.values());
      const lista = Object.keys(UFN).sort((a, b) => (ufs.get(b) || 0) - (ufs.get(a) || 0) || UFN[a].localeCompare(UFN[b]));
      const linha = (u) => { const k = ufs.get(u) || 0; return `<button type="button" class="ld-uf${k ? "" : " zero"}" data-ir="${u}"><span class="sg" style="${k ? `background:${tom(k, max)};color:${ESCALA.indexOf(tom(k, max)) >= 3 ? "#fff" : "#0A1847"}` : ""}">${u}</span><span class="nm"><b>${UFN[u]}</b><small>${k ? `${fmt(k)} administradora${k > 1 ? "s" : ""}` : "Ainda sem mapeamento"}</small></span><span class="br"><i style="width:${k ? Math.max(4, (Math.log(1 + k) / Math.log(1 + max)) * 100) : 0}%"></i></span></button>`; };
      el.innerHTML = `<div class="ld ld-br"><span class="k">Planejar</span><h3>Para onde a PRG vai agora?</h3><p class="dica">Escolha um estado no mapa ou na lista para marcar as cidades que eu vou mapear.</p>
        <div class="tira"><div><b>${ufs.size}<small>/27</small></b><span>estados</span></div><div><b>${fmt(cids)}</b><span>cidades</span></div><div><b>${fmt(tot)}</b><span>administradoras</span></div></div></div>
        ${M.pedidos.length ? filaHtml() : ""}
        <div class="ld-ufs"><h4>Estados</h4>${lista.filter((u) => ufs.get(u)).map(linha).join("")}<p class="ld-sep">Ainda sem mapeamento</p>${lista.filter((u) => !ufs.get(u)).map(linha).join("")}</div>`;
      el.querySelectorAll("[data-ir]").forEach((b) => (b.onclick = () => irUF(b.dataset.ir)));
      el.querySelectorAll("[data-ir]").forEach((b) => { b.onmouseenter = () => camUF && camUF.eachLayer((l) => { if (l.feature.properties.uf === b.dataset.ir) levantar(l.feature, l); }); b.onmouseleave = () => baixarDepois(); });
    } else {
      const g = M.geoMun.get(M.uf), fs = g && g.features ? g.features : [], cods = porCod(M.uf);
      const k = (c) => (cods.get(String(c)) || []).filter((x) => x.nv).length;
      const com = fs.filter((f) => k(f.properties.c)), adms = comCanal().filter((x) => x.r.uf === M.uf).length;
      const esc_ = fs.filter((f) => M.sel.has(String(f.properties.c))).sort((a, b) => b.properties.cap - a.properties.cap || a.properties.n.localeCompare(b.properties.n));
      el.innerHTML = `<div class="ld"><button type="button" class="voltar-br">← Brasil</button><span class="k">Estado</span><h3>${UFN[M.uf]}</h3>
        <div class="n3"><div><span>Municípios</span><b>${fs.length ? fmt(fs.length) : "…"}</b></div><div><span>Com mapeamento</span><b>${fmt(com.length)}</b></div><div><span>Adms</span><b>${fmt(adms)}</b></div></div>
        <div class="atalhos"><button type="button" class="pri" data-at="rm">Capital e região</button><button type="button" data-at="nao">Só as não mapeadas</button><button type="button" data-at="adms">Ver as administradoras</button><button type="button" data-at="limpa">Limpar</button></div></div>
        <div class="sel-cab"><b>No pedido</b><span>${esc_.length} cidade${esc_.length === 1 ? "" : "s"}</span></div>
        ${esc_.length ? `<div class="mt-chips">${esc_.map((f) => { const kk = k(f.properties.c); return `<span class="mt-chip${kk ? " ja" : ""}" title="${kk ? `Já tem ${kk} adms: o mapeamento completa o que falta` : ""}">${esc(f.properties.n)}${kk ? " · completar" : ""}<button type="button" data-tira="${f.properties.c}" aria-label="Tirar ${esc(f.properties.n)}">×</button></span>`; }).join("")}</div>` : `<p class="vazio2">Use os atalhos acima para montar o pedido. Clicando numa cidade você vê os números dela e pode enviar o mapeamento.</p>`}
        <div class="prof"><b>Até onde mapear</b>
          <label><input type="radio" name="mbx-prof" value="A" ${M.prof === "A" ? "checked" : ""}><span>Só as maiores (nível A)<small>Site próprio, Google com avaliações e mais de um canal. Mais rápido.</small></span></label>
          <label><input type="radio" name="mbx-prof" value="todas" ${M.prof === "todas" ? "checked" : ""}><span>Todas com canal de contato<small>Inclui as médias e pequenas. Leva mais tempo.</small></span></label></div>
        <button type="button" class="pedir" ${esc_.length ? "" : "disabled"}>Pedir mapeamento${esc_.length ? ` de ${esc_.length} cidade${esc_.length > 1 ? "s" : ""}` : ""}</button>${filaHtml()}`;
      el.querySelector(".voltar-br").onclick = irBR;
      el.querySelectorAll("[data-at]").forEach((b) => (b.onclick = () => { const a = b.dataset.at; if (a === "adms") { aba("adm"); admIr(M.uf); return; } if (a === "limpa") M.sel.clear(); else fs.forEach((f) => { if (a === "rm" ? f.properties.rm : !k(f.properties.c)) M.sel.add(String(f.properties.c)); }); if (camMun) camMun.setStyle(estMun); lado(); }));
      el.querySelectorAll("[data-tira]").forEach((b) => (b.onclick = () => { M.sel.delete(String(b.dataset.tira)); if (camMun) camMun.setStyle(estMun); lado(); }));
      el.querySelectorAll('input[name="mbx-prof"]').forEach((r) => (r.onchange = () => { M.prof = r.value; }));
      el.querySelector(".pedir").onclick = async (e) => {
        const b = e.currentTarget; if (!esc_.length) return; b.disabled = true;
        const cap = esc_.find((f) => f.properties.cap), titulo = `${UFN[M.uf]} · ${cap ? cap.properties.n + " e região" : esc_[0].properties.n + (esc_.length > 1 ? " e mais " + (esc_.length - 1) : "")}`;
        const { error } = await A.sb.from("pedidos_mapeamento").insert({ uf: M.uf, titulo, profundidade: M.prof, cidades: esc_.map((f) => ({ c: String(f.properties.c), n: f.properties.n })) });
        if (error) { console.error(error); toast("Não deu para registrar o pedido. Tente de novo."); b.disabled = false; return; }
        M.sel.clear(); if (camMun) camMun.setStyle(estMun); await carregarFila(); lado(); toast("Pedido na fila. Quando o lote estiver pronto, ele aparece em Subir lote.");
      };
    }
    el.querySelectorAll("[data-lote]").forEach((b) => (b.onclick = () => { M.loteSel = +b.dataset.lote; aba("lote"); }));
    el.querySelectorAll("[data-cancela]").forEach((b) => (b.onclick = async () => { b.disabled = true; const { error } = await A.sb.from("pedidos_mapeamento").update({ status: "cancelado", atualizado_em: new Date().toISOString() }).eq("id", +b.dataset.cancela); if (error) { toast("Só quem pediu pode cancelar."); b.disabled = false; return; } await carregarFila(); lado(); }));
  }
  function verNoMapa(x) {
    aba("plan");
    const ir = () => { if (!map) return setTimeout(ir, 120); if (M.uf !== x.r.uf) irUF(x.r.uf, true);
      if (marcaAdm) map.removeLayer(marcaAdm);
      marcaAdm = L.marker([x.r.lat, x.r.lon], { icon: L.divIcon({ className: "", html: '<span class="mt-alvo"></span>', iconSize: [26, 26], iconAnchor: [13, 13] }) }).addTo(map).bindTooltip(`<b>${esc(A.nomeEmp(x.r))}</b>`, { className: "mt-dica", direction: "top", offset: [0, -12], permanent: true });
      setTimeout(() => map.flyTo([x.r.lat, x.r.lon], 15, { duration: reduz() ? 0 : 1.4 }), 300); };
    ir();
  }

  /* ------------------------------------------------------------ subir lote */
  function cnpjOk(c) {
    c = so(c); if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
    const dv = (b, p) => { let s = 0; for (let i = 0; i < p.length; i++) s += +b[i] * p[i]; const r = s % 11; return r < 2 ? 0 : 11 - r; };
    const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2], p2 = [6, ...p1];
    return dv(c, p1) === +c[12] && dv(c, p2) === +c[13];
  }
  function dentro([x, y], geom) { const polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates; return polys.some((p) => { let ok = false; const r = p[0]; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok; } return ok; }); }
  // confere cada linha do lote: v = pronta, a = já existe (completa dados), y = precisa de você, c = sem canal, d = duplicada no lote
  function conferir(L_, geo) {
    const porCnpj = new Map((M.brutas || []).map((r) => [so(r.cnpj), r])), porTel = new Map();
    (M.brutas || []).forEach((r) => [r.telefone1, r.telefone2].forEach((t) => { const d = so(t); if (d.length >= 10) porTel.set(d, r); }));
    const mun = new Map(geo && geo.features ? geo.features.map((f) => [String(f.properties.c), f]) : []);
    const vistos = new Set(), cont = { cnpj: 0, nome: 0, cid: 0, loc: 0, ddd: 0, dup: 0, ja: 0, dono: 0, fonte: 0 };
    const res = L_.linhas.map((x, i) => {
      const c = so(x.cnpj), probs = [];
      if (vistos.has(c)) { cont.dup++; return { i, x, st: "d", probs: ["Repetida no lote"] }; } vistos.add(c);
      if (!cnpjOk(c)) probs.push("CNPJ inválido"); else if (x.situacao && norm(x.situacao) !== "ativa") probs.push(`Situação na Receita: ${x.situacao}`); else cont.cnpj++;
      if (x.confere_nome === false) probs.push("O nome do site ou do Google não bate com o CNPJ"); else cont.nome++;
      const f = mun.get(String(x.municipio_ibge || ""));
      if (!f) probs.push("Cidade não confere com o IBGE"); else cont.cid++;
      if (x.lat != null && x.lon != null && f) { if (dentro([+x.lon, +x.lat], f.geometry)) cont.loc++; else probs.push(`Localização fora de ${f.properties.n}`); } else cont.loc++;
      const ddds = DDD[String(x.uf || L_.uf).toUpperCase()] || [], tels = [x.telefone1, x.telefone2, x.whatsapp].map(so).filter((d) => d.length >= 10);
      const fora = tels.find((d) => !ddds.includes(+d.slice(0, 2)) && !/^0?800/.test(d));
      if (fora) probs.push(`Telefone com DDD de outra região (${fora.slice(0, 2)})`); else cont.ddd++;
      const ja = porCnpj.get(c);
      if (!ja) { const outro = tels.map((d) => porTel.get(d)).find((r) => r && so(r.cnpj) !== c); if (outro) probs.push(`Telefone já é de ${A.nomeEmp(outro)}`); }
      if ((x.socios || []).length) cont.dono++;
      if (x.fonte) cont.fonte++;
      const canal = tels.length || x.email || x.site;
      const st = probs.length ? "y" : ja ? "a" : !canal ? "c" : "v"; if (ja) cont.ja++;
      return { i, x, st, probs, ja };
    });
    return { res, cont };
  }
  async function lote() {
    const el = $("#mbx-lote"); if (!el) return;
    const ls = M.lotes;
    if (!ls.length) { el.innerHTML = `<div class="lt"><h2>Subir lote</h2><p>Os lotes que eu preparar aparecem aqui. Nada entra no sistema antes de passar pela conferência.</p>${soltar()}</div>`; ligarSoltar(el); return; }
    if (!ls.some((x) => x.id === M.loteSel)) M.loteSel = ls[0].id;
    const L_ = ls.find((x) => x.id === M.loteSel), geo = await geoMun(String(L_.uf).toUpperCase()); if (M.aba !== "lote") return;
    const { res, cont } = conferir(L_, geo), dec = (M.decis[L_.id] = M.decis[L_.id] || {});
    const st = (r) => (r.st === "y" && dec[r.i]) || r.st, k = (s) => res.filter((r) => st(r) === s).length, n = res.length, pend = k("y");
    const filtro = M.filtroLote || "todas", vis = res.filter((r) => filtro === "todas" || st(r) === filtro);
    const ST = { v: ["Pronta para entrar", "v"], a: ["Já existe: completa dados", "a"], y: ["Precisa de você", "y"], c: ["Sem canal", "c"], d: ["Repetida: fica de fora", "x"], x: ["Deixada de fora", "x"] };
    const nv = (x) => { const tel = so(x.telefone1 || x.telefone2).length >= 10, w = !!x.whatsapp, m = !!x.email, s = !!x.site, q = tel + w + m + s; return !q ? "" : s && tel && (w || m) ? "A" : q >= 2 ? "B" : "C"; };
    const quando = new Date(L_.criado_em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const chk = (ok, t, v) => `<div class="vi"><span class="o ${ok ? "ok" : "al"}">${ok ? "✓" : "!"}</span><span>${t}</span><em>${v}</em></div>`;
    el.innerHTML = `<div class="lt"><h2>Subir lote</h2><p>Cada lote passa por uma conferência antes de entrar. O que tiver dúvida fica separado até você decidir. Ao importar, o sistema também busca na Receita os donos, o endereço e os telefones de cada empresa nova, como já faz no resto do sistema.</p>
      ${ls.length > 1 ? `<div class="atalhos" style="margin-top:14px">${ls.map((x) => `<button type="button" class="${x.id === L_.id ? "pri" : ""}" data-sel="${x.id}">${esc(x.titulo)}</button>`).join("")}</div>` : ""}
      <div class="lt-cab"><div><span class="k">Lote pronto para conferir</span><h3>${esc(L_.titulo)}</h3><p>${fmt(n)} administradoras · ${UFN[String(L_.uf).toUpperCase()] || L_.uf}</p></div><div class="ass"><i>${esc((L_.preparado_por || "?")[0].toUpperCase())}</i><span>Preparado por ${esc(L_.preparado_por)}<br>${quando}</span></div></div>
      <div class="lt-n"><button type="button" class="v${filtro === "v" ? " on" : ""}" data-f="v"><b>${k("v")}</b><span>Prontas para entrar</span></button><button type="button" class="a${filtro === "a" ? " on" : ""}" data-f="a"><b>${k("a")}</b><span>Já existem: só completam dados</span></button><button type="button" class="y${filtro === "y" ? " on" : ""}" data-f="y"><b>${pend}</b><span>Precisam de você</span></button><button type="button" class="c${filtro === "c" ? " on" : ""}" data-f="c"><b>${k("c")}</b><span>Sem canal: ficam separadas</span></button></div>
      <div class="lt-grade"><aside class="ver"><h4>Conferência automática</h4><p>Conferida agora, linha por linha.</p>
        ${chk(cont.cnpj === n - cont.dup, "CNPJ válido e ativo na Receita", `${cont.cnpj} de ${n - cont.dup}`)}${chk(cont.nome === n - cont.dup, "Nome bate com o CNPJ", `${cont.nome} de ${n - cont.dup}`)}
        ${chk(cont.cid === n - cont.dup, "Cidade confere com o IBGE", `${cont.cid} de ${n - cont.dup}`)}${chk(cont.loc === n - cont.dup, "Localização dentro do município", `${cont.loc} de ${n - cont.dup}`)}
        ${chk(cont.ddd === n - cont.dup, "Telefone com DDD da região", `${cont.ddd} de ${n - cont.dup}`)}${chk(true, "Repetidas no lote", cont.dup ? `${cont.dup} de fora` : "nenhuma")}
        ${chk(true, "Já existem no sistema", `${cont.ja} achadas`)}${chk(cont.dono === n - cont.dup, "Donos (sócios) informados", `${cont.dono} de ${n - cont.dup}`)}${chk(cont.fonte === n - cont.dup, "Fonte de cada dado", `${cont.fonte} de ${n - cont.dup}`)}
        <p style="margin-top:12px">Regra: só entra dado com certeza. O que não deu para confirmar fica em branco, nunca inventado.</p>
        <button type="button" class="btn2" style="width:100%;margin:6px 0 12px" id="mbx-descarta">Descartar este lote</button></aside>
        <div class="tab2"><div class="tl cab"><span>Administradora</span><span>Cidade</span><span>Donos e telefones</span><span>Nível</span><span>Situação</span></div>
          ${vis.map((r) => { const x = r.x, s = st(r), v = nv(x), soc = (x.socios || []).map((z) => A.titulo(z.nome)).slice(0, 2).join(", "), tels = [x.telefone1, x.telefone2].filter(Boolean).join(" · ");
            return `<div class="tl"><span><b>${esc(A.titulo(x.nome_fantasia || x.razao_social || ""))}</b><small>CNPJ ${esc(x.cnpj)}${x.fonte ? " · " + esc(typeof x.fonte === "string" ? x.fonte : Object.values(x.fonte).filter((y, j, a) => a.indexOf(y) === j).join(" + ")) : ""}</small></span>
              <span>${esc(NOMES.get(String(x.municipio_ibge)) || A.titulo(x.municipio || ""))}</span>
              <span><b>${esc(soc || "Donos: busca na Receita ao importar")}</b><small>${esc(tels || x.whatsapp || "Sem telefone")}</small></span>
              <span>${v ? `<span class="nv ${v}">${v}</span>` : "–"}</span><span class="stt ${ST[s][1]}">${ST[s][0]}</span>
              ${r.st === "y" && !dec[r.i] ? `<div class="prob"><span>${esc(r.probs.join(" · "))}</span><div><button type="button" data-ok="${r.i}">Aceitar assim</button><button type="button" data-fora="${r.i}">Deixar de fora</button></div></div>` : ""}</div>`; }).join("") || '<div class="tl"><span>Nada aqui.</span></div>'}
        </div></div>${soltar()}</div>
      <div class="lt-pe"><div class="in"><span><b>${k("v")}</b> entram · <b>${k("a")}</b> completam dados · <b>${k("c")}</b> entram como sem canal${pend ? ` · <b>${pend}</b> esperando você` : ""}</span>
        <span style="display:flex;gap:8px"><button type="button" class="btn2" data-f="todas">Ver todas</button><button type="button" class="btn2 pri" id="mbx-imp" ${pend ? "disabled" : ""}>${pend ? `Decida ${pend} antes de importar` : "Importar lote"}</button></span></div></div>`;
    el.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { M.filtroLote = M.filtroLote === b.dataset.f ? "todas" : b.dataset.f; lote(); }));
    el.querySelectorAll("[data-sel]").forEach((b) => (b.onclick = () => { M.loteSel = +b.dataset.sel; M.filtroLote = "todas"; lote(); }));
    el.querySelectorAll("[data-ok]").forEach((b) => (b.onclick = () => { dec[b.dataset.ok] = "v"; lote(); }));
    el.querySelectorAll("[data-fora]").forEach((b) => (b.onclick = () => { dec[b.dataset.fora] = "x"; lote(); }));
    $("#mbx-descarta").onclick = async (e) => { if (!confirm("Descartar este lote? Nenhuma administradora dele entra no sistema.")) return; e.currentTarget.disabled = true; const { error } = await A.sb.rpc("descartar_lote", { p_lote: L_.id }); if (error) { toast("Não deu para descartar agora."); return; } toast("Lote descartado."); await carregarFila(); lote(); };
    const imp = $("#mbx-imp");
    if (imp) imp.onclick = async () => {
      if (pend) return; imp.disabled = true;
      const aceitas = res.filter((r) => ["v", "a", "c"].includes(st(r))).map((r) => r.i);
      const novas = res.filter((r) => aceitas.includes(r.i) && !r.ja).map((r) => so(r.x.cnpj));
      // 1. Receita: empresa, donos, endereço e telefones (o mesmo caminho do "Achar dados pelo CNPJ")
      imp.textContent = `Buscando na Receita 0 de ${novas.length}…`;
      let feitas = 0;
      for (let i = 0; i < novas.length; i += 10) { await A.receita(novas.slice(i, i + 10)); feitas = Math.min(novas.length, i + 10); imp.textContent = `Buscando na Receita ${feitas} de ${novas.length}…`; }
      // 2. o que eu trouxe completa só o que estiver vazio
      imp.textContent = "Importando…";
      const { data, error } = await A.sb.rpc("importar_lote", { p_lote: L_.id, p_linhas: aceitas });
      if (error) { console.error(error); toast("Não deu para importar. Nada foi perdido: tente de novo."); imp.disabled = false; imp.textContent = "Importar lote"; return; }
      toast(`${fmt(data.novas)} administradoras novas e ${fmt(data.completadas)} completadas.`);
      M.brutas = null; await carregar(true); await carregarFila(); if (M.aberto && M.aba === "lote") lote();
    };
    ligarSoltar(el);
  }
  function soltar() { return `<div class="lt-solta"><span class="ic"><svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 15v4h14v-4"/></svg></span><span><b>Subir uma planilha</b><span>Arquivo .json ou .csv (separado por ponto e vírgula) com as colunas do lote. Ele passa pela mesma conferência.</span></span><label class="btn2" style="margin-left:auto;cursor:pointer">Escolher arquivo<input type="file" accept=".json,.csv,text/csv,application/json" hidden id="mbx-arq"></label></div>`; }
  function ligarSoltar(el) {
    const i = el.querySelector("#mbx-arq"); if (!i) return;
    i.onchange = () => { const f = i.files[0]; if (f) enviarArquivo(f); };
  }
  // lê o .json/.csv do mapeamento e guarda como lote para conferir (de uma cidade, quando vem do cartão da cidade)
  async function enviarArquivo(f, cid) {
    { let linhas = [];
      try {
        const txt = await f.text();
        if (/\.json$/i.test(f.name)) { const j = JSON.parse(txt); linhas = Array.isArray(j) ? j : j.linhas || []; }
        else { const ls = txt.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim()), sep = ls[0].includes(";") ? ";" : ",", cab = ls[0].split(sep).map((c) => norm(c).replace(/\s+/g, "_"));
          linhas = ls.slice(1).map((l) => { const v = l.split(sep), o = {}; cab.forEach((c, k) => (o[c] = (v[k] || "").replace(/^"|"$/g, "").trim())); if (o.socios) o.socios = o.socios.split("|").map((n) => ({ nome: n.trim() })); return o; }); }
      } catch (e) { toast("Não consegui ler esse arquivo. Confira o formato."); return; }
      if (!linhas.length) { toast("O arquivo está vazio."); return; }
      if (cid) linhas.forEach((x) => { if (!x.uf) x.uf = cid.uf; if (!x.municipio_ibge) x.municipio_ibge = cid.cod; if (!x.municipio) x.municipio = cid.nome; });
      const uf = cid ? cid.uf : String(linhas[0].uf || "").toUpperCase();
      const titulo = cid ? `${UFN[cid.uf]} · ${cid.nome}` : f.name.replace(/\.(json|csv)$/i, "");
      const { data, error } = await A.sb.from("lotes_mapeamento").insert({ uf, titulo, preparado_por: A.usuario(), linhas }).select("id").single();
      if (error) { console.error(error); toast("Não deu para subir o arquivo."); return; }
      await carregarFila(); M.loteSel = (data && data.id) || (M.lotes[0] && M.lotes[0].id);
      if (M.aberto) fechar(); pagina(); const s = $("#mbs-imps"); if (s) setTimeout(() => s.scrollIntoView({ behavior: "smooth" }), 80);
      toast(`Recebi ${linhas.length} administradora${linhas.length > 1 ? "s" : ""}. Confira antes de importar.`);
    }
  }

  /* -------------------------------------------------------- administradoras */
  const D = M.ad;
  const ini = (n) => A.titulo(n).split(" ").filter((w) => w.length > 2 && !/^(ltda|spe|me|epp)$/i.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  const cnpjF = (c) => { c = so(c); return c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c; };
  const cepF = (c) => { c = so(c); return c.length === 8 ? c.slice(0, 5) + "-" + c.slice(5) : c; };
  const SIT = { n: ["Nunca tentei", "n"], t: ["Tentei, não falei", "t"], f: ["Já falei", "f"] };
  function cidades(uf) { return [...porCod(uf).entries()].map(([cod, l]) => ({ cod, n: nomeCid(cod, l[0].r), l })).sort((a, b) => b.l.length - a.l.length); }
  function admMostrar() { const ms = porUF(); if (!D.uf) D.uf = [...ms.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; if (!D.uf) return; geoMun(D.uf).then((g) => { if (g) g.features.forEach((f) => NOMES.set(String(f.properties.c), f.properties.n)); if (M.aba === "adm") admDesenha(); }); if (!D.cid) D.cid = cidades(D.uf)[0]?.cod; admDesenha(); }
  function admIr(uf, cod, busca) { return irLista(uf, cod, busca); D.uf = uf; D.cid = cod || cidades(uf)[0]?.cod; D.ba = busca || ""; D.ver = 20; D.st = "todas"; D.nv = "todos"; D.sis = "todos"; admMostrar(); }
  function rolagens(el) { const g = [...el.querySelectorAll(".ad-lst,.ad-main")].map((x) => x.scrollTop); return () => el.querySelectorAll(".ad-lst,.ad-main").forEach((x, i) => { if (g[i]) x.scrollTop = g[i]; }); }
  const espera = (f, ms = 140) => { let id = 0; return (...a) => { clearTimeout(id); id = setTimeout(() => f(...a), ms); }; };
  function admDesenha() {
    const el = $("#mbx-adm"); if (!el) return; const volta = rolagens(el);
    const ms = new Map(); (M.rows || []).forEach((x) => ms.set(x.r.uf, (ms.get(x.r.uf) || 0) + 1));
    const todos = Object.keys(UFN).sort((a, b) => (ms.get(b) || 0) - (ms.get(a) || 0) || UFN[a].localeCompare(UFN[b]));
    const cs = cidades(D.uf).filter((c) => !D.bc || norm(c.n).includes(norm(D.bc)));
    el.innerHTML = `<aside class="ad-col uf"><div class="ad-cab"><span class="k">Brasil</span><h4>Estados</h4></div><div class="ad-lst">
        ${todos.filter((u) => ms.get(u)).map((u) => `<button type="button" class="ad-uf${u === D.uf ? " on" : ""}" data-uf="${u}"><span class="sg">${u}</span><span><b>${UFN[u]}</b><small>${cidades(u).length} cidades</small></span><span class="q">${fmt(ms.get(u))}</span></button>`).join("")}
        <p class="ad-sep">Ainda sem mapeamento</p>${todos.filter((u) => !ms.get(u)).map((u) => `<button type="button" class="ad-uf off" disabled><span class="sg">${u}</span><span><b>${UFN[u]}</b></span><span></span></button>`).join("")}</div></aside>
      <aside class="ad-col cid"><div class="ad-cab"><span class="k">${UFN[D.uf]}</span><h4>Cidades</h4><input class="ad-busca" id="ad-bc" placeholder="Procurar cidade" value="${esc(D.bc)}"></div><div class="ad-lst">
        ${cs.map((c) => { const t = c.l.length, f = c.l.filter((a) => a.g === "f").length, te = c.l.filter((a) => a.g === "t").length; return `<button type="button" class="ad-cd${c.cod === D.cid ? " on" : ""}" data-cid="${c.cod}"><span><b>${esc(c.n)}</b><small>${f} já falei · ${t - f - te} nunca tentei</small></span><span class="q">${fmt(t)}</span><span class="bar"><i style="width:${(f / t) * 100}%;background:${COR.f}"></i><i style="width:${(te / t) * 100}%;background:${COR.t}"></i></span></button>`; }).join("") || '<p class="nada" style="padding:10px">Nenhuma cidade com esse nome.</p>'}</div></aside>
      <div class="ad-main" id="ad-main"></div>`;
    el.querySelectorAll("[data-uf]").forEach((b) => (b.onclick = () => { D.uf = b.dataset.uf; D.cid = null; D.bc = ""; D.ver = 20; admMostrar(); }));
    el.querySelectorAll("[data-cid]").forEach((b) => (b.onclick = () => { D.cid = b.dataset.cid; D.ver = 20; admDesenha(); }));
    const bc = $("#ad-bc"); bc.oninput = espera(() => { D.bc = bc.value; const p = bc.selectionStart; admDesenha(); const n = $("#ad-bc"); n.focus(); n.setSelectionRange(p, p); });
    admPrincipal(); volta();
  }
  function passaAd(a) { const q = norm(D.ba), soc = A.sociosDe(a.r.cnpj_basico).map((s) => s.nome).join(" ");
    return (D.st === "todas" || a.g === D.st) && (D.nv === "todos" || a.nv === D.nv) && (D.sis === "todos" || (D.sis === "nid" ? !a.sis : /superl/i.test(a.sis))) &&
      (!q || norm([A.nomeEmp(a.r), a.r.razao_social, a.r.bairro, soc, a.r.telefone1, a.r.telefone2].join(" ")).includes(q) || so(D.ba).length >= 4 && [a.r.telefone1, a.r.telefone2, a.r.whatsapp].some((t) => so(t).includes(so(D.ba)))); }
  let socPedido = "";
  function admPrincipal() {
    const m = $("#ad-main"); if (!m) return; const y = m.scrollTop;
    const todas = (M.rows || []).filter((a) => a.r.uf === D.uf && a.cod === D.cid), l = todas.filter(passaAd).sort((a, b) => b.score - a.score);
    // donos: busca os sócios da cidade uma vez (como o resto do sistema)
    const chave = D.uf + D.cid; if (socPedido !== chave) { socPedido = chave; A.socios(todas.map((a) => a.r.cnpj_basico)).then(() => { if (socPedido === chave && M.aba === "adm") admPrincipal(); }); }
    const k = (g) => todas.filter((a) => a.g === g && a.nv).length, sem = todas.filter((a) => !a.nv).length;
    const ch = (c, v, t) => `<button type="button" class="fc2${D[c] === v ? " on" : ""}" data-c="${c}" data-v="${v}">${t}</button>`;
    const nomeC = nomeCid(D.cid, todas[0] && todas[0].r);
    m.innerHTML = `<div class="ad-topo"><div class="ad-trilha">${UFN[D.uf]} › <b>${esc(nomeC)}</b></div><h2>${esc(nomeC)}</h2>
      <div class="ad-mob"><select id="ad-suf">${[...porUF().keys()].sort().map((u) => `<option value="${u}" ${u === D.uf ? "selected" : ""}>${UFN[u]}</option>`).join("")}</select><select id="ad-scid">${cidades(D.uf).map((c) => `<option value="${c.cod}" ${c.cod === D.cid ? "selected" : ""}>${esc(c.n)} (${c.l.length})</option>`).join("")}</select></div>
      <div class="ad-res"><span><b>${fmt(todas.length)}</b> administradoras</span><span><i style="background:${COR.f}"></i>Já falei <b>${k("f")}</b></span><span><i style="background:${COR.t}"></i>Tentei <b>${k("t")}</b></span><span><i style="background:#AEB6C4"></i>Nunca tentei <b>${k("n")}</b></span>${sem ? `<span>Sem canal <b>${sem}</b></span>` : ""}</div>
      <div class="ad-ferr"><input class="ad-busca busca2" id="ad-ba" placeholder="Nome, dono, bairro ou telefone" value="${esc(D.ba)}">
        <div class="g"><span>Situação</span>${ch("st", "todas", "Todas")}${ch("st", "n", "Nunca tentei")}${ch("st", "t", "Tentei")}${ch("st", "f", "Já falei")}</div>
        <div class="g"><span>Nível</span>${ch("nv", "todos", "Todos")}${ch("nv", "A", "A")}${ch("nv", "B", "B")}${ch("nv", "C", "C")}</div>
        <div class="g"><span>Sistema</span>${ch("sis", "todos", "Todos")}${ch("sis", "sl", "Superlógica")}${ch("sis", "nid", "Não identificado")}</div>
        <div class="vista2"><button type="button" class="${D.vista === "cartao" ? "on" : ""}" data-vi="cartao">Cartões</button><button type="button" class="${D.vista === "lista" ? "on" : ""}" data-vi="lista">Lista</button></div></div></div>
      <div class="ad-lista">${!l.length ? '<div class="vazio3">Nenhuma administradora com esses filtros.</div>' : D.vista === "cartao" ? l.slice(0, D.ver).map(cartao).join("") : lista(l.slice(0, D.ver))}
      ${l.length > D.ver ? `<button type="button" class="bt3 mais2" id="ad-mais">Mostrar mais ${Math.min(20, l.length - D.ver)} de ${fmt(l.length - D.ver)}</button>` : ""}</div>`;
    m.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => { D[b.dataset.c] = b.dataset.v; D.ver = 20; admPrincipal(); }));
    m.querySelectorAll("[data-vi]").forEach((b) => (b.onclick = () => { D.vista = b.dataset.vi; admPrincipal(); }));
    const ba = $("#ad-ba"); ba.oninput = espera(() => { D.ba = ba.value; D.ver = 20; const p = ba.selectionStart; admPrincipal(); const n = $("#ad-ba"); n.focus(); n.setSelectionRange(p, p); });
    if (y) m.scrollTop = y;
    const mm = $("#ad-mais"); if (mm) mm.onclick = () => { D.ver += 20; admPrincipal(); };
    const su = $("#ad-suf"); su.onchange = () => { D.uf = su.value; D.cid = null; D.ver = 20; admMostrar(); };
    const sc = $("#ad-scid"); sc.onchange = () => { D.cid = sc.value; D.ver = 20; admDesenha(); };
    m.querySelectorAll("[data-ficha]").forEach((b) => (b.onclick = async () => { const x = (M.rows || []).find((y) => y.r.cnpj === b.dataset.ficha); if (!x) return; b.disabled = true; try { await A.abrirFicha(x.r); } finally { b.disabled = false; } }));
    m.querySelectorAll("[data-mapa]").forEach((b) => (b.onclick = () => { const x = (M.rows || []).find((y) => y.r.cnpj === b.dataset.mapa); if (x) verNoMapa(x); }));
  }
  const ICO = { tel: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>', wpp: '<svg viewBox="0 0 24 24"><path d="M4 20l1.3-4A8 8 0 1 1 12 20a8 8 0 0 1-4-1z"/></svg>', mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>', site: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18"/></svg>' };
  function contato(a) {
    const r = a.r, out = [], tels = a.tel ? [r.telefone1, r.telefone2].filter(Boolean) : [];
    tels.forEach((t) => { const d = so(t), cel = d.length === 11 && d[2] === "9"; out.push(`<div class="mt-ct"><span>${ICO.tel}<em>${esc(t)}</em></span><span><a href="tel:${d}">Ligar</a>${cel ? ` <a class="w" href="https://wa.me/55${d}" target="_blank" rel="noopener">WhatsApp</a>` : ""}</span></div>`); });
    if (r.whatsapp && !tels.some((t) => so(t) === so(r.whatsapp))) out.push(`<div class="mt-ct"><span>${ICO.wpp}<em>${esc(r.whatsapp)}</em></span><a class="w" href="https://wa.me/55${so(r.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a></div>`);
    if (a.mail) out.push(`<div class="mt-ct"><span>${ICO.mail}<em>${esc(String(r.email).toLowerCase())}</em></span><a href="mailto:${esc(r.email)}">E-mail</a></div>`);
    if (a.site) out.push(`<div class="mt-ct"><span>${ICO.site}<em>${esc(String(r.site).replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</em></span><a href="${esc(/^http/.test(r.site) ? r.site : "https://" + r.site)}" target="_blank" rel="noopener">Abrir</a></div>`);
    return out.join("") || '<p class="nada">Nenhum canal de contato</p>';
  }
  function cartao(a) {
    const r = a.r, nome = A.nomeEmp(r), rs = A.titulo(r.razao_social || ""), soc = A.sociosDe(r.cnpj_basico), end = [r.logradouro, r.numero].filter(Boolean).join(" ") + (r.complemento ? " · " + r.complemento : "");
    return `<article class="card-adm"><div class="ca-top"><span class="ca-av ${a.nv || "x"}">${ini(nome)}</span>
      <div><h3>${esc(nome)}</h3><p>${rs && rs !== nome ? esc(rs) + " · " : ""}CNPJ ${cnpjF(r.cnpj)}</p></div>
      <div class="ca-sel">${a.nv ? `<span class="nv2 ${a.nv}">Nível ${a.nv}</span>` : '<span class="nv2 x">Sem canal</span>'}<span class="si ${SIT[a.g][1]}" title="${esc(a.txt)}">${SIT[a.g][0]}</span></div></div>
      <div class="ca-corpo"><div class="ca-bl"><h5>Donos</h5>${soc.length ? soc.slice(0, 5).map((s) => `<div class="dono"><i>${ini(s.nome)}</i><span><b>${esc(A.titulo(s.nome))}</b><small>${esc(s.qualificacao || "Sócio")}</small></span></div>`).join("") : '<p class="nada">Não informado na Receita</p>'}</div>
        <div class="ca-bl"><h5>Contato</h5>${contato(a)}</div>
        <div class="ca-bl"><h5>Endereço</h5><p class="end">${esc(A.titulo(end)) || "Não informado"}<small>${esc(A.titulo(r.bairro || ""))}${r.cep ? " · CEP " + cepF(r.cep) : ""}</small></p>
          <div class="mini2"><div><span>Sistema</span><b>${esc(a.sis || "Não identificado")}</b></div><div><span>Aberta em</span><b>${r.data_inicio ? String(r.data_inicio).slice(0, 4) : "–"}</b></div></div></div></div>
      <div class="ca-pe"><button type="button" class="bt3 pri" data-ficha="${esc(r.cnpj)}">Abrir ficha</button>${a.geo ? `<button type="button" class="bt3" data-mapa="${esc(r.cnpj)}">Ver no mapa</button>` : ""}</div></article>`;
  }
  function lista(l) {
    return `<div class="tb3"><div class="tr3 cab"><span>Administradora</span><span>Dono</span><span>Telefone</span><span>Nível</span><span>Situação</span></div>${l.map((a) => { const s = A.sociosDe(a.r.cnpj_basico); return `<div class="tr3"><span><b>${esc(A.nomeEmp(a.r))}</b><small>${esc(A.titulo(a.r.bairro || ""))}</small></span><span>${s[0] ? esc(A.titulo(s[0].nome)) : '<span class="nada">Não informado</span>'}${s.length > 1 ? `<small>+${s.length - 1} sócio${s.length > 2 ? "s" : ""}</small>` : ""}</span><span>${esc(a.r.telefone1 || a.r.whatsapp || "–")}</span><span>${a.nv ? `<span class="nv2 ${a.nv}">${a.nv}</span>` : "–"}</span><span class="si ${SIT[a.g][1]}">${SIT[a.g][0]}</span></div>`; }).join("")}</div>`;
  }

  window.MapaBrasil = { montar, atualizar, sair };
})();
