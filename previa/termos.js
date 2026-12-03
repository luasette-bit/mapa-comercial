/* Termos de Adesão · lê a mensagem do cliente (e o cartão CNPJ) e preenche o termo a partir do modelo em Word (.docx).
   Usado pela página Termos de Adesão. Funciona no navegador (DOMParser/XMLSerializer nativos + JSZip) e no Node (passando @xmldom/xmldom).
   O modelo é preenchido pelo NOME de cada campo (a célula "Razão social" recebe a razão social, "CEP" o CEP…), então serve
   tanto o modelo em branco quanto um termo já preenchido: o que estava escrito embaixo do nome é trocado. */
(function (raiz) {
  const NS_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const sa = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const limpa = (s) => String(s || "").replace(/[⁠​ ]/g, " ").replace(/\s+/g, " ").trim();
  const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const dd = (n) => String(n).padStart(2, "0");
  const dataBR = (d) => (d ? `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()}` : "");
  const reais = (n) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (s) => +String(s).replace(/[^\d,]/g, "").replace(",", ".");
  function maisMeses(d, n) { const r = new Date(d.getFullYear(), d.getMonth() + n, 1); r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; }
  // "10/11" sem ano: o ano em que a data fica mais perto de hoje (até 6 meses para trás)
  function lerData(txt, hoje) {
    hoje = hoje || new Date();
    const m = String(txt || "").match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/); if (!m) return null;
    let a = m[3] ? +m[3] : hoje.getFullYear(); if (a < 100) a += 2000;
    let d = new Date(a, +m[2] - 1, +m[1]);
    if (!m[3] && (hoje - d) / 864e5 > 183) d = new Date(a + 1, +m[2] - 1, +m[1]);
    return isNaN(d) ? null : d;
  }
  const docSo = (s) => String(s || "").replace(/\D/g, "");
  function fmtDoc(s) {
    const n = docSo(s);
    if (n.length === 11) return n.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    if (n.length === 14) return n.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
    return limpa(s);
  }
  const fmtCep = (s) => { const n = docSo(s); return n.length === 8 ? n.slice(0, 5) + "-" + n.slice(5) : limpa(s); };

  /* ------------------------------------------------------------ 1. ler a mensagem */
  // "Avenida Vicente de Carvalho, 120 – Praia do Sonho – Itanhaém/SP Cep: 11746-040"
  function lerEndereco(v) {
    const r = {}; let s = limpa(v);
    const cep = s.match(/(?:cep[:\s]*)?(\d{5})-?(\d{3})\b/i); if (cep) { r.cep = cep[1] + "-" + cep[2]; s = s.replace(cep[0], " "); }
    s = s.replace(/\bcep\b[:\s]*/i, " ").trim();
    const cu = s.match(/([A-Za-zÀ-ú' .]+?)\s*[\/-]\s*([A-Z]{2})\b(?!.*\b[A-Z]{2}\b)/); if (cu) { r.cidade = limpa(cu[1]); r.uf = cu[2]; s = s.replace(cu[0], " "); }
    const partes = s.split(/\s+[–—-]\s+|\s*;\s*|\s*\|\s*/).map(limpa).filter(Boolean);
    if (partes.length) {
      let lg = partes.shift();
      const n = lg.match(/,?\s*(?:n[ºo°.]*\s*)?(\d+[A-Za-z]?)\s*(?:,\s*(.+))?$/);
      if (n && n.index > 3) { r.numero = n[1]; if (n[2]) r.complemento = limpa(n[2]); lg = lg.slice(0, n.index); }
      r.logradouro = limpa(lg.replace(/,\s*$/, ""));
    }
    if (partes.length) r.bairro = partes.shift();
    if (partes.length && !r.cidade) r.cidade = partes.shift();
    return r;
  }
  function lerMensagem(texto, hoje) {
    hoje = hoje || new Date();
    const d = { cliente: "", doc: "", cnpj: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "", cep: "", telefone: "", celular: "", inscricao: "",
      resp: { nome: "", cpf: "", email: "" }, testemunhas: [], adesao: null, mensal: null, naoEntendi: [] };
    const linhas = String(texto || "").split(/\r?\n/).map((l) => limpa(l.replace(/^[\s\-*•·–]+/, ""))).filter(Boolean);
    const test = (i) => (d.testemunhas[i] = d.testemunhas[i] || { nome: "", cpf: "", email: "" });
    for (const l of linhas) {
      const m = l.match(/^([^:]{2,80}):\s*(.*)$/);
      if (!m) {
        const c = l.match(/\bcliente\s+(.+?)\s*[:.]?$/i); if (c && !d.cliente) { d.cliente = c[1]; continue; }
        if (/parcela|mensalidade|ades[aã]o/i.test(l)) lerValores(l, d, hoje); else d.naoEntendi.push(l);
        continue;
      }
      const k = sa(m[1]), v = limpa(m[2]);
      if (/^(lua|ola|oi|bom dia|boa tarde)\b/.test(k) || /favor|preparar/.test(k)) { const c = l.match(/\bcliente\s+(.+?)\s*[:.]?$/i); if (c && !d.cliente) d.cliente = c[1]; continue; }
      if (!v) continue;
      const ehTest = /testemunha/.test(k);
      if (/endereco/.test(k)) Object.assign(d, lerEndereco(v));
      else if (/^(cep)$/.test(k)) d.cep = fmtCep(v);
      else if (/^bairro/.test(k)) d.bairro = v;
      else if (/^(cidade|municipio)/.test(k)) { const cu = v.match(/^(.+?)\s*[\/-]\s*([A-Z]{2})$/); if (cu) { d.cidade = cu[1]; d.uf = cu[2]; } else d.cidade = v; }
      else if (/^(uf|estado)$/.test(k)) d.uf = v.toUpperCase().slice(0, 2);
      else if (/^(numero|n[ºo°])$/.test(k)) d.numero = v;
      else if (/^complemento/.test(k)) d.complemento = v;
      else if (/razao social|nome (da|do) (empresa|cliente|administradora|imobiliaria|construtora|condominio)|^cliente$|^empresa$/.test(k)) d.cliente = v;
      else if (/\bcnpj\b/.test(k) && !/cpf/.test(k)) { d.cnpj = fmtDoc(v); d.doc = d.cnpj; }
      else if (/\bcpf\b/.test(k)) { if (ehTest) test(0).cpf = fmtDoc(v); else d.resp.cpf = fmtDoc(v); }
      else if (/e-?mail/.test(k)) { if (ehTest) test(d.testemunhas.length && !test(d.testemunhas.length - 1).email ? d.testemunhas.length - 1 : 0).email = v; else d.resp.email = v; }
      else if (/inscricao municipal/.test(k)) d.inscricao = v;
      else if (/celular|whats/.test(k)) d.celular = v;
      else if (/telefone|fone/.test(k)) d.telefone = v;
      else if (ehTest) { const t = d.testemunhas.find((x) => !x.nome) || test(d.testemunhas.length); t.nome = v; }
      else if (/proprietario|responsavel|socio|dono|sindic|representante|nome/.test(k)) d.resp.nome = v;
      else if (/parcela|ades|mensal|vencimento|valor/.test(k)) lerValores(m[1] + " " + v, d, hoje);
      else d.naoEntendi.push(l);
    }
    if (!d.doc) d.doc = d.cnpj || d.resp.cpf;
    return d;
  }
  // "Vencimento da adesão primeira parcela em 10/11. 3x de R$ 280,00." / "mensalidade a partir de dezembro R$ 790,00"
  function lerValores(l, d, hoje) {
    const t = sa(l), valor = l.match(/R\$\s*([\d.]+,\d{2}|\d+)/i);
    if (/mensal/.test(t)) {
      const m = d.mensal = d.mensal || { valor: 0, inicio: null, mes: null };
      if (valor) m.valor = num(valor[1]);
      const data = lerData(l, hoje); if (data) m.inicio = data;
      else { const mi = MESES.findIndex((x) => t.includes(x)); if (mi >= 0) m.mes = mi; }
      return;
    }
    if (/ades|parcela|implant/.test(t)) {
      const a = d.adesao = d.adesao || { parcelas: 1, valor: 0, primeira: null, isento: false };
      if (/isent|gratis|sem custo/.test(t)) a.isento = true;
      const x = t.match(/(\d+)\s*(x|vezes)/); if (x) a.parcelas = +x[1]; else if (/a vista/.test(t)) a.parcelas = 1;
      if (valor) a.valor = num(valor[1]); // valor de cada parcela
      const data = lerData(l, hoje); if (data) a.primeira = data;
    }
  }
  // completa as datas: parcelas mês a mês a partir da primeira; mensalidade no mesmo dia das parcelas
  function calcular(d, hoje) {
    hoje = hoje || new Date();
    const a = d.adesao, m = d.mensal;
    if (a && a.primeira) a.datas = Array.from({ length: a.parcelas || 1 }, (_, i) => maisMeses(a.primeira, i));
    if (a) a.total = a.isento ? 0 : (a.valor || 0) * (a.parcelas || 1);
    if (m && !m.inicio && m.mes != null) {
      const dia = a?.primeira ? a.primeira.getDate() : 10, base = a?.primeira || hoje;
      let ano = base.getFullYear(); if (m.mes < base.getMonth()) ano++;
      m.inicio = new Date(ano, m.mes, Math.min(dia, new Date(ano, m.mes + 1, 0).getDate()));
    }
    return d;
  }

  /* ------------------------------------------------------------ 2. cartão CNPJ (texto do PDF da Receita) */
  const ROTULOS_CNPJ = ["NUMERO DE INSCRICAO", "DATA DE ABERTURA", "NOME EMPRESARIAL", "TITULO DO ESTABELECIMENTO", "PORTE", "CODIGO E DESCRICAO", "CODIGO E DESCRICAO DA NATUREZA",
    "LOGRADOURO", "NUMERO", "COMPLEMENTO", "CEP", "BAIRRO/DISTRITO", "MUNICIPIO", "UF", "ENDERECO ELETRONICO", "TELEFONE", "ENTE FEDERATIVO", "SITUACAO CADASTRAL", "DATA DA SITUACAO",
    "MOTIVO DE SITUACAO", "SITUACAO ESPECIAL", "DATA DA SITUACAO ESPECIAL", "COMPROVANTE DE INSCRICAO", "REPUBLICA FEDERATIVA"];
  const ehRotulo = (s) => { const u = sa(s).toUpperCase().trim(); return ROTULOS_CNPJ.some((r) => u.startsWith(r)); };
  // itens: os pedaços de texto do PDF, na ordem (rótulo, valor, rótulo, valor…)
  function lerCartaoCnpj(itens) {
    const xs = itens.map(limpa).filter(Boolean), r = {};
    const valor = (rot, exato) => { const i = xs.findIndex((x) => { const u = sa(x).toUpperCase().trim(); return exato ? u === rot : u.startsWith(rot); }); if (i < 0) return ""; const v = xs.slice(i + 1).find((x) => !ehRotulo(x)) || ""; return /^\*+$/.test(v) ? "" : v; };
    const cnpj = xs.join(" ").match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/); if (cnpj) r.cnpj = cnpj[0];
    r.razao = valor("NOME EMPRESARIAL"); r.fantasia = valor("TITULO DO ESTABELECIMENTO");
    r.logradouro = valor("LOGRADOURO"); r.numero = valor("NUMERO", true); if (r.numero && /\d{2}\.\d{3}\.\d{3}/.test(r.numero)) r.numero = "";
    r.complemento = valor("COMPLEMENTO"); r.cep = fmtCep(valor("CEP")); r.bairro = valor("BAIRRO/DISTRITO"); r.cidade = valor("MUNICIPIO"); r.uf = valor("UF", true).slice(0, 2);
    r.email = valor("ENDERECO ELETRONICO").toLowerCase(); r.telefone = valor("TELEFONE");
    for (const k of Object.keys(r)) if (!r[k]) delete r[k];
    return r;
  }

  /* ------------------------------------------------------------ 3. preencher o modelo */
  const filhos = (el, nome) => Array.from(el.childNodes).filter((n) => n.nodeType === 1 && n.localName === nome);
  const todos = (el, nome) => Array.from(el.getElementsByTagNameNS(NS_W, nome));
  const textoP = (p) => todos(p, "t").map((t) => t.textContent).join("");
  // deixa o parágrafo com um texto só, mantendo a formatação do primeiro pedaço
  function poeTexto(doc, p, texto) {
    const rs = filhos(p, "r"); let r = rs.find((x) => todos(x, "t").length) || rs[0];
    if (!r) { r = doc.createElementNS(NS_W, "w:r"); p.appendChild(r); }
    for (const x of filhos(p, "r")) if (x !== r) p.removeChild(x);
    for (const x of Array.from(r.childNodes)) if (x.localName !== "rPr") r.removeChild(x);
    const t = doc.createElementNS(NS_W, "w:t"); t.setAttribute("xml:space", "preserve"); t.textContent = texto; r.appendChild(t);
    for (const x of filhos(p, "hyperlink").concat(filhos(p, "proofErr"))) p.removeChild(x);
  }
  // célula: 1º parágrafo é o nome do campo; o resto é o valor (uma linha por parágrafo)
  function poeValor(doc, tc, linhas, semRotulo) {
    const ps = filhos(tc, "p"), rot = semRotulo ? null : ps[0], vals = semRotulo ? ps : ps.slice(1);
    let modelo = vals.find((p) => textoP(p).trim()) || vals[0];
    if (!modelo) { modelo = rot.cloneNode(true); for (const sz of todos(modelo, "sz").concat(todos(modelo, "szCs"))) sz.parentNode.removeChild(sz); tc.appendChild(modelo); }
    const base = modelo.cloneNode(true);
    for (const p of filhos(tc, "p")) if (p !== rot) tc.removeChild(p);
    const lista = linhas.length ? linhas : [""];
    for (const l of lista) { const p = base.cloneNode(true); poeTexto(doc, p, l); tc.appendChild(p); }
  }
  const CAMPOS = [ // [nome do campo no modelo, chave]
    [/^proposta n/, "numero_proposta"], [/^consultor/, "consultor"], [/^valid/, "validade"],
    [/^razao social/, "cliente"], [/^cnpj ?\/ ?cpf|^cpf ?\/ ?cnpj/, "doc"], [/^endereco$/, "logradouro"], [/^numero$/, "numero"], [/^complemento/, "complemento"],
    [/^bairro/, "bairro"], [/^cidade|^municipio/, "cidade"], [/^estado$|^uf$/, "uf"], [/^cep$/, "cep"],
    [/^contato$/, "contato"], [/^cpf$/, "cpfs"], [/^telefone celular|^celular/, "celular"], [/^telefone$/, "telefone"], [/^inscricao municipal/, "inscricao"],
  ];
  const juntaE = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(", ") + " e " + xs[xs.length - 1] : xs[0] || "");
  function linhasDe(chave, d) {
    const ts = (d.testemunhas || []).filter((t) => t.nome || t.email || t.cpf);
    switch (chave) {
      case "contato": return [d.resp?.nome ? `Responsável: ${d.resp.nome}` : "", ...ts.filter((t) => t.nome).map((t) => `Testemunha: ${t.nome}`)].filter(Boolean);
      case "cpfs": return [d.resp?.cpf || "", ...ts.filter((t) => t.cpf).map((t) => `Testemunha: ${t.cpf}`)].filter(Boolean);
      case "emails": return [d.resp?.email ? `Responsável: ${d.resp.email}` : "", ...ts.filter((t) => t.email).map((t) => `Testemunha: ${t.email}`)].filter(Boolean);
      default: return d[chave] ? [String(d[chave])] : [];
    }
  }
  function textoAdesao(d) {
    const a = d.adesao, p = d.produto || "SCC Online";
    if (!a || a.isento) return { txt: `Valor de adesão ${p} + Treinamento`, val: a?.isento ? "Isento" : "" };
    const datas = (a.datas || []).map(dataBR);
    const venc = datas.length ? (datas.length > 1 ? `, sendo os vencimentos nos dias ${juntaE(datas)}` : `, com vencimento em ${datas[0]}`) : "";
    const como = (a.parcelas || 1) > 1 ? `${a.parcelas} vezes de ${reais(a.valor)}` : "à vista";
    return { txt: `Valor de adesão ${p} + Treinamento (${como}${venc})`, val: reais(a.total || a.valor || 0) };
  }
  async function preencherTermo(modelo, d, op = {}) {
    const JSZip = op.JSZip || raiz.JSZip, DP = op.DOMParser || raiz.DOMParser, XS = op.XMLSerializer || raiz.XMLSerializer;
    const zip = await JSZip.loadAsync(modelo), xml = await zip.file("word/document.xml").async("string");
    const doc = new DP().parseFromString(xml, "application/xml"), avisos = [], usados = new Set();
    for (const tc of todos(doc, "tc")) {
      const ps = filhos(tc, "p"); if (!ps.length) continue;
      const rot = sa(textoP(ps[0])).replace(/\s+/g, " ").trim(), tudo = ps.map(textoP).join(" ");
      // valores (tabela de baixo): a linha é reconhecida pelo começo do texto
      const tr = tc.parentNode, cels = tr ? filhos(tr, "tc") : [], i = cels.indexOf(tc);
      if (i === 0 && /^modulos contratados/.test(rot)) { poeValor(doc, tc, [`Módulos contratados: ${juntaE(d.modulos || [])}.`], true); usados.add("modulos"); continue; }
      if (i === 0 && /^valor de adesao/.test(rot)) { const a = textoAdesao(d); poeValor(doc, tc, [a.txt], true); if (cels[1]) poeValor(doc, cels[1], [a.val], true); usados.add("adesao"); continue; }
      if (i === 0 && /^mensalidade/.test(rot)) {
        const m = d.mensal, resto = (textoP(filhos(cels[1] || tc, "p")[0] || ps[0]).match(/R\$\s*[\d.,]+\s*(.*)$/) || [])[1] || "";
        poeValor(doc, tc, [`Mensalidade ${d.produto || "SCC Online"}${m?.inicio ? ` a partir de ${dataBR(m.inicio)}` : ""}`], true);
        if (cels[1]) poeValor(doc, cels[1], [m?.valor ? (reais(m.valor) + (resto ? " " + resto.trim() : "")).trim() : ""], true);
        usados.add("mensal"); continue;
      }
      if (i > 0 && cels[0] && /^(modulos|valor de adesao|mensalidade)/.test(sa(textoP(filhos(cels[0], "p")[0] || cels[0])))) continue;
      // e-mails: célula sem nome de campo, com "Responsável: …@…"
      if (/@/.test(tudo) && !/^(e-?mail|endereco eletronico)/.test(rot)) { poeValor(doc, tc, linhasDe("emails", d), true); usados.add("emails"); continue; }
      if (/^(e-?mail|endereco eletronico)/.test(rot)) { poeValor(doc, tc, linhasDe("emails", d)); usados.add("emails"); continue; }
      const c = CAMPOS.find(([re]) => re.test(rot)); if (!c) continue;
      poeValor(doc, tc, linhasDe(c[1], d)); usados.add(c[1]);
    }
    if (!usados.has("cliente")) avisos.push("Não achei o campo Razão social no modelo.");
    if (!usados.has("adesao") && d.adesao) avisos.push("Não achei a linha do valor de adesão no modelo.");
    zip.file("word/document.xml", new XS().serializeToString(doc));
    const arquivo = await zip.generateAsync({ type: op.tipo || "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    return { arquivo, avisos, nome: `Termo de adesão - ${d.produto || "SCC Online"} - ${d.cliente || "cliente"}` };
  }

  const api = { lerMensagem, calcular, lerEndereco, lerCartaoCnpj, preencherTermo, dataBR, reais, fmtDoc, fmtCep, lerData, maisMeses };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.Termos = api;
})(typeof window !== "undefined" ? window : globalThis);
