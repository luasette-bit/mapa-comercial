/* Termos de Adesão · lê as informações do cliente (do jeito que chegam) e o cartão CNPJ, monta as linhas do termo e preenche o modelo em Word (.docx).
   Usado pela página Termos de Adesão. Funciona no navegador (DOMParser/XMLSerializer nativos + JSZip) e no Node (passando @xmldom/xmldom).
   O modelo é preenchido pelo NOME de cada campo (a célula "Razão social" recebe a razão social, "CEP" o CEP…), então serve
   tanto o modelo em branco quanto um termo já preenchido: o que estava escrito embaixo do nome é trocado.
   A tabela de valores é refeita inteira a partir de d.linhas ({ txt, val }), que a pessoa revisa na tela antes de salvar.

   Regras dos termos (combinadas com a Lua, dez/2026):
   - Razão social: quando vier nome de empresa, é ele. O nome do responsável só vira razão social se a empresa for registrada no nome da pessoa.
   - A linha da adesão nunca some: sem valor, fica "Isenta".
   - Proposta Nº: o ano atual.
   - O app Omeupredio já vem com o SCC Online; "APP Omeupredio Personalizado" só entra nos módulos quando o app personalizado foi contratado.
   - Testemunhas: só as que vierem nas informações (nenhuma é fixa).
   - O que não veio fica em branco e é avisado; nada é inventado.
   - Data com ano que já passou (mais de 2 meses atrás) é erro de digitação: vira o ano seguinte, com aviso. */
