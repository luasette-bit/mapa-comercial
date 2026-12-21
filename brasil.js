/* Mapeamento Brasil (v224)
   Território: mapa que desce de nível (Brasil › estado › cidade) com a balança e a lista ao lado.
   Balança: já falei x falta falar, por Brasil ou por estado; cada peso é um estado ou uma cidade.
   Tudo calculado com os dados reais: empresas mapeadas (view mapa) e o status das fichas (mesmo da aba Prospecções).
   Contornos: geo/uf.json e geo/mun-UF.json (IBGE, simplificados). Física da balança inspirada na "Garantia Risco Zero" (Upward). */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  let A = null;              // funções do app (montar recebe)
  const M = {               // estado da página (fica entre um desenho e outro)
    aba: "terr", nivel: "BR", uf: null, cid: null, foco: null, filtro: { st: "todas", a: false, sl: false }, selecao: new Set(),
    rows: null, carregando: false, erro: "", geoUF: null, geoMun: new Map(), area: false, vista: null, bal: { modo: "BR", sel: null },
  };
  const COLS = "cnpj,cnpj_basico,razao_social,nome_fantasia,uf,municipio,municipio_ibge,bairro,logradouro,numero,telefone1,telefone2,tel_status,whatsapp,email,email_status,site,site_situacao,sistema,sistema_status,sistema_marcado,lat,lon,geo_precisao,nota";
  const SITE_RUIM = new Set(["sem_site", "email_do_contador", "fora_do_ar"]);
  const GRUPO = { nunca: "nunca", tentei: "tentei", falei: "falei", demo: "falei", nao: "falei" };
  const COR = { falei: "#1E9E5A", tentei: "#E0A100", nunca: "#AEB6C4" };
  const ROT = { nunca: "Nunca tentei", tentei: "Tentei, não falei", falei: "Já falei", demo: "Demo", nao: "Sem interesse" };
  const reduz = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
  const POUCAS = 20; // estado com menos que isso ainda está só começando

  /* ---------------------------------------------------------------- dados */
  function canais(r) {
    const tel = !!(r.telefone1 || r.telefone2) && r.tel_status !== "errado";
    const wpp = !!r.whatsapp, mail = !!r.email && r.email_status !== "errado";
    const site = !!r.site && !SITE_RUIM.has(r.site_situacao);
    return { tel, wpp, mail, site, n: tel + wpp + mail + site };
  }
  // Nível provisório, com o que o sistema já sabe: A = site próprio + telefone + (WhatsApp ou e-mail); B = 2 canais; C = 1 canal
  function nivelDe(c) { if (!c.n) return null; if (c.site && c.tel && (c.wpp || c.mail)) return "A"; return c.n >= 2 ? "B" : "C"; }
  function preparar(lista) {
    const st = A.statusPorCnpj();
    return lista.map((r) => {
      const c = canais(r), s = st.get(String(r.cnpj).replace(/\D/g, ""));
      const status = s ? s.s : "nunca", sis = A.sistemaDe(r).nome;
      const nivel = nivelDe(c), g = GRUPO[status] || "nunca";
      const geo = r.lat != null && r.lon != null && ["rua", "endereco", "bairro"].includes(r.geo_precisao);
      const score = (nivel === "A" ? 30 : nivel === "B" ? 20 : 10) + (g === "nunca" ? 8 : g === "tentei" ? 4 : 0) + (/superl/i.test(sis || "") ? 5 : sis ? 3 : 0) + (r.nota || 0) / 20;
      return { r, c, nivel, status, g, txt: s ? s.txt : "Nunca tentei", sis, geo, aprox: r.geo_precisao === "bairro", score, id: r.cnpj };
    });
  }
  function recalcular() { if (M.rowsBrutas) M.rows = preparar(M.rowsBrutas); }
  async function carregar(forcar) {
    if (M.carregando || (M.rowsBrutas && !forcar)) return;
    M.carregando = true; M.erro = "";
    try {
      await A.garantirLig();
      const [rows, geo] = await Promise.all([
        A.tudo(() => A.sb.from("mapa").select(COLS).eq("removido", false).neq("referencia_receita", "exemplo").eq("situacao", "ATIVA").order("cnpj"), "mb-brasil"),
        M.geoUF || fetch("geo/uf.json?v=1").then((r) => r.json()),
      ]);
      M.rowsBrutas = rows; M.geoUF = geo; recalcular();
    } catch (e) { console.error(e); M.erro = "Não consegui carregar o mapeamento agora. Verifique a internet e tente de novo."; }
    finally { M.carregando = false; desenhar(); }
  }
  async function geoMun(uf) {
    if (M.geoMun.has(uf)) return M.geoMun.get(uf);
    const p = fetch(`geo/mun-${uf}.json?v=1`).then((r) => r.json()).catch(() => null);
    M.geoMun.set(uf, p); const d = await p; M.geoMun.set(uf, d); guardarNomes(d); return d;
  }
  // números de um conjunto (só quem tem canal entra na conta)
  function nums(lista) {
    const o = { map: 0, falei: 0, tentei: 0, nunca: 0, sem: 0, demo: 0 };
    for (const x of lista) { if (!x.nivel) { o.sem++; continue; } o.map++; o[x.g]++; if (x.status === "demo") o.demo++; }
    o.tent = o.falei + o.tentei; return o;
  }
  const doUF = (uf) => (M.rows || []).filter((x) => x.r.uf === uf);
  const daCid = (uf, cod) => (M.rows || []).filter((x) => x.r.uf === uf && String(x.r.municipio_ibge) === String(cod));
  function porUF() { const m = new Map(); for (const x of M.rows || []) { if (!m.has(x.r.uf)) m.set(x.r.uf, []); m.get(x.r.uf).push(x); } return m; }
  const NOMES = new Map(); // código IBGE → nome com acento (vem do contorno)
  function guardarNomes(g) { if (g && g.features) g.features.forEach((f) => NOMES.set(String(f.properties.c), f.properties.n)); }
  function porCid(uf) { const m = new Map(); for (const x of doUF(uf)) { const k = String(x.r.municipio_ibge || x.r.municipio); if (!m.has(k)) m.set(k, { cod: k, nome: NOMES.get(k) || A.titulo(x.r.municipio || "Sem cidade"), l: [] }); m.get(k).l.push(x); } return m; }
  const passa = (x) => x.nivel && (M.filtro.st === "todas" || x.g === M.filtro.st) && (!M.filtro.a || x.nivel === "A") && (!M.filtro.sl || /superl/i.test(x.sis || ""));

  /* --------------------------------------------------------------- moldura */
  let raiz = null;
  function montar(el, api) {
    A = api; raiz = el; if (!raiz) return;
    if (!M.rowsBrutas) carregar(); else { recalcular(); }
    desenhar();
  }
  function atualizar() { if (!raiz || !document.body.contains(raiz) || !M.rowsBrutas) return; const antes = M.rows; recalcular(); if (antes) atualizarDados(); }
  function abasHtml() {
    const b = (k, ico, t) => `<button type="button" class="mb-aba${M.aba === k ? " on" : ""}" data-mb="aba" data-v="${k}" role="tab" aria-selected="${M.aba === k}">${ico}${t}</button>`;
    return `<nav class="mb-abas" role="tablist">${b("terr", '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>', "Território")}${b("bal", '<svg viewBox="0 0 24 24"><path d="M12 4v16M8 20h8M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/></svg>', "Balança")}</nav>`;
  }
  function desenhar() {
    if (!raiz || !document.body.contains(raiz)) return;
    if (mapa && mapa.getContainer && !document.body.contains(mapa.getContainer())) { try { mapa.remove(); } catch (e) { /* */ } mapa = null; }
    if (M.erro) { raiz.innerHTML = abasHtml() + `<div class="cartao vazio">${A.esc(M.erro)} <button type="button" class="btn btn-sec" data-mb="recarregar">Tentar de novo</button></div>`; ligar(); return; }
    if (!M.rows) { raiz.innerHTML = abasHtml() + `<div class="cartao vazio">Carregando o mapeamento do Brasil…</div>`; ligar(); return; }
    if (M.aba === "bal") { if (mapa) { M.vista = { c: mapa.getCenter(), z: mapa.getZoom() }; mapa.remove(); mapa = null; } raiz.innerHTML = abasHtml() + balHtml(); ligar(); balMontar(); return; }
    raiz.innerHTML = abasHtml() + `<section class="mb-terr"><div class="mb-mapa cartao"><div id="mb-map"></div>
      <div class="mb-sobre mb-trilha" id="mb-trilha"></div><div class="mb-sobre mb-filtros" id="mb-filtros"></div>
      <div class="mb-sobre mb-dica" id="mb-dica">Arraste no mapa para marcar a área</div><div class="mb-sobre mb-leg" id="mb-leg"></div><div class="mb-sobre mb-sel" id="mb-sel"></div></div>
      <aside class="mb-lado cartao" id="mb-lado"></aside></section>`;
    ligar(); mapaMontar();
  }
  function ligar() {
    raiz.querySelectorAll('[data-mb="aba"]').forEach((b) => (b.onclick = () => { if (M.aba === b.dataset.v) return; if (mapa && M.aba === "terr") M.vista = { c: mapa.getCenter(), z: mapa.getZoom() }; M.aba = b.dataset.v; desenhar(); }));
    const rc = raiz.querySelector('[data-mb="recarregar"]'); if (rc) rc.onclick = () => carregar(true);
  }

  /* ------------------------------------------------------------ território */
  let mapa = null, camUF = null, camMun = null, camRot = null, camPin = null, base = null;
  function verde(p) { const a = [236, 246, 240], b = [30, 158, 90]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, p)))).join(",")})`; }
  function mapaMontar() {
    const el = $("#mb-map"); if (!el || !window.L) return;
    if (mapa) { try { mapa.remove(); } catch (e) { /* */ } }
    camMun = null; camRot = null; camPin = null; camUF = null; marcadores.clear();
    mapa = L.map(el, { zoomControl: false, zoomSnap: 0.25, minZoom: 3, maxZoom: 18, attributionControl: true, scrollWheelZoom: true });
    mapa.attributionControl.setPrefix(false);
    L.control.zoom({ position: "bottomright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(mapa);
    base = el; A.mapaBase(mapa);
    const ufs = porUF();
    camUF = L.geoJSON(M.geoUF, {
      style: estiloUF,
      onEachFeature: (f, l) => {
        l.on("click", () => { if (M.nivel === "BR" || f.properties.uf !== M.uf) irUF(f.properties.uf); });
        l.on("mouseover", () => { if (M.nivel === "BR") l.setStyle({ weight: 2, color: "#0A1847" }); });
        l.on("mouseout", () => camUF && camUF.resetStyle(l));
        l.bindTooltip(() => { const n = nums(ufs.get(f.properties.uf) || []); return `<b>${A.esc(f.properties.n)}</b>${n.map ? ` · ${A.fmtN(n.map)} mapeadas · ${pct(n.tent, n.map)}% cobertura` : " · ainda não mapeado"}`; }, { sticky: true, className: "mb-tip", direction: "top", offset: [0, -8] });
      },
    }).addTo(mapa);
    camRot = L.layerGroup().addTo(mapa);
    camPin = L.markerClusterGroup ? L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 44, spiderfyOnMaxZoom: true, iconCreateFunction: iconeGrupo }) : L.layerGroup();
    mapa.addLayer(camPin);
    mapa.on("zoomend", () => { if (M.nivel === "UF") rotulos(); });
    mapa.on("moveend", () => { if (M.nivel !== "CID") return; clearTimeout(mapa._mbT); mapa._mbT = setTimeout(() => { if (!$(".mb-det")) lado(); }, 120); });
    ligarArea();
    // volta para onde estava
    if (M.nivel === "BR") { mapa.fitBounds(camUF.getBounds(), { padding: [16, 16] }); baseOp(0.3); interfaceTerr(); }
    else if (M.nivel === "UF") irUF(M.uf, true);
    else irCid(M.cid, true);
    if (M.vista) { const v = M.vista; M.vista = null; setTimeout(() => mapa && mapa.setView(v.c, v.z, { animate: false }), 0); }
  }
  function baseOp(o) { if (!base) return; base.style.setProperty("--mb-base", o); }
  function estiloUF(f) {
    const u = f.properties.uf;
    if (M.nivel === "BR") { const n = nums(doUF(u)); if (!n.map) return { fillColor: "#E6EAF1", fillOpacity: 0.9, color: "#fff", weight: 1.2 }; if (n.map < POUCAS) return { fillColor: "#D5E0F5", fillOpacity: 0.95, color: "#fff", weight: 1.2 }; return { fillColor: verde(0.18 + 0.82 * (n.tent / n.map)), fillOpacity: 0.95, color: "#fff", weight: 1.2 }; }
    if (u === M.uf) return { fillOpacity: 0, color: "#0A1847", weight: 2.2 };
    return { fillColor: "#F2F4F8", fillOpacity: 0.86, color: "#D6DCE7", weight: 1 };
  }
  function estiloMun(f) {
    const cod = String(f.properties.c);
    if (M.nivel === "CID") return cod === String(M.cid) ? { fillOpacity: 0, color: "#0A1847", weight: 2.6 } : { fillColor: "#F2F4F8", fillOpacity: 0.7, color: "#D6DCE7", weight: 0.8 };
    const n = nums(daCid(M.uf, cod));
    return n.map ? { fillColor: verde(0.18 + 0.82 * (n.tent / n.map)), fillOpacity: 0.95, color: "#fff", weight: 1.1 } : { fillColor: "#fff", fillOpacity: 0.55, color: "#CBD3E1", weight: 0.6 };
  }
  async function irUF(uf, sem) {
    M.nivel = "UF"; M.uf = uf; M.cid = null; M.foco = null; M.selecao.clear();
    camPin.clearLayers(); camUF.setStyle(estiloUF); baseOp(0.35); interfaceTerr();
    let b = null; camUF.eachLayer((l) => { if (l.feature.properties.uf === uf) b = l.getBounds(); });
    if (b) sem ? mapa.fitBounds(b, { padding: [24, 24] }) : mapa.flyToBounds(b, { padding: [24, 24], duration: reduz() ? 0 : 1.1 });
    const g = await geoMun(uf); if (M.uf !== uf || !mapa) return;
    if (camMun) { mapa.removeLayer(camMun); camMun = null; }
    if (g) camMun = L.geoJSON(g, {
      style: estiloMun,
      onEachFeature: (f, l) => {
        const cod = String(f.properties.c);
        l.on("click", () => { if (M.nivel === "CID" && cod === String(M.cid)) return; if (nums(daCid(M.uf, cod)).map) irCid(cod); else A.toast(`${f.properties.n} ainda não tem administradoras mapeadas com canal de contato.`); });
        l.on("mouseover", () => { if (M.nivel === "UF") l.setStyle({ weight: 2.2, color: "#0A1847" }); });
        l.on("mouseout", () => camMun && camMun.resetStyle(l));
        l.bindTooltip(() => { const n = nums(daCid(M.uf, cod)); return `<b>${A.esc(f.properties.n)}</b> · ${n.map ? `${A.fmtN(n.map)} mapeadas · ${pct(n.tent, n.map)}% cobertura` : "não mapeada"}`; }, { sticky: true, className: "mb-tip", direction: "top", offset: [0, -8] });
      },
    }).addTo(mapa);
    camUF.bringToBack(); rotulos(); lado();
  }
  function rotulos() {
    camRot.clearLayers(); if (M.nivel !== "UF" || !camMun) return;
    const itens = []; camMun.eachLayer((l) => { const cod = String(l.feature.properties.c), n = nums(daCid(M.uf, cod)); if (n.map) itens.push({ nome: l.feature.properties.n, n, ll: l.getBounds().getCenter() }); });
    itens.sort((a, b) => b.n.map - a.n.map); const postos = [];
    itens.forEach((it) => {
      const p = mapa.latLngToContainerPoint(it.ll), w = it.nome.length * 7 + 34;
      if (postos.some((q) => Math.abs(q.x - p.x) < (q.w + w) / 2 + 4 && Math.abs(q.y - p.y) < 26)) return; postos.push({ x: p.x, y: p.y, w });
      L.tooltip({ permanent: true, direction: "center", className: "mb-rot", interactive: false }).setLatLng(it.ll).setContent(`${A.esc(it.nome)} <small>${A.fmtN(it.n.map)}</small>`).addTo(camRot);
    });
  }
  async function irCid(cod, sem) {
    if (!camMun || M.uf == null) { await geoMun(M.uf); }
    if (!camMun) { await irUF(M.uf, true); }
    M.nivel = "CID"; M.cid = String(cod); M.foco = null; M.selecao.clear(); M.filtro = { st: "todas", a: false, sl: false };
    camMun.setStyle(estiloMun); camRot.clearLayers(); baseOp(1);
    let b = null; camMun.eachLayer((l) => { if (String(l.feature.properties.c) === M.cid) b = l.getBounds(); });
    const lista = daCid(M.uf, M.cid).filter((x) => x.geo && x.nivel);
    if (lista.length) { const pb = L.latLngBounds(lista.map((x) => [x.r.lat, x.r.lon])); b = b ? (b.contains(pb) ? pb.pad(0.15) : b) : pb.pad(0.15); }
    pins(); interfaceTerr();
    if (b) sem ? mapa.fitBounds(b, { padding: [24, 24] }) : mapa.flyToBounds(b, { padding: [24, 24], duration: reduz() ? 0 : 1.2 });
    A.socios(daCid(M.uf, M.cid).map((x) => x.r.cnpj_basico)).then(() => { if (M.nivel === "CID" && !$(".mb-det")) lado(); });
  }
  function irBR() {
    M.nivel = "BR"; M.uf = null; M.cid = null; M.foco = null; M.selecao.clear();
    if (camMun) { mapa.removeLayer(camMun); camMun = null; } camRot.clearLayers(); camPin.clearLayers();
    camUF.setStyle(estiloUF); baseOp(0.3); mapa.flyToBounds(camUF.getBounds(), { padding: [16, 16], duration: reduz() ? 0 : 1 }); interfaceTerr();
  }
  function iconePin(x) {
    const cls = `mb-pin ${x.g}${x.nivel === "A" ? " a" : ""}${x.aprox ? " aprox" : ""}${M.selecao.has(x.id) ? " sel" : ""}${M.foco === x.id ? " foco" : ""}`, s = x.nivel === "A" ? 22 : 16;
    return L.divIcon({ html: `<span class="${cls}"></span>`, className: "", iconSize: [s, s], iconAnchor: [s / 2, s / 2] });
  }
  function iconeGrupo(cl) {
    const ms = cl.getAllChildMarkers(), n = ms.length, s = n < 10 ? 36 : n < 40 ? 42 : 50; let f = 0, t = 0;
    ms.forEach((m) => { if (m.options.g === "falei") f++; else if (m.options.g === "tentei") t++; });
    const a = (f / n) * 100, b = ((f + t) / n) * 100;
    return L.divIcon({ html: `<div class="mb-clu" style="width:${s}px;height:${s}px;background:conic-gradient(${COR.falei} 0 ${a}%,${COR.tentei} ${a}% ${b}%,#D3D8E2 ${b}% 100%)"><em>${n}</em></div>`, className: "", iconSize: [s, s] });
  }
  const marcadores = new Map();
  function pins() {
    camPin.clearLayers(); marcadores.clear(); if (M.nivel !== "CID") return;
    daCid(M.uf, M.cid).filter((x) => x.geo && passa(x)).forEach((x) => {
      const m = L.marker([x.r.lat, x.r.lon], { icon: iconePin(x), riseOnHover: true, title: A.nomeEmp(x.r), g: x.g });
      m.on("click", () => detalhe(x)); m.on("mouseover", () => marcaLista(x.id, true)); m.on("mouseout", () => marcaLista(x.id, false));
      marcadores.set(x.id, m); camPin.addLayer(m);
    });
  }
  function reIcone(id) { const x = (M.rows || []).find((y) => y.id === id), m = marcadores.get(id); if (x && m) m.setIcon(iconePin(x)); }

  // interface do território
  function interfaceTerr() { trilha(); filtros(); legenda(); lado(); barraSel(); }
  function ufNome(uf) { return A.ufNome(uf); }
  function trilha() {
    const t = $("#mb-trilha"); if (!t) return;
    const nomeCid = M.cid ? (porCid(M.uf).get(M.cid) || {}).nome || "" : "";
    const p = [`<button type="button" class="${M.nivel === "BR" ? "atual" : ""}" data-n="BR">Brasil</button>`];
    if (M.uf) p.push(`<span class="sep">›</span><button type="button" class="${M.nivel === "UF" ? "atual" : ""}" data-n="UF">${A.esc(ufNome(M.uf))}</button>`);
    if (M.cid) p.push(`<span class="sep">›</span><button type="button" class="atual">${A.esc(nomeCid)}</button>`);
    t.innerHTML = p.join(""); t.querySelectorAll("button[data-n]").forEach((b) => (b.onclick = () => (b.dataset.n === "BR" ? irBR() : irUF(M.uf))));
  }
  function filtros() {
    const el = $("#mb-filtros"); if (!el) return; if (M.nivel !== "CID") { el.innerHTML = ""; return; }
    const ch = (v, t) => `<button type="button" class="mb-ch${M.filtro.st === v ? " on" : ""}" data-st="${v}">${t}</button>`;
    el.innerHTML = ch("todas", "Todas") + ch("nunca", "Nunca tentei") + ch("tentei", "Tentei") + ch("falei", "Já falei") +
      `<button type="button" class="mb-ch${M.filtro.a ? " on" : ""}" data-t="a">Só nível A</button><button type="button" class="mb-ch${M.filtro.sl ? " on" : ""}" data-t="sl">Usa Superlógica</button>` +
      `<button type="button" class="mb-ch mb-area${M.area ? " on" : ""}" data-area="1"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 3"/></svg>Selecionar área</button>`;
    el.querySelectorAll("[data-st]").forEach((b) => (b.onclick = () => { M.filtro.st = b.dataset.st; refiltrar(); }));
    el.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => { M.filtro[b.dataset.t] = !M.filtro[b.dataset.t]; refiltrar(); }));
    el.querySelector("[data-area]").onclick = () => modoArea(!M.area);
  }
  function refiltrar() { pins(); filtros(); lado(); }
  function legenda() {
    const el = $("#mb-leg"); if (!el) return;
    if (M.nivel === "CID") el.innerHTML = `<span><i class="rd" style="background:${COR.nunca}"></i>Nunca tentei</span><span><i class="rd" style="background:${COR.tentei}"></i>Tentei</span><span><i class="rd" style="background:${COR.falei}"></i>Já falei</span><span><i class="rd anel"></i>Nível A</span><span><i class="rd tracej"></i>Local aproximado</span>`;
    else el.innerHTML = `<span>Cobertura</span><span>0% <i class="esc"></i> 100%</span>${M.nivel === "BR" ? `<span><i style="background:#D5E0F5"></i>Menos de ${POUCAS} mapeadas</span>` : ""}<span><i style="background:${M.nivel === "BR" ? "#E6EAF1" : "#fff"};border:1px solid #CBD3E1"></i>${M.nivel === "BR" ? "Não mapeado" : "Não mapeada"}</span>`;
  }
  function miniBalanca(n) {
    const falta = n.map - n.falei, ang = n.map ? 12 * Math.tanh((3 * (falta - n.falei)) / n.map) : 0, dy = Math.sin((ang * Math.PI) / 180) * 46;
    const virou = n.falei > n.map / 2, precisa = Math.floor(n.map / 2) + 1 - n.falei;
    return `<div class="mb-mini"><svg viewBox="0 0 128 84" aria-hidden="true">
      <rect x="54" y="76" width="20" height="5" rx="2" fill="#16306F"/><path d="M62 76 63 20h2l1 56z" fill="#16306F"/>
      <g class="mb-mv" style="transform-origin:64px 20px;transform:rotate(${ang}deg)"><rect x="16" y="18" width="96" height="4" rx="2" fill="#16306F"/><circle cx="64" cy="20" r="4.5" fill="#16306F"/><circle cx="64" cy="20" r="1.8" fill="#39B3F0"/></g>
      <g class="mb-mv" style="transform:translateY(${-dy}px)"><path d="M18 22 6 48M18 22l12 26" stroke="#16306F" stroke-width="1" stroke-dasharray="1 2.4"/><path d="M2 48h32c-1 6-8 9-16 9S3 54 2 48z" fill="${COR.falei}"/><text x="18" y="44" text-anchor="middle" fill="#1E7A46">${A.fmtN(n.falei)}</text></g>
      <g class="mb-mv" style="transform:translateY(${dy}px)"><path d="M110 22 98 48M110 22l12 26" stroke="#16306F" stroke-width="1" stroke-dasharray="1 2.4"/><path d="M94 48h32c-1 6-8 9-16 9s-15-3-16-9z" fill="#AEB6C4"/><text x="110" y="44" text-anchor="middle" fill="#5B6475">${A.fmtN(falta)}</text></g></svg>
      <p class="mb-frase${virou ? " virou" : ""}">${!n.map ? "Ainda não mapeado." : virou ? "<b>A balança virou:</b> você já falou com mais da metade." : `Faltam <b>${A.fmtN(precisa)} conversa${precisa > 1 ? "s" : ""}</b> para a balança virar para o seu lado.`}</p>
      <div class="mb-nums"><div><span>Cobertura</span><b>${pct(n.tent, n.map)}%</b></div><div><span>Alcance</span><b>${pct(n.falei, n.map)}%</b></div><div><span>Mapeadas</span><b>${A.fmtN(n.map)}</b></div></div></div>`;
  }
  const barra = (n) => `<span class="mb-barra"><i style="width:${(n.falei / (n.map || 1)) * 100}%;background:${COR.falei}"></i><i style="width:${(n.tentei / (n.map || 1)) * 100}%;background:${COR.tentei}"></i></span>`;
  function lado() {
    const el = $("#mb-lado"); if (!el) return;
    if (M.nivel === "BR") {
      const m = porUF(), todos = nums(M.rows), ufs = [...m.entries()].map(([u, l]) => ({ u, n: nums(l) })).filter((x) => x.n.map).sort((a, b) => b.n.map - a.n.map);
      el.innerHTML = `<div class="mb-lado-topo"><span class="k">Território</span><h3>Brasil</h3>${miniBalanca(todos)}</div>
        <div class="mb-lado-cab"><b>Estados com mapeamento</b><span>${ufs.length} de 27</span></div>
        <div class="mb-lista">${ufs.map(({ u, n }) => `<button type="button" class="mb-li" data-uf="${u}"><span><b>${A.esc(ufNome(u))}</b><small>${A.fmtN(n.map)} mapeadas · ${pct(n.tent, n.map)}% cobertura</small></span><span class="mb-num"><b>${A.fmtN(n.falei)}</b> falei</span>${barra(n)}</button>`).join("")}
        <p class="mb-vazio">${todos.sem ? `${A.fmtN(todos.sem)} administradoras sem nenhum canal de contato ficam fora da conta. ` : ""}Clique em qualquer estado no mapa para ir até ele.</p>${comoNivel()}</div>`;
      el.querySelectorAll("[data-uf]").forEach((b) => (b.onclick = () => irUF(b.dataset.uf)));
      ligarComo(el); return;
    }
    if (M.nivel === "UF") {
      const cs = [...porCid(M.uf).values()].map((c) => ({ ...c, n: nums(c.l) })).filter((c) => c.n.map).sort((a, b) => b.n.nunca - a.n.nunca || b.n.map - a.n.map);
      const n = nums(doUF(M.uf));
      el.innerHTML = `<div class="mb-lado-topo"><span class="k">Estado</span><h3>${A.esc(ufNome(M.uf))}</h3>${miniBalanca(n)}</div>
        <div class="mb-lado-cab"><b>Cidades mapeadas</b><span>mais por ligar primeiro</span></div>
        <div class="mb-lista">${cs.length ? cs.map((c) => `<button type="button" class="mb-li" data-c="${A.esc(c.cod)}"><span><b>${A.esc(c.nome)}</b><small>${A.fmtN(c.n.nunca)} nunca tentei · ${A.fmtN(c.n.map)} mapeadas</small></span><span class="mb-num"><b>${pct(c.n.tent, c.n.map)}%</b></span>${barra(c.n)}</button>`).join("") : ""}
        <p class="mb-vazio">${n.map ? "As cidades em branco no mapa ainda não têm administradoras mapeadas." : "Este estado ainda não foi mapeado."}${n.sem ? ` ${A.fmtN(n.sem)} sem canal de contato ficam fora da conta.` : ""}</p></div>`;
      el.querySelectorAll("[data-c]").forEach((b) => (b.onclick = () => irCid(b.dataset.c))); return;
    }
    const todas = daCid(M.uf, M.cid), n = nums(todas), vis = visiveis(), semGeo = todas.filter((x) => passa(x) && !x.geo), sem = todas.filter((x) => !x.nivel);
    const nomeCid = (porCid(M.uf).get(M.cid) || {}).nome || "";
    el.innerHTML = `<div class="mb-lado-topo"><span class="k">${A.esc(ufNome(M.uf))}</span><h3>${A.esc(nomeCid)}</h3>${miniBalanca(n)}</div>
      <div class="mb-lado-cab"><b>Na tela, por prioridade</b><span>${A.fmtN(vis.length)} de ${A.fmtN(todas.filter(passa).length)}</span></div>
      <div class="mb-lista" id="mb-lista">${vis.length ? vis.slice(0, 150).map(itemAdm).join("") : '<p class="mb-vazio">Nenhuma administradora nesta parte do mapa. Afaste o zoom ou mude o filtro.</p>'}
      ${semGeo.length ? `<details class="mb-extra"><summary>Sem localização no mapa · ${A.fmtN(semGeo.length)}</summary>${semGeo.sort((a, b) => b.score - a.score).slice(0, 150).map(itemAdm).join("")}</details>` : ""}
      ${sem.length ? `<details class="mb-extra"><summary>Sem canal de contato · ${A.fmtN(sem.length)} <small>fora da conta</small></summary>${sem.slice(0, 150).map(itemAdm).join("")}</details>` : ""}</div>`;
    el.querySelectorAll(".mb-adm").forEach((d) => {
      const x = (M.rows || []).find((y) => y.id === d.dataset.id); if (!x) return;
      d.onclick = () => detalhe(x); d.onkeydown = (e) => { if (e.key === "Enter") detalhe(x); };
      d.onmouseenter = () => acende(x.id, true); d.onmouseleave = () => acende(x.id, false);
    });
  }
  function comoNivel() {
    return `<details class="mb-como"><summary>Como a prioridade é calculada</summary><p><b>Nível A:</b> site próprio, telefone e WhatsApp ou e-mail. <b>Nível B:</b> dois canais de contato. <b>Nível C:</b> um canal. Sem nenhum canal, a administradora fica fora da conta.</p><p>Na cidade, a lista vem em ordem de prioridade: nível, se você ainda não tentou, se usa um sistema concorrente (Superlógica pesa mais) e quão completos estão os dados. O nível é provisório: melhora quando os lotes novos trouxerem os dados do Google.</p></details>`;
  }
  function ligarComo() { /* details nativo */ }
  function porque(x) {
    const s = x.sis ? `<span class="${/superl/i.test(x.sis) ? "s" : ""}">${A.esc(x.sis)}</span>` : "";
    return `<span class="mb-por">${x.nivel ? `<span class="${x.nivel === "A" ? "a" : ""}">Nível ${x.nivel}</span>` : "<span>Sem canal</span>"}${s}<span>${A.esc(ROT[x.status] || "Nunca tentei")}</span>${x.aprox ? "<span>Local aproximado</span>" : ""}</span>`;
  }
  function itemAdm(x) {
    const soc = A.sociosDe(x.r.cnpj_basico)[0];
    return `<div class="mb-li mb-adm${M.selecao.has(x.id) ? " sel" : ""}" data-id="${A.esc(x.id)}" tabindex="0"><span class="mb-dot" style="background:${COR[x.g]}"></span><span><b>${A.esc(A.nomeEmp(x.r))}</b><small>${A.esc([x.r.bairro ? A.titulo(x.r.bairro) : "", soc ? A.titulo(soc.nome) : ""].filter(Boolean).join(" · "))}</small></span><span></span>${porque(x)}</div>`;
  }
  function visiveis() { if (!mapa) return []; const b = mapa.getBounds(); return daCid(M.uf, M.cid).filter((x) => x.geo && passa(x) && b.contains([x.r.lat, x.r.lon])).sort((a, b2) => b2.score - a.score); }
  function acende(id, on) { const m = marcadores.get(id); const el = m && m.getElement && m.getElement(); const p = el && el.querySelector(".mb-pin"); if (p) p.classList.toggle("marca", on); }
  function marcaLista(id, on) { const d = raiz.querySelector(`.mb-adm[data-id="${CSS.escape(id)}"]`); if (d) { d.classList.toggle("marca", on); if (on) d.scrollIntoView({ block: "nearest" }); } }
  function detalhe(x) {
    const ant = M.foco; M.foco = x.id; if (ant) reIcone(ant); reIcone(x.id);
    const m = marcadores.get(x.id); if (m && camPin.zoomToShowLayer) camPin.zoomToShowLayer(m, () => {});
    const el = $("#mb-lado"); if (!el) return; const r = x.r;
    const soc = A.sociosDe(r.cnpj_basico).map((s) => A.titulo(s.nome)).slice(0, 3).join(", ");
    const cn = [x.c.site && "Site", x.c.tel && "Telefone", x.c.wpp && "WhatsApp", x.c.mail && "E-mail"].filter(Boolean).join(", ") || "Nenhum";
    const end = [r.logradouro, r.numero].filter(Boolean).join(", ");
    const nomeCid = (porCid(M.uf).get(M.cid) || {}).nome || "";
    el.innerHTML = `<div class="mb-det"><button type="button" class="mb-volta">&larr; ${A.esc(nomeCid)}</button>
      <h4>${A.esc(A.nomeEmp(r))}</h4><p class="mb-sub">${A.esc([end ? A.titulo(end) : "", r.bairro ? A.titulo(r.bairro) : ""].filter(Boolean).join(" · "))}</p>${porque(x)}
      <div class="mb-lin"><span>Sócios</span><span>${A.esc(soc || "Não informado")}</span></div>
      <div class="mb-lin"><span>Telefone</span><span>${A.esc([r.telefone1, r.telefone2].filter(Boolean).join(" · ") || "Não informado")}</span></div>
      <div class="mb-lin"><span>Canais</span><span>${A.esc(cn)}</span></div>
      <div class="mb-lin"><span>Sistema</span><span>${A.esc(x.sis || "Não identificado")}</span></div>
      <div class="mb-lin"><span>Situação</span><span>${A.esc(x.txt || ROT[x.status])}</span></div>
      <div class="mb-bts"><button type="button" class="btn btn-primario" data-mb="ficha">Abrir ficha</button></div></div>`;
    el.querySelector(".mb-volta").onclick = () => { const f = M.foco; M.foco = null; reIcone(f); lado(); };
    el.querySelector('[data-mb="ficha"]').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; try { await A.abrirFicha(r); } finally { b.disabled = false; } };
  }
  // selecionar uma área do mapa
  let ini = null, ret = null;
  function modoArea(on) { M.area = on; const d = $("#mb-dica"); if (d) d.classList.toggle("on", on); if (!mapa) return; mapa.getContainer().style.cursor = on ? "crosshair" : ""; on ? mapa.dragging.disable() : mapa.dragging.enable(); filtros(); }
  function ligarArea() {
    const fim = () => {
      if (!ret) return; const b = ret.getBounds(); mapa.removeLayer(ret); ret = null; ini = null;
      daCid(M.uf, M.cid).filter((x) => x.geo && passa(x)).forEach((x) => { if (b.contains([x.r.lat, x.r.lon])) M.selecao.add(x.id); });
      modoArea(false); pins(); lado(); barraSel();
    };
    mapa.on("mousedown", (e) => { if (!M.area || ret) return; ini = e.latlng; ret = L.rectangle([ini, ini], { color: "#E0A100", weight: 2, fillOpacity: 0.1, dashArray: "5 5" }).addTo(mapa); });
    mapa.on("mousemove", (e) => { if (ret && ini) ret.setBounds([ini, e.latlng]); });
    mapa.on("mouseup", fim);
  }
  function barraSel() {
    const el = $("#mb-sel"); if (!el) return;
    if (!M.selecao.size || M.nivel !== "CID") { el.classList.remove("on"); el.innerHTML = ""; return; }
    const n = M.selecao.size;
    el.innerHTML = `<span><b>${A.fmtN(n)}</b> selecionada${n > 1 ? "s" : ""}</span><button type="button" class="pri" data-s="excel">Exportar Excel</button><button type="button" data-s="limpa">Limpar</button>`;
    el.classList.add("on");
    el.querySelector('[data-s="excel"]').onclick = () => { const l = (M.rows || []).filter((x) => M.selecao.has(x.id)).sort((a, b) => b.score - a.score).map((x) => x.r); A.exportar(l, `Mapeamento Brasil ${(porCid(M.uf).get(M.cid) || {}).nome || ""} (área)`); };
    el.querySelector('[data-s="limpa"]').onclick = () => { M.selecao.clear(); pins(); lado(); barraSel(); };
  }
  // chegaram dados novos (registro de contato etc.): só repinta
  function atualizarDados() {
    if (M.aba === "bal") { balAtualiza(); return; }
    if (!mapa) return;
    camUF && camUF.setStyle(estiloUF); camMun && camMun.setStyle(estiloMun);
    if (M.nivel === "UF") rotulos(); if (M.nivel === "CID") pins();
    if (!$(".mb-det")) lado();
  }

  /* --------------------------------------------------------------- balança */
  function balHtml() {
    return `<section class="mb-bal"><div class="cartao mb-bal-info" id="mb-bal-info"></div>
      <div class="cartao mb-palco"><p class="mb-dica2">Cada peso é ${M.bal.modo === "BR" ? "um estado" : "uma cidade"}. Clique num peso para ver as administradoras.</p>
        <div class="mb-fig"><div class="mb-balao" id="mb-balao" role="status" aria-live="polite"><span class="ok" aria-hidden="true"></span><span id="mb-balao-tx"></span></div>
        <svg class="mb-svg" id="mb-svg" viewBox="0 30 560 450" aria-label="Balança: já falei contra falta falar">
          <defs><linearGradient id="mbMet" x2="0" y2="1"><stop offset="0" stop-color="#2D4A8F"/><stop offset=".5" stop-color="#16306F"/><stop offset="1" stop-color="#0A1847"/></linearGradient>
          <linearGradient id="mbCol"><stop offset="0" stop-color="#0A1847"/><stop offset=".4" stop-color="#3B5BA6"/><stop offset=".65" stop-color="#16306F"/><stop offset="1" stop-color="#0A1847"/></linearGradient>
          <linearGradient id="mbPrato" x2="0" y2="1"><stop offset="0" stop-color="#5C7CC4"/><stop offset=".5" stop-color="#22408A"/><stop offset="1" stop-color="#0E1F55"/></linearGradient>
          <linearGradient id="mbVerde" x2="0" y2="1"><stop offset="0" stop-color="#2DB36C"/><stop offset=".5" stop-color="#1E9E5A"/><stop offset="1" stop-color="#16784A"/></linearGradient>
          <linearGradient id="mbCinza" x2="0" y2="1"><stop offset="0" stop-color="#C6CEDC"/><stop offset="1" stop-color="#A7B1C4"/></linearGradient>
          <linearGradient id="mbAmar" x2="0" y2="1"><stop offset="0" stop-color="#F4C64A"/><stop offset="1" stop-color="#E0A100"/></linearGradient>
          <radialGradient id="mbSomb"><stop offset="0" stop-color="#0A1847" stop-opacity=".28"/><stop offset="1" stop-color="#0A1847" stop-opacity="0"/></radialGradient></defs>
          <circle cx="280" cy="240" r="200" fill="#F7F9FC"/><circle cx="280" cy="240" r="212" fill="none" stroke="#E2E7F0"/><path d="M24 461H536" stroke="#E2E7F0"/>
          <ellipse cx="280" cy="461" rx="118" ry="9" fill="url(#mbSomb)"/><ellipse id="mb-sh0" cx="103" cy="461" rx="64" ry="7" fill="url(#mbSomb)"/><ellipse id="mb-sh1" cx="457" cy="461" rx="80" ry="8" fill="url(#mbSomb)"/>
          <rect x="200" y="443" width="160" height="17" rx="5" fill="url(#mbMet)"/><rect x="222" y="431" width="116" height="14" rx="4" fill="url(#mbMet)"/>
          <path d="M271 432 274.5 142h11L289 432z" fill="url(#mbCol)"/><rect x="267" y="300" width="26" height="9" rx="3" fill="url(#mbMet)"/>
          <path d="M280 130 238.6 68.7A74 74 0 0 1 321.4 68.7z" fill="#fff" stroke="#16306F" stroke-width="1.2"/>
          <path d="M250.4 74.4 247.1 68.2M256.4 77 251.5 66.1M258.5 70.8 256.1 64.2M262.6 69.4 260.7 62.7M267.9 73.3 265.4 61.5M271.2 67.6 270.3 60.7M275.6 67.2 275.1 60.2M280 72V60M284.4 67.2 284.9 60.2M288.8 67.6 289.7 60.7M292.1 73.3 294.6 61.5M297.4 69.4 299.3 62.7M301.5 70.8 303.9 64.2M303.6 77 308.5 66.1M309.6 74.4 312.9 68.2" stroke="#16306F" stroke-width="1.2" fill="none" stroke-linecap="round"/>
          <text class="dl" x="234" y="94" text-anchor="end">JÁ FALEI</text><text class="dl" x="326" y="94">FALTA</text>
          <g id="mb-braco"><path d="M280 130V66" stroke="#39B3F0" stroke-width="2" stroke-linecap="round"/><path d="M280 56l4 9-4 3-4-3z" fill="#39B3F0"/>
            <path d="M92 126.5 280 120.5 468 126.5V133.5L280 139.5 92 133.5z" fill="url(#mbMet)"/><circle cx="94" cy="130" r="6.5" fill="url(#mbMet)"/><circle cx="466" cy="130" r="6.5" fill="url(#mbMet)"/><circle cx="280" cy="130" r="14" fill="url(#mbMet)"/><circle cx="280" cy="130" r="5" fill="#39B3F0"/></g>
          <g id="mb-prato0"></g><g id="mb-prato1"></g></svg></div>
        <div class="mb-bal-leg"><span><i style="background:${COR.falei}"></i>Já falei</span><span><i style="background:#AEB6C4"></i>Nunca tentei</span><span><i style="background:${COR.tentei}"></i>Tentei, não falei</span></div></div>
      <div class="cartao mb-bal-lista" id="mb-bal-lista"></div></section>`;
  }
  const B = { TH: 0, TV: 0, PH: [0, 0], PV: [0, 0], YO: [0, 0], YV: [0, 0], pesos: [], raf: 0, last: 0, clock: 0, total: 1, H: [{}, {}], pratos: null };
  const CX = 280, CY = 130, ARM = 180, RIM = 204, WW = 158, WH = 27, MAXA = 13;
  const mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const r2 = (v) => Math.round(v * 100) / 100;
  function balMontar() {
    B.pratos = [0, 1].map((s) => {
      const g = $("#mb-prato" + s);
      mk("circle", { cy: 4, r: 4.5, fill: "none", stroke: "#16306F", "stroke-width": 2 }, g);
      mk("path", { d: "M0 10V32M-85 38V204M85 38V204", fill: "none", stroke: "#16306F", "stroke-width": 2.2, "stroke-dasharray": ".1 4.2", "stroke-linecap": "round" }, g);
      mk("rect", { x: -90, y: 31, width: 180, height: 7, rx: 3.5, fill: "url(#mbMet)" }, g);
      const pilha = mk("g", {}, g);
      mk("path", { d: "M-100 206H100C96 224 62 236 0 236S-96 224-100 206z", fill: "url(#mbPrato)" }, g);
      mk("rect", { x: -103, y: 202, width: 206, height: 6, rx: 3, fill: "url(#mbMet)" }, g);
      mk("text", { class: "rotp", y: 262, fill: s ? "#5B6475" : "#1E7A46" }, g).textContent = s ? "FALTA FALAR" : "JÁ FALEI";
      g.addEventListener("click", (e) => { if (!e.target.closest(".peso")) empurra(s); });
      return { g, pilha };
    });
    B.TH = 0; B.TV = 0; B.PH = [0, 0]; B.PV = [0, 0]; B.YO = [0, 0]; B.YV = [0, 0]; B.pesos = []; cancelAnimationFrame(B.raf); B.raf = 0;
    balPesos(true);
  }
  function grupos() {
    if (M.bal.modo === "BR") return [...porUF().entries()].map(([u, l]) => ({ id: u, nome: u, longo: ufNome(u), n: nums(l) })).filter((x) => x.n.map);
    return [...porCid(M.bal.modo).values()].map((c) => ({ id: c.cod, nome: c.nome.length > 15 ? c.nome.slice(0, 14) + "…" : c.nome, longo: c.nome, n: nums(c.l) })).filter((x) => x.n.map);
  }
  function topo4(l, campo) {
    const s = l.filter((x) => x.v(campo) > 0).sort((a, b) => b.v(campo) - a.v(campo)); if (s.length <= 4) return s;
    const resto = s.slice(3), o = { id: "_outras", nome: M.bal.modo === "BR" ? "Outros" : "Outras", longo: M.bal.modo === "BR" ? "Outros estados" : "Outras cidades", outras: resto, n: { falei: 0, falta: 0, tentei: 0, map: 0 } };
    resto.forEach((x) => { o.n.falei += x.n.falei; o.n.falta += x.n.falta; o.n.tentei += x.n.tentei; o.n.map += x.n.map; }); o.v = (k) => o.n[k];
    return s.slice(0, 3).concat(o);
  }
  function balInfo(F, R, T) {
    const el = $("#mb-bal-info"); if (!el) return;
    const ops = ["BR"].concat([...porUF().entries()].filter(([, l]) => nums(l).map).sort((a, b) => nums(b[1]).map - nums(a[1]).map).map(([u]) => u));
    const nome = M.bal.modo === "BR" ? "Brasil" : ufNome(M.bal.modo), tot = F + R, precisa = Math.floor(tot / 2) + 1 - F, virou = F > tot / 2;
    el.innerHTML = `<span class="k">Ver a balança de</span><div class="mb-esc">${ops.map((u) => `<button type="button" class="${u === M.bal.modo ? "on" : ""}" data-u="${u}">${u === "BR" ? "Brasil" : A.esc(ufNome(u))}</button>`).join("")}</div>
      <h3>${A.esc(nome)}</h3><div class="mb-pct"><b>${pct(F, tot)}%</b><span>já falei</span></div>
      <div class="mb-bl"><i style="background:${COR.falei}"></i><span>Já falei</span><b>${A.fmtN(F)}</b></div>
      <div class="mb-bl"><i style="background:#AEB6C4"></i><span>Falta falar<small>${A.fmtN(T)} tentei, não falei · ${A.fmtN(R - T)} nunca tentei</small></span><b>${A.fmtN(R)}</b></div>
      <p class="mb-meta${virou ? " virou" : ""}">${!tot ? "Ainda não há administradoras mapeadas aqui." : virou ? `<b>A balança virou.</b> Você já falou com mais da metade${M.bal.modo === "BR" ? " do que foi mapeado" : ` de ${A.esc(nome)}`}.` : `Faltam <b>${A.fmtN(precisa)} conversa${precisa > 1 ? "s" : ""}</b> para a balança virar para o seu lado.`}</p>`;
    el.querySelectorAll("[data-u]").forEach((b) => (b.onclick = () => { const u = b.dataset.u; M.bal.modo = u; M.bal.sel = null; balPesos(true); if (u !== "BR" && !M.geoMun.has(u)) geoMun(u).then(() => { if (M.bal.modo === u) balPesos(false); }); }));
    return { virou, precisa, nome, tot };
  }
  function balPesos(cair) {
    if (!B.pratos) return;
    B.pesos.forEach((p) => p.g.remove()); B.pesos = []; B.clock = 0;
    const gs = grupos(); gs.forEach((x) => { x.n.falta = x.n.map - x.n.falei; x.v = (k) => x.n[k]; });
    let F = 0, R = 0, T = 0; gs.forEach((x) => { F += x.n.falei; R += x.n.falta; T += x.n.tentei; }); B.total = Math.max(1, F + R);
    const info = balInfo(F, R, T);
    [[topo4(gs, "falei"), 0], [topo4(gs, "falta"), 1]].forEach(([lista, lado]) => lista.forEach((x, i) => {
      const v = lado ? x.n.falta : x.n.falei;
      const g = mk("g", { class: "peso", tabindex: 0, role: "button", "aria-label": `${x.longo}: ${v} ${lado ? "falta falar" : "já falei"}` }, B.pratos[lado].pilha);
      mk("rect", { class: "pb", x: -WW / 2, width: WW, height: WH, rx: 5, fill: lado ? "url(#mbCinza)" : "url(#mbVerde)", stroke: "rgba(10,24,71,.18)", "stroke-width": 0.8 }, g);
      if (lado && x.n.tentei > 0) {
        const cp = mk("clipPath", { id: "mbcp" + Math.random().toString(36).slice(2, 8) }, g); mk("rect", { x: -WW / 2, width: WW, height: WH, rx: 5 }, cp);
        mk("rect", { x: -WW / 2, width: Math.max(8, (WW * x.n.tentei) / x.n.falta), height: WH, fill: "url(#mbAmar)", "clip-path": `url(#${cp.id})` }, g);
      }
      mk("rect", { x: 6 - WW / 2, y: 2.5, width: WW - 12, height: 1.6, rx: 0.8, fill: "rgba(255,255,255,.35)" }, g);
      mk("text", { class: "pt " + (lado ? "es" : "cl"), y: WH / 2 + 4.6 }, g).textContent = `${x.nome} · ${A.fmtN(v)}`;
      const p = { g, x, lado, v, i, y: RIM - (i + 1) * WH, dy: cair ? -170 - i * 30 : 0, vy: 0, on: !cair, op: cair ? 0 : 1, jx: Math.random() * 8 - 4, em: cair ? 0.15 + i * 0.22 + lado * 0.11 : 0 };
      g.addEventListener("click", (e) => { e.stopPropagation(); escolhePeso(p); });
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); escolhePeso(p); } });
      B.pesos.push(p);
    }));
    balLista(null);
    clearTimeout(B.falaT); $("#mb-balao")?.classList.remove("on");
    if (info && info.tot) B.falaT = setTimeout(() => fala(info.virou ? `Virou! Você já falou com mais da metade ${M.bal.modo === "BR" ? "do que foi mapeado" : "de " + info.nome}.` : `Faltam ${A.fmtN(info.precisa)} conversa${info.precisa > 1 ? "s" : ""} ${M.bal.modo === "BR" ? "no Brasil" : "em " + info.nome} para virar a balança.`, info.virou), reduz() ? 100 : 1500);
    liga();
  }
  function balAtualiza() { if ($("#mb-svg")) balPesos(false); }
  function fala(t, verde) { const b = $("#mb-balao"); if (!b) return; $("#mb-balao-tx").textContent = t; b.classList.toggle("verde", !!verde); b.classList.add("on"); clearTimeout(B.falaT2); B.falaT2 = setTimeout(() => b.classList.remove("on"), 5200); }
  function geo() { const a = (B.TH * Math.PI) / 180, c = Math.cos(a) * ARM, s = Math.sin(a) * ARM; B.H[0].x = CX - c; B.H[0].y = CY - s + B.YO[0]; B.H[1].x = CX + c; B.H[1].y = CY + s + B.YO[1]; }
  function alvo() { let l = 0, r = 0; B.pesos.forEach((p) => { if (p.on) p.lado ? (r += p.v) : (l += p.v); }); return l + r ? MAXA * Math.tanh((3 * (r - l)) / B.total) : 0; }
  function passo(dt) {
    const tg = alvo(), h = dt / 4;
    for (let i = 0; i < 4; i++) { const a = 26 * (tg - B.TH) - 3.4 * B.TV; B.TV += a * h; B.TH += B.TV * h;
      for (let s = 0; s < 2; s++) { B.PV[s] += (-30 * B.PH[s] - 2.8 * B.PV[s] - a * 0.0075) * h; B.PH[s] += B.PV[s] * h; B.YV[s] += (-170 * B.YO[s] - 9 * B.YV[s]) * h; B.YO[s] += B.YV[s] * h; } }
    B.pesos.forEach((p) => { if (B.clock < p.em) return; p.op = Math.min(1, p.op + dt * 5);
      if (p.dy < 0 || p.vy) { p.vy += 2600 * dt; p.dy += p.vy * dt; if (p.dy >= 0) { p.dy = 0; if (!p.on) { p.on = true; B.YV[p.lado] += 26; B.PV[p.lado] += p.jx * 0.006; } p.vy = p.vy > 160 ? p.vy * -0.22 : 0; } } });
  }
  function pinta() {
    const br = $("#mb-braco"); if (!br) { cancelAnimationFrame(B.raf); B.raf = 0; return false; }
    geo(); br.setAttribute("transform", `rotate(${r2(B.TH)} ${CX} ${CY})`);
    for (let s = 0; s < 2; s++) { const h = B.H[s], d = Math.max(0, 225 - h.y), sh = $("#mb-sh" + s);
      B.pratos[s].g.setAttribute("transform", `translate(${r2(h.x)} ${r2(h.y)}) rotate(${r2(B.PH[s] * 57.3)})`);
      if (sh) { sh.setAttribute("cx", r2(h.x - Math.sin(B.PH[s]) * 236)); sh.setAttribute("rx", r2(Math.max(40, 96 - d * 0.28))); sh.setAttribute("opacity", r2(Math.max(0.25, 1 - d * 0.0055))); } }
    B.pesos.forEach((p) => { p.g.setAttribute("transform", `translate(${r2(p.jx)} ${r2(p.y + p.dy)})`); p.g.setAttribute("opacity", r2(B.clock < p.em ? 0 : p.op)); });
    return true;
  }
  function ocupado() {
    if (Math.abs(B.TV) > 0.04 || Math.abs(alvo() - B.TH) > 0.03) return true;
    for (let s = 0; s < 2; s++) if (Math.abs(B.PH[s]) > 0.001 || Math.abs(B.PV[s]) > 0.005 || Math.abs(B.YO[s]) > 0.04 || Math.abs(B.YV[s]) > 0.08) return true;
    return B.pesos.some((p) => !p.on || p.vy || p.op < 1);
  }
  function quadro(t) { B.raf = 0; let dt = B.last ? Math.min(0.5, (t - B.last) / 1000) : 0.016; B.last = t;
    while (dt > 0.001) { const d = Math.min(dt, 0.02); B.clock += d; passo(d); dt -= d; }
    if (!pinta()) return; if (ocupado()) B.raf = requestAnimationFrame(quadro); else B.last = 0; }
  function liga() { if (reduz()) { B.pesos.forEach((p) => { p.on = true; p.op = 1; p.dy = 0; p.vy = 0; }); B.TH = alvo(); pinta(); return; } if (!B.raf) B.raf = requestAnimationFrame(quadro); }
  function empurra(s) { if (reduz()) return; B.TV += s ? 34 : -46; B.YV[s] += 40; B.PV[s] += s ? 0.5 : -0.5; liga(); }
  function escolhePeso(p) {
    if (M.bal.modo === "BR" && p.x.id !== "_outras") { const u = p.x.id; M.bal.modo = u; balPesos(true); if (!M.geoMun.has(u)) geoMun(u).then(() => { if (M.bal.modo === u) balPesos(false); }); return; }
    B.pesos.forEach((q) => q.g.classList.toggle("sel", q === p)); B.YV[p.lado] += 18; liga(); balLista(p);
    if (window.innerWidth < 1100) $("#mb-bal-lista")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function balLista(p) {
    const el = $("#mb-bal-lista"); if (!el) return;
    if (!p) { el.innerHTML = `<p class="mb-vazio" style="text-align:center">Clique num peso da balança para ver as administradoras daquele ${M.bal.modo === "BR" ? "estado" : "lugar"}. Os pesos cinza mostram com quem ainda falta falar.</p>`; return; }
    const x = p.x, uf = M.bal.modo, cods = x.outras ? x.outras.map((o) => o.id) : [x.id];
    let l = (M.rows || []).filter((y) => y.r.uf === uf && cods.includes(String(y.r.municipio_ibge || y.r.municipio)) && y.nivel);
    l = l.filter((y) => (p.lado ? y.g !== "falei" : y.g === "falei")).sort((a, b) => b.score - a.score);
    const n = l.length;
    el.innerHTML = `<div class="mb-bl-cab"><div><h3>${A.esc(x.longo)} · ${p.lado ? "falta falar" : "já falei"}</h3><p>${A.fmtN(n)} administradora${n > 1 ? "s" : ""}${p.lado ? `, ${A.fmtN(l.filter((y) => y.g === "tentei").length)} em que você tentou e não falou` : ""}.</p></div>
      ${!x.outras ? `<button type="button" class="btn btn-sec" data-mb="vermapa">Ver no mapa</button>` : ""}</div>
      <div class="mb-bl-l">${l.slice(0, 40).map((y) => `<div class="mb-bl-item"><span class="mb-dot" style="background:${COR[y.g]}"></span><span><b>${A.esc(A.nomeEmp(y.r))}</b><small>${A.esc(y.txt || ROT[y.status])}</small></span>${porque(y)}<button type="button" class="mb-link" data-cnpj="${A.esc(y.id)}">Abrir ficha</button></div>`).join("")}</div>
      ${n > 40 ? `<p class="mb-vazio">Mostrando as 40 de maior prioridade. Veja todas no mapa.</p>` : ""}`;
    el.querySelectorAll("[data-cnpj]").forEach((b) => (b.onclick = async () => { const y = l.find((z) => z.id === b.dataset.cnpj); if (!y) return; b.disabled = true; try { await A.abrirFicha(y.r); } finally { b.disabled = false; } }));
    const vm = el.querySelector('[data-mb="vermapa"]'); if (vm) vm.onclick = () => { M.aba = "terr"; M.nivel = "CID"; M.uf = uf; M.cid = String(x.id); M.vista = null; desenhar(); };
  }

  window.MapaBrasil = { montar, atualizar };
})();
