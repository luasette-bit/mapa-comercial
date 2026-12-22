/* v233: força das administradoras (Prospecções novas).
   Recebe as empresas de UMA cidade e devolve grupos (mesmo site ou mesma raiz de CNPJ) já em ordem:
   f = Fortes · o = Para avaliar · x = Fora da fila (com o motivo). Nada é gravado: é só conta feita na tela.
   Modelo de força: Comsind (BH), com 300 condomínios. */
(function (raiz) {
  "use strict";
  const na = (s) => String(s || "").replace(/¡/g, "I").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const GERAL = new Set(("administradora administracao administracoes adm admin gestao gerenciamento condominio condominios condominial condominiais ltda me epp eireli sa s de da do das dos e em para seu " +
    "servicos servico solucoes assessoria consultoria imoveis imobiliaria imobiliarios corretora seguros grupo predial profissional profissionais sindico sindicos cia companhia geral empresarial apoio " +
    "administrativas administrativo propriedades conservadora contabilidade negocios limitada").split(" "));
  const RE_COND = /condom|condo|sindic|predia/;
  const VIVO = new Set(["identificado", "sem_sistema_no_site"]);
  const PESO = { demo: 4, nao: 3, falei: 2, tentei: 1, nunca: 0 };
  // palavras que identificam a empresa (sem "administradora", "condomínios", nome da cidade...)
  function palavras(nome, lugar) { return na(nome).replace(/minai?s gerais/g, " ").replace(/\./g, "").replace(/\b([a-z]) (?=[a-z]\b)/g, "$1").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && !GERAL.has(w) && !lugar.has(w)); }
  const inteiro = (nome, lugar) => na(nome).replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w && !lugar.has(w) && !/^(ltda|de|do|da|e)$/.test(w)).join("");
  // o site é dela mesmo? (o domínio do e-mail na Receita muitas vezes é do contador)
  function siteDela(r, lugar) {
    if (!r.site) return false; if (r.sistema) return true;
    const b = na(r.site).split(".")[0].replace(/-/g, "");
    for (const n of [r.nome_fantasia, r.razao_social]) {
      const t = palavras(n, lugar); if (!t.length) continue;
      if (t[0].length >= 2 && b.startsWith(t[0])) return true;
      if (t.some((w) => w.length >= 4 && b.includes(w))) return true;
      if (b.length >= 6 && na(n).replace(/[^a-z0-9]/g, "").includes(b)) return true;
    }
    return false;
  }
  const cacheRow = new WeakMap();
  function base(r, lugar, api) {
    const marca = [r.sistema_status, r.sistema_marcado, r.tel_status, r.site, r.site_situacao, r.sistema, r.sistema_pista].join("|");
    const g = cacheRow.get(r); if (g && g.marca === marca) return g;
    const nm = na(`${r.nome_fantasia || ""} ${r.razao_social || ""}`), dela = siteDela(r, lugar);
    const sis = api.sistema(r);
    const x = {
      marca, r, dela, vivo: dela && VIVO.has(r.site_situacao), sis,
      cond: RE_COND.test(nm + " " + (dela ? r.site : "")) || !!sis || !!r.sistema_pista,
      nomeCond: RE_COND.test(nm + " " + (dela ? r.site : "")),
      soSindico: /sindicos? profission|sindicos\b/.test(nm) && !/administra|gestao|gerenc/.test(nm),
      ano: +String(r.data_inicio || "").slice(0, 4) || new Date().getFullYear(),
      porte: { "Demais": 2, "Empresa de pequeno porte": 1 }[r.porte] || 0,
      tels: r.tel_status === "errado" ? [] : [r.telefone1, r.telefone2].filter(Boolean),
      grupo: dela ? "s:" + r.site : "c:" + r.cnpj_basico,
      chaves: [r.nome_fantasia, r.razao_social].map((n) => palavras(n, lugar).join("")).filter((k) => k.length >= 3).concat(dela ? [na(r.site).split(".")[0].replace(/adm|administradora|condominios|bh|gestao/g, "")] : []).filter((k) => k.length >= 3),
      inteiros: [r.nome_fantasia, r.razao_social].map((n) => inteiro(n, lugar)).filter((k) => k.length >= 4),
    };
    cacheRow.set(r, x); return x;
  }
  const lugarDe = (cidade, uf) => new Set([...na(cidade).split(/\s+/), na(uf), "bh"]);
  // fichas sem CNPJ: liga pelo nome só quando existe UMA empresa com aquele nome na cidade
  function ligarSemCnpj(rows, soltas, cidade, uf, api) {
    const m = new Map(); if (!soltas.length) return m;
    const lugar = lugarDe(cidade, uf), xs = rows.map((r) => base(r, lugar, api)).filter((x) => x.cond);
    const um = (l) => new Set(l.map((x) => x.grupo)).size === 1 ? l.slice().sort((a, b) => b.vivo - a.vivo || a.ano - b.ano)[0] : null;
    for (const f of soltas) {
      const k = palavras(f.nome, lugar).join(""), t = inteiro(f.nome, lugar);
      const x = (k.length >= 3 && um(xs.filter((e) => e.chaves.includes(k)))) || (t.length >= 4 && k && um(xs.filter((e) => e.inteiros.includes(t)))) || null;
      if (x) { const c = x.r.cnpj; if (!m.has(c)) m.set(c, []); m.get(c).push(f); }
    }
    return m;
  }
  // linhas = [{ r, s, txt, dia, fichas }] da cidade
  function agrupar(linhas, cidade, uf, api) {
    const lugar = lugarDe(cidade, uf), hoje = new Date().getFullYear(), g = new Map(), out = [];
    for (const l of linhas) { const x = { ...base(l.r, lugar, api), l }; if (!g.has(x.grupo)) g.set(x.grupo, []); g.get(x.grupo).push(x); }
    for (const es of g.values()) {
      const tem = (x) => (x.l.fichas || []).length ? 1 : 0;
      es.sort((a, b) => tem(b) - tem(a) || b.cond - a.cond || a.soSindico - b.soSindico || a.ano - b.ano);
      const m = es[0], st = es.reduce((a, e) => (PESO[e.l.s] > PESO[a.s] ? e.l : a), es[0].l);
      const fs = es.flatMap((e) => (e.l.fichas || [])), dono = (st.fichas || [])[0] || fs[0] || null;
      const pega = (c) => fs.map((f) => f[c]).find(Boolean) || null;
      const ano = Math.min(...es.map((e) => e.ano)), idade = hoje - ano, comSis = es.find((e) => e.sis), sisFicha = pega("sistema"), sis = comSis?.sis || sisFicha;
      const q = pega("qtd_condominios"), vivo = es.some((e) => e.vivo), porte = Math.max(...es.map((e) => e.porte));
      const tels = [...new Set(es.flatMap((e) => e.tels))], wpp = es.map((e) => e.r.whatsapp).find(Boolean) || null;
      const cond = es.some((e) => e.cond) || fs.length > 0, nomeCond = es.some((e) => e.nomeCond) || fs.length > 0;
      let n = 0;
      n += vivo ? 25 : 0; n += sis ? 20 : 0;
      n += idade >= 20 ? 20 : idade >= 10 ? 15 : idade >= 5 ? 8 : 0;
      n += [0, 10, 15][porte]; n += tels.some((t) => /^\(\d\d\) [2-5]\d{3}-/.test(t)) ? 10 : 0; n += wpp ? 5 : 0; n += es.length > 1 ? 5 : 0;
      n += q >= 100 ? 25 : q >= 50 ? 5 : 0;
      const cliente = fs.some((f) => f.contrato_em || f.etapa === "contrato" || f.funil === "contrato"), nossa = /PRG/.test(sis || "");
      let k = "o", mot = "";
      if (!cond) { k = "x"; mot = ano >= hoje - 2 ? "Sem sinal de condomínio e recém-aberta" : "Sem sinal de que administra condomínio"; }
      else if (cliente || nossa) { k = "x"; mot = "Já é cliente da PRG"; }
      else if (es.every((e) => e.soSindico) && !vivo) { k = "x"; mot = "Só síndico profissional"; }
      else if (!tels.length && !wpp && !vivo) { k = "x"; mot = "Sem telefone e sem site"; }
      else if (st.s === "nunca" && !vivo && !sis && ano >= hoje - 2) { k = "x"; mot = "Recém-aberta e sem site"; }
      else if (!nomeCond && (m.r.tipo === "Imobiliária" || !comSis)) mot = "Confirmar se administra condomínio";
      else if (q && q < 30) mot = "Carteira pequena";
      else if (n >= 55 && (vivo || sis || porte === 2 || q >= 100)) k = "f";
      out.push({ k, mot, n, r: m.r, linhas: es.map((e) => e.l), s: st.s, txt: st.txt, dia: st.dia, ficha: dono, nome: dono?.nome || null, resp: pega("responsavel"), ano, idade, q, porte, vivo,
        site: es.find((e) => e.vivo)?.r.site || null, sis, sisVia: comSis ? "site" : sisFicha ? "ficha" : null, pista: sis ? null : es.map((e) => e.r.sistema_pista).find(Boolean) || null, tels, wpp, cnpjs: es.length });
    }
    // mais fortes primeiro; quem já fez demo ou não tem interesse vai para o fim
    const fim = (x) => (x.s === "demo" || x.s === "nao" ? 1 : 0);
    out.sort((a, b) => fim(a) - fim(b) || b.n - a.n || a.ano - b.ano);
    const pos = { f: 0, o: 0, x: 0 }; for (const x of out) x.pos = ++pos[x.k];
    return { grupos: out, n: pos };
  }
  const api = { agrupar, ligarSemCnpj };
  if (typeof module !== "undefined") module.exports = api; else raiz.Forca = api;
})(typeof window !== "undefined" ? window : globalThis);