(function (raiz) {
  const NS_W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const NS_W14 = "http://schemas.microsoft.com/office/word/2010/wordml";
  const sa = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const limpa = (s) => String(s || "").replace(/[⁠​ ]/g, " ").replace(/\s+/g, " ").trim();
  const MESES = ["janeiro", "fevereiro", "marco", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const MESES_TX = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
  const dd = (n) => String(n).padStart(2, "0");
  const dataBR = (d) => (d ? `${dd(d.getDate())}/${dd(d.getMonth() + 1)}/${d.getFullYear()}` : "");
  const reais = (n) => "R$ " + (+n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (s) => +String(s).replace(/[^\d,]/g, "").replace(",", ".");
  const juntaE = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(", ") + " e " + xs[xs.length - 1] : xs[0] || "");
  const maiuscula1 = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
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
  const foneSo = (s) => { const n = docSo(s); return n.length >= 12 && n.startsWith("55") ? n.slice(2) : n; };
  function fmtFone(s) {
    const n = foneSo(s);
    if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`;
    if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`;
    return limpa(s);
  }
  const ehCelular = (s) => { const n = foneSo(s); return n.length === 11 && n[2] === "9"; };

  const RE_CPF = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;
  const RE_CNPJ = /\b\d{2}\.?\d{3}\.?\d{3}\/\d{4}-?\d{2}\b/;
  const RE_EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
  const RE_DINHEIRO = /R\$\s*\d|\b\d[\d.,]*\s*reais\b/i;
  // forma de pagamento sem dizer de quê: "4x de 300 reais", "à vista", "todo dia 10", "começa a cobrar em fevereiro"
  const RE_PAGAMENTO = /\b\d+\s*(x|vezes)\b|\b(a|à) vista\b|\bavista\b|\bparcel|\btodo dia\b|\bdia \d{1,2}\b(?!\s*\/)|\bcome[cç]a|\bvencimento|\bcobran[cç]a|\bprimeira cobran/i;
  const RE_LOGRADOURO = /^(rua|r\.|av\.?|avenida|alameda|al\.|travessa|tv\.|estrada|est\.|rodovia|rod\.|pra[çc]a|p[çc]a\.?|largo|via|viela|servid[aã]o|quadra|qd\.?|setor|conjunto|ladeira|parque|beco|vila)\s/i;
  const RE_EMPRESA = /\b(ltda|me|eireli|epp|s\/?a|adm|adms|administra\w*|gest[aã]o|gestora|condom[ií]nios?|imobili[aá]ria|im[oó]veis|construtora|incorporadora|contabilidade|cont[aá]bil|servi[cç]os|assessoria|consultoria|empreendimentos|participa[cç][oõ]es|grupo|group|associa[cç][aã]o|s[ií]ndico profissional|sindicatura|solu[cç][oõ]es|neg[oó]cios|corretora|holding)\b/i;
  const RE_COMPLEMENTO = /^(sala|salas|sl\.?|apto?\.?|apartamento|conj\.?|conjunto|cj\.?|bloco|bl\.?|andar|loja|lj\.?|casa|fundos|lote|lt\.?|galp[aã]o|box|torre|edif[ií]cio|ed\.?|km)\b/i;
  const ehNomeDePessoa = (s) => /^[A-Za-zÀ-ÿ'.\s-]+$/.test(s) && s.trim().split(/\s+/).length >= 2 && s.length <= 80;

  /* ------------------------------------------------------------ 1. ler as informações */
  // "Rua Doutor Moacyr Gonçalves, nº 420, sala 10 - Jardim da Penha, Vitória- ES - CEP: 29.060-445"
  // "Avenida Vicente de Carvalho, 120 – Praia do Sonho – Itanhaém/SP Cep: 11746-040"
  function lerEndereco(v) {
    const r = {}; let s = limpa(v);
    const cep = s.match(/(?:cep[:.\s]*)?\b(\d{2})\.?(\d{3})-?(\d{3})\b/i); if (cep) { r.cep = cep[1] + cep[2] + "-" + cep[3]; s = s.replace(cep[0], " "); }
    s = limpa(s.replace(/\bcep\b[:.\s]*/gi, " ")).replace(/[\s,.;:–—-]+$/, "");
    const cu = s.match(/(?:^|[,–—-]\s*|\s)([A-Za-zÀ-ÿ' .]+?)\s*[\/,–—-]\s*([A-Z]{2})$/);
    if (cu && UFS.includes(cu[2])) { r.cidade = limpa(cu[1]); r.uf = cu[2]; s = s.slice(0, cu.index).replace(/[\s,;–—-]+$/, ""); }
    else { const so = s.match(/[\s,–—-]([A-Z]{2})$/); if (so && UFS.includes(so[1])) { r.uf = so[1]; s = s.slice(0, so.index).replace(/[\s,;–—-]+$/, ""); } }
    const partes = s.split(/\s+[–—-]\s+|\s*[;|]\s*|,\s*|\s+[–—-](?=\s*[A-Za-zÀ-ÿ])/).map(limpa).filter(Boolean);
    if (!partes.length) return r;
    let lg = partes.shift();
    const fimNum = lg.match(/\s(?:n[ºo°.]*\s*)?(\d+[A-Za-z]?|s\/?n)$/i); if (fimNum && fimNum.index > 3) { r.numero = fimNum[1].toUpperCase() === "SN" ? "S/N" : fimNum[1]; lg = lg.slice(0, fimNum.index); }
    r.logradouro = limpa(lg);
    const resto = [];
    for (const p of partes) {
      const n = p.match(/^(?:n[ºo°.]*\s*|n[uú]mero\s*)?(\d+[A-Za-z]?|s\/?n)$/i);
      if (n && !r.numero) { r.numero = /^s\/?n$/i.test(n[1]) ? "S/N" : n[1]; continue; }
      if (RE_COMPLEMENTO.test(p) && !r.complemento) { r.complemento = maiuscula1(p); continue; }
      resto.push(p);
    }
    if (resto.length) r.bairro = resto.shift();
    if (resto.length && !r.cidade) r.cidade = resto.shift();
    return r;
  }

  // ano que já passou há mais de 2 meses: erro de digitação, vai para o ano seguinte
  function anoCerto(d, hoje, avisos, como) {
    if (!d) return d;
    if ((hoje - d) / 864e5 > 60) {
      const n = new Date(d); n.setFullYear(n.getFullYear() + 1);
      avisos.push(`${como || dataBR(d)}: o ano ${d.getFullYear()} já passou, então usei ${n.getFullYear()}. Confira.`);
      return n;
    }
    return d;
  }
  // "janeiro a março/26", "abril/26", "a partir de dezembro", "dez/2026"
  function lerMeses(l, hoje, avisos) {
    const t = sa(l), achados = [];
    const re = /\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\.?(?:\s*(?:\/|de)\s*(\d{4}|\d{2})\b)?/g;
    let m;
    while ((m = re.exec(t))) {
      const mes = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"].indexOf(m[1]);
      const ex = m[0].replace(/[^a-z]/g, "");
      if (m[1] === "mai" && !/^maio/.test(ex) && ex !== "mai") continue; // "mais", "maior"
      if (m[1] === "set" && !/^set(embro)?$/.test(ex)) continue;
      if (m[1] === "mar" && !/^mar(co)?$/.test(ex)) continue;
      if (m[1] === "jun" && !/^jun(ho)?$/.test(ex)) continue;
      if (m[1] === "out" && !/^out(ubro)?$/.test(ex)) continue;
      let ano = m[2] ? +m[2] : null; if (ano && ano < 100) ano += 2000;
      achados.push({ mes, ano });
    }
    if (!achados.length) return [];
    const comAno = achados.find((x) => x.ano);
    for (const x of achados) if (!x.ano && comAno) x.ano = comAno.ano - (x.mes > comAno.mes ? 1 : 0);
    for (const x of achados) if (!x.ano) x.ano = hoje.getFullYear() + (x.mes < hoje.getMonth() ? 1 : 0);
    const fim = new Date(achados[achados.length - 1].ano, achados[achados.length - 1].mes + 1, 0);
    if ((hoje - fim) / 864e5 > 60) {
      const antes = achados.map((x) => `${MESES_TX[x.mes]}/${x.ano}`).join(" a ");
      for (const x of achados) x.ano++;
      avisos.push(`${maiuscula1(antes)}: esse período já passou, então usei ${achados[achados.length - 1].ano}. Confira.`);
    }
    return achados;
  }
  // valores em reais da linha: o principal, o "por unidade" e o que vem depois do valor ("por condomínio", "fixo")
  function lerDinheiro(l) {
    const xs = []; const re = /(?:R\$\s*([\d.]+(?:,\d{1,2})?)|\b(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:,\d{1,2})?)\s*(?:reais|real)\b)(\s*(?:por|\/)\s*(?:unidade|unid\.?|un\.?)\b)?/gi; let m;
    while ((m = re.exec(l))) xs.push({ v: num(m[1] || m[2]), porUnid: !!m[3], fim: re.lastIndex });
    const principal = xs.find((x) => !x.porUnid) || null, unid = xs.find((x) => x.porUnid) || null;
    return { principal, unid, todos: xs };
  }
  const BANCOS = [["sicredi", "Sicredi"], ["sicoob", "Sicoob"], ["bradesco", "Bradesco"], ["itau", "Itaú"], ["santander", "Santander"], ["banco do brasil", "Banco do Brasil"], ["caixa", "Caixa"], ["inter\\b", "Inter"], ["safra", "Safra"], ["btg", "BTG"], ["unicred", "Unicred"], ["cora\\b", "Cora"], ["asaas", "Asaas"]];
  const bancosDe = (l) => { const t = sa(l); return BANCOS.filter(([k]) => new RegExp("\\b" + k).test(t)).map(([, n]) => n); };
  const semDinheiro = (l) => String(l).replace(/R\$\s*[\d.,]+/gi, " ").replace(/\b\d[\d.,]*\s*(reais|real)\b/gi, " ");
  function lerPagamento(o, l, t, din, data1, dia, hoje, d) {
    const x = t.match(/(\d+)\s*(x|vezes|parcelas)/); if (x) { o.parcelas = +x[1]; o.forma = "parcelado"; } else if (/\b(a|à) vista|\bavista/.test(t)) { o.parcelas = 1; o.forma = "vista"; }
    if (din.principal) { const porParc = /(\d+)\s*(x|vezes|parcelas)\s*(de|por|cada)?\s*(r\$|\d)/.test(t) || /parcela/.test(t) && !/total/.test(t); o.valor = porParc || (o.parcelas || 1) === 1 ? din.principal.v : din.principal.v / o.parcelas; o.totalDito = porParc ? (o.totalDito || 0) : din.principal.v; }
    if (data1) o.primeira = data1;
    if (dia) o.dia = dia;
    const ms = lerMeses(semDinheiro(l), hoje, d.avisos); if (ms.length && !data1) o.mesIni = ms[0];
  }
  // descrição de um serviço avulso ("Alteração de layout de e-mail de cobrança: R$ 2.500,00 em 3x…"): o texto antes do valor
  function descricaoDe(l, rotulo) {
    const base = limpa(String(rotulo || l.split(/R\$|\b\d/)[0] || "").replace(/[:\-–,;(]+\s*$/, ""));
    const t = sa(base);
    if (!base || !/[a-z]{3}/.test(t) || /^(valor|pagamento|parcel|venc|cobranca|inicio|come|todo dia|dia|a vista|total|preco|investimento|sendo|em|de)\b/.test(t)) return "";
    return maiuscula1(base);
  }
  function lerValor(l, d, hoje, rotulo) {
    const t = sa(l), din = lerDinheiro(l), datas = (l.match(/\d{1,2}\/\d{1,2}(?:\/\d{2,4})?/g) || []);
    const data1 = datas.length ? anoCerto(lerData(datas[0], hoje), hoje, d.avisos) : null;
    const depois = din.principal ? sa(l.slice(din.principal.fim)) : "";
    if (/bureau|por folha|folha impress|impress(ao|oes)/.test(t) && !/mensal(idade)? (do|da) (scc|scl)/.test(t)) { d.itens.push({ tipo: "bureau", valor: din.principal?.v || 0 }); return; }
    if (/liquida/.test(t)) { const bs = bancosDe(l); if (bs.length) d.bancos = bs; d.itens.push({ tipo: "liquidacao", valor: din.principal?.v || 0, bancos: bs }); return; }
    if (/baixa simples|\bbaixa\b|baixado|nao pago/.test(t) && din.principal) { d.itens.push({ tipo: "baixa", valor: din.principal.v }); return; }
    if (/check\s?pay/.test(t)) { d.itens.push({ tipo: "checkpay", valor: din.principal?.v || 0, porCond: /por cond/.test(t), fixo: /fixo/.test(t), comprovantes: /comprovante/.test(t), inicio: data1 }); return; }
    if (/whats/.test(t)) { d.itens.push({ tipo: "whatsapp", valor: din.principal?.v || 0, inicio: data1 }); return; }
    if (/personaliz/.test(t) && /\b(app|aplicativo)\b/.test(t)) {
      d.appPersonalizado = true;
      if (/mensal/.test(t)) d.itens.push({ tipo: "app_mensal", valor: din.principal?.v || 0, inicio: data1 });
      else { const x = t.match(/(\d+)\s*(x|vezes)/), parc = x ? +x[1] : 1, porParc = /(\d+)\s*(x|vezes)\s*(de)?\s*r\$/.test(t);
        const v = din.principal?.v || 0; d.itens.push({ tipo: "app", parcelas: parc, valorParcela: porParc ? v : v / parc, total: porParc ? v * parc : v, primeira: data1 }); }
      return;
    }
    if (/fidelidade|multa/.test(t)) { d.itens.push({ tipo: "fidelidade", txt: limpa(l) }); return; }
    // "todo dia 10" / "dia 10" (sem barra) e "começa (a cobrar) em fevereiro"
    const diaM = t.match(/\b(?:todo\s+)?dia\s+(\d{1,2})\b(?!\s*\/)/), dia = diaM ? +diaM[1] : null;
    const ehAdesao = /\bades|implant/.test(t) || (/parcela/.test(t) && !/mensal/.test(t));
    const soPagamento = !ehAdesao && !/mensal/.test(t) && RE_PAGAMENTO.test(t) && !/check|whats|app\b|aplicativo/.test(t);
    // serviço avulso com valor (comum no WO): vira uma linha própria, com o pagamento dele
    const desc = !ehAdesao && !/mensal/.test(t) && din.principal ? descricaoDe(l, rotulo) : "";
    if (desc) { const sv = { tipo: "servico", txt: desc, parcelas: 1, valor: 0, primeira: null }; lerPagamento(sv, l, t, din, data1, dia, hoje, d); d.itens.push(sv); d.ctxValor = "servico"; d._sv = sv; return; }
    if (soPagamento && d.ctxValor === "servico" && d._sv) { lerPagamento(d._sv, l, t, din, data1, dia, hoje, d); return; }
    if (ehAdesao || (soPagamento && d.ctxValor !== "mensal")) {
      d.ctxValor = "adesao";
      const a = d.adesao = d.adesao || { parcelas: 1, valor: 0, primeira: null, isento: false };
      if (/isent|gratis|sem custo|nao (tem|ha|havera) (adesao|custo)/.test(t)) a.isento = true;
      lerPagamento(a, l, t, din, data1, dia, hoje, d);
      return;
    }
    if (/mensal/.test(t) || (soPagamento && d.ctxValor === "mensal")) {
      d.ctxValor = "mensal";
      const meses = lerMeses(semDinheiro(l), hoje, d.avisos);
      if (dia && meses.length === 1 && !data1 && !/\bde\s+[a-z]+\s+a\b/.test(t)) { // "todo dia 10 a partir de março": vira a data
        const x = meses[0], dt = new Date(x.ano, x.mes, Math.min(dia, new Date(x.ano, x.mes + 1, 0).getDate()));
        if (!din.principal && !din.unid) { d.mensalVenc = dt; return; }
        meses.length = 0; d._dataMensal = dt;
      } else if (dia && !data1 && !meses.length && !din.principal) { d.mensalDia = dia; return; }
      if (!din.principal && !din.unid) { if (data1) d.mensalVenc = data1; else if (meses.length) d.itens.push({ tipo: "mensal", valor: 0, de: meses[0] }); return; }
      const ate = t.match(/ate\s*([\d.]+)\s*unidade/);
      d.itens.push({ tipo: "mensal", valor: din.principal?.v || 0, unid: din.unid?.v || 0, ateUnid: ate ? ate[1] : "", minimo: /minimo/.test(t) || !!din.unid,
        de: meses.length > 1 || /\bde\s+[a-z]+\s+a\b/.test(t) ? meses[0] : (meses[0] || null), ate: meses.length > 1 ? meses[meses.length - 1] : null, inicio: meses.length ? null : (data1 || d._dataMensal || null), depois });
      d._dataMensal = null;
      return;
    }
    if (din.principal) { d.itens.push({ tipo: "outro", txt: maiuscula1(limpa(rotulo || l.replace(/R\$\s*[\d.,]+.*$/, "").replace(/[:\-–]\s*$/, ""))), valor: din.principal.v, depois: limpa(l.slice(din.principal.fim)) }); return; }
    d.naoEntendi.push(l);
  }

  function lerMensagem(texto, hoje) {
    hoje = hoje || new Date();
    const d = { cliente: "", fantasia: "", doc: "", cnpj: "", logradouro: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "", cep: "", telefone: "", celular: "", inscricao: "",
      consultor: "", resp: { nome: "", cpf: "", email: "" }, testemunhas: [], adesao: null, mensal: null, mensalVenc: null, itens: [], appPersonalizado: false, avisos: [], naoEntendi: [] };
    let atual = null, proximo = null; // pessoa do bloco atual; papel anunciado ("Testemunha:" sozinho na linha)
    const pessoa = (nome, papel) => {
      papel = papel || proximo; proximo = null;
      if (papel !== "test" && (papel === "resp" || !d.resp.nome)) { if (d.resp.nome && papel !== "resp") return pessoa(nome, "test"); d.resp.nome = nome; atual = d.resp; return atual; }
      const t = { nome, cpf: "", email: "" }; d.testemunhas.push(t); atual = t; return t;
    };
    const daPessoa = (campo, v) => { // CPF ou e-mail sem dizer de quem: da pessoa do bloco; senão do responsável
      if (atual && !atual[campo]) { atual[campo] = v; return; }
      if (!d.resp[campo]) { d.resp[campo] = v; return; }
      const t = d.testemunhas.find((x) => !x[campo]); if (t) t[campo] = v; else d.naoEntendi.push(v);
    };
    const fone = (v) => { const f = fmtFone(v); if (ehCelular(v) ? !d.celular : d.telefone) { if (!d.celular) d.celular = f; else if (!d.telefone) d.telefone = f; } else d.telefone = f; };
    const empresa = (v) => { if (!d.cliente) d.cliente = v; };
    let primeira = true;
    for (const bruta of String(texto || "").split(/\r?\n/)) {
      const negrito = /^\s*[*_].*[*_]\s*$/.test(bruta);
      const l = limpa(bruta.replace(/^[\s\-*•·–_>]+/, "").replace(/[*_]+\s*$/, "").replace(/\*/g, ""));
      if (!l) { atual = null; continue; }
      const ehPrimeira = primeira; primeira = false;
      const m = l.match(/^([^:]{2,60}?):\s*(.*)$/);
      const k = m ? sa(m[1]) : "", v = m ? limpa(m[2]) : "";
      // saudação / pedido ("Lua, favor preparar o termo do cliente X")
      if (/^(lua|ola|oi|bom dia|boa tarde|boa noite|segue|seguem|favor)\b/.test(sa(l))) { const c = l.match(/\bcliente\s+(.+?)\s*[:.]?$/i); if (c) empresa(c[1]); continue; }
      if (m && !RE_DINHEIRO.test(m[1]) && !/^https?$/i.test(m[1])) {
        const ehTest = /testemunha/.test(k);
        if (!v) { // cabeçalho: "Testemunha:", "Responsável:", "SCC Online:"
          if (ehTest) proximo = "test"; else if (/responsavel|proprietario|socio|dono|sindic|representante|contratante/.test(k)) proximo = "resp";
          atual = null; continue;
        }
        if (RE_DINHEIRO.test(v) || (/mensal|\bades|parcela|parcelado|pagamento|cobranca|inicio|comeca|vencimento|valor|check|fidelidade|multa|implant|treinamento|isent|a vista/.test(k) && !/(telefone|fone|celular|cpf|cnpj|e-?mail)/.test(k))) { lerValor(l, d, hoje, m[1]); continue; }
        if (/whats/.test(k) && docSo(v).length >= 10) { fone(v); continue; }
        if (/endereco|logradouro/.test(k) && !/eletronico/.test(k)) { Object.assign(d, Object.fromEntries(Object.entries(lerEndereco(v)).filter(([, x]) => x))); continue; }
        if (/^cep$/.test(k)) { d.cep = fmtCep(v); continue; }
        if (/^bairro/.test(k)) { d.bairro = v; continue; }
        if (/^(cidade|municipio)/.test(k)) { const cu = v.match(/^(.+?)\s*[\/-]\s*([A-Z]{2})$/); if (cu) { d.cidade = cu[1]; d.uf = cu[2]; } else d.cidade = v; continue; }
        if (/^(uf|estado)$/.test(k)) { d.uf = v.toUpperCase().slice(0, 2); continue; }
        if (/^(numero|n[ºo°])$/.test(k)) { d.numero = v; continue; }
        if (/^complemento/.test(k)) { d.complemento = v; continue; }
        if (/consultor|vendedor|agente comercial/.test(k)) { d.consultor = v; continue; }
        if (/^modulos?( contratados?)?$/.test(k)) { d.moduloContratado = v.replace(/\.$/, ""); d.modulosMsg = v.replace(/\.$/, "").split(/\s*,\s*|\s+e\s+/).map(limpa).filter(Boolean); continue; }
        if (/^bancos?$/.test(k)) { const bs = bancosDe(v); if (bs.length) d.bancos = bs; continue; }
        if (/razao social/.test(k)) { d.cliente = v; continue; }
        if (/nome fantasia|fantasia/.test(k)) { d.fantasia = v; continue; }
        if (/nome (da|do) (empresa|cliente|administradora|imobiliaria|construtora|condominio)|^cliente$|^empresa$|^administradora$/.test(k)) { empresa(v); continue; }
        if (/\bcnpj\b/.test(k) && !/cpf/.test(k)) { d.cnpj = fmtDoc(v); continue; }
        if (/cpf ?\/ ?cnpj|cnpj ?\/ ?cpf/.test(k)) { const n = docSo(v); if (n.length === 14) d.cnpj = fmtDoc(v); else daPessoa("cpf", fmtDoc(v)); continue; }
        if (/\bcpf\b/.test(k)) { if (ehTest) { const t = d.testemunhas.find((x) => !x.cpf) || pessoa("", "test"); t.cpf = fmtDoc(v); } else if (/responsavel|proprietario|socio/.test(k)) d.resp.cpf = fmtDoc(v); else daPessoa("cpf", fmtDoc(v)); continue; }
        if (/e-?mail/.test(k)) { const em = (v.match(RE_EMAIL) || [v])[0]; if (ehTest) { const t = d.testemunhas.find((x) => !x.email) || pessoa("", "test"); t.email = em; } else if (/responsavel|proprietario|socio/.test(k)) d.resp.email = em; else daPessoa("email", em); continue; }
        if (/inscricao municipal|^im$/.test(k)) { d.inscricao = v; continue; }
        if (/celular|telefone|fone|contato tel/.test(k) && docSo(v).length >= 8) { fone(v); continue; }
        if (ehTest || /proprietario|responsavel|socio|dono|sindic|representante|contratante|^nome( completo)?$|assinante/.test(k)) {
          const cpf = v.match(RE_CPF), em = v.match(RE_EMAIL);
          const nome = limpa(v.replace(RE_CPF, "").replace(RE_EMAIL, "").replace(/\bcpf\b[:\s]*/i, "").replace(/[,;|–—-]+\s*$/, "").replace(/\s[,;|–—-]\s/g, " "));
          const p = pessoa(nome, ehTest ? "test" : /\bnome\b/.test(k) ? null : "resp"); if (cpf) p.cpf = cpf[0]; if (em) p.email = em[0];
          continue;
        }
        if (/produto|sistema|^scc|^scl|^wo$|^sfp/.test(k)) continue;
      }
      // linha sem rótulo: reconhece pelo formato
      const so = docSo(l);
      if (RE_CNPJ.test(l) && so.length === 14 && l.replace(RE_CNPJ, "").replace(/\bcnpj\b[:\s]*/i, "").trim().length < 3) { d.cnpj = fmtDoc(l.match(RE_CNPJ)[0]); continue; }
      if (/^(cpf[:\s]*)?\d{3}\.?\d{3}\.?\d{3}-?\d{2}$/i.test(l)) { daPessoa("cpf", fmtDoc(l)); continue; }
      if (RE_EMAIL.test(l) && l.replace(RE_EMAIL, "").replace(/e-?mail[:\s]*/i, "").trim().length < 3) { daPessoa("email", l.match(RE_EMAIL)[0]); continue; }
      if (/^[\d\s()+.\-]+$/.test(l) && so.length >= 10 && so.length <= 13) { fone(l); continue; }
      if (RE_DINHEIRO.test(l) || /\b(isent[ao]|mensalidade|fidelidade|multa)\b/i.test(l) || RE_PAGAMENTO.test(l)) { lerValor(l, d, hoje); continue; }
      if (RE_LOGRADOURO.test(l) || (/\b\d{2}\.?\d{3}-\d{3}\b/.test(l) && /,/.test(l))) { Object.assign(d, Object.fromEntries(Object.entries(lerEndereco(l)).filter(([, x]) => x))); continue; }
      const c = l.match(/\bcliente\s+(.+?)\s*[:.]?$/i); if (c) { empresa(c[1]); continue; }
      if (/^[A-Za-zÀ-ÿ0-9'.&\s\/-]+$/.test(l) && l.length <= 90) {
        const caps = l === l.toUpperCase() && /[A-Z]/.test(l);
        if (!d.cliente && (RE_EMPRESA.test(l) || ((negrito || caps) && ehPrimeira))) { d.cliente = l; continue; }
        if (ehNomeDePessoa(l) && !RE_EMPRESA.test(l)) { pessoa(l); continue; }
        if (!d.cliente && ehPrimeira) { d.cliente = l; continue; }
      }
      d.naoEntendi.push(l);
    }
    d.doc = d.cnpj || (!d.cliente || d.cliente === d.resp.nome ? d.resp.cpf : "");
    d.testemunhas = d.testemunhas.filter((t) => t.nome || t.cpf || t.email);
    // compatibilidade: a primeira mensalidade também fica em d.mensal
    const m1 = d.itens.find((x) => x.tipo === "mensal");
    if (m1) d.mensal = { valor: m1.valor, inicio: m1.inicio || d.mensalVenc || null, mes: m1.de ? m1.de.mes : null };
    return d;
  }
  // completa as datas: parcelas mês a mês a partir da primeira
  function calcular(d, hoje) {
    hoje = hoje || new Date();
    const a = d.adesao, m = d.mensal;
    if (a && a.totalDito && (a.parcelas || 1) > 1) a.valor = Math.round(a.totalDito / a.parcelas * 100) / 100; // "R$ 1.200,00" e depois "em 4x"
    if (a && !a.primeira && a.mesIni) { const x = a.mesIni, dia = a.dia || d.mensalDia; if (dia) a.primeira = new Date(x.ano, x.mes, Math.min(dia, new Date(x.ano, x.mes + 1, 0).getDate())); }
    if (a && a.primeira) a.datas = Array.from({ length: a.parcelas || 1 }, (_, i) => maisMeses(a.primeira, i));
    if (a) a.total = a.isento ? 0 : (a.valor || 0) * (a.parcelas || 1);
    for (const x of d.itens || []) if (x.tipo === "servico") {
      if (x.totalDito && (x.parcelas || 1) > 1) x.valor = Math.round(x.totalDito / x.parcelas * 100) / 100;
      if (!x.primeira && x.mesIni && x.dia) x.primeira = new Date(x.mesIni.ano, x.mesIni.mes, Math.min(x.dia, new Date(x.mesIni.ano, x.mesIni.mes + 1, 0).getDate()));
      if (x.primeira) x.datas = Array.from({ length: x.parcelas || 1 }, (_, i) => maisMeses(x.primeira, i));
    }
    for (const x of d.itens || []) if (x.tipo === "app" && x.primeira) x.datas = Array.from({ length: x.parcelas || 1 }, (_, i) => maisMeses(x.primeira, i));
    if (m && !m.inicio && m.mes != null) {
      const dia = a?.primeira ? a.primeira.getDate() : 10, base = a?.primeira || hoje;
      let ano = base.getFullYear(); if (m.mes < base.getMonth()) ano++;
      m.inicio = new Date(ano, m.mes, Math.min(dia, new Date(ano, m.mes + 1, 0).getDate()));
    }
    return d;
  }

  /* ------------------------------------------------------------ 2. as linhas da tabela de valores */
  const MODULOS_SCC = ["SCC Online", "Emissão de NFSe", "Integração Bancária", "Boleto por e-mail", "EFD Reinf"];
  // textos de cada produto, como estão no modelo do termo
  // jeito de cada produto, como está no modelo do termo
  //   modulos: linha "Módulos contratados" (null = o modelo não tem); adesaoSempre: a linha da adesão aparece mesmo sem valor ("Isenta")
  //   titulo: o que vem antes de "- FORMULÁRIO DE ADESÃO"; semCabecalho: o modelo não tem Proposta Nº / Consultor; exigeMensal: avisa se faltar mensalidade
  const OBS_BUREAU = ["Obs.: As cobranças de cada mês são referentes às impressões realizadas no mês anterior.", "Obs2.: Todos os boletos que forem postados no correio, serão postados pela PRG no correio do Gonzaga."];
  function cfgProduto(produto) {
    const p = produto || "SCC Online";
    if (/scl/i.test(p)) return { chave: "scl", titulo: p, modulos: ["SCL Online", "Emissão de NFSe", "Integração Bancária"], adesao: "Valor de adesão + Treinamento", mensal: "Mensalidade da cessão de direito de uso", mensalAntes: true, adesaoSempre: true, exigeMensal: true };
    if (/integra/i.test(p)) return { chave: "ib", titulo: "WorkOffice", modulos: null, adesao: "Valor de adesão", adesaoIb: true, mensal: "Mensalidade cessão de direito de uso workoffice", mensalIb: true, adesaoSempre: true, exigeMensal: true, semCabecalho: true };
    // Bureau e DirectBank: exatamente as linhas do modelo (sem adesão, textos fixos); só os valores mudam
    if (/bureau/i.test(p)) return { chave: "bureau", titulo: "SCC Online", modulos: null, adesao: "Valor de adesão", mensal: "Mensalidade", adesaoSempre: false, semAdesao: true, soModelo: true, exigeMensal: false };
    if (/direct/i.test(p)) return { chave: "directbank", titulo: "Directbank", modulos: null, adesao: "Valor de adesão", mensal: "Mensalidade", adesaoSempre: false, semAdesao: true, soModelo: true, exigeMensal: false };
    // WO: depende do que o cliente contratou (módulos da mensagem, mensalidade, adesão e/ou serviços avulsos)
    if (/^wo\b|workoffice/i.test(p)) return { chave: "wo", titulo: "WorkOffice", modulos: "mensagem", adesao: "Valor de adesão", adesaoWo: true, mensal: "Mensalidade da cessão de direito de uso", mensalWo: true, mensalAntes: true, adesaoSeTiverMensal: true, exigeMensal: false };
    const scc = /scc/i.test(p);
    return { chave: scc ? "scc" : "outro", titulo: p, modulos: scc ? MODULOS_SCC : [p], adesao: `Valor de adesão ${p} + Treinamento`, mensal: `Mensalidade ${p}`, mensalAntes: false, adesaoSempre: true, exigeMensal: true };
  }
  const textos = cfgProduto;
  function modulosPadrao(produto, app) {
    const c = cfgProduto(produto); if (!c.modulos || c.modulos === "mensagem") return null;
    const xs = [...c.modulos]; if (c.chave === "scc" && app) xs.splice(1, 0, "APP Omeupredio Personalizado"); return xs;
  }
  const mesAno = (x) => `${MESES_TX[x.mes]}/${x.ano}`;
  // à vista: "(à vista, com vencimento em 10/02/2027)"; parcelado: "(4 vezes de R$ 300,00 sendo os vencimentos nos dias 10/02/2027, … e 10/05/2027)"
  function textoAdesao(d) {
    const a = d.adesao, c = textos(d.produto), rot = c.adesao;
    if (!a || a.isento || !(a.valor > 0)) return { txt: rot, val: "Isenta" };
    const datas = (a.datas || []).map(dataBR), n = a.parcelas || 1;
    let txt;
    if (c.adesaoWo) { // "Valor de adesão (Pagamento à vista, sendo o vencimento no dia 05/05/2026)."
      txt = n > 1 ? `Pagamento em ${n} parcelas de ${reais(a.valor)}${datas.length ? `, sendo os vencimentos nos dias ${juntaE(datas)}` : a.mesIni ? `, com vencimentos mensais a partir de ${mesAno(a.mesIni)}` : ""}`
        : `Pagamento à vista${datas.length ? `, sendo o vencimento no dia ${datas[0]}` : a.mesIni ? `, com vencimento em ${mesAno(a.mesIni)}` : ""}`;
      return { txt: `${rot} (${txt}).`, val: reais(a.totalDito || (a.valor || 0) * n) };
    }
    if (c.adesaoIb) {
      txt = n > 1 ? `Pagamento em ${n} parcelas de ${reais(a.valor)}${datas.length ? ` sendo os vencimentos nos dias ${juntaE(datas)}` : a.mesIni ? `, com vencimentos mensais a partir de ${mesAno(a.mesIni)}` : ""}`
        : `Pagamento à vista${datas.length ? `, com vencimento em ${datas[0]}` : a.mesIni ? `, com vencimento em ${mesAno(a.mesIni)}` : ""}`;
      return { txt: `${rot} (${txt}).`, val: reais((a.valor || 0) * n) };
    }
    if (n > 1) txt = `${n} vezes de ${reais(a.valor)}${datas.length ? ` sendo os vencimentos nos dias ${juntaE(datas)}` : a.mesIni ? `, com vencimentos mensais a partir de ${mesAno(a.mesIni)}` : ""}`;
    else txt = `à vista${datas.length ? `, com vencimento em ${datas[0]}` : a.mesIni ? `, com vencimento em ${mesAno(a.mesIni)}` : ""}`;
    return { txt: `${rot} (${txt})`, val: reais((a.valor || 0) * n) };
  }
  // linhas = [{ txt, val, tipo }]: módulos, adesão (sempre), mensalidades, app personalizado, CheckPay, WhatsApp, outros, fidelidade
  function montarLinhas(d, op = {}) {
    const p = d.produto || "SCC Online", app = !!(d.appPersonalizado || op.appPersonalizado), L = [];
    const tx = textos(p);
    const mods = tx.modulos === "mensagem" ? (d.modulosMsg && d.modulosMsg.length ? d.modulosMsg : null)
      : tx.modulos ? op.modulos || (Array.isArray(d.modulos) && d.modulos.length ? d.modulos : null) || modulosPadrao(p, app) : null;
    if (mods) L.push({ tipo: "modulos", txt: `Módulos contratados: ${juntaE(mods)}.`, val: "" });
    const temMensal = (d.itens || []).some((x) => x.tipo === "mensal") || !!d.mensalVenc || !!(d.mensal && d.mensal.valor);
    const temAdesao = !tx.semAdesao && (tx.adesaoSempre || (d.adesao && (d.adesao.valor > 0 || d.adesao.isento)) || (tx.adesaoSeTiverMensal && (temMensal || !!mods)));
    const a = { tipo: "adesao", ...textoAdesao(d) };
    if (temAdesao && !tx.mensalAntes) L.push(a);
    const itens = d.itens || [];
    // termo antigo (salvo antes das linhas): só tinha uma mensalidade em d.mensal
    if (!d.itens && d.mensal && (d.mensal.valor || d.mensal.inicio)) itens.push({ tipo: "mensal", valor: d.mensal.valor || 0, inicio: d.mensal.inicio ? new Date(d.mensal.inicio) : null });
    const mensais = tx.soModelo ? [] : itens.filter((x) => x.tipo === "mensal");
    mensais.forEach((x, i) => {
      let quando = "";
      if (x.de && x.ate) quando = ` de ${MESES_TX[x.de.mes]} a ${mesAno(x.ate)}`;
      else if (x.de) quando = ` a partir de ${mesAno(x.de)}`;
      else if (x.inicio) quando = ` a partir de ${dataBR(x.inicio)}`;
      if (i === 0 && d.mensalVenc) quando = quando ? `${quando}, com vencimento a partir de ${dataBR(d.mensalVenc)}` : ` a partir de ${dataBR(d.mensalVenc)}`;
      let txt = `${tx.mensal}${tx.mensalWo && mods ? " dos módulos acima mencionados" : ""}${quando}.`;
      if (tx.mensalIb) { // "Mensalidade cessão de direito de uso workoffice. Módulo contratado: … Gerar cobrança mensal a partir de 05/05/2026."
        const ini = x.inicio || (i === 0 && d.mensalVenc) || null;
        txt = `${tx.mensal}. Módulo contratado: ${d.moduloContratado || "Construtora e gestor (Integração bancária)"}.${ini ? ` Gerar cobrança mensal a partir de ${dataBR(ini)}.` : x.de ? ` Gerar cobrança mensal a partir de ${mesAno(x.de)}.` : ""}`;
      }
      if (x.unid) txt += ` Sendo ${reais(x.unid)} por unidade${x.ateUnid ? `, valor fixo até ${x.ateUnid} unidades` : ""}.`;
      L.push({ tipo: "mensal", txt, val: x.valor ? reais(x.valor) + (x.minimo ? " mínimo" : "") : "" });
    });
    if (temAdesao && tx.mensalAntes) L.push(a);
    if (tx.mensalIb && !mensais.length && d.mensalVenc) L.push({ tipo: "mensal", txt: `${tx.mensal}. Módulo contratado: ${d.moduloContratado || "Construtora e gestor (Integração bancária)"}. Gerar cobrança mensal a partir de ${dataBR(d.mensalVenc)}.`, val: "" });
    // Bureau: valor por folha impressa e as duas observações do modelo
    const bureau = itens.filter((y) => y.tipo === "bureau");
    if (tx.chave === "bureau" || bureau.length) {
      L.push({ tipo: "bureau", txt: "Bureau de impressão (Valor por Folha impressa).", val: bureau[0]?.valor ? reais(bureau[0].valor) : "" });
      if (tx.chave === "bureau") for (const o of OBS_BUREAU) L.push({ tipo: "obs", txt: o, val: "" });
    }
    // DirectBank: tarifas de liquidação normal e de baixa simples
    const liq = itens.find((y) => y.tipo === "liquidacao"), baixa = itens.find((y) => y.tipo === "baixa");
    if (tx.chave === "directbank" || liq || baixa) {
      const bancos = tx.soModelo ? ["Sicredi", "Bradesco", "Itaú"] : (liq && liq.bancos && liq.bancos.length ? liq.bancos : d.bancos && d.bancos.length ? d.bancos : ["Sicredi", "Bradesco", "Itaú"]);
      const ouE = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(", ") + " ou " + xs[xs.length - 1] : xs[0]);
      L.push({ tipo: "liquidacao", txt: `Tarifa sobre cobrança Liquidação Normal (boletos emitidos via ${ouE(bancos)}). Os valores unitários de tarifa de cada condomínio estão no documento anexo a este contrato.`, val: liq?.valor ? reais(liq.valor) : "" });
      L.push({ tipo: "baixa", txt: "Tarifa sobre cobrança Baixa Simples (por boleto baixado ou não pago).", val: baixa?.valor ? reais(baixa.valor) : "" });
    }
    if (tx.soModelo) return L.filter((l) => ["bureau", "obs"].includes(l.tipo) ? tx.chave === "bureau" : ["liquidacao", "baixa"].includes(l.tipo) ? tx.chave === "directbank" : false);
    for (const x of itens.filter((y) => y.tipo === "app")) {
      const datas = (x.datas || []).map(dataBR);
      const forma = x.parcelas > 1 ? ` - Forma de pagamento: ${x.parcelas} vezes de ${reais(x.valorParcela)}${datas.length ? `, com vencimentos mensais nas seguintes datas: ${juntaE(datas)}` : ""}.` : datas.length ? ` - Vencimento em ${datas[0]}.` : "";
      L.push({ tipo: "app", txt: `Personalização do APP Omeuprédio Plus para iOS e Android${forma}`, val: x.total ? reais(x.total) : "" });
    }
    for (const x of itens.filter((y) => y.tipo === "app_mensal"))
      L.push({ tipo: "app_mensal", txt: `Mensalidade do APP Personalizado (inclui as atualizações e melhorias desenvolvidas conforme planejamento da empresa contratada no APP Omeuprédio Plus)${x.inicio ? `. Gerar cobrança a partir de ${dataBR(x.inicio)}` : ""}.`, val: x.valor ? reais(x.valor) : "" });
    if (app && itens.some((y) => y.tipo === "app" || y.tipo === "app_mensal"))
      L.push({ tipo: "nota_app", txt: "Importante: O investimento não inclui a personalização do portal Omeuprédio, apenas do aplicativo (iOS e Android). Os usuários do aplicativo não precisarão colocar o código da administradora, apenas o login e senha. O logo e as cores da administradora serão utilizados no aplicativo personalizado.", val: "" });
    for (const x of itens.filter((y) => y.tipo === "checkpay"))
      L.push({ tipo: "checkpay", txt: `Valor mensal CheckPay${x.comprovantes ? " + Comprovantes" : ""}${x.inicio ? ` a partir de ${dataBR(x.inicio)}.` : ""}`, val: x.valor ? reais(x.valor) + (x.porCond ? " por condomínio" : x.fixo ? " fixo" : "") : "" });
    for (const x of itens.filter((y) => y.tipo === "whatsapp"))
      L.push({ tipo: "whatsapp", txt: `Valor mensal WhatsApp${x.inicio ? ` a partir de ${dataBR(x.inicio)}` : ""}`, val: x.valor ? reais(x.valor) : "" });
    // serviços avulsos: "Alteração de layout de e-mail de cobrança. (Gerar cobrança de R$ 833,33 nos dias 10/08/2026, 10/09/2026 e 10/10/2026)"
    for (const x of itens.filter((y) => y.tipo === "servico")) {
      const n = x.parcelas || 1, datas = (x.datas || []).map(dataBR), base = x.txt.replace(/\.$/, "") + ".";
      let txt = base;
      if (datas.length) txt = `${base} (Gerar cobrança de ${reais(x.valor)} ${datas.length > 1 ? `nos dias ${juntaE(datas)}` : `no dia ${datas[0]}`})`;
      else if (n > 1) txt = `${base} (Gerar cobrança em ${n} vezes de ${reais(x.valor)}${x.mesIni ? ` a partir de ${mesAno(x.mesIni)}` : ""})`;
      else if (x.mesIni) txt = `${base} (Gerar cobrança em ${mesAno(x.mesIni)})`;
      L.push({ tipo: "servico", txt, val: x.totalDito ? reais(x.totalDito) : x.valor ? reais(x.valor * n) : "" });
    }
    for (const x of itens.filter((y) => y.tipo === "outro")) L.push({ tipo: "outro", txt: x.txt, val: reais(x.valor) + (x.depois ? " " + x.depois : "") });
    for (const x of itens.filter((y) => y.tipo === "fidelidade")) L.push({ tipo: "fidelidade", txt: x.txt, val: "" });
    return L;
  }

  /* ------------------------------------------------------------ 3. cartão CNPJ (texto do PDF da Receita) */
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
  // razão social que é só o nome de uma pessoa (empresário individual): melhor usar o nome da empresa, se houver
  const razaoEhPessoa = (razao, fantasia) => !!razao && !RE_EMPRESA.test(razao) && /^[A-ZÀ-Ý' ]+( \d{11})?$/.test(razao.trim()) && !!fantasia && RE_EMPRESA.test(fantasia);

  /* ------------------------------------------------------------ 4. preencher o modelo */
  const filhos = (el, nome) => Array.from(el.childNodes).filter((n) => n.nodeType === 1 && n.localName === nome);
  const todos = (el, nome) => Array.from(el.getElementsByTagNameNS(NS_W, nome));
  const textoP = (p) => todos(p, "t").map((t) => t.textContent).join("");
  // tira os ids de parágrafo (copiados ficariam repetidos)
  function semIds(el) {
    const xs = [el, ...Array.from(el.getElementsByTagName("*"))];
    for (const x of xs) { if (x.removeAttributeNS) { x.removeAttributeNS(NS_W14, "paraId"); x.removeAttributeNS(NS_W14, "textId"); } }
    return el;
  }
  // deixa o parágrafo com um texto só, mantendo a formatação do primeiro pedaço
  function poeTexto(doc, p, texto) {
    const rs = filhos(p, "r"); let r = rs.find((x) => todos(x, "t").length) || rs[0];
    if (!r) { r = doc.createElementNS(NS_W, "w:r"); const rp = filhos(p, "pPr")[0] && filhos(filhos(p, "pPr")[0], "rPr")[0]; if (rp) r.appendChild(rp.cloneNode(true)); p.appendChild(r); }
    for (const x of filhos(p, "r")) if (x !== r) p.removeChild(x);
    for (const x of Array.from(r.childNodes)) if (x.localName !== "rPr") r.removeChild(x);
    const t = doc.createElementNS(NS_W, "w:t"); t.setAttribute("xml:space", "preserve"); t.textContent = texto; r.appendChild(t);
    for (const x of filhos(p, "hyperlink").concat(filhos(p, "proofErr"))) p.removeChild(x);
  }
  // célula: 1º parágrafo é o nome do campo; o resto é o valor (uma linha por parágrafo)
  function poeValor(doc, tc, linhas, semRotulo, baseP) {
    const ps = filhos(tc, "p"), rot = semRotulo ? null : ps[0], vals = semRotulo ? ps : ps.slice(1);
    let modelo = baseP || vals.find((p) => textoP(p).trim()) || vals[0];
    if (!modelo) { modelo = rot.cloneNode(true); for (const sz of todos(modelo, "sz").concat(todos(modelo, "szCs"))) sz.parentNode.removeChild(sz); for (const x of todos(modelo, "pStyle")) x.parentNode.removeChild(x); tc.appendChild(modelo); }
    const base = semIds(modelo.cloneNode(true));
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
  // quem assina: responsável e testemunhas com nome; o CPF fica na mesma linha do nome
  function quemAssina(d) {
    const xs = [];
    if (d.resp?.nome || d.resp?.cpf || d.resp?.email) xs.push({ papel: "Responsável", ...d.resp });
    for (const t of d.testemunhas || []) if (t.nome || t.cpf || t.email) xs.push({ papel: "Testemunha", ...t });
    return xs;
  }
  function linhasDe(chave, d) {
    const qs = quemAssina(d);
    switch (chave) {
      case "contato": return qs.map((q) => `${q.papel}: ${q.nome || ""}`.trim());
      case "cpfs": { const xs = qs.map((q) => q.cpf || ""); while (xs.length && !xs[xs.length - 1]) xs.pop(); return xs; }
      case "emails": return qs.filter((q) => q.email).map((q) => `${q.papel}: ${q.email}`);
      default: return d[chave] ? [String(d[chave])] : [];
    }
  }
  // refaz a tabela de valores (a que começa com "Módulos contratados") com as linhas revisadas
  function refazValores(doc, tblModulos, linhas) {
    const trs = filhos(tblModulos, "tr"), trMod = trs.find((tr) => /^modulos contratados/.test(sa(textoP(tr)).trim()));
    const comValor = trs.filter((tr) => tr !== trMod && filhos(tr, "tc").length >= 2);
    const modelo = comValor.find((tr) => /^mensalidade/.test(sa(textoP(filhos(tr, "tc")[0])).trim())) || comValor.find((tr) => textoP(filhos(tr, "tc")[1]).trim()) || comValor[0] || trMod;
    const baseLinha = semIds(modelo.cloneNode(true)), baseMod = trMod ? semIds(trMod.cloneNode(true)) : baseLinha;
    for (const tr of trs) tblModulos.removeChild(tr);
    const feitos = [];
    for (const l of linhas) {
      const tr = (l.tipo === "modulos" ? baseMod : baseLinha).cloneNode(true), tcs = filhos(tr, "tc");
      poeValor(doc, tcs[0], String(l.txt || "").split(/\n/), true);
      if (tcs[1]) poeValor(doc, tcs[1], [String(l.val || "")], true);
      tblModulos.appendChild(tr); feitos.push(tr);
    }
    return new Set(feitos);
  }
  async function preencherTermo(modelo, d, op = {}) {
    const JSZip = op.JSZip || raiz.JSZip, DP = op.DOMParser || raiz.DOMParser, XS = op.XMLSerializer || raiz.XMLSerializer;
    const zip = await JSZip.loadAsync(modelo), xml = await zip.file("word/document.xml").async("string");
    const doc = new DP().parseFromString(xml, "application/xml"), avisos = [], usados = new Set();
    const linhas = Array.isArray(d.linhas) && d.linhas.length ? d.linhas : montarLinhas(d);
    let pular = new Set();
    const tcMod = todos(doc, "tc").find((tc) => /^modulos contratados/.test(sa(textoP(tc)).trim()));
    const rotTc = (tc) => sa(textoP(filhos(tc, "p")[0] || tc)).replace(/\s+/g, " ").trim();
    // sem "Módulos contratados": a última tabela de duas colunas que não tem nome de campo (a tabela de valores)
    const tblVal = tcMod ? tcMod.parentNode.parentNode : todos(doc, "tbl").reverse().find((tb) => { const trs = filhos(tb, "tr");
      return trs.length && trs.every((tr) => filhos(tr, "tc").length <= 2) && trs.some((tr) => filhos(tr, "tc").length === 2) && !trs.some((tr) => filhos(tr, "tc").some((tc) => CAMPOS.some(([re]) => re.test(rotTc(tc))))); });
    if (tblVal) { pular = refazValores(doc, tblVal, linhas); usados.add("valores"); }
    // célula dos e-mails sem nenhum texto no modelo: a que fica na mesma linha do "Telefone" e não tem nome de campo
    const rotDe = (tc) => sa(textoP(filhos(tc, "p")[0] || tc)).replace(/\s+/g, " ").trim();
    const celEmails = new Set();
    for (const tr of todos(doc, "tr")) {
      const tcs = filhos(tr, "tc"); if (!tcs.some((tc) => /^telefone$/.test(rotDe(tc)))) continue;
      for (const tc of tcs) if (!rotDe(tc) || /^(responsavel|testemunha)\s*:/.test(rotDe(tc))) celEmails.add(tc);
    }
    // os e-mails ficam com a mesma letra e o mesmo espaçamento dos nomes do "Contato"
    const tcContato = todos(doc, "tc").find((tc) => /^contato$/.test(rotDe(tc)));
    const pNome = tcContato ? filhos(tcContato, "p").slice(1).find((p) => textoP(p).trim()) || filhos(tcContato, "p")[1] : null;
    const baseEmail = pNome ? pNome.cloneNode(true) : null;
    const emails = (tc) => { poeValor(doc, tc, linhasDe("emails", d), true, baseEmail); usados.add("emails"); };
    for (const tc of todos(doc, "tc")) {
      const tr = tc.parentNode; if (pular.has(tr)) continue;
      if (celEmails.has(tc)) { emails(tc); continue; }
      const ps = filhos(tc, "p"); if (!ps.length) continue;
      const rot = sa(textoP(ps[0])).replace(/\s+/g, " ").trim(), tudo = ps.map(textoP).join(" ");
      // e-mails: célula sem nome de campo, com "Responsável: …@…" (ou só "Responsável:" / "Testemunha:", no modelo em branco)
      const ehCampo = CAMPOS.some(([re]) => re.test(rot));
      if (!ehCampo && !/^(e-?mail|endereco eletronico)/.test(rot) && (/@/.test(tudo) || ps.some((p) => /^(responsavel|testemunha)\s*:/.test(sa(textoP(p)).trim())))) { emails(tc); continue; }
      if (/^(e-?mail|endereco eletronico)/.test(rot)) { poeValor(doc, tc, linhasDe("emails", d)); usados.add("emails"); continue; }
      const c = CAMPOS.find(([re]) => re.test(rot)); if (!c) continue;
      poeValor(doc, tc, linhasDe(c[1], d)); usados.add(c[1]);
    }
    if (!usados.has("cliente")) avisos.push("Não achei o campo Razão social no modelo.");
    if (!usados.has("valores")) avisos.push("Não achei a tabela de valores no modelo.");
    if (!usados.has("emails") && quemAssina(d).some((q) => q.email)) avisos.push("Não achei onde vão os e-mails no modelo.");
    zip.file("word/document.xml", new XS().serializeToString(doc));
    const arquivo = await zip.generateAsync({ type: op.tipo || "blob", mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
    return { arquivo, avisos, nome: `Termo de adesão - ${d.produto || "SCC Online"} - ${d.cliente || "cliente"}` };
  }

  const api = { lerMensagem, calcular, montarLinhas, modulosPadrao, cfgProduto, lerEndereco, lerCartaoCnpj, razaoEhPessoa, preencherTermo, quemAssina, dataBR, reais, fmtDoc, fmtCep, fmtFone, lerData, maisMeses };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else raiz.Termos = api;
})(typeof window !== "undefined" ? window : globalThis);
