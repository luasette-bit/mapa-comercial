/* Mapa Comercial · PRG Software · Grupo WorkOffice
   Sistema de mapeamento de administradoras de condomínio.
   Dados: Supabase (projeto "Comercial PRG"). A busca nas fontes públicas roda na função buscar-administradoras. */
(() => {
  "use strict";
  const SUPABASE_URL = "https://zdbhuztsvotujmwxeycq.supabase.co";
  const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpkYmh1enRzdm90dWptd3hleWNxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM3MjgzNDIsImV4cCI6MjEwOTMwNDM0Mn0.Lcmzjlh11XG4-o_XWRObixi7n8vlsrMaJQJbw3BOIGc"; // chave pública (anon): sem login, o banco não mostra nada
  const FUNCAO = "buscar-administradoras";

  const UFS = [["AC","Acre"],["AL","Alagoas"],["AM","Amazonas"],["AP","Amapá"],["BA","Bahia"],["CE","Ceará"],["DF","Distrito Federal"],["ES","Espírito Santo"],["GO","Goiás"],["MA","Maranhão"],["MG","Minas Gerais"],["MS","Mato Grosso do Sul"],["MT","Mato Grosso"],["PA","Pará"],["PB","Paraíba"],["PE","Pernambuco"],["PI","Piauí"],["PR","Paraná"],["RJ","Rio de Janeiro"],["RN","Rio Grande do Norte"],["RO","Rondônia"],["RR","Roraima"],["RS","Rio Grande do Sul"],["SC","Santa Catarina"],["SE","Sergipe"],["SP","São Paulo"],["TO","Tocantins"]];
  const TIPOS = ["Todas", "Administradora", "Imobiliária", "Construtora", "Contabilidade"];
  // softwares que o sistema reconhece pelo link do portal no site da administradora
  const SOFTWARES = ["Superlógica", "Group Software (Condomínio21)", "Almah Condos", "CondoMob", "uCondo", "TownSq", "CondoPanel", "Condominizar", "Seu Condomínio", "Alterdata", "Ahreas", "Winker", "Webware", "Hitecnet", "Systemar", "SCC Online (PRG)"];
  // o nosso sistema: quem usa já é cliente (o app Omeupredio vem junto com ele)
  const NOSSO = "SCC Online (PRG)";
  // função de cada pessoa no time (o acesso continua sendo o "papel": SDR ou administrador)
  const FUNCOES = [["sdr", "SDR"], ["vendedor", "Vendedor"], ["pos_vendas", "Pós-vendas"], ["gestor", "Gestor"]];
  const rotuloFuncao = (f) => (FUNCOES.find(([k]) => k === f) || [, "SDR"])[1];
  // sistemas que o time já anotou nas ligações (não aparecem no site, mas existem)
  const OUTROS_SISTEMAS = ["ApControle", "BR Condomínios", "Datadigitos", "Icondev", "Syndkos", "Sem sistema"];
  // nomes diferentes para o mesmo sistema: tudo vira o nome oficial, para não contar duas vezes
  const chaveSis = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const APELIDOS = { cond21: "Group Software (Condomínio21)", condominio21: "Group Software (Condomínio21)", group: "Group Software (Condomínio21)", groupsoftware: "Group Software (Condomínio21)", groupcondominios: "Group Software (Condomínio21)", com21: "Group Software (Condomínio21)",
    almah: "Almah Condos", almahcondos: "Almah Condos", almahcondo: "Almah Condos", superlogicacondominios: "Superlógica", omeupredio: NOSSO, omeupredioplus: NOSSO, scc: NOSSO, scconline: NOSSO, prg: NOSSO, prgsoftware: NOSSO, sccprg: NOSSO,
    sgconline: "Systemar", sgconlinesystemar: "Systemar", systemarinformatica: "Systemar", brcondominios: "BR Condomínios", apcontrole: "ApControle", syndkos: "Syndkos", datadigitus: "Datadigitos", datadigitos: "Datadigitos", sin: "Icondev", sinplus: "Icondev", icondev: "Icondev", brcondominio: "BR Condomínios", brpagamento: "BR Condomínios", brcondos: "BR Condomínios", alterdataimmobile: "Alterdata", immobile: "Alterdata", condominioup: "Alterdata", semsistema: "Sem sistema", nenhum: "Sem sistema" };
  function sistemasConhecidos() {
    const extra = (S.lg?.fichas || []).map((f) => f.sistema).filter(Boolean);
    const m = new Map();
    for (const n of [...SOFTWARES, ...OUTROS_SISTEMAS, ...extra]) { const k = chaveSis(n); if (k && !(APELIDOS[k] && chaveSis(APELIDOS[k]) !== k) && !m.has(k)) m.set(k, n); }
    return [...m.values()].sort((a, b) => (a === "Superlógica" ? -1 : b === "Superlógica" ? 1 : a.localeCompare(b, "pt-BR")));
  }
  // devolve sempre o nome oficial: "Cond21", "group" e "Group Software" viram o mesmo
  function nomeSistema(t) {
    const v = String(t || "").trim().replace(/\s+/g, " "); if (!v) return null;
    const k = chaveSis(v); if (APELIDOS[k]) return APELIDOS[k];
    const igual = sistemasConhecidos().find((n) => chaveSis(n) === k); if (igual) return igual;
    const comeca = sistemasConhecidos().find((n) => chaveSis(n).length >= 4 && (k.startsWith(chaveSis(n)) || chaveSis(n).startsWith(k)) && k.length >= 4);
    return comeca || v.charAt(0).toUpperCase() + v.slice(1);
  }
  const sistemaDoForm = (form) => { const sel = form.elements.sistema?.value || ""; return sel === "__outro" ? nomeSistema(form.elements.sistema_outro?.value) : sel || null; };
  const CNAES = { "6822600": "Gestão e administração da propriedade imobiliária", "6821801": "Corretagem na compra e venda de imóveis", "6821802": "Corretagem no aluguel de imóveis", "6810202": "Aluguel de imóveis próprios", "6920601": "Atividades de contabilidade", "8112500": "Condomínios prediais", "4120400": "Construção de edifícios" };
  const COR_TIPO = { "Administradora": "#2A3F72", "Imobiliária": "#B4410E", "Construtora": "#5B2A86", "Contabilidade": "#1E7A46" };
  const COLS = "cnpj,cnpj_basico,razao_social,nome_fantasia,matriz,situacao,data_inicio,cnae_principal,cnaes_secundarios,tipo,atividade_principal_condominio,uf,municipio,logradouro,numero,complemento,bairro,cep,telefone1,telefone2,whatsapp,whatsapp_em,email,porte,referencia_receita,atualizado_em,tel_status,tel_por,tel_em,email_status,qtd_socios,removido,exportada,nova,nota,lat,lon,geo_precisao,nome_condominio,site,site_situacao,sistema,sistema_prova,sistema_em,sistema_status,sistema_por,sistema_marcado,sistema_pista,sistema_pista_url";

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  const $ = (s, r = document) => r.querySelector(s);
  const app = $("#app");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  // formatadores criados uma vez só: criar um Intl a cada chamada é o que deixava as listas lentas
  const NUM_BR = new Intl.NumberFormat("pt-BR");
  const fmtN = (n) => NUM_BR.format(Number(n || 0));
  const fmtData = (d) => { if (!d) return ""; if (d.length === 10) return `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`; const l = localSP(d); return l ? `${l.slice(8, 10)}/${l.slice(5, 7)}/${l.slice(0, 4)}` : ""; };
  const fmtCnpj = (c) => (c && c.length === 14 ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}` : c || "");
  const MIN = new Set(["de", "da", "do", "das", "dos", "e", "em", "a", "o"]);
  const titulo = (s) => String(s || "").toLowerCase().split(/(\s+)/).map((w, i) => !w.trim() ? w : /^(ltda\.?|me|epp|eireli|s\/a|s\.a\.?|s\/c|ss)$/.test(w) ? w.toUpperCase() : (i && MIN.has(w)) ? w : w.charAt(0).toUpperCase() + w.slice(1)).join("");
  const nomeEmp = (r) => titulo(r.nome_fantasia || r.razao_social || fmtCnpj(r.cnpj));
  const ini = (n) => String(n || "?").trim().split(/\s+/).filter((p) => p.length > 2 || /^[A-Z]/.test(p)).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  const ufNome = (uf) => (UFS.find((u) => u[0] === uf) || [uf, uf])[1];
  const chunk = (arr, n) => { const out = []; for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n)); return out; };

  // Chama uma função do servidor e devolve sempre um objeto (com .erro quando falha)
  async function chamar(nome, body) {
    try {
      const { data, error } = await sb.functions.invoke(nome, { body });
      if (!error) return data || {};
      try { const j = await error.context.json(); if (j && (j.erro || j.error)) return { erro: j.erro || j.error }; } catch { /* sem corpo */ }
      return { erro: error.context?.status === 401 ? "faca_login" : "rede" };
    } catch { return { erro: "rede" }; }
  }

  let toastT;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3200); }

  const lembrar = (() => { try { return JSON.parse(localStorage.getItem("mapa-comercial") || "{}") || {}; } catch { return {}; } })();
  function salvarPreferencias() { try { localStorage.setItem("mapa-comercial", JSON.stringify({ uf: S.uf, cidade: S.cidade, cidadeId: S.cidadeId, tipo: S.tipo })); } catch { /* sem armazenamento */ } }

  const S = {
    dv: 0,
    user: null, perfil: null, view: "inicio", menu: false,
    uf: lembrar.uf || "SP", cidade: lembrar.cidade || null, cidadeId: lembrar.cidadeId || null, cidMenu: false, cidBusca: "", estado: null, buscadas: new Map(), totais: new Map(), contando: null, cidOrdem: "az", tipo: lembrar.tipo || "Todas", sistema: "Todos",
    soAtivas: true, escExp: false, soNovas: false, escBase: false, aba: "lista",
    rows: [], carregando: false, erro: "", cidades: [], socios: new Map(), marcas: new Map(),
    sel: null, selRow: null, grupo: [], show: 60, confirmarRemocao: false, msg: "",
    mapeando: null, info: null,
    reg: { texto: "", lugares: [], lugar: null, raio: 2, rows: [], dist: new Map(), carregando: false, tipo: "Todas", semLocal: 0 },
    listas: null, equipe: null, recuperando: false,
  };

  /* ----------------------------------------------------------------- dados */
  async function carregarPerfil() {
    const [{ data }, pend] = await Promise.all([
      sb.from("perfis").select("nome,papel,aprovado,funcao").eq("id", S.user.id).maybeSingle(),
      sb.from("perfis").select("id", { count: "exact", head: true }).eq("aprovado", false),
    ]);
    S.perfil = data || { nome: (S.user.email || "").split("@")[0], papel: "sdr", funcao: "sdr", aprovado: false };
    S.pendentes = S.perfil.aprovado && S.perfil.papel === "admin" ? pend.count || 0 : 0;
  }
  let buscandoPessoas = null;
  function garantirPessoas() {
    if ((S.perfil?.papel !== "admin" && S.perfil?.funcao !== "gestor") || S.lg.pessoas) return Promise.resolve();
    if (!buscandoPessoas) buscandoPessoas = sb.from("perfis").select("id,nome,funcao").eq("aprovado", true).order("nome").then(({ data }) => { S.lg.pessoas = data || []; }).finally(() => { buscandoPessoas = null; });
    return buscandoPessoas;
  }
  async function carregarSocios(basicos) {
    const falta = [...new Set(basicos)].filter((b) => !S.socios.has(b));
    await Promise.all(chunk(falta, 150).map(async (parte) => {
      const { data } = await sb.from("socios").select("cnpj_basico,nome,qualificacao").in("cnpj_basico", parte);
      parte.forEach((b) => S.socios.set(b, []));
      (data || []).forEach((s) => S.socios.get(s.cnpj_basico).push(s));
    }));
  }
  async function carregarMarcas(cnpjs) {
    await Promise.all(chunk([...new Set(cnpjs)], 150).map(async (parte) => {
      const { data } = await sb.from("marcacoes").select("cnpj,campo,status,usuario_nome,criado_em").in("cnpj", parte);
      parte.forEach((c) => S.marcas.set(c, {}));
      (data || []).forEach((m) => { S.marcas.get(m.cnpj)[m.campo] = m; });
    }));
  }
  const IBGE = new Map();
  async function cidadesIbge(uf) {
    if (IBGE.has(uf)) return IBGE.get(uf);
    try {
      const r = await fetch(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`, { signal: AbortSignal.timeout(12000) });
      if (!r.ok) throw new Error(r.status);
      const lista = (await r.json()).map((m) => ({ id: String(m.id), nome: m.nome }));
      IBGE.set(uf, lista); return lista;
    } catch (e) { console.warn(e); return []; }
  }
  // junta a lista do IBGE com o que já foi mapeado (o banco às vezes guarda o nome sem acento)
  function cidadesDoEstado() {
    const ibge = IBGE.get(S.uf) || [];
    const porId = new Map(), porNome = new Map();
    S.cidades.forEach((c) => {
      const k = c.municipio_ibge ? String(c.municipio_ibge) : null;
      if (k) { const a = porId.get(k); porId.set(k, a ? { ...a, qtd: a.qtd + c.qtd, novas: (a.novas || 0) + (c.novas || 0) } : { ...c }); }
      porNome.set(norm(c.municipio), c);
    });
    const lista = ibge.map((m) => { const c = porId.get(m.id) || porNome.get(norm(m.nome)); const t = S.totais.get(norm(m.nome)); const fonte = t ? t.total : undefined;
      // só conta como mapeada a cidade que alguém buscou de verdade; uma empresa solta que apareceu na busca de outra cidade não basta
      const bus = S.buscadas.get(norm(m.nome)); const qtd = c ? c.qtd : 0; const mapeada = !!bus && qtd > 0;
      return { id: m.id, nome: m.nome, qtd, novas: c ? c.novas || 0 : 0, mapeada, fonte, semEmpresas: !mapeada && (!!bus || fonte === 0) }; });
    // cidade mapeada que não veio do IBGE (sem internet, por exemplo) continua aparecendo
    S.cidades.forEach((c) => { if (!S.buscadas.has(norm(c.municipio))) return; if (!lista.some((m) => (c.municipio_ibge && m.id === String(c.municipio_ibge)) || norm(m.nome) === norm(c.municipio))) lista.push({ id: c.municipio_ibge ? String(c.municipio_ibge) : null, nome: c.municipio, qtd: c.qtd, novas: c.novas || 0, mapeada: true }); });
    return lista;
  }

  // Conta quantas empresas do ramo cada cidade tem na fonte (uma vez por estado; a equipe toda aproveita)
  async function contarCidades(uf) {
    if (S.contando) return;
    const ibge = await cidadesIbge(uf);
    const mes = Date.now() - 30 * 864e5;
    const faltam = ibge.map((m) => m.nome).filter((n) => { const t = S.totais.get(norm(n)); return !t || new Date(t.contado_em).getTime() < mes; });
    if (!faltam.length || uf !== S.uf) return;
    S.contando = { uf, feitas: 0, total: faltam.length };
    const atualizar = () => { if (!S.cidMenu || S.uf !== uf) return; const l = $("#cid-lista"); if (l) l.innerHTML = opcoesCidadesHtml(); const t = $("#cid-todas-sub"); if (t) t.textContent = textoTodas();
      const bt = $("#cid-estado"); if (bt && !bt.dataset.certeza) { const n = cidadesDoEstado().filter((c) => !c.mapeada && !c.semEmpresas).length; bt.hidden = !n || !!S.mapeando; bt.querySelector("span").textContent = textoFaltam(n); } };
    atualizar();
    try {
      const fila = chunk(faltam, 40);
      await Promise.all([0, 1].map(async () => {
        while (fila.length && S.uf === uf && S.user) {
          const parte = fila.shift();
          const r = await chamar(FUNCAO, { acao: "contar", uf, cidades: parte });
          if (r && r.totais) Object.entries(r.totais).forEach(([nome, total]) => { if (total !== null) S.totais.set(norm(nome), { nome, total, contado_em: new Date().toISOString() }); });
          S.contando.feitas += parte.length; atualizar();
        }
      }));
    } finally { S.contando = null; atualizar(); }
  }

  async function carregarMapeamento() {
    S.carregando = true; S.erro = ""; renderDados();
    try {
      let q = sb.from("mapa").select(COLS).eq("uf", S.uf).eq("removido", false).neq("referencia_receita", "exemplo").order("nota", { ascending: false }).limit(3000);
      if (S.cidadeId) q = q.eq("municipio_ibge", S.cidadeId);
      else if (S.cidade) q = q.eq("municipio", S.cidade);
      const lista = q.then((r) => { if (!r.error) { S.rows = r.data || []; S.rowsProntas = true; tentarInicio(); } return r; });
      const [cid, info, busc, tot] = await Promise.all([
        sb.rpc("cidades_da_uf", { p_uf: S.uf, p_so_ativas: S.soAtivas }),
        sb.rpc("info_base"),
        sb.from("cidades_buscadas").select("nome,municipio_ibge,qtd,buscada_em").eq("uf", S.uf),
        sb.from("cidades_total").select("nome,total,contado_em").eq("uf", S.uf).limit(1000),
      ]);
      S.totais = new Map((tot.data || []).map((c) => [norm(c.nome), c]));
      S.buscadas = new Map((busc.data || []).map((c) => [norm(c.nome), c]));
      S.cidades = cid.data || [];
      S.info = info.data || null;
      cidadesIbge(S.uf).then(() => { if (S.cidMenu) render(); });
      const { data, error } = await lista;
      if (error) throw error;
      S.rows = data || [];
      await Promise.all([carregarSocios(S.rows.map((r) => r.cnpj_basico)), carregarMarcas(S.rows.map((r) => r.cnpj))]);
      if (S.sel && !S.rows.some((r) => r.cnpj === S.sel)) { S.sel = null; S.selRow = null; }
    } catch (e) {
      S.erro = "Não foi possível carregar as empresas. Verifique a internet e recarregue a página.";
      console.error(e);
    } finally { S.carregando = false; renderDados(); }
  }
  async function recarregarEmpresa(cnpj) {
    const { data } = await sb.from("mapa").select(COLS).eq("cnpj", cnpj).maybeSingle();
    if (data) {
      const troca = (arr) => { const i = arr.findIndex((r) => r.cnpj === cnpj); if (i >= 0) arr[i] = data; };
      troca(S.rows); troca(S.reg.rows);
      if (S.selRow && S.selRow.cnpj === cnpj) S.selRow = data;
    }
    await carregarMarcas([cnpj]);
  }

  /* --------------------------------------------------------------- sistema */
  function sistemaDe(r) {
    if (r.sistema_status === "confirmado") return { nome: r.sistema_marcado || r.sistema, nivel: "confirmado" };
    if (r.sistema_status === "errado") return r.sistema_marcado && r.sistema_marcado !== "Não sei" ? { nome: r.sistema_marcado, nivel: "corrigido" } : { nome: null, nivel: null };
    return r.sistema ? { nome: r.sistema, nivel: "provavel" } : { nome: null, nivel: null };
  }
  // pista: portal do sistema com o nome da empresa, enquanto ninguém da equipe marcou nada
  const pistaDe = (r) => (!r.sistema_status && !sistemaDe(r).nome ? r.sistema_pista || null : null);
  function motivoSemSistema(r) {
    if (!r.sistema_em) return "ainda vai ser verificada";
    return { sem_site: "sem site (e-mail pessoal)", email_do_contador: "e-mail é do contador", fora_do_ar: "site fora do ar", sem_sistema_no_site: "site sem link do sistema" }[r.site_situacao] || "não identificado";
  }

  /* --------------------------------------------------------------- filtros */
  function filtrados(rows, tipo = S.tipo) {
    return rows.filter((r) => {
      if (tipo !== "Todas" && r.tipo !== tipo) return false;
      if (S.sistema !== "Todos") {
        const n = sistemaDe(r).nome;
        if (S.sistema.startsWith("pista:")) { if (pistaDe(r) !== S.sistema.slice(6)) return false; }
        else if (S.sistema === "Não identificado" ? !!n : n !== S.sistema) return false;
      }
      if (S.soAtivas && r.situacao !== "ATIVA") return false;
      if (S.escExp && r.exportada) return false;
      if (S.soNovas && !r.nova) return false;
      if (S.escBase && S.ag?.cnpjs?.has(r.cnpj)) return false;
      return true;
    });
  }

  /* ---------------------------------------------------------- componentes */
  const ICONE = {
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    excel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 13l6 6M15 13l-6 6"/></svg>',
    seta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ic-seta"><path d="m6 9 6 6 6-6"/></svg>',
    busca: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    sino: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#1B2333" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    logo: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#2A3F72" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/></svg>',
  };
  function nivelTel(r) {
    if (r.tel_status === "confirmado") return ["Confirmado", "s-conf"];
    if (r.tel_status === "errado") return ["Marcado como errado", "s-errado"];
    if (r.telefone1) return ["Identificado", "s-ident"];
    return ["Não encontrado", "s-vazio"];
  }
  function nivelNota(n) { return n >= 75 ? ["Alta", "nota-alta", "b-alta"] : n >= 50 ? ["Média", "nota-media", "b-media"] : ["Baixa", "nota-baixa", "b-baixa"]; }
  function tagsEmpresa(r) {
    const t = [];
    if (r.nova) t.push(`<span class="selo s-nao">Nova · aberta em ${esc(fmtData(r.data_inicio))}</span>`);
    if (r.exportada) t.push(`<span class="selo s-roxo">Exportada por ${esc(r.exportada)}</span>`);
    if (r.situacao && r.situacao !== "ATIVA") t.push(`<span class="selo s-errado">Empresa ${esc(r.situacao.toLowerCase())}</span>`);
    if (r.matriz === false) t.push(`<span class="selo s-neutro">Filial</span>`);
    const fx = S.lg.carregado && S.user ? fichaDoCnpj(r.cnpj) : null, ux = fx && ultimaDe(fx);
    if (ux) t.push(`<span class="selo ${ux.data === hojeISO() ? "s-conf" : "s-ident"}">${ux.data === hojeISO() ? "Hoje" : `Contato em ${ddmm(ux.data)}`} · ${esc(rotuloReg(ux))}</span>`);
    else if (S.ag?.cnpjs?.has(r.cnpj)) t.push(`<span class="selo s-ident">Nas suas administradoras</span>`);
    return t.join("");
  }
  function celulaSistema(r) {
    const s = sistemaDe(r);
    if (pistaDe(r)) return `<span class="pilha" style="gap:2px;align-items:flex-start"><span class="selo s-pista">${esc(r.sistema_pista)}?</span><span class="t11 fraco">a conferir: portal com o nome dela</span></span>`;
    if (!s.nome) return `<span class="pilha" style="gap:2px;align-items:flex-start"><span class="selo s-vazio">Não identificado</span><span class="t11 fraco">${esc(motivoSemSistema(r))}</span></span>`;
    if (s.nome === NOSSO) return `<span class="pilha" style="gap:2px;align-items:flex-start"><span class="selo s-conf">Já é cliente · SCC Online</span><span class="t11 ${s.nivel === "provavel" ? "fraco" : "origem-ok"}">${s.nivel === "provavel" ? "provável, pelo site" : "confirmado pela equipe"}</span></span>`;
    return `<span class="pilha" style="gap:2px;align-items:flex-start"><span class="selo s-sis">${esc(s.nome)}</span><span class="t11 ${s.nivel === "provavel" ? "fraco" : "origem-ok"}">${s.nivel === "provavel" ? "provável, pelo site" : s.nivel === "corrigido" ? "corrigido pela equipe" : "confirmado pela equipe"}</span></span>`;
  }

  /* ---- Como falar: números e e-mails com a origem de cada um, botão de WhatsApp e de e-mail */
  const digitos = (s) => String(s || "").replace(/\D/g, "");
  // número nacional (DDD + número), sem o 55 do Brasil
  const nacional = (s) => { let d = digitos(s); if (d.length >= 12 && d.startsWith("55")) d = d.slice(2); return d.length === 10 || d.length === 11 ? d : ""; };
  const ehCelular = (n) => n.length === 11 && n[2] === "9";
  const fmtTel = (n) => (n.length === 11 ? `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}` : n.length === 10 ? `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}` : n);
  const ICO_WPP = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2zm0 18.13a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3.07.9.92-2.98-.2-.31a8.22 8.22 0 1 1 6.85 3.72zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.17-.29.19-.53.06a6.7 6.7 0 0 1-1.98-1.22 7.43 7.43 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5l.37-.43c.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.3 2.74 2.74 0 0 0-.86 2.04 4.76 4.76 0 0 0 1 2.53 10.9 10.9 0 0 0 4.18 3.7c.58.25 1.04.4 1.4.51.58.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.2-.58.2-1.07.15-1.17-.06-.1-.22-.17-.47-.29z"/></svg>';
  const ICO_MAIL = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICO_LIGAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
  const ASSUNTO_EMAIL = "PRG · Mapa Comercial — contato";
  // o número do WhatsApp vai inteiro, com o 55 (no celular abre o app)
  const linkWpp = (n) => `https://wa.me/${digitos(n).length >= 12 ? digitos(n) : "55" + n}`;
  const botaoWpp = (n, quem, cls = "") => `<a class="bt-wpp ${cls}" href="${linkWpp(n)}" target="_blank" rel="noopener" aria-label="Abrir conversa no WhatsApp${quem ? ` com ${esc(quem)}` : ""} (abre em nova aba)">${ICO_WPP}<span>WhatsApp</span></a>`;
  const botaoEmail = (email, quem, cls = "") => `<a class="bt-email ${cls}" href="mailto:${encodeURIComponent(email).replace(/%40/g, "@")}?subject=${encodeURIComponent(ASSUNTO_EMAIL)}" aria-label="Enviar e-mail para ${esc(quem || email)}">${ICO_MAIL}<span>E-mail</span></a>`;
  const botaoLigar = (n, quem, cls = "") => `<a class="bt-ligar ${cls}" href="tel:+55${n}" aria-label="Ligar para ${esc(quem || fmtTel(n))}">${ICO_LIGAR}<span>Ligar</span></a>`;
  // WhatsApp de uma empresa (tabela empresas): o do site; se não tiver, o celular do CNPJ. Fixo não conta.
  function wppEmpresa(e) {
    if (!e) return null;
    const site = digitos(e.whatsapp);
    if (site.length >= 12) return { n: site, origem: "site", rotulo: "WhatsApp do site" };
    for (const t of [e.telefone1, e.telefone2]) { const n = nacional(t); if (ehCelular(n)) return { n, origem: "cnpj", rotulo: "celular do CNPJ" }; }
    return null;
  }
  function canaisDaFicha(f, emp, contatos) {
    const tels = new Map(), mails = new Map();
    const cnpjNums = new Set([emp?.telefone1, emp?.telefone2].map(nacional).filter(Boolean));
    const add = (num, origem, extra = {}) => {
      const d = digitos(num), n = d.length >= 12 && !d.startsWith("55") ? "" : nacional(num); if (!n) return;
      const k = n.slice(-10), a = tels.get(k);
      if (a) { if (extra.wpp) a.wpp = true; if (extra.quem && !a.quem) a.quem = extra.quem; return; }
      tels.set(k, { n, origem: origem === "ficha" && cnpjNums.has(n) ? "cnpj" : origem, wpp: !!extra.wpp || ehCelular(n), quem: extra.quem || "", cargo: extra.cargo || "", desde: extra.desde || "" });
    };
    const site = digitos(emp?.whatsapp);
    if (site.length >= 12) add(site, "site", { wpp: true, desde: emp.whatsapp_em });
    for (const c of contatos || []) {
      for (const t of [c.whatsapp, c.celular, c.telefone]) add(t, "contato", { quem: c.nome, cargo: c.cargo, wpp: t === c.whatsapp && !!t });
      if (c.email) mails.set(c.email.toLowerCase(), { email: c.email, origem: "contato", quem: c.nome, cargo: c.cargo });
    }
    if (f?.whatsapp) add(f.whatsapp, "ficha", { wpp: true });
    for (const t of String(f?.telefones || "").split(/\s*[|/,;]\s*|\s+e\s+/)) add(t, "ficha");
    if (f?.numero_responsavel) add(f.numero_responsavel, "resp", { quem: f.responsavel || "" });
    for (const t of [emp?.telefone1, emp?.telefone2]) add(t, "cnpj");
    const fe = (f?.email || "").trim(), ee = (emp?.email || "").trim();
    if (fe && !mails.has(fe.toLowerCase())) mails.set(fe.toLowerCase(), { email: fe, origem: ee && fe.toLowerCase() === ee.toLowerCase() ? "cnpj" : "ficha" });
    if (ee && !mails.has(ee.toLowerCase())) mails.set(ee.toLowerCase(), { email: ee, origem: "cnpj" });
    const ordem = { site: 0, contato: 1, ficha: 2, resp: 2, cnpj: 3 };
    return { cnpjNums, tels: [...tels.values()].sort((a, b) => ordem[a.origem] - ordem[b.origem] || b.wpp - a.wpp), mails: [...mails.values()].sort((a, b) => ordem[a.origem] - ordem[b.origem]) };
  }
  /* ---- Telefone do Google Meu Negócio: buscado uma vez por ficha (função telefone-google) e mostrado em 1º no Como falar */
  async function buscarGoogle(fichaId, reg, refazer) {
    reg.googleBuscando = true; reg.googleErro = ""; atualizarCanais(fichaId);
    const r = await chamar("telefone-google", { ficha_id: fichaId, ...(refazer ? { refazer: true } : {}) });
    reg.googleBuscando = false;
    if (r.google) reg.google = r.google; else reg.googleErro = r.erro || "rede";
    atualizarCanais(fichaId);
  }
  function blocoGoogle(f, g, reg) {
    const cab = (extra) => `<div class="ct-grupo ct-grupo-google"><span><i class="ct-g-logo" aria-hidden="true">G</i>Google Meu Negócio</span>${extra || ""}</div>`;
    if (reg?.googleBuscando) return cab('<i>buscando no Google…</i>');
    if (reg?.googleErro === "sem_chave") return "";
    if (reg?.googleErro) return cab(`<i>não deu para buscar agora</i><button type="button" class="ct-g-link" data-acao="gg-refazer" data-id="${f.id}">tentar de novo</button>`);
    if (!g) return "";
    if (g.status === "descartado") return cab(`<i>número do Google descartado</i><button type="button" class="ct-g-link" data-acao="gg-refazer" data-id="${f.id}">buscar de novo</button>`);
    if (g.status === "nao_achou") return cab(`<i>não achamos essa administradora no Google</i><button type="button" class="ct-g-link" data-acao="gg-refazer" data-id="${f.id}">buscar de novo</button>`);
    const n = nacional(g.telefone);
    if (!n) return cab(`<i>achamos no Google, mas sem telefone</i>${g.url ? `<a class="ct-g-link" href="${esc(g.url)}" target="_blank" rel="noopener">ver no Google</a>` : ""}`);
    return `${cab('<span class="ct-g-1a">1ª opção</span>')}<ul class="ct-lista ct-lista-google"><li class="ct-linha"><span class="ct-valor"><b class="num">${esc(fmtTel(n))}</b></span>
      <span class="ct-acoes">${ehCelular(n) ? botaoWpp(n, f.nome, "ct-bt") : '<span class="ct-slot" aria-hidden="true"></span>'}${botaoLigar(n, f.nome, "ct-bt")}</span></li></ul>
      <p class="ct-g-quem">No Google como <b>${esc(g.nome || "—")}</b>${g.endereco ? ` · ${esc(g.endereco)}` : ""}${g.url ? ` · <a href="${esc(g.url)}" target="_blank" rel="noopener">ver no Google</a>` : ""}<button type="button" class="ct-g-link ct-g-nao" data-acao="gg-descartar" data-id="${f.id}">não é essa</button></p>`;
  }
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest?.('[data-acao="gg-descartar"],[data-acao="gg-refazer"]'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const id = b.dataset.id, reg = S.fx.cache.get(id); if (!reg) return;
    if (b.dataset.acao === "gg-refazer") return buscarGoogle(id, reg, true);
    const { error } = await sb.from("google_fones").update({ status: "descartado", descartado_por: S.user.id }).eq("ficha_id", id);
    if (error) { console.error(error); return; }
    if (reg.google) reg.google.status = "descartado"; atualizarCanais(id);
  }, true);
  function blocoCanais(f, emp, contatos, carregando) {
    const reg = S.fx.cache.get(f.id), g = reg?.google;
    const { tels: todos, mails } = canaisDaFicha(f, emp, contatos);
    const gn = g && g.status === "ok" ? nacional(g.telefone) : "";
    const tels = gn ? todos.filter((t) => t.n.slice(-10) !== gn.slice(-10)) : todos;
    const tag = (o, mail) => `<span class="ct-tag">${o === "site" ? "site" : o === "contato" ? "contato" : o === "cnpj" ? "CNPJ" : o === "resp" ? "responsável" : "ficha"}</span>`;
    const vazio = '<span class="ct-slot" aria-hidden="true"></span>';
    const quem = (x) => (x.quem ? `<span class="ct-quem">${esc(x.quem)}${x.cargo ? ` · ${esc(x.cargo)}` : ""}</span>` : "");
    // cada linha: valor e etiqueta à esquerda; dois lugares fixos de botão à direita (WhatsApp | Ligar ou E-mail)
    const linhaTel = (t) => `<li class="ct-linha"><span class="ct-valor"><b class="num">${esc(fmtTel(t.n))}</b>${t.origem === "cnpj" ? "" : tag(t.origem)}${quem(t)}</span>
      <span class="ct-acoes">${t.wpp ? botaoWpp(t.n, t.quem || f.nome, "ct-bt") : vazio}${botaoLigar(t.n, t.quem || f.nome, "ct-bt")}</span></li>`;
    const linhaMail = (m) => `<li class="ct-linha"><span class="ct-valor"><b class="ct-mail">${esc(m.email)}</b>${m.origem === "cnpj" ? "" : tag(m.origem, true)}${quem(m)}</span>
      <span class="ct-acoes">${botaoEmail(m.email, m.quem || f.nome, "ct-bt")}</span></li>`;
    const ehCnpj = (x) => x.origem === "cnpj";
    const prim = [...tels.filter((t) => !ehCnpj(t)).map(linhaTel), ...mails.filter((m) => !ehCnpj(m)).map(linhaMail)];
    const cnpj = [...tels.filter(ehCnpj).map(linhaTel), ...mails.filter(ehCnpj).map(linhaMail)];
    return `<div class="ct mc-largo-sempre" id="mc-canais-${f.id}">
      <div class="ct-cab"><span>Como falar</span>${carregando ? '<i>buscando números…</i>' : ""}</div>
      ${blocoGoogle(f, g, reg)}
      ${(prim.length || cnpj.length) && blocoGoogle(f, g, reg) ? '<div class="ct-grupo"><span>Outros números</span></div>' : ""}
      ${prim.length ? `<ul class="ct-lista">${prim.join("")}</ul>` : ""}
      ${cnpj.length ? `<div class="ct-grupo"><span>Cadastro do CNPJ</span><i>pode ser da contabilidade</i></div><ul class="ct-lista">${cnpj.join("")}</ul>` : ""}
      ${!prim.length && !cnpj.length && !gn ? `<p class="ct-nada">Nenhum número ou e-mail ainda.</p>` : ""}</div>`;
  }
  function atualizarCanais(fichaId) {
    const el = document.getElementById("mc-canais-" + fichaId), f = S.lg.fichaPorId?.get(fichaId), reg = S.fx.cache.get(fichaId);
    if (el && f && reg) el.outerHTML = blocoCanais(f, reg.emp, reg.contatos, reg.estado === "carregando");
  }

  function linhaEmpresa(r, dist) {
    const soc = S.socios.get(r.cnpj_basico) || [];
    const [tl, tc] = nivelTel(r);
    const [nl, nc, bc] = nivelNota(r.nota || 0);
    const wl = wppEmpresa(r);
    return `<div class="t-item">${wl ? `<div class="t-sobre ${dist != null ? "t-sobre-reg" : ""}"><span class="t-sobre-cel">${botaoWpp(wl.n, nomeEmp(r), "bt-wpp-mini")}</span></div>` : ""}<button type="button" class="t-linha" data-acao="sel" data-cnpj="${esc(r.cnpj)}" aria-pressed="${S.sel === r.cnpj}">
      ${dist != null ? `<span class="num t13"><b>${dist < 1 ? Math.round(dist * 1000) + " m" : dist.toFixed(1).replace(".", ",") + " km"}</b>${r.geo_precisao && r.geo_precisao !== "endereco" ? `<br><span class="t11 fraco">pela ${r.geo_precisao === "bairro" ? "região do bairro" : "rua"}</span>` : ""}</span>` : ""}
      <span class="pilha" style="gap:4px">
        <span class="t-nome">${esc(nomeEmp(r))}</span>
        <span class="linha-flex" style="gap:5px"><span class="selo s-ident">${esc(r.tipo || "")}</span><span class="t12 fraco">${esc(r.bairro ? r.bairro + " · " : "")}${esc(r.municipio || "")}</span></span>
        <span class="linha-flex" style="gap:5px">${tagsEmpresa(r)}</span>
      </span>
      ${dist == null ? `<span class="t13 num cnpj">${esc(fmtCnpj(r.cnpj))}</span>` : ""}
      <span class="pilha" style="gap:4px;align-items:flex-start"><span class="t13 num cnpj ${r.tel_status === "errado" ? "riscado" : ""}">${esc(r.telefone1 || "Sem telefone")}</span><span class="selo ${tc}">${tl}</span>${wl ? `<span class="ct-tag" title="WhatsApp ${wl.origem === "site" ? "do site da empresa" : "do celular do CNPJ"}">WhatsApp · ${wl.origem === "site" ? "site" : "CNPJ"}</span>` : ""}</span>
      <span class="pilha" style="gap:2px"><span class="t13 corta2">${esc(soc[0] ? titulo(soc[0].nome) : "Não informado")}</span><span class="t11 fraco">${esc(soc[0] ? (soc[0].qualificacao || "Sócio") + (soc.length > 1 ? ` · +${soc.length - 1}` : "") : "Sem sócio na Receita")}</span></span>
      ${celulaSistema(r)}
      <span class="pilha"><span class="linha-flex t12" style="justify-content:space-between"><span class="${nc}">${nl}</span><span class="fraco num">${r.nota || 0}/99</span></span><span class="barra" style="height:6px"><i class="${bc}" style="width:${r.nota || 0}%"></i></span></span>
    </button></div>`;
  }

  /* --------------------------------------------------------------- telas */
  // Lado esquerdo da tela de entrada: marca do grupo e o que o sistema faz
  function ladoMarca() {
    return `<section class="entrada-marca">
      <img src="marca/workoffice.png?v=1" alt="Grupo WorkOffice" class="logo-wo" width="417" height="65">
      <div class="entrada-titulo"><span class="selo-prg"><img src="marca/prg-software.png?v=1" alt="PRG Software" width="151" height="73"></span>
        <div class="entrada-nome">Mapa Comercial</div></div>
      <p>As administradoras de condomínio de cada cidade, com CNPJ, sócios e contatos, prontas para a equipe prospectar.</p>
      <ul class="entrada-lista"><li>Digite a cidade e o sistema monta o mapeamento</li><li>Veja quem está perto do lugar da visita</li><li>Confirme os dados e exporte a lista</li></ul>
    </section>`;
  }
  function fundo(ligado) {
    document.body.classList.toggle("fora", ligado);
    if (window.FundoPRG) ligado ? window.FundoPRG.ligar() : window.FundoPRG.desligar();
  }

  // Guarda o que está sendo digitado na ficha para não perder quando a tela se atualiza sozinha
  function guardarForm() {
    const f = app.querySelector('form[data-acao="lg-salvar"]'); if (!f || !f.dataset.sujo) return null;
    const v = [...f.elements].filter((e) => e.name && e.type !== "submit" && e.type !== "hidden").map((e) => [e.name, e.type === "radio" || e.type === "checkbox" ? e.value : null, e.type === "radio" || e.type === "checkbox" ? e.checked : e.value]);
    // a lista de pessoas tem campos repetidos: guarda o bloco inteiro com o que foi digitado
    const ps = f.querySelector(".ps-bloco[data-mexeu]");
    if (ps) ps.querySelectorAll("option").forEach((o) => o.toggleAttribute("selected", o.selected));
    if (ps) ps.querySelectorAll("input").forEach((i) => { if (i.type === "radio") i.toggleAttribute("checked", i.checked); else i.setAttribute("value", i.value); });
    return { chave: (f.dataset.ficha || "") + "|" + (f.dataset.cnpj || ""), v, foco: document.activeElement?.id, ps: ps?.outerHTML };
  }
  function devolverForm(g) {
    const f = app.querySelector('form[data-acao="lg-salvar"]'); if (!g || !f || (f.dataset.ficha || "") + "|" + (f.dataset.cnpj || "") !== g.chave) return;
    for (const [n, rv, val] of g.v) { const el = rv != null ? f.querySelector(`[name="${n}"][value="${CSS.escape(rv)}"]`) : f.elements[n]; if (!el || el instanceof RadioNodeList) continue; if (el.type === "radio" || el.type === "checkbox") el.checked = val; else el.value = val; }
    if (g.ps) f.querySelector(".ps-bloco")?.replaceWith(Object.assign(document.createElement("template"), { innerHTML: g.ps }).content.firstElementChild);
    f.dataset.sujo = "1"; atualizarBlocoDemo(f, false); atualizarNegativa(f);
    const c = $("#rg-conta"); if (c) c.innerHTML = avisoContagem(f);
    if (g.foco) document.getElementById(g.foco)?.focus();
  }
  // Menu lateral: o topo é redesenhado junto com a tela (ao trocar de página e quando chegam dados),
  // então guarda a rolagem do menu e o foco antes e devolve depois, para o menu não voltar para o começo.
  function guardarMenu() {
    const nav = app.querySelector(".topo.lateral nav"); if (!nav) return null;
    const ae = document.activeElement, foco = ae?.matches?.(":focus-visible") ? ae.closest(".topo.lateral [data-view]") : null;
    return { topo: nav.scrollTop, foco: foco ? foco.dataset.view : null, focoMarca: !!foco?.classList.contains("marca-topo") };
  }
  function devolverMenu(m, mostrarAtual) {
    const nav = app.querySelector(".topo.lateral nav"); if (!nav) return;
    if (m) nav.scrollTop = m.topo;
    // ao trocar de página, a página aberta fica à vista no menu (ex.: abrir o sistema direto em Indicadores ou voltar pelo navegador)
    const at = nav.querySelector('.nav-item[aria-current="page"]');
    if (mostrarAtual && at && nav.clientHeight) {
      const n = nav.getBoundingClientRect(), a = at.getBoundingClientRect(), folga = 8;
      if (a.top < n.top + folga) nav.scrollTop -= n.top + folga - a.top;
      else if (a.bottom > n.bottom - folga) nav.scrollTop += a.bottom - (n.bottom - folga);
    }
    // quem navega pelo teclado continua no mesmo item do menu
    if (m?.foco) app.querySelector(m.focoMarca ? ".topo.lateral .marca-topo" : `.topo.lateral .nav-item[data-view="${m.foco}"]`)?.focus({ preventScroll: true });
  }
  function render() {
    contaRedesenho++;
    S.mesmaTela = app.dataset.ultimaTela === S.view && !!app.querySelector("main") && !app.querySelector(".in-esqueleto");
    app.dataset.ultimaTela = S.user && S.perfil?.aprovado ? S.view : "";
    const menu = guardarMenu();
    const g = guardarForm(), rolagem = app.querySelector(".gaveta .painel")?.scrollTop || 0; renderTela(); devolverForm(g); devolverMenu(menu, !S.mesmaTela);
    const gv = app.querySelector(".gaveta .painel"); if (gv && rolagem) gv.scrollTop = rolagem;
    if (window.Gaveta && app.querySelector(".upw-sec-files")) window.Gaveta.ligar(app);
    if (window.RaioX && app.querySelector(".rx-palco")) window.RaioX.ligar(app);
    if (window.Bolhas && app.querySelector(".upw-sec-bubbles")) { window.Bolhas.ligar(app); abrirBolhaPendente(); }
    document.body.classList.toggle("com-gaveta", !!gv);
    try { animarEntrada(gv); } catch (e) { console.warn(e); }
    if (typeof cxHeroSair === "function") cxHeroSair();
    document.body.classList.toggle("rx-tela", S.view === "raiox" && !!app.querySelector(".rx-palco")); // Raio-X: a página inteira é o palco escuro
    if (S.view === "raiox") rxFaixaMedir();
    sincronizarRota();
  }
  // Entradas suaves: a gaveta desliza ao abrir, a ficha monta as partes em sequência (só quando abre uma administradora)
  // e cada página tem uma entrada leve só na primeira vez do dia. Tudo clicável desde o início; respeita "reduzir movimento".
  let gavetaAberta = false, fichaAnimada = null;
  const EASE_ENTRA = "cubic-bezier(.2,.8,.2,1)";
  function escalonar(els, passo, dur) {
    els.slice(0, 12).forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: dur, delay: i * passo, easing: EASE_ENTRA, fill: "backwards" }));
  }
  function animarEntrada(gv) {
    const fc = app.querySelector("section.fc");
    if (!S.lg.sel) fichaAnimada = null;
    const pode = !!Element.prototype.animate && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!pode) { gavetaAberta = !!gv; if (fc) fichaAnimada = S.lg.sel; return; }
    if (gv && !gavetaAberta) {
      app.querySelector(".gaveta")?.animate([{ transform: "translateX(32px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 240, easing: EASE_ENTRA });
      app.querySelector(".gaveta-fundo")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    }
    gavetaAberta = !!gv;
    if (fc && S.lg.sel && fichaAnimada !== S.lg.sel) { fichaAnimada = S.lg.sel; escalonar([...fc.children], 30, 220); }
    // página: primeira vez do dia (o Início tem a entrada própria)
    if (gv || !S.user || S.view === "inicio") return;
    const hj = hojeISO(), chave = `mc-entrada-${S.view}`;
    let vista; try { vista = localStorage.getItem(chave) === hj; } catch { vista = true; }
    if (vista) return;
    const raiz = app.querySelector('main [data-pedaco="tela"]'); if (!raiz) return;
    let blocos = [];
    for (const el of raiz.children) {
      if (el.childElementCount >= 2 && el.childElementCount <= 8 && el.getBoundingClientRect().height > 420) blocos.push(...el.children);
      else blocos.push(el);
    }
    blocos = blocos.filter((el) => el.getBoundingClientRect().height > 0);
    if (blocos.length < 3) return; // ainda carregando: espera os dados para fazer a entrada
    try { localStorage.setItem(chave, hj); } catch { /* sem armazenamento */ }
    escalonar(blocos, 35, 260);
  }
  // clicou no menu com uma gaveta aberta: fecha todas antes de trocar de página (o menu fica clicável ao lado da gaveta)
  function fecharGavetas() {
    Object.assign(S.lg, { sel: null, novo: false, registrar: null, passo: null });
    S.sel = null; S.selRow = null; if (S.ag) S.ag.novo = false;
    if (S.pv) { S.pv.vis = null; S.pv.sel = null; }
    if (S.rl) Object.assign(S.rl, { editReg: null, editTipo: null, editDest: null });
    if (S.ind) { S.ind.drill = null; S.ind.metas = false; }
    if (S.vend) S.vend.res = null;
    if (S.ae) Object.assign(S.ae, { sel: null, form: null, res: null, apagar: null, consent: null, verAta: null, transcricao: null });
  }
  const gaveta = (html, fechar) => `<div class="gaveta-fundo" data-acao="${fechar}"></div><div class="gaveta gaveta-grande" role="dialog" aria-modal="true">${html}</div>`;
  function renderTela() {
    fundo(!S.user || S.recuperando || (S.perfil && !S.perfil.aprovado));
    if (S.recuperando) return renderNovaSenha();
    if (!S.user) return S.cadastro ? renderCadastro() : renderLogin();
    if (S.perfil && !S.perfil.aprovado) return renderAguardando();
    app.innerHTML = htmlLogado();
    guardarPedacos();
    if (S.view === "regiao") desenharMapa();
  }
  // a tela logada: o topo e cada parte que pode mudar sozinha quando chegam dados ficam num "pedaço" (data-pedaco)
  function htmlLogado() {
    if (S.view !== "concorrencia") S.cc.abertura = false; // ao voltar para a Concorrência, a abertura toca de novo
    if (S.view === "clientes" && !ehPos()) S.view = "inicio";
    const tela = S.view === "inicio" ? telaInicio() : S.view === "mapeamento" ? telaMapeamento() : S.view === "raiox" ? telaRaioX() : S.view === "guia" ? telaGuia() : S.view === "ligacao" ? telaLigacao() : S.view === "pordentro" ? telaPorDentro() : S.view === "regiao" ? telaRegiao() : S.view === "listas" ? telaListas() : S.view === "adms" ? telaAdms() : S.view === "vendas" ? telaVendas() : S.view === "oportunidades" ? telaOportunidades() : S.view === "propostas" ? telaPropostas() : S.view === "termos" ? telaTermos() : S.view === "clientes" ? telaClientes() : S.view === "agenda" ? telaAgenda() : S.view === "relatorios" ? telaRelatorios() : S.view === "indicadores" ? telaIndicadores() : S.view === "concorrencia" ? telaConcorrencia() : telaEquipe();
    return `<div data-pedaco="topo" class="pedaco">${topo()}</div><main class="${S.view === "inicio" ? "main-inicio" : ""}">${S.view === "inicio" ? tela : `<div data-pedaco="faixa" class="pedaco">${faixaAgenda()}</div><div data-pedaco="tela" class="pedaco">${S.voltarAtivo && !(S.view === "adms" && S.lg.sel) ? '<div class="voltar-barra"><button type="button" class="fc-voltar" data-acao="voltar">← Voltar</button></div>' : ""}${tela}</div>`}</main>`;
  }
  const PEDACOS = new Map();
  function guardarPedacos() {
    PEDACOS.clear();
    const els = app.querySelectorAll("[data-pedaco]");
    for (const el of els) PEDACOS.set(el.dataset.pedaco, el.outerHTML);
    app.dataset.pedacos = [...els].map((e) => e.dataset.pedaco).join(",") + "|" + S.view;
  }
  // chegaram dados: troca só os pedaços que mudaram (sem redesenhar a tela e sem repetir as animações de entrada)
  let contaRedesenho = 0, contaPedaco = 0;
  function renderDados() {
    if (S.user && !S.perfil) return; // o perfil ainda não chegou: a primeira tela sai junto com ele
    if (S.view === "inicio" && S.user && S.perfil?.aprovado && app.querySelector("main") && !ehVendedor() && !ehPos() && !ehGestor()) { if (!S.inicio.desenhado) tentarInicio(); return; }
    if (!S.user || S.recuperando || !S.perfil?.aprovado || S.view === "regiao" || !app.dataset.pedacos) return render();
    const t = document.createElement("template"); t.innerHTML = htmlLogado();
    const novos = [...t.content.querySelectorAll("[data-pedaco]")];
    if (novos.map((e) => e.dataset.pedaco).join(",") + "|" + S.view !== app.dataset.pedacos) return render();
    const g = guardarForm(), rolagem = app.querySelector(".gaveta .painel")?.scrollTop || 0, menu = guardarMenu();
    let trocou = false, trocouTopo = false;
    for (const n of novos) {
      const k = n.dataset.pedaco, html = n.outerHTML; if (PEDACOS.get(k) === html) continue;
      const v = app.querySelector(`[data-pedaco="${k}"]`); if (!v) return render();
      n.classList.add("sem-entrada"); v.replaceWith(n); PEDACOS.set(k, html); trocou = true; contaPedaco++; if (k === "topo") trocouTopo = true;
    }
    sincronizarRota();
    if (!trocou) return;
    if (trocouTopo) devolverMenu(menu);
    devolverForm(g);
    const gv = app.querySelector(".gaveta .painel"); if (gv && rolagem) gv.scrollTop = rolagem;
    if (window.Gaveta && app.querySelector(".upw-sec-files")) window.Gaveta.ligar(app);
    if (window.RaioX && app.querySelector(".rx-palco")) window.RaioX.ligar(app);
    if (window.Bolhas && app.querySelector(".upw-sec-bubbles")) { window.Bolhas.ligar(app); abrirBolhaPendente(); }
    document.body.classList.toggle("com-gaveta", !!gv);
  }

  // ícones do menu lateral (traço, 24x24)
  const NAV_ICONE = {
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    mapeamento: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    pordentro: '<path d="M4 21V5l8-2 8 2v16"/><path d="M9 21v-4h6v4M8 8h2M14 8h2M8 12h2M14 12h2"/>',
    ligacao: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    guia: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5zM9 7h7M9 10.5h5"/>',
    raiox: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5M8 11h6M11 8v6"/>',
    regiao: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    listas: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    concorrencia: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    adms: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 9h2a2 2 0 0 1 2 2v10M3 21h18M8 7h4M8 11h4M8 15h4"/>',
    clientes: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    vendas: '<path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/>',
    oportunidades: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    propostas: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4M12 9.5v-1"/>',
    termos: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4"/><path d="M14 3v5h5v4M8 12h6M8 16h3"/><path d="m14.5 19.5 1.8 1.8 4-4"/>',
    relatorios: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    indicadores: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    equipe: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M21.5 20a6.5 6.5 0 0 0-4-6"/>',
  };
  const NAV_GRUPOS = [["Geral", ["inicio", "agenda"]], ["Prospecção", ["mapeamento", "raiox", "regiao", "listas", "concorrencia", "ligacao", "guia", "pordentro"]], ["Carteira", ["adms", "clientes"]], ["Comercial", ["vendas", "oportunidades", "propostas", "termos"]], ["Análises", ["relatorios", "indicadores"]]];
  const navIco = (k) => `<svg class="nav-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NAV_ICONE[k] || NAV_ICONE.inicio}</svg>`;
  function topo() {
    const nAg = S.ag?.carregado ? pendentesAgenda() : 0;
    if (!S.op.lista && !S.op.carregando && !S.op.erro && S.perfil?.aprovado) setTimeout(() => carregarOportunidades(true), 0);
    const nCc = S.cc.carregado ? S.cc.eventos.filter(brechaAtiva).length : 0;
    // [chave, nome, contador]
    let nav = [["inicio", "Início"], ["agenda", "Agenda", nAg], ["mapeamento", "Mapeamento"], ["raiox", "Raio-X"], ["regiao", "Região"], ["listas", "Listas"], ["concorrencia", "Concorrência", nCc], ["ligacao", "Na ligação"], ["guia", "Guia do SDR"], ["pordentro", "Por dentro da Adm"], ["adms", "Administradoras"], ["vendas", "Vendas"], ["oportunidades", rotuloNavOp()], ["propostas", "Propostas"], ["termos", "Termos de Adesão"], ["relatorios", "Relatórios"], ["indicadores", "Indicadores"]];
    if (ehVendedor()) nav = nav.filter(([k]) => !["mapeamento", "regiao", "listas"].includes(k));
    if (ehPos()) { nav.push(["clientes", "Clientes"]); nav = nav.filter(([k]) => ["inicio", "agenda", "clientes", "vendas", "adms", "relatorios", "ligacao", "guia", "pordentro"].includes(k)); }
    if (ehGestor()) nav = [["inicio", "Início"], ["agenda", "Agenda do time", nAg], ["oportunidades", "Oportunidades"], ["propostas", "Propostas"], ["termos", "Termos de Adesão"], ["relatorios", "Relatórios"], ["indicadores", "Indicadores"], ["ligacao", "Na ligação"], ["guia", "Guia do SDR"], ["pordentro", "Por dentro da Adm"]];
    const item = ([k, l, n]) => `<button type="button" class="nav-item" data-acao="ir" data-view="${k}" data-nome="${esc(l)}" ${k === "agenda" ? 'id="nav-agenda"' : ""} ${S.view === k ? 'aria-current="page"' : ""}>${navIco(k)}<span class="nav-rot">${l}</span>${n ? `<span class="contador"${n > 99 ? ' data-mini="99+"' : ""}>${fmtN(n)}</span>` : ""}</button>`;
    const grupos = NAV_GRUPOS.map(([g, ks]) => { const its = ks.map((k) => nav.find((x) => x[0] === k)).filter(Boolean); return its.length ? `<div class="nav-grupo"><span class="nav-gtit">${g}</span>${its.map(item).join("")}</div>` : ""; }).join("");
    const equipe = S.perfil?.papel === "admin" ? item(["equipe", "Equipe", S.pendentes]) : "";
    return `<header class="topo lateral">
      <div class="lat-cab"><button type="button" class="lat-abrir" data-lat="abrir" aria-label="Abrir menu"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
      <button type="button" class="marca marca-topo" data-acao="ir" data-view="inicio" aria-label="Mapa Comercial, voltar ao início"><img src="marca/prg-software.png?v=1" alt="" width="151" height="73" class="marca-prg"><span class="marca-sep" aria-hidden="true"></span><span class="pilha marca-txt" style="gap:0"><span class="marca-nome">Mapa Comercial</span><span class="marca-sub">Grupo WorkOffice</span></span></button></div>
      <nav aria-label="Menu principal">${grupos}</nav>
      <div class="lat-pe">${equipe}
        <div class="usuario"><button type="button" data-acao="menu" aria-expanded="${S.menu}" data-nome="${esc(S.perfil?.nome || "")}"><span class="avatar">${esc(ini(S.perfil?.nome))}</span><span class="lat-eu"><b>${esc(S.perfil?.nome || "")}</b><span>${esc(rotuloFuncao(S.perfil?.funcao))}${S.perfil?.papel === "admin" ? " · vê tudo" : ""}</span></span></button>
          ${S.menu ? `<div class="menu"><span class="origem" style="padding:6px 10px">${esc(S.user.email)} · ${esc(rotuloFuncao(S.perfil?.funcao))}${S.perfil?.papel === "admin" ? " · vê tudo" : ""}</span><button type="button" data-acao="atualizar">Atualizar dados</button><span class="menu-versao">Versão ${VERSAO}</span><button type="button" data-acao="sair">Sair</button></div>` : ""}
        </div>
        <button type="button" class="lat-recolher" data-lat="mini" data-nome="Abrir menu"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg><span class="nav-rot">Recolher menu</span></button>
      </div>
    </header><div class="lat-fundo" data-lat="fechar"></div>`;
  }
  // menu lateral: recolher (fica lembrado), abrir no celular e o nome ao passar o mouse no menu recolhido
  try { if (localStorage.getItem("mapa-menu-mini") === "1") document.body.classList.add("menu-mini"); } catch { /* sem armazenamento */ }
  const latDica = document.createElement("span"); latDica.className = "lat-dica"; document.body.appendChild(latDica);
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest?.("[data-lat]");
    if (b) {
      const k = b.dataset.lat;
      if (k === "mini") { const on = document.body.classList.toggle("menu-mini"); try { localStorage.setItem("mapa-menu-mini", on ? "1" : "0"); } catch { /* */ } latDica.style.display = "none"; }
      else if (k === "abrir") document.body.classList.add("lat-aberto");
      else if (k === "fechar") document.body.classList.remove("lat-aberto");
      return;
    }
    if (ev.target.closest?.(".topo.lateral .nav-item, .topo.lateral .marca-topo")) document.body.classList.remove("lat-aberto");
  });
  function mostrarDica(ev) {
    const b = ev.target.closest?.(".topo.lateral [data-nome]");
    if (!b || !document.body.classList.contains("menu-mini") || innerWidth <= 900 || (ev.type === "focusin" && !b.matches(":focus-visible"))) { latDica.style.display = "none"; return; }
    const r = b.getBoundingClientRect(), c = b.querySelector(".contador")?.textContent.trim();
    latDica.textContent = b.dataset.nome + (c ? ` · ${c}` : ""); latDica.style.top = (r.top + r.height / 2) + "px"; latDica.style.display = "block";
  }
  document.addEventListener("mouseover", mostrarDica);
  document.addEventListener("focusin", mostrarDica);
  document.addEventListener("focusout", (ev) => { if (ev.target.closest?.(".topo.lateral")) latDica.style.display = "none"; });


  function telaMapeamento() {
    const lista = filtrados(S.rows);
    const novas = lista.filter((r) => r.nova).length;
    const total = lista.length;
    const telConf = lista.filter((r) => r.tel_status === "confirmado").length;
    const base = S.info?.atualizado_em ? `Dados da Receita Federal · última atualização em ${fmtData(S.info.atualizado_em)}` : "Dados da Receita Federal";
    let html = `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Mapeamento de administradoras</h1><p class="fraco" style="margin:0">Empresas ativas que administram condomínios, ordenadas por facilidade de contato.</p></div><span class="fonte-dados">${esc(base)}</span></div>`;
    if (S.msg) html += `<div class="aviso aviso-ok" role="status"><span>${esc(S.msg)}</span><button type="button" class="mini mini-ok" data-acao="fechar-msg">Fechar</button></div>`;
    if (S.erro) html += `<div class="aviso aviso-erro" role="alert"><span>${esc(S.erro)}</span></div>`;
    if (novas && !S.soNovas) html += `<section class="faixa-novas" aria-label="Empresas novas"><div class="linha-flex" style="gap:12px;flex-wrap:nowrap"><div class="sino">${ICONE.sino}</div><div class="pilha" style="gap:2px"><strong>${novas} ${novas === 1 ? "empresa nova aberta" : "empresas novas abertas"} no último mês</strong><span class="t12" style="color:#5B4A12">Empresa recém-aberta ainda está escolhendo sistema: é o melhor momento para chegar.</span></div></div><button type="button" class="btn btn-escuro" data-acao="so-novas">Ver só as novas</button></section>`;
    if (S.lg.carregado && !S.lg.dono) {
      const m = metricas(hojeISO(), hojeISO());
      html += `<section class="cartao hoje-mapa"><span class="t13"><b>Suas ligações de hoje:</b> ${fmtN(m.ligacoes)} ${m.ligacoes === 1 ? "contato" : "contatos"} · ${fmtN(m.primeira_ligacao)} ${m.primeira_ligacao === 1 ? "novo" : "novos"} · ${fmtN(m.follow_up)} follow-up${m.follow_up === 1 ? "" : "s"}${m.demo_agendada ? ` · ${fmtN(m.demo_agendada)} demo agendada${m.demo_agendada === 1 ? "" : "s"}` : ""}</span><span class="t12 fraco">Clique numa empresa da lista, preencha a ficha e salve: o contato já entra no relatório do dia.</span><button type="button" class="mini" data-acao="lg-rel-dia">Ver relatório do dia →</button></section>`;
    }
    html += filtrosHtml();
    if (S.mapeando) html += progressoHtml();
    html += `<section class="cartao resumo" aria-label="Resumo">
      ${indicador("Empresas encontradas", total, "neste filtro")}
      ${indicador("Telefone confirmado", telConf, "pela equipe")}
      ${indicador("Sistema identificado", lista.filter((r) => sistemaDe(r).nome).length, "pelo site ou pela equipe")}
      ${indicador("Usam Superlógica", lista.filter((r) => sistemaDe(r).nome === "Superlógica").length, "pelo site ou pela equipe")}
      ${indicador("Novas no último mês", novas, "abertas recentemente")}
    </section>
    <div class="abas" role="tablist" aria-label="Forma de ver">
      <button type="button" class="aba" role="tab" data-acao="aba" data-aba="lista" aria-selected="${S.aba === "lista"}">Lista de empresas</button>
      <button type="button" class="aba" role="tab" data-acao="aba" data-aba="cidades" aria-selected="${S.aba === "cidades"}">Por cidade</button>
    </div>`;
    if (S.carregando && !S.rows.length) return html + `<div class="cartao vazio">Carregando as empresas…</div>`;
    if (!S.rows.length && !S.cidades.length) return html + `<div class="cartao vazio"><b>Nenhuma cidade de ${esc(ufNome(S.uf))} foi mapeada ainda.</b><br>Digite uma cidade no campo "Mapear cidade" e clique em <b>Mapear</b>. O sistema busca as administradoras sozinho.</div>`;
    if (S.aba === "cidades") return html + cidadesHtml();
    return html + listaHtml(lista) + (S.selRow ? gaveta(painelHtml(), "fechar-painel") : "");
  }
  const indicador = (r, v, s) => `<div class="ind${v ? "" : " zero"}"><span class="rotulo">${r}</span><span class="v">${fmtN(v)}</span><span class="t12 fraco">${s}</span></div>`;

  function filtrosHtml() {
    const cont = (t) => (t === "Todas" ? S.rows.length : S.rows.filter((r) => r.tipo === t).length);
    return `<section class="cartao filtros" aria-label="Filtros">
      <div class="linha-filtros">
        <div class="campo"><label for="f-uf">Estado</label><select id="f-uf" data-acao="uf">${UFS.map(([u, n]) => `<option value="${u}" ${u === S.uf ? "selected" : ""}>${n} (${u})</option>`).join("")}</select></div>
        <div class="campo cid-campo"><span class="rotulo" id="cid-rotulo">Cidade</span>
          <button type="button" class="cid-botao ${S.cidade ? "com-cidade" : ""}" data-acao="cid-menu" aria-haspopup="listbox" aria-expanded="${S.cidMenu}" aria-labelledby="cid-rotulo cid-atual"><span id="cid-atual">${S.cidade ? esc(S.cidade) : `Todas as cidades`}</span>${ICONE.seta}</button>
          ${S.cidMenu ? menuCidadesHtml() : ""}
        </div>
        <div class="campo" style="flex:1 1 380px"><span class="rotulo">Tipo de empresa</span><div class="chips">${TIPOS.map((t) => `<button type="button" class="chip" data-acao="tipo" data-v="${t}" aria-pressed="${S.tipo === t}">${t}<b>${fmtN(cont(t))}</b></button>`).join("")}</div></div>
      </div>
      <div class="linha-filtros">
        <div class="campo" style="flex:1 1 420px"><span class="rotulo">Sistema atual (concorrente)${S.idSis ? ` <span class="fraco" style="font-weight:500">· verificando os sites ${fmtN(S.idSis.feitas)} de ${fmtN(S.idSis.total)}…</span>` : ""}</span><div class="chips">${botoesSistema(S.rows)}</div></div>
        <div class="campo" style="flex:1 1 420px"><span class="rotulo">Limpeza da lista</span><div class="chips">
          ${alternar("soAtivas", "Só empresas ativas")}${alternar("escExp", "Esconder já exportadas")}${alternar("soNovas", "Só novas (último mês)")}${alternar("escBase", "Esconder quem já liguei")}
        </div></div>
      </div>
      <div class="acoes-filtro">
        <form class="mapear-campo" data-acao="mapear-form" autocomplete="off">
          <div class="campo"><label for="f-mapear">Mapear cidade de ${esc(S.uf)}</label><input id="f-mapear" class="input" placeholder="Ex.: Santos" maxlength="80" value="${esc(S.mapeando ? S.mapeando.cidade : (S.cidade || ""))}" ${S.mapeando ? "disabled" : ""}></div>
          <button type="submit" class="btn btn-primario" ${S.mapeando ? "disabled" : ""}>${ICONE.pin} Mapear</button>
        </form>
        <button type="button" class="btn btn-sec" data-acao="exportar" ${filtrados(S.rows).length ? "" : "disabled"}>${ICONE.excel} Exportar Excel</button>
      </div>
    </section>`;
  }
  function menuCidadesHtml() {
    const todas = cidadesDoEstado();
    const mapeadas = todas.filter((c) => c.mapeada);
    const faltam = todas.filter((c) => !c.mapeada && !c.semEmpresas).length;
    return `<div class="cid-menu" role="dialog" aria-label="Escolher cidade de ${esc(ufNome(S.uf))}">
      <input id="cid-busca" class="input" type="search" placeholder="Buscar cidade de ${esc(S.uf)}" autocomplete="off" value="${esc(S.cidBusca)}">
      <button type="button" class="cid-op cid-todas ${!S.cidade ? "atual" : ""}" data-acao="cid-todas"><span class="pilha" style="gap:0"><b>Todas as cidades</b><span class="t12 fraco" id="cid-todas-sub">${esc(textoTodas())}</span></span></button>
      <button type="button" class="cid-estado" id="cid-estado" data-acao="mapear-estado" ${faltam && !S.mapeando ? "" : "hidden"}>${ICONE.pin} <span>${textoFaltam(faltam)}</span></button>
      <div class="cid-ordem" role="group" aria-label="Ordenar cidades"><span class="t12 fraco">Ordenar:</span><button type="button" class="cid-ord" data-acao="cid-ordem" data-v="az" aria-pressed="${S.cidOrdem === "az"}">A a Z</button><button type="button" class="cid-ord" data-acao="cid-ordem" data-v="mais" aria-pressed="${S.cidOrdem === "mais"}">Mais empresas</button></div>
      <div class="cid-lista" id="cid-lista" role="listbox" aria-label="Cidades">${opcoesCidadesHtml(todas)}</div>
    </div>`;
  }
  const textoFaltam = (n) => `Mapear o estado inteiro: buscar as empresas ${n === 1 ? "da cidade que falta" : `das outras ${fmtN(n)} cidades`}`;
  function textoTodas() {
    const todas = cidadesDoEstado();
    const mapeadas = todas.filter((c) => c.mapeada).length;
    const totalEmp = S.cidades.reduce((t, c) => t + c.qtd, 0);
    const fonte = todas.reduce((t, c) => t + (c.fonte || 0), 0);
    const comEmp = todas.filter((c) => (c.fonte || 0) > 0 || c.mapeada).length;
    const ja = `Já no sistema: ${fmtN(totalEmp)} ${totalEmp === 1 ? "empresa" : "empresas"} de ${fmtN(mapeadas)} ${mapeadas === 1 ? "cidade" : "cidades"}`;
    if (S.contando && S.contando.uf === S.uf) return `${ja}\nContando quantas existem em cada cidade: ${fmtN(S.contando.feitas)} de ${fmtN(S.contando.total)}…`;
    return fonte ? `${ja}\nExistem em ${ufNome(S.uf)}: ${fmtN(fonte)} empresas do ramo, em ${fmtN(comEmp)} cidades` : ja;
  }
  const qtdCidade = (c) => (c.mapeada ? c.qtd : c.fonte || 0);
  function opcoesCidadesHtml(todas = cidadesDoEstado()) {
    if (!todas.length) return `<p class="t13 fraco" style="padding:10px 12px;margin:0">Carregando as cidades…</p>`;
    const q = norm(S.cidBusca);
    let lista = q ? todas.filter((c) => norm(c.nome).includes(q)) : todas.slice();
    if (S.cidOrdem === "mais") lista.sort((a, b) => qtdCidade(b) - qtdCidade(a) || a.nome.localeCompare(b.nome));
    const contando = S.contando && S.contando.uf === S.uf;
    if (!lista.length) return `<p class="t13 fraco" style="padding:10px 12px;margin:0">Nenhuma cidade com esse nome em ${esc(S.uf)}.</p>`;
    return lista.map((c) => `<button type="button" role="option" class="cid-op ${S.cidadeId && S.cidadeId === c.id ? "atual" : ""}" data-acao="cid-escolher" data-id="${esc(c.id || "")}" data-nome="${esc(c.nome)}" data-mapeada="${c.mapeada}">
      <span>${esc(c.nome)}</span>${c.mapeada
        ? `<span class="cid-q num" title="${fmtN(c.qtd)} empresas no mapeamento">${fmtN(c.qtd)}</span>`
        : c.semEmpresas ? `<span class="cid-nada">nenhuma</span>`
        : c.fonte ? `<span class="cid-fonte"><span class="num" title="${fmtN(c.fonte)} empresas do ramo registradas; ao mapear, holdings ficam de fora">${fmtN(c.fonte)}</span><span class="cid-mapear">mapear</span></span>`
        : `<span class="cid-mapear">${contando ? "contando…" : "mapear"}</span>`}</button>`).join("");
  }

  function botoesSistema(rows, tipo = S.tipo) {
    const salvo = S.sistema; S.sistema = "Todos";
    const base = filtrados(rows, tipo); S.sistema = salvo;
    const cont = new Map(), pistas = new Map(); let sem = 0;
    base.forEach((r) => {
      const n = sistemaDe(r).nome;
      if (n) cont.set(n, (cont.get(n) || 0) + 1);
      else { sem++; const p = pistaDe(r); if (p) pistas.set("pista:" + p, (pistas.get("pista:" + p) || 0) + 1); }
    });
    const lista = [...cont.entries()].sort((a, b) => b[1] - a[1]);
    const listaP = [...pistas.entries()].sort((a, b) => b[1] - a[1]);
    if (S.sistema !== "Todos" && S.sistema !== "Não identificado" && !cont.has(S.sistema) && !pistas.has(S.sistema)) S.sistema = "Todos";
    const chip = (v, rot, n, extra = "") => `<button type="button" class="chip ${v !== "Todos" && v !== "Não identificado" ? "chip-sis" : ""} ${extra}" data-acao="sistema" data-v="${esc(v)}" aria-pressed="${S.sistema === v}">${esc(rot)}<b>${fmtN(n)}</b></button>`;
    // pista = existe um portal desse sistema com o nome da empresa; fica separado e "a conferir"
    return chip("Todos", "Todos", base.length) + lista.map(([n, q]) => chip(n, n, q)).join("")
      + listaP.map(([v, q]) => chip(v, `${v.slice(6)}? a conferir`, q, "chip-pista")).join("")
      + (sem ? chip("Não identificado", "Não identificado", sem) : "")
      + (!lista.length && !S.idSis ? `<span class="t12 fraco" style="align-self:center">Nenhum sistema encontrado nos sites destas empresas ainda.</span>` : "");
  }

  const alternar = (k, label) => `<button type="button" class="alternar" data-acao="alternar" data-k="${k}" aria-pressed="${S[k]}"><span class="cx">${S[k] ? "✓" : ""}</span><span>${label}</span></button>`;

  function progressoHtml() {
    const m = S.mapeando;
    const f = m.total ? Math.min(1, m.feitas / m.total) : 0.05;
    const est = S.estado;
    return `<section class="cartao prog" aria-live="polite">${est ? `<div class="linha-flex" style="justify-content:space-between"><span class="t13"><b>Mapeando ${esc(ufNome(est.uf))}:</b> cidade ${fmtN(est.atual)} de ${fmtN(est.total)} · ${fmtN(est.empresas)} empresas guardadas até agora</span><button type="button" class="mini" data-acao="parar-estado" ${est.parar ? "disabled" : ""}>${est.parar ? "Parando depois desta cidade…" : "Parar"}</button></div><span class="barra"><i style="width:${(est.atual / est.total * 100).toFixed(1)}%"></i></span>` : ""}<b>${esc(m.etapa)}</b><span class="barra"><i style="width:${(f * 100).toFixed(1)}%"></i></span><span class="t12 fraco">${esc(m.detalhe || "")}</span></section>`;
  }

  function cidadesHtml() {
    const buscadas = S.cidades.filter((c) => S.buscadas.has(norm(c.municipio)));
    const soltas = S.cidades.filter((c) => !S.buscadas.has(norm(c.municipio))).reduce((t, c) => t + c.qtd, 0);
    if (!buscadas.length) return `<div class="cartao vazio">Nenhuma cidade de ${esc(ufNome(S.uf))} foi mapeada ainda. Escolha uma cidade no campo Cidade para mapear.</div>`;
    const max = Math.max(...buscadas.map((c) => c.qtd));
    return `<section class="cartao pad pilha" style="gap:14px" aria-label="Concentração por cidade">
      <div class="pilha" style="gap:2px"><span style="font-size:16px;font-weight:700">Onde estão as administradoras</span><span class="t13 fraco">Cidades de ${esc(ufNome(S.uf))} já mapeadas. Clique numa cidade para ver a lista dela.</span></div>
      <div class="grade-cidades">${buscadas.map((c) => `<button type="button" class="cidade" data-acao="cidade" data-v="${esc(c.municipio)}" data-id="${esc(c.municipio_ibge || "")}">
        <span class="linha-flex" style="justify-content:space-between;align-items:baseline"><b>${esc(c.municipio)}</b><span class="q num">${fmtN(c.qtd)}</span></span>
        <span class="barra"><i style="width:${(c.qtd / max * 100).toFixed(1)}%"></i></span>
        <span class="t12 fraco">${c.novas ? `${c.novas} ${c.novas === 1 ? "nova" : "novas"} no último mês` : "nenhuma nova no último mês"}</span></button>`).join("")}</div>
      ${soltas ? `<p class="t12 fraco" style="margin:0">Mais ${fmtN(soltas)} ${soltas === 1 ? "empresa apareceu" : "empresas apareceram"} na busca de uma cidade vizinha, mas ${soltas === 1 ? "tem endereço" : "têm endereço"} em outra cidade. ${soltas === 1 ? "Ela aparece" : "Elas aparecem"} em Todas as cidades; a cidade delas só conta como mapeada depois de ser buscada.</p>` : ""}
    </section>`;
  }

  function listaHtml(lista, dists) {
    const regiao = !!dists;
    const mostrar = lista.slice(0, S.show);
    return `<section class="cartao lista ${regiao ? "regiao" : ""}" aria-label="Empresas mapeadas">
      <div class="lista-cab"><span style="font-size:15px;font-weight:700">Resultados <span class="fraco t13">· ${fmtN(lista.length)}</span></span>
        <span class="legenda">Confiança dos dados: <span class="selo s-conf">● Confirmado</span><span class="selo s-ident">● Identificado</span><span class="selo s-nao">● Não verificado</span><span class="selo s-errado">● Marcado como errado</span></span></div>
      ${lista.length ? "" : `<div class="vazio">${regiao ? "Nenhuma empresa mapeada dentro desse raio. Aumente a distância ou mapeie a cidade dessa região primeiro." : "Nenhuma empresa neste filtro. Tente tirar algum filtro de limpeza ou de sistema."}</div>`}
      ${lista.length ? `<div class="rolagem"><div class="tabela"><div class="t-cab">${regiao ? "<span>Distância</span>" : ""}<span>Empresa</span>${regiao ? "" : "<span>CNPJ</span>"}<span>Telefone</span><span>Sócio</span><span>Sistema atual</span><span>Contatabilidade</span></div>
        ${mostrar.map((r) => linhaEmpresa(r, regiao ? dists.get(r.cnpj) : null)).join("")}</div></div>` : ""}
      ${lista.length > mostrar.length ? `<div class="mais"><button type="button" class="btn btn-sec" data-acao="mais">Mostrar mais (${fmtN(lista.length - mostrar.length)} restantes)</button></div>` : ""}
    </section>`;
  }

  function caixaSistema(r) {
    const s = sistemaDe(r);
    const site = r.site ? `<a href="https://${esc(r.site)}" target="_blank" rel="noopener noreferrer">${esc(r.site)}</a>` : "";
    let corpo;
    if (s.nome) {
      const quem = r.sistema_status ? `<span class="origem origem-ok">${r.sistema_status === "confirmado" ? "Confirmado" : "Corrigido"} por ${esc(r.sistema_por || "")}</span>` : "";
      corpo = `<span class="linha-flex" style="gap:6px"><span class="selo s-sis" style="font-size:12px">${esc(s.nome)}</span><span class="t12 ${s.nivel === "provavel" ? "fraco" : "origem-ok"}">${s.nivel === "provavel" ? "Provável" : s.nivel === "corrigido" ? "Corrigido pela equipe" : "Confirmado pela equipe"}</span></span>
        ${r.sistema && s.nivel === "provavel" ? `<span class="t12 fraco" style="line-height:1.5">O site ${site} tem um link para o portal ${esc(r.sistema)}: <a href="${esc(r.sistema_prova)}" target="_blank" rel="noopener noreferrer" class="prova">ver o link</a>. Confirme na ligação.</span>` : ""}${quem}`;
    } else if (pistaDe(r)) {
      corpo = `<span class="linha-flex" style="gap:6px"><span class="selo s-pista" style="font-size:12px">${esc(r.sistema_pista)}?</span><span class="t12 fraco">A conferir</span></span>
        <span class="t12 fraco" style="line-height:1.5">Existe um portal ${esc(r.sistema_pista)} com o nome desta empresa: <a href="${esc(r.sistema_pista_url)}" target="_blank" rel="noopener noreferrer" class="prova">abrir o portal</a>. Pode ser outra empresa com nome parecido: veja se o logo do portal é dela ou pergunte na ligação.</span>`;
    } else {
      const txt = { sem_site: "A empresa usa e-mail pessoal (Gmail, Hotmail…), então não há site para verificar.", email_do_contador: "O e-mail registrado na Receita é do contador, não da administradora.", fora_do_ar: `O site ${site} não abriu quando foi verificado.`, sem_sistema_no_site: `O site ${site} não tem link para nenhum dos sistemas que o Mapa reconhece.` }[r.site_situacao] || "Ainda vai ser verificado pelo site.";
      corpo = `<span><span class="selo s-vazio">Não identificado</span></span><span class="t12 fraco" style="line-height:1.5">${txt} Pergunte na ligação.</span>`;
    }
    const marcado = !!r.sistema_status;
    const escolher = S.sisCorrigir === r.cnpj ? `<div class="linha-flex" style="gap:6px"><select id="sis-certo" class="input" style="height:36px;flex:1 1 180px"><option value="">Qual sistema ela usa?</option>${SOFTWARES.map((n) => `<option>${esc(n)}</option>`).join("")}<option>Outro sistema</option><option>Planilha / sem sistema</option><option>Não sei</option></select><button type="button" class="mini mini-ok" data-acao="sis-salvar">Salvar</button><button type="button" class="mini" data-acao="sis-cancelar">Cancelar</button></div>` : "";
    const botoes = marcado ? `<button type="button" class="mini" data-acao="desfazer" data-campo="Sistema">Desfazer</button>`
      : s.nome ? `<button type="button" class="mini mini-ok" data-acao="marcar" data-campo="Sistema" data-status="confirmado">✓ Confirmei</button><button type="button" class="mini mini-erro" data-acao="sis-corrigir">✗ Está errado</button>`
      : pistaDe(r) ? `<button type="button" class="mini mini-ok" data-acao="pista-ok">✓ É dela, confirmei</button><button type="button" class="mini mini-erro" data-acao="sis-corrigir">✗ Não é</button>`
      : `<button type="button" class="mini mini-ok" data-acao="sis-corrigir">Informar o sistema</button>`;
    return `<div class="caixa-cinza"><span class="rotulo">Sistema atual</span>${corpo}${escolher || `<span class="linha-flex">${botoes}</span>`}</div>`;
  }

  function painelHtml() {
    const r = S.selRow;
    if (!r) return `<aside class="cartao painel" data-vazio="true" aria-label="Detalhes da empresa"><div class="painel-vazio"><span class="painel-vazio-icone">${ICONE.busca}</span><b>Nenhuma empresa aberta</b><span class="fraco t13">Clique numa linha da lista para ver sócios, contatos e confirmar os dados.</span></div></aside>`;
    const soc = S.socios.get(r.cnpj_basico) || [];
    const marcas = S.marcas.get(r.cnpj) || {};
    const atual = r.atualizado_em ? ` · atualizado em ${fmtData(r.atualizado_em)}` : "";
    const end = [r.logradouro ? `${r.logradouro}${r.numero ? ", " + r.numero : ""}${r.complemento ? " - " + titulo(r.complemento) : ""}` : "", r.bairro, r.cep ? "CEP " + String(r.cep).replace(/^(\d{5})(\d{3})$/, "$1-$2") : ""].filter(Boolean).join(" · ");
    const campos = [
      ["Telefone", [r.telefone1, r.telefone2].filter(Boolean).join(" / ")],
      ["E-mail", r.email || ""],
      ["Endereço", end],
    ];
    const campo = ([label, valor]) => {
      const m = marcas[label];
      const [lvl, cls] = m?.status === "confirmado" ? ["Confirmado", "s-conf"] : m?.status === "errado" ? ["Marcado como errado", "s-errado"] : valor ? ["Identificado", "s-ident"] : ["Não encontrado", "s-vazio"];
      const src = m ? `<span class="origem ${m.status === "confirmado" ? "origem-ok" : "origem-erro"}">${m.status === "confirmado" ? "Confirmado" : "Marcado como errado"} por ${esc(m.usuario_nome)} em ${esc(fmtData(m.criado_em))}</span>` : `<span class="origem">Origem: Receita Federal (cadastro do CNPJ)${esc(atual)}</span>`;
      return `<div class="campo-ficha"><div class="linha-flex" style="justify-content:space-between"><span class="t12 fraco">${label}</span><span class="selo ${cls}">${lvl}</span></div>
        <span class="valor ${m?.status === "errado" ? "riscado" : ""}">${valor ? esc(valor) : '<span class="fraco">Não informado na Receita</span>'}</span>${src}
        ${label === "E-mail" && valor && m?.status !== "errado" ? `<span class="ct-acoes ct-sozinho">${botaoEmail(valor, nomeEmp(r), "ct-bt")}</span>` : ""}
        ${valor ? `<span class="linha-flex" style="margin-top:2px">${m ? `<button type="button" class="mini" data-acao="desfazer" data-campo="${label}">Desfazer</button>` : `<button type="button" class="mini mini-ok" data-acao="marcar" data-campo="${label}" data-status="confirmado">✓ Confirmei</button><button type="button" class="mini mini-erro" data-acao="marcar" data-campo="${label}" data-status="errado">✗ Está errado</button>`}${label === "Telefone" && r.telefone1 && /^\(\d{2}\) 9/.test(r.telefone1) ? `<a class="mini mini-ok" style="display:inline-flex;align-items:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/55${r.telefone1.replace(/\D/g, "")}">WhatsApp</a>` : ""}</span>` : ""}
      </div>`;
    };
    const checks = [
      [r.tel_status === "confirmado" || (r.telefone1 && r.tel_status !== "errado"), r.tel_status === "confirmado" ? "Telefone confirmado pela equipe" : "Tem telefone na Receita"],
      [!!r.email && r.email_status !== "errado", "Tem e-mail na Receita"],
      [soc.length > 0, "Sócio identificado"],
      [!!r.nome_condominio, "O nome indica administração de condomínios"],
    ];
    const grupo = S.grupo.filter((g) => g.cnpj !== r.cnpj);
    const wE = wppEmpresa(r);
    const blocoWpp = `<div class="campo-ficha"><span class="t12 fraco">WhatsApp</span>
      ${wE ? `<div class="ct-linha ct-claro" title="${wE.origem === "site" ? `Do botão de WhatsApp do site da empresa${r.whatsapp_em ? `, visto em ${esc(fmtData(r.whatsapp_em))}` : ""}` : "Celular do cadastro do CNPJ"}"><span class="ct-valor"><b class="num">${esc(fmtTel(nacional(wE.n)))}</b><span class="ct-tag">${wE.origem === "site" ? "site" : "CNPJ"}</span></span><span class="ct-acoes">${botaoWpp(nacional(wE.n), nomeEmp(r), "ct-bt")}</span></div>` : `<span class="valor"><span class="fraco">Não encontrado</span></span>`}</div>`;
    return `<aside class="cartao painel painel-lg" aria-label="Detalhes da empresa">
      <button type="button" class="mini fechar-painel" data-acao="fechar-painel">Fechar ✕</button>
      <div class="pilha">
        <span class="t11 fraco" style="font-weight:700;text-transform:uppercase;letter-spacing:.05em">Empresa selecionada</span>
        <h2>${esc(nomeEmp(r))}</h2>
        ${r.nome_fantasia && r.razao_social ? `<span class="t12 fraco">${esc(titulo(r.razao_social))}</span>` : ""}
        <span class="t13 fraco">${esc(r.tipo || "")} · ${esc(r.municipio || "")}/${esc(r.uf || "")} · <span class="num" style="white-space:nowrap">CNPJ ${esc(fmtCnpj(r.cnpj))}</span></span>
        <span class="linha-flex" style="gap:6px;margin-top:4px"><span class="selo ${r.situacao === "ATIVA" ? "s-conf" : "s-errado"}">${esc(titulo(r.situacao || "Sem situação"))}</span>${tagsEmpresa(r)}</span>
        <span class="origem">Situação cadastral · Origem: Receita Federal${r.data_inicio ? ` · aberta em ${esc(fmtData(r.data_inicio))}` : ""}</span>
        <span class="origem">O tipo (${esc(r.tipo || "")}) é definido pelo sistema a partir do nome e da atividade registrada na Receita.</span>
      </div>
      ${blocoLigacaoMapa(r)}
      <details class="lg-bloco" open><summary><b>Dados da Receita</b><span class="t12 fraco">sistema, contato, sócios</span></summary><div class="pilha receita-grade" style="gap:18px;margin-top:10px">
      ${caixaSistema(r)}
      <div class="pilha" style="gap:10px"><span style="font-size:12px;font-weight:700">Contato</span>${campo(campos[0])}${blocoWpp}${campos.slice(1).map(campo).join("")}</div>
      <div class="pilha" style="gap:10px">
        <div class="linha-flex" style="justify-content:space-between"><span style="font-size:12px;font-weight:700">Sócios e administradores</span>${soc.length ? '<span class="selo s-ident">Identificado</span>' : ""}</div>
        <span class="origem">Origem: Receita Federal (quadro societário)</span>
        ${soc.length ? soc.map((s) => `<div class="socio"><div class="ini">${esc(ini(s.nome))}</div><div class="pilha" style="gap:0"><span class="t13" style="font-weight:600">${esc(titulo(s.nome))}</span><span class="t11 fraco">${esc(s.qualificacao || "Sócio")}</span></div></div>`).join("") : '<span class="t13 fraco">A Receita não informa sócios para esta empresa.</span>'}
        ${grupo.length ? `<div class="caixa-roxa"><span class="t12" style="font-weight:700;color:var(--roxo)">Sócio com o mesmo nome em outras empresas</span><span class="t12" style="color:#4A3A5C">${grupo.length === 1 ? "Um sócio desta empresa tem o mesmo nome de um sócio de outra empresa do mapeamento." : `Sócios desta empresa têm o mesmo nome de sócios de mais ${grupo.length} empresas do mapeamento.`} A Receita não mostra o CPF completo, então confira se é a mesma pessoa. Se for, vale tratar como um grupo só na abordagem.</span>${grupo.slice(0, 6).map((g) => `<button type="button" class="mini mini-roxo" data-acao="sel" data-cnpj="${esc(g.cnpj)}">Ver ${esc(nomeEmp(g))} (${esc(g.municipio)}) →</button>`).join("")}</div>` : ""}
      </div>
      <div class="pilha" style="gap:8px"><span style="font-size:12px;font-weight:700">Por que está nesta posição</span>
        ${checks.map(([ok, l]) => `<div class="motivo"><span class="bol ${ok ? "bol-ok" : "bol-nao"}">${ok ? "✓" : "·"}</span><span>${l}</span></div>`).join("")}
        <span class="t12 fraco">Atividade principal: ${esc(CNAES[r.cnae_principal] || r.cnae_principal || "não informada")}</span>
      </div>
      </div></details>
      <div class="acoes-painel">
        <button type="button" class="btn btn-sec" data-acao="copiar">Copiar dados</button>
        <button type="button" class="btn btn-perigo" data-acao="remover">${S.confirmarRemocao ? "Confirmar remoção" : "Remover do mapeamento"}</button>
      </div>
    </aside>`;
  }

  /* ---------------------------------------------------------------- região */
  function telaRegiao() {
    const R = S.reg;
    const lista = filtrados(R.rows, R.tipo).sort((a, b) => (R.dist.get(a.cnpj) ?? 99) - (R.dist.get(b.cnpj) ?? 99));
    const cont = (t) => filtrados(R.rows, t).length;
    let html = `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Prospectar por região</h1><p class="fraco" style="margin:0">Digite o local que a equipe vai visitar e veja as administradoras em volta, da mais perto para a mais longe.</p></div></div>
    <section class="cartao regiao-busca">
      <div class="linha-filtros">
        <div class="campo busca-local"><label for="r-local">Endereço, bairro ou CEP</label><input id="r-local" class="input" placeholder="Ex.: Av. Ana Costa, 300, Santos" value="${esc(R.texto)}" autocomplete="off" role="combobox" aria-expanded="${!!R.lugares.length}" aria-controls="r-sug">
          ${R.lugares.length ? `<div class="sugestoes" id="r-sug" role="listbox">${R.lugares.map((l, i) => `<button type="button" role="option" data-acao="lugar" data-i="${i}"><b>${esc(l.nome)}</b><span class="t12 fraco">${esc(l.detalhe)}</span></button>`).join("")}</div>` : ""}
        </div>
        <div class="campo"><span class="rotulo">Distância</span><div class="chips">${[0.5, 1, 2, 5].map((k) => `<button type="button" class="chip" data-acao="raio" data-v="${k}" aria-pressed="${R.raio === k}">${k < 1 ? k * 1000 + " m" : k + " km"}</button>`).join("")}</div></div>
      </div>
      ${R.lugar ? `<div class="linha-flex t13"><span class="selo s-ident">Centro</span><b>${esc(R.lugar.nome)}</b><span class="fraco">${esc(R.lugar.detalhe)}</span></div>` : ""}
      ${R.lugar ? `<div class="campo"><span class="rotulo">Tipo de empresa</span><div class="chips">${TIPOS.map((t) => `<button type="button" class="chip" data-acao="r-tipo" data-v="${t}" aria-pressed="${R.tipo === t}">${t}<b>${fmtN(cont(t))}</b></button>`).join("")}</div></div>
      <div class="campo"><span class="rotulo">Sistema atual (concorrente)</span><div class="chips">${botoesSistema(R.rows, R.tipo)}</div></div>` : ""}
    </section>
    <p id="geo-status" class="selo s-ident t13" style="margin:0;display:block;padding:10px 14px" ${S.geo ? "" : "hidden"}>${esc(textoGeo())}</p>`;
    if (!R.lugar) return html + `<div class="cartao vazio">Comece digitando o endereço do lugar que a equipe vai visitar. Só aparecem empresas de cidades que já foram mapeadas na aba <b>Mapeamento</b>.</div>`;
    html += `<div id="mapa" class="mapa" role="img" aria-label="Mapa com as empresas em volta do local escolhido"></div>`;
    html += `<p class="t12 fraco" style="margin:-8px 0 0">${R.carregando ? "Procurando empresas em volta…" : `${fmtN(lista.length)} ${lista.length === 1 ? "empresa" : "empresas"} até ${R.raio < 1 ? R.raio * 1000 + " m" : R.raio + " km"}. A posição vem do endereço da Receita: quando a rua é longa, o ponto pode ficar algumas quadras deslocado.`}</p>`;
    html += `<div class="linha-flex" style="justify-content:flex-end"><button type="button" class="btn btn-sec" data-acao="exportar-regiao" ${lista.length ? "" : "disabled"}>${ICONE.excel} Exportar Excel</button></div>`;
    return html + listaHtml(lista, R.dist) + (S.selRow ? gaveta(painelHtml(), "fechar-painel") : "");
  }

  let mapa = null, camada = null;
  // Base do mapa: vetorial (OpenFreeMap, sem chave, nítido em qualquer zoom); se não carregar, cai no OpenStreetMap comum
  const MAPA_ATRIB = '&copy; <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  let mapaVetorP = null;
  function mapaVetor() {
    if (window.L && L.maplibreGL) return Promise.resolve(true);
    if (mapaVetorP) return mapaVetorP;
    const js = (src) => new Promise((ok, erro) => { const t = document.createElement("script"); t.src = src; t.onload = ok; t.onerror = erro; document.head.appendChild(t); });
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css"; document.head.appendChild(css);
    mapaVetorP = js("https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js").then(() => js("https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js")).then(() => !!L.maplibreGL).catch(() => false);
    return mapaVetorP;
  }
  function mapaBase(m) {
    const reserva = () => L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(m);
    mapaVetor().then((ok) => {
      if (mapa !== m) return;
      if (!ok) return reserva();
      try { L.maplibreGL({ style: "https://tiles.openfreemap.org/styles/liberty", attribution: MAPA_ATRIB }).addTo(m); }
      catch (e) { console.warn(e); reserva(); }
    });
  }
  function desenharMapa() {
    const R = S.reg, el = $("#mapa");
    if (!el || !R.lugar || !window.L) return;
    if (mapa) { mapa.remove(); mapa = null; }
    // Mapa claro e limpo (CARTO Voyager), nítido em telas de alta resolução; a roda do mouse só dá zoom depois de clicar no mapa
    mapa = L.map(el, { scrollWheelZoom: false, zoomControl: false, attributionControl: true }).setView([R.lugar.lat, R.lugar.lon], 14);
    L.control.zoom({ position: "topright", zoomInTitle: "Aproximar", zoomOutTitle: "Afastar" }).addTo(mapa);
    mapa.attributionControl.setPrefix(false);
    mapaBase(mapa);
    mapa.once("click", () => mapa.scrollWheelZoom.enable());
    el.addEventListener("mouseleave", () => mapa && mapa.scrollWheelZoom.disable());
    camada = L.layerGroup().addTo(mapa);
    const raioTxt = R.raio < 1 ? R.raio * 1000 + " m" : R.raio + " km";
    const circ = L.circle([R.lugar.lat, R.lugar.lon], { radius: R.raio * 1000, color: "#2A3F72", weight: 1.5, opacity: .55, dashArray: "6 6", fillColor: "#3B82F6", fillOpacity: 0.07, interactive: false }).addTo(camada);
    L.marker([R.lugar.lat, R.lugar.lon], { icon: L.divIcon({ className: "pino-wrap", html: '<div class="pino-centro"><i></i></div>', iconSize: [26, 26], iconAnchor: [13, 13] }), title: "Local da visita", zIndexOffset: 1000 }).addTo(camada)
      .bindTooltip("Local da visita", { direction: "top", offset: [0, -14], className: "mapa-dica" });
    // Etiqueta com o raio na borda de cima do círculo
    const norte = L.latLng(R.lugar.lat + (R.raio * 1000) / 111320, R.lugar.lon);
    L.marker(norte, { icon: L.divIcon({ className: "pino-wrap", html: `<span class="mapa-raio">${raioTxt}</span>`, iconSize: [60, 22], iconAnchor: [30, 11] }), interactive: false, keyboard: false }).addTo(camada);
    const usados = new Set();
    filtrados(R.rows, R.tipo).forEach((r) => {
      if (r.lat == null) return;
      const cor = COR_TIPO[r.tipo] || "#5B6475";
      usados.add(r.tipo);
      const sel = S.sel === r.cnpj;
      const m = L.marker([r.lat, r.lon], { icon: L.divIcon({ className: "pino-wrap", html: `<div class="pino${sel ? " sel" : ""}" style="--c:${cor}"></div>`, iconSize: [22, 22], iconAnchor: [11, 11] }), title: nomeEmp(r), riseOnHover: true, zIndexOffset: sel ? 900 : 0 }).addTo(camada);
      m.bindTooltip(`<b>${esc(nomeEmp(r))}</b><span>${esc(r.tipo || "")}${r.telefone1 ? " · " + esc(r.telefone1) : " · sem telefone"}</span>`, { direction: "top", offset: [0, -10], className: "mapa-dica" });
      m.on("click", () => selecionar(r.cnpj));
    });
    // Legenda das cores (só os tipos que aparecem)
    const leg = L.control({ position: "topleft" });
    leg.onAdd = () => { const d = L.DomUtil.create("div", "mapa-legenda"); d.innerHTML = Object.entries(COR_TIPO).filter(([t]) => usados.has(t)).map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join("") + `<span><i class="c"></i>Local da visita</span>`; L.DomEvent.disableClickPropagation(d); return d; };
    leg.addTo(mapa);
    mapa.fitBounds(circ.getBounds(), { padding: [24, 24] });
  }

  /* Localização feita pelo navegador (o serviço de mapas bloqueia servidores) */
  const BRASIL = "-74,-34,-34,6";
  async function photon(q, limite = 5) {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=${limite}&bbox=${BRASIL}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error("photon " + r.status);
    return ((await r.json()).features || []).filter((f) => f.properties?.countrycode === "BR");
  }
  const rotuloLugar = (p) => ({
    nome: p.street ? `${p.street}${p.housenumber ? ", " + p.housenumber : ""}` : p.name || "",
    detalhe: [p.street && p.name && p.name !== p.street ? p.name : null, p.district || p.locality, p.city, p.state].filter(Boolean).join(" · "),
  });

  let buscaT, buscaSeq = 0;
  async function buscarLugar(texto) {
    const seq = ++buscaSeq;
    if (texto.trim().length < 4) { S.reg.lugares = []; render(); focarLocal(); return; }
    let lugares = [];
    try {
      let q = texto;
      const cep = texto.replace(/\D/g, "");
      if (cep.length === 8 && /^[\d\s.-]+$/.test(texto.trim())) {
        const c = await fetch(`https://brasilapi.com.br/api/cep/v1/${cep}`, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
        if (c) q = [c.street, c.neighborhood, c.city, c.state].filter(Boolean).join(", ");
      }
      const vistos = new Set();
      for (const f of await photon(q)) {
        const [lon, lat] = f.geometry.coordinates, l = { ...rotuloLugar(f.properties), lat, lon };
        const k = l.nome + l.detalhe; if (vistos.has(k)) continue; vistos.add(k); lugares.push(l);
      }
    } catch (e) { console.warn(e); }
    if (seq !== buscaSeq) return;
    S.reg.lugares = lugares;
    if (!lugares.length) toast("Não achei esse lugar. Tente com o nome da rua e da cidade.");
    render(); focarLocal();
  }

  const textoGeo = () => (S.geo ? `Colocando no mapa as empresas mapeadas: ${fmtN(S.geo.feitas)} de ${fmtN(S.geo.total)}. Deixe esta página aberta; a lista se atualiza sozinha no fim.` : "");
  function mostrarGeo() { const el = $("#geo-status"); if (el) { el.textContent = textoGeo(); el.hidden = !S.geo; } else if (S.view === "regiao" && S.geo) render(); }

  // Verifica os sites das empresas que ainda não passaram pela identificação do sistema
  let sisRodando = false;
  async function identificarSistemas(uf) {
    if (sisRodando || !uf) return;
    sisRodando = true;
    try {
      const { data: fila } = await sb.rpc("sem_sistema", { p_uf: uf, p_limite: 600 });
      if (!fila?.length) return;
      S.idSis = { feitas: 0, total: fila.length }; if (S.view === "mapeamento") render();
      const partes = chunk(fila.map((x) => x.cnpj), 8);
      await Promise.all([0, 1].map(async () => {
        while (partes.length && S.user && S.uf === uf) {
          const parte = partes.shift();
          const r = await chamar(FUNCAO, { acao: "sistema", cnpjs: parte });
          (r.resultados || []).forEach((x) => { const row = S.rows.find((y) => y.cnpj === x.cnpj); if (row) Object.assign(row, { site: x.site, site_situacao: x.site_situacao, sistema: x.sistema, sistema_prova: x.sistema_prova, sistema_pista: x.sistema_pista || null, sistema_pista_url: x.sistema_pista_url || null, sistema_em: new Date().toISOString() }); });
          S.idSis.feitas += parte.length;
          if (S.view === "mapeamento" && !S.cidMenu && !document.activeElement?.matches?.("input, select")) render();
        }
      }));
    } catch (e) { console.warn(e); }
    finally { sisRodando = false; S.idSis = null; if (S.view === "mapeamento" && !S.cidMenu) render(); }
  }

  // Coloca no mapa as empresas que ainda não têm ponto, uma por segundo, em segundo plano
  let geoRodando = false;
  async function localizarPendentes(uf) {
    if (geoRodando || !uf) return;
    geoRodando = true;
    try {
      const { data: fila, error } = await sb.rpc("sem_local", { p_uf: uf, p_limite: 400 });
      if (error || !fila?.length) return;
      S.geo = { feitas: 0, total: fila.length }; mostrarGeo();
      const memo = new Map();
      for (const e of fila) {
        if (!S.user) break;
        const cidade = norm(e.municipio);
        const naCidade = (f) => [f.properties.city, f.properties.county, f.properties.name].some((c) => norm(c) === cidade);
        const rua = (e.logradouro || "").trim(), num = (e.numero || "").replace(/\D/g, "");
        const chave = `${rua}|${num}|${cidade}`;
        let achou = memo.get(chave);
        if (achou === undefined) {
          achou = null;
          const tentativas = [];
          if (rua) tentativas.push([`${rua}${num ? " " + num : ""}, ${e.municipio}, ${e.uf}`, (t) => (t === "house" && num ? "endereco" : "rua")]);
          if (e.bairro) tentativas.push([`${e.bairro}, ${e.municipio}, ${e.uf}`, () => "bairro"]);
          for (const [q, prec] of tentativas) {
            let fs = [];
            try { fs = await photon(q, 3); } catch { await new Promise((r) => setTimeout(r, 3000)); }
            await new Promise((r) => setTimeout(r, 1100));
            const f = fs.find(naCidade);
            if (f && ["house", "street", "district", "locality"].includes(f.properties.type)) {
              const p = prec(f.properties.type);
              achou = { lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], precisao: f.properties.type === "street" || f.properties.type === "house" ? p : "bairro" };
              break;
            }
          }
          memo.set(chave, achou);
        }
        await sb.rpc("salvar_local", achou
          ? { p_cnpj: e.cnpj, p_lat: achou.lat, p_lon: achou.lon, p_precisao: achou.precisao }
          : { p_cnpj: e.cnpj, p_lat: null, p_lon: null, p_precisao: "nao_encontrado" });
        S.geo.feitas++;
        mostrarGeo();
      }
    } catch (e) { console.warn(e); }
    finally {
      geoRodando = false; S.geo = null;
      if (S.view === "regiao") { if (S.reg.lugar) carregarRegiao(); else render(); }
    }
  }
  function focarLocal() { const i = $("#r-local"); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }

  async function carregarRegiao() {
    const R = S.reg;
    if (!R.lugar) return;
    R.carregando = true; render();
    try {
      const { data, error } = await sb.rpc("empresas_proximas", { p_lat: R.lugar.lat, p_lon: R.lugar.lon, p_raio_km: R.raio });
      if (error) throw error;
      R.dist = new Map((data || []).map((d) => [d.cnpj, d.distancia_km]));
      const cnpjs = [...R.dist.keys()];
      const rows = [];
      for (const parte of chunk(cnpjs, 150)) {
        const { data: d } = await sb.from("mapa").select(COLS).in("cnpj", parte);
        rows.push(...(d || []));
      }
      R.rows = rows;
      await Promise.all([carregarSocios(rows.map((r) => r.cnpj_basico)), carregarMarcas(cnpjs)]);
    } catch (e) { console.error(e); toast("Não deu para buscar as empresas em volta. Tente de novo."); }
    finally { R.carregando = false; render(); }
  }

  /* -------------------------------------------------------- listas e equipe */
  function telaListas() {
    if (!S.listas) { carregarListas(); return `<div class="cartao vazio">Carregando…</div>`; }
    const { exportacoes, atividade } = S.listas;
    const NOME_ACAO = { confirmou: "confirmou", marcou_errado: "marcou como errado", desfez: "desfez a marcação de", removeu: "removeu", exportou: "exportou" };
    return `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Listas exportadas</h1><p class="fraco" style="margin:0">Quem baixou listas do mapeamento e o que a equipe confirmou ou corrigiu.</p></div></div>
      <section class="cartao" style="overflow:hidden"><div class="lista-cab"><b>Exportações</b></div><div class="rolagem">${exportacoes.length ? `<table class="tab-simples"><thead><tr><th>Data</th><th>Quem</th><th>Lista</th><th>Empresas</th></tr></thead><tbody>${exportacoes.map((x) => `<tr><td class="num">${esc(dataHoraBR(x.criado_em))}</td><td>${esc(x.usuario_nome)}</td><td>${esc(x.empresa || "")}</td><td class="num">${fmtN(x.quantidade)}</td></tr>`).join("")}</tbody></table>` : `<div class="vazio">Nenhuma lista exportada ainda.</div>`}</div></section>
      <section class="cartao" style="overflow:hidden"><div class="lista-cab"><b>Atividade da equipe</b><span class="t12 fraco">últimas 60 ações</span></div><div class="rolagem">${atividade.length ? `<table class="tab-simples"><thead><tr><th>Data</th><th>Quem</th><th>O que fez</th></tr></thead><tbody>${atividade.map((x) => `<tr><td class="num">${esc(dataHoraBR(x.criado_em))}</td><td>${esc(x.usuario_nome || "")}</td><td>${esc(NOME_ACAO[x.acao] || x.acao)} ${x.campo ? `<b>${esc(x.campo.toLowerCase())}</b> de ` : ""}${esc(x.empresa || "")}${x.quantidade ? ` (${fmtN(x.quantidade)} empresas)` : ""}</td></tr>`).join("")}</tbody></table>` : `<div class="vazio">Nada por aqui ainda.</div>`}</div></section>`;
  }
  async function carregarListas() {
    if (S.buscandoListas) return; S.buscandoListas = true;
    const [a, b] = await Promise.all([
      sb.from("historico").select("criado_em,usuario_nome,empresa,quantidade").eq("acao", "exportou").order("criado_em", { ascending: false }).limit(100),
      sb.from("historico").select("criado_em,usuario_nome,acao,campo,empresa,quantidade").neq("acao", "exportou").order("criado_em", { ascending: false }).limit(60),
    ]);
    S.listas = { exportacoes: a.data || [], atividade: b.data || [] }; S.buscandoListas = false;
    renderDados();
  }

  function telaEquipe() {
    if (S.perfil?.papel !== "admin") return `<div class="cartao vazio">Só administradores podem ver esta tela.</div>`;
    if (!S.equipe) { carregarEquipe(); return `<div class="cartao vazio">Carregando a equipe…</div>`; }
    if (S.equipe.erro) return `<div class="aviso aviso-erro">${esc(S.equipe.erro)}</div>`;
    const pend = S.equipe.usuarios.filter((u) => !u.aprovado), ok = S.equipe.usuarios.filter((u) => u.aprovado);
    const cel = (c) => { const d = String(c || "").replace(/\D/g, ""); return d.length >= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, -4)}-${d.slice(-4)}` : ""; };
    return `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Equipe</h1><p class="fraco" style="margin:0">Quem pode entrar no Mapa Comercial. Cada pessoa cria a própria conta na tela de entrada e só entra depois que uma administradora aprova aqui. Você também troca o papel, gera senha nova ou desativa quem saiu da equipe.</p></div></div>
      ${pend.length ? `<section class="cartao pendentes" style="overflow:hidden"><div class="lista-cab"><b>Aguardando sua aprovação · ${pend.length}</b><span class="t12 fraco">Só aprove quem é da equipe.</span></div>
        ${pend.map((u) => `<div class="pendente"><div class="pilha" style="gap:2px"><b>${esc(u.nome)}</b><span class="t13">${esc(u.email)}${u.celular ? ` · ${esc(cel(u.celular))}` : ""}</span><span class="t12 fraco">${esc(rotuloFuncao(u.funcao))} · pediu acesso em ${esc(fmtData(u.criado_em))}</span></div>
          <div class="linha-flex"><button type="button" class="btn btn-primario" data-acao="usuario" data-op="aprovar" data-papel="sdr" data-id="${u.id}">Aprovar como SDR</button><button type="button" class="btn btn-sec" data-acao="usuario" data-op="aprovar" data-papel="admin" data-id="${u.id}">Aprovar como administradora</button><button type="button" class="btn btn-perigo" data-acao="usuario" data-op="recusar" data-id="${u.id}">Recusar</button></div></div>`).join("")}</section>` : ""}
      <section class="cartao pad pilha" style="gap:12px"><b>Adicionar pessoa você mesma</b>
        <form class="form-grade" data-acao="criar-usuario" autocomplete="off">
          <div class="campo"><label for="u-nome">Nome</label><input id="u-nome" class="input" required maxlength="60"></div>
          <div class="campo"><label for="u-email">E-mail</label><input id="u-email" class="input" type="email" required></div>
          <div class="campo"><label for="u-senha">Senha inicial (mín. 8)</label><input id="u-senha" class="input" type="text" minlength="8" required></div>
          <div class="campo"><label for="u-funcao">Função</label><select id="u-funcao" class="input">${FUNCOES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></div>
          <div class="campo"><label for="u-papel">Acesso</label><select id="u-papel" class="input"><option value="sdr">Só os próprios dados</option><option value="admin">Vê tudo (administrador)</option></select></div>
          <button type="submit" class="btn btn-primario">Adicionar</button>
        </form>
        <span class="t12 fraco">Passe a senha inicial para a pessoa por fora (WhatsApp, por exemplo). Ela pode trocar depois em "Esqueci a senha".</span>
      </section>
      <section class="cartao" style="overflow:hidden"><div class="rolagem"><table class="tab-simples"><thead><tr><th>Nome</th><th>E-mail</th><th>Celular</th><th>Função</th><th>Acesso</th><th>Último acesso</th><th>Ações</th></tr></thead><tbody>
        ${ok.map((u) => `<tr><td><b>${esc(u.nome)}</b>${u.ativo ? "" : ' <span class="selo s-errado">Desativado</span>'}</td><td>${esc(u.email)}</td><td class="num">${esc(cel(u.celular))}</td><td><select class="input" style="height:32px;min-width:120px" data-funcao-de="${u.id}" aria-label="Função de ${esc(u.nome)}">${FUNCOES.map(([k, l]) => `<option value="${k}" ${u.funcao === k ? "selected" : ""}>${l}</option>`).join("")}</select></td><td>${u.papel === "admin" ? "Vê tudo" : "Próprios dados"}</td><td class="num">${u.ultimo_acesso ? esc(fmtData(u.ultimo_acesso)) : "nunca entrou"}</td>
          <td><div class="linha-flex">${u.id === S.user.id ? '<span class="t12 fraco">você</span>' : `<button type="button" class="mini" data-acao="usuario" data-op="${u.ativo ? "desativar" : "reativar"}" data-id="${u.id}">${u.ativo ? "Desativar" : "Reativar"}</button><button type="button" class="mini" data-acao="usuario" data-op="papel" data-papel="${u.papel === "admin" ? "sdr" : "admin"}" data-id="${u.id}">${u.papel === "admin" ? "Tornar SDR" : "Tornar administrador"}</button>`}<button type="button" class="mini" data-acao="nova-senha" data-id="${u.id}" data-nome="${esc(u.nome)}">Nova senha</button></div></td></tr>`).join("")}
      </tbody></table></div></section>`;
  }
  async function carregarEquipe() {
    if (S.buscandoEquipe) return; S.buscandoEquipe = true;
    const data = await chamar("gerenciar-usuarios", { acao: "listar" }).finally(() => { S.buscandoEquipe = false; });
    S.equipe = data.erro || !data.usuarios ? { erro: data.erro && data.erro !== "rede" ? data.erro : "Não foi possível carregar a equipe." } : { usuarios: data.usuarios };
    renderDados();
  }

  /* --------------------------------------------------------------- login */
  function renderLogin(msg = "", erro = "") {
    app.innerHTML = `<div class="login-fundo">${ladoMarca()}<form class="login" id="form-login" autocomplete="on">
      <h1>Entrar</h1>
      <label for="l-email">E-mail</label><input id="l-email" type="email" autocomplete="username" required>
      <label for="l-senha">Senha</label><input id="l-senha" type="password" autocomplete="current-password" required>
      ${erro ? `<p class="erro-txt" role="alert">${esc(erro)}</p>` : ""}${msg ? `<p class="aviso aviso-ok" style="margin:4px 0 0">${esc(msg)}</p>` : ""}
      <button type="submit" class="btn btn-primario">Entrar</button>
      <button type="button" class="mini" style="align-self:center;border:none;text-decoration:underline" id="l-esqueci">Esqueci a senha</button>
      <div class="login-rodape">Ainda não tem conta? <button type="button" class="link-forte" id="l-criar">Criar conta</button></div>
    </form></div>`;
    $("#l-criar").onclick = () => { S.cadastro = true; render(); };
    $("#form-login").onsubmit = async (e) => {
      e.preventDefault();
      const b = e.target.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Entrando…";
      const { error } = await sb.auth.signInWithPassword({ email: $("#l-email").value.trim(), password: $("#l-senha").value });
      if (error) renderLogin("", /invalid/i.test(error.message) ? "E-mail ou senha incorretos." : /banned|disabled/i.test(error.message) ? "Seu acesso foi desativado. Fale com a administradora." : "Não foi possível entrar agora. Tente de novo.");
    };
    $("#l-esqueci").onclick = async () => {
      const email = $("#l-email").value.trim();
      if (!email) { renderLogin("", "Digite seu e-mail acima e clique de novo em Esqueci a senha."); return; }
      await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      renderLogin("Se esse e-mail tiver acesso, chega uma mensagem com o link para criar uma senha nova. Se não chegar, peça para a administradora gerar uma senha nova em Equipe.");
    };
  }
  function renderCadastro(erro = "") {
    const v = S.cadastroDados || {};
    app.innerHTML = `<div class="login-fundo">${ladoMarca()}<form class="login" id="form-cadastro" autocomplete="on" novalidate>
      <h1>Crie sua conta</h1>
      <p class="fraco t13" style="margin:0 0 4px">Leva menos de 1 minuto. Assim que criar, você já entra.</p>
      <label for="c-nome">Nome completo</label><input id="c-nome" autocomplete="name" maxlength="60" required value="${esc(v.nome || "")}">
      <label for="c-email">E-mail</label><input id="c-email" type="email" autocomplete="email" required value="${esc(v.email || "")}">
      <label for="c-cel">Celular (WhatsApp)</label><input id="c-cel" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="(13) 99999-9999" required value="${esc(v.celular || "")}">
      <label for="c-funcao">Sua função no time</label><select id="c-funcao" required><option value="">Escolha</option>${FUNCOES.map(([k, l]) => `<option value="${k}" ${v.funcao === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <label for="c-senha">Senha</label><input id="c-senha" type="password" autocomplete="new-password" minlength="8" required placeholder="Pelo menos 8 caracteres">
      ${erro ? `<p class="erro-txt" role="alert">${esc(erro)}</p>` : ""}
      <button type="submit" class="btn btn-primario">Criar minha conta</button>
      <div class="login-rodape">Já tem conta? <button type="button" class="link-forte" id="c-entrar">Entrar</button></div>
    </form></div>`;
    const cel = $("#c-cel");
    cel.oninput = () => {
      const d = cel.value.replace(/\D/g, "").slice(0, 11);
      cel.value = d.length > 6 ? `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}` : d.length > 2 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d;
    };
    $("#c-entrar").onclick = () => { S.cadastro = false; render(); };
    $("#form-cadastro").onsubmit = async (e) => {
      e.preventDefault();
      const dados = { nome: $("#c-nome").value.trim(), email: $("#c-email").value.trim().toLowerCase(), celular: cel.value, funcao: $("#c-funcao").value, senha: $("#c-senha").value };
      S.cadastroDados = { nome: dados.nome, email: dados.email, celular: dados.celular, funcao: dados.funcao };
      if (dados.nome.length < 2) return renderCadastro("Digite seu nome.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dados.email)) return renderCadastro("Digite um e-mail válido.");
      const dig = dados.celular.replace(/\D/g, "");
      if (dig.length < 10 || dig.length > 11) return renderCadastro("Digite o celular com DDD.");
      if (!dados.funcao) return renderCadastro("Escolha a sua função no time.");
      if (dados.senha.length < 8) return renderCadastro("A senha precisa ter pelo menos 8 caracteres.");
      const b = e.target.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Criando sua conta…";
      const r = await chamar("criar-conta", dados);
      if (r.erro) return renderCadastro(r.erro === "rede" ? "Sem conexão agora. Tente de novo." : r.erro);
      S.cadastro = false; S.cadastroDados = null;
      const { error } = await sb.auth.signInWithPassword({ email: dados.email, password: dados.senha });
      if (error) renderLogin("Conta criada! Entre com seu e-mail e senha."); else toast("Conta criada. Bem-vindo(a)!");
    };
  }

  function renderAguardando() {
    const primeiro = esc((S.perfil?.nome || "").split(" ")[0]);
    app.innerHTML = `<div class="login-fundo">${ladoMarca()}<div class="login" style="gap:14px">
      <div class="sino" style="width:48px;height:48px;border-radius:14px;font-size:22px" aria-hidden="true">⏳</div>
      <h1>Conta criada, ${primeiro}!</h1>
      <p style="margin:0">Agora uma administradora precisa liberar o seu acesso. Avise a Lua que você já se cadastrou.</p>
      <ol class="passos"><li class="feito"><span>Cadastro feito com <b>${esc(S.user?.email || "")}</b></span></li><li><span>A administradora aprova em <b>Equipe</b></span></li><li><span>Você entra e já vê as administradoras mapeadas</span></li></ol>
      <button type="button" class="btn btn-primario" id="a-verificar">Já fui aprovado, entrar</button>
      <button type="button" class="mini" style="align-self:center;border:none;text-decoration:underline" id="a-sair">Sair</button>
    </div></div>`;
    $("#a-verificar").onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = "Verificando…";
      await carregarPerfil();
      if (S.perfil.aprovado) { render(); await carregarMapeamento(); localizarPendentes(S.uf); }
      else { render(); toast("Ainda não foi aprovado. Tente de novo daqui a pouco."); }
    };
    $("#a-sair").onclick = () => sb.auth.signOut();
  }

  function renderNovaSenha(erro = "") {
    app.innerHTML = `<div class="login-fundo">${ladoMarca()}<form class="login" id="form-senha"><h1>Criar senha nova</h1>
      <label for="n-senha">Senha nova (mín. 8 caracteres)</label><input id="n-senha" type="password" minlength="8" autocomplete="new-password" required>
      ${erro ? `<p class="erro-txt" role="alert">${esc(erro)}</p>` : ""}<button type="submit" class="btn btn-primario">Salvar senha</button></form></div>`;
    $("#form-senha").onsubmit = async (e) => {
      e.preventDefault();
      const { error } = await sb.auth.updateUser({ password: $("#n-senha").value });
      if (error) return renderNovaSenha("Não foi possível salvar. Use pelo menos 8 caracteres.");
      S.recuperando = false; toast("Senha salva"); iniciar();
    };
  }

  /* --------------------------------------------------------------- ações */
  async function selecionar(cnpj) {
    S.confirmarRemocao = false;
    let r = S.rows.find((x) => x.cnpj === cnpj) || S.reg.rows.find((x) => x.cnpj === cnpj);
    if (!r) { const { data } = await sb.from("mapa").select(COLS).eq("cnpj", cnpj).maybeSingle(); r = data; if (r) await Promise.all([carregarSocios([r.cnpj_basico]), carregarMarcas([cnpj])]); }
    if (!r) return;
    S.sel = cnpj; S.selRow = r; S.grupo = [];
    render();
    const nomes = (S.socios.get(r.cnpj_basico) || []).map((s) => s.nome);
    if (nomes.length) {
      const { data: outros } = await sb.from("socios").select("cnpj_basico").in("nome", nomes.slice(0, 20)).neq("cnpj_basico", r.cnpj_basico).limit(50);
      const basicos = [...new Set((outros || []).map((o) => o.cnpj_basico))];
      if (basicos.length) {
        const { data: emps } = await sb.from("mapa").select("cnpj,cnpj_basico,razao_social,nome_fantasia,municipio").in("cnpj_basico", basicos).eq("removido", false).limit(20);
        if (S.sel === cnpj) { S.grupo = emps || []; render(); }
      }
    }
  }

  async function marcar(campo, status, valor = null) {
    const r = S.selRow; if (!r) return;
    const { error } = await sb.from("marcacoes").upsert({ cnpj: r.cnpj, campo, status, valor, usuario_id: S.user.id, usuario_nome: S.perfil.nome }, { onConflict: "cnpj,campo" });
    if (error) { toast("Não foi possível salvar. Tente de novo."); return; }
    await recarregarEmpresa(r.cnpj); toast(status === "confirmado" ? `${campo} confirmado` : `${campo} marcado como errado`); render();
  }
  async function desfazer(campo) {
    const r = S.selRow; if (!r) return;
    const { error } = await sb.from("marcacoes").delete().eq("cnpj", r.cnpj).eq("campo", campo);
    if (error) { toast("Não foi possível desfazer."); return; }
    await recarregarEmpresa(r.cnpj); render();
  }
  async function remover() {
    const r = S.selRow; if (!r) return;
    if (!S.confirmarRemocao) { S.confirmarRemocao = true; render(); return; }
    const { error } = await sb.from("removidos").insert({ cnpj: r.cnpj, motivo: "Removida pela equipe", usuario_id: S.user.id, usuario_nome: S.perfil.nome });
    if (error) { toast("Não foi possível remover."); return; }
    S.rows = S.rows.filter((x) => x.cnpj !== r.cnpj); S.reg.rows = S.reg.rows.filter((x) => x.cnpj !== r.cnpj);
    S.sel = null; S.selRow = null; S.confirmarRemocao = false; toast(`${nomeEmp(r)} saiu do mapeamento`); render();
  }
  async function copiar() {
    const r = S.selRow; if (!r) return;
    const soc = (S.socios.get(r.cnpj_basico) || []).map((s) => `${titulo(s.nome)} (${s.qualificacao || "Sócio"})`).join(", ");
    const txt = [nomeEmp(r), `CNPJ: ${fmtCnpj(r.cnpj)}`, `Telefone: ${[r.telefone1, r.telefone2].filter(Boolean).join(" / ") || "não informado"}`, `E-mail: ${r.email || "não informado"}`, `Endereço: ${[r.logradouro, r.numero, r.bairro, r.municipio + "/" + r.uf].filter(Boolean).join(", ")}`, `Sócios: ${soc || "não informado"}`].join("\n");
    try { await navigator.clipboard.writeText(txt); toast("Dados copiados"); } catch { toast("Não deu para copiar automaticamente."); }
  }

  async function exportar(lista, nomeLista) {
    if (!lista.length) return;
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const cab = ["Empresa", "Razão social", "CNPJ", "Tipo", "Situação", "Telefone", "Telefone 2", "Status do telefone", "E-mail", "Sócios", "Endereço", "Bairro", "Cidade", "UF", "CEP", "Aberta em", "Contatabilidade", "Sistema atual", "Como o sistema foi identificado", "Site", "Distância (km)"];
    const linhas = lista.map((r) => {
      const soc = (S.socios.get(r.cnpj_basico) || []).map((s) => `${titulo(s.nome)} (${s.qualificacao || "Sócio"})`).join("; ");
      const d = S.reg.dist.get(r.cnpj);
      return [nomeEmp(r), titulo(r.razao_social), fmtCnpj(r.cnpj), r.tipo, titulo(r.situacao), r.telefone1, r.telefone2, r.tel_status === "confirmado" ? "Confirmado" : r.tel_status === "errado" ? "Errado" : "Receita", r.email, soc, [r.logradouro, r.numero, r.complemento].filter(Boolean).join(", "), r.bairro, r.municipio, r.uf, r.cep, fmtData(r.data_inicio), r.nota, sistemaDe(r).nome || (pistaDe(r) ? `Possível: ${r.sistema_pista} (a conferir)` : "Não identificado"), (() => { const x = sistemaDe(r); return !x.nome ? (pistaDe(r) ? `A conferir: existe portal ${r.sistema_pista} com o nome da empresa (${r.sistema_pista_url}), pode ser outra empresa` : motivoSemSistema(r)) : x.nivel === "provavel" ? `Provável: link no site (${r.sistema_prova})` : x.nivel === "corrigido" ? `Corrigido por ${r.sistema_por}` : `Confirmado por ${r.sistema_por}`; })(), r.site || "", nomeLista.startsWith("Região") && d != null ? d.toFixed(2).replace(".", ",") : ""].map(q).join(";");
    });
    const blob = new Blob(["﻿" + [cab.map(q).join(";"), ...linhas].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `mapa-comercial-${norm(nomeLista).replace(/[^a-z0-9]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    for (const parte of chunk(lista, 500)) await sb.from("exportacoes").insert(parte.map((r) => ({ cnpj: r.cnpj, usuario_id: S.user.id, usuario_nome: S.perfil.nome })));
    await sb.from("historico").insert({ usuario_id: S.user.id, usuario_nome: S.perfil.nome, acao: "exportou", empresa: nomeLista, quantidade: lista.length });
    toast(`Planilha com ${fmtN(lista.length)} empresas baixada`);
    S.listas = null;
  }

  async function registrarBusca(uf, cidade, qtd) {
    const m = (await cidadesIbge(uf)).find((x) => norm(x.nome) === norm(cidade));
    // guarda quantas empresas daquela cidade estão de fato no mapeamento (pelo código do IBGE)
    if (m && qtd > 0) { const { count } = await sb.from("mapa").select("cnpj", { count: "exact", head: true }).eq("municipio_ibge", m.id).eq("removido", false); if (count != null) qtd = count; }
    const linha = { uf, nome: m ? m.nome : cidade, municipio_ibge: m ? m.id : null, qtd, buscada_em: new Date().toISOString() };
    S.buscadas.set(norm(linha.nome), linha);
    await sb.from("cidades_buscadas").upsert(linha, { onConflict: "uf,nome" });
  }

  async function mapearCidade(cidade, lote = false) {
    cidade = cidade.trim().replace(/\s+/g, " ");
    if (cidade.length < 2) { toast("Digite o nome da cidade."); return; }
    if (!lote && S.mapeando) { toast("Espere o mapeamento atual terminar."); return; }
    const uf = S.uf;
    S.mapeando = { etapa: `Procurando administradoras em ${cidade}/${uf}…`, feitas: 0, total: 0, detalhe: "", cidade }; S.msg = ""; S.erro = ""; render();
    try {
      const cnpjs = []; let pagina = 1;
      for (;;) {
        const r = await chamar(FUNCAO, { acao: "listar", cidade, uf, pagina });
        if (r.erro === "rede") throw new Error("rede");
        if (r.erro === "cidade_nao_encontrada") throw new Error(`Não encontrei ${cidade} em ${ufNome(uf)}. Confira o nome completo da cidade e o estado.`);
        if (r.erro === "fonte_mudou") throw new Error("A fonte da lista de empresas mudou de formato. Avise a Lua para ajustar a busca.");
        if (r.erro === "faca_login") throw new Error("Sua sessão expirou. Saia e entre de novo.");
        if (r.erro) throw new Error("A busca falhou agora. Tente de novo em alguns minutos.");
        cnpjs.push(...(r.empresas || []).map((e) => e.cnpj));
        S.mapeando.detalhe = `${fmtN(cnpjs.length)} de ${fmtN(r.total)} empresas do ramo encontradas`; render();
        if (!r.proxima) break; pagina = r.proxima;
      }
      if (!cnpjs.length) { await registrarBusca(uf, cidade, 0); if (lote) return { gravadas: 0 }; throw new Error(`Nenhuma empresa do ramo registrada em ${cidade}/${uf}.`); }
      const tot = { gravadas: 0, holdings: 0, sem: 0 };
      S.mapeando.total = cnpjs.length;
      // levas de 15 empresas, duas ao mesmo tempo
      const fila = chunk([...new Set(cnpjs)], 15);
      S.mapeando.etapa = `Buscando CNPJ, sócios e contatos na Receita…`;
      const mostrar = () => { S.mapeando.detalhe = `${fmtN(S.mapeando.feitas)} de ${fmtN(cnpjs.length)} empresas consultadas · ${fmtN(tot.gravadas)} guardadas no mapeamento`; render(); };
      mostrar();
      await Promise.all([0, 1].map(async () => {
        while (fila.length) {
          const parte = fila.shift();
          let r = null;
          for (let t = 0; t < 2 && !r; t++) { const d = await chamar(FUNCAO, { acao: "gravar", cnpjs: parte }); if (d && !d.erro) r = d; }
          if (r) { tot.gravadas += r.gravadas; tot.holdings += r.holdings; tot.sem += r.sem_dados; } else tot.sem += parte.length;
          S.mapeando.feitas += parte.length; mostrar();
        }
      }));
      await registrarBusca(uf, cidade, tot.gravadas);
      if (lote) return tot;
      S.mapeando = null;
      const { data: c } = await sb.rpc("cidades_da_uf", { p_uf: uf, p_so_ativas: false });
      const achada = (c || []).find((x) => norm(x.municipio) === norm(cidade));
      const doIbge = (IBGE.get(uf) || []).find((m) => norm(m.nome) === norm(cidade));
      S.cidade = doIbge ? doIbge.nome : achada ? achada.municipio : null;
      S.cidadeId = doIbge ? doIbge.id : achada?.municipio_ibge ? String(achada.municipio_ibge) : null;
      S.aba = "lista"; S.sel = null; S.selRow = null;
      S.msg = `${cidade}/${uf} mapeada: ${fmtN(tot.gravadas)} empresas no mapeamento.${tot.holdings ? ` ${fmtN(tot.holdings)} holdings ficaram de fora.` : ""}${tot.sem ? ` ${fmtN(tot.sem)} não tiveram resposta da Receita agora; mapeie de novo mais tarde para completar.` : ""}`;
      salvarPreferencias();
      await carregarMapeamento();
      localizarPendentes(uf);
      identificarSistemas(uf);
    } catch (e) {
      if (/^Não encontrei/.test(e.message)) await registrarBusca(uf, cidade, 0).catch(() => {});
      if (lote) { if (e.message === "rede") throw e; return { gravadas: 0, falhou: !/^Não encontrei/.test(e.message) }; }
      S.mapeando = null;
      S.erro = e.message === "rede" ? "Sem conexão com o servidor. Verifique a internet e tente de novo." : e.message;
      render();
    }
  }

  // Mapeia, uma por uma, as cidades do estado que ainda não têm nada no mapeamento
  async function mapearEstado() {
    if (S.mapeando) return;
    const uf = S.uf;
    await cidadesIbge(uf);
    // as cidades com mais empresas primeiro
    const faltam = cidadesDoEstado().filter((c) => !c.mapeada && !c.semEmpresas).sort((x, y) => (y.fonte || 0) - (x.fonte || 0));
    if (!faltam.length) { toast("Todas as cidades deste estado já foram mapeadas."); return; }
    S.cidMenu = false; S.cidade = null; S.cidadeId = null; S.msg = ""; S.erro = "";
    S.estado = { uf, atual: 0, total: faltam.length, empresas: 0, parar: false, falhas: 0 };
    try {
      for (const c of faltam) {
        if (S.estado.parar || !S.user) break;
        S.estado.atual++;
        S.mapeando = { etapa: `Procurando administradoras em ${c.nome}/${uf}…`, feitas: 0, total: 0, detalhe: "", cidade: c.nome }; render();
        const r = await mapearCidade(c.nome, true);
        S.estado.empresas += r?.gravadas || 0; if (r?.falhou) S.estado.falhas++;
      }
      const e = S.estado;
      S.msg = `${ufNome(uf)}: ${fmtN(e.atual)} de ${fmtN(e.total)} cidades que faltavam foram procuradas e ${fmtN(e.empresas)} empresas entraram no mapeamento.${e.atual < e.total ? " Clique de novo em Mapear as cidades que faltam para continuar de onde parou." : ""}${e.falhas ? ` Em ${fmtN(e.falhas)} cidades a busca não respondeu; elas continuam na lista para tentar de novo.` : ""}`;
    } catch (e) {
      S.erro = "Sem conexão com o servidor. O que já foi mapeado ficou guardado; clique de novo para continuar.";
    } finally {
      S.mapeando = null; S.estado = null; salvarPreferencias();
      await carregarMapeamento(); localizarPendentes(uf); identificarSistemas(uf);
    }
  }

  /* ------------------------------------------------- ligações e relatórios */
  // O resultado é o que aconteceu na ligação. Se ela é contato novo ou follow-up o sistema descobre sozinho:
  // a primeira ligação para a administradora é nova, as seguintes são follow-up.
  const RESULTADOS = [
    ["conversou", "Contato realizado", "s-ident"],
    ["sem_contato", "Não atendeu / sem contato", "s-vazio"],
    ["negativa", "Negativa", "s-errado"],
    ["demo_agendada", "Demo agendada", "s-roxo"],
    ["demo_realizada", "Demo realizada", "s-conf"],
    ["contrato", "Contrato fechado", "s-conf"],
    ["anotacao", "Só anotação", "s-neutro"],
  ];
  const RES = Object.fromEntries(RESULTADOS.map(([k, l, c]) => [k, { l, c }]));
  const LIGACAO = new Set(["conversou", "sem_contato", "negativa", "demo_agendada"]);
  // Sem contato não é contato: a partir de 25/11/2026 ele não conta como contato novo nem como follow-up
  // (fica só em "Sem contato"). Os registros de antes continuam contando como contavam.
  const SEM_CONTATO_NAO_CONTA_DESDE = "2026-11-25";
  const contaComoContato = (r) => LIGACAO.has(r.tipo) && !(r.tipo === "sem_contato" && r.data >= SEM_CONTATO_NAO_CONTA_DESDE);
  const ETAPA = { prospeccao: ["Em prospecção", "s-neutro"], demo_agendada: ["Demo agendada", "s-roxo"], demo_realizada: ["Demo realizada", "s-ident"], contrato: ["Contrato fechado", "s-conf"], negativa: ["Negativa", "s-errado"] };
  const FUNIL = [
    ["mapeamento", "Mapeamento", "Ainda não contatadas"], ["indisponivel", "Indisponível", "Não conseguiu falar"], ["contato", "Contato", "Já conversou"],
    ["follow_semestral", "Follow-up semestral", "Retomar em 6 meses"], ["sem_interesse", "Sem interesse", ""], ["demonstracao", "Demonstração", "Agendada ou feita"], ["contrato", "Contrato fechado", ""],
  ];
  const FUNIL_NOME = Object.fromEntries(FUNIL.map(([k, l]) => [k, l]));
  const FUNIL_COR = { mapeamento: "s-neutro", indisponivel: "s-vazio", contato: "s-ident", follow_semestral: "s-nao", sem_interesse: "s-errado", demonstracao: "s-roxo", contrato: "s-conf" };
  const FILTRO_ETAPA = [["todas", "Todas"], ["prospeccao", "Em prospecção"], ["demo_agendada", "Demo agendada"], ["demo_realizada", "Demo realizada"], ["contrato", "Contrato"], ["negativa", "Negativa"]];
  const CAMPOS = [
    ["nome", "Administradora"], ["telefones", "Números disponíveis para contato"], ["whatsapp", "WhatsApp"], ["horario_funcionamento", "Horário de funcionamento"],
    ["cidade", "Cidade"], ["uf", "UF"], ["sistema", "Sistema usado"], ["qtd_condominios", "Quantos condomínios atende"], ["qtd_unidades", "Quantas unidades"],
    ["atendente", "Nome de quem atendeu a ligação"], ["email", "E-mail para contato"], ["numero_responsavel", "Número do responsável"],
    ["melhor_horario", "Melhor horário para falar com o responsável"], ["responsavel", "Nome do responsável"], ["cnpj", "CNPJ"],
  ];
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const TZ = "America/Sao_Paulo";
  const pad2 = (n) => String(n).padStart(2, "0");
  // data e hora em São Paulo: um formatador só, e cada timestamp convertido uma vez (guardado num Map)
  const FMT_SP = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const partesSP = (d) => { const p = {}; for (const x of FMT_SP.formatToParts(d)) p[x.type] = x.value; return `${p.year}-${p.month}-${p.day}T${p.hour === "24" ? "00" : p.hour}:${p.minute}`; };
  const CACHE_SP = new Map();
  const dataHoraBR = (ts) => { const l = localSP(ts); return l ? `${l.slice(8, 10)}/${l.slice(5, 7)}/${l.slice(0, 4)}, ${l.slice(11, 16)}` : ""; };
  function localSP(ts) {
    if (!ts) return "";
    let v = CACHE_SP.get(ts);
    if (v === undefined) { const d = new Date(ts); v = isNaN(d) ? "" : partesSP(d); if (CACHE_SP.size > 60000) CACHE_SP.clear(); CACHE_SP.set(ts, v); }
    return v;
  }
  // "hoje" calculado no máximo uma vez por minuto
  let HOJE = { ate: 0, v: "" };
  const hojeISO = () => { const n = Date.now(); if (n >= HOJE.ate) HOJE = { ate: n - (n % 60000) + 60000, v: partesSP(new Date(n)).slice(0, 10) }; return HOJE.v; };
  const isoData = (iso) => new Date(iso + "T12:00:00Z");
  const somaDias = (iso, n) => { const d = isoData(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const segundaDe = (iso) => somaDias(iso, -((isoData(iso).getUTCDay() + 6) % 7));
  const ddmm = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
  const ddmmaaaa = (iso) => iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "";
  const extenso = (iso, hora) => `${iso.slice(8, 10)} de ${MESES[+iso.slice(5, 7) - 1]}${hora ? ` às ${hora}` : ""}`;

  S.lg = { dono: null, carregado: false, carregando: false, fichas: [], regs: [], base: [], rels: [], pessoas: null, busca: "", etapa: "todas", sel: null, novo: false, apagar: null, mostrar: 100, dadosAberto: true, idx: new Map(), modo: (() => { try { return localStorage.getItem("mapa-adm-modo") || "quadro"; } catch { return "quadro"; } })(), porColuna: {}, arrastando: null, arrastou: false };
  S.rl = { periodo: "dia", ref: hojeISO(), editObs: false, editAj: false, editReg: null };

  const donoAtual = () => S.lg.dono || (S.perfil?.funcao === "gestor" && S.perfil?.papel !== "admin" ? "todos" : S.user.id);
  const souDono = () => donoAtual() === S.user.id;

  // busca tudo em páginas de 1000, várias ao mesmo tempo: quantas páginas pedir de uma vez vem do tamanho da última busca (guardado por chave)
  async function tudo(montar, chave) {
    let guardado = 0; try { guardado = +localStorage.getItem("mc-tam-" + chave) || 0; } catch { /* sem armazenamento */ }
    // sem tamanho guardado (primeira vez neste navegador): pede 3 páginas de uma vez
    let lote = !chave ? 1 : guardado ? Math.min(8, Math.ceil((guardado + 1) / 1000)) : 3;
    const out = [];
    for (let de = 0; ; de += lote * 1000) {
      const res = await Promise.all(Array.from({ length: lote }, (_, i) => montar().range(de + i * 1000, de + i * 1000 + 999)));
      let cheia = true;
      for (const { data, error } of res) { if (error) throw error; out.push(...(data || [])); if (!data || data.length < 1000) cheia = false; }
      if (!cheia) break;
      lote = 2;
    }
    if (chave) try { localStorage.setItem("mc-tam-" + chave, String(out.length)); } catch { /* sem armazenamento */ }
    return out;
  }
  const COLS_REG = "id,ficha_id,usuario_id,data,tipo,detalhe,detalhes,envio,canal,criado_em,brecha_id";
  const COLS_FICHA = "id,usuario_id,cnpj,nome,telefones,whatsapp,horario_funcionamento,cidade,uf,sistema,qtd_condominios,qtd_unidades,atendente,email,numero_responsavel,melhor_horario,responsavel,etapa,funil,demo_em,demo_formato,contrato_em,criado_em,atualizado_em,contato_anterior,retorno_em,retorno_nota,observacoes,temperatura";
  // busca as anotações de uma ficha (as importadas do Agendor não vêm na abertura do sistema)
  async function garantirTextos(fichaId) {
    const L = S.lg; if (!L.textosFicha || L.textosFicha.has(fichaId)) return;
    L.textosFicha.add(fichaId);
    const regs = L.porFicha.get(fichaId) || []; if (!regs.some((r) => r.texto === undefined)) return;
    const { data, error } = await sb.from("registros").select("id,texto").eq("ficha_id", fichaId);
    if (error) { L.textosFicha.delete(fichaId); return; }
    const t = new Map((data || []).map((r) => [r.id, r.texto])); for (const r of regs) if (t.has(r.id)) r.texto = t.get(r.id);
    if (!preencherTextos(fichaId)) render();
  }
  // os textos chegaram: preenche só os cartões que já estão na tela (sem refazer a ficha, sem reiniciar as animações)
  function preencherTextos(fichaId) {
    const lugares = app.querySelectorAll("[data-texto]"); if (!lugares.length) return S.view !== "mapa";
    const porId = new Map((S.lg.porFicha.get(fichaId) || []).map((r) => [r.id, r]));
    let achou = false;
    for (const el of lugares) {
      const r = porId.get(el.dataset.texto); if (!r || r.texto === undefined) continue;
      achou = true;
      if (el.classList.contains("mc-texto")) el.outerHTML = textoReg(r);
      else el.outerHTML = esc(tituloReg(r));
    }
    return achou;
  }
  async function carregarLig() {
    const L = S.lg; if (L.carregando) return; L.carregando = true;
    const pessoasP = (S.perfilP || Promise.resolve()).then(garantirPessoas);
    const dono = donoAtual();
    const q = (t, cols) => () => { let x = sb.from(t).select(cols); if (dono !== "todos") x = x.eq("usuario_id", dono); return x.order(t === "acumulado_base" ? "usuario_id" : t === "relatorios" ? "inicio" : "id"); };
    try {
      const [fichas, regs, base, rels] = await Promise.all([
        tudo(q("fichas", COLS_FICHA), "fichas-" + dono),
        // o texto vem junto só dos contatos registrados no sistema; o das anotações importadas é buscado ao abrir a ficha
        tudo(() => { let x = sb.from("registros").select(COLS_REG + ",texto").neq("tipo", "anotacao"); if (dono !== "todos") x = x.eq("usuario_id", dono); return x.order("id"); }, "regs-" + dono),
        tudo(q("acumulado_base", "*"), "base-" + dono), tudo(q("relatorios", "*"), "rels-" + dono),
        tudo(() => { let x = sb.from("registros").select(COLS_REG).eq("tipo", "anotacao"); if (dono !== "todos") x = x.eq("usuario_id", dono); return x.order("id"); }, "anot-" + dono),
      ]).then(([fichas, regs, base, rels, anot]) => { L.textosFicha = new Set(); return [fichas, regs.concat(anot), base, rels]; });
      Object.assign(L, { fichas, regs, base, rels });
      pessoasP.then(() => { if (S.view !== "inicio") renderDados(); }); // a lista de pessoas não segura as fichas
      derivar();
      L.carregado = true; S.carregadoEm = Date.now();
    } catch (e) { console.error(e); toast("Não deu para carregar as ligações. Tente de novo."); }
    finally { L.carregando = false; if (L.carregado && !L.dono) carregarAgenda(); renderDados(); }
  }
  function derivar() {
    const L = S.lg; S.dv = (S.dv || 0) + 1;
    L.fichaPorId = new Map(L.fichas.map((f) => [f.id, f]));
    L.porFicha = new Map();
    const ord = [...L.regs].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.criado_em < b.criado_em ? -1 : 1));
    for (const r of ord) { if (!L.porFicha.has(r.ficha_id)) L.porFicha.set(r.ficha_id, []); L.porFicha.get(r.ficha_id).push(r); }
    for (const [id, lista] of L.porFicha) {
      let primeira = !L.fichaPorId.get(id)?.contato_anterior;
      for (const r of lista) { r.nova = false; if (contaComoContato(r)) { r.nova = primeira; primeira = false; } }
    }
    // texto de busca de cada ficha: todos os campos e todas as anotações
    L.idx = new Map(L.fichas.map((f) => [f.id, norm([f.nome, f.cidade, f.uf, f.sistema, f.responsavel, f.telefones, f.whatsapp, f.email, f.atendente, f.numero_responsavel, f.melhor_horario, f.horario_funcionamento, f.cnpj, f.observacoes, f.retorno_nota, ...(L.porFicha.get(f.id) || []).map((r) => r.texto)].join(" ")).replace(/\s+/g, " ")]));
  }
  const nomePessoa = (id) => id === S.user.id ? S.perfil?.nome : (S.lg.pessoas || []).find((p) => p.id === id)?.nome || "";
  const jaLigou = (f) => f.contato_anterior || (S.lg.porFicha.get(f.id) || []).some(contaComoContato);

  function metricas(ini, fim) {
    const rs = S.lg.regs.filter((r) => r.data >= ini && r.data <= fim);
    const lig = rs.filter(contaComoContato);
    const n = (t) => rs.filter((r) => r.tipo === t).length;
    return { rs, lig, ligacoes: lig.length, pessoas: new Set(lig.map((r) => r.ficha_id)).size, primeira_ligacao: lig.filter((r) => r.nova).length, follow_up: lig.filter((r) => !r.nova).length,
      sem_contato: n("sem_contato"), negativa: n("negativa"), demo_agendada: n("demo_agendada"), demo_realizada: n("demo_realizada"), contrato: n("contrato") };
  }
  function acumulado(fim) {
    const L = S.lg; let tentativas = 0, prospectadas = 0;
    const baseAte = new Map();
    for (const b of L.base) if (b.ate <= fim) { tentativas += b.tentativas; prospectadas += b.prospectadas; baseAte.set(b.usuario_id, b.ate); }
    for (const r of L.regs) {
      if (r.data > fim || !contaComoContato(r)) continue;
      const ate = baseAte.get(r.usuario_id); if (ate && r.data <= ate) continue;
      tentativas++; if (r.nova) prospectadas++;
    }
    const fichasCom = (t) => [...new Set(L.regs.filter((r) => r.tipo === t && r.data <= fim).map((r) => r.ficha_id))].map((id) => L.fichaPorId.get(id)).filter(Boolean);
    return { tentativas, prospectadas, demos: fichasCom("demo_realizada"), contratos: fichasCom("contrato") };
  }

  /* ---- Administradoras: a ficha de cada uma, as ligações e o próximo retorno */
  // Botões de resultado: [chave, rótulo, tipo para os relatórios, detalhe]
  const BOTOES = [
    ["nao_atende", "Não atende", "sem_contato", "nao_atende"],
    ["caixa_postal", "Caixa postal", "sem_contato", "caixa_postal"],
    ["numero_invalido", "Número não existe", "sem_contato", "numero_invalido"],
    ["conversou", "Contato realizado", "conversou", null],
    ["material_enviado", "Só atende por e-mail / WhatsApp", "conversou", "material_enviado"],
    ["pediu_retorno", "Pediu para retornar", "conversou", "pediu_retorno"],
    ["sem_abertura", "Sem abertura", "conversou", "sem_abertura"],
    ["negativa", "Negativa", "negativa", null],
    ["demo_agendada", "Demo agendada", "demo_agendada", null],
    ["demo_realizada", "Demo realizada", "demo_realizada", null],
    ["contrato", "Contrato fechado", "contrato", null],
    ["anotacao", "Só anotação", "anotacao", null],
    ["sem_contato", "Sem contato", "sem_contato", null],
  ];
  // o que aparece no formulário: uma escolha só, na ordem do Relatório diário
  const OPCOES = [["sem_contato", "Sem contato"], ["conversou", "Contato realizado"], ["demo_agendada", "Demo agendada"], ["demo_realizada", "Demo realizada"], ["negativa", "Negativa"]];
  // Demo realizada: os dados do cartão do Painel de Demonstrações Realizadas (todos obrigatórios)
  const DADOS_DEMO = [["sistema", "Sistema usado"], ["qtd_condominios", "Quantos condomínios atende"], ["responsavel", "Nome do responsável"], ["cidade", "Cidade"], ["uf", "UF"]];
  function dadosDoForm(form) {
    const v = (n) => String(form.elements[n]?.value ?? "").trim();
    const dt = v("rg_demo_em");
    return { nome: v("nome") || form.dataset.nome || "", sistema: sistemaDoForm(form) || "", qtd_condominios: v("qtd_condominios").replace(/\D/g, ""), qtd_unidades: v("qtd_unidades").replace(/\D/g, ""), responsavel: v("responsavel"), cidade: v("cidade"), uf: v("uf"), demo: dt, formato: v("rg_formato") || "virtual" };
  }
  function faltaDemo(form) {
    const d = dadosDoForm(form), falta = DADOS_DEMO.filter(([k]) => !d[k]).map(([k, l]) => [k, l]);
    if (!d.demo) falta.unshift(["rg_demo_em", "Dia e hora da demonstração"]);
    return falta;
  }
  function atualizarBlocoDemo(form, abrir) {
    const res = form.querySelector('[name="res"]:checked')?.value, demo = res === "demo_agendada" || res === "demo_realizada";
    const bloco = $("#rg-demo"); if (bloco) bloco.hidden = !demo;
    const dmx = form.elements.rg_demo_em; if (dmx) { if (res === "demo_realizada") dmx.max = localSP(new Date().toISOString()).slice(0, 10) + "T23:59"; else dmx.removeAttribute("max"); }
    const apres = $("#rg-apres-c"); if (apres) apres.hidden = res !== "demo_realizada";
    const lbl = form.querySelector('label[for="rg-demo-em"]'); if (lbl) lbl.textContent = res === "demo_realizada" ? "Dia e hora em que a demonstração foi feita" : "Dia e hora da demonstração";
    const p = $("#rg-painel"); if (!p) return;
    p.hidden = res !== "demo_realizada"; if (p.hidden) return;
    if (abrir) { const dm = form.elements.rg_demo_em; if (dm && !dm.value) { const a = localSP(new Date().toISOString()); dm.value = a.slice(0, 14) + "00"; } }
    const d = dadosDoForm(form), linha = (l, v) => `<span>${l}: ${v ? esc(v) : '<i class="rg-falta">falta preencher</i>'}</span>`;
    const dt = d.demo ? `${d.demo.slice(8, 10)} de ${MESES[+d.demo.slice(5, 7) - 1]} às ${d.demo.slice(11, 16)}` : "";
    p.innerHTML = `<span class="rg-painel-tit">Vai entrar assim no Painel de Demonstrações Realizadas</span>
      <div class="rel-card"><b class="rel-card-nome">${esc(d.nome || "—")}</b><b class="t12">Demonstração ${d.formato === "presencial" ? "presencial" : "virtual"} realizada: ${dt ? esc(dt) : '<i class="rg-falta">falta o dia e a hora</i>'}</b>
      ${linha("Sistema usado", d.sistema)}${linha("Quantos condomínios atende", d.qtd_condominios ? `${fmtN(+d.qtd_condominios)} ${+d.qtd_condominios === 1 ? "condomínio" : "condomínios"}${d.qtd_unidades ? ` | ${fmtN(+d.qtd_unidades)} unidades` : ""}` : "")}${linha("Nome do responsável", d.responsavel)}${linha("Cidade", d.cidade && d.uf ? `${d.cidade} - ${d.uf}` : d.cidade && !d.uf ? "" : "")}</div>
      <span class="t12 fraco">Os dados vêm do Cadastro (etapa 1). Todos são obrigatórios para a demonstração.</span>${DADOS_DEMO.some(([k]) => !d[k]) ? '<button type="button" class="mini" data-acao="lg-passo" data-v="dados" style="align-self:flex-start">Completar no cadastro</button>' : ""}`;
  }
  // aviso ao lado do Salvar: como este contato entra no relatório (mesma regra dos relatórios)
  function avisoContagem(form) {
    const k = form.querySelector('[name="res"]:checked')?.value || (form.querySelector('[name="envio"]:checked') ? "conversou" : "");
    const fid = form.dataset.ficha, f = fid ? S.lg.fichaPorId?.get(fid) : null, nova = !f || !jaLigou(f);
    if (!k) return "Escolha o que aconteceu.";
    if (k === "anotacao") return "Só anotação: não conta no relatório.";
    if (k === "demo_realizada") return "Vai contar como <b>demonstração realizada</b>.";
    const tipo = nova ? "contato novo" : "follow-up";
    return k === "sem_contato" ? "Vai contar como <b>sem contato</b> (não é contato novo nem follow-up)." : `Vai contar como <b>${tipo}</b>.`;
  }
  const DETALHE = { nao_atende: "Não atende", caixa_postal: "Caixa postal", numero_invalido: "Número não existe", material_enviado: "Só atende por e-mail / WhatsApp", pediu_retorno: "Pediu para retornar", sem_abertura: "Sem abertura" };
  const CANAL = { ligacao: "Ligação", whatsapp: "WhatsApp", email: "E-mail" };
  const NOME_BOTAO = { ...Object.fromEntries(BOTOES.map(([k, l]) => [k, l])), follow_semestral: "Follow-up", sem_interesse: "Sem interesse" };
  const ENVIO = { whatsapp: "WhatsApp", email: "e-mail" };
  const envioTxt = (r) => (r.envio?.length ? ` · Apresentação enviada por ${r.envio.map((k) => ENVIO[k] || k).join(" e ")}` : "");
  const rotuloReg = (r) => (r.canal && r.canal !== "ligacao" ? CANAL[r.canal] + " · " : "") + rotuloRes(r) + envioTxt(r);
  const rotuloRes = (r) => (r.detalhes?.length > 1 ? r.detalhes.map((k) => NOME_BOTAO[k] || k).join(" + ") : DETALHE[r.detalhe] || (r.detalhes?.[0] && NOME_BOTAO[r.detalhes[0]]) || RES[r.tipo]?.l || r.tipo);
  // quando ela marca mais de um resultado, o principal (que conta nos relatórios) é o que chegou mais longe
  const PRIORIDADE = ["contrato", "demo_realizada", "demo_agendada", "negativa", "conversou", "sem_contato", "anotacao"];
  const horaReg = (r) => (r.criado_em && localSP(r.criado_em).slice(0, 10) === r.data ? localSP(r.criado_em).slice(11, 16) : "");
  const tsSP = (dia, hora) => `${dia}T${hora || "09:00"}:00-03:00`;
  const diaDe = (ts) => localSP(ts).slice(0, 10);
  function quandoTxt(ts) {
    const l = localSP(ts), d = l.slice(0, 10), h = l.slice(11, 16), hj = hojeISO();
    const dia = d === hj ? "Hoje" : d === somaDias(hj, 1) ? "Amanhã" : d === somaDias(hj, -1) ? "Ontem" : `${DIAS[isoData(d).getUTCDay()].slice(0, 3)} ${ddmm(d)}`;
    return `${dia} · ${h}`;
  }
  // soma dias úteis: um retorno "amanhã" numa sexta vai para segunda
  function diasUteis(n) { let d = hojeISO(); for (let i = 0; i < n; i++) { d = somaDias(d, 1); while ([0, 6].includes(isoData(d).getUTCDay())) d = somaDias(d, 1); } return d; }

  function seletorPessoa(id) {
    const gs = S.perfil?.funcao === "gestor" && S.perfil?.papel !== "admin";
    if ((S.perfil?.papel !== "admin" && !gs) || !S.lg.pessoas) return "";
    const d = donoAtual();
    return `<div class="campo" style="min-width:200px"><label for="${id}">De quem</label><select id="${id}" class="input sel-dono">${gs ? "" : `<option value="${S.user.id}">Eu (${esc(S.perfil.nome)})</option>`}${S.lg.pessoas.filter((p) => p.id !== S.user.id).map((p) => `<option value="${p.id}" ${d === p.id ? "selected" : ""}>${esc(p.nome)}</option>`).join("")}<option value="todos" ${d === "todos" ? "selected" : ""}>Equipe toda</option></select></div>`;
  }
  function ultimaDe(f) { const l = S.lg.porFicha.get(f.id); return l && l.length ? l[l.length - 1] : null; }
  // quem fechou contrato também fez demonstração: entra nas duas contagens
  function filtrosAdms() {
    const V = S.vd, out = [["todas", "Todas"]];
    if (V.carregado) for (const e of V.etapas.filter((x) => x.funil === V.scc && x.ordem !== 5)) if (S.lg.fichas.some((f) => V.porFicha.get(f.id)?.etapa === e.id)) out.push(["e:" + e.id, e.nome]);
    if (V.carregado) out.push(["sem_negocio", "Sem negócio"]);
    out.push(["fez_demo", "Fizeram demonstração"], ["retorno", "Com retorno marcado"]);
    return out;
  }
  const fezDemo = (f) => f.funil === "contrato" || (etapaSCC(f)?.ordem || 0) >= 6 || ["demo_realizada", "contrato"].includes(f.etapa) || (S.lg.porFicha.get(f.id) || []).some((r) => r.tipo === "demo_realizada");
  // Sem interesse fica numa aba própria, fora das listas de trabalho
  const ehSemInteresse = (f) => { const e = etapaSCC(f); return e ? e.ordem === 5 : f.funil === "sem_interesse"; };
  const semInteresseDesde = (f) => { const n = S.vd.porFicha.get(f.id); return localSP((n && n.desde) || f.atualizado_em || f.criado_em).slice(0, 10); };
  const retomarEm = (f) => { const d = semInteresseDesde(f); return d ? somaDias(d, 365) : ""; };
  function naEtapa(f, k) {
    if (k === "todas") return true;
    if (k === "retorno") return !!f.retorno_em;
    if (k === "fez_demo") return fezDemo(f);
    if (k === "sem_negocio") return !S.vd.porFicha.get(f.id);
    if (k.startsWith("e:")) return S.vd.porFicha.get(f.id)?.etapa === +k.slice(2);
    // Demonstração conta também quem já fechou: o contrato só vem depois da demo
    if (k === "demonstracao") return (f.funil || "mapeamento") === "demonstracao" || fezDemo(f);
    return (f.funil || "mapeamento") === k;
  }
  function fichasFiltradas() {
    const L = S.lg, si = L.aba === "sem_interesse", chave = `${S.dv}|${si ? "si" : L.etapa}|${L.busca}`;
    if (L.ff && L.ffChave === chave) return L.ff;
    const palavras = norm(L.busca).split(/\s+/).filter(Boolean);
    L.ff = L.fichas.filter((f) => {
      if (ehSemInteresse(f) !== si) return false;
      if (!si && !naEtapa(f, L.etapa)) return false;
      if (!palavras.length) return true;
      const t = L.idx.get(f.id) || ""; return palavras.every((p) => t.includes(p));
    }).map((f) => [ultimaDe(f)?.data || (f.criado_em || "").slice(0, 10), f.atualizado_em || "", f])
      .sort((x, y) => (x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : x[1] < y[1] ? 1 : -1)).map((x) => x[2]);
    L.ffChave = chave; return L.ff;
  }
  // contagem de cada chip numa passada só, guardada até os dados mudarem
  function contagensChips(chips) {
    const L = S.lg, chave = `${S.dv}|${chips.map((c) => c[0]).join(",")}`;
    if (L.cc && L.ccChave === chave) return L.cc;
    const c = new Map(chips.map(([k]) => [k, 0]));
    for (const f of L.fichas) if (!ehSemInteresse(f)) for (const [k] of chips) if (naEtapa(f, k)) c.set(k, c.get(k) + 1);
    L.cc = c; L.ccChave = chave; return c;
  }
  function celulaRetorno(f) {
    if (!f.retorno_em) return '<span class="fraco t12">—</span>';
    const atr = diaDe(f.retorno_em) < hojeISO();
    return `<span class="selo ${atr ? "s-errado" : diaDe(f.retorno_em) === hojeISO() ? "s-nao" : "s-ident"}">${atr ? "Atrasado · " : ""}${esc(quandoTxt(f.retorno_em))}</span>`;
  }
  function linhasSemInteresse() {
    const hj = hojeISO(), ro = !souDono();
    const lista = fichasFiltradas().map((f) => [retomarEm(f), f]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    if (!lista.length) return `<div class="vazio">${S.lg.busca ? "Nenhuma administradora sem interesse com essa busca." : "Nenhuma administradora sem interesse. Quando você marcar uma negativa como Sem interesse, ela aparece aqui."}</div>`;
    return lista.slice(0, S.lg.mostrar).map(([ret, f]) => {
      const pronta = ret && ret <= hj, u = ultimaDe(f);
      return `<div class="si-linha ${pronta ? "si-pronta" : ""}">
        <button type="button" class="si-nome" data-acao="lg-sel" data-id="${f.id}"><span class="t-nome">${esc(f.nome)}</span><span class="t12 fraco">${esc([f.cidade, f.uf].filter(Boolean).join(" - ") || "Cidade não informada")}${f.sistema ? ` · ${esc(f.sistema)}` : ""}${S.lg.dono === "todos" ? ` · ${esc(nomePessoa(f.usuario_id))}` : ""}</span></button>
        <span class="t12"><span class="fraco">Sem interesse desde</span><br><b class="num">${ddmmaaaa(semInteresseDesde(f))}</b></span>
        <span class="t12">${u ? `<span class="fraco">Último contato</span><br>${ddmm(u.data)} · ${esc(rotuloReg(u))}` : '<span class="fraco">Sem contato registrado</span>'}</span>
        <span>${pronta ? '<span class="selo s-conf">Pronta para retomar</span>' : `<span class="t12 fraco">Pode retomar em</span><br><b class="t12 num">${ddmmaaaa(ret)}</b>`}</span>
        <span>${ro ? "" : `<button type="button" class="mini ${pronta ? "mini-ok" : ""}" data-acao="lg-retomar" data-id="${f.id}">Retomar contato</button>`}</span>
      </div>`;
    }).join("") + (lista.length > S.lg.mostrar ? `<div style="padding:14px 18px"><button type="button" class="mini" data-acao="lg-mais">Mostrar mais (${fmtN(lista.length - S.lg.mostrar)})</button></div>` : "");
  }
  /* ---- Administradoras v110: etapas coloridas, 4 vistas ("o que eu faço agora"), lista em cartões,
     resumo da ficha ao lado, termômetro (quente/morno/frio pelas anotações) e apresentação recebida ou não.
     A ficha completa e o registro de contato continuam os mesmos (gaveta). */
  // grupos de etapa do funil SCC (ordem das etapas). Sem interesse (5) fica fora: tem lista própria.
  const AX_GRUPOS = [
    ["mapeamento", "Mapeamento", [1], ["#5B6475", "#8A94A8", "#B8C1D3"], "#4A5368", "#EEF1F6"],
    ["indisponivel", "Indisponível", [2], ["#F59E0B", "#FBBF24", "#FDE68A"], "#7A5A00", "#FFF3CC"],
    ["contato", "Contato", [3], ["#16306F", "#2C63DB", "#39B3F0"], "#16306F", "#E6ECF8"],
    ["followsem", "Follow-up", [4], ["#0B8FA3", "#12B5C9", "#5EE0D8"], "#0B5F6E", "#DDF3F6"],
    ["demo", "Demo", [6], ["#5B2A86", "#8B4FD1", "#D07BF0"], "#5B2A86", "#F4EEFB"],
    ["proposta", "Proposta", [7, 8, 9, 10, 11], ["#E5484D", "#F97316", "#FBBF24"], "#B4410E", "#FDEBDD"],
    ["fechado", "Fechado", [12], ["#13803F", "#22C55E", "#A3E635"], "#1E7A46", "#DDF2E5"],
    ["semneg", "Sem negócio", null, ["#8A94A8", "#B8C1D3", "#DDE3EC"], "#4A5368", "#F2F4F8"],
  ];
  const AX_POR_K = new Map(AX_GRUPOS.map((g) => [g[0], g]));
  const AX_TODAS = ["", "Todas", null, ["#2C63DB", "#39B3F0", "#6FE4FF"], "#0A1847", "#E6ECF8"];
  function axGrupo(f) {
    const e = etapaSCC(f);
    if (!e) return AX_POR_K.get(S.vd.carregado ? "semneg" : ({ indisponivel: "indisponivel", contato: "contato", follow_semestral: "followsem", demonstracao: "demo", contrato: "fechado" }[f.funil] || "mapeamento"));
    return AX_GRUPOS.find((g) => g[2]?.includes(e.ordem)) || AX_POR_K.get("contato");
  }
  const axVars = (g) => `--c1:${g[3][1]};--c2:${g[5]};--ct:${g[4]}`;
  const axIni = (n) => String(n || "?").replace(/[^A-Za-zÀ-ú0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";

  // ---- termômetro: regras e palavras-chave nas anotações e nos resultados dos contatos
  const AX_REGRAS = [
    [/pediu (a |uma )?proposta|recebeu a proposta|mandar (a )?proposta|valor ok|gostou do valor|vai apresentar (para|pro|ao) (o )?(socio|sindico|conselho|dono)/, 30, "Está avaliando proposta"],
    [/quer (conhecer|ver|uma demo|demonstracao|agendar)|interessad|gostaram|gostou (muito|bastante|do sistema)|achou interessante|curtiu/, 25, "Mostrou interesse"],
    [/insatisfeit|reclam|sistema (e |eh |esta |muito )?lento|caro demais|esta caro|suporte (ruim|pessimo|demora)|problema com o sistema|quer trocar|pensando em trocar|vai trocar/, 20, "Está insatisfeita com o sistema atual"],
    [/contrato (com .{0,30})?(vence|termina|acaba)|vencimento do contrato|renovacao em|vence em|termina em/, 15, "Contrato do sistema atual vai vencer"],
    [/pediu para (retornar|ligar)|pediu retorno|retornar (hoje|amanha|dia|semana|na)|ligar (de novo )?(semana|amanha|dia)/, 10, "Pediu retorno"],
    [/mandar (a )?apresentacao|enviar (a )?apresentacao|pediu (o |um )?material|mandar (o )?material|pediu (para mandar|que mandasse)/, 8, "Pediu material"],
    [/\bdona\b|\bdono\b|\bsocio|\bsocia\b|decisor|diretor|gerente/, 8, "Falou com quem decide"],
    [/sem interesse|nao tem interesse|nao quer|nao quiseram|nao tem interesse/, -40, "Disse que não tem interesse"],
    [/acabou de (renovar|trocar|contratar|fechar)|renovou|fidelidade|contrato novo com/, -30, "Acabou de renovar com outro sistema"],
    [/satisfeit|gosta(m)? do sistema|muito bom o sistema|nao pensa(m)? em trocar/, -25, "Está satisfeita com o sistema atual"],
    [/ano que vem|proximo ano|daqui a (um|1) ano|so em 20\d\d|so no ano/, -15, "Só quer falar daqui a muito tempo"],
    [/achou caro|vai pensar|sem orcamento|sem verba/, -10, "Achou caro ou vai pensar"],
    [/visualizou e nao respondeu|nao respond|nao retornou|ignorou/, -8, "Não respondeu"],
  ];
  const AX_SELO = { q: "🔥", m: "🌤", f: "❄" };
  const AX_ROT = { q: "Quente · focar aqui", m: "Morno · vale tentar", f: "Frio · perda de tempo agora" };
  const AX_SUB = { q: "Grande chance de avançar. Prioridade.", m: "Tem chance, mas precisa de mais um empurrão.", f: "Pouca chance agora. Deixe pro fim da fila." };
  const AX_MANUAL = { quente: "q", morno: "m", frio: "f" };
  function axTermo(f) {
    const L = S.lg, regs = L.porFicha.get(f.id) || [];
    const chave = `${S.dv}|${regs.filter((r) => r.texto !== undefined).length}|${f.temperatura || ""}|${f.observacoes || ""}|${f.retorno_nota || ""}`;
    L.axTermo = L.axTermo || new Map();
    const c = L.axTermo.get(f.id); if (c && c.k === chave) return c.t;
    const t = axCalcTermo(f, regs); L.axTermo.set(f.id, { k: chave, t }); return t;
  }
  function axCalcTermo(f, regs) {
    const e = etapaSCC(f);
    if (e?.ordem === 12 || f.funil === "contrato") return { tipo: "x", nota: null, rot: "Cliente", sub: "Já fechou contrato.", motivos: [] };
    if (ehSemInteresse(f)) return { tipo: "x", nota: null, rot: "Sem interesse", sub: "Disse que não tem interesse.", motivos: [] };
    const rec = [...regs].reverse(); // mais recente primeiro
    if (!rec.length && !f.observacoes) return { tipo: "x", nota: null, rot: "Sem dados", sub: "Ainda sem contato registrado.", motivos: [] };
    let nota = 40; const motivos = [], vistos = new Set();
    const soma = (v, rot, txt, m) => { if (vistos.has(rot)) return; vistos.add(rot); nota += v; motivos.push([v, rot, txt || "", m || ""]); };
    const textos = [[f.retorno_nota, 1], [f.observacoes, .8], ...rec.slice(0, 12).map((r, i) => [r.texto, i === 0 ? 1 : i < 3 ? .8 : .5])];
    for (const [txt, peso] of textos) {
      if (!txt) continue; const t = norm(txt);
      for (const [re, pts, rot] of AX_REGRAS) { const m = t.match(re); if (m) soma(Math.round(pts * peso), rot, txt, m[0]); }
    }
    for (const r of rec.slice(0, 12)) {
      const ds = r.detalhes?.length ? r.detalhes : r.detalhe ? [r.detalhe] : [];
      if (r.tipo === "demo_agendada") soma(30, "Demonstração agendada");
      else if (r.tipo === "demo_realizada") soma(15, "Já fez demonstração");
      else if (r.tipo === "negativa") soma(-40, "Registro de negativa");
      if (ds.includes("pediu_retorno")) soma(10, "Pediu retorno");
      if (ds.includes("sem_abertura")) soma(-15, "Sem abertura");
    }
    let seguidas = 0; for (const r of rec) { if (r.tipo === "anotacao") continue; if (r.tipo === "sem_contato") seguidas++; else break; }
    if (seguidas >= 2) soma(-Math.min(30, seguidas * 10), `${seguidas} tentativas seguidas sem contato`);
    if (e?.ordem === 2) soma(-10, "Marcada como indisponível");
    if (e?.ordem === 4) soma(-10, "Está no follow-up semestral");
    if ([8, 9, 11].includes(e?.ordem)) soma(10, "Está na fase de proposta");
    if (e?.ordem === 10) soma(-20, "Recusou a proposta");
    const ult = rec.find((r) => r.tipo !== "anotacao")?.data;
    if (ult) { const dias = diasEntre(ult, hojeISO()); if (dias > 30) soma(dias > 90 ? -20 : -10, `Último contato há ${fmtN(dias)} dias`); }
    nota = Math.max(0, Math.min(100, nota));
    const calc = nota >= 65 ? "q" : nota >= 40 ? "m" : "f", tipo = AX_MANUAL[f.temperatura] || calc;
    motivos.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
    return { tipo, calc, manual: !!AX_MANUAL[f.temperatura], nota, motivos, rot: AX_ROT[tipo], sub: AX_SUB[tipo] };
  }
  // ---- apresentação: recebeu (algum registro com "Apresentação enviada por") ou não; pediu e não recebeu
  function axApr(f) {
    const regs = S.lg.porFicha.get(f.id) || [];
    for (let i = regs.length - 1; i >= 0; i--) if (regs[i].envio?.length) return { data: regs[i].data, canal: regs[i].envio.map((k) => ENVIO[k] || k).join(" e ") };
    return null;
  }
  const AX_PEDIU = /mandar (a )?apresentacao|enviar (a )?apresentacao|pediu (o |um )?material|mandar (o )?material|pediu (a )?apresentacao|pediu para mandar|mandar (por|no) (e-?mail|whats)/;
  function axPediu(f) {
    if (axApr(f)) return false;
    if (AX_PEDIU.test(norm(f.retorno_nota || ""))) return true;
    return (S.lg.porFicha.get(f.id) || []).some((r) => r.texto && AX_PEDIU.test(norm(r.texto)));
  }
  const axFora = (f) => { const e = etapaSCC(f); return e?.ordem === 12 || f.funil === "contrato" || ehSemInteresse(f); };

  // ---- listas
  function axBase() {
    const L = S.lg, palavras = norm(L.busca).split(/\s+/).filter(Boolean);
    const k = L.etapa && L.etapa.startsWith("g:") ? L.etapa.slice(2) : "";
    return L.fichas.filter((f) => {
      if (ehSemInteresse(f) !== (L.vista === "si")) return false;
      if (k && L.vista !== "si" && axGrupo(f)[0] !== k) return false;
      if (!palavras.length) return true;
      const t = L.idx.get(f.id) || ""; return palavras.every((p) => t.includes(p));
    });
  }
  function axListas() {
    const L = S.lg, chave = `${S.dv}|${L.etapa}|${L.busca}|${L.vista}|${hojeISO()}`;
    if (L.axL && L.axLChave === chave) return L.axL;
    const base = axBase(), hj = hojeISO(), lim = somaDias(hj, -DIAS_ANTIGO);
    const porNota = (a) => a.slice().sort((x, y) => (axTermo(y).nota ?? -1) - (axTermo(x).nota ?? -1));
    const ligar = base.filter((f) => f.retorno_em && diaDe(f.retorno_em) <= hj && diaDe(f.retorno_em) >= lim).sort((a, b) => (a.retorno_em < b.retorno_em ? -1 : 1));
    const antigos = base.filter((f) => f.retorno_em && diaDe(f.retorno_em) < lim).length;
    const focar = porNota(base.filter((f) => axTermo(f).tipo === "q"));
    const apres = base.filter((f) => !axFora(f));
    const semApr = apres.filter((f) => !axApr(f));
    const recentes = base.map((f) => [ultimaDe(f)?.data || (f.criado_em || "").slice(0, 10), f.atualizado_em || "", f]).sort((x, y) => (x[0] < y[0] ? 1 : x[0] > y[0] ? -1 : x[1] < y[1] ? 1 : -1)).map((x) => x[2]);
    L.axL = { base, ligar, antigos, focar, apres, semApr, recentes, porNota }; L.axLChave = chave; return L.axL;
  }
  const AX_VISTAS = [
    ["ligar", "☎", "Ligar hoje", "atrasados + hoje", "#E5484D", "#F97316"],
    ["focar", "🔥", "Focar", "as mais quentes", "#F97316", "#FBBF24"],
    ["apres", "📨", "Apresentação", "não receberam", "#0B8FA3", "#5EE0D8"],
    ["todas", "📋", "Todas", "a carteira", "#16306F", "#2C63DB"],
  ];
  function axVistasHtml() {
    const L = S.lg, X = axListas(), vs = L.vista === "si" ? "" : L.vista;
    const num = { ligar: X.ligar.length, focar: X.focar.length, apres: X.semApr.length, todas: X.base.length };
    return AX_VISTAS.map(([k, ic, t, sub, c1, c2]) => `<button type="button" class="ax-vs" data-acao="lg-vista" data-v="${k}" aria-pressed="${vs === k}" style="--v1:${c1};--v2:${c2}"><span class="ax-vs-ic" aria-hidden="true">${ic}</span><span class="ax-vs-tx"><b>${t}</b><span>${sub}</span></span><span class="ax-vs-n">${fmtN(num[k])}</span></button>`).join("");
  }
  function axSeloTemp(f) { const t = axTermo(f); return t.nota == null ? `<span class="ax-temp ax-t-x">${esc(t.rot)}</span>` : `<span class="ax-temp ax-t-${t.tipo}">${AX_SELO[t.tipo]} ${t.nota}</span>`; }
  function axSeloApr(f) { const a = axApr(f); return a ? `<span class="ax-apr ax-apr-s">📨 ${ddmm(a.data)}</span>` : axPediu(f) ? '<span class="ax-apr ax-apr-p">✋ pediu</span>' : '<span class="ax-apr ax-apr-n">✉ não recebeu</span>'; }
  function axRetCel(f) { const hj = hojeISO(), d = diaDe(f.retorno_em), atr = d < hj; return `<span class="ax-ret ${atr ? "ax-r-atr" : d === hj ? "ax-r-hoje" : "ax-r-fut"}">${atr ? "" : d === hj ? "" : ""}${esc(quandoTxt(f.retorno_em))}</span>`; }
  function axCartao(f, v) {
    const L = S.lg, g = axGrupo(f), t = axTermo(f);
    const cid = [f.cidade, f.uf].filter(Boolean).join(" - ") || "Cidade não informada";
    const sub = v === "focar" && t.motivos[0] ? t.motivos[0][1] : v === "si" ? `Sem interesse desde ${ddmmaaaa(semInteresseDesde(f))}` : `${cid} · ${g[1]}`;
    const u = ultimaDe(f);
    const dir = v === "ligar" ? axRetCel(f) : v === "focar" ? axSeloTemp(f) : v === "apres" ? axSeloApr(f)
      : v === "si" ? (retomarEm(f) <= hojeISO() ? '<span class="ax-ret ax-r-ok">Pronta para retomar</span>' : `<span class="ax-data">retomar ${ddmmaaaa(retomarEm(f))}</span>`)
      : f.retorno_em && diaDe(f.retorno_em) >= somaDias(hojeISO(), -DIAS_ANTIGO) ? axRetCel(f) : u ? `<span class="ax-data">${ddmm(u.data)}</span>` : '<span class="ax-data">novo</span>';
    return `<button type="button" class="ax-it" data-acao="lg-ver" data-id="${f.id}" aria-pressed="${L.ver === f.id}" style="${axVars(g)}">
      <span class="ax-av">${esc(axIni(f.nome))}<i class="ax-dt ax-dt-${t.nota == null ? "x" : t.tipo}"></i></span>
      <span class="ax-it-tx"><span class="ax-it-nome">${esc(f.nome)}</span><span class="ax-it-sub">${esc(sub)}${L.dono === "todos" ? ` · ${esc(nomePessoa(f.usuario_id))}` : ""}</span></span>
      <span class="ax-it-dir">${dir}</span></button>`;
  }
  function linhasFichas() {
    const L = S.lg, X = axListas(), v = L.vista || "ligar", max = L.mostrar || 100;
    const lim = (arr) => { L.axCont = (L.axCont || 0); const out = arr.slice(0, Math.max(0, max - L.axCont)); L.axCont += out.length; return out; };
    L.axCont = 0;
    const grupo = (tit, arr, gc, gb) => { if (!arr.length) return ""; const vis = lim(arr); return `<div class="ax-sg" style="--gc:${gc};--gb:${gb}">${tit}<b>${fmtN(arr.length)}</b></div>${vis.map((f) => axCartao(f, v)).join("")}`; };
    let h = "", total = 0;
    if (v === "ligar") {
      const hj = hojeISO(); total = X.ligar.length;
      h = grupo("Atrasados", X.ligar.filter((f) => diaDe(f.retorno_em) < hj), "#C2410C", "#FFE4DC") + grupo("Hoje", X.ligar.filter((f) => diaDe(f.retorno_em) === hj), "#7A5A00", "#FFF3CC");
      if (X.antigos) h += `<button type="button" class="ax-link" data-acao="agn-antigos">+ ${fmtN(X.antigos)} ${X.antigos === 1 ? "retorno antigo" : "retornos antigos"} para revisar na Agenda →</button>`;
      if (!total) h = `<div class="ax-vazio">Nada pra ligar hoje com esse filtro. 🎉</div>` + h;
    } else if (v === "focar") { total = X.focar.length; h = lim(X.focar).map((f) => axCartao(f, v)).join("") || '<div class="ax-vazio">Nenhuma quente com esse filtro. Quando suas anotações mostrarem interesse, ela aparece aqui.</div>'; }
    else if (v === "apres") {
      const a = X.porNota(X.apres); total = a.length;
      h = grupo("✋ Pediram e não receberam", a.filter((f) => axPediu(f)), "#C21F4A", "#FFE0E6") + grupo("✉ Ainda não receberam", a.filter((f) => !axApr(f) && !axPediu(f)), "#B4410E", "#FDEBDD") + grupo("📨 Já receberam", a.filter((f) => axApr(f)), "#0B6E7E", "#DDF6F8");
      if (!total) h = '<div class="ax-vazio">Nenhuma administradora com esse filtro.</div>';
    } else if (v === "si") {
      const a = X.base.map((f) => [retomarEm(f), f]).sort((x, y) => (x[0] < y[0] ? -1 : 1)).map((x) => x[1]); total = a.length;
      h = `<div class="ax-si-cab"><button type="button" class="ax-link" data-acao="lg-vista" data-v="ligar">← Voltar</button><span>Disseram não. Depois de 1 ano ficam prontas para retomar, mas só voltam quando você clicar em <b>Retomar contato</b> na ficha.</span></div>` + (lim(a).map((f) => axCartao(f, v)).join("") || '<div class="ax-vazio">Nenhuma administradora sem interesse.</div>');
    } else { total = X.recentes.length; h = lim(X.recentes).map((f) => axCartao(f, v)).join("") || `<div class="ax-vazio">${L.fichas.length ? "Nenhuma administradora com essa busca." : "Nenhuma administradora ainda. Clique em <b>+ Nova administradora</b>."}</div>`; }
    const mais = total > max ? `<button type="button" class="ax-mais" data-acao="lg-mais">Mostrar mais (${fmtN(total - max)})</button>` : "";
    let nSi = 0; for (const f of L.fichas) if (ehSemInteresse(f)) nSi++;
    return h + mais + (v === "si" || !nSi ? "" : `<button type="button" class="ax-link ax-link-si" data-acao="lg-vista" data-v="si">Ver as ${fmtN(nSi)} sem interesse →</button>`);
  }
  // ---- resumo da ficha (ao lado da lista)
  function axPainel() {
    const L = S.lg, f = L.ver && L.fichaPorId.get(L.ver);
    if (!f) return `<div class="ax-p-vazio"><div><b>Escolha uma administradora</b><span>O resumo abre aqui, do lado da lista.</span></div></div>`;
    garantirTextos(f.id);
    const g = axGrupo(f), t = axTermo(f), apr = axApr(f), ro = f.usuario_id !== S.user.id, hj = hojeISO(), ef = etapaDaFicha(f);
    const regs = [...(L.porFicha.get(f.id) || [])].reverse();
    const passos = [];
    const demoFut = f.demo_em && diaDe(f.demo_em) >= hj ? f.demo_em : null;
    if (demoFut) passos.push(`<div class="ax-passo ax-ps-demo"><span class="ax-ps-ic">🎯</span><div><b>Demonstração ${esc(quandoTxt(demoFut).toLowerCase().replace(" · ", " às "))}</b><span>${f.demo_formato === "presencial" ? "Presencial" : "Virtual"}</span></div></div>`);
    if (f.retorno_em) { const atr = diaDe(f.retorno_em) < hj; passos.push(`<div class="ax-passo ${atr ? "ax-ps-atr" : ""}"><span class="ax-ps-ic">${atr ? "⏰" : "☎"}</span><div><b>${atr ? "Retorno atrasado: era" : "Ligar de novo:"} ${esc(quandoTxt(f.retorno_em).toLowerCase().replace(" · ", " às "))}</b><span>${f.retorno_nota ? esc(f.retorno_nota) : atr ? "Passou do dia marcado" : "Retorno marcado"}</span></div>${ro ? "" : `<button type="button" class="ax-bt ax-bt-ok" data-acao="lg-ax-reg" data-id="${f.id}" data-v="contato">✓ Registrar contato</button>`}</div>`); }
    if (ehSemInteresse(f)) { const pronta = retomarEm(f) <= hj; passos.push(`<div class="ax-passo ax-ps-si"><span class="ax-ps-ic">🚫</span><div><b>Sem interesse desde ${ddmmaaaa(semInteresseDesde(f))}</b><span>${pronta ? "Já passou 1 ano: pronta para retomar" : `Pode retomar a partir de ${ddmmaaaa(retomarEm(f))}`}</span></div>${ro ? "" : `<button type="button" class="ax-bt ${pronta ? "ax-bt-ok" : ""}" data-acao="lg-retomar" data-id="${f.id}">Retomar contato</button>`}</div>`); }
    else if (axPediu(f)) passos.push(`<div class="ax-passo ax-ps-pediu"><span class="ax-ps-ic">✋</span><div><b>Mandar a apresentação</b><span>Ela pediu e ainda não recebeu</span></div>${ro ? "" : `<button type="button" class="ax-bt ax-bt-env" data-acao="lg-ax-reg" data-id="${f.id}" data-v="envio">📨 Enviar agora</button>`}</div>`);
    else if (!apr && !axFora(f)) passos.push(`<div class="ax-passo ax-ps-apr"><span class="ax-ps-ic">✉</span><div><b>Ainda não recebeu a apresentação</b><span>Mande quando tiver abertura</span></div>${ro ? "" : `<button type="button" class="ax-bt ax-bt-env" data-acao="lg-ax-reg" data-id="${f.id}" data-v="envio">📨 Enviar</button>`}</div>`);
    const cita = (txt, m) => { if (!txt || !m) return ""; const k = norm(txt).indexOf(m); return k < 0 ? "" : `<q>…${esc(txt.slice(Math.max(0, k - 22), k))}<mark>${esc(txt.slice(k, k + m.length))}</mark>${esc(txt.slice(k + m.length, k + m.length + 26))}…</q>`; };
    const verP = L.axPorque === f.id;
    const termo = `<div class="ax-t2 ax-t2-${t.tipo}"><div class="ax-t2-l1"><span class="ax-t2-n">${t.nota == null ? "—" : t.nota}</span><div class="ax-t2-tx"><b>${t.nota == null ? esc(t.rot) : AX_SELO[t.tipo] + " " + t.rot}${t.manual ? " <small>(você marcou)</small>" : ""}</b><span>${esc(t.sub)}</span>${t.nota == null ? "" : `<div class="ax-t2-bar"><i style="width:${t.nota}%"></i></div>`}</div>${t.nota == null ? "" : `<button type="button" class="ax-t2-vp" data-acao="lg-ax-porque" data-id="${f.id}">${verP ? "Fechar" : "Ver por quê"}</button>`}</div>
      ${verP && t.nota != null ? `<div class="ax-mot">${t.motivos.length ? `<ul>${t.motivos.slice(0, 8).map(([v, rot, txt, m]) => `<li><span class="ax-pts">${v > 0 ? "+" : ""}${v}</span><span>${esc(rot)}${cita(txt, m)}</span></li>`).join("")}</ul>` : '<p>Sem pistas nas anotações ainda: nota neutra.</p>'}
        ${ro ? "" : `<div class="ax-disc">${t.manual ? `Pelas anotações seria ${AX_SELO[t.calc]} ${{ q: "quente", m: "morno", f: "frio" }[t.calc]}. <button type="button" data-acao="lg-ax-temp" data-id="${f.id}" data-v="">Voltar ao automático</button>` : `Discorda? ${["quente", "morno", "frio"].map((k) => `<button type="button" data-acao="lg-ax-temp" data-id="${f.id}" data-v="${k}">${AX_SELO[AX_MANUAL[k]]} ${k[0].toUpperCase() + k.slice(1)}</button>`).join("")}`}</div>`}</div>` : ""}</div>`;
    const aba = L.axAba || "hist";
    const NOME_T = { conversou: "Contato realizado", sem_contato: "Sem contato", negativa: "Negativa", demo_agendada: "Demo agendada", demo_realizada: "Demo realizada", contrato: "Contrato fechado", anotacao: "Anotação" };
    const COR_T = { conversou: "#2C63DB", sem_contato: "#E0A100", negativa: "#E5484D", demo_agendada: "#7B45B0", demo_realizada: "#7B45B0", contrato: "#1E9A57", anotacao: "#8A94A8" };
    const hist = regs.slice(0, 8).map((r) => `<li><span class="ax-pt" style="background:${COR_T[r.tipo] || "#8A94A8"}"></span><div><b>${esc(NOME_T[r.tipo] || rotuloRes(r))}</b><span class="ax-q">${ddmm(r.data)}${horaReg(r) ? ` · ${horaReg(r)}` : ""}${r.envio?.length ? " · 📨 apresentação" : ""}</span>${r.texto === undefined ? `<p class="mc-texto mc-esqueleto" data-texto="${r.id}"><span></span><span></span></p>` : r.texto ? `<p>${esc(r.texto)}</p>` : ""}</div></li>`).join("");
    const tels = String(f.telefones || "").split(/[|,/]| e /).map((x) => x.trim()).filter((x) => x.replace(/\D/g, "").length >= 10);
    const wpp = String(f.whatsapp || "").replace(/\D/g, "");
    const dl = (pares) => pares.filter((p) => p[1]).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    const contato = dl([["Responsável", esc(f.responsavel || "")], ["Nº do responsável", esc(f.numero_responsavel || "")], ["Atendente", esc(f.atendente || "")], ["WhatsApp", wpp.length >= 10 ? `<a target="_blank" rel="noopener" href="https://wa.me/55${wpp.slice(-11)}">${esc(f.whatsapp)}</a>` : ""], ["Telefone", tels.slice(0, 3).map((x) => `<a href="tel:+55${x.replace(/\D/g, "")}">${esc(x)}</a>`).join("<br>")], ["E-mail", f.email ? `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` : ""], ["Melhor horário", esc(f.melhor_horario || "")]]);
    const empresa = dl([["CNPJ", esc(f.cnpj || "")], ["Sistema", esc(f.sistema || "")], ["Condomínios", f.qtd_condominios ? fmtN(f.qtd_condominios) : ""], ["Unidades", f.qtd_unidades ? fmtN(f.qtd_unidades) : ""], ["Funcionamento", esc(f.horario_funcionamento || "")], ["Informações", esc(f.observacoes || "")]]);
    return `<div class="ax-p" style="${axVars(g)}">
      <div class="ax-p-cab">
        <div class="ax-p-l1"><span class="ax-av ax-av-g">${esc(axIni(f.nome))}<i class="ax-dt ax-dt-${t.nota == null ? "x" : t.tipo}"></i></span><div style="min-width:0"><h2 class="ax-p-nome">${esc(f.nome)}</h2><div class="ax-p-sub">${esc([f.cidade, f.uf].filter(Boolean).join(" - ") || "Cidade não informada")}${f.responsavel ? ` · ${esc(f.responsavel)}` : ""}${ro ? ` · de ${esc(nomePessoa(f.usuario_id))}` : ""}</div>
          <div class="ax-pills"><span class="ax-pill"><i style="background:${g[3][1]}"></i>${esc(ef.nome)}</span><span class="ax-pill"><i style="background:${f.sistema ? "#E8742C" : "#C3CAD6"}"></i>${esc(f.sistema || "Sistema: não sei ainda")}</span>${apr ? `<span class="ax-pill ax-pill-apr">📨 Apresentação ${ddmm(apr.data)} por ${esc(apr.canal)}</span>` : ""}</div></div></div>
        <div class="ax-acoes">${ro ? "" : `<button type="button" class="ax-bt ax-bt-p" data-acao="lg-ax-reg" data-id="${f.id}" data-v="contato">＋ Registrar contato</button><button type="button" class="ax-bt ax-bt-ret" data-acao="lg-ax-reg" data-id="${f.id}" data-v="retorno">📅 Marcar retorno</button><button type="button" class="ax-bt ax-bt-demo" data-acao="lg-ax-reg" data-id="${f.id}" data-v="demo">🎯 Agendar demo</button>`}<button type="button" class="ax-bt" data-acao="lg-sel" data-id="${f.id}">Abrir ficha completa →</button></div>
      </div>
      <div class="ax-p-corpo">
        <div class="ax-sec-t">Próximos passos</div>
        ${passos.join("") || '<div class="ax-passo-ok">Nada pendente com ela agora. ✨</div>'}
        ${termo}
        <div class="ax-subabas" role="tablist"><button type="button" role="tab" data-acao="lg-ax-aba" data-v="hist" aria-selected="${aba === "hist"}">Histórico · ${fmtN(regs.length)}</button><button type="button" role="tab" data-acao="lg-ax-aba" data-v="dados" aria-selected="${aba === "dados"}">Contato e empresa</button></div>
        ${aba === "hist" ? `<div class="ax-bloco ax-b-menta">${hist ? `<ul class="ax-tl">${hist}</ul>${regs.length > 8 ? `<button type="button" class="ax-link" data-acao="lg-sel" data-id="${f.id}">Ver o histórico completo (${fmtN(regs.length)}) →</button>` : ""}` : "<p class=\"ax-fraco\">Nenhum contato registrado ainda.</p>"}</div>`
          : `<div class="ax-duas"><div class="ax-bloco ax-b-azul"><h3>Contato</h3><dl class="ax-dl">${contato || "<dd>—</dd>"}</dl></div><div class="ax-bloco ax-b-lilas"><h3>Empresa</h3><dl class="ax-dl">${empresa || "<dd>—</dd>"}</dl></div></div>`}
      </div></div>`;
  }
  function axEtapasHtml() {
    const L = S.lg, cont = new Map(); let tot = 0;
    for (const f of L.fichas) { if (ehSemInteresse(f)) continue; tot++; const k = axGrupo(f)[0]; cont.set(k, (cont.get(k) || 0) + 1); }
    const SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    const atual = L.etapa && L.etapa.startsWith("g:") ? L.etapa.slice(2) : "";
    const bt = (g, n) => { const txt = `<b>${fmtN(n)}</b>${esc(g[1])}`; return `<button type="button" class="ax-eb" data-acao="lg-etapa" data-v="${g[0] ? "g:" + g[0] : "todas"}" aria-pressed="${atual === g[0]}" style="--g1:${g[3][0]};--g2:${g[3][1]};--g3:${g[3][2]};--ct:${g[4]}"><span class="ax-eb-lab"><span>${txt}</span><span aria-hidden="true">${txt}</span></span><span class="ax-eb-dot">${SETA}</span></button>`; };
    return bt(AX_TODAS, tot) + AX_GRUPOS.filter((g) => cont.get(g[0])).map((g) => bt(g, cont.get(g[0]))).join("");
  }
  /* ---- Administradoras = carteira: filtros que se combinam, tabela ordenável, ações em várias e fila de ligação */
  const CX_X = [["quente", "Quentes"], ["atrasado", "Retorno atrasado"], ["parado", "Sem contato há +30 dias"], ["semapr", "Nunca recebeu apresentação"], ["nunca", "Nunca contatada"], ["si", "Sem interesse"]];
  function cxEstado() { const L = S.lg; if (!L.cx) L.cx = { sis: [], uf: [], et: [], x: [], ord: ["ult", -1], sel: [], ret: false }; return L.cx; }
  const cxSis = (f) => (f.sistema ? nomeSistema(f.sistema) : null) || "Não informado";
  const cxDias = (f) => { const u = ultimaDe(f); return u ? Math.max(0, Math.round((isoData(hojeISO()) - isoData(u.data)) / 864e5)) : null; };
  function cxPassa(f, C, sem) { // sem: filtro que não entra (para contar as opções de um grupo)
    const hj = hojeISO(), si = ehSemInteresse(f), x = C.x;
    if (si !== x.includes("si")) return false;
    if (sem !== "sis" && C.sis.length && !C.sis.includes(cxSis(f))) return false;
    if (sem !== "uf" && C.uf.length && !C.uf.includes(f.uf || "—")) return false;
    if (sem !== "et" && C.et.length && !C.et.includes(axGrupo(f)[0])) return false;
    if (x.includes("atrasado") && !(f.retorno_em && diaDe(f.retorno_em) < hj)) return false;
    if (x.includes("parado")) { const d = cxDias(f); if (d == null || d <= 30) return false; }
    if (x.includes("semapr") && (axApr(f) || axFora(f))) return false;
    if (x.includes("quente") && axTermo(f).tipo !== "q") return false;
    if (x.includes("nunca") && ultimaDe(f)) return false;
    const L = S.lg, palavras = norm(L.busca).split(/\s+/).filter(Boolean);
    if (palavras.length) { const t = L.idx.get(f.id) || ""; if (!palavras.every((p) => t.includes(p))) return false; }
    return true;
  }
  const CX_ORD = {
    nome: (f) => norm(f.nome), cidade: (f) => norm(`${f.cidade || "~"} ${f.uf || ""}`), sis: (f) => norm(cxSis(f)), cond: (f) => Number(f.qtd_condominios) || -1,
    et: (f) => AX_GRUPOS.indexOf(axGrupo(f)), ult: (f) => { const d = cxDias(f); return d == null ? -1 : -d; }, ret: (f) => (f.retorno_em ? localSP(f.retorno_em) : "9999"),
  };
  function cxLista() {
    const L = S.lg, C = cxEstado(), [k, dir] = C.ord, fx = CX_ORD[k] || CX_ORD.nome;
    return L.fichas.filter((f) => cxPassa(f, C)).map((f) => [fx(f), f]).sort((a, b) => (a[0] < b[0] ? -dir : a[0] > b[0] ? dir : COLL.compare(a[1].nome || "", b[1].nome || ""))).map((x) => x[1]);
  }
  // menus de filtro: um botão por grupo; ao abrir, lista com busca e contagem
  function cxContagem(g, chave) { const L = S.lg, C = cxEstado(), m = new Map(); for (const f of L.fichas) if (cxPassa(f, C, g)) { const k = chave(f); m.set(k, (m.get(k) || 0) + 1); } return m; }
  function cxMenu(g, rot, opcoes) {
    const C = cxEstado(), L = S.lg, ativos = C[g], aberto = L.cxMenu === g, q = norm(L.cxMenuQ || "");
    const vis = opcoes.filter(([, t]) => !q || norm(t).includes(q));
    return `<div class="cx-dd ${aberto ? "aberto" : ""}"><button type="button" class="cx-dd-bt ${ativos.length ? "on" : ""}" data-acao="cx-menu" data-v="${g}" aria-expanded="${aberto}">${rot}${ativos.length ? `<b>${ativos.length}</b>` : ""}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
      ${aberto ? `<div class="cx-dd-pop" role="dialog" aria-label="${rot}">${opcoes.length > 8 ? `<input type="search" class="cx-dd-q" id="cx-dd-q" value="${esc(L.cxMenuQ || "")}" placeholder="Procurar ${rot.toLowerCase()}…" autocomplete="off">` : ""}
        <div class="cx-dd-lista">${vis.map(([v, t, n, cor]) => `<label class="cx-dd-op"><input type="checkbox" data-cx-op="${g}" value="${esc(v)}" ${ativos.includes(v) ? "checked" : ""}>${cor ? `<i class="cx-dot" style="--cc:${cor}"></i>` : ""}<span>${esc(t)}</span><em>${fmtN(n || 0)}</em></label>`).join("") || '<span class="cx-dd-vazio">Nada com esse nome.</span>'}</div>
        ${ativos.length ? `<button type="button" class="cx-dd-limpa" data-acao="cx-limpar-g" data-v="${g}">Limpar ${rot.toLowerCase()}</button>` : ""}</div>` : ""}</div>`;
  }
  function cxFiltros() {
    const L = S.lg, C = cxEstado(), ms = cxContagem("sis", cxSis), mu = cxContagem("uf", (f) => f.uf || "—");
    const ord = (m, sel) => [...new Set([...m.keys(), ...sel])].sort((a, b) => (m.get(b) || 0) - (m.get(a) || 0) || COLL.compare(a, b));
    const nomeX = Object.fromEntries(CX_X), nomeEt = Object.fromEntries(AX_GRUPOS.map((g) => [g[0], g[1]]));
    const tags = [...C.sis.map((v) => ["sis", v, v]), ...C.uf.map((v) => ["uf", v, v === "—" ? "Sem estado" : v]), ...C.et.map((v) => ["et", v, nomeEt[v] || v]), ...C.x.map((v) => ["x", v, nomeX[v] || v])];
    return `<div class="cx-fbar">
      <div class="cx-busca2"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="lg-busca" type="search" value="${esc(L.busca)}" placeholder="Procurar por nome, cidade, responsável, telefone…" aria-label="Procurar administradora"></div>
      ${cxMenu("sis", "Sistema", ord(ms, C.sis).map((v) => [v, v, ms.get(v) || 0]))}
      ${cxMenu("uf", "Estado", ord(mu, C.uf).map((v) => [v, v === "—" ? "Sem estado" : v, mu.get(v) || 0]))}
      ${cxMenu("et", "Etapa", (() => { const me = cxContagem("et", (f) => axGrupo(f)[0]); return AX_GRUPOS.filter((g) => me.get(g[0]) || C.et.includes(g[0])).map((g) => [g[0], g[1], me.get(g[0]) || 0, g[3][1]]); })())}
      ${cxMenu("x", "Situação", CX_X.map(([v, t]) => { let n = 0; const sem = { ...C, x: C.x.filter((y) => y !== v).concat(v) }; for (const f of L.fichas) if (cxPassa(f, sem)) n++; return [v, t, n]; }))}
    </div>
    ${tags.length ? `<div class="cx-tags">${tags.map(([g, v, t]) => `<button type="button" class="cx-tag" data-acao="cx-f" data-g="${g}" data-v="${esc(v)}" aria-label="Tirar o filtro ${esc(t)}">${esc(t)}<span aria-hidden="true">✕</span></button>`).join("")}<button type="button" class="cx-limpar" data-acao="cx-limpar">Limpar tudo</button></div>` : ""}`;
  }
  // funil de etapas: cartões com holofote em sequência, na cor de cada etapa
  function cxFunil() {
    const C = cxEstado(), me = cxContagem("et", (f) => axGrupo(f)[0]), tot = [...me.values()].reduce((a, b) => a + b, 0) || 1;
    const gs = AX_GRUPOS.filter((g) => me.get(g[0]) || C.et.includes(g[0]));
    return `<div class="cx-funil cx-spots" role="group" aria-label="Funil: filtrar por etapa">${gs.map((g) => { const n = me.get(g[0]) || 0, on = C.et.includes(g[0]);
      return `<button type="button" class="cx-spot cx-fn" data-acao="cx-f" data-g="et" data-v="${g[0]}" aria-pressed="${on}" style="--c1:${g[3][0]};--c2:${g[3][1]};--c3:${g[3][2]};--ct:${g[4]};--cb:${g[5]}"><span class="cx-fn-barra" style="--p:${Math.max(4, Math.round(n / tot * 100))}%"></span><b>${fmtN(n)}</b><span class="cx-fn-t">${esc(g[1])}</span><span class="cx-fn-p">${Math.round(n / tot * 100)}%</span></button>`; }).join('<span class="cx-fn-seta" aria-hidden="true">›</span>')}</div>`;
  }
  function cxTabela() {
    const L = S.lg, C = cxEstado(), lista = cxLista(), max = L.mostrar || 150, hj = hojeISO(), sel = new Set(C.sel);
    const th = (k, t, cls = "") => `<th class="${cls}"><button type="button" class="cx-th" data-acao="cx-ord" data-v="${k}" aria-sort="${C.ord[0] === k ? (C.ord[1] > 0 ? "ascending" : "descending") : "none"}">${t}${C.ord[0] === k ? `<span aria-hidden="true">${C.ord[1] > 0 ? "↑" : "↓"}</span>` : ""}</button></th>`;
    const todas = lista.length && lista.every((f) => sel.has(f.id));
    const linhas = lista.slice(0, max).map((f) => {
      const g = axGrupo(f), d = cxDias(f), atr = f.retorno_em && diaDe(f.retorno_em) < hj, hojeR = f.retorno_em && diaDe(f.retorno_em) === hj, t = axTermo(f);
      const sub = [[f.cidade, f.uf].filter(Boolean).join(" - "), f.responsavel, L.dono === "todos" ? nomePessoa(f.usuario_id) : ""].filter(Boolean).join(" · ");
      return `<tr class="${sel.has(f.id) ? "cx-sel" : ""}" style="--cc:${g[3][1]}">
        <td class="cx-ck"><input type="checkbox" data-cx-sel="${f.id}" ${sel.has(f.id) ? "checked" : ""} aria-label="Marcar ${esc(f.nome)}"></td>
        <td class="cx-nome"><button type="button" data-acao="lg-sel" data-id="${f.id}"><b>${esc(f.nome)}${t.tipo === "q" ? ' <span class="cx-quente" title="Quente">🔥</span>' : ""}</b><span>${esc(sub || "Cidade não informada")}</span></button></td>
        <td><span class="cx-sis">${esc(cxSis(f))}</span></td>
        <td><span class="cx-et" style="--cc:${g[3][1]};--cb:${g[5]};--ct:${g[4]}">${esc(g[1])}</span></td>
        <td class="${d != null && d > 30 ? "cx-velho" : "cx-fraco"}">${d == null ? "nunca" : d === 0 ? "hoje" : d === 1 ? "ontem" : `há ${fmtN(d)} dias`}</td>
        <td class="${atr ? "cx-atr" : hojeR ? "cx-hoje" : "cx-fraco"}">${f.retorno_em ? esc(atr ? `atrasado · ${ddmm(diaDe(f.retorno_em))}` : hojeR ? "hoje" : ddmm(diaDe(f.retorno_em))) : "—"}</td>
        <td class="cx-num">${f.qtd_condominios ? fmtN(f.qtd_condominios) : "—"}</td></tr>`;
    }).join("");
    const vazio = !lista.length ? `<div class="cx-vazio">${L.fichas.length ? "Nenhuma administradora com esses filtros." : "Nenhuma administradora ainda. Clique em <b>+ Nova administradora</b>."}</div>` : "";
    return `<div class="cx-tab-wrap"><table class="cx-tab"><colgroup><col style="width:44px"><col><col style="width:17%"><col style="width:14%"><col style="width:13%"><col style="width:13%"><col style="width:9%"></colgroup>
      <thead><tr><th class="cx-ck"><input type="checkbox" data-cx-todas ${todas ? "checked" : ""} aria-label="Marcar todas da lista"></th>
      ${th("nome", "Administradora")}${th("sis", "Sistema")}${th("et", "Etapa")}${th("ult", "Último contato")}${th("ret", "Retorno")}${th("cond", "Cond.", "cx-num")}</tr></thead><tbody>${linhas}</tbody></table>${vazio}</div>
      ${lista.length > max ? `<button type="button" class="ax-mais" data-acao="lg-mais">Mostrar mais (${fmtN(lista.length - max)})</button>` : ""}`;
  }
  const CX_IC = { tel: '<svg class="cx-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    cal: '<svg class="cx-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M16 3v4M8 3v4M4 11h16M11 15h1v3"/></svg>' };
  function cxBarra() {
    const L = S.lg, C = cxEstado(), lista = cxLista(), n = C.sel.length;
    if (!n) return `<div class="cx-info"><b>${fmtN(lista.length)}</b> de ${fmtN(L.fichas.filter((f) => !ehSemInteresse(f)).length)} administradoras · marque várias para agir de uma vez</div>`;
    return `<div class="cx-acoes"><b>${fmtN(n)} ${n === 1 ? "marcada" : "marcadas"}</b>
      ${C.ret ? `<form class="cx-ret" data-acao="cx-ret"><label>Ligar de novo em <input type="date" name="dia" min="${hojeISO()}" value="${somaDias(hojeISO(), 1)}" required></label><input type="time" name="hora" value="09:00" aria-label="Hora"><input type="text" name="nota" placeholder="Anotação (opcional)" maxlength="200"><button type="submit" class="btn btn-primario">Salvar retorno</button><button type="button" class="mini" data-acao="cx-ret-x">Cancelar</button></form>`
        : `<button type="button" class="cx-bt" data-acao="cx-ret-abrir">${CX_IC.cal}Agendar retorno</button><button type="button" class="cx-bt" data-acao="cx-fila" data-v="sel">${CX_IC.tel}Ligar só para estas</button>`}
      <span class="cx-esp"></span><button type="button" class="mini" data-acao="cx-desmarcar">Desmarcar</button></div>`;
  }
  function cxFilaBarra() { // fila de ligação: em cima da ficha aberta e, com a ficha fechada, em cima da tabela
    const L = S.lg, Q = L.fila; if (!Q || !Q.ids.length) return "";
    const f = L.fichaPorId.get(Q.ids[Q.i]);
    return `<div class="cx-fila"><span class="cx-fila-n">${CX_IC.tel}Fila de ligação · <b>${Q.i + 1} de ${Q.ids.length}</b></span><span class="cx-fila-nome">${esc(f?.nome || "")}</span><span class="cx-esp"></span>
      ${Q.i > 0 ? '<button type="button" class="mini" data-acao="cx-fila-ir" data-v="-1">← Anterior</button>' : ""}
      ${L.sel ? "" : '<button type="button" class="mini" data-acao="cx-fila-ir" data-v="0">Abrir a atual</button>'}
      ${Q.i < Q.ids.length - 1 ? '<button type="button" class="btn btn-primario cx-fila-prox" data-acao="cx-fila-ir" data-v="1">Próxima →</button>' : '<button type="button" class="btn btn-primario" data-acao="cx-fila-sair">Terminar a fila ✓</button>'}
      <button type="button" class="mini" data-acao="cx-fila-sair">Sair da fila</button></div>`;
  }
  /* ---- Carteira: a página inteira vira um mapa vivo
     Fundo branco com curvas de nível azuis se mexendo (a página toda), e o condomínio 3D solto pela página:
     grande ao lado do título, sobe e gira com a rolagem, inclina com o mouse e dá um pulo quando você clica nele.
     Os dois ficam presos à janela (position: fixed) atrás do conteúdo e são criados uma vez só.
     Curvas de nível adaptadas do "Fundo Mapa Topográfico" (© 2026 Upward Creative Academy, uso liberado em projetos próprios e de clientes);
     o condomínio usa a mesma técnica procedural em Three.js do "Objeto animado 3D". */
  const CX_HERO = { el: null, topo: null, tres: null, vivo: false, pulo: 0 };
  const cxQuieto = () => !!window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cxNaCarteira = () => S.view === "adms" && !!document.getElementById("cx-mundo-ancora");
  function cxHeroAtualizar() { /* o topo não mostra números */ }
  function cxHeroEl() {
    if (CX_HERO.el) return CX_HERO.el;
    const el = document.createElement("div"); el.className = "cxm"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = '<canvas class="cxm-topo"></canvas><canvas class="cxm-3d"></canvas>';
    document.body.appendChild(el); CX_HERO.el = el; return el;
  }
  // depois de cada desenho da página: mostra o mundo (só na carteira) e liga as animações uma vez
  function cxHeroMontar() {
    const el = cxHeroEl(), on = cxNaCarteira();
    el.classList.toggle("on", on); document.body.classList.toggle("cx-no-mundo", on);
    if (!on) return;
    if (!CX_HERO.vivo) { CX_HERO.vivo = true; cx3d(el); } // sem o fundo de curvas de nível (cxTopo fica guardado, sem uso)
  }
  function cxHeroRetomar() { CX_HERO.topo?.check(); CX_HERO.tres?.check(); }
  // saiu da carteira: esconde e pausa (a checagem roda a cada desenho de qualquer página)
  const cxHeroSair = () => { if (CX_HERO.el && !cxNaCarteira()) { CX_HERO.el.classList.remove("on"); document.body.classList.remove("cx-no-mundo"); cxHeroRetomar(); } };
  // curvas de nível azuis em papel branco, na janela inteira
  function cxTopo(root) {
    const C = { paper: "#FBFCFE", ink: "#16306F", accent: "#2C63DB", lines: 20, scale: 1.25, speed: .8, opacity: 1, lineWidth: 1, hill: 1.1, hillSize: 1.15, pulse: 1, veil: 0, relief: .5, grid: 96 };
    const FRAG = ["#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif",
      "uniform vec2 uR;uniform float uT,uU,uPx;uniform vec3 uPa,uIn,uAc;uniform vec4 uH,uK,uS,uP[4];",
      "vec2 hs(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy)*2.-1.;}",
      "float gn(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),o=vec2(1,0);",
      " return mix(mix(dot(hs(i),f),dot(hs(i+o),f-o),u.x),mix(dot(hs(i+o.yx),f-o.yx),dot(hs(i+1.),f-1.),u.x),u.y);}",
      "vec2 ring(vec2 q){vec2 s=vec2(0);for(int i=0;i<4;i++)if(uP[i].w>0.){float r=length(q-uP[i].xy)-uP[i].z;",
      " s+=uP[i].w*vec2(exp(-r*r*(r>0.?900.:45.)),clamp(uPx*.8+.5-abs(r)*uU,0.,1.)+clamp(uPx*.5+.5-abs(r+.035)*uU,0.,.35));}return s;}",
      "float H(vec2 q,float k){vec2 p=q*uK.y,d=q-uH.xy;float t=uT;p+=.28*vec2(sin(p.y*1.3+t*.09),cos(p.x*1.1-t*.07));",
      " return gn(p+t*vec2(.03,.012))*.7+gn(p*2.1+t*vec2(-.022,.03)+7.3)*.24+gn(p*4.3+t*vec2(.04,-.02)+2.9)*.07+uH.z*exp(-dot(d,d)/(uH.w*uH.w))+k*.16;}",
      "void main(){vec2 c0=gl_FragCoord.xy,uv=c0/uR,q=(c0-.5*uR)/uU,g,pr=ring(q);float f=H(q,pr.x)*uK.x;",
      "#ifdef DV", " g=vec2(dFdx(f),dFdy(f));", "#else", " vec2 e=vec2(1./uU,0);g=vec2(H(q+e,ring(q+e).x),H(q+e.yx,ring(q+e.yx).x))*uK.x-f;", "#endif",
      " float k=min(pr.x,1.),w=max(length(g),1e-4),lw=uS.x*uPx*(1.+k*.6);",
      " float a1=clamp(lw*.5+.5-abs(fract(f+.5)-.5)/w,0.,1.)*(1.-smoothstep(.2,.5,w));",
      " float a5=clamp(lw*.75+.5-abs(fract(f*.2+.5)-.5)*5./w,0.,1.)*(1.-smoothstep(1.,2.5,w));",
      " vec2 sl=g*uU/uK.x;vec3 c=mix(uPa*(1.+uK.w*clamp((sl.x-sl.y)*.05,-.06,.03)),uAc,k*.04);",
      " if(uS.w>0.){vec2 m=abs(fract((c0-.5*uR)/(uS.w*uPx)+.5)-.5)*uS.w,l=clamp(1.-m*uPx,0.,1.);",
      "  c=mix(c,uIn,(max(l.x,l.y)*.025+max(l.x*step(m.y,4.),l.y*step(m.x,4.))*.14));}",
      " c=mix(c,mix(uIn,uAc,k),a1*(.17*uS.y+k*.4));",
      " c=mix(c,uAc,a5*(.42*uS.y+k*.35));",
      " c=mix(c,uAc,min(pr.y,1.)*.8);",
      " gl_FragColor=vec4(c+hs(c0).x*.006,1);}"].join("\n");
    const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
    const cv = root.querySelector(".cxm-topo"), gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl) { cv.remove(); return; }
    const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return gl.getShaderParameter(o, gl.COMPILE_STATUS) && o; };
    const build = (dv) => { const p = gl.createProgram(), v = sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}"), f = sh(gl.FRAGMENT_SHADER, (dv ? "#extension GL_OES_standard_derivatives : enable\n#define DV\n" : "") + FRAG);
      if (!v || !f) return null; gl.attachShader(p, v); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) && p; };
    const prog = (gl.getExtension("OES_standard_derivatives") && build(1)) || build(0); if (!prog) { cv.remove(); return; }
    const U = {}; gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    "uR uT uU uPx uPa uIn uAc uH uK uS uP".split(" ").forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform3fv(U.uPa, rgb(C.paper)); gl.uniform3fv(U.uIn, rgb(C.ink)); gl.uniform3fv(U.uAc, rgb(C.accent));
    gl.uniform4f(U.uK, C.lines, C.scale, C.veil, C.relief); gl.uniform4f(U.uS, C.lineWidth, C.opacity, 0, C.grid);
    const still = cxQuieto(); let W = 1, H = 1, Sx = 1, unit = 1, clock = 0, last = 0, raf = 0, run = false, x = 0, y = 0, mx = 0, my = 0, realAt = -1e9, next = 2, pi = 0, grow = still ? 1 : 0;
    const P = new Float32Array(16), born = [-9, -9, -9, -9], A = [0, 0];
    const auto = (t) => { const a = .6 + t * .22 + .5 * Math.sin(t * .17); A[0] = W * (.5 + .36 * Math.cos(a)); A[1] = H * (.5 + .36 * Math.sin(a)); };
    const qx = (v) => (v - W / 2) * Sx / unit, qy = (v) => (H / 2 - v) * Sx / unit;
    function resize() { const d = window.devicePixelRatio || 1; W = cv.clientWidth || 1; H = cv.clientHeight || 1; Sx = Math.min(d, 1.5) * .7; cv.width = Math.round(W * Sx) || 1; cv.height = Math.round(H * Sx) || 1;
      unit = Math.max(520, Math.sqrt(W * H)) * Sx; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.uR, cv.width, cv.height); gl.uniform1f(U.uU, unit); gl.uniform1f(U.uPx, Sx); draw(); cv.style.opacity = 1; }
    function draw() { const e = grow * grow * (3 - 2 * grow);
      for (let i = 0; i < 4; i++) { const age = clock - born[i], f = age < 3.5 ? 1 - age / 3.5 : 0; P[i * 4 + 2] = age * .5; P[i * 4 + 3] = C.pulse * f * Math.min(1, age * 6); }
      // a rolagem também move o relevo (parece que a página anda por cima do mapa)
      gl.uniform1f(U.uT, clock * C.speed + 31 + window.scrollY * .004); gl.uniform4f(U.uH, qx(x), qy(y), C.hill * .75 * e, C.hillSize * .15); gl.uniform4fv(U.uP, P); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    CX_HERO.onda = (px, py) => { const r = cv.getBoundingClientRect(); const i = pi++ % 4; P[i * 4] = qx(px - r.left); P[i * 4 + 1] = qy(py - r.top); born[i] = clock; next = clock + 5; };
    function frame(now) { raf = requestAnimationFrame(frame); if (!cxNaCarteira()) { cancelAnimationFrame(raf); run = false; return; }
      const dt = Math.min(.1, Math.max(0, now - last) / 1000), idle = performance.now() - realAt > 2500, k = 1 - Math.exp(-dt * 5); last = now; clock += dt; auto(clock);
      const tx = idle ? A[0] : mx, ty = idle ? A[1] : my; x += (tx - x) * k; y += (ty - y) * k; grow = Math.min(1, grow + dt * .8);
      if (idle && clock > next) { CX_HERO.onda(x + cv.getBoundingClientRect().left, y); next = clock + 5 + Math.random() * 3; } draw(); }
    function check() { const on = !document.hidden && cxNaCarteira(); if (on && !run) { last = performance.now(); raf = requestAnimationFrame(frame); } if (!on) cancelAnimationFrame(raf); run = on; }
    W = cv.clientWidth || 1; H = cv.clientHeight || 1; auto(0); x = mx = A[0]; y = my = A[1]; resize();
    window.addEventListener("resize", resize); CX_HERO.topo = { check };
    if (still) return;
    window.addEventListener("pointermove", (e) => { if (!cxNaCarteira()) return; const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; realAt = performance.now(); }, { passive: true });
    document.addEventListener("visibilitychange", check); check();
  }
  // condomínio 3D solto pela página
  async function cx3d(root) {
    const cv = root.querySelector(".cxm-3d");
    let THREE; try { THREE = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js"); } catch (e) { console.warn("3D indisponível", e); cv.remove(); return; }
    let rd; try { rd = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "low-power" }); } catch { cv.remove(); return; }
    rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25)); rd.outputColorSpace = THREE.SRGBColorSpace; rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.1;
    const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 200); cam.position.set(9.5, 6.4, 12.5); cam.lookAt(0, 1.8, 0);
    cena.add(new THREE.HemisphereLight(0xdfeaff, 0x16306f, 1.5));
    const sol = new THREE.DirectionalLight(0xffffff, 2.4); sol.position.set(5, 10, 7); cena.add(sol);
    const aro = new THREE.DirectionalLight(0x39b3f0, 2.6); aro.position.set(-7, 3, -5); cena.add(aro);
    const g = new THREE.Group(); cena.add(g);
    // terreno flutuante: ilha com borda ciano, ruas e uma "sombra" macia embaixo
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.2, .5, 64), new THREE.MeshStandardMaterial({ color: 0x2c63db, roughness: .55, metalness: .1 })); base.position.y = -.25; g.add(base);
    const grama = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, .06, 64), new THREE.MeshStandardMaterial({ color: 0xe6ecf8, roughness: .9 })); grama.position.y = .02; g.add(grama);
    const borda = new THREE.Mesh(new THREE.TorusGeometry(3.6, .045, 8, 96), new THREE.MeshBasicMaterial({ color: 0x39b3f0 })); borda.rotation.x = Math.PI / 2; borda.position.y = .05; g.add(borda);
    const rua = new THREE.MeshStandardMaterial({ color: 0x9fb4dc, roughness: .9 });
    const r1 = new THREE.Mesh(new THREE.BoxGeometry(7.1, .02, .36), rua); r1.position.set(0, .06, 1.25); g.add(r1);
    const r2 = new THREE.Mesh(new THREE.BoxGeometry(.36, .02, 6.9), rua); r2.position.set(-.95, .06, 0); g.add(r2);
    const corpo = new THREE.MeshStandardMaterial({ color: 0x16306f, roughness: .4, metalness: .25 }), topo = new THREE.MeshStandardMaterial({ color: 0x0a1847, roughness: .5 });
    const vidro = new THREE.MeshStandardMaterial({ color: 0x2c63db, roughness: .25, metalness: .4 });
    const TORRES = [[.6, -.55, 1.5, 1.3, 3.9, corpo], [2.15, .15, 1.2, 1.15, 2.7, vidro], [.35, 2.45, 1.3, 1.0, 2.1, corpo], [-2.3, -.7, 1.0, 1.1, 1.6, vidro]];
    const janGeo = new THREE.PlaneGeometry(.16, .2), janMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const jans = [], ACESA = [new THREE.Color(0xffd36a), new THREE.Color(0x6fe4ff), new THREE.Color(0xfff1c2)], APAGADA = new THREE.Color(0x0d1f4f);
    for (const [x, z, w, d, h, mat] of TORRES) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); t.position.set(x, h / 2 + .05, z); g.add(t);
      const tp = new THREE.Mesh(new THREE.BoxGeometry(w * .55, .18, d * .55), topo); tp.position.set(x, h + .14, z); g.add(tp);
      const cols = Math.max(2, Math.floor(w / .3)), colsD = Math.max(2, Math.floor(d / .3)), andares = Math.floor((h - .35) / .34), pos = [];
      for (let a = 0; a < andares; a++) { const yy = .45 + a * .34;
        for (let c = 0; c < cols; c++) { const xx = -w / 2 + (c + .5) * (w / cols); pos.push([x + xx, yy, z + d / 2 + .005, 0]); pos.push([x + xx, yy, z - d / 2 - .005, Math.PI]); }
        for (let c = 0; c < colsD; c++) { const zz = -d / 2 + (c + .5) * (d / colsD); pos.push([x + w / 2 + .005, yy, z + zz, Math.PI / 2]); pos.push([x - w / 2 - .005, yy, z + zz, -Math.PI / 2]); } }
      const im = new THREE.InstancedMesh(janGeo, janMat, pos.length), m = new THREE.Object3D();
      pos.forEach((p, i) => { m.position.set(p[0], p[1], p[2]); m.rotation.set(0, p[3], 0); m.updateMatrix(); im.setMatrixAt(i, m.matrix); im.setColorAt(i, Math.random() < .5 ? ACESA[i % 3] : APAGADA); });
      g.add(im); jans.push([im, pos.length]);
    }
    const folha = new THREE.MeshStandardMaterial({ color: 0x22a35a, roughness: .7 }), tronco = new THREE.MeshStandardMaterial({ color: 0x5b6475 });
    for (const [x, z, s] of [[-2.6, 1.9, .34], [-1.9, 2.5, .26], [2.6, 2.1, .3], [2.9, -1.6, .28], [-.2, -2.9, .3], [-3.0, -2.0, .24]]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.04, .05, .3, 6), tronco); tr.position.set(x, .2, z); g.add(tr);
      const cp = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), folha); cp.position.set(x, .35 + s * .8, z); g.add(cp);
    }
    const pino = new THREE.Group(), pinoMat = new THREE.MeshStandardMaterial({ color: 0x39b3f0, emissive: 0x39b3f0, emissiveIntensity: .45, roughness: .3, metalness: .2 });
    const cab = new THREE.Mesh(new THREE.SphereGeometry(.36, 32, 24), pinoMat); cab.position.y = .62; pino.add(cab);
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(.3, .62, 32), pinoMat); ponta.rotation.x = Math.PI; ponta.position.y = .2; pino.add(ponta);
    const furo = new THREE.Mesh(new THREE.SphereGeometry(.14, 20, 16), new THREE.MeshBasicMaterial({ color: 0xffffff })); furo.position.set(0, .64, .27); pino.add(furo);
    pino.position.set(.6, 4.4, -.55); g.add(pino);
    // nuvenzinhas que passam em volta
    const nuvMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: .92 }), nuvens = [];
    for (const [r, h, f] of [[4.6, 3.2, 0], [5.2, 2.2, 2.1], [4.2, 4.1, 4.2]]) {
      const n = new THREE.Group(); for (const [dx, dy, s] of [[0, 0, .42], [.42, .05, .32], [-.4, -.02, .3], [.15, .22, .3]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(s, 16, 12), nuvMat); b.position.set(dx, dy, 0); n.add(b); }
      n.userData = { r, h, f }; cena.add(n); nuvens.push(n);
    }
    const still = cxQuieto(); let raf = 0, run = false, last = 0, t = 0, tilt = 0, alvo = 0, piscar = 0, W = 1, H = 1, anc = { x: 0, y: 0, s: 1 };
    // onde o condomínio fica na janela: ao lado do título, subindo e diminuindo com a rolagem
    function ancora() {
      const a = document.getElementById("cx-mundo-ancora"); if (!a) return null;
      const r = a.getBoundingClientRect(), cvR = cv.getBoundingClientRect();
      return { x: r.left + r.width * .5 - cvR.left, y: r.top + r.height * .5 - cvR.top, h: r.height };
    }
    function resize() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; rd.setSize(W, H, false); cam.aspect = W / H; desenha(); }
    function desenha() {
      const a = ancora(); if (!a) return;
      const vis = a.y + a.h > -80 && a.y - a.h < H + 80; cv.style.visibility = vis ? "visible" : "hidden"; if (!vis) return;
      // tamanho: o prédio ocupa a altura da âncora
      cam.zoom = Math.max(.15, a.h / H * 1.02);
      cam.setViewOffset(W, H, -(a.x - W / 2), -(a.y - H / 2), W, H); cam.updateProjectionMatrix();
      rd.render(cena, cam);
    }
    function quadro(now) { raf = requestAnimationFrame(quadro); if (!cxNaCarteira()) { cancelAnimationFrame(raf); run = false; return; }
      const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; t += dt;
      tilt += (alvo - tilt) * (1 - Math.exp(-dt * 3));
      CX_HERO.pulo = Math.max(0, CX_HERO.pulo - dt * 1.4); const p = CX_HERO.pulo, salto = Math.sin(p * Math.PI) * .9;
      g.rotation.y = t * .16 + tilt * .6 + window.scrollY * .004 + (1 - Math.cos(p * Math.PI)) * Math.PI; g.rotation.x = tilt * .05;
      g.position.y = Math.sin(t * 1.1) * .18 + salto;
      pino.position.y = 4.4 + Math.sin(t * 1.6) * .16; pino.rotation.y = t * 1.2;
      for (const n of nuvens) { const { r, h, f } = n.userData, a = t * .18 + f; n.position.set(Math.cos(a) * r, h + Math.sin(t * .7 + f) * .15, Math.sin(a) * r); }
      piscar += dt; if (piscar > .3) { piscar = 0; for (const [im, n] of jans) { for (let k = 0; k < 2; k++) im.setColorAt(Math.floor(Math.random() * n), Math.random() < .55 ? ACESA[Math.floor(Math.random() * 3)] : APAGADA); im.instanceColor.needsUpdate = true; } }
      desenha(); }
    function check() { const on = !document.hidden && cxNaCarteira(); if (on && !run && !still) { last = performance.now(); raf = requestAnimationFrame(quadro); } if (!on) cancelAnimationFrame(raf); run = on && !still; if (on && still) desenha(); }
    resize(); window.addEventListener("resize", resize); window.addEventListener("scroll", () => { if (still && cxNaCarteira()) desenha(); }, { passive: true });
    cv.style.opacity = 1; CX_HERO.tres = { check };
    if (still) return;
    window.addEventListener("pointermove", (e) => { const a = ancora(); if (!a) return; const r = cv.getBoundingClientRect(); alvo = Math.max(-1, Math.min(1, (e.clientX - r.left - a.x) / (W * .5))); }, { passive: true });
    // clique perto do condomínio: ele dá um pulo e uma volta; em qualquer lugar do fundo: uma onda nas curvas
    window.addEventListener("pointerdown", (e) => {
      if (!cxNaCarteira() || e.target.closest?.("button, a, input, select, textarea, label, table, .cx-fbar, .gaveta, .ax-topo")) return;
      const a = ancora(), r = cv.getBoundingClientRect();
      if (a && Math.hypot(e.clientX - r.left - a.x, e.clientY - r.top - a.y) < a.h * .55 && CX_HERO.pulo <= 0) CX_HERO.pulo = 1;
      CX_HERO.onda?.(e.clientX, e.clientY);
    }, { passive: true });
    document.addEventListener("visibilitychange", check); check();
  }
  // cartões com holofote: a luz segue o mouse em todos os cartões ao mesmo tempo
  app.addEventListener("pointermove", (e) => {
    const grupo = e.target.closest?.(".cx-spots"); if (!grupo) return;
    for (const c of grupo.querySelectorAll(".cx-spot")) { const r = c.getBoundingClientRect(); c.style.setProperty("--sx", `${e.clientX - r.left}px`); c.style.setProperty("--sy", `${e.clientY - r.top}px`); }
  }, { passive: true });
  const CX_SPOT_IC = {
    atrasado: '<path d="M12 8v4l2.5 2.5"/><circle cx="12" cy="13" r="7.5"/><path d="M5 4 2.5 6.5M19 4l2.5 2.5"/>',
    parado: '<path d="M4 18V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8z"/><path d="M9 9h6M9 12h3"/>',
    semapr: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
    quente: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.7 3-5.6 3.6-9.3 2.5 1.3 3.9 3.4 4.2 5.4 1-.6 1.6-1.6 1.9-2.8 2 1.6 3.3 4 3.3 6.7 0 3.6-2.6 6.2-6.5 6.2z"/>',
  };
  function cxSpots() {
    const L = S.lg, C = cxEstado();
    const dados = [["atrasado", "Retorno atrasado", "passou do dia de ligar"], ["parado", "Sem contato há +30 dias", "esfriando na carteira"], ["semapr", "Sem apresentação", "nunca receberam o material"], ["quente", "Quentes", "mostraram interesse"]];
    return `<div class="cx-spots">${dados.map(([k, t, sub]) => {
      const sem = { ...C, x: C.x.filter((v) => v !== k).concat(k) }; let n = 0; for (const f of L.fichas) if (cxPassa(f, sem)) n++;
      const on = C.x.includes(k);
      return `<button type="button" class="cx-spot cx-spot-${k}" data-acao="cx-f" data-g="x" data-v="${k}" aria-pressed="${on}"><span class="cx-spot-ic" aria-hidden="true"><svg viewBox="0 0 24 24">${CX_SPOT_IC[k]}</svg></span><b>${fmtN(n)}</b><span class="cx-spot-t">${t}</span><span class="cx-spot-s">${on ? "filtrando · clique para tirar" : sub}</span></button>`;
    }).join("")}</div>`;
  }
  function telaAdms() {
    const L = S.lg, C = cxEstado();
    const cab = `<div class="ax-topo"><h1>Administradoras</h1><span class="cx-esp"></span>
      <div class="ax-topo-dir">${seletorPessoa("lg-dono")}${souDono() ? `<button type="button" class="btn btn-primario ax-nova" data-acao="lg-nova">+ Nova administradora</button>` : ""}</div></div>`;
    if (!L.carregado) { if (!L.carregando) carregarLig(); return cab + `<div class="cartao vazio">Carregando as administradoras…</div>`; }
    if (!S.vd.carregado && !S.vd.carregando) carregarVendas();
    const ids = new Set(L.fichas.map((f) => f.id)); C.sel = C.sel.filter((id) => ids.has(id));
    const n = C.sel.length || cxLista().length;
    queueMicrotask(() => { cxHeroMontar(); cxHeroRetomar(); });
    return cab + `<div class="cx">
      <div class="cxm-hero"><div class="cxm-tx"><span class="cxm-olho">Sua carteira</span><h2 class="cxm-tit">Cada administradora,<br>no mapa e na mão.</h2><p class="cxm-sub">Procure, filtre e comece a ligar. Clique no condomínio para ver o que acontece.</p></div><div id="cx-mundo-ancora" class="cxm-ancora"></div></div>
      <div id="cx-filtros" class="cx-filtros2">${cxFiltros()}</div>
      <div class="cx-barra-topo"><div id="cx-barra">${cxBarra()}</div><button type="button" class="btn btn-primario cx-ligar" data-acao="cx-fila" data-v="${C.sel.length ? "sel" : "lista"}" ${n ? "" : "disabled"}>${CX_IC.tel}Começar a ligar (${fmtN(n)})</button></div>
      ${L.sel ? "" : cxFilaBarra()}
      <div id="lg-lista">${cxTabela()}</div></div>
      ${L.sel || L.novo ? gaveta((L.sel ? cxFilaBarra() : "") + painelFicha(), "lg-fechar") : ""}`;
  }
  function cxAbrirFila(i) {
    const L = S.lg, Q = L.fila; if (!Q) return; Q.i = Math.max(0, Math.min(Q.ids.length - 1, i));
    const id = Q.ids[Q.i]; S.voltarAtivo = true; L.sel = id; L.novo = false; L.gvAberto = null; L.gvTodos = null; L.registrar = id; L.passo = { k: id, v: "contato" };
    render(); document.querySelector(".gaveta .painel")?.scrollTo(0, 0);
    const fm = app.querySelector('form[data-acao="lg-salvar"][data-aba]'); if (fm) irPasso(fm, "contato", true);
  }
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || !b.dataset.acao.startsWith("cx-") || S.view !== "adms") return;
    const L = S.lg, C = cxEstado(), a = b.dataset.acao;
    if (a === "cx-menu") { L.cxMenu = L.cxMenu === b.dataset.v ? null : b.dataset.v; L.cxMenuQ = ""; axAtualizar(); $("#cx-dd-q")?.focus(); return; }
    if (a === "cx-limpar-g") { C[b.dataset.v] = []; C.sel = []; axAtualizar(); return; }
    if (a === "cx-f") { const g = C[b.dataset.g], v = b.dataset.v, i = g.indexOf(v); if (i < 0) g.push(v); else g.splice(i, 1); C.sel = []; L.mostrar = 150; axAtualizar(); }
    else if (a === "cx-limpar") { C.sis = []; C.uf = []; C.et = []; C.x = []; C.sel = []; axAtualizar(); }
    else if (a === "cx-ord") { const k = b.dataset.v; C.ord = [k, C.ord[0] === k ? -C.ord[1] : (k === "ult" || k === "cond" ? -1 : 1)]; render(); }
    else if (a === "cx-desmarcar") { C.sel = []; C.ret = false; render(); }
    else if (a === "cx-ret-abrir") { C.ret = true; render(); $(".cx-ret input[type=date]")?.focus(); }
    else if (a === "cx-ret-x") { C.ret = false; render(); }
    else if (a === "cx-fila") {
      const ids = b.dataset.v === "sel" ? cxLista().filter((f) => C.sel.includes(f.id)).map((f) => f.id) : cxLista().map((f) => f.id);
      if (!ids.length) return; L.fila = { ids, i: 0 }; cxAbrirFila(0); toast(`Fila com ${ids.length} ${ids.length === 1 ? "administradora" : "administradoras"}. Registre o contato e clique em Próxima.`);
    }
    else if (a === "cx-fila-ir") { const v = +b.dataset.v; cxAbrirFila((L.fila?.i || 0) + v); }
    else if (a === "cx-fila-sair") { const fim = L.fila && L.fila.i >= L.fila.ids.length - 1; L.fila = null; L.sel = null; L.registrar = null; L.passo = null; render(); if (fim) toast("Fila terminada. 🎉"); }
  });
  app.addEventListener("click", (ev) => { const td = ev.target.closest?.("td.cx-ck, th.cx-ck"); if (!td || ev.target.tagName === "INPUT" || S.view !== "adms") return; const cb = td.querySelector("input"); if (cb) { cb.checked = !cb.checked; cb.dispatchEvent(new Event("change", { bubbles: true })); } });
  app.addEventListener("change", (ev) => {
    const t = ev.target; if (S.view !== "adms") return;
    const C = cxEstado();
    if (t.dataset.cxOp) { const g = C[t.dataset.cxOp], v = t.value, i = g.indexOf(v); if (t.checked && i < 0) g.push(v); if (!t.checked && i >= 0) g.splice(i, 1); C.sel = []; S.lg.mostrar = 150; axAtualizar(); return; }
    if (t.dataset.cxSel) { const id = t.dataset.cxSel; C.sel = t.checked ? [...new Set([...C.sel, id])] : C.sel.filter((x) => x !== id); axAtualizar(); }
    else if (t.hasAttribute("data-cx-todas")) { const ids = cxLista().slice(0, S.lg.mostrar || 150).map((f) => f.id); C.sel = t.checked ? [...new Set([...C.sel, ...ids])] : C.sel.filter((x) => !ids.includes(x)); axAtualizar(); }
  });
  app.addEventListener("input", (ev) => { if (ev.target.id !== "cx-dd-q") return; S.lg.cxMenuQ = ev.target.value; axAtualizar(); });
  document.addEventListener("pointerdown", (ev) => { if (!S.lg?.cxMenu || ev.target.closest?.(".cx-dd")) return; S.lg.cxMenu = null; axAtualizar(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && S.lg?.cxMenu) { S.lg.cxMenu = null; axAtualizar(); } });
  app.addEventListener("submit", async (ev) => {
    const fm = ev.target; if (fm.dataset.acao !== "cx-ret") return; ev.preventDefault();
    const L = S.lg, C = cxEstado(), fd = new FormData(fm), dia = String(fd.get("dia") || ""), hora = String(fd.get("hora") || "09:00"), nota = String(fd.get("nota") || "").trim() || null;
    if (!dia || dia < hojeISO()) { toast("Escolha hoje ou um dia que ainda vai chegar."); return; }
    const minhas = C.sel.map((id) => L.fichaPorId.get(id)).filter((f) => f && f.usuario_id === S.user.id), outras = C.sel.length - minhas.length;
    if (!minhas.length) { toast("Só dá para agendar retorno nas administradoras que são suas."); return; }
    fm.querySelectorAll("button").forEach((x) => (x.disabled = true));
    const mud = { retorno_em: tsSP(dia, hora), retorno_nota: nota };
    const { error } = await sb.from("fichas").update(mud).in("id", minhas.map((f) => f.id));
    if (error) { console.error(error); toast("Não foi possível salvar os retornos. Tente de novo."); fm.querySelectorAll("button").forEach((x) => (x.disabled = false)); return; }
    for (const f of minhas) Object.assign(f, mud);
    S.dv = (S.dv || 0) + 1; C.sel = []; C.ret = false; derivar(); carregarAgenda(); render();
    toast(`Retorno agendado para ${ddmm(dia)} às ${hora} em ${minhas.length} ${minhas.length === 1 ? "administradora" : "administradoras"}.${outras ? ` ${outras} não ${outras === 1 ? "era sua" : "eram suas"} e ficaram de fora.` : ""}`);
  });
  // troca só a lista, os contadores e o painel (sem redesenhar a página)
  function axAtualizar() { // troca só os filtros, a barra e a tabela (sem perder o foco da busca)
    const t = $("#lg-lista"); if (!t || !$(".cx")) return render();
    const C = cxEstado(), n = C.sel.length || cxLista().length;
    const fl = $("#cx-filtros"), foco = document.activeElement?.id, pos = document.activeElement?.selectionStart;
    if (fl) { fl.innerHTML = cxFiltros(); if (foco === "lg-busca" || foco === "cx-dd-q") { const n = $("#" + foco); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } } }

    cxHeroAtualizar();
    const br = $("#cx-barra"); if (br) br.innerHTML = cxBarra();
    t.innerHTML = cxTabela();
    const lg = $(".cx-ligar"); if (lg) { lg.dataset.v = C.sel.length ? "sel" : "lista"; lg.disabled = !n; lg.innerHTML = `${CX_IC.tel}Começar a ligar (${fmtN(n)})`; }
  }
  async function axSalvarTemp(id, v) {
    const f = S.lg.fichaPorId.get(id); if (!f) return;
    const antes = f.temperatura; f.temperatura = v || null; axAtualizar(true);
    const { error } = await sb.from("fichas").update({ temperatura: v || null }).eq("id", id);
    if (error) { console.error(error); f.temperatura = antes; axAtualizar(true); toast("Não foi possível salvar o termômetro. Tente de novo."); return; }
    toast(v ? "Termômetro ajustado." : "Termômetro de volta ao automático.");
  }

  /* ---- Vendas: quadro de negócios por funil, no jeito do Agendor */
  const MOTIVOS_PERDA = ["Desistência", "Prazo", "Preço", "Produto/Serviço"];
  const MOEDA0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }), MOEDA2 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const moeda = (v) => (v == null || isNaN(v) ? "" : (Number(v) % 1 ? MOEDA2 : MOEDA0).format(Number(v)));
  const COLL = new Intl.Collator("pt-BR");
  const diasDesde = (ts) => Math.max(0, Math.floor((Date.now() - (typeof ts === "number" ? ts : Date.parse(ts))) / 864e5));
  const STATUS_VD = [["em_andamento", "Em andamento"], ["ganho", "Ganhos"], ["perdido", "Perdidos"], ["todos", "Todos"]];
  const curtoFunil = (f) => ({ SCC: "SCC · Adm. Condomínios", SCL: "SCL · Imobiliárias", CON: "Construtoras", POS: "Serviços Adicionais", ACO: "Acompanhamento" }[f.sigla] || f.nome);

  function negociosFiltrados() {
    const V = S.vd, chave = `${S.dv}|${V.status}|${V.resp}|${V.busca}`;
    if (V.nf && V.nfChave === chave) return V.nf;
    const palavras = norm(V.busca).split(/\s+/).filter(Boolean);
    V.nf = V.negocios.filter((n) => {
      if (V.status !== "todos" && n.status !== V.status) return false;
      if (V.resp !== "todos" && (n.responsavel || "") !== V.resp) return false;
      return !palavras.length || palavras.every((p) => n.busca.includes(p));
    }).sort((a, b) => a.t - b.t); // há mais tempo na etapa primeiro
    V.nfChave = chave; return V.nf;
  }
  function cartaoNegocio(n, etapa) {
    const V = S.vd, dias = diasDesde(n.t), alerta = n.status === "em_andamento" && etapa.alerta != null && dias > etapa.alerta;
    const prods = (n.produtos || []).map((id) => V.produtoPorId.get(id)?.nome).filter(Boolean);
    const titulo = n.titulo && norm(n.titulo) !== norm(n.empresa) ? n.titulo : "";
    const pode = n.dono === S.user.id;
    return `<div class="vd-card ${alerta ? "vd-alerta" : ""} ${n.status !== "em_andamento" ? "vd-" + n.status : ""}" ${pode && n.status === "em_andamento" ? `draggable="true" data-vd-arrastar="${n.id}"` : ""}>
      <button type="button" class="vd-abrir" data-acao="vd-abrir" data-id="${n.id}" aria-label="Abrir a ficha de ${esc(n.empresa)}">
        <span class="vd-emp">${esc(n.empresa)}</span>
        ${titulo ? `<span class="vd-tit">${esc(titulo)}</span>` : ""}
        <span class="vd-linha"><b class="vd-valor ${n.valor ? "" : "vd-sem"}">${n.valor ? moeda(n.valor) : "Sem valor"}</b><span class="vd-dias" title="${alerta ? `Passou de ${etapa.alerta} dias nesta etapa` : "Dias nesta etapa"}">${ICONE_RELOGIO}${dias}d</span></span>
        ${prods.length ? `<span class="vd-prods">${prods.map((p) => `<span>${esc(p)}</span>`).join("")}</span>` : ""}
        <span class="vd-pe">${n.cidade ? `<span class="t12 fraco">${esc(n.cidade)}${n.uf ? ` - ${esc(n.uf)}` : ""}</span>` : "<span></span>"}${n.responsavel ? `<span class="vd-resp" title="Responsável">${esc(n.responsavel.split(" ")[0])}</span>` : ""}</span>
      </button>
      ${n.status === "em_andamento" ? (pode ? `<div class="vd-acoes"><button type="button" class="vd-ganho" data-acao="vd-ganho" data-id="${n.id}">Ganho</button><button type="button" class="vd-perdido" data-acao="vd-perdido" data-id="${n.id}">Perdido</button></div>` : "")
        : `<div class="vd-acoes"><span class="selo ${n.status === "ganho" ? "s-conf" : "s-errado"}">${n.status === "ganho" ? "Ganho" : `Perdido${n.motivo ? ` · ${esc(n.motivo)}` : ""}`}</span>${pode ? `<button type="button" class="vd-reabrir" data-acao="vd-reabrir" data-id="${n.id}">Reabrir</button>` : ""}</div>`}
    </div>`;
  }
  function telaVendas() {
    const V = S.vd;
    const cab = `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Vendas</h1><p class="fraco" style="margin:0">Os negócios de cada funil, etapa por etapa. Arraste o cartão para mudar de etapa e clique para abrir a ficha da administradora.</p></div></div>`;
    if (!V.carregado) { if (!V.carregando) carregarVendas(); return cab + `<div class="cartao vazio">Carregando os negócios…</div>`; }
    const funil = V.funis.find((f) => f.id === V.funil) || V.funis[0];
    const etapas = V.etapas.filter((e) => e.funil === funil.id);
    const lista = negociosFiltrados(), doFunil = lista.filter((n) => n.funil === funil.id);
    const porEtapa = new Map(etapas.map((e) => [e.id, []]));
    for (const n of doFunil) porEtapa.get(n.etapa)?.push(n);
    const total = doFunil.reduce((s, n) => s + (Number(n.valor) || 0), 0);
    const resps = V.resps || [];
    const contaFunil = (f) => lista.filter((n) => n.funil === f.id).length;
    const colunas = etapas.map((e) => {
      const cs = porEtapa.get(e.id);
      const soma = cs.reduce((s, n) => s + (Number(n.valor) || 0), 0), lim = V.porColuna[e.id] || 40;
      const nAlerta = e.alerta != null ? cs.filter((n) => n.status === "em_andamento" && diasDesde(n.t) > e.alerta).length : 0;
      return `<section class="qd-col vd-col ${e.resultado !== "aberta" ? "vd-col-" + e.resultado : ""}" data-etapa="${e.id}" aria-label="${esc(e.nome)}">
        <div class="qd-cab"><span class="qd-titulo">${esc(e.nome)}</span><span class="qd-cont num">${fmtN(cs.length)}</span>
          <span class="vd-soma">${soma ? moeda(soma) : "R$ 0"}</span>
          ${e.alerta != null ? `<span class="t11 fraco qd-sub">Alerta depois de ${e.alerta} ${e.alerta === 1 ? "dia" : "dias"}${nAlerta ? ` · <b style="color:var(--vermelho)">${nAlerta} ${nAlerta === 1 ? "atrasado" : "atrasados"}</b>` : ""}</span>` : ""}</div>
        <div class="qd-cards">${cs.slice(0, lim).map((n) => cartaoNegocio(n, e)).join("") || '<span class="t12 fraco qd-vazio">Nenhum negócio</span>'}${cs.length > lim ? `<button type="button" class="mini" data-acao="vd-mais" data-v="${e.id}">Mostrar mais ${fmtN(cs.length - lim)}</button>` : ""}</div>
      </section>`;
    }).join("");
    return cab + `
      <section class="cartao filtros">
        <div class="campo"><span class="rotulo">Funil</span><div class="chips">${V.funis.map((f) => `<button type="button" class="chip" data-acao="vd-funil" data-v="${f.id}" aria-pressed="${f.id === funil.id}">${esc(curtoFunil(f))}<b>${fmtN(contaFunil(f))}</b></button>`).join("")}</div></div>
        <div class="linha-filtros">
          <div class="campo" style="flex:1 1 260px"><label for="vd-busca">Procurar</label><input id="vd-busca" class="input" type="search" value="${esc(V.busca)}" placeholder="Empresa, título, cidade, produto…" autocomplete="off"></div>
          <div class="campo" style="min-width:200px"><label for="vd-resp">Responsável</label><select id="vd-resp" class="input"><option value="todos">Todos</option>${resps.map((r) => `<option ${V.resp === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div>
          <div class="campo"><span class="rotulo">Mostrar</span><div class="abas" role="tablist">${STATUS_VD.map(([k, l]) => `<button type="button" role="tab" class="aba" data-acao="vd-status" data-v="${k}" aria-selected="${V.status === k}">${l}</button>`).join("")}</div></div>
        </div>
      </section>
      <div class="vd-resumo"><b>${fmtN(doFunil.length)}</b> ${doFunil.length === 1 ? "negócio" : "negócios"} ${V.status === "em_andamento" ? "em andamento" : V.status === "ganho" ? "ganhos" : V.status === "perdido" ? "perdidos" : ""} no ${esc(curtoFunil(funil))}${total ? ` · <b>${moeda(total)}</b> somados` : ""}</div>
      <div class="quadro vd-quadro">${colunas}</div>
      ${V.perder ? modalPerda() : ""}`;
  }
  // atualiza só o quadro, o resumo e os contadores de Vendas, sem refazer a tela (a busca e a rolagem ficam onde estão)
  function atualizarVendas() {
    const q = app.querySelector(".vd-quadro");
    if (S.view !== "vendas" || !q || S.lg.sel || S.vd.perder || app.querySelector(".vd-modal")) return render();
    const t = document.createElement("template"); t.innerHTML = telaVendas();
    const x = q.scrollLeft;
    for (const sel of [".vd-resumo", ".vd-quadro", '.filtros .chips', '.filtros .abas']) { const a = app.querySelector(sel), b = t.content.querySelector(sel); if (a && b) a.replaceWith(b); }
    app.querySelector(".vd-quadro").scrollLeft = x;
    sincronizarRota();
  }
  function modalPerda() {
    const n = S.vd.negocios.find((x) => x.id === S.vd.perder);
    return `<div class="gaveta-fundo" data-acao="vd-perda-cancelar"></div>
      <div class="vd-modal" role="dialog" aria-modal="true" aria-labelledby="vd-perda-t">
        <form class="pilha" data-acao="vd-perda" style="gap:16px">
          <div class="pilha" style="gap:4px"><h2 id="vd-perda-t">Marcar como perdido</h2><span class="t13 fraco">${esc(n?.empresa || "")}${n?.valor ? ` · ${moeda(n.valor)}` : ""}</span></div>
          <div class="pilha" style="gap:8px"><span class="rotulo">Por que o negócio foi perdido?</span>
            <div class="vd-motivos">${MOTIVOS_PERDA.map((m, i) => `<label class="vd-motivo"><input type="radio" name="motivo" value="${m}" ${i === 0 ? "required" : ""}><span>${m}</span></label>`).join("")}</div></div>
          <div class="linha-flex" style="justify-content:flex-end"><button type="button" class="btn btn-sec" data-acao="vd-perda-cancelar">Cancelar</button><button type="submit" class="btn btn-perigo">Marcar como perdido</button></div>
        </form>
      </div>`;
  }

  S.vd = { carregado: false, carregando: false, funil: null, status: "em_andamento", resp: "todos", busca: "", perder: null, porColuna: {}, negocios: [], funis: [], etapas: [], produtoPorId: new Map(), porFicha: new Map(), etapaPorId: new Map() };
  const mapNeg = (n) => ({ id: n.id, ficha: n.ficha_id, dono: n.usuario_id, titulo: n.titulo, funil: n.funil_id, etapa: n.etapa_id, etapaAnterior: n.etapa_anterior_id, desde: n.etapa_desde || n.atualizado_em, status: n.status, valor: n.valor, motivo: n.motivo_perda,
    responsavel: n.responsavel_agendor || nomePessoa(n.usuario_id) || "", empresa: n.fichas?.nome || n.titulo || "", cidade: n.fichas?.cidade || "", uf: n.fichas?.uf || "", produtos: (n.negocio_produtos || []).map((p) => p.produto_id) });
  const COLS_NEG = "id,ficha_id,usuario_id,titulo,funil_id,etapa_id,etapa_anterior_id,etapa_desde,status,valor,motivo_perda,responsavel_agendor,atualizado_em,fichas(nome,cidade,uf),negocio_produtos(produto_id)";
  const dados = (r) => { if (r.error) throw r.error; return r.data || []; };
  async function carregarVendas() {
    const V = S.vd; if (V.carregando || !S.user) return; V.carregando = true;
    const pessoasP = (S.perfilP || Promise.resolve()).then(garantirPessoas);
    try {
      const [funis, etapas, produtos, negs] = await Promise.all([
        sb.from("funis").select("id,nome,sigla,ordem").eq("ativo", true).order("ordem").then(dados),
        sb.from("etapas").select("id,funil_id,nome,ordem,dias_alerta,resultado").order("funil_id").order("ordem").then(dados),
        sb.from("produtos").select("id,nome").then(dados),
        tudo(() => sb.from("negocios").select(COLS_NEG).order("id"), "negocios"),
      ]);
      await pessoasP;
      V.funis = funis; V.etapas = etapas.map((e) => ({ id: e.id, funil: e.funil_id, nome: e.nome, ordem: e.ordem, alerta: e.dias_alerta, resultado: e.resultado }));
      V.produtoPorId = new Map(produtos.map((p) => [p.id, p]));
      V.negocios = negs.map(mapNeg);
      if (V.funil == null) V.funil = (funis.find((f) => f.sigla === "SCC") || funis[0])?.id;
      derivarVendas(); V.carregado = true;
    } catch (e) { console.error(e); toast("Não deu para carregar os negócios. Tente de novo."); }
    finally { V.carregando = false; aplicarFunilDaRota(); renderDados(); }
  }
  function derivarVendas() {
    const V = S.vd; S.dv = (S.dv || 0) + 1;
    for (const n of V.negocios) {
      n.t = Date.parse(n.desde) || 0;
      n.busca = norm([n.empresa, n.titulo, n.cidade, n.responsavel, ...(n.produtos || []).map((p) => V.produtoPorId.get(p)?.nome)].join(" "));
    }
    V.resps = [...new Set(V.negocios.map((n) => n.responsavel).filter(Boolean))].sort(COLL.compare);
    V.etapaPorId = new Map(V.etapas.map((e) => [e.id, e]));
    V.scc = V.funis.find((f) => f.sigla === "SCC")?.id;
    V.porFicha = new Map();
    // o negócio do funil SCC de cada ficha: o em andamento mais recente; se não houver, o último fechado
    const peso = (n) => (n.status === "em_andamento" ? "1" : "0") + (n.desde || "");
    for (const n of V.negocios) if (n.funil === V.scc) { const a = V.porFicha.get(n.ficha); if (!a || peso(n) > peso(a)) V.porFicha.set(n.ficha, n); }
  }
  async function recarregarNegociosDaFicha(fichaId) {
    if (!S.vd.carregado) return;
    const { data, error } = await sb.from("negocios").select(COLS_NEG).eq("ficha_id", fichaId);
    if (error) return;
    S.vd.negocios = S.vd.negocios.filter((n) => n.ficha !== fichaId).concat((data || []).map(mapNeg)); derivarVendas();
  }
  const etapaSCC = (f) => { const n = S.vd.porFicha.get(f.id); return n ? S.vd.etapaPorId.get(n.etapa) : null; };
  function etapaDaFicha(f) {
    const n = S.vd.porFicha.get(f.id), e = n && S.vd.etapaPorId.get(n.etapa);
    if (!e) return { nome: FUNIL_NOME[f.funil] || "Mapeamento", cor: FUNIL_COR[f.funil] || "s-neutro", ordem: null };
    const cor = n.status === "ganho" || e.resultado === "ganho" ? "s-conf" : n.status === "perdido" || e.resultado === "perdido" ? "s-errado" : e.ordem >= 6 ? "s-roxo" : e.ordem >= 3 ? "s-ident" : "s-neutro";
    return { nome: n.status === "perdido" && e.resultado !== "perdido" ? `${e.nome} · perdido` : e.nome, cor, ordem: e.ordem, negocio: n };
  }
  const agoraISO = () => new Date().toISOString();
  // depois de mudar um negócio: em Vendas troca só o quadro; com a ficha aberta, só o painel dela
  function redesenharNegocios() {
    if (S.view === "vendas" && !S.lg.sel) return atualizarVendas();
    render();
  }
  async function gravarNegocio(n, mud, local, aviso) {
    const antes = { ...n }; Object.assign(n, local); derivarVendas(); redesenharNegocios();
    const { error } = await sb.from("negocios").update(mud).eq("id", n.id);
    if (error) { console.error(error); Object.assign(n, antes); derivarVendas(); toast("Não foi possível salvar. Tente de novo."); redesenharNegocios(); return false; }
    if (aviso) toast(aviso); return true;
  }
  async function moverNegocio(id, etapaId) {
    const V = S.vd, n = V.negocios.find((x) => x.id === id), e = V.etapaPorId.get(etapaId);
    if (!n || !e || n.etapa === etapaId || n.dono !== S.user.id) return;
    const agora = agoraISO();
    if (!(await gravarNegocio(n, { etapa_id: etapaId, etapa_desde: agora }, { etapa: etapaId, desde: agora }, `${n.empresa} foi para ${e.nome}.`))) return;
    if (norm(e.nome) === "follow-up semestral") retornoSemestral(n.ficha);
  }
  async function retornoSemestral(fichaId) {
    const f = S.lg.fichaPorId?.get(fichaId) || S.ag.fichas.find((x) => x.id === fichaId);
    if (f?.retorno_em && diaDe(f.retorno_em) > hojeISO()) return;
    const d = isoData(hojeISO()); d.setUTCMonth(d.getUTCMonth() + 6); let dia = d.toISOString().slice(0, 10);
    while ([0, 6].includes(isoData(dia).getUTCDay())) dia = somaDias(dia, 1);
    const mud = { retorno_em: tsSP(dia, "09:00"), retorno_nota: f?.retorno_nota || "Follow-up semestral" };
    const { error } = await sb.from("fichas").update(mud).eq("id", fichaId);
    if (error) return;
    if (f) Object.assign(f, mud); S.dv++;
    toast(`Retorno marcado para ${ddmmaaaa(dia)} na Agenda.`); carregarAgenda();
  }
  async function ganharNegocio(id) {
    const V = S.vd, n = V.negocios.find((x) => x.id === id); if (!n) return;
    const g = V.etapas.find((e) => e.funil === n.funil && e.resultado === "ganho"), agora = agoraISO();
    await gravarNegocio(n, { status: "ganho", etapa_anterior_id: n.etapa, etapa_id: g ? g.id : n.etapa, etapa_desde: agora, conclusao_em: hojeISO(), motivo_perda: null },
      { status: "ganho", etapaAnterior: n.etapa, etapa: g ? g.id : n.etapa, desde: agora, motivo: null }, `${n.empresa}: negócio ganho${g ? `, foi para ${g.nome}` : ""}. Parabéns!`);
  }
  async function perderNegocio(id, motivo) {
    const n = S.vd.negocios.find((x) => x.id === id); if (!n) return;
    await gravarNegocio(n, { status: "perdido", motivo_perda: motivo, conclusao_em: hojeISO() }, { status: "perdido", motivo }, `${n.empresa}: negócio perdido (${motivo}).`);
  }
  async function reabrirNegocio(id) {
    const n = S.vd.negocios.find((x) => x.id === id); if (!n) return;
    const volta = n.status === "ganho" && n.etapaAnterior ? n.etapaAnterior : n.etapa, agora = agoraISO();
    await gravarNegocio(n, { status: "em_andamento", etapa_id: volta, etapa_anterior_id: null, etapa_desde: agora, conclusao_em: null, motivo_perda: null },
      { status: "em_andamento", etapa: volta, etapaAnterior: null, desde: agora, motivo: null }, `${n.empresa} voltou para ${S.vd.etapaPorId.get(volta)?.nome || "em andamento"}.`);
  }
  // Mover a etapa pela ficha: move o negócio do funil SCC; se a ficha ainda não tem, cria
  async function moverEtapaFicha(fichaId, etapaId) {
    const V = S.vd, n = V.porFicha.get(fichaId);
    if (n) { if (n.status !== "em_andamento") { toast("Esse negócio está fechado. Reabra na aba Vendas para mudar a etapa."); render(); return; } return moverNegocio(n.id, etapaId); }
    const f = S.lg.fichaPorId.get(fichaId); if (!f || f.usuario_id !== S.user.id) return;
    const { data, error } = await sb.from("negocios").insert({ ficha_id: fichaId, usuario_id: S.user.id, titulo: f.nome.slice(0, 200), funil_id: V.scc, etapa_id: etapaId, etapa_desde: agoraISO(), status: "em_andamento", origem: "prospeccao", inicio_em: hojeISO() }).select(COLS_NEG).single();
    if (error) { console.error(error); toast("Não foi possível criar o negócio. Tente de novo."); return; }
    V.negocios.push(mapNeg(data)); derivarVendas(); render();
    const e = V.etapaPorId.get(etapaId); toast(`${f.nome} foi para ${e?.nome}.`);
    if (e && norm(e.nome) === "follow-up semestral") retornoSemestral(fichaId);
  }
  // depois de uma negativa: a ficha vai para a etapa que ela escolheu (Follow-up semestral ou Sem interesse)
  async function destinoNegativa(fichaId, dest) {
    const V = S.vd; if (!V.carregado) return;
    const alvo = V.etapas.find((e) => e.funil === V.scc && e.ordem === (dest === "follow" ? 4 : 5)); if (!alvo) return;
    const n = V.porFicha.get(fichaId);
    if (n && n.etapa === alvo.id && n.status === "em_andamento") return;
    await moverEtapaFicha(fichaId, alvo.id);
  }
  function seletorEtapa(f, cls, id) {
    const V = S.vd; if (!V.carregado) return "";
    const n = V.porFicha.get(f.id), etapas = V.etapas.filter((e) => e.funil === V.scc);
    return `<select ${id ? `id="${id}"` : ""} class="${cls} sel-etapa" data-id="${f.id}" ${n && n.status !== "em_andamento" ? "disabled" : ""}>${n ? "" : '<option value="" selected>Sem negócio no funil SCC</option>'}${etapas.map((e) => `<option value="${e.id}" ${n?.etapa === e.id ? "selected" : ""}>${esc(e.nome)}</option>`).join("")}</select>`;
  }
  const ICONE_RELOGIO = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  /* ---- Início: saudação, o dia e o funil, sem excesso de informação */
  const FRASES = {
    manha: [
      "O café tá pronto e as administradoras de {cidade} também. Vamos prospectar?",
      "Dia novo, lista nova. Quem vai ser a primeira demo da semana?",
      "Toda demonstração começa com um \"alô\". Bora pro primeiro?",
      "Bom dia para quem vai encontrar a próxima administradora que fecha com a PRG.",
      "{retornos}",
      "Manhã é a melhor hora para pegar o responsável no escritório. Partiu?",
    ],
    tarde: [
      "Metade do dia feita. A próxima ligação pode ser a próxima demonstração.",
      "{retornos}",
      "Tarde boa para ligar: o pessoal já voltou do almoço. Vamos?",
      "{contatos}",
      "Cada \"não atende\" de hoje vira um retorno marcado amanhã. Segue o jogo.",
      "Uma ligação de cada vez. A próxima pode ser a que fecha.",
    ],
    noite: [
      "Dia encerrado. Bora deixar os retornos de amanhã marcados e descansar?",
      "{contatos}",
      "Hora de fechar o dia. O relatório já está prontinho para o Matheus.",
      "Amanhã tem mais administradora esperando sua ligação. Descansa!",
    ],
  };
  function fraseDoDia(periodo, ctx) {
    const lista = FRASES[periodo], hj = hojeISO();
    const dia = Math.round((isoData(hj) - isoData(hj.slice(0, 4) + "-01-01")) / 864e5);
    for (let i = 0; i < lista.length; i++) {
      let f = lista[(dia + i) % lista.length];
      if (f === "{retornos}") { if (!ctx.retornos) continue; f = `Você tem ${ctx.retornos} ${ctx.retornos === 1 ? "retorno marcado" : "retornos marcados"} para hoje. Bora fazer acontecer?`; }
      if (f === "{contatos}") { if (!ctx.contatos) continue; f = periodo === "noite" ? `Hoje foram ${ctx.contatos} ${ctx.contatos === 1 ? "contato" : "contatos"}. Amanhã tem mais.` : `Já são ${ctx.contatos} ${ctx.contatos === 1 ? "contato" : "contatos"} hoje. Mais um?`; }
      if (f.includes("{cidade}")) { if (!ctx.cidade) continue; f = f.replace("{cidade}", ctx.cidade); }
      return f;
    }
    return lista[0].replace("{cidade}", "toda parte");
  }
  // o Início só aparece quando fichas, registros, agenda e negócios chegaram (e a lista da cidade, ou 2,5 s)
  S.inicio = { t0: 0, desenhado: false, timer: null };
  function inicioPronto() {
    const L = S.lg;
    if (!(S.perfil && L.carregado && !L.dono && S.ag.carregado && S.vd.carregado)) return false;
    if (!S.cidade || S.rowsProntas) return true;
    const resta = 2500 - (performance.now() - S.inicio.t0);
    if (resta <= 0) return true;
    clearTimeout(S.inicio.timer); S.inicio.timer = setTimeout(tentarInicio, resta);
    return false;
  }
  function tentarInicio() {
    if (S.view !== "inicio" || S.inicio.desenhado || !S.user || !S.perfil?.aprovado || !app.querySelector(".in-esqueleto")) return;
    if (inicioPronto()) { S.inicio.doEsqueleto = true; render(); S.inicio.doEsqueleto = false; }
  }
  function esqueletoInicio() {
    const barra = (w, h, extra = "") => `<i class="esq-barra" style="width:${w};height:${h}px;${extra}"></i>`;
    const cartao = () => `<section class="in-cartao in-esq-cartao" aria-hidden="true">${barra("55%", 18)}<div class="in-esq-linha">${barra("30%", 56)}${barra("30%", 56)}${barra("30%", 56)}</div>${barra("100%", 44)}${barra("100%", 44)}${barra("70%", 14)}</section>`;
    return `<div class="in-esqueleto" role="status" aria-label="Carregando a página inicial"><section class="in-hero"><div class="in-grade" aria-hidden="true"></div>
      <div class="in-hero-dentro"><div class="pilha in-esq-ola" aria-hidden="true">${barra("190px", 14, "opacity:.5")}${barra("min(420px,70%)", 52)}${barra("min(520px,80%)", 18, "opacity:.6")}</div></div></section>
      <div class="in-cartoes">${cartao()}${cartao()}${cartao()}</div></div>`;
  }
  function telaInicio() {
    if (ehVendedor()) return telaInicioVendedor();
    if (ehPos()) return telaInicioPos();
    if (ehGestor()) return telaInicioGestor();
    if (!S.inicio.desenhado && !inicioPronto()) {
      if (!S.lg.carregado && !S.lg.carregando) carregarLig();
      if (!S.vd.carregado && !S.vd.carregando) carregarVendas();
      return esqueletoInicio();
    }
    S.inicio.desenhado = true;
    const L = S.lg, A = S.ag, hj = hojeISO(), agora = new Date();
    const hora = +agora.toLocaleString("en-US", { timeZone: TZ, hour: "numeric", hour12: false }) % 24;
    const periodo = hora < 12 ? "manha" : hora < 18 ? "tarde" : "noite";
    const saud = { manha: "Bom dia", tarde: "Boa tarde", noite: "Boa noite" }[periodo];
    const nome = String(S.perfil?.nome || "").trim().split(/\s+/)[0] || "";
    const pronto = L.carregado && !L.dono;
    if (L.dono && L.dono !== S.user.id) { L.dono = null; L.carregado = false; }
    if (!L.carregado && !L.carregando) carregarLig();
    const m = pronto ? metricas(hj, hj) : null;
    const its = A.carregado ? itensAgenda() : [];
    const atr = its.filter((i) => i.tipo === "retorno" && i.dia < hj && !ehAntigo(i)), hojeRet = its.filter((i) => i.tipo === "retorno" && i.dia === hj), hojeDemo = its.filter((i) => i.tipo === "demo" && i.dia === hj);
    const nAntigos = its.filter(ehAntigo).length;
    const frase = fraseDoDia(periodo, { cidade: S.cidade || "", retornos: hojeRet.length, contatos: m?.ligacoes || 0 });
    const dataTxt = `${DIAS[isoData(hj).getUTCDay()]}, ${+hj.slice(8)} de ${MESES[+hj.slice(5, 7) - 1]}`;
    const aLigar = S.cidade && S.rows.length && pronto ? filtrados(S.rows).filter((r) => !fichaDoCnpj(r.cnpj)).length : null;
    const lista = [...atr, ...hojeRet, ...hojeDemo].sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? -1 : 1)).slice(0, 4);
    const proximos = lista.length ? lista : its.filter((i) => i.dia > hj).slice(0, 3);
    const itemAg = (i) => { const a = i.tipo === "retorno" && i.dia < hj; return `<button type="button" class="in-ag ${a ? "in-ag-atr" : i.tipo === "demo" ? "in-ag-demo" : ""}" data-acao="ag-abrir" data-id="${i.f.id}"><b class="num">${a || i.dia !== hj ? ddmm(i.dia) : i.hora}</b><span class="pilha" style="gap:0;min-width:0"><b class="t13 corta1">${esc(i.f.nome)}</b><span class="t12 fraco corta1">${i.tipo === "demo" ? `Demonstração ${i.f.demo_formato === "presencial" ? "presencial" : "virtual"}` : esc(i.f.retorno_nota || "Ligar de novo")}</span></span></button>`; };
    // ligações por hora (8h às 19h)
    const horas = []; for (let h = 8; h <= 19; h++) horas.push([h, 0]);
    if (m) for (const r of m.lig) { const hh = +localSP(r.criado_em).slice(11, 13); const x = horas.find((y) => y[0] === hh); if (x && localSP(r.criado_em).slice(0, 10) === hj) x[1]++; }
    const maxH = Math.max(1, ...horas.map((x) => x[1])), horaAgora = hora;
    const minhas = pronto ? L.fichas.filter((f) => f.usuario_id === S.user.id) : [];
    if (!S.vd.carregado && !S.vd.carregando) carregarVendas();
    const meus = S.vd.negocios.filter((n) => n.dono === S.user.id && n.funil === S.vd.scc);
    const porEtapa = S.vd.etapas.filter((e) => e.funil === S.vd.scc && (e.resultado === "aberta" || e.resultado === "ganho")).map((e) => [e.ordem, e.nome, meus.filter((n) => n.etapa === e.id && (e.resultado === "ganho" ? n.status === "ganho" : n.status === "em_andamento")).length]).filter((x) => x[2] || [1, 3, 6, 12].includes(x[0]));
    const maxE = Math.max(1, ...porEtapa.map((x) => x[2]));
    const corE = { mapeamento: "#9AAAC6", indisponivel: "#9AAAC6", contato: "#2C63DB", follow_semestral: "#FDB601", sem_interesse: "#E3B4AE", demonstracao: "#5B2A86", contrato: "#1E7A46" };
    const Ac = pronto ? acumulado(hj) : null;
    const ind = (v, l, cls) => `<span class="in-num ${cls}"><b class="num">${v}</b><span>${l}</span></span>`;
    return `<section class="in-hero ${S.mesmaTela ? "ja-visto" : ""} ${S.inicio.doEsqueleto ? "de-esq" : ""}"><div class="in-grade" aria-hidden="true"></div><div class="in-aro" aria-hidden="true"></div><div class="in-aro2" aria-hidden="true"></div>
      <div class="in-hero-dentro">
        <div class="pilha in-ola" data-pedaco="ola"><span class="in-data">${esc(dataTxt)}</span><h1>${saud}${nome ? `, ${esc(nome)}` : ""}.</h1><p>${esc(frase)}</p></div>
        <div class="pilha in-cta" data-pedaco="cta">
          ${S.cidade ? `<button type="button" class="in-btn" data-acao="in-continuar">Continuar em ${esc(S.cidade)}/${esc(S.uf)} <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
            <span class="in-cta-sub">${aLigar != null ? `${fmtN(aLigar)} ${aLigar === 1 ? "empresa ainda não contatada" : "empresas ainda não contatadas"}` : "abre a próxima empresa da lista"}</span>
            <button type="button" class="in-btn2" data-acao="ir" data-view="mapeamento">Escolher outra cidade</button>`
          : `<button type="button" class="in-btn" data-acao="ir" data-view="mapeamento">Começar a prospectar <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`}
        </div>
      </div></section>
    <div class="in-cartoes ${S.mesmaTela ? "ja-visto" : ""} ${S.inicio.doEsqueleto ? "de-esq" : ""}">
      ${cartaoConcorrenciaInicio()}
      <section class="in-cartao" data-pedaco="agenda"><div class="in-cab"><h2>Sua agenda de hoje</h2><button type="button" class="in-link" data-acao="ir" data-view="agenda">Ver agenda →</button></div>
        <div class="in-nums">${ind(hojeRet.length, hojeRet.length === 1 ? "retorno" : "retornos", "in-azul")}${ind(atr.length, atr.length === 1 ? "atrasado" : "atrasados", "in-verm")}${ind(hojeDemo.length, hojeDemo.length === 1 ? "demo" : "demos", "in-roxo")}</div>
        ${proximos.length ? `${lista.length ? "" : '<span class="t12 fraco">Nada para hoje. Os próximos:</span>'}<div class="pilha" style="gap:8px">${proximos.map(itemAg).join("")}</div>` : '<span class="t13 fraco">Nenhum retorno marcado. Quando marcar "Ligar de novo" numa ficha, ele aparece aqui.</span>'}
        ${nAntigos ? `<button type="button" class="in-antigos" data-acao="agn-antigos">+ ${fmtN(nAntigos)} ${nAntigos === 1 ? "retorno antigo" : "retornos antigos"} para revisar</button>` : ""}
      </section>
      <section class="in-cartao" data-pedaco="dia"><div class="in-cab"><h2>Seu dia até agora</h2><button type="button" class="in-link" data-acao="lg-rel-dia">Relatório do dia →</button></div>
        ${m ? `<div class="in-grande"><b class="num">${fmtN(m.ligacoes)}</b><span>${m.ligacoes === 1 ? "contato" : "contatos"}${m.pessoas ? ` com ${fmtN(m.pessoas)} ${m.pessoas === 1 ? "administradora" : "administradoras"}` : " hoje"}</span></div>
        <div class="in-mini">${[["Contatos novos", m.primeira_ligacao], ["Follow-ups", m.follow_up], ["Sem contato", m.sem_contato], ["Demos agendadas", m.demo_agendada]].map(([l, v]) => `<span><span class="fraco">${l}</span><b class="num">${fmtN(v)}</b></span>`).join("")}</div>
        <div class="pilha" style="gap:6px"><span class="t12 fraco">Contatos por hora</span><div class="in-barras" aria-hidden="true">${horas.map(([h, v]) => `<i style="height:${v ? Math.max(10, Math.round((v / maxH) * 100)) : 6}%" class="${h === horaAgora ? "agora" : v ? "tem" : ""}" title="${h}h: ${v}"></i>`).join("")}</div><span class="in-eixo"><span>8h</span><span>12h</span><span>16h</span><span>19h</span></span></div>`
        : '<span class="t13 fraco">Carregando…</span>'}
      </section>
      <section class="in-cartao" data-pedaco="adms"><div class="in-cab"><h2>Suas administradoras</h2><button type="button" class="in-link" data-acao="ir" data-view="vendas">Ver funil →</button></div>
        ${pronto ? `<div class="pilha" style="gap:9px">${porEtapa.map(([k, l, v]) => `<span class="in-etapa"><span class="fraco">${l}</span><span class="in-trilho"><i style="width:${v ? Math.max(3, Math.round((v / maxE) * 100)) : 0}%;background:${corE[k]}"></i></span><b class="num">${fmtN(v)}</b></span>`).join("")}</div>
        <div class="in-acum"><b>${fmtN(Ac.demos.length)} ${Ac.demos.length === 1 ? "demonstração" : "demonstrações"}</b> e <b>${fmtN(Ac.contratos.length)} ${Ac.contratos.length === 1 ? "contrato" : "contratos"}</b> no acumulado. ${periodo === "noite" ? "Amanhã tem mais." : "Falta pouco para a próxima."}</div>` : '<span class="t13 fraco">Carregando…</span>'}
      </section>
    </div>`;
  }

  function campoFicha(k, label, f, ro) {
    const v = f?.[k] ?? "", dis = ro ? "disabled" : "";
    if (k === "uf") return `<div class="campo"><label for="fx-uf">${label}</label><select id="fx-uf" name="uf" class="input" ${dis}><option value=""></option>${UFS.map(([u]) => `<option ${v === u ? "selected" : ""}>${u}</option>`).join("")}</select></div>`;
    if (k === "sistema") {
      const atual = v ? nomeSistema(v) : "", lista = sistemasConhecidos();
      return `<div class="campo"><label for="fx-sistema">${label}</label><select id="fx-sistema" name="sistema" class="input" ${dis}><option value="">Não sei ainda</option>${lista.map((n) => `<option value="${esc(n)}" ${n === atual ? "selected" : ""}>${esc(n === NOSSO ? "SCC Online (PRG) · já é cliente" : n)}</option>`).join("")}${atual && !lista.includes(atual) ? `<option selected>${esc(atual)}</option>` : ""}<option value="__outro">Outro sistema…</option></select>
        <input name="sistema_outro" class="input" maxlength="80" placeholder="Nome do sistema" hidden style="margin-top:6px"></div>`;
    }
    const tipo = k.startsWith("qtd_") ? 'type="number" min="0"' : k === "email" ? 'type="email"' : "";
    return `<div class="campo ${["nome", "telefones", "melhor_horario"].includes(k) ? "campo-largo" : ""}"><label for="fx-${k}">${label}</label><input id="fx-${k}" name="${k}" class="input" ${tipo} value="${esc(v)}" ${k === "nome" ? "required maxlength=\"200\"" : ""} ${dis}></div>`;
  }
  // no cadastro os campos vêm agrupados por assunto, na ordem em que a conversa costuma acontecer
  const GRUPOS_CADASTRO = [
    ["A administradora", ["nome", "cnpj", "sistema", "cidade", "uf", "qtd_condominios", "qtd_unidades", "horario_funcionamento"]],
    ["Quem atende", ["atendente", "melhor_horario"]],
    ["Como falar", ["telefones", "whatsapp", "email"]],
  ];
  /* ---- Pessoas da administradora (responsáveis, sócios, donos): várias por ficha, guardadas na tabela contatos.
     A marcada como principal vira fichas.responsavel / numero_responsavel (é a que aparece nos resumos, na agenda e nos avisos). */
  const PAPEIS = ["Dono (sócio-administrador)", "Sócio", "Responsável", "Gerente", "Síndico", "Financeiro", "Administrativo"];
  // nomes antigos que querem dizer o mesmo que "Dono (sócio-administrador)"
  const ehDono = (v) => /^(dono|proprietari[oa]|socio[- ]administrador(a)?|dono \(socio-administrador\))$/.test(norm(v || "").trim());
  // papel: lista fechada que mostra sempre todas as opções; "Outro…" vira um campo para escrever
  function campoPapel(v) {
    v = String(v || ""); if (ehDono(v)) v = "Dono (sócio-administrador)";
    const opts = (v && !PAPEIS.some((x) => norm(x) === norm(v)) ? [v, ...PAPEIS] : PAPEIS);
    return `<select name="ps_cargo" class="input" aria-label="Papel"><option value="">Escolha…</option>${opts.map((x) => `<option ${norm(x) === norm(v) ? "selected" : ""}>${esc(x)}</option>`).join("")}<option value="__outro">Outro…</option></select>`;
  }
  const MINUSC = new Set(["de", "da", "do", "das", "dos", "e"]);
  const nomeBonito = (n) => String(n || "").toLowerCase().split(/\s+/).filter(Boolean).map((w, i) => (i && MINUSC.has(w) ? w : w[0].toUpperCase() + w.slice(1))).join(" ");
  let psSeq = 0;
  function pessoasDaFicha(f) {
    const reg = f?.id ? garantirFx(f.id) : null;
    const lista = (reg?.contatos || []).map((c) => ({ id: c.id, nome: c.nome || "", cargo: c.cargo || "", tel: c.whatsapp || c.celular || c.telefone || "", campo: c.whatsapp ? "whatsapp" : c.celular ? "celular" : c.telefone ? "telefone" : "", email: c.email || "" }));
    // o responsável do cadastro antigo (um só) entra como a primeira pessoa
    if (f?.responsavel && !lista.some((x) => norm(x.nome) === norm(f.responsavel))) lista.unshift({ id: "", nome: f.responsavel, cargo: "Responsável", tel: f.numero_responsavel || "", campo: "", email: "" });
    const iPrin = f?.responsavel ? lista.findIndex((x) => norm(x.nome) === norm(f.responsavel)) : -1;
    return { lista, iPrin, carregando: reg?.estado === "carregando" };
  }
  function linhaPessoa(x, principal) {
    const k = "p" + ++psSeq;
    return `<div class="ps-linha" data-k="${k}">
      <input type="hidden" name="ps_id" value="${esc(x.id || "")}"><input type="hidden" name="ps_campo" value="${esc(x.campo || "")}">
      <label class="ps-prin" title="Contato principal"><input type="radio" name="ps_principal" value="${k}" ${principal ? "checked" : ""}><span class="ps-estrela" aria-hidden="true">★</span><span class="sr-only">Principal</span></label>
      <input name="ps_nome" class="input" maxlength="120" value="${esc(x.nome || "")}" placeholder="Nome" aria-label="Nome">
      ${campoPapel(x.cargo)}
      <input name="ps_tel" class="input" inputmode="tel" maxlength="40" value="${esc(x.tel || "")}" placeholder="(00) 00000-0000" aria-label="Telefone ou WhatsApp">
      <input name="ps_email" class="input" type="email" maxlength="120" value="${esc(x.email || "")}" placeholder="nome@empresa.com.br" aria-label="E-mail">
      <button type="button" class="ps-tirar" data-acao="lg-ps-tirar" aria-label="Tirar ${esc(x.nome || "esta pessoa")} da lista" title="Tirar da lista">✕</button>
    </div>`;
  }
  function sugestoesSocios(basico, nomes) {
    if (!basico) return "";
    if (!S.socios.has(basico)) { carregarSocios([basico]).then(() => { const el = document.querySelector(`.ps-bloco[data-basico="${basico}"] .ps-sug`); if (el) el.innerHTML = sugestoesSocios(basico, nomesNaLista(el.closest(".ps-bloco"))); }); return ""; }
    const ja = new Set(nomes.map(norm));
    const soc = (S.socios.get(basico) || []).filter((x) => x.nome && !ja.has(norm(nomeBonito(x.nome))));
    return soc.length ? `<span class="t12 fraco">Sócios na Receita:</span>${soc.map((x) => `<button type="button" class="ps-chip" data-acao="lg-ps-sug" data-nome="${esc(nomeBonito(x.nome))}" data-cargo="${/s[oó]cio-admin/i.test(x.qualificacao || "") ? "Dono (sócio-administrador)" : "Sócio"}">+ ${esc(nomeBonito(x.nome))}${x.qualificacao ? ` <span>· ${esc(x.qualificacao)}</span>` : ""}</button>`).join("")}` : "";
  }
  const nomesNaLista = (bloco) => [...(bloco?.querySelectorAll('[name="ps_nome"]') || [])].map((i) => i.value.trim()).filter(Boolean);
  function blocoPessoas(f, op) {
    const P = pessoasDaFicha(f), basico = String(f?.cnpj || op?.cnpj || "").replace(/\D/g, "").slice(0, 8);
    const linhas = P.lista.length ? P.lista.map((x, i) => linhaPessoa(x, i === P.iPrin)).join("") : linhaPessoa({}, true);
    return `<div class="ps-bloco" data-ficha="${esc(f?.id || "")}" data-basico="${esc(basico)}" ${P.carregando ? 'data-carregando="1"' : ""}>
      <div class="ps-cab"><b>Responsáveis, sócios e donos</b><span class="t12 fraco">A pessoa com <span class="ps-estrela-txt">★</span> é a principal: aparece como responsável na ficha, na agenda e nos avisos.</span></div>
      <div class="ps-tit" aria-hidden="true"><span></span><span>Nome</span><span>Papel</span><span>Telefone / WhatsApp</span><span>E-mail</span><span></span></div>
      <div class="ps-lista">${linhas}</div>
      ${P.carregando ? '<span class="t12 fraco ps-carregando">Buscando as pessoas já salvas…</span>' : ""}
      <div class="ps-acoes"><button type="button" class="mini ps-add" data-acao="lg-ps-add">+ Adicionar pessoa</button><span class="ps-sug">${sugestoesSocios(basico, P.lista.map((x) => x.nome))}</span></div>
      <div class="ps-removidos" hidden></div>
    </div>`;
  }
  // as pessoas salvas chegaram depois de o cadastro abrir: redesenha a lista, se ninguém mexeu nela ainda
  // donos e sócios da ficha (contatos com papel de dono ou sócio), para o cartão Dados
  // responsáveis e donos da ficha: o responsável principal (★) primeiro, depois quem tem papel de dono, sócio, responsável,
  // administrador, diretor ou presidente nos contatos. Nome completo (o da Receita costuma trazer o nome da administradora).
  function donosHtml(fichaId) {
    const f = S.lg.fichaPorId?.get(fichaId), reg = fichaId ? garantirFx(fichaId) : null;
    const mesmo = (a, b) => { const x = norm(a || "").split(/\s+/).filter(Boolean), y = norm(b || "").split(/\s+/).filter(Boolean); return x.length && y.length && (x.join(" ") === y.join(" ") || (x[0] === y[0] && x[x.length - 1] === y[y.length - 1])); };
    const ds = (reg?.contatos || []).filter((c) => ehDono(c.cargo) || /s[oó]cio|respons|administrador|diretor|presidente/i.test(c.cargo || ""));
    if (f?.responsavel && !ds.some((c) => mesmo(c.nome, f.responsavel))) ds.push({ nome: f.responsavel, cargo: "Responsável" });
    const prin = (c) => !!f?.responsavel && mesmo(c.nome, f.responsavel);
    ds.sort((a, b) => Number(prin(b)) - Number(prin(a)) || Number(ehDono(b.cargo)) - Number(ehDono(a.cargo)) || COLL.compare(a.nome, b.nome));
    return ds.map((c) => `<span class="fc-dono ${prin(c) ? "fc-dono-prin" : ""}" ${prin(c) ? 'title="Responsável principal"' : ""}>${prin(c) ? '<span class="fc-estrela" aria-label="principal">★</span>' : ""}${esc(c.nome)}<i>${esc(ehDono(c.cargo) ? "dono" : String(c.cargo || "").toLowerCase())}</i></span>`).join("");
  }
  function atualizarDonos(fichaId) { const el = document.getElementById(`fc-donos-${fichaId}`); if (!el) return; const h = donosHtml(fichaId); el.hidden = !h; const b = el.querySelector("b"); if (b) b.innerHTML = h; }
  function atualizarPessoas(fichaId) {
    const b = document.querySelector(`.ps-bloco[data-ficha="${fichaId}"]`); if (!b || b.dataset.mexeu) return;
    const f = S.lg.fichaPorId?.get(fichaId); if (f) b.outerHTML = blocoPessoas(f, {});
  }
  function lerPessoas(form) {
    const b = form.querySelector(".ps-bloco"); if (!b) return null;
    const pessoas = [...b.querySelectorAll(".ps-linha")].map((l) => {
      const v = (n) => String(l.querySelector(`[name="${n}"]`)?.value || "").trim();
      return { id: v("ps_id"), campo: v("ps_campo"), nome: v("ps_nome"), cargo: v("ps_cargo"), tel: v("ps_tel"), email: v("ps_email"), principal: !!l.querySelector('[name="ps_principal"]')?.checked, linha: l };
    }).filter((x) => x.nome || x.tel || x.email);
    return { pessoas, remover: [...b.querySelectorAll('[name="ps_remover"]')].map((i) => i.value), carregando: b.dataset.carregando === "1", mexeu: !!b.dataset.mexeu };
  }
  async function sincronizarPessoas(fichaId, P) {
    if (!P || P.carregando || !P.mexeu) return true; // só grava a lista quando a pessoa mexeu nela
    const reg = S.fx.cache.get(fichaId), atuais = new Map((reg?.contatos || []).map((c) => [c.id, c])), ops = [];
    for (const x of P.pessoas) {
      const campo = x.campo || (ehCelular(x.tel.replace(/\D/g, "")) ? "celular" : "telefone");
      const dados = { nome: x.nome, cargo: x.cargo || null, email: x.email || null, [campo]: x.tel || null };
      if (x.id) { const c = atuais.get(x.id); if (c && Object.keys(dados).every((k) => (c[k] ?? null) === dados[k])) continue; ops.push(sb.from("contatos").update(dados).eq("id", x.id)); }
      else ops.push(sb.from("contatos").insert({ ...dados, ficha_id: fichaId, usuario_id: S.user.id }));
    }
    for (const id of P.remover) ops.push(sb.from("contatos").delete().eq("id", id));
    if (!ops.length) return true;
    const res = await Promise.all(ops), erro = res.find((r) => r.error);
    S.fx.cache.delete(fichaId); garantirFx(fichaId);
    if (erro) { console.error(erro.error); toast("O cadastro foi salvo, mas não deu para salvar todas as pessoas. Tente de novo."); return false; }
    return true;
  }
  function camposAgrupados(f, op) {
    const rot = Object.fromEntries(CAMPOS);
    return GRUPOS_CADASTRO.map(([t, ks]) => `<div class="rg-grupo campo-largo"><span class="rg-grupo-t">${t}</span>${t === "Quem atende" ? blocoPessoas(f, op) : ""}<div class="rg-grupo-campos">${ks.map((k) => campoFicha(k, rot[k], f, false).replace('class="campo campo-largo"', `class="campo ${["nome", "telefones"].includes(k) ? "rg-duplo" : ""}"`)).join("")}</div></div>`).join("");
  }
  function camposDados(f, ro, agrupado, op) {
    return `<div class="lg-form">
      ${agrupado ? camposAgrupados(f, op) : CAMPOS.map(([k, l]) => campoFicha(k, l, f, ro)).join("")}
      <div class="campo campo-largo"><label for="fx-observacoes">Informações adicionais</label><textarea id="fx-observacoes" name="observacoes" class="input lg-texto" rows="2" maxlength="4000" placeholder="O que vale para a administradora toda (ex.: 2 unidades, uma em Maringá e outra em Cascavel)" ${ro ? "disabled" : ""}>${esc(f?.observacoes || "")}</textarea></div>
      <details class="lg-dados campo-largo"><summary>Demonstração e contrato</summary><div class="lg-form">
        <div class="campo"><label for="fx-demo">Demonstração (data e hora)</label><input id="fx-demo" name="demo_em" type="datetime-local" class="input" value="${esc(localSP(f?.demo_em))}" ${ro ? "disabled" : ""}></div>
        <div class="campo"><label for="fx-formato">Formato da demonstração</label><select id="fx-formato" name="demo_formato" class="input" ${ro ? "disabled" : ""}><option value="virtual">Virtual</option><option value="presencial" ${f?.demo_formato === "presencial" ? "selected" : ""}>Presencial</option></select></div>
        <div class="campo"><label for="fx-contrato">Contrato fechado em</label><input id="fx-contrato" name="contrato_em" type="date" class="input" value="${esc(f?.contrato_em || "")}" ${ro ? "disabled" : ""}></div>
        <label class="lg-check campo-largo"><input type="checkbox" name="contato_anterior" ${f?.contato_anterior ? "checked" : ""} ${ro ? "disabled" : ""}> <span>Já tinha contato com esta administradora antes do sistema <span class="fraco">(todos os contatos contam como follow-up)</span></span></label>
      </div></details>
      <datalist id="lg-sistemas">${SOFTWARES.map((s) => `<option value="${esc(s)}">`).join("")}<option value="Sem sistema"></datalist>
    </div>`;
  }
  // a ficha abre no cadastro enquanto ninguém atendeu de verdade; depois, direto no registro do contato
  const primeiraConversa = (f) => !f?.id || !(jaLigou(f) || (etapaSCC(f)?.ordem || 0) >= 3 || ["contato", "follow_semestral", "sem_interesse", "demonstracao", "contrato"].includes(f.funil));
  function passoDoForm(f, op) {
    const L = S.lg, chave = f?.id || op.cnpj || "novo";
    if (L.passo && L.passo.k === chave) return L.passo.v;
    return primeiraConversa(f) ? "dados" : "contato";
  }
  // retorno do follow-up semestral: daqui a 6 meses, em dia útil
  function diaSemestral() {
    const d = isoData(hojeISO()); d.setUTCMonth(d.getUTCMonth() + 6); let dia = d.toISOString().slice(0, 10);
    while ([0, 6].includes(isoData(dia).getUTCDay())) dia = somaDias(dia, 1);
    return dia;
  }
  function resumoCadastro(d) {
    const item = (l, v) => `<div class="rg-res-item"><span>${l}</span><b>${v ? esc(v) : '<i class="fraco">não informado</i>'}</b></div>`;
    return `<div class="rg-res-cab"><b>Cadastro</b><button type="button" class="mini" data-acao="lg-passo" data-v="dados">Editar cadastro</button></div>
      <div class="rg-res-grade">${item("Responsável", d.responsavel)}${item("Quem atendeu", d.atendente)}${item("Telefones", d.telefones)}${item("WhatsApp", d.whatsapp)}${item("E-mail", d.email)}${item("Melhor horário", d.melhor_horario)}${item("Sistema", d.sistema)}${item("Condomínios", d.qtd_condominios ? fmtN(+d.qtd_condominios) : "")}</div>`;
  }
  function ultimosContatos(f) {
    const regs = f?.id ? [...(S.lg.porFicha.get(f.id) || [])].reverse().slice(0, 4) : [];
    if (!regs.length) return `<div class="rg-ult"><b>Últimos contatos</b><span class="t12 fraco">Primeiro contato com esta administradora.</span></div>`;
    return `<div class="rg-ult"><b>Últimos contatos</b>${regs.map((r) => `<div class="rg-ult-item"><span class="t12 fraco num">${ddmmaaaa(r.data)}</span><span class="t13">${esc(rotuloReg(r))}</span>${r.texto ? `<span class="t12 fraco">${esc(r.texto.length > 120 ? r.texto.slice(0, 120) + "…" : r.texto)}</span>` : ""}</div>`).join("")}</div>`;
  }
  // Próximo contato: separado do registro do contato, com botão próprio (agendar não conta no relatório)
  const ICO_CAL = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  function blocoProximo(f) {
    const hj = hojeISO(), ret = f?.retorno_em ? localSP(f.retorno_em) : "", retDia = ret.slice(0, 10), atrasado = ret && retDia < hj, vence = ret && retDia <= hj;
    const marcado = ret
      ? `<div class="px-marcado ${atrasado ? "px-atrasado" : ""}"><span class="px-ico">${ICO_CAL}</span><span class="pilha" style="gap:1px;min-width:0"><span class="px-rot">${atrasado ? "Atrasado desde" : "Marcado para"}</span><b>${esc(quandoTxt(f.retorno_em).replace(" · ", " às "))}</b>${f.retorno_nota ? `<span class="px-nota">${esc(f.retorno_nota)}</span>` : ""}</span></div>`
      : `<div class="px-vazio">Nenhum retorno marcado.</div>`;
    return `<section class="px-caixa" id="rg-ligar" aria-labelledby="px-tit">
      <div class="px-cab"><span class="px-cab-ico">${ICO_CAL}</span><span class="pilha" style="gap:0"><b id="px-tit">Próximo contato</b><span class="t12 fraco">Quando ligar de novo. Não conta no relatório.</span></span></div>
      ${marcado}
      <div class="px-atalhos">${[["hoje", "Hoje"], [1, "Amanhã"], [2, "Em 2 dias"], [5, "1 semana"], [10, "2 semanas"]].map(([n, l]) => `<button type="button" class="mini" data-acao="lg-ret" data-d="${n}">${l}</button>`).join("")}</div>
      <div class="px-campos">
        <div class="campo"><label for="rt-data">Dia</label><input id="rt-data" name="retorno_data" type="date" class="input" value="${esc(retDia)}" min="${vence ? retDia : hj}"></div>
        <div class="campo"><label for="rt-hora">Hora</label><input id="rt-hora" name="retorno_hora" type="time" class="input" value="${esc(ret.slice(11, 16))}"></div>
        <div class="campo px-largo"><label for="rt-nota">Lembrete</label><input id="rt-nota" name="retorno_nota" class="input" maxlength="300" value="${esc(f?.retorno_nota || "")}" placeholder="Ex.: falar com a Isabeli"></div>
      </div>
      <span class="t12 fraco">${vence ? "Ao salvar um contato hoje, este retorno sai da agenda. Para manter um, marque outro dia." : "Sem hora, o aviso chega às 9h."}</span>
      <span class="t12 px-junto">Se marcar aqui, o retorno é salvo junto com o contato.</span>
      <div class="px-acoes"><button type="submit" name="modo" value="retorno" class="btn px-agendar">${ret ? "Remarcar retorno" : "Agendar retorno"}</button>${ret ? '<button type="submit" name="modo" value="tirar" class="px-tirar">Tirar retorno</button>' : ""}</div>
    </section>`;
  }
  const ABAS_REG = [["contato", "Registrar contato"], ["retorno", "Retorno"], ["demo", "Agendar demo"], ["envio", "Enviar apresentação"], ["dados", "Cadastro"]];
  function formLigacao(f, op = {}) {
    const L = S.lg, hj = hojeISO(), existe = !!f?.id;
    const ret = f?.retorno_em ? localSP(f.retorno_em) : "", retDia = ret.slice(0, 10), vence = ret && retDia <= hj;
    const abas = existe && !op.cnpj; // na ficha: cada coisa na sua aba, com o próprio Salvar
    const passo0 = passoDoForm(f, op), aba = abas ? (passo0 === "editar" ? "dados" : ABAS_REG.some(([k]) => k === passo0) ? passo0 : "contato") : "";
    const passo = abas ? (aba === "dados" ? "dados" : "contato") : passo0, editar = !abas && passo === "editar", noCadastro = passo !== "contato";
    const semestral = diaSemestral();
    return `<form class="pilha lg-lig" style="gap:16px" data-acao="lg-salvar" autocomplete="off" novalidate ${abas ? `data-aba="${aba}"` : ""} ${existe ? `data-ficha="${f.id}"` : ""} ${op.cnpj ? `data-origem="mapa" data-cnpj="${esc(op.cnpj)}"` : ""} data-chave="${esc(f?.id || op.cnpj || "novo")}">
      <input type="hidden" name="retorno_orig" value="${esc(ret)}">
      ${abas ? `<div class="rg-abas" role="tablist" aria-label="O que fazer">${ABAS_REG.map(([k, l]) => `<button type="button" class="rg-aba" data-acao="lg-passo" data-v="${k}" role="tab" aria-selected="${k === aba}">${l}</button>`).join("")}</div>` : editar ? "" : `<div class="rg-etapas" role="tablist" aria-label="Etapas">
        <button type="button" class="rg-etapa" data-acao="lg-passo" data-v="dados" role="tab" aria-selected="${noCadastro}"><i>1</i>Cadastro</button>
        <span class="rg-etapa-linha" aria-hidden="true"></span>
        <button type="button" class="rg-etapa" data-acao="lg-passo" data-v="contato" role="tab" aria-selected="${!noCadastro}"><i>2</i>Registrar contato</button>
      </div>`}

      <section class="rg-passo rg-cadastro" data-passo="dados" ${noCadastro ? "" : "hidden"}>
        <div class="rg-passo-cab"><b>${editar ? "Editar cadastro" : "Cadastro da administradora"}</b><span class="t12 fraco">${editar ? "Mude o que precisar e salve." : "Preencha enquanto conversa. Depois ele fica só para consulta."}</span></div>
        ${camposDados(f, false, true, op)}
        <div class="rg-rodape">${abas
          ? `<button type="submit" name="modo" value="dados" class="btn btn-primario">Salvar cadastro</button><span class="t12 fraco rg-rodape-nota">Salva só o cadastro. O que você escreveu nas outras abas continua lá.</span>`
          : editar
          ? `<button type="button" class="btn btn-sec" data-acao="lg-voltar-ficha">Cancelar</button><button type="submit" name="modo" value="dados" class="btn btn-primario">Salvar cadastro</button>`
          : `<button type="submit" name="modo" value="dados" class="btn btn-sec">${existe ? "Salvar só o cadastro" : op.cnpj ? "Só guardar a ficha" : "Só criar a ficha"}</button><button type="button" class="btn btn-primario" data-acao="lg-passo" data-v="contato">Registrar contato →</button>`}
          ${editar || abas ? "" : '<span class="t12 fraco rg-rodape-nota">O cadastro é salvo junto com o contato.</span>'}</div>
      </section>

      <section class="rg-passo rg-registro" data-passo="contato" ${noCadastro ? "hidden" : ""}>
        <div class="rg-grade">
          <div class="pilha rg-col-contato" style="gap:14px;min-width:0">
            <div class="caixa-cinza rg-caixa"><div class="px-cab rg-cab-contato"><span class="px-cab-ico"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></span><span class="pilha" style="gap:0"><b>Registrar contato</b><span class="t12 fraco">O que já aconteceu. Conta no relatório.</span></span></div>
              <div class="rg-linha2">
                <div class="campo"><label for="rg-data">Dia</label><input id="rg-data" name="data" type="date" class="input" value="${hj}" max="${hj}"></div>
                <div class="campo" style="min-width:0"><span class="rotulo">Contato feito por</span><div class="chips rg-canal">${Object.entries(CANAL).map(([k, l], i) => `<label class="chip-radio"><input type="radio" name="canal" value="${k}" ${i === 0 ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></div>
              </div>
              <fieldset class="rg-res"><legend class="rotulo">O que aconteceu</legend>
                <div class="rg-opcoes">${OPCOES.map(([k, l]) => `<label class="chip-radio rg-op" data-res="${k}"><input type="radio" name="res" value="${k}"><span><i class="rg-op-dot" aria-hidden="true"></i>${l}</span></label>`).join("")}</div>
                <label class="rg-so-anot"><input type="radio" name="res" value="anotacao"><span>Só anotação (não conta no relatório)</span></label></fieldset>
              <div id="rg-neg" class="rg-neg" hidden>
                <span class="rotulo">Para onde vai essa negativa?</span>
                <div class="rg-opcoes rg-opcoes2"><label class="chip-radio"><input type="radio" name="neg_destino" value="follow"><span>Follow-up semestral</span></label><label class="chip-radio"><input type="radio" name="neg_destino" value="sem"><span>Sem interesse</span></label></div>
                <div id="rg-neg-follow" class="linha-flex" style="align-items:flex-end;gap:12px" hidden><div class="campo" style="min-width:160px"><label for="rg-neg-data">Próximo contato</label><input id="rg-neg-data" name="neg_retorno" type="date" class="input" value="${semestral}" min="${hj}"></div><span class="t12 fraco" style="padding-bottom:10px">Daqui a 6 meses. Se quiser, mude a data.</span></div>
                <span id="rg-neg-sem" class="t12 fraco" hidden>Sai das listas de ligação e vai para a aba <b>Sem interesse</b>. Depois de 1 ano ela fica marcada como pronta para retomar, mas só volta quando você clicar em <b>Retomar contato</b>.</span>
              </div>
              <div id="rg-demo" class="linha-flex" hidden><div class="campo"><label for="rg-demo-em">Dia e hora da demonstração</label><input id="rg-demo-em" name="rg_demo_em" type="datetime-local" class="input" value="${esc(f?.demo_em ? localSP(f.demo_em) : "")}"></div><div class="campo"><label for="rg-formato">Formato</label><select id="rg-formato" name="rg_formato" class="input"><option value="virtual">Virtual</option><option value="presencial" ${f?.demo_formato === "presencial" ? "selected" : ""}>Presencial</option></select></div><div class="campo" id="rg-apres-c" hidden><label for="rg-apres">Quem apresentou</label><select id="rg-apres" name="rg_apresentador" class="input"><option value="Leonardo">Leonardo</option><option value="Matheus">Matheus (cobrindo férias)</option></select></div></div>
              <div id="rg-painel" class="rg-painel" hidden></div>
              <div class="campo"><label for="rg-texto">Anotação</label><textarea id="rg-texto" name="texto" class="input lg-texto" rows="3" placeholder="Com quem falou, o que disse, próximo passo…"></textarea></div>
              <div class="rg-envio" id="rg-envio"><span class="rotulo">Enviei a apresentação por</span>
              <div class="linha-flex" style="gap:8px">${Object.entries(ENVIO).map(([k, l]) => `<label class="chip-radio chip-check"><input type="checkbox" name="envio" value="${k}"><span>${k === "email" ? "E-mail" : l}</span></label>`).join("")}
                <span class="linha-flex" style="gap:6px;margin-left:auto"><button type="button" class="mini mini-ok" data-acao="lg-abrir-wpp">Abrir WhatsApp</button><button type="button" class="mini" data-acao="lg-abrir-email">Abrir e-mail</button></span></div></div>
              ${op.cnpj ? `<label class="lg-check"><input type="checkbox" name="proxima" ${L.proxima !== false ? "checked" : ""}> <span>Depois de salvar, abrir a próxima da lista</span></label>` : ""}
              <div class="linha-flex rg-salvar">${abas ? `<button type="submit" name="modo" value="ligacao" data-depois="retorno" class="btn btn-sec rg-salvar-ret">Salvar e marcar retorno</button>` : ""}<button type="submit" name="modo" value="ligacao" class="btn btn-primario">${existe ? "Salvar contato" : op.cnpj ? "Salvar contato" : "Criar e salvar contato"}</button><span class="rg-conta t12" id="rg-conta" aria-live="polite">Escolha o que aconteceu.</span></div>
            </div>
          </div>
          <aside class="rg-lado">${blocoProximo(f)}<div class="rg-resumo" id="rg-resumo">${resumoCadastro(f || {})}</div>${ultimosContatos(f)}</aside>
        </div>
      </section>
    </form>`;
  }
  // troca de etapa sem redesenhar: o que foi digitado fica no formulário
  function irPasso(form, v, silencioso) {
    if (!form) return;
    if (form.hasAttribute("data-aba")) {
      if (v === "editar") v = "dados";
      S.lg.passo = { k: form.dataset.chave, v }; form.dataset.aba = v;
      form.querySelectorAll(".rg-passo").forEach((s) => (s.hidden = (s.dataset.passo === "dados") !== (v === "dados")));
      form.querySelectorAll(".rg-aba").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.v === v)));
      { const barra = form.querySelector(".rg-abas"), sel = barra?.querySelector('[aria-selected="true"]'); if (barra && sel && barra.scrollWidth > barra.clientWidth) { const rb = barra.getBoundingClientRect(), rs = sel.getBoundingClientRect(); barra.scrollLeft += rs.left - rb.left - (rb.width - rs.width) / 2; } }
      if (v === "demo") {
        const atual = form.querySelector('[name="res"]:checked')?.value;
        if (atual !== "demo_agendada" && atual !== "demo_realizada") { const r = form.querySelector('[name="res"][value="demo_agendada"]'); if (r) { r.checked = true; form.dataset.sujo = "1"; form.dataset.demoAuto = "1"; } }
        atualizarBlocoDemo(form, false); atualizarNegativa(form); const c = form.querySelector("#rg-conta"); if (c) c.innerHTML = avisoContagem(form);
      } else if (form.dataset.demoAuto && v !== "dados" && v !== "retorno") {
        // saiu de "Agendar demo" sem usar: o "Demo agendada" que o sistema marcou sozinho sai junto
        const r = form.querySelector('[name="res"][value="demo_agendada"]:checked'); if (r) r.checked = false; delete form.dataset.demoAuto;
        atualizarBlocoDemo(form, false); atualizarNegativa(form); const c = form.querySelector("#rg-conta"); if (c) c.innerHTML = avisoContagem(form);
      }
      if (v !== "dados" && v !== "retorno") { const r = form.querySelector("#rg-resumo"); if (r) r.innerHTML = resumoCadastro({ ...Object.fromEntries(CAMPOS.map(([k]) => [k, String(form.elements[k]?.value ?? "").trim()])), sistema: sistemaDoForm(form) || "" }); }
      if (!silencioso) { (form.closest(".painel") || form).scrollIntoView?.({ block: "start" }); document.querySelector(".gaveta .painel")?.scrollTo(0, 0); }
      const foco = { contato: '[name="res"]', retorno: "#rt-data", demo: "#rg-demo-em", envio: '#rg-envio [name="envio"]', dados: "#fx-nome" }[v];
      if (!silencioso) form.querySelector(foco)?.focus({ preventScroll: true });
      return;
    }
    if (v === "contato" && !String(form.elements.nome?.value || "").trim()) { toast("Informe o nome da administradora."); form.elements.nome?.focus(); return; }
    S.lg.passo = { k: form.dataset.chave, v };
    form.querySelectorAll(".rg-passo").forEach((s) => (s.hidden = s.dataset.passo !== v));
    form.querySelectorAll(".rg-etapa").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.v === v)));
    if (v === "contato") { const r = form.querySelector("#rg-resumo"); if (r) r.innerHTML = resumoCadastro({ ...Object.fromEntries(CAMPOS.map(([k]) => [k, String(form.elements[k]?.value ?? "").trim()])), sistema: sistemaDoForm(form) || "" }); }
    if (!silencioso) { (form.closest(".painel") || form).scrollIntoView?.({ block: "start" }); document.querySelector(".gaveta .painel")?.scrollTo(0, 0); }
  }
  function atualizarNegativa(form) {
    const neg = form.querySelector('[name="res"]:checked')?.value === "negativa", dest = form.querySelector('[name="neg_destino"]:checked')?.value;
    const b = form.querySelector("#rg-neg"); if (!b) return;
    b.hidden = !neg;
    form.querySelector("#rg-neg-follow").hidden = !(neg && dest === "follow");
    form.querySelector("#rg-neg-sem").hidden = !(neg && dest === "sem");
    // a negativa decide o próximo contato: o "Ligar de novo" sai de cena
    const lig = form.querySelector("#rg-ligar"); if (lig) lig.hidden = neg;
  }

  /* ---- ficha da administradora: pilha de contatos (visual de gaveta.js) */
  const CURTO = { nao_atende: "Sem contato", caixa_postal: "Sem contato", numero_invalido: "Sem contato", conversou: "Conversa", material_enviado: "Material", pediu_retorno: "Retorno", sem_abertura: "Conversa", negativa: "Sem interesse", demo_agendada: "Demo", demo_realizada: "Demo feita", contrato: "Contrato", anotacao: "Anotação" };
  const SELO_RES = { sem_contato: "Sem contato", negativa: "Sem interesse", demo_agendada: "Demo agendada", demo_realizada: "Demo realizada", contrato: "Contrato fechado", anotacao: "Anotação" };
  function visualReg(r) {
    const ds = r.detalhes?.length ? r.detalhes : r.detalhe ? [r.detalhe] : [r.tipo];
    const envio = r.envio?.length || ds.includes("material_enviado");
    let cor = "azul", cat = "conversa", curto = CURTO[ds[0]] || "Contato", selo = SELO_RES[r.tipo] || (envio ? "Material enviado" : ds.includes("pediu_retorno") ? "Pediu retorno" : "Conversa");
    if (r.tipo === "sem_contato") { cor = "vermelho"; cat = "sem"; curto = "Sem contato"; }
    else if (r.tipo === "negativa") { cor = "vermelho"; curto = "Sem interesse"; }
    else if (["demo_agendada", "demo_realizada"].includes(r.tipo)) { cor = "roxo"; cat = "demo"; curto = r.tipo === "demo_realizada" ? "Demo feita" : "Demo"; }
    else if (r.tipo === "contrato") { cor = "verde"; cat = "demo"; curto = "Contrato"; }
    else if (envio) { cor = "amarelo"; curto = "Material"; }
    else if (r.tipo === "conversou") curto = ds.includes("pediu_retorno") ? "Retorno" : "Conversa";
    return { cor, cat, curto, selo };
  }
  const textoReg = (r) => (r.texto ? `<p class="mc-texto">${esc(r.texto).replace(/\n/g, "<br>")}</p>` : `<p class="mc-texto" style="color:#5B6475">Sem anotação.</p>`);
  // enquanto o texto da anotação importada não chega: um espaço reservado do mesmo tamanho
  const TEXTO_CARREGANDO = (id) => `<p class="mc-texto mc-esqueleto" data-texto="${id}" aria-label="Carregando a anotação"><span></span><span></span></p>`;
  function tituloReg(r) {
    const t = String(r.texto || "").replace(/\s+/g, " ").trim();
    if (!t) return rotuloRes(r);
    const frase = t.split(/(?<=[.!?])\s/)[0];
    return frase.length > 78 ? frase.slice(0, 76).replace(/\s+\S*$/, "") + "…" : frase.replace(/[.]$/, "");
  }
  // editar um registro do histórico direto na ficha: corrige a anotação e a data
  const formEditarReg = (r) => `<form class="fc-editar-form" data-acao="lg-editar-salvar" data-id="${r.id}">
      <div class="fc-editar-linha"><label for="fc-ed-data-${r.id}">Data</label><input id="fc-ed-data-${r.id}" name="data" type="date" class="input" value="${esc(r.data || "")}" max="${hojeISO()}" required></div>
      <label class="fc-editar-rot" for="fc-ed-texto-${r.id}">Anotação</label>
      <textarea id="fc-ed-texto-${r.id}" name="texto" class="input lg-texto" rows="5" maxlength="4000">${esc(r.texto || "")}</textarea>
      <div class="fc-editar-acoes"><button type="button" class="fc-editar-cancelar" data-acao="lg-editar-cancelar">Cancelar</button><button type="submit" class="fc-editar-salvar">Salvar</button></div>
    </form>`;
  async function salvarEdicaoHist(form) {
    const L = S.lg, r = L.regs.find((x) => x.id === form.dataset.id); if (!r) return;
    const fd = new FormData(form), texto = String(fd.get("texto") || "").trim(), data = String(fd.get("data") || "");
    if (!data) { toast("Escolha a data do registro."); return; }
    if (data > hojeISO()) { toast("A data não pode ser no futuro."); return; }
    const mud = {};
    if (texto !== (r.texto || "")) mud.texto = texto || null;
    if (data !== r.data) mud.data = data;
    if (!Object.keys(mud).length) { L.editar = null; render(); return; }
    form.querySelectorAll("button").forEach((b) => (b.disabled = true));
    const { data: novo, error } = await sb.from("registros").update(mud).eq("id", r.id).select().single();
    if (error) { console.error(error); toast("Não foi possível salvar. Tente de novo."); form.querySelectorAll("button").forEach((b) => (b.disabled = false)); return; }
    Object.assign(r, novo); L.editar = null; L.gvAberto = r.id;
    derivar(); toast("Registro atualizado."); render();
  }
  const diasEntre = (a, b) => Math.round((isoData(b) - isoData(a)) / 864e5);
  /* ---- Como ganhar do sistema: argumentos contra o sistema que a administradora usa, direto na ficha (cartões que abrem com o detalhe) */
  const ATAQUE = {
    "Systemar": {
      // olhar rápido na ligação: o que é separado lá x junto com a gente, e a falha deles com a nossa solução (true = confirme antes de afirmar)
      rapido: { separado: ["Folha de pagamento", "Manutenção preventiva (Preventivo Predial)", "App e portal do condômino (opcional)"],
        junto: ["Manutenção preventiva dentro do SCC", "Folha (SFP) integrada ao SCC", "App Omeupredio incluso"],
        falhas: [["Instalado no computador do escritório", "100% na nuvem: acessa de qualquer lugar"],
          ["Folha e manutenção são produtos separados", "No SCC é tudo num sistema só"],
          ["A tarifa do boleto fica com o banco", "CondoConta: a tarifa vira dinheiro da adm"],
          ["Alguém da equipe precisa subir os boletos dos fornecedores", "CheckPay: o fornecedor manda por e-mail e lança sozinho", true],
          ["O app recebe os dados por um programa de envio", "App Omeupredio mostra tudo na hora", true],
          ["O aviso de atraso precisa de alguém para disparar", "Régua de cobrança: o aviso sai sozinho", true]] },
      contrato: "Preço não é público. Oferecem demonstração grátis. Folha, manutenção preventiva e app são produtos separados, cada um cobrado à parte.",
      abre: "Hoje vocês conseguem acessar o sistema de casa ou da rua, sem depender do computador do escritório?",
      onde: { itens: [["Boleto, financeiro, contabilidade e prestação de contas", "Condomínio Auto-Gestão (as funções básicas ficam num sistema só)"],
          ["Folha de pagamento", "outro produto: Folha de Pagamento"], ["Manutenção preventiva", "outro produto: Preventivo Predial"],
          ["App e portal do condômino", "opcional do Auto-Gestão (com a marca da administradora)"]],
        perg: "Vocês usam a folha e a manutenção da Systemar também, ou controlam isso em planilha?",
        seguir: ["Se pagam separado", "No SCC, a manutenção preventiva já vem dentro do sistema e a folha (SFP, da PRG) conversa direto com ele."] },
      args: [
        { c: "#2C63DB", t: "100% na nuvem", forca: "Forte", fale: "O SCC funciona pelo navegador. Vocês acessam de casa, da rua ou de outra cidade, sem servidor no escritório.",
          det: [["No Systemar", "O programa é instalado no Windows do escritório e os dados ficam num computador lá dentro. Para usar de fora, precisam montar um acesso remoto."],
            ["No SCC", "É como um e-mail: abre em qualquer computador com internet. Os dados ficam na Microsoft Azure, com cópia de segurança automática."],
            ["O que muda para eles", "Home office de verdade, gerente acessando na visita ao condomínio, nada de servidor para manter e nenhum risco de perder tudo se o computador queimar."]],
          perg: "Se o computador do escritório parar hoje, a equipe consegue continuar trabalhando?" },
        { c: "#5B2A86", t: "Tudo num lugar só", forca: "Forte", fale: "A manutenção do prédio já vem dentro do SCC, e a folha (SFP, da PRG) é integrada a ele. No Systemar, cada um é um produto separado.",
          det: [["O que fica onde no Systemar", "Boleto, financeiro, contabilidade e prestação de contas: no sistema da administradora (Condomínio Auto-Gestão).\nFolha de pagamento: outro produto da Systemar.\nManutenção preventiva: outro produto, o Preventivo Predial, com site próprio.\nPreço: eles não divulgam."],
            ["No SCC", "A gestão preventiva já vem dentro do sistema: lembrete da manutenção do elevador, da limpeza da caixa d'água, do vencimento do seguro, das vistorias e do fim do mandato do síndico. A folha é o SFP, sistema da PRG integrado ao SCC, então o dado entra uma vez só."],
            ["O que muda para eles", "Um sistema só para aprender, sem ficar pulando de programa, e tudo do condomínio num lugar só."]],
          perg: "Vocês usam a folha e a manutenção da Systemar também, ou controlam isso em planilha?",
          seguir: ["Se pagam separado", "No SCC, a manutenção preventiva já vem dentro do sistema e a folha (SFP, da PRG) conversa direto com ele."] },
        { c: "#1E7A46", t: "CondoConta: dinheiro para a adm", forca: "Forte", fale: "Hoje o banco fica com a tarifa de cada boleto. Com a CondoConta, quem define essa tarifa é a administradora, e o valor fica com ela.",
          det: [["Como é hoje", "Cada boleto que o condomínio emite custa uma tarifa no banco, normalmente de R$ 3 a R$ 8. Esse dinheiro sai do condomínio e vai inteiro para o banco."],
            ["Com a CondoConta", "A conta digital do condomínio fica ligada ao SCC. A administradora escolhe quanto o condomínio paga por boleto, e a CondoConta repassa esse valor para a administradora, em vez de ele ficar com o banco."],
            ["Exemplo para falar", "Se o condomínio paga R$ 6 por boleto e a administradora define R$ 3: o condomínio economiza R$ 3 e a administradora ganha R$ 3 por boleto. Com 1.000 boletos por mês, são R$ 3.000 todo mês para a administradora, sem trabalho a mais."],
            ["E ainda", "Baixa na hora, o dinheiro cai na conta do próprio condomínio e a ativação leva em média 1 dia."]],
          perg: "Hoje a tarifa dos boletos de vocês fica toda com o banco?" },
        { c: "#B4410E", t: "CheckPay", forca: "Médio", fale: "O fornecedor manda o boleto ou a nota por e-mail e o sistema lança sozinho, no condomínio certo. Ninguém da equipe precisa digitar nem enviar conta.",
          det: [["Cuidado", "A Systemar tem no app um envio de documentos para a IA ler e lançar no contas a pagar. A diferença do CheckPay é que o fornecedor manda direto para um e-mail, sem ninguém da administradora precisar subir o documento. Pergunte como funciona lá antes de comparar."], ["Como funciona", "1. A PRG cria um e-mail só da administradora.\n2. Os fornecedores mandam para ele os boletos e as notas.\n3. O sistema lê valor, vencimento e código de barras.\n4. Lança no condomínio certo, com o documento anexado."],
            ["Depois", "O síndico aprova o pagamento pelo app, o pagamento sai pelo banco e o comprovante fica anexado no lançamento."],
            ["O que muda para eles", "Ninguém digita conta, cai o erro de digitação e a equipe ganha horas no mês."]],
          perg: "Como chegam os boletos dos fornecedores até o sistema de vocês? Alguém precisa enviar?" },
        { c: "#0B8FA3", t: "App em tempo real", forca: "Médio", fale: "O app Omeupredio puxa os dados direto do sistema. O síndico vê o extrato e as despesas na hora, sem esperar a administradora mandar.",
          det: [["No Systemar", "O sistema fica instalado na administradora e um programa envia os dados para o portal e o app. O app deles é novo (2025) e bem completo, então pergunte se a informação aparece na hora."],
            ["No SCC", "O que a administradora lança já aparece no app. O síndico aprova pagamento, vê o extrato do dia e acompanha as despesas."],
            ["Para o morador", "2ª via, reserva de espaços, encomendas, ocorrências e assembleia com votação, tudo no celular."]],
          perg: "O síndico de vocês consegue ver o extrato do condomínio no celular, no mesmo dia?" },
        { c: "#9A6A00", t: "Cobrança automática", forca: "Médio", fale: "O SCC avisa o morador sozinho quando o boleto atrasa. A equipe só entra quando precisa negociar.",
          det: [["No Systemar", "Têm acordos, atualização do boleto atrasado e, no app novo, um CRM de cobrança com registro de contatos e aviso em massa. Não aparece aviso automático que sai sozinho a cada atraso."],
            ["No SCC", "A régua de cobrança manda os avisos sozinha. A aba Devedores calcula multa, juros e correção, junta vários boletos num só e faz o acordo."],
            ["Cuidado", "Eles também fazem acordo e têm CRM de cobrança. O diferencial é o aviso que sai sozinho, sem alguém disparar."]],
          perg: "Quando o boleto atrasa, o aviso sai sozinho ou alguém da equipe precisa disparar?" }],
      tambem: ["App com a marca da administradora", "IA que lê documentos", "CRM de cobrança no app", "Integração bancária", "Boleto no WhatsApp", "EFD-Reinf", "Acordos", "Conciliação", "Assembleia online", "Visitas com QR Code", "Aprovação de pagamento no app"],
      confirmar: ["Funciona com Sicredi e Sicoob?", "Nota fiscal automática?", "eSocial?", "Boleto com PIX?", "O aviso de atraso sai sozinho?"],
      guia: "Concorrentes › Systemar", pergunta: "Systemar (SGC Online): o que preciso saber?" },
    "Superlógica": { art: "a", contrato: "Preço não é público; planos por faixa de condomínios (Econômico até 10, Essencial até 50, Enterprise de 100 a 400). Teste grátis de 15 dias. A Conta Superlógica cobra tarifa por boleto pago.",
      abre: "Quando vocês abrem um chamado na Superlógica, em quanto tempo resolve?",
      onde: { itens: [["Gestão do condomínio, financeiro e prestação de contas", "Superlógica Condomínios, na nuvem (planos por faixa de condomínios)"],
          ["Boletos, Pix, cartão e conta digital", "Conta Superlógica (antigo PJBank). A automação completa só existe nela"],
          ["Banco tradicional ou cooperativa", "aceito, mas com homologação, remessa e retorno"],
          ["Receita garantida", "Inadimplência Zero"], ["Folha de pagamento", "produto separado"],
          ["App do morador", "Gruvi (área do condômino a partir do plano Essencial)"], ["Atendimento por IA ao morador", "Superlógica Atende, produto à parte"],
          ["IA", "Nexus (agosto de 2026) e leitura de documentos"]],
        perg: "Os condomínios de vocês estão na Conta Superlógica ou no banco deles?",
        seguir: ["Se estão na Conta Superlógica", "Então a cobrança passa pela Superlógica antes de chegar ao condomínio. No SCC, o dinheiro cai direto na conta do condomínio, no banco dele, com a baixa automática do mesmo jeito."] },
      args: [
        { c: "#2C63DB", t: "Automação no banco do condomínio", forca: "Forte",
          mao: "A Superlógica aceita banco tradicional e cooperativa, mas aí tem trabalho manual: uma pessoa da administradora leva o arquivo dos boletos do sistema para o site do banco e, todo dia, traz do banco o arquivo de quem pagou de volta para o sistema. Só depois disso o pagamento aparece como pago. Sem esse leva e traz, só com a Conta Superlógica.",
          fale: "No SCC, o condomínio fica no banco dele, até Sicredi e Sicoob, com a baixa automática funcionando e o dinheiro caindo direto na conta dele.",
          det: [["Na Superlógica", "A automação completa (sem remessa e retorno) só existe na Conta Superlógica: a cobrança passa pela Superlógica, que repassa o dinheiro ao condomínio, com tarifa por boleto pago."],
            ["O leva e traz, passo a passo", "1. Uma vez só, para cada conta: o banco testa e aprova o boleto do condomínio (é a homologação, muitas vezes com o gerente do banco). 2. A cada lote de boletos: o sistema gera um arquivo (remessa) e alguém entra no site do banco e sobe esse arquivo, para o banco registrar os boletos. 3. Todo dia: o banco gera um arquivo com quem pagou (retorno), alguém baixa esse arquivo e sobe no sistema, e só aí os pagamentos dão baixa. Se ninguém fizer o passo 3, o sistema mostra o morador como devedor mesmo ele já tendo pago."],
            ["No SCC", "Integração com o banco do próprio condomínio, com a troca de arquivos e a baixa automatizadas dentro do sistema."],
            ["Quem vive isso (Reclame Aqui, jan/2026)", "Cliente há 5 anos, com a conta oficial no Sicoob: incluir o Sicoob no sistema exige um procedimento manual, burocrático e demorado, enquanto a conta PJBank é colocada automaticamente."],
            ["Cuidado", "Não diga que a Superlógica só funciona com o banco dela. O que muda é a automação."]],
          perg: "Quem ficou no banco tradicional, como é a rotina de remessa e retorno de vocês?" },
        { c: "#E5484D", t: "Suporte que responde", forca: "Forte", fale: "Na PRG, o atendimento é próximo: vocês falam com quem conhece o sistema e acompanha o problema até resolver.",
          det: [["Na Superlógica", "O suporte hoje é pelo WhatsApp (o telefone ficou só para a ouvidoria). No Reclame Aqui, de maio a outubro de 2026, eram mais de 1.100 reclamações ativas, com tempo médio de resposta de cerca de 11 dias."],
            ["Do que as administradoras reclamam", "Chamados sem retorno por dias, atendentes com informações desencontradas, atendente que não pode ligar nem acessar o computador do cliente e um time jogando para o outro (Superlógica e PJBank)."],
            ["Cuidado", "A reputação deles no Reclame Aqui aparece como \"Boa\", porque respondem tudo. Não fale mal: pergunte como está o suporte para eles e deixe o cliente contar."]],
          perg: "Quando vocês abrem um chamado na Superlógica, em quanto tempo resolve?" },
        { c: "#1E7A46", t: "Migração sem medo", forca: "Forte", fale: "A PRG converte os dados da Superlógica, e a migração é feita prédio a prédio, sem parar a operação.",
          det: [["Por que pesa", "O maior medo de quem está há anos na Superlógica é o trabalho de trocar. A Superlógica é o único sistema de onde a PRG converte os dados automaticamente."],
            ["Como funciona", "Na proposta entra \"Conversão de dados do sistema Superlógica (migração faseada, prédio a prédio)\". A administradora não precisa migrar tudo de uma vez."]],
          perg: "O que mais segura vocês na Superlógica hoje: o sistema ou o trabalho de trocar?" },
        { c: "#9A6A00", t: "Estabilidade", forca: "Médio", fale: "Quando o sistema para, a administradora para. No SCC, vocês falam direto com quem cuida do sistema.",
          det: [["Na Superlógica", "A página de status deles registrou várias instabilidades em 2026: em abril (cerca de 9 horas), em julho (notificações fora por 3 dias) e em novembro (usuários derrubados no login e upload de arquivos fora). No Reclame Aqui há reclamações de sistema fora do ar por dias em novembro."],
            ["Cuidado", "Use com delicadeza: pergunte como foi o dia, nunca comemore. A página Concorrência avisa quando a Superlógica cai."]],
          perg: "Vocês sentiram as instabilidades da Superlógica este ano?" },
        { c: "#5B2A86", t: "Perto de verdade", forca: "Forte", fale: "Na PRG, vocês sabem com quem falar: é gente de verdade, que conhece o sistema e fala com quem desenvolve. Não é robô, formulário nem gerente que muda toda hora.",
          det: [["O gerente muda, some ou não resolve", "Reclame Aqui. Nov/2025: trocaram a gerente de relacionamento e \"tudo desandou\"; a administradora pediu outra e nunca trocaram. Dez/2025: a gerente \"se recusava a ajudar\". Set/2024, cliente de quase 7 anos: a gerente é ótima, mas não tem autonomia, e não existe contato com a liderança."],
            ["Robô ou formulário no lugar de gente", "Mai/2026: no WhatsApp mandam preencher formulário, e o número da gerente era atendido pela atendente virtual; quando respondem, são respostas prontas. Mai/2025: o número da gerente de atendimento só dizia que não havia ninguém na mesa."],
            ["Um time joga para o outro", "Fev/2026: a própria Superlógica respondeu que a demora veio do trâmite de informações entre os times do grupo."],
            ["Pediu ajuste, ouviu não", "Administradora (2024): sempre que pede algo que o sistema não faz, a resposta é que não é possível. Há também problemas enviados ao desenvolvimento que nunca voltaram. Eles prometem personalização com o Nexus (agosto de 2026), mas para mais de 3 mil administradoras."],
            ["Cuidado", "Não leia a reclamação nem cite nomes. Pergunte e deixe o cliente contar."]],
          perg: "Hoje, quando vocês precisam de alguém da Superlógica, vocês sabem com quem falar?" }],
      tambem: ["100% na nuvem", "IA (Nexus e leitura de documentos)", "Conta digital com Pix e cartão", "Receita garantida (Inadimplência Zero)", "Crédito e seguro", "App Gruvi", "Chatbot no WhatsApp (Atende)", "Impressão e postagem de boletos", "Nota fiscal automática", "Mais de 70 relatórios", "Folha (produto separado)", "Bancos e cooperativas homologados"],
      confirmar: ["Reinf e eSocial pelo sistema?", "Quanto pagam por plano?", "Em quanto tempo o dinheiro cai?", "Usam o Inadimplência Zero?", "O gerente de contas resolve?"],
      guia: "Concorrentes › Superlógica", pergunta: "Superlógica: o que preciso saber?" },
    "Group Software (Condomínio21)": { art: "a", nomeCurto: "Group Software", contrato: "Preço não é público. Há relato no Reclame Aqui de contrato com fidelidade e multa para sair, que o cliente diz não ter sido informada na venda.",
      abre: "Vocês usam o Condomínio21 instalado aí na administradora ou já foram para o Group Condomínios, na nuvem?",
      onde: { itens: [["Gestão financeira do condomínio (o tradicional)", "Condomínio21, instalado na administradora"],
          ["Gestão financeira na nuvem (o novo)", "Group Condomínios, outro sistema"], ["Síndico profissional (até 150 unidades)", "Condomínio21 One"],
          ["App do morador e portal", "COM21 / Group Com, produto à parte (o portal fica em nome.com21.com.br)"],
          ["Folha de pagamento", "Group Folha, sistema separado, integrado ao Condomínio21"], ["DARF, GPS, DIRF e EFD-Reinf", "dentro do sistema"],
          ["Bancos", "28 bancos configurados, com remessa e retorno"], ["IA", "atendimento automatizado com IA"]],
        perg: "Vocês usam o Condomínio21 instalado ou o Group Condomínios, na nuvem?",
        seguir: ["Se for o Condomínio21 instalado", "Então o sistema depende do computador ou do servidor da administradora. O SCC é 100% online: abre de qualquer lugar, sem servidor e sem versão para instalar."] },
      args: [
        { c: "#E5484D", t: "Suporte que sabe resolver", forca: "Forte",
          mao: "Como é o suporte deles:\n• Condomínio21: telefone (31) 2103-5700, e-mail e chat, de segunda a sexta, das 8h30 às 12h30 e das 14h às 18h.\n• Group Condomínios (nuvem): só WhatsApp e e-mail, de segunda a sexta, das 9h às 18h.\n• Fora do horário comercial, ninguém atende a administradora (a IA deles é para o morador).\nAs falhas (Reclame Aqui):\n• Ago/2025: o WhatsApp robotizado gera um protocolo e nunca avança; no telefone, mais de 15 minutos de espera.\n• Jul/2025: 6 pedidos de ajuda em 2 semanas; o suporte não sabe resolver e a implantação sabe menos que o usuário.\n• 2026: 7 dias para resolver o registro de boletos, boleto com código de barras errado (set), atendimento sem vontade de resolver no Cond21 (ago) e suporte pior depois da compra da Acolweb.",
          fale: "Na PRG, quem atende conhece o sistema e acompanha o problema até resolver.",
          det: [["Como é o suporte deles", "WhatsApp (com menu automático que gera um protocolo), e-mail e telefone em Belo Horizonte, só em horário comercial. Não tem atendimento humano fora do horário."],
            ["Do que reclamam (Reclame Aqui)", "Ago/2025: no WhatsApp robotizado, o menu gera um protocolo e nunca avança; no telefone, mais de 15 minutos de espera. Jul/2025: em 2 semanas precisou de ajuda 6 vezes, e a implantação sabia menos que o usuário. Ago/2026: atendimento sem vontade de resolver no Cond21. Set/2026: 7 dias para resolver registro de boletos e boleto com código de barras errado. Out/2026: erro no app tratado como sugestão, 4 meses sem abrir balancetes. Também: suporte pior depois da compra da Acolweb."],
            ["Números (abr a set/2026)", "Poucas reclamações (28 em 6 meses), reputação Boa (7,8), 84% resolvidas e cerca de 8 dias para responder uma reclamação no Reclame Aqui (não é o tempo do suporte). O problema não é o volume, é o tipo: suporte que não resolve e app que não conversa com o sistema."],
            ["Cuidado", "A reputação deles é boa. Não diga que o Reclame Aqui é ruim: pergunte como é o dia a dia com o suporte."]],
          perg: "Quando vocês abrem um chamado na Group, quem atende sabe resolver?" },
        { c: "#2C63DB", t: "Um sistema só, na nuvem", forca: "Forte",
          mao: "A Group tem dois sistemas de gestão: o Condomínio21, o tradicional, que roda instalado na administradora, e o Group Condomínios, o novo, na nuvem. O app do morador (COM21 ou Group Com) é outro produto. Descubra qual deles a administradora usa.",
          fale: "O SCC é um sistema só, 100% online, e o app do morador (Omeupredio) já vem com ele. Não tem servidor, versão para instalar nem dois sistemas para manter.",
          det: [["Se usam o Condomínio21", "É o sistema antigo e mais conhecido da Group. Ele roda instalado na administradora: depende de computador ou servidor, de backup e de atualizar a versão."],
            ["Se usam o Group Condomínios", "Já está na nuvem, mas é um sistema mais novo, e há reclamações de que ele não conversa com o app (veja o card Tudo conversando)."],
            ["Cuidado", "Não afirme qual eles usam. Pergunte: muita administradora antiga ainda está no Condomínio21, mas algumas já migraram."]],
          perg: "Vocês usam o Condomínio21 instalado ou o Group Condomínios, na nuvem?" },
        { c: "#1E7A46", t: "Tudo conversando", forca: "Forte", fale: "No SCC, o sistema e o app do morador são a mesma base: o que a administradora lança aparece no app, sem fazer duas vezes.",
          det: [["Na Group (Reclame Aqui)", "Uma administradora conta que o Group Condomínios não integra com o app Group Com. Outra diz que, apesar de venderem como integrado, várias operações precisam ser feitas nos dois sistemas porque eles não trocam todas as informações. Há também reclamação de boleto pago aparecendo como não compensado no app do condomínio."],
            ["Cuidado", "São relatos, não leia para o cliente. Pergunte."]],
          perg: "O que vocês lançam no sistema aparece certinho no app do morador, ou tem coisa que precisa fazer duas vezes?" },
        { c: "#9A6A00", t: "Perto de verdade", forca: "Médio", fale: "Na PRG, a administradora fala com quem desenvolve o sistema e sabe com quem falar.",
          det: [["Na Group", "Empresa grande, de Belo Horizonte, com mais de 30 anos e produtos para condomínios, shoppings, imobiliárias e RH. A área de condomínios é uma entre várias."],
            ["Cuidado", "É uma marca tradicional e respeitada. O argumento é proximidade, não tamanho."]],
          perg: "Hoje, quando vocês precisam de alguém da Group, vocês sabem com quem falar?" }],
      tambem: ["Remessa e retorno com 28 bancos", "Conciliação bancária automática", "DARF, GPS, DIRF e EFD-Reinf", "Folha (Group Folha, integrada)", "Pasta digital de prestação de contas", "Mais de 300 relatórios", "App COM21 / Group Com", "Ligação automática e WhatsApp para o morador", "Assembleia virtual", "Atendimento com IA", "Conta pool", "Leitura de água e gás pelo app", "Group Pay (lê boletos e notas sozinho, como o CheckPay)", "Assinatura digital na pasta", "Aprovação por alçada"],
      confirmar: ["Condomínio21 ou Group Condomínios?", "O app conversa com o sistema?", "A remessa e o retorno vão sozinhos para o banco?", "Quanto pagam por mês?", "Usam o Group Folha?"],
      guia: "Concorrentes › Group Software", pergunta: "Group Software (Condomínio21): o que preciso saber?" },
    "Seu Condomínio": { contrato: "Preço não é público (só por demonstração). A receita garantida, com um parceiro, é avaliada caso a caso.",
      abre: "Hoje a folha e o eSocial dos funcionários dos condomínios de vocês saem de onde?",
      onde: { itens: [["Financeiro, boletos, PIX, conciliação e acordos", "Seu Condomínio, na nuvem"],
          ["Conta digital", "não são banco; condomínio novo abre conta no BTG pelo sistema"], ["Bancos", "só o BTG é citado; cada banco funciona de um jeito"],
          ["Folha de pagamento e eSocial", "NÃO fazem: ficam com o contador"], ["EFD-Reinf", "transmitem"],
          ["Portaria, câmeras com IA e interfone", "dentro do sistema (o forte deles)"], ["Chatbot no WhatsApp e assembleia com ata pela IA", "dentro do sistema"],
          ["App com a marca da administradora", "só em parte (logo no boleto, nos relatórios e no login)"]],
        perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#5B2A86", t: "Fiscal e DP no mesmo sistema", forca: "Forte",
          mao: "O Seu Condomínio NÃO calcula a folha (holerite, INSS e IRRF ficam com o contador) e NÃO transmite o eSocial. Só a EFD-Reinf sai do sistema.",
          fale: "No SCC, a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo. Sem depender do contador para isso.",
          det: [["Na Seu Condomínio", "A página técnica deles diz que a folha não é calculada e que o eSocial não é transmitido. Eles têm ponto eletrônico e geram o arquivo para a folha do contador."],
            ["No SCC", "A folha (SFP) é integrada, então o dado entra uma vez só. O eSocial e a EFD-Reinf são gerados e transmitidos direto ao governo."],
            ["O que muda para eles", "Menos sistema paralelo, menos dependência do contador e menos risco de multa por prazo."]],
          perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?" },
        { c: "#2C63DB", t: "Banco do condomínio, com tudo automático", forca: "Médio", fale: "No SCC, o condomínio fica no banco dele, seja banco tradicional, Sicredi ou Sicoob, com baixa automática, pagamento a fornecedor e DDA.",
          det: [["Na Seu Condomínio", "Eles não são banco e o condomínio fica no banco dele, mas só o BTG é citado pelo nome. Cada banco tem um conjunto diferente de funções: leitura de extrato só em alguns, pagamento por remessa só onde o banco aceita e OFX onde não tem integração. Não têm DDA, PIX agendado nem pagamento automático no vencimento. Se a integração falha várias vezes, ela se desliga sozinha e alguém precisa reativar."],
            ["Cuidado", "Não diga que eles não têm integração bancária. Pergunte como funciona com o banco que eles usam."]],
          perg: "Com o banco dos condomínios de vocês, a baixa e o pagamento de fornecedor saem sozinhos?" },
        { c: "#1E7A46", t: "App com a marca de vocês", forca: "Médio", fale: "No SCC, o app Omeupredio pode sair com o nome e a identidade da administradora. O morador vê a marca de vocês, não a do sistema.",
          det: [["Na Seu Condomínio", "A marca da administradora aparece em parte: boletos, relatórios, e-mails e tela de login. O resto do sistema não muda."],
            ["Dor de quem usa", "Morador que instala o app pelo boleto e não acha onde se cadastrar: a própria empresa diz que o cadastro fica com o condomínio ou a administradora. O trabalho volta para vocês."]],
          perg: "O app que o morador usa hoje tem o nome de vocês?" },
        { c: "#9A6A00", t: "Feito para a administradora", forca: "Médio", fale: "O SCC é focado na rotina da administradora: lançamento automático de despesas, prestação de contas interativa, receita por boleto e impressão de boletos.",
          det: [["Na Seu Condomínio", "São muito fortes em portaria e segurança (câmeras com IA, interfone, encomendas) e vendem tanto para o condomínio quanto para a administradora."],
            ["No SCC", "CheckPay, Pasta Digital Interativa, CondoConta, Central de Compras e bureau de impressão."],
            ["Dores de quem usa (Reclame Aqui)", "Sistema fora do ar e suporte demorado no dia de tirar relatórios para reunião (e não foi a primeira vez). Boleto pago em 10/05/2026 sem repasse um mês depois, com várias tentativas de contato. App instável, com funções limitadas para visitantes. Atendimento demorado (mesmo quem acha o app excelente). Antigos (2021): assembleia virtual que não contou votos de 7 unidades e biometria sem suporte por meses."],
            ["Números", "Poucas reclamações e resposta rápida no Reclame Aqui (cerca de 5 horas). Não fale em suporte ruim: pergunte se já travou algo num dia importante."],
            ["Cuidado", "Eles têm IA, chatbot e assembleia online. Não ataque tecnologia: pergunte para que eles usam o sistema."]],
          perg: "Já aconteceu de um repasse ou um relatório travar num dia importante?" }],
      tambem: ["100% na nuvem", "Câmeras com IA na portaria", "Interfone no celular", "Chatbot no WhatsApp", "Assembleia online com ata pela IA", "E-mail com IA que separa boletos e notas", "EFD-Reinf", "Conciliação e acordos", "Ponto eletrônico", "Obras NBR 16280", "Importação de dados com IA", "Conta no BTG pelo sistema"],
      confirmar: ["Folha e eSocial com quem?", "Qual banco usam?", "Usam para portaria também?", "O app tem a marca de vocês?", "Quanto pagam por mês?"],
      guia: "Concorrentes › Seu Condomínio", pergunta: "Seu Condomínio: o que preciso saber?" },
    "Alterdata": { art: "a", contrato: "Immobile Condomínio a partir de R$ 259,90 por mês na loja deles. O acesso de fora do escritório (nuvem) é cobrado à parte. Há reclamações de cobrança de valores excedentes sem aviso de reajuste.",
      abre: "Vocês conseguem acessar o Immobile de fora do escritório, ou só no computador daí?",
      onde: { itens: [["Gestão do condomínio (financeiro, boletos, acordos, prestação de contas)", "Immobile Condomínio, instalado no computador (desktop)"],
          ["Acesso de fora do escritório", "serviço de nuvem opcional, à parte"], ["Portal do síndico e do condômino", "Immobile Web / Condomínio Up, outro produto, integrado ao desktop"],
          ["App do morador", "Inmob Condomínio: só consultas, reservas e chamados; a administradora não tem login"],
          ["Folha, eSocial e Reinf", "sistemas de DP e Contábil da Alterdata, separados e integrados"], ["Bancos", "boleto com PIX, remessa e retorno por arquivo"],
          ["Preço de entrada", "a partir de R$ 259,90 por mês"]],
        perg: "Vocês conseguem acessar o Immobile de fora do escritório, ou só no computador daí?",
        seguir: ["Se só no escritório ou pagando a nuvem à parte", "O SCC é 100% online desde o começo: abre de qualquer lugar, sem instalar nada, e o portal e o app do morador já vêm junto."] },
      args: [
        { c: "#E5484D", t: "Suporte que entende de condomínio", forca: "Forte",
          mao: "Como é o suporte deles: chat, suporte remoto, WhatsApp e chamado pelo portal do cliente. A Alterdata atende muitos ramos (contabilidade, DP, comércio, imobiliária).\nReclame Aqui da Alterdata (mai/2026 em diante): reputação Regular, nota 6,3, nota do consumidor 4,71, só 63,8% resolvidas e cerca de 6 dias e meio para responder uma reclamação lá no Reclame Aqui (não é o tempo do suporte).\nAs falhas:\n• Fev/2024: cliente esperando 3 horas no suporte.\n• Mar/2026: \"parece que despediram o suporte; ninguém atende, a tela fica o dia todo esperando\".\n• Fev/2026: dias perdidos no suporte, sem solução.\n• Mar/2025 (síndico com Immobile): o app Inmob ficou mais de 1 mês sem funcionar, e a Alterdata dizia que o problema era no celular dos moradores.\n• Immobile: mais de 30 dias sem o aviso de cobrança para os condôminos; atendentes com conhecimento raso, presos a roteiro.",
          fale: "Na PRG, quem atende conhece condomínio e acompanha o problema até resolver. A PRG só faz sistema para administradora de condomínio.",
          det: [["Cuidado", "A nota ruim da Alterdata vem da empresa toda (contabilidade, comércio, DP), não só do Immobile. Use como pergunta: \"Como está o suporte da Alterdata para vocês?\""]],
          perg: "Como está o suporte da Alterdata para vocês hoje?" },
        { c: "#2C63DB", t: "Na nuvem de verdade", forca: "Forte",
          mao: "O Immobile Condomínio é instalado no computador (desktop). Para acessar de fora, a Alterdata vende um serviço de nuvem à parte. O portal do síndico e do condômino (Immobile Web / Condomínio Up) é outro produto, que precisa ser integrado ao desktop.",
          fale: "O SCC é 100% online: abre de qualquer lugar, sem instalar nada, sem servidor, e o portal e o app do morador já vêm junto.",
          det: [["Na Alterdata", "O próprio FAQ do Immobile diz que a solução é desktop e que oferecem o serviço de cloud para quem quer acessar de onde estiver. Só o sistema de corretagem é 100% na nuvem."],
            ["Cuidado", "Algumas administradoras já pagam a nuvem da Alterdata. Pergunte como elas acessam."]],
          perg: "Vocês conseguem acessar o Immobile de fora do escritório?" },
        { c: "#1E7A46", t: "App completo para o morador e o síndico", forca: "Forte", fale: "No SCC, o app Omeupredio tem mais de 35 funções: boleto, extrato do condomínio em tempo real, aprovação de pagamento pelo síndico, assembleia com votação, reservas, visitas, encomendas e ocorrências.",
          det: [["Na Alterdata", "O app Inmob Condomínio só traz as principais consultas (boletos pagos dos últimos 6 meses e em aberto, balancetes e avisos), reservas e chamados. A administradora não tem login no app, e ele só funciona com o Condomínio Up contratado."],
            ["Dor de quem usa", "Mar/2025: síndico profissional com o app parado há mais de 1 mês; os moradores sem usar e a Alterdata culpando os celulares."]],
          perg: "O síndico consegue aprovar pagamento e ver o extrato do condomínio pelo app?" },
        { c: "#9A6A00", t: "Feito só para condomínio", forca: "Médio", fale: "A PRG faz sistema só para administradora de condomínio há mais de 30 anos. O condomínio não é um módulo do sistema de imobiliária.",
          det: [["Na Alterdata", "O condomínio é um módulo do Immobile, que é o sistema de imobiliária (locação e corretagem). A Alterdata também faz sistemas de contabilidade, DP e comércio."],
            ["Cuidado", "Se a administradora é também contabilidade e usa o DP e o Contábil da Alterdata, a integração entre eles é um ponto forte deles. Aí fale de nuvem, app e atendimento."]],
          perg: "Vocês usam a Alterdata também para a contabilidade e o DP?" }],
      tambem: ["Folha, eSocial e Reinf (pelos sistemas de DP e Contábil da Alterdata)", "Boleto com PIX", "Remessa e retorno", "Conciliação bancária", "Acordos e inadimplência", "Previsão orçamentária", "Assembleia virtual", "Cobrança por medidores", "Portal do síndico e do condômino", "App do morador", "Relatórios personalizados"],
      confirmar: ["Desktop ou nuvem?", "Pagam a nuvem à parte?", "Usam o DP e o Contábil da Alterdata?", "O app atende os moradores?", "Quanto pagam por mês?"],
      guia: "Concorrentes › Alterdata", pergunta: "Alterdata (Immobile): o que preciso saber?" },
    "BR Condomínios": { nomeCurto: "BRCondomínio", contrato: "SEM taxa de adesão e SEM fidelidade (cancelam com 30 dias de aviso). Preço por número de unidades. Quem vem da BRCondomínio está acostumado a não pagar adesão: alinhe isso com o Matheus antes da proposta.",
      abre: "Hoje a folha e o eSocial dos funcionários dos condomínios de vocês saem de onde?",
      onde: { itens: [["Gestão do condomínio, contabilidade e prestação de contas", "BRCondomínio, na nuvem (desde 2003)"],
          ["Cobrança dos boletos", "BRPagamento (à parte): boleto sai em nome da BRWEB, dinheiro na conta em D+1, R$ 2 por boleto, cashback para a administradora"],
          ["Banco do próprio condomínio", "Caixa, Santander, Itaú, Inter, Sicredi e Sicoob (por API ou remessa e retorno)"],
          ["Folha, eSocial e Reinf", "não aparecem no material deles"], ["App do morador e portaria", "dentro do sistema"],
          ["IA", "lê a foto do medidor de água, gás e luz"], ["Preço", "por número de unidades, sem taxa de adesão nem fidelidade"]],
        perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#5B2A86", t: "Fiscal e DP no mesmo sistema", forca: "Forte",
          mao: "No material da BRCondomínio não aparece folha de pagamento, eSocial nem EFD-Reinf. A contabilidade deles fala de lançamentos, balancetes e retenções. Pergunte de onde sai a folha e o eSocial.",
          fale: "No SCC, a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo.",
          det: [["Cuidado", "Não afirme que eles não fazem: o site não fala. Pergunte, e se disserem que é com o contador ou em outro sistema, aí vira argumento."]],
          perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?" },
        { c: "#2C63DB", t: "Banco do condomínio, sem intermediário", forca: "Médio", fale: "No SCC, o boleto sai em nome do condomínio, no banco dele (todos os bancos tradicionais, Sicredi e Sicoob), e o dinheiro cai direto na conta dele.",
          det: [["Na BRCondomínio", "Eles têm duas formas. O BRPagamento (vendido à parte): o boleto sai com a BRWEB como recebedora, o dinheiro vai para a conta do condomínio no dia seguinte (D+1), custa R$ 2 por boleto pago e devolve um cashback de R$ 0,30 a R$ 1,20 por boleto para a administradora. Ou a integração com o banco do condomínio: citam Caixa, Santander, Itaú, Inter, Sicredi e Sicoob, por API ou por remessa e retorno."],
            ["Como usar", "Quem tem medo de dinheiro passando por terceiro sente a diferença. Mas o cashback agrada a administradora: aí mostre a CondoConta, em que a administradora define a tarifa e fica com a diferença."],
            ["Cuidado", "Não diga que só funciona com o BRPagamento."]],
          perg: "Os boletos de vocês saem em nome do condomínio ou da BRWEB?" },
        { c: "#1E7A46", t: "Automação da rotina da administradora", forca: "Médio", fale: "No SCC, o fornecedor manda o boleto por e-mail e o sistema lança sozinho (CheckPay), a prestação de contas é interativa e a PRG ainda imprime e entrega os boletos.",
          det: [["Na BRCondomínio", "Têm pasta digital de prestação de contas montada sozinha, GED, patrimônio, estoque, assembleia, app e IA que lê a foto do medidor. Não aparece no material deles: leitura automática de boletos de fornecedor, Central de Compras, bureau de impressão nem IA sobre atas e convenção."],
            ["Cuidado", "Pergunte como chegam os boletos dos fornecedores antes de falar do CheckPay."]],
          perg: "Como chegam os boletos dos fornecedores até o sistema? Alguém lança na mão?" },
        { c: "#E5484D", t: "Atendimento que resolve", forca: "Médio", fale: "Na PRG, quem atende conhece condomínio e acompanha até resolver, com a administradora e com o síndico.",
          det: [["Como é o suporte deles", "Telefone (SP, RJ e DF), chat e e-mail, de segunda a sexta, das 8h às 12h e das 14h às 18h (fecha no almoço). Dizem ser ilimitado e grátis."],
            ["Reclame Aqui", "Poucas reclamações, a maioria de morador. Relatos: 2025, nome do dono no boleto trocado sem autorização e demora para corrigir; 2023, morador sem conseguir acesso e telefone que cai; 2023, alguém com acesso de administrador trocou o e-mail do síndico e ninguém resolveu. A BRCondomínio costuma responder que é só o sistema e manda falar com a administradora."],
            ["Cuidado", "Eles dizem ter selo de qualidade do Reclame Aqui. Não fale em suporte ruim: pergunte."]],
          perg: "Quando o morador ou o síndico tem problema no app, quem resolve: vocês ou a BRCondomínio?" }],
      tambem: ["100% na nuvem", "App do morador", "Portaria e encomendas", "Assembleia com voto digital", "Pasta digital automática", "GED, patrimônio e estoque", "Boleto com PIX", "Integração por API com alguns bancos", "Cashback por boleto (BRPagamento)", "IA na leitura de medidores", "Sem taxa de adesão e sem fidelidade"],
      confirmar: ["Folha e eSocial com quem?", "BRPagamento ou banco do condomínio?", "Quanto recebem de cashback?", "Como lançam as despesas?", "Quanto pagam por mês?"],
      guia: "Concorrentes › BRCondomínio", pergunta: "BRCondomínio: o que preciso saber?" },
    "Icondev": { nomeCurto: "Icondev (SIN+)", contrato: "A partir de R$ 279,90 por mês, montado por módulos (\"pague pelo que usar\"): cada módulo a mais custa mais. Cada plano tem limite de espaço para documentos (5 GB a 500 GB) e de e-mails por mês (1.000 a 30.000). Teste grátis de 12 dias, sem cartão. Adesão e fidelidade não são informadas: pergunte quanto pagam e o que está incluído.",
      abre: "Hoje a folha e o eSocial dos funcionários dos condomínios de vocês saem de onde?",
      onde: { itens: [["Gestão de vários condomínios, cobrança, boletos e régua de cobrança", "SIN+, na nuvem"],
          ["Bancos", "13 bancos por API (Itaú, Bradesco, Caixa, Santander, Sicoob, Sicredi…) e CondoConta"],
          ["Folha, eSocial e Reinf", "não aparecem no material deles"], ["Contabilidade", "só relatórios (DRE, livro diário, fluxo)"],
          ["IA", "Sintia: lê boleto e nota em PDF e lança a despesa"], ["App", "do síndico e da administradora, e portal ou app do morador"],
          ["Suporte", "telefone, e-mail, chat e acesso remoto; dizem ter fila de cerca de 40 segundos"]],
        perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#5B2A86", t: "Fiscal e DP no mesmo sistema", forca: "Forte",
          mao: "No material do SIN+ não aparece folha de pagamento, eSocial, EFD-Reinf nem DIRF. A parte contábil é só de relatórios (DRE, livro diário e fluxo financeiro). Pergunte de onde sai a folha e o eSocial.",
          fale: "No SCC, a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo.",
          det: [["Cuidado", "O site não fala, então pergunte antes de afirmar. Se disserem que é com o contador ou em outro sistema, vira argumento."]],
          perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?" },
        { c: "#2C63DB", t: "Tudo incluído, sem pagar por módulo", forca: "Forte", fale: "No SCC, a administradora não precisa montar o sistema peça por peça: régua de cobrança, assembleia, leitura de água e gás, integração com todos os bancos, gestão preventiva, fiscal e prestação de contas já vêm no sistema.",
          mao: "O que é ADICIONAL (pago à parte) no plano de administradora do SIN+:\n• Régua de cobrança: à parte em todos os planos, menos no Enterprise (mais de 100 condomínios).\n• Assembleia online: à parte até 25 condomínios.\n• Controle de portaria: à parte até 50 condomínios.\n• Integração com outros bancos e CRM de cobrança: à parte até 10 condomínios.\n• Sempre à parte: SinBox (despesas por e-mail), Sintia (IA, por pacote de créditos), app de leitura de água e gás, nota fiscal do condomínio, layout de boleto, WhatsApp, site, app e sistema com a marca da administradora.\n• Também: tarifa por boleto emitido.",
          tab: { tit: "Limites de cada plano do SIN+ (passou, sobe de plano e paga mais)", cab: ["Plano", "Espaço para documentos", "E-mails por mês"], linhas: [["Até 5 condomínios", "5 GB", "1.000"], ["Até 10", "10 GB", "2.000"], ["Até 25", "20 GB", "6.000"], ["Até 50", "100 GB", "12.000"], ["Até 100", "200 GB", "21.000"], ["Acima de 100", "500 GB", "30.000"]] },
          det: [["No SIN+", "Os planos começam em R$ 279,90 por mês e vão por faixa: Básico (até 5 condomínios), Essencial (10), Avançado (25), Premium (50), Corporativo (100) e Enterprise (acima de 100). Os valores são sob consulta. Incluídos em todos: cadastros, relatórios, assinatura eletrônica, ocorrências, reservas, receitas, despesas, banco e caixa, boleto com demonstrativo, app do morador e app do síndico."],
            ["No SCC", "Régua de cobrança, assembleia virtual e leitura de água e gás pelo app Omeupredio, integração com todos os bancos e gestão preventiva fazem parte do sistema."],
            ["Cuidado", "Na PRG, o boleto por WhatsApp e o app com a marca da administradora também são vendidos à parte: não use esses dois como argumento. Confirme com o Matheus se o CheckPay e o Alex entram no plano antes de comparar com a SinBox e a Sintia."]],
          perg: "O que vocês pagam hoje no SIN+ inclui todos os módulos, ou tem coisa à parte?" },
        { c: "#1E7A46", t: "O que a gente tem a mais", forca: "Médio", fale: "No SCC tem o bureau de impressão (a PRG imprime e entrega os boletos), a Central de Compras, a Pasta Digital Interativa e o Alex, que responde sobre atas e convenção.",
          det: [["No SIN+", "Não aparece no material deles: bureau de impressão, Central de Compras (cotação com fornecedores e receita para a administradora), prestação de contas com aprovação e comentários do síndico e IA sobre atas e convenção."],
            ["Também tem lá", "Leitura de boleto e nota pela IA (Sintia), parecida com o CheckPay; régua e CRM de cobrança; CondoConta. Então CheckPay e CondoConta NÃO são diferencial contra eles."]],
          perg: "Vocês imprimem os boletos aí, ou alguém imprime e entrega para vocês?" },
        { c: "#9A6A00", t: "Estrutura e tempo de mercado", forca: "Médio", fale: "A PRG está há mais de 30 anos só com sistema para administradora de condomínio, com folha, app e sistema da mesma casa.",
          det: [["No SIN+", "A Icondev é de Cascavel (PR), nasceu em 2011 como startup e diz ter mais de 400 administradoras e 5 mil condomínios."],
            ["Reclame Aqui", "Quase nada: 2 reclamações. Jan/2026 (resolvida): morador reclamou de dados compartilhados e de e-mails não pedidos de uma cooperativa (IBS). 2019: o antigo SIN era um programa instalado, sem desinstalador."],
            ["Cuidado", "Os clientes elogiam o suporte (fila de cerca de 40 segundos). Não ataque o atendimento."]],
          perg: "Há quanto tempo vocês estão no SIN+? O que mais faz falta nele?" }],
      tambem: ["100% na nuvem", "13 bancos por API", "CondoConta", "Boleto com PIX", "Régua de cobrança (e-mail, WhatsApp, SMS e push)", "CRM de cobrança", "IA que lê boleto e nota (Sintia)", "Assembleia virtual", "Assinatura eletrônica", "Portaria e controle de acesso", "Contratos e manutenções", "Suporte rápido"],
      confirmar: ["Folha e eSocial com quem?", "Quais módulos pagam?", "Quanto pagam por mês?", "Imprimem os boletos?", "Usam a CondoConta?"],
      guia: "Concorrentes › Icondev", pergunta: "Icondev (SIN+): o que preciso saber?" },
    "uCondo": { contrato: "A partir de R$ 139 por mês (o preço sobe com o número de unidades). Dizem não ter fidelidade de 12 meses e não cobrar por módulo. A tarifa do boleto (pela iugu) é cobrada só quando o boleto é pago.",
      abre: "A uCondo faz a folha e manda o eSocial dos funcionários dos condomínios, ou isso ainda fica com o contador?",
      onde: { itens: [["Financeiro (boletos, inadimplência, contas a pagar, previsão, prestação de contas)", "uCondo, na nuvem"],
          ["Cobrança dos boletos", "iugu (instituição de pagamento) ou banco do condomínio por CNAB ou integração"],
          ["Conciliação bancária", "importando o arquivo OFX do banco"], ["Folha, eSocial e Reinf", "não aparecem no material deles"],
          ["IA", "Móra: tira dúvidas no WhatsApp, ajuda o gestor no sistema e manda boletos e documentos"],
          ["App do morador", "mais de 30 funções; também é usado em apps de construtora (ex.: Conviver MRV)"], ["Suporte", "WhatsApp, dizem que 24 horas"]],
        perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#5B2A86", t: "Fiscal e DP no mesmo sistema", forca: "Forte",
          mao: "No material da uCondo não aparece folha de pagamento, eSocial, EFD-Reinf nem DIRF. Eles atendem \"administradoras e contadores\", mas a parte fiscal não é citada. Pergunte de onde sai a folha e o eSocial.",
          fale: "Se o eSocial atrasar, quem leva a multa é o condomínio, e quem leva a bronca é a administradora. No SCC, a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo. Vocês não dependem do contador para isso.",
          det: [["Cuidado", "O site não fala, então pergunte antes de afirmar."], ["Se disserem que é com o contador", "\"Então vocês pagam a uCondo e ainda dependem do prazo do contador. Cada mês que ele atrasa, o risco é do condomínio de vocês.\""]],
          perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?" },
        { c: "#2C63DB", t: "Banco do condomínio, baixa sem importar arquivo", forca: "Médio", fale: "Hoje o dinheiro do condomínio passa pela iugu antes de chegar na conta dele, e alguém de vocês importa extrato para conciliar. No SCC, o boleto sai do banco do próprio condomínio, o dinheiro cai direto na conta dele e a baixa é sozinha. O síndico vê o dinheiro na conta do prédio, sem intermediário.",
          det: [["Na uCondo", "A cobrança que eles mais vendem passa pela iugu, uma instituição de pagamento (o dinheiro passa por ela). Também dizem aceitar qualquer banco por CNAB ou integração. A conciliação é feita importando o arquivo OFX do extrato."],
            ["Cuidado", "Não diga que só funciona com a iugu. Pergunte como cai o dinheiro e como dão a baixa."]],
          perg: "Os boletos de vocês passam pela iugu ou saem do banco do condomínio? E a conciliação, alguém importa o extrato?" },
        { c: "#1E7A46", t: "Feito para a rotina da administradora", forca: "Médio", fale: "A uCondo é um app bonito para o morador. A rotina da administradora continua na mão: lançar boleto de fornecedor, montar a prestação de contas, imprimir boleto. No SCC, o fornecedor manda o boleto por e-mail e o sistema lança sozinho, o síndico aprova a prestação de contas na pasta digital e a PRG imprime e entrega os boletos.",
          det: [["Na uCondo", "É uma startup com foco forte no app do morador e na IA (Móra). Atende administradoras, síndicos, condomínios autogeridos e construtoras. Não aparece no material deles: leitura automática de boletos de fornecedor, bureau de impressão, Central de Compras nem prestação de contas com aprovação do síndico."],
            ["Também tem lá", "App com mais de 30 funções, assembleia e votação, reservas, portaria, manutenção preventiva, leitura de água e gás e IA."]],
          perg: "Como chegam os boletos dos fornecedores até o sistema? Alguém lança na mão?" },
        { c: "#E5484D", t: "Atendimento com gente", forca: "Médio", fale: "Cliente da uCondo reclama que não consegue falar com uma pessoa. Na PRG, a administradora liga e fala com gente que conhece condomínio, e o problema é acompanhado até resolver.",
          det: [["Reclame Aqui", "Reputação Boa (7,2), mas nota do consumidor 5,73, 72,7% resolvidas e só 63,6% voltariam a fazer negócio. Relatos: \"não tem canal de comunicação com humano\"; morador sem conseguir entrar no app porque o código de segurança não chega; 2022, senha de acesso enviada com o CPF completo (problema de LGPD); morador cobrado depois de sair do condomínio."],
            ["Cuidado", "Muitas reclamações são de morador confundindo a uCondo com a administradora. Pergunte como é o atendimento para a administradora."]],
          perg: "Quando vocês precisam de ajuda na uCondo, falam com uma pessoa ou com o robô?" }],
      tambem: ["100% na nuvem", "App do morador com mais de 30 funções", "IA Móra (WhatsApp e dentro do sistema)", "Boleto com PIX", "Mais de 50 bancos", "Conciliação por OFX", "Assembleia e votação", "Portaria e encomendas", "Manutenção preventiva", "Leitura de água e gás", "Sem fidelidade de 12 meses"],
      confirmar: ["Folha e eSocial com quem?", "iugu ou banco do condomínio?", "Como fazem a conciliação?", "Quanto pagam por mês?", "Falam com pessoa no suporte?"],
      guia: "Concorrentes › uCondo", pergunta: "uCondo: o que preciso saber?" },
    "Condominizar": { alerta: "O Condominizar VIROU o Winker Pro. Em 14/02/2024 a Winker anunciou a fusão com o Condominizar (a empresa \"Winker Condominizar\" foi aberta em nov/2023, antes do anúncio). O site do Condominizar está fora do ar, \"preparando melhorias\". Quem ainda usa o Condominizar deve ser levado para o Winker Pro.", contrato: "Preço não é público. O site está \"preparando melhorias\" e não mostra planos nem clientes. Empresa pequena: aberta em 2017 em Florianópolis como microempresa individual (de um sócio só). Em fev/2024 a Winker anunciou a fusão com o Condominizar: o sistema virou o Winker Pro. Pergunte se já mudaram de sistema, de contrato ou de preço.",
      abre: "Vocês ainda estão no Condominizar ou já foram para o Winker Pro, depois da fusão com a Winker?",
      onde: { itens: [["Gestão do condomínio (financeiro, pessoas, prestação de contas)", "Portal da Administração (adm.condominizar.com), na nuvem"],
          ["Gestão da própria administradora e nota fiscal dela", "módulo GA (Gestão da Administradora)"],
          ["App", "um app para a administração e um portal para o condômino; depois da fusão, o app é o da Winker (com a marca da administradora)"], ["Depois da fusão", "o sistema virou o Winker Pro (fev/2024)"],
          ["Folha, eSocial e Reinf", "não aparecem no material público"], ["Bancos", "não divulgam quais"]],
        perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#2C63DB", t: "Segurança de que o sistema continua", forca: "Forte",
          mao: "Condominizar: aberta em 13/02/2017, em Florianópolis (SC), como microempresa individual de um sócio (Cristiano Scandolara). No LinkedIn, cerca de 100 seguidores e poucos funcionários. Em 16/11/2023 foi aberta a \"Winker Condominizar Tecnologia para Condomínios\" e, em 14/02/2024, a Winker anunciou a FUSÃO: o Condominizar virou o sistema financeiro da Winker, o Winker Pro. O site do Condominizar está fora, \"preparando melhorias\".",
          fale: "Quando o sistema é de uma empresa muito pequena, ou está passando para outra empresa, quem corre o risco é a administradora: mudança de sistema, de preço e de suporte sem aviso. A PRG está há mais de 30 anos só com sistema para administradora de condomínio.",
          det: [["Como usar", "\"Vocês já migraram para o Winker Pro, ou ainda estão no Condominizar antigo?\" Se ainda não: \"Então a migração vem. Vale olhar agora, com calma, antes de ser obrigado a migrar às pressas, com contrato e preço novos.\" Se já migraram: \"Mudou alguma coisa no suporte ou no preço?\""],
            ["Cuidado", "Não sabemos se o Condominizar antigo vai ser desligado. Fale de mudança e de incerteza, não de fim do sistema."],
            ["Também", "Não aparece no Reclame Aqui. Uma administradora de Vitória (ES), a CECAD, divulga \"o app Condominizar\" como seu (existe também a Condominizar.es Consultoria, de 2019)."]],
          perg: "Vocês já migraram para o Winker Pro, ou ainda estão no Condominizar antigo?" },
        { c: "#5B2A86", t: "Fiscal e DP no mesmo sistema", forca: "Médio",
          mao: "Quase não há informação pública do Condominizar: o site está em reforma e a central de ajuda fala de portal, app e gestão da administradora, mas não de folha, eSocial ou Reinf. Descubra na ligação.",
          fale: "No SCC, a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo.",
          det: [["Cuidado", "Não afirme nada sobre o que eles não fazem. Pergunte e anote na ficha o que a administradora contar: isso vira informação para o time."]],
          perg: "Hoje a folha e o eSocial dos funcionários dos condomínios saem de onde?" },
        { c: "#1E7A46", t: "Banco do condomínio e rotina automática", forca: "Médio", fale: "No SCC, o boleto sai pelo banco do próprio condomínio (todos os bancos tradicionais, Sicredi e Sicoob), a baixa é automática, e o fornecedor manda o boleto por e-mail para o sistema lançar sozinho.",
          det: [["No Condominizar", "Não divulgam com quais bancos integram nem se a baixa e o lançamento de despesas são automáticos."]],
          perg: "Com o banco dos condomínios de vocês, a baixa e o lançamento das despesas saem sozinhos?" }],
      tambem: ["Na nuvem", "App da administração", "Portal do condômino", "Gestão da administradora com nota fiscal (GA)", "Prestação de contas", "Comunicados e mural", "Áreas comuns"],
      confirmar: ["Folha e eSocial com quem?", "Quais bancos?", "Quanto pagam?", "Quem dá o suporte?", "Há quanto tempo usam?"],
      guia: "Concorrentes › Condominizar", pergunta: "Condominizar: o que preciso saber?" },
    "Datadigitos": { art: "a", nomeCurto: "Data Digitus", alerta: "Sistema PARADO NO TEMPO: o site da Data Digitus pede Windows XP, Vista ou 7 e tem rodapé de 2017. O sistema de condomínio (Condomínio Visual) e a folha são programas instalados no servidor da administradora. A folha cita GFIP (que já foi substituída pelo eSocial) e não fala em eSocial nem Reinf.", contrato: "Preço não é público. Dizem vender o sistema completo, sem módulos à parte, e o portal sem custo a mais. Empresa de São Paulo (centro), no mercado desde 1980.",
      abre: "Hoje o sistema de vocês roda instalado no computador daí, ou vocês acessam de qualquer lugar?",
      onde: { itens: [["Gestão do condomínio (financeiro, contas a pagar, bancos, prestação de contas)", "Condomínio Visual, instalado no servidor (Windows ou Linux)"],
          ["Portal do condômino (2ª via e documentos)", "Unycs, na nuvem"], ["Folha de pagamento", "Folha Data Digitus, outro programa instalado"],
          ["eSocial e Reinf", "não aparecem no material deles (a folha cita GPS, GFIP, DARF, RAIS e DIRF)"], ["Cheques e locação", "outros programas da Data Digitus"],
          ["App do morador", "não aparece"]],
        perg: "Hoje o eSocial e a Reinf dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#2C63DB", t: "Sistema moderno, na nuvem", forca: "Forte",
          mao: "O Condomínio Visual é instalado no servidor da administradora. O site da Data Digitus pede Windows XP, Vista ou 7, processador de 1 GHz e 1 GB de memória, e o rodapé é de 2017. Só o portal do condômino (Unycs) é na nuvem. Não aparece app do morador.",
          fale: "O SCC é 100% online: abre de qualquer lugar, sem servidor, sem instalar nada, e o app Omeupredio já vem junto para o síndico e os moradores. Vocês param de depender do computador do escritório.",
          det: [["Como usar", "\"Se o servidor de vocês queimar hoje, o que acontece com o condomínio?\" e \"O síndico consegue ver o extrato do condomínio pelo celular?\""],
            ["Cuidado", "É uma empresa antiga e o cliente pode ter carinho por ela. Fale de modernizar, não de abandonar."]],
          perg: "Hoje o sistema de vocês roda instalado no computador daí, ou vocês acessam de qualquer lugar?" },
        { c: "#5B2A86", t: "eSocial e Reinf sem depender de ninguém", forca: "Forte",
          mao: "A folha da Data Digitus é outro programa instalado. No site, ela gera GPS, GFIP, DARF, RAIS e DIRF, mas não fala em eSocial nem EFD-Reinf. A GFIP já foi substituída pelo eSocial e pela DCTFWeb.",
          fale: "No SCC, a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo. Sem multa por prazo e sem depender do contador.",
          det: [["Cuidado", "O site pode estar desatualizado. Pergunte como eles mandam o eSocial hoje."]],
          perg: "Hoje o eSocial e a Reinf dos condomínios saem de onde?" },
        { c: "#1E7A46", t: "App e automação", forca: "Médio", fale: "No SCC, o app Omeupredio tem mais de 35 funções, o fornecedor manda o boleto por e-mail e o sistema lança sozinho, e a prestação de contas é uma pasta digital interativa.",
          det: [["Na Data Digitus", "Têm portal do condômino com 2ª via e documentos (Unycs), mas não aparece app, lançamento automático de despesas, régua de cobrança nem assembleia virtual."],
            ["Reclame Aqui", "Não aparece no Reclame Aqui."]],
          perg: "Os moradores de vocês têm app? E as despesas, alguém lança na mão?" }],
      tambem: ["Portal do condômino na nuvem (Unycs)", "Contas a pagar e controle bancário", "Troca de arquivos com o banco (CNAB)", "Jurídico", "Vários modelos de prestação de contas", "Folha (programa à parte)", "Sistema vendido completo, sem módulo à parte"],
      confirmar: ["Instalado ou nuvem?", "eSocial com quem?", "Têm app?", "Quanto pagam?", "Há quanto tempo usam?"],
      guia: "Concorrentes › Data Digitus", pergunta: "Data Digitus (Datadigitos): o que preciso saber?" },
    "Syndkos": { contrato: "Preço não é público: dizem ser acessível e cobrado pela quantidade de clientes (condomínios). Demonstração grátis. Adesão e fidelidade não informadas.",
      abre: "Vocês usam o Syndkos junto com os sistemas contábeis da SCI, ou só ele?",
      onde: { itens: [["Gestão dos condomínios (boletos, fluxo de caixa, prestação de contas, documentos)", "Syndkos, 100% web"],
          ["Folha, eSocial e contabilidade", "sistemas contábeis da SCI, separados (o Syndkos não fala disso)"],
          ["Bancos", "integração por API com várias instituições; parceria com a CondoConta"], ["App", "do morador (boletos, reservas, comunicados, documentos)"],
          ["Assembleia", "virtual, com votação online"], ["Quem faz", "SCI Sistemas Contábeis, de Blumenau (SC)"]],
        perg: "Hoje a folha e o eSocial dos condomínios saem do Syndkos ou de outro sistema da SCI?",
        seguir: ["Se for de outro sistema", "No SCC é um sistema só: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf saem direto para o governo, sem passar dado de um sistema para outro."] },
      args: [
        { c: "#5B2A86", t: "Folha e eSocial no mesmo sistema", forca: "Forte",
          mao: "O Syndkos é da SCI Sistemas Contábeis (Blumenau, SC), empresa que faz sistemas para escritórios de contabilidade. A página do Syndkos não fala de folha, eSocial nem Reinf: isso costuma ficar nos sistemas contábeis da SCI, que são outros sistemas. Pergunte de onde sai a folha.",
          fale: "Se a folha e o eSocial saem de outro sistema, vocês alimentam dois sistemas, e quando um número não bate, ninguém sabe em qual está o erro. No SCC é um sistema só: a folha (SFP) é integrada e o eSocial e a Reinf saem direto para o governo. O dado entra uma vez.",
          det: [["Cuidado", "Se a administradora é também contabilidade e usa a SCI para tudo, a integração com a SCI é um ponto forte deles. Aí fale de rotina e app."]],
          perg: "Hoje a folha e o eSocial dos condomínios saem do Syndkos ou de outro sistema da SCI?" },
        { c: "#2C63DB", t: "Feito só para administradora de condomínio", forca: "Médio", fale: "A SCI é especialista em contabilidade, e o Syndkos é um produto novo dela, de 2022. A PRG está há mais de 30 anos fazendo só sistema para administradora de condomínio. Quando vocês pedem algo específico de condomínio, quem atende entende do assunto?",
          det: [["No Syndkos", "A SCI diz trabalhar exclusivamente para o mercado contábil. O Syndkos é recente: o app é de 2022 e a versão 100% web foi lançada em live em 2023. Dizem ter mais de 500 clientes e 10 mil condomínios."]],
          perg: "Há quanto tempo vocês usam o Syndkos? O que ainda falta nele?" },
        { c: "#1E7A46", t: "Rotina da administradora no automático", forca: "Médio", fale: "O Syndkos manda o boleto do morador, mas a despesa do condomínio continua sendo digitada por alguém de vocês. No SCC, o fornecedor manda o boleto por e-mail e o sistema lança sozinho, o síndico aprova a prestação de contas na pasta digital, e a PRG imprime e entrega os boletos. É horas de digitação a menos por mês.",
          det: [["No Syndkos", "A página fala de boletos automáticos, fluxo de caixa, prestação de contas com envio automático de balancetes, documentos, reservas e app. Não aparece leitura automática de boletos de fornecedor, bureau de impressão, Central de Compras nem pasta interativa com aprovação do síndico."],
            ["Também tem lá", "100% web, app, integração bancária por API, assembleia virtual com votação e parceria com a CondoConta. Não use esses como diferencial."],
            ["Reclame Aqui", "Não aparece no Reclame Aqui."]],
          perg: "Como chegam os boletos dos fornecedores até o Syndkos? Alguém lança na mão?" }],
      tambem: ["100% web", "App do morador", "Integração bancária por API", "Parceria com a CondoConta", "Assembleia virtual com votação", "Boletos automáticos", "Prestação de contas e balancetes", "Documentos", "Suporte por telefone, chat e WhatsApp"],
      confirmar: ["Folha e eSocial: Syndkos ou SCI?", "Usam a CondoConta?", "Quanto pagam?", "Como lançam as despesas?", "Há quanto tempo usam?"],
      guia: "Concorrentes › Syndkos", pergunta: "Syndkos (SCI): o que preciso saber?" },
    "ApControle": { nomeCurto: "ap.controle", contrato: "Preço não é público (só demonstração grátis). Adesão e fidelidade não informadas. Empresa pequena de Indaial (SC), a ITM Apps, com o sistema lançado em 21/03/2017.",
      abre: "Hoje a folha, o eSocial e a Reinf dos condomínios saem do ap.controle ou de outro lugar?",
      onde: { itens: [["Receitas, despesas, rateio, boletos e inadimplência", "ap.controle (sistema da administradora)"],
          ["Portaria e controle de acesso", "dentro do sistema"], ["App do morador", "ap.controle Moradores, ou app com a cor e o logo da administradora"],
          ["Assembleia virtual e enquetes", "pelo app"], ["Bancos e conciliação", "não aparecem no material deles"],
          ["Folha, eSocial, Reinf e nota fiscal", "não aparecem no material deles"], ["Suporte", "WhatsApp (47) 3019-6019 e e-mail"]],
        perg: "Hoje a folha, o eSocial e a Reinf dos condomínios saem de onde?",
        seguir: ["Se for com o contador ou em outro sistema", "No SCC isso sai do mesmo sistema: a folha (SFP, da PRG) é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#5B2A86", t: "Fiscal, folha e banco no mesmo sistema", forca: "Forte",
          mao: "O material do ap.controle fala de finanças, rateio, boletos, inadimplência, portaria, app e assembleia. NÃO aparece: folha, eSocial, Reinf, nota fiscal, integração bancária com nome de banco, conciliação nem IA. Pergunte como fazem cada um.",
          fale: "O ap.controle cuida do boleto e do app. O resto, folha, eSocial, Reinf e conciliação do banco, fica com o contador ou numa planilha, e o risco de multa fica com o condomínio. No SCC está tudo no mesmo sistema: a folha é integrada, o eSocial e a Reinf saem direto para o governo e o banco do condomínio dá a baixa sozinho.",
          det: [["Cuidado", "O site é enxuto: pergunte antes de afirmar que não fazem."]],
          perg: "Hoje a folha, o eSocial e a Reinf dos condomínios saem de onde? E a baixa dos boletos, é automática?" },
        { c: "#2C63DB", t: "Estrutura de empresa grande", forca: "Médio", fale: "O ap.controle é de uma empresa pequena, de 2017, e o suporte é por WhatsApp. Quando der problema no fechamento do mês, quem vocês vão ter do outro lado? A PRG está há mais de 30 anos só com sistema para administradora de condomínio, com equipe de suporte própria.",
          det: [["No ap.controle", "Empresa pequena de Indaial (SC), a ITM Apps, com o sistema lançado em 2017. Dizem atender mais de 15 estados e 210 mil unidades. Cerca de 500 seguidores no LinkedIn. Não aparece no Reclame Aqui."],
            ["Também tem lá", "App com a cor e o logo da administradora (vários apps publicados pela ITM Apps), assembleia virtual, enquetes, portaria e reservas. Não use o app com a marca como diferencial."]],
          perg: "Quando vocês precisam de ajuda no ap.controle, quem atende e em quanto tempo resolve?" },
        { c: "#1E7A46", t: "Rotina da administradora no automático", forca: "Médio", fale: "Um app bonito para o morador não tira trabalho da administradora: a despesa continua sendo digitada e a prestação de contas montada na mão. No SCC, o fornecedor manda o boleto por e-mail e o sistema lança sozinho, o síndico aprova a prestação de contas na pasta digital, e a PRG imprime e entrega os boletos.",
          det: [["No ap.controle", "Não aparece leitura automática de boletos de fornecedor, pasta de prestação de contas interativa, Central de Compras nem bureau de impressão."]],
          perg: "Como chegam os boletos dos fornecedores até o sistema? Alguém lança na mão?" }],
      tambem: ["App do morador", "App com a marca da administradora", "Assembleia virtual e enquetes", "Portaria e controle de acesso", "Reservas e ocorrências", "Rateio e relatórios de consumo", "Na nuvem"],
      confirmar: ["Folha e eSocial com quem?", "Quais bancos e baixa automática?", "Quanto pagam?", "Como lançam as despesas?", "Há quanto tempo usam?"],
      guia: "Concorrentes › ap.controle", pergunta: "ap.controle (ApControle): o que preciso saber?" },
    "Almah Condos": { contrato: "A partir de R$ 99 por mês (segundo o B2B Stack). A Almah Conta é anunciada como gratuita.",
      abre: "Hoje a folha e o eSocial dos funcionários dos condomínios de vocês saem de onde?",
      onde: { itens: [["Gestão do condomínio, financeiro, cobrança e prestação de contas", "Almah Condos, na nuvem"],
          ["Conta digital do condomínio", "Almah Conta (opcional, não é obrigatória para ter integração)"], ["IA", "a Mah, dentro do sistema"],
          ["Folha, eSocial e Reinf", "não aparecem no material deles"], ["Portaria", "Grupo Porter, outra empresa do mesmo grupo"]],
        perg: "Hoje a folha, o eSocial e a Reinf dos condomínios saem de onde?",
        seguir: ["Se for em outro sistema ou na contabilidade", "No SCC isso sai do mesmo sistema: a folha é integrada e o eSocial e a Reinf vão direto para o governo."] },
      args: [
        { c: "#5B2A86", t: "Fiscal e DP no mesmo sistema", forca: "Forte", fale: "No SCC, a folha é integrada e o eSocial e a Reinf saem do próprio sistema, direto para o governo. Na Almah, isso não aparece.",
          det: [["Na Almah", "O site fala de financeiro, cobrança, prestação de contas e operação do condomínio. Contabilidade completa, Reinf, eSocial e folha não aparecem em nenhuma página."],
            ["No SCC", "A folha (SFP) é integrada, então o dado entra uma vez só. O eSocial e a EFD-Reinf são gerados e transmitidos direto ao governo, sem entrar em portal."],
            ["O que muda para eles", "Menos sistema paralelo, menos risco de multa por prazo e tudo do condomínio num lugar só."]],
          perg: "E a Reinf, vocês geram no sistema ou em outro lugar?" },
        { c: "#2C63DB", t: "O banco do próprio condomínio", forca: "Médio", fale: "No SCC, o condomínio continua no banco dele, seja banco tradicional, Sicredi ou Sicoob, e a baixa dos boletos é automática do mesmo jeito.",
          det: [["Na Almah", "A Almah Conta é opcional, então eles não obrigam a abrir conta no banco deles (diferente da Superlógica). Mas a lista de bancos da integração não é pública, e a automação forte (baixa na hora, pagamento em lote sem internet banking) é anunciada junto com a Almah Conta."],
            ["No SCC", "Integração bancária com todos os bancos tradicionais e com as cooperativas Sicredi e Sicoob. O dinheiro cai direto na conta do condomínio."],
            ["Cuidado", "Não afirme que eles só funcionam com a Almah Conta. Pergunte. Se disserem que só funciona direito com a Almah Conta, ou que cooperativa não funciona, vira argumento forte."]],
          perg: "Para ter baixa automática e pagar em lote, os condomínios precisam usar a Almah Conta? E quem é de Sicredi ou Sicoob?" },
        { c: "#1E7A46", t: "CondoConta: dinheiro para a adm", forca: "Médio", fale: "Com a CondoConta, quem define a tarifa do boleto é a administradora, e o valor fica com ela. Hoje esse dinheiro fica com o banco.",
          det: [["Na Almah", "A Almah Conta é gratuita, mas o site não fala em receita para a administradora."],
            ["Com a CondoConta", "A administradora escolhe quanto o condomínio paga por boleto e a CondoConta repassa esse valor para ela."],
            ["Exemplo para falar", "Se o condomínio paga R$ 6 por boleto e a administradora define R$ 3: o condomínio economiza R$ 3 e a administradora ganha R$ 3 por boleto. Com 1.000 boletos por mês, são R$ 3.000 todo mês."]],
          perg: "A conta digital que vocês usam hoje deixa algum valor para a administradora?" },
        { c: "#B4410E", t: "Central de Compras e bureau", forca: "Médio", fale: "No SCC, a Central de Compras cota com os fornecedores e ainda pode dar uma porcentagem para a administradora. E a PRG imprime, envelopa e entrega os boletos.",
          det: [["Na Almah", "Nada parecido com central de compras ou impressão de boletos aparece no material deles."],
            ["No SCC", "Central de Compras: compara preços dos fornecedores por item e a administradora pode ganhar uma porcentagem. Bureau: a PRG imprime e entrega os boletos."]],
          perg: "Quando o condomínio precisa de uma obra ou serviço, quem faz as cotações?" },
        { c: "#9A6A00", t: "Mais de 30 anos de mercado", forca: "Médio", fale: "A PRG está há mais de 30 anos no mercado, com um grupo grande por trás. A Almah é de 2017.",
          det: [["Cuidado", "Desde 2024 a Almah faz parte do Grupo Porter, então não é uma empresa pequena e sozinha. Use como reforço, não como argumento principal."]],
          perg: "O que pesa mais para vocês na hora de escolher um sistema: preço, suporte ou o que ele automatiza?" }],
      tambem: ["100% na nuvem", "IA que lê boletos (Mah)", "IA que escreve advertências", "Régua de cobrança automática", "Conta digital própria", "Pagamento em lote", "App com a marca da administradora", "Aprovação no app", "Assembleia virtual", "Manutenções, contratos e apólices", "Boleto no WhatsApp", "NFS-e da administradora"],
      confirmar: ["Reinf e eSocial?", "Folha de pagamento?", "Funciona sem a Almah Conta?", "Sicredi e Sicoob?", "A conta gera receita para vocês?", "Preço por unidade?"],
      guia: "Concorrentes › Almah Condos", pergunta: "Almah Condos: o que preciso saber?" },
  };
  const atRecolhido = () => { try { return localStorage.getItem("at-recolhido") === "1"; } catch { return false; } };
  function blocoAtaque(f) {
    const nomeOf = f.sistema ? nomeSistema(f.sistema) : null, A = nomeOf && ATAQUE[nomeOf];
    if (!A) return "";
    const nome = A.nomeCurto || nomeOf;
    const par = (t) => String(t).split("\n").map((l) => `<p>${esc(l)}</p>`).join("");
    const cards = A.args.map((a) => `<details class="at-arg" style="--c:${a.c}"><summary><div class="at-arg-topo"><h4>${esc(a.t)}</h4><span class="at-forca ${a.forca === "Forte" ? "at-forte" : "at-medio"}">${esc(a.forca)}</span></div>
      ${a.mao || a.tab ? `<div class="at-mao-col">${a.mao ? `<p class="at-mao">${esc(a.mao)}</p>` : ""}${a.tab ? `<div class="at-tab"><b>${esc(a.tab.tit)}</b><table><thead><tr>${a.tab.cab.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${a.tab.linhas.map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : ""}</div>` : ""}<p class="at-fale">${esc(a.fale)}</p><span class="at-mais"><span class="a">Ver mais</span><span class="f">Fechar</span></span></summary>
      <div class="at-abre-corpo">${a.det.map(([k, v]) => `<div class="at-det"><b>${esc(k)}</b>${par(v)}</div>`).join("")}
        <div class="at-perg"><b>Pergunte</b><p>"${esc(a.perg)}"</p>${a.seguir ? `<p class="at-seguir">${esc(a.seguir[0])}: <q>${esc(a.seguir[1])}</q></p>` : ""}</div></div></details>`).join("");
    const chips = (l) => l.map((x) => `<span class="at-chip">${esc(x)}</span>`).join("");
    const d = A.art === "a" ? "da" : "do", n2 = A.art === "a" ? "na" : "no";
    return `<section class="at${atRecolhido() ? " recolhido" : ""}" aria-label="Como ganhar ${d} ${esc(nome)}">
      <div class="at-cab"><div class="at-cab-txt"><p class="at-olho">Na ligação</p><h3 class="at-tit">Como ganhar ${d} <b>${esc(nome)}</b></h3></div>
        <div class="linha-flex"><span class="at-origem"><i></i>Sistema da ficha: ${esc(nome)}</span><button type="button" class="at-recolher" data-acao="at-recolher">${atRecolhido() ? "Mostrar argumentos" : "Recolher"}</button></div></div>
      <div class="at-corpo">
        ${A.alerta ? `<div class="at-alerta"><span>Atenção</span><p>${esc(A.alerta)}</p></div>` : ""}
        <div class="at-abre"><span>Abra com</span><p>"${esc(A.abre)}"</p></div>
        ${A.rapido ? blocoRapido(A, nome, n2) : ""}
        ${A.rapido ? `<details class="at-tudo"><summary><span class="a">Ver argumentos completos</span><span class="f">Fechar argumentos completos</span></summary><div class="at-tudo-corpo">` : ""}
        ${A.contrato ? `<div class="at-contrato"><span>Preço e contrato deles</span><p>${esc(A.contrato)}</p></div>` : ""}
        ${A.onde ? `<div class="at-onde"><b class="at-onde-tit">O que fica onde ${n2} ${esc(nome)}</b><ul>${A.onde.itens.map(([k, v]) => `<li><span>${esc(k)}</span><em>${esc(v)}</em></li>`).join("")}</ul>
          <div class="at-perg"><b>Descubra na ligação</b><p>"${esc(A.onde.perg)}"</p>${A.onde.seguir ? `<p class="at-seguir">${esc(A.onde.seguir[0])}: <q>${esc(A.onde.seguir[1])}</q></p>` : ""}</div></div>` : ""}
        <div class="at-grade">${cards}</div>
        <div class="at-rodape">
          <div class="at-caixa"><b>Eles também têm (não use como diferencial)</b><div class="at-chips">${chips(A.tambem)}</div></div>
          <div class="at-caixa at-caixa-conf"><b>Pergunte antes de afirmar</b><small>Se eles não tiverem, vira argumento forte.</small><div class="at-chips">${chips(A.confirmar)}</div></div>
        </div>
        ${A.rapido ? "</div></details>" : ""}
        <p class="at-fonte"><a href="#" class="at-guia" data-acao="at-guia" data-pergunta="${esc(A.pergunta)}">Estudar tudo sobre ${esc(nome)} no Guia do SDR →</a></p>
      </div></section>`;
  }
  // olhar rápido: lá separado x aqui junto, e falha deles → nossa solução (uma linha cada)
  function blocoRapido(A, nome, n2) {
    const R = A.rapido, li = (xs) => xs.map((x) => `<li>${esc(x)}</li>`).join("");
    return `<div class="at-rap">
      ${R.separado ? `<div class="at-rap-cols"><div class="at-rap-col at-rap-la"><b>${esc(n2 === "na" ? "Na" : "No")} ${esc(nome)}: separado</b><small>cada um é outro produto, pago à parte</small><ul>${li(R.separado)}</ul></div>
        <div class="at-rap-col at-rap-nos"><b>No SCC: junto</b><small>tudo no mesmo sistema</small><ul>${li(R.junto || [])}</ul></div></div>` : ""}
      <div class="at-rap-fs"><div class="at-rap-fs-cab"><span>Falha deles</span><span>Nossa solução</span></div>
        ${R.falhas.map(([f, s, conf]) => `<div class="at-rap-f"><span class="at-rap-x">${esc(f)}${conf ? ' <i class="at-rap-conf" title="Pergunte antes de afirmar">confirme</i>' : ""}</span><span class="at-rap-seta" aria-hidden="true">→</span><span class="at-rap-ok">${esc(s)}</span></div>`).join("")}</div>
    </div>`;
  }
  // "Estudar tudo no Guia": fecha a ficha, abre o Guia em Concorrentes e abre a bolha do sistema
  document.addEventListener("click", (ev) => {
    const a = ev.target.closest?.('[data-acao="at-guia"]'); if (!a) return;
    ev.preventDefault(); ev.stopPropagation();
    fecharGavetas(); S.voltarAtivo = true;
    S.gd.cat = "concorrentes"; S.gd.busca = ""; S.gd.abrirPerg = a.dataset.pergunta;
    S.view = "guia"; S.sel = null; S.selRow = null; render(); window.scrollTo(0, 0);
  }, true);
  // abre a bolha pedida pelo link (espera o Guia carregar)
  function abrirBolhaPendente() {
    const G = S.gd; if (S.view !== "guia" || !G.abrirPerg || !G.itens) return;
    const lis = [...app.querySelectorAll(".upw-sec-bubbles .upw-bub__item")];
    const i = lis.findIndex((li) => li.querySelector("h3")?.textContent.trim() === G.abrirPerg);
    G.abrirPerg = null; if (i < 0) return;
    setTimeout(() => { const b = app.querySelectorAll(".upw-sec-bubbles .upw-bub__bub")[i]; if (b) { b.click(); b.closest(".upw-sec-bubbles")?.scrollIntoView({ block: "start" }); } }, 350);
  }
  // recolher/mostrar o cantinho (vale para todas as fichas, fica lembrado neste navegador)
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest?.('[data-acao="at-recolher"]'); if (!b) return;
    const sec = b.closest(".at"); const fechar = !sec.classList.contains("recolhido");
    sec.classList.toggle("recolhido", fechar); b.textContent = fechar ? "Mostrar argumentos" : "Recolher";
    try { localStorage.setItem("at-recolhido", fechar ? "1" : "0"); } catch { /* sem armazenamento */ }
  });
  function fichaGaveta(f, ro) {
    const L = S.lg, hj = hojeISO(); garantirTextos(f.id);
    const regs = [...(L.porFicha.get(f.id) || [])].reverse();
    const lig = regs.filter((r) => r.tipo !== "anotacao");
    // histórico longo: os 20 mais recentes, e mais 20 a cada clique
    const visiveis = regs.slice(0, L.gvTodos === f.id ? L.gvMostrar || 20 : 20);
    const aberto = regs.some((r) => r.id === L.gvAberto) && visiveis.some((r) => r.id === L.gvAberto) ? L.gvAberto : visiveis[0]?.id;
    const ef = etapaDaFicha(f), semInt = ef.ordem === 5 || ef.ordem === 10 || f.funil === "sem_interesse";
    const passo = ef.ordem != null ? (ef.ordem <= 2 ? 0 : ef.ordem <= 5 ? 1 : ef.ordem <= 11 ? 2 : 3) : { mapeamento: 0, indisponivel: 0, contato: 1, follow_semestral: 1, sem_interesse: 1, demonstracao: 2, contrato: 3 }[f.funil || "mapeamento"];
    const passos = ["Mapeamento", "Contato", "Demonstração", "Contrato"].map((l, i) => `<span class="mc-passo ${i < passo || (i === 3 && passo === 3) ? "feito" : i === passo ? "agora" : ""}"><i></i>${i === passo && ef.ordem != null && ![1, 3, 6, 12].includes(ef.ordem) ? esc(ef.nome) : i === 1 && semInt ? "Sem interesse" : l}</span>`).join("");
    const demoFut = f.demo_em && f.etapa === "demo_agendada" && diaDe(f.demo_em) >= hj ? f.demo_em : null;
    const primeiro = regs.length ? regs[regs.length - 1].data : null, ultimo = regs[0]?.data;
    const terceiro = demoFut ? [diasEntre(hj, diaDe(demoFut)), diasEntre(hj, diaDe(demoFut)) === 1 ? "dia para a demo" : "dias para a demo"]
      : f.retorno_em && diaDe(f.retorno_em) >= hj ? [diasEntre(hj, diaDe(f.retorno_em)), diasEntre(hj, diaDe(f.retorno_em)) === 1 ? "dia para o retorno" : "dias para o retorno"]
      : ultimo ? [diasEntre(ultimo, hj), diasEntre(ultimo, hj) === 1 ? "dia sem contato" : "dias sem contato"] : [0, "dias sem contato"];
    const conversa = primeiro ? diasEntre(primeiro, hj) : 0;
    const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
    const I = { cidade: ic('<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'), pessoa: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'), tel: ic('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'), email: ic('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'), fone: ic('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>'), relogio: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'), wpp: ic('<path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z"/>'), nota: ic('<path d="M5 4h10l4 4v12H5z"/><path d="M9 12h6M9 16h4"/>'), predio: ic('<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2"/>') };
    const dados = [
      ["cidade", "Cidade", [f.cidade, f.uf].filter(Boolean).join(" - ")],
      ["predio", "Sistema usado", f.sistema],
      ["nota", "CNPJ", fmtCnpj(String(f.cnpj || "").replace(/\D/g, "")) || f.cnpj],
      ["predio", "Condomínios", f.qtd_condominios ? fmtN(f.qtd_condominios) : ""],
      ["predio", "Unidades", f.qtd_unidades ? fmtN(f.qtd_unidades) : ""],
      ["pessoa", "Responsável", f.responsavel],
      ["tel", "Número do responsável", f.numero_responsavel],
      ["relogio", "Melhor horário", f.melhor_horario],
      ["fone", "Atendente", f.atendente],
      ["tel", "Telefones", f.telefones],
      ["wpp", "WhatsApp", f.whatsapp],
      ["email", "E-mail", f.email],
      ["relogio", "Funcionamento", f.horario_funcionamento],
      ["relogio", "Demonstração", f.demo_em ? `${dataHoraBR(f.demo_em)} · ${f.demo_formato === "presencial" ? "presencial" : "virtual"}` : ""],
      ["nota", "Contrato fechado em", f.contrato_em ? ddmmaaaa(String(f.contrato_em).slice(0, 10)) : ""],
      ["nota", "Na carteira desde", f.criado_em ? ddmmaaaa(localSP(f.criado_em).slice(0, 10)) : ""],
      ["nota", "Informações adicionais", f.observacoes, false, true],
    ].filter((d) => d[2]).map(([i, l, v, html, largo]) => `<div class="mc-dado ${largo ? "mc-largo-sempre" : ""}"><span>${I[i]}${l}</span><b>${html ? v : esc(v)}</b></div>`).join("");
    const donosBloco = `<div class="mc-dado mc-largo-sempre fc-donos" id="fc-donos-${f.id}" ${donosHtml(f.id) ? "" : "hidden"}><span>${I.pessoa}Responsáveis e donos</span><b>${donosHtml(f.id)}</b></div>`;
    const proximo = demoFut ? `Demonstração ${f.demo_formato === "presencial" ? "presencial" : "virtual"} ${quandoTxt(demoFut).toLowerCase().replace(" · ", " às ")}.`
      : f.retorno_em ? `${diaDe(f.retorno_em) < hj ? "Retorno atrasado: era" : "Ligar de novo"} ${quandoTxt(f.retorno_em).toLowerCase().replace(" · ", " às ")}${f.retorno_nota ? `. ${f.retorno_nota}` : ""}.`
      : (ef.ordem != null ? ef.negocio?.status === "ganho" || passo === 3 : f.funil === "contrato") ? "Contrato fechado. Agora é com o time de implantação." : "Nenhum próximo passo marcado ainda.";
    const atrasado = f.retorno_em && diaDe(f.retorno_em) < hj;
    const filtro = L.histFiltro?.f === f.id ? L.histFiltro.v : "todas";
    const itens = visiveis.map((r) => {
      const v = visualReg(r), h = horaReg(r), q = `${ddmm(r.data)}${h ? ` às ${h}` : ""}`;
      const ds = r.detalhes?.length ? r.detalhes : r.detalhe ? [r.detalhe] : [];
      const chips = [r.canal ? CANAL[r.canal] : r.tipo === "anotacao" ? "" : CANAL.ligacao, ...ds.map((k) => NOME_BOTAO[k] || k), ...(r.envio || []).map((k) => `Apresentação por ${ENVIO[k] || k}`)];
      const meta = [contaComoContato(r) ? (r.nova ? "Contato novo" : "Follow-up") : { sem_contato: "Sem contato", demo_realizada: "Demonstração", contrato: "Contrato", anotacao: "Anotação" }[r.tipo] || "Registro", L.dono === "todos" ? nomePessoa(r.usuario_id) : ""].filter(Boolean).join(" · ");
      return `<li class="fc-reg" data-cat="${v.cat}" data-cor="${v.cor}" ${filtro !== "todas" && filtro !== v.cat ? "hidden" : ""}><details ${r.id === aberto ? "open" : ""} data-id="${r.id}">
        <summary><span class="fc-reg-quando">${esc(q)}</span><span class="fc-reg-tit">${r.texto === undefined ? `<span class="mc-esq-tit" data-texto="${r.id}"></span>` : esc(tituloReg(r))}</span><span class="fc-reg-selo">${esc(v.selo)}</span></summary>
        <div class="fc-reg-corpo"><div class="mc-chips">${chips.filter(Boolean).map((c) => `<span class="mc-chip">${esc(c)}</span>`).join("")}</div>
          <span class="mc-meta">${esc(meta)}</span>
          ${!ro && L.editar === r.id && r.texto !== undefined ? formEditarReg(r) : r.texto === undefined ? TEXTO_CARREGANDO(r.id) : textoReg(r)}
          ${ro || L.editar === r.id ? "" : `<div class="mc-rodape"><button type="button" class="fc-editar" data-acao="lg-editar-reg" data-id="${r.id}">Editar</button><button type="button" class="fc-apagar" data-acao="lg-apagar-reg" data-id="${r.id}">${L.apagar === r.id ? "Confirmar: apagar este registro" : "Apagar"}</button></div>`}</div>
      </details></li>`;
    }).join("");
    const filtros = [["todas", "Todos"], ["conversa", "Conversas"], ["sem", "Sem contato"], ["demo", "Demos"]].map(([k, l]) => `<button type="button" class="fc-filtro" data-acao="fc-filtro" data-v="${k}" data-ficha="${f.id}" aria-pressed="${k === filtro}">${l}</button>`).join("");
    L.gvVisto = f.id;
    return `<section class="fc" aria-label="Ficha de ${esc(f.nome)}">
      <div class="fc-barra"><button type="button" class="fc-voltar" data-acao="voltar">← Voltar</button></div>
      <header class="fc-cab">
        <div class="fc-id">
          <p class="fc-olho">Ficha da administradora${ro ? ` · ${esc(nomePessoa(f.usuario_id))}` : ""}</p>
          <h2 class="fc-nome">${esc(f.nome)}</h2>
          <div class="fc-selos"><span class="fc-selo fc-selo-etapa">${esc(ef.nome)}</span>${f.cidade ? `<span class="fc-selo">${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}</span>` : ""}${ef.negocio?.valor ? `<span class="fc-selo">${moeda(ef.negocio.valor)}</span>` : ""}${f.sistema ? `<span class="fc-selo">${esc(f.sistema)}</span>` : ""}${f.qtd_condominios ? `<span class="fc-selo">${fmtN(f.qtd_condominios)} condomínios</span>` : ""}${fezDemo(f) && f.funil !== "demonstracao" ? '<span class="fc-selo">Fez demonstração</span>' : ""}</div>
        </div>
        <div class="fc-lado">
          ${demoFut ? `<div class="fc-demo-prox"><span class="fc-prox-k">Próxima demonstração</span><p>${esc(quandoTxt(demoFut).replace(" · ", " às "))} · ${f.demo_formato === "presencial" ? "presencial" : "virtual"}</p></div>` : ""}
          <div class="fc-ret-card ${atrasado ? "fc-ret-atrasado" : ""}" id="fc-ret-${f.id}">${retCardHtml(f, ro)}</div>
          ${ro ? "" : `<div class="fc-acoes-card"><span class="fc-prox-k">Registrar ou fazer</span><div class="fc-prox-acoes"><button type="button" class="btn btn-primario" data-acao="lg-registrar" data-v="contato">Registrar contato</button><button type="button" class="btn btn-sec" data-acao="lg-registrar" data-v="retorno">Marcar retorno</button><button type="button" class="btn btn-sec" data-acao="lg-registrar" data-v="demo">Agendar demo</button><button type="button" class="btn btn-sec" data-acao="lg-registrar" data-v="envio">Enviar apresentação</button><button type="button" class="btn btn-sec" data-acao="lg-registrar" data-v="dados">Editar cadastro</button></div></div>`}
        </div>
      </header>
      <div class="fc-faixa">
        <div class="mc-jornada" style="--mc-passo: ${passo}" aria-label="Etapa atual: ${esc(ef.nome)}">${passos}</div>
        <div class="fc-numeros">
          <div><b>${lig.length}</b><span>${lig.length === 1 ? "contato" : "contatos"}</span></div>
          <div><b>${conversa}</b><span>${conversa === 1 ? "dia de conversa" : "dias de conversa"}</span></div>
          <div><b>${terceiro[0]}</b><span>${terceiro[1]}</span></div>
        </div>
        ${ro || !S.vd.carregado ? "" : `<label class="fc-etapa">Etapa no funil SCC ${seletorEtapa(f, "")}</label>`}
      </div>
      <div class="fc-grade fc-grade-topo">
          ${(() => { const reg = garantirFx(f.id); return blocoCanais(f, reg.emp, reg.contatos, reg.estado === "carregando"); })()}
          <div class="fc-cartao fc-dados-cartao"><h3 class="fc-tit">Dados</h3><div class="mc-dados">${dados}${donosBloco}</div></div>
      </div>
      <div class="fc-grade fc-grade-baixo fc-grade-so-hist">
        <section class="fc-cartao fc-hist" aria-label="Histórico de contatos">
          <div class="fc-hist-cab"><h3 class="fc-tit">Histórico</h3>${regs.length ? `<div class="fc-filtros" role="group" aria-label="Filtrar contatos">${filtros}</div>` : ""}</div>
          ${regs.length ? `<ol class="fc-lista">${itens}</ol>${regs.length > visiveis.length ? `<button type="button" class="fc-mais" data-acao="lg-gv-todos" data-id="${f.id}">Ver mais ${fmtN(Math.min(20, regs.length - visiveis.length))} contatos antigos (faltam ${fmtN(regs.length - visiveis.length)})</button>` : ""}`
          : `<p class="fc-vazio">Nenhum contato registrado ainda. Cada contato que você registrar aparece aqui.</p>`}
        </section>
      </div>${blocoAtaque(f)}</section>`;
  }
  function painelFicha() {
    const L = S.lg;
    if (L.novo) return `<aside class="cartao painel painel-lg" aria-label="Nova administradora"><button type="button" class="mini fechar-painel" data-acao="lg-fechar">Fechar ✕</button><div class="pilha"><h2>Nova administradora</h2><span class="t13 fraco">Preencha o que souber. Se já estiver ligando, registre o contato no mesmo lugar.</span></div>${formLigacao(null)}</aside>`;
    const f = L.sel && L.fichaPorId.get(L.sel);
    if (!f) return `<aside class="cartao painel painel-lg" data-vazio="true"><div class="painel-vazio"><span class="painel-vazio-icone">${ICONE.busca}</span><b>Nenhuma administradora aberta</b><span class="fraco t13">Clique numa administradora da lista para ver a ficha, o histórico e registrar um contato.</span></div></aside>`;
    const ro = f.usuario_id !== S.user.id;
    if (L.registrar !== f.id) return `<aside class="cartao painel painel-lg ficha-clara" aria-label="Ficha da administradora"><button type="button" class="mini fechar-painel" data-acao="lg-fechar">Fechar ✕</button>${fichaGaveta(f, ro)}</aside>`;
    const regs = [...(L.porFicha.get(f.id) || [])].reverse();
    const { nome: el, cor: ec } = etapaDaFicha(f);
    const tels = String(f.telefones || "").split(/[|,/]| e /).map((t) => t.trim()).filter((t) => t.replace(/\D/g, "").length >= 10);
    const wpp = String(f.whatsapp || "").replace(/\D/g, "");
    const links = (wpp.length >= 10 ? `<a class="mini mini-ok" target="_blank" rel="noopener" href="https://wa.me/55${wpp.slice(-11)}">WhatsApp ${esc(f.whatsapp)}</a>` : "") + tels.slice(0, 3).map((t) => { const n = t.replace(/\D/g, ""); return `<a class="mini" href="tel:+55${n}">Ligar ${esc(t.replace(/\s*(wpp|whats.*|google)\s*$/i, ""))}</a>${/^\d{2}9/.test(n) ? `<a class="mini mini-ok" target="_blank" rel="noopener" href="https://wa.me/55${n}">WhatsApp</a>` : ""}`; }).join("");
    if (ro) return `<aside class="cartao painel painel-lg" aria-label="Ficha da administradora">
      <button type="button" class="mini fechar-painel" data-acao="lg-fechar">Fechar ✕</button>
      <button type="button" class="mini mc-voltar" data-acao="lg-voltar-ficha">← Voltar à ficha</button>
      <div class="pilha"><span class="t11 fraco" style="font-weight:700;text-transform:uppercase;letter-spacing:.05em">Ficha da administradora · ${esc(nomePessoa(f.usuario_id))}</span><h2>${esc(f.nome)}</h2><span class="linha-flex" style="gap:6px"><span class="selo ${ec}">${el}</span></span></div>
      <details class="lg-bloco" open><summary><b>Dados da administradora</b></summary>${camposDados(f, true)}</details>
    </aside>`;
    return `<aside class="cartao painel painel-lg rg-painel-lg" aria-label="Ficha da administradora">
      <button type="button" class="mini fechar-painel" data-acao="lg-fechar">Fechar ✕</button>
      <div class="rg-cab">
        <div class="pilha" style="gap:6px;min-width:0">
          <button type="button" class="rg-voltar" data-acao="lg-voltar-ficha">← Ficha da administradora</button>
          <h2>${esc(f.nome)}</h2>
          <span class="linha-flex" style="gap:6px;align-items:center"><span class="t13 fraco">${esc([f.cidade, f.uf].filter(Boolean).join(" - ") || "Cidade não informada")}</span>${f.sistema ? `<span class="selo s-sis">${esc(f.sistema)}</span>` : ""}${f.demo_em ? `<span class="selo s-roxo">Demo ${esc(dataHoraBR(f.demo_em))}</span>` : ""}${f.retorno_em ? celulaRetorno(f) : ""}${f.retorno_nota && f.retorno_em ? `<span class="t12 fraco">${esc(f.retorno_nota)}</span>` : ""}</span>
        </div>
        <div class="rg-cab-dir">
          ${links ? `<span class="linha-flex" style="gap:6px;justify-content:flex-end">${links}</span>` : ""}
          ${S.vd.carregado ? `<label class="rg-etapa-sel"><span>Etapa no funil SCC</span>${seletorEtapa(f, "input", "fx-etapa")}</label>` : ""}
        </div>
      </div>
      ${formLigacao(f)}
      <div class="acoes-painel"><button type="button" class="btn btn-perigo" data-acao="lg-apagar-ficha" data-id="${f.id}">${L.apagar === f.id ? "Clique de novo para apagar" : "Apagar ficha"}</button></div>
    </aside>`;
  }

  const igual = (k, a, b) => (k.endsWith("_em") && k !== "contrato_em" ? localSP(a) === localSP(b) : (a ?? null) === (b ?? null));
  async function salvarTudo(form, modo) {
    const L = S.lg, fd = new FormData(form), mapa = form.dataset.origem === "mapa";
    const f = form.dataset.ficha ? L.fichaPorId.get(form.dataset.ficha) : mapa ? null : L.novo ? null : L.fichaPorId.get(L.sel);
    const d = {};
    for (const [k] of CAMPOS) { const v = String(fd.get(k) ?? "").trim(); d[k] = k.startsWith("qtd_") ? (v === "" ? null : Math.max(0, parseInt(v, 10) || 0)) : (v || null); }
    if (form.elements.sistema?.tagName === "SELECT") {
      if (form.elements.sistema.value === "__outro" && !String(form.elements.sistema_outro?.value || "").trim()) { toast("Escreva o nome do sistema."); irPasso(form, "dados", true); form.elements.sistema_outro?.focus(); return; }
      d.sistema = sistemaDoForm(form);
    }
    if (d.cnpj) d.cnpj = d.cnpj.replace(/\D/g, "") || null;
    const PS = lerPessoas(form);
    if (PS && !PS.mexeu) { d.responsavel = f?.responsavel ?? null; d.numero_responsavel = f?.numero_responsavel ?? null; }
    else if (PS) {
      const semNome = PS.pessoas.find((x) => !x.nome);
      if (semNome) { toast("Escreva o nome de cada pessoa, ou tire a linha."); irPasso(form, "dados", true); semNome.linha.querySelector('[name="ps_nome"]')?.focus(); return; }
      const pr = PS.pessoas.find((x) => x.principal);
      d.responsavel = pr?.nome || null; d.numero_responsavel = pr?.tel || null;
    }
    d.observacoes = String(fd.get("observacoes") || "").trim() || null;
    const demo = String(fd.get("demo_em") || ""); d.demo_em = demo ? demo + ":00-03:00" : null;
    d.demo_formato = fd.get("demo_formato") || "virtual"; d.contrato_em = fd.get("contrato_em") || null; d.contato_anterior = fd.get("contato_anterior") === "on";
    const rd = String(fd.get("retorno_data") || ""), rh = String(fd.get("retorno_hora") || "");
    d.retorno_em = rd ? tsSP(rd, rh) : null;
    d.retorno_nota = rd ? (String(fd.get("retorno_nota") || "").trim() || null) : null;
    if (!d.nome) { toast("Informe o nome da administradora."); irPasso(form, "dados", true); $("#fx-nome")?.focus(); return; }

    const marcados = modo === "ligacao" ? fd.getAll("res").map(String) : [];
    const envio = modo === "ligacao" ? fd.getAll("envio").map(String) : [];
    // só marcou o envio da apresentação: conta como conversa
    if (envio.length && !marcados.length) marcados.push("conversou");
    const escolhidos = BOTOES.filter((b) => marcados.includes(b[0]));
    const res = escolhidos.length ? [...escolhidos].sort((a, b) => PRIORIDADE.indexOf(a[2]) - PRIORIDADE.indexOf(b[2]))[0] : null;
    let demoDia = null;
    const data0 = String(fd.get("data") || "") || hojeISO(), texto = String(fd.get("texto") || "").trim() || null;
    if (modo === "ligacao") {
      if (!res) { toast("Escolha o que aconteceu no contato."); form.querySelector('[name="res"]')?.focus(); return; }
      if (escolhidos.length === 1 && res[0] === "anotacao" && !texto) { toast("Escreva a anotação."); $("#rg-texto")?.focus(); return; }
      if (marcados.includes("pediu_retorno") && !rd) { toast("Marque o dia de ligar de novo."); if (form.hasAttribute("data-aba")) irPasso(form, "retorno", true); $("#rt-data")?.focus(); return; }
      // o contato de hoje cumpre o retorno que vencia hoje (ou antes), a não ser que ela tenha marcado outro
      const orig = String(fd.get("retorno_orig") || "");
      if (orig && rd && localSP(d.retorno_em) === orig && orig.slice(0, 10) <= hojeISO()) { d.retorno_em = null; d.retorno_nota = null; }
      if (escolhidos.some((b) => b[2] === "demo_agendada") && fd.get("rg_demo_em")) { d.demo_em = fd.get("rg_demo_em") + ":00-03:00"; d.demo_formato = fd.get("rg_formato") || "virtual"; }
      if (escolhidos.some((b) => b[2] === "demo_realizada")) {
        const falta = faltaDemo(form);
        if (falta.length) { toast(`Para a demonstração entrar no painel, preencha: ${falta.map((x) => x[1]).join(", ")}.`); if (falta[0][0] !== "rg_demo_em") irPasso(form, "dados", true); (form.elements[falta[0][0]] || form.querySelector(`#fx-${falta[0][0]}`))?.focus?.(); return; }
        const dm = String(fd.get("rg_demo_em")); d.demo_em = dm + ":00-03:00"; d.demo_formato = fd.get("rg_formato") || "virtual";
        demoDia = dm.slice(0, 10);
      }
    }
    // negativa: ela escolhe o destino; o follow-up semestral marca o próximo contato
    const negDest = modo === "ligacao" && res?.[2] === "negativa" ? String(fd.get("neg_destino") || "") : "";
    if (modo === "ligacao" && res?.[2] === "negativa") {
      if (!negDest) { toast("Escolha para onde vai a negativa: Follow-up semestral ou Sem interesse."); form.querySelector('[name="neg_destino"]')?.focus(); return; }
      if (negDest === "follow") {
        const nd = String(fd.get("neg_retorno") || "");
        if (!nd || nd < hojeISO()) { toast("Escolha a data do próximo contato."); $("#rg-neg-data")?.focus(); return; }
        d.retorno_em = tsSP(nd, "09:00"); d.retorno_nota = "Follow-up semestral";
      } else { d.retorno_em = null; d.retorno_nota = null; }
    }
    if (modo === "tirar") { d.retorno_em = null; d.retorno_nota = null; }
    if (modo === "retorno" && !rd) { toast("Escolha o dia do próximo contato."); $("#rt-data")?.focus(); return; }
    if (modo === "retorno" && rd === hojeISO() && new Date(d.retorno_em).getTime() < Date.now() - 60e3) { toast(rh ? "Esse horário de hoje já passou. Escolha um horário mais tarde." : "Para hoje, escolha a hora."); $("#rt-hora")?.focus(); return; }
    if (d.retorno_em && (modo === "dados" || modo === "retorno") && diaDe(d.retorno_em) < hojeISO() && !(f && igual("retorno_em", f.retorno_em, d.retorno_em))) { toast("O dia de ligar de novo já passou. Escolha hoje ou outro dia."); $("#rt-data")?.focus(); return; }
    if (!f) {
      const dup = L.fichas.find((x) => x.usuario_id === S.user.id && ((d.cnpj && x.cnpj === d.cnpj) || norm(x.nome) === norm(d.nome)));
      if (dup) { toast("Essa administradora já tem ficha. Abri a ficha dela."); if (mapa) { abrirFicha(dup.id); return; } L.novo = false; L.sel = dup.id; render(); return; }
    }
    form.querySelectorAll("button[type=submit]").forEach((b) => (b.disabled = true));
    try {
      let id = f?.id;
      if (!f) {
        const { data: nf, error } = await sb.from("fichas").insert({ ...d, usuario_id: S.user.id }).select().single(); if (error) throw error;
        L.fichas.push(nf); id = nf.id;
      } else {
        const mudou = {}; for (const k of Object.keys(d)) if (!igual(k, f[k], d[k])) mudou[k] = d[k];
        if (Object.keys(mudou).length) { const { error } = await sb.from("fichas").update(mudou).eq("id", id); if (error) throw error; }
      }
      await sincronizarPessoas(id, PS);
      let novo = null;
      if (res) {
        const { data: r, error } = await sb.from("registros").insert({ ficha_id: id, usuario_id: S.user.id, data: res[2] === "demo_realizada" && demoDia && demoDia <= hojeISO() ? demoDia : data0, tipo: res[2], detalhe: escolhidos.length === 1 ? res[3] : null, detalhes: escolhidos.map((b) => b[0]).concat(negDest === "follow" ? ["follow_semestral"] : negDest === "sem" ? ["sem_interesse"] : []), envio: envio.length ? envio : null, canal: fd.get("canal") || "ligacao", texto, apresentador: res[2] === "demo_realizada" ? String(fd.get("rg_apresentador") || "Leonardo") : null }).select().single(); if (error) throw error;
        L.regs.push(r); novo = r;
      }
      const { data: nf } = await sb.from("fichas").select(COLS_FICHA).eq("id", id).single();
      if (nf) L.fichas[L.fichas.findIndex((x) => x.id === nf.id)] = nf;
      const abas = form.hasAttribute("data-aba");
      const contatoSujo = abas && !!(form.querySelector('[name="res"]:checked') || String(form.elements.texto?.value || "").trim() || form.querySelector('[name="envio"]:checked'));
      if (abas && f && nf && (modo === "dados" || modo === "retorno" || modo === "tirar")) {
        derivar(); carregarAgenda();
        const msg = modo === "dados" ? "Cadastro salvo." : nf.retorno_em ? `Retorno agendado: ${quandoTxt(nf.retorno_em).toLowerCase()}.` : "Retorno tirado da agenda.";
        if (!contatoSujo) { L.registrar = null; L.passo = null; toast(msg); render(); return; }
        // tem um contato começado: salva só esta parte e deixa o resto como está
        const box = form.querySelector("#rg-ligar"); if (box && modo !== "dados") box.outerHTML = blocoProximo(nf);
        if (form.elements.retorno_orig) form.elements.retorno_orig.value = nf.retorno_em ? localSP(nf.retorno_em) : "";
        form.querySelectorAll("button[type=submit]").forEach((b) => (b.disabled = false));
        irPasso(form, "contato", true); form.querySelector("#rg-ligar")?.classList.add("px-salvo");
        toast(`${msg} O contato que você começou continua aqui.`);
        return;
      }
      if ((modo === "retorno" || modo === "tirar") && f && nf) {
        derivar(); carregarAgenda();
        const box = form.querySelector("#rg-ligar"); if (box) { box.outerHTML = blocoProximo(nf); form.querySelector("#rg-ligar")?.classList.add("px-salvo"); }
        if (form.elements.retorno_orig) form.elements.retorno_orig.value = nf.retorno_em ? localSP(nf.retorno_em) : "";
        form.querySelectorAll("button[type=submit]").forEach((b) => (b.disabled = false));
        toast(nf.retorno_em ? `Retorno agendado: ${quandoTxt(nf.retorno_em).toLowerCase()}.` : "Retorno tirado da agenda.");
        return;
      }
      if (!mapa) { L.novo = false; L.sel = id; L.registrar = null; if (novo) L.gvAberto = novo.id; }
      L.passo = null;
      // "Salvar e marcar retorno": salvou o contato, abre a aba Retorno da mesma administradora
      if (!mapa && form.dataset.depois === "retorno" && form.hasAttribute("data-aba")) { L.registrar = id; L.passo = { k: id, v: "retorno" }; }
      derivar(); form.dataset.sujo = "";
      const salvo = novo && L.regs.find((x) => x.id === novo.id);
      // baixa de um retorno que vencia hoje (ou antes): recompensa na tela; se veio do "Já falei" da Agenda, volta para ela
      const eraDeHoje = f?.retorno_em && diaDe(f.retorno_em) <= hojeISO() && !(nf?.retorno_em && diaDe(nf.retorno_em) <= hojeISO() && nf.retorno_em === f.retorno_em);
      if (novo && eraDeHoje && salvo?.tipo !== "demo_realizada") {
        const voltar = S.ag?.jaFalei === id; if (S.ag) S.ag.jaFalei = null;
        setTimeout(() => { recompensa(); if (voltar && S.view === "adms") { L.sel = null; L.registrar = null; S.view = "agenda"; render(); } }, 60);
      }
      toast(!salvo && modo === "retorno" ? `Ficha criada · retorno ${quandoTxt(nf?.retorno_em || d.retorno_em).toLowerCase()}.` : salvo ? (contaComoContato(salvo) ? `Salvo como ${salvo.nova ? "contato novo" : "follow-up"}${nf?.retorno_em ? ` · ligar de novo ${quandoTxt(nf.retorno_em).toLowerCase()}` : ""}.` : salvo.tipo === "sem_contato" ? "Salvo como sem contato." : "Registro salvo.") : f ? "Dados salvos." : "Ficha criada.");
      carregarAgenda();
      // demonstração realizada: vai direto para o Painel de Demonstrações Realizadas, com o cartão novo em destaque
      if (salvo?.tipo === "demo_realizada") {
        recarregarNegociosDaFicha(id);
        const total = acumulado(hojeISO()).demos.length;
        S.view = "relatorios"; S.rl.periodo = "semana"; S.rl.ref = hojeISO(); L.sel = null; L.registrar = null; S.sel = null; S.selRow = null;
        render();
        const card = document.querySelector(`.rel-painel-demos [data-ficha="${id}"]`);
        if (card) { card.classList.add("rel-card-novo"); card.scrollIntoView({ behavior: "smooth", block: "center" }); }
        toast(`Demonstração registrada. Agora são ${fmtN(total)} demonstrações realizadas.`);
        return;
      }
      recarregarNegociosDaFicha(id).then(async () => { if (negDest) await destinoNegativa(id, negDest); render(); });
      if (mapa) {
        L.proxima = fd.get("proxima") === "on";
        const prox = L.proxima && modo === "ligacao" ? proximaEmpresa(form.dataset.cnpj) : null;
        if (prox) { await selecionar(prox); document.querySelector(".painel")?.scrollTo(0, 0); return; }
      }
      render();
    } catch (e) {
      console.error(e); toast("Não foi possível salvar. Tente de novo.");
      form.querySelectorAll("button[type=submit]").forEach((b) => (b.disabled = false));
    }
  }
  const fichaDoCnpj = (cnpj) => S.lg.fichas.find((x) => x.usuario_id === S.user.id && x.cnpj === cnpj);
  const contatadaHoje = (cnpj) => { const f = fichaDoCnpj(cnpj); return !!f && (S.lg.porFicha.get(f.id) || []).some((r) => r.data === hojeISO()); };
  function proximaEmpresa(cnpj) {
    const lista = filtrados(S.rows), i = lista.findIndex((r) => r.cnpj === cnpj);
    for (let j = i + 1; j < lista.length; j++) if (!contatadaHoje(lista[j].cnpj)) return lista[j].cnpj;
    return null;
  }
  // No Mapeamento: a ficha abre ao lado da empresa e o contato entra direto nas ligações do dia
  function blocoLigacaoMapa(r) {
    const L = S.lg;
    if (L.dono && L.dono !== S.user.id) { L.dono = null; L.carregado = false; }
    if (!L.carregado) { if (!L.carregando) carregarLig(); return `<div class="caixa-cinza"><span class="t13 fraco">Abrindo a ficha…</span></div>`; }
    const f = fichaDoCnpj(r.cnpj), soc = S.socios.get(r.cnpj_basico) || []; if (f) garantirTextos(f.id);
    const wB = wppEmpresa(r);
    const base = f || { nome: nomeEmp(r), telefones: [r.telefone1, r.telefone2].filter(Boolean).join(" / ") || null, whatsapp: wB?.origem === "site" ? fmtTel(nacional(wB.n)) : null, email: r.email || null, cidade: r.municipio ? titulo(r.municipio) : null, uf: r.uf || null, sistema: sistemaDe(r).nome || null, cnpj: r.cnpj };
    const regs = f ? [...(L.porFicha.get(f.id) || [])].reverse() : [];
    const resumo = f ? `<div class="caixa-cinza"><div class="linha-flex" style="justify-content:space-between"><b class="t13">Já está nas suas administradoras</b><button type="button" class="mini" data-acao="lg-abrir" data-id="${f.id}">Ver ficha completa</button></div>
        <span class="linha-flex" style="gap:6px"><span class="selo ${etapaDaFicha(f).cor}">${esc(etapaDaFicha(f).nome)}</span>${f.retorno_em ? celulaRetorno(f) : ""}</span>
        ${regs.slice(0, 3).map((x) => `<span class="t12"><b class="num">${ddmm(x.data)}</b> · ${esc(rotuloReg(x))}${x.texto ? ` · <span class="fraco">${esc(x.texto.length > 110 ? x.texto.slice(0, 110) + "…" : x.texto)}</span>` : ""}</span>`).join("")}${regs.length > 3 ? `<span class="t12 fraco">e mais ${regs.length - 3} no histórico</span>` : ""}</div>`
      : soc.length ? `<span class="t12 fraco">Sócio${soc.length > 1 ? "s" : ""} na Receita: <b>${esc(soc.slice(0, 3).map((x) => titulo(x.nome)).join(", "))}</b></span>` : "";
    return `<div class="pilha" style="gap:12px">${resumo}${formLigacao(base, { cnpj: r.cnpj })}</div>`;
  }
  async function abrirFicha(id, dono) {
    S.voltarAtivo = true;
    const L = S.lg;
    if (dono && dono !== S.user.id) { if (L.dono !== "todos" && L.dono !== dono) { L.dono = "todos"; L.carregado = false; } }
    else if (L.dono && L.dono !== S.user.id && !L.fichaPorId?.get(id)) { L.dono = null; L.carregado = false; }
    S.view = "adms"; S.sel = null; S.selRow = null; L.sel = id; L.novo = false; L.busca = ""; L.etapa = "todas"; L.registrar = null; L.passo = null; L.gvAberto = null; L.gvTodos = null;
    if (!L.carregado) await carregarLig(); else render();
    window.scrollTo(0, 0);
  }
  async function abrirFichaDaEmpresa(r) {
    const L = S.lg;
    if (L.dono && L.dono !== S.user.id) { L.dono = null; L.carregado = false; }
    if (!L.carregado) await carregarLig();
    let f = L.fichas.find((x) => x.usuario_id === S.user.id && x.cnpj === r.cnpj);
    if (!f) {
      const s = sistemaDe(r);
      const { data, error } = await sb.from("fichas").insert({ usuario_id: S.user.id, cnpj: r.cnpj, nome: nomeEmp(r), telefones: [r.telefone1, r.telefone2].filter(Boolean).join(" / ") || null, email: r.email || null, cidade: r.municipio ? titulo(r.municipio) : null, uf: r.uf || null, sistema: s.nome || null }).select().single();
      if (error) { console.error(error); toast("Não deu para criar a ficha. Tente de novo."); return; }
      L.fichas.push(data); derivar(); f = data; carregarAgenda();
    }
    S.view = "adms"; S.sel = null; S.selRow = null; L.sel = f.id; L.novo = false; L.busca = ""; L.etapa = "todas"; L.dadosAberto = true; render(); window.scrollTo(0, 0);
  }


  /* ---- Concorrência: brechas (atacar hoje) e movimentos (ficar sabendo), vindos do vigia automático e do time */
  S.cc = { carregado: false, carregando: false, eventos: [], portais: [], regs: [], mapa: [], notas: [], pessoas: [], aba: "brechas", sel: null, form: false, mostrarVelhas: false, editando: null, abertura: false };
  const grupoSis = (n) => chaveSis(nomeSistema(n) || n);
  const nomeSis = (n) => (nomeSistema(n) === "Group Software (Condomínio21)" ? "Group Software" : nomeSistema(n) || n);
  const TIPO_EV = { queda: ["Queda", "s-errado"], reclamacoes: ["Reclamações", "s-errado"], noticia: ["Notícia", "s-amarelo"], preco: ["Preço", "s-amarelo"], lancamento: ["Lançamento", "s-roxo"], parceria: ["Parceria", "s-ident"], outro: ["Empresa", "s-vazio"] };
  const CONTATO_REAL = new Set(["conversou", "negativa", "demo_agendada", "demo_realizada", "contrato"]);
  // brecha ativa: queda que ainda não acabou, ou dentro do prazo de 14 dias
  const brechaAtiva = (e) => e.categoria === "brecha" && (e.valido_ate ? new Date(e.valido_ate) >= new Date() : !e.fim);
  async function carregarConcorrencia(forcar) {
    const C = S.cc; if (C.carregando || (C.carregado && !forcar) || !S.user || !S.perfil?.aprovado) return;
    C.carregando = true;
    try {
      const [ev, po, rg, mp, nt, pe] = await Promise.all([
        sb.from("concorrencia_eventos").select("*").eq("descartado", false).order("inicio", { ascending: false }).limit(400),
        sb.from("concorrencia_portais").select("sistema,url,ultimo_teste,ultimo_ok,ultimo_status,falhas"),
        sb.from("registros").select("id,ficha_id,usuario_id,tipo,data,brecha_id").not("brecha_id", "is", null).limit(5000),
        sb.from("mapa").select("cnpj,razao_social,nome_fantasia,municipio,uf,telefone1,telefone2,email,sistema,sistema_status,sistema_marcado,removido").or("sistema.not.is.null,sistema_marcado.not.is.null").limit(5000),
        sb.from("concorrencia_notas").select("*").order("criado_em").limit(3000),
        sb.from("perfis").select("id,nome").eq("aprovado", true),
      ]);
      C.notas = nt.data || []; C.pessoas = pe.data || [];
      C.eventos = ev.data || []; C.portais = po.data || []; C.regs = rg.data || []; C.mapa = (mp.data || []).filter((r) => !r.removido);
      C.carregado = true;
    } catch (e) { console.warn(e); }
    finally { C.carregando = false; if (["inicio", "concorrencia", "relatorios"].includes(S.view)) render(); }
  }
  function numerosBrecha(e) {
    const rs = S.cc.regs.filter((r) => r.brecha_id === e.id && r.tipo !== "anotacao");
    return { ligacoes: rs.length, contatos: rs.filter((r) => CONTATO_REAL.has(r.tipo)).length, demos: rs.filter((r) => r.tipo === "demo_agendada").length, contratos: rs.filter((r) => r.tipo === "contrato").length, fichas: new Set(rs.map((r) => r.ficha_id)) };
  }
  // quem usa o sistema da brecha: as fichas do time e as empresas do mapeamento (sem ficha ainda)
  function quemUsa(sistema) {
    const g = grupoSis(sistema), L = S.lg, out = [], cnpjs = new Set();
    for (const f of L.fichas || []) {
      if (!f.sistema || grupoSis(f.sistema) !== g) continue;
      if ((etapaSCC(f)?.resultado || "") === "ganho") continue;
      if (f.cnpj) cnpjs.add(f.cnpj);
      out.push({ ficha: f, nome: f.nome, cidade: f.cidade, uf: f.uf, tel: f.telefones || f.whatsapp || "", semInt: ehSemInteresse(f) });
    }
    for (const r of S.cc.mapa) {
      const n = sistemaDe(r).nome; if (!n || grupoSis(n) !== g || cnpjs.has(r.cnpj) || fichaDoCnpj(r.cnpj)) continue;
      cnpjs.add(r.cnpj);
      out.push({ empresa: r, nome: nomeEmp(r), cidade: r.municipio ? titulo(r.municipio) : "", uf: r.uf, tel: r.telefone1 || "", semInt: false });
    }
    return out;
  }
  function listaBrecha(e, usa, n) {
    const ord = [...usa].sort((a, b) => (a.semInt - b.semInt) || ((a.ficha && n.fichas.has(a.ficha.id)) - (b.ficha && n.fichas.has(b.ficha.id))) || String(a.nome).localeCompare(String(b.nome), "pt-BR"));
    return `<div class="cc-lista"><div class="cc-lista-cab t12 fraco"><span>Administradora</span><span>Cidade</span><span>Telefone</span><span></span></div>
      ${ord.map((u) => { const feito = u.ficha && n.fichas.has(u.ficha.id); return `<div class="cc-linha ${feito ? "cc-feito" : ""}">
        <span class="pilha" style="gap:1px;min-width:0"><b class="t13">${esc(u.nome)}</b><span class="t11 fraco">${u.ficha ? `Ficha · ${esc(etapaDaFicha(u.ficha).nome)}` : "Mapeamento (sem ficha ainda)"}${u.semInt ? " · sem interesse" : ""}</span></span>
        <span class="t13">${esc([u.cidade, u.uf].filter(Boolean).join(" - "))}</span><span class="t13 num">${esc(u.tel || "—")}</span>
        <span>${feito ? '<span class="selo s-conf">Já ligou</span>' : `<button type="button" class="mini mini-ok" data-acao="cc-ligar" data-ficha="${u.ficha ? u.ficha.id : ""}" data-cnpj="${u.empresa ? esc(u.empresa.cnpj) : ""}">Ligar e registrar</button>`}</span></div>`; }).join("")}
      <span class="t12 fraco" style="padding:8px 2px 0">Toda ligação para quem usa ${esc(nomeSis(e.sistema))} até o fim do prazo conta para esta brecha, mesmo feita fora desta lista.</span></div>`;
  }
  // ---- conteúdo de cada evento: textos que o time edita e anotações das ligações
  const TEXTOS_EV = { resumo: ["Resumo", "Escreva em poucas palavras o que a notícia diz."], roteiro: ["Como usar na ligação", "Ex.: perguntar se tiveram problema para emitir boleto, sem falar mal do concorrente, e oferecer demonstração."], para_vendas: ["Para vendas", "O que o vendedor deve saber ou falar na demonstração."], para_posvenda: ["Para o pós-venda", "Tem risco para os nossos clientes? O que acompanhar."] };
  function blocoTexto(e, campo, opts = {}) {
    const [rot, dica] = TEXTOS_EV[campo], C = S.cc, ed = C.editando && C.editando.id === e.id && C.editando.campo === campo, v = e[campo] || "";
    const quem = e.editado_por && v ? ` · <span class="t11 fraco">editado por ${esc(nomeCC(e.editado_por))}</span>` : "";
    if (ed) return `<form class="cc-texto ${opts.cls || ""}" data-acao="cc-texto" data-id="${e.id}" data-campo="${campo}"><p class="cc-rot">${rot}</p>
      <textarea name="texto" class="input" rows="${campo === "roteiro" ? 4 : 3}" maxlength="2000" placeholder="${esc(dica)}">${esc(v)}</textarea>
      <div class="linha-flex" style="gap:6px"><button type="submit" class="mini mini-ok">Salvar</button><button type="button" class="mini" data-acao="cc-editar" data-id="">Cancelar</button></div></form>`;
    return `<div class="cc-texto ${opts.cls || ""}"><div class="linha-flex" style="justify-content:space-between;gap:8px"><p class="cc-rot">${rot}${quem}</p><button type="button" class="cc-edit" data-acao="cc-editar" data-id="${e.id}" data-campo="${campo}">${v ? "Editar" : "Escrever"}</button></div>
      ${v ? `<div class="cc-txt">${esc(v).replace(/\n/g, "<br>")}</div>` : `<p class="t12 fraco" style="margin:0">${opts.vazio || "Ninguém escreveu ainda."}</p>`}</div>`;
  }
  const nomeCC = (id) => (id === S.user?.id ? "você" : (S.cc.pessoas.find((p) => p.id === id)?.nome || "alguém do time").split(" ")[0]);
  function duracaoTxt(ms) { if (ms >= 2 * 86400000) return `${Math.round(ms / 86400000)} dias`; if (ms >= 3600000) { const h = Math.floor(ms / 3600000), m = Math.round((ms % 3600000) / 60000); return `${h}h${m ? String(m).padStart(2, "0") : ""}`; } return `${Math.max(1, Math.round(ms / 60000))} min`; }
  const horaBR = (iso) => localSP(iso).slice(11, 16).replace(":", "h");
  function historicoSis(sistema) {
    const g = grupoSis(sistema), seis = Date.now() - 183 * 86400000;
    const q = S.cc.eventos.filter((e) => e.tipo === "queda" && grupoSis(e.sistema) === g && new Date(e.inicio).getTime() >= seis);
    const maior = q.reduce((m, e) => Math.max(m, (e.fim ? new Date(e.fim) : new Date()) - new Date(e.inicio)), 0);
    return { quedas: q.length, maior, problemas: S.cc.eventos.filter((e) => e.categoria === "brecha" && e.tipo !== "queda" && grupoSis(e.sistema) === g && new Date(e.inicio).getTime() >= seis).length };
  }
  function oQueAconteceu(e) {
    const s = nomeSis(e.sistema);
    if (e.tipo === "queda") {
      const ini = new Date(e.inicio), hj = localSP(new Date().toISOString()).slice(0, 10) === localSP(e.inicio).slice(0, 10);
      if (!e.fim) return `Os portais da ${s} usados pelas administradoras (área do condômino e segunda via de boleto) pararam de responder ${hj ? "hoje" : `em ${ddmm(localSP(e.inicio).slice(0, 10))}`} às ${horaBR(e.inicio)}. O sistema testa a cada 15 minutos e eles ainda não voltaram. Quem usa ${s} pode estar sem emitir boleto e sem acesso dos moradores neste momento.`;
      return `Os portais da ${s} ficaram fora do ar por cerca de ${duracaoTxt(new Date(e.fim) - ini)}, de ${dataHoraBR(e.inicio)} até ${dataHoraBR(e.fim)}. Nesse período, quem usa ${s} ficou sem portal do condômino e sem segunda via de boleto.`;
    }
    return "";
  }
  function fatosEvento(e) {
    const h = historicoSis(e.sistema), f = [];
    if (e.tipo === "queda") {
      f.push(["Começou", dataHoraBR(e.inicio)], [e.fim ? "Durou" : "Duração até agora", duracaoTxt((e.fim ? new Date(e.fim) : new Date()) - new Date(e.inicio))], ["Afeta", "Portal e boletos"]);
    } else {
      f.push(["Publicada", ddmmaaaa(localSP(e.inicio).slice(0, 10))], ["Fonte", e.fonte || "—"]);
      if (e.valido_ate) f.push(["Vale até", ddmm(localSP(e.valido_ate).slice(0, 10))]);
    }
    f.push(["Quedas em 6 meses", h.quedas ? `${h.quedas}${h.maior ? ` (maior: ${duracaoTxt(h.maior)})` : ""}` : "nenhuma"]);
    return `<div class="cc-fatos">${f.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join("")}</div>`;
  }
  function notasEvento(e) {
    const ns = S.cc.notas.filter((n) => n.evento_id === e.id);
    return `<div class="cc-texto"><p class="cc-rot">O que as administradoras disseram</p>
      ${ns.length ? `<div class="cc-falas">${ns.map((n) => { const f = n.ficha_id ? S.lg.fichaPorId?.get(n.ficha_id) : null; return `<div class="cc-fala">${f ? `<b class="t13">${esc(f.nome)}${f.cidade ? ` · ${esc(f.cidade)}` : ""}</b>` : ""}<p>${esc(n.texto)}</p><span class="t11 fraco">${esc(nomeCC(n.usuario_id))} · ${esc(dataHoraBR(n.criado_em))}${n.usuario_id === S.user.id ? ` · <button type="button" class="cc-edit" data-acao="cc-nota-apagar" data-id="${n.id}">apagar</button>` : ""}</span></div>`; }).join("")}</div>` : '<p class="t12 fraco" style="margin:0">Nada anotado ainda. Anote aqui o que ouvir nas ligações: vira argumento para o time.</p>'}
      <form class="cc-nova" data-acao="cc-nota" data-id="${e.id}"><input name="texto" class="input" maxlength="2000" placeholder="Anotar o que ouviu numa ligação…" autocomplete="off"><button type="submit" class="mini">Anotar</button></form></div>`;
  }
  function cartaoBrecha(e, grande) {
    const usa = quemUsa(e.sistema), n = numerosBrecha(e), ativa = brechaAtiva(e), [tl, tc] = TIPO_EV[e.tipo] || TIPO_EV.outro, agora = e.tipo === "queda" && !e.fim;
    const feitas = usa.filter((u) => u.ficha && n.fichas.has(u.ficha.id)).length, faltam = usa.length - feitas, aberto = S.cc.sel === e.id;
    const sub = e.tipo === "queda" ? `Detectado pelo teste automático${e.detalhe ? ` · ${e.detalhe}` : ""}` : `${ddmm(localSP(e.inicio).slice(0, 10))} · ${e.fonte || ""}`;
    const link = e.url_original || e.url;
    return `<article class="cc-card ${ativa ? (agora ? "cc-agora" : "cc-ativa") : "cc-velha"}">
      <div class="cc-cab"><div class="pilha" style="gap:6px;min-width:0">
          <span class="linha-flex" style="gap:6px">${agora ? '<span class="selo s-errado">Agora</span>' : ""}<span class="selo ${tc}">${tl}</span><span class="selo s-sis">${esc(nomeSis(e.sistema))}</span></span>
          <h2 class="cc-h">${esc(e.titulo)}</h2>
          <span class="t12 fraco">${esc(sub)}${link && e.tipo !== "queda" ? ` · <a href="${esc(link)}" target="_blank" rel="noopener">abrir a matéria original</a>` : ""}</span></div>
        <span class="t12 fraco cc-prazo">${ativa ? (e.valido_ate ? `Vale até ${ddmm(localSP(e.valido_ate).slice(0, 10))}` : "Em andamento · vale até 14 dias depois de voltar") : "Encerrada"}</span></div>
      <div class="cc-corpo"><div class="cc-esq">
          ${e.tipo === "queda" ? `<div class="cc-texto"><p class="cc-rot">O que aconteceu</p><div class="cc-txt cc-txt-g">${esc(oQueAconteceu(e))}</div></div>` : blocoTexto(e, "resumo", { vazio: e.url ? "Sem resumo ainda. Abra a matéria e escreva em poucas palavras o que ela diz." : "Sem resumo ainda." })}
          ${fatosEvento(e)}
          ${blocoTexto(e, "roteiro", { cls: "cc-roteiro", vazio: "Escreva como abordar quem usa este sistema. Fica para todo o time." })}
          ${notasEvento(e)}
        </div>
        <div class="cc-dir"><p class="cc-rot" style="margin:0">Resultado desta brecha</p>
          <div class="cc-nums">${[[usa.length, `${usa.length === 1 ? "usa" : "usam"} ${nomeSis(e.sistema)}`], [n.ligacoes, n.ligacoes === 1 ? "ligação feita" : "ligações feitas"], [n.contatos, n.contatos === 1 ? "contato" : "contatos"], [n.demos, n.demos === 1 ? "demo agendada" : "demos agendadas"], [n.contratos, n.contratos === 1 ? "contrato" : "contratos"]].map(([v, l]) => `<div><b class="num">${fmtN(v)}</b><span>${esc(l)}</span></div>`).join("")}</div>
          ${ativa && usa.length ? `<button type="button" class="btn ${grande ? "btn-primario" : "btn-sec"}" data-acao="cc-lista" data-id="${e.id}">${aberto ? "Fechar lista" : feitas ? `Continuar lista (${fmtN(faltam)} ${faltam === 1 ? "restante" : "restantes"})` : "Montar lista de ligação"}</button>` : ""}
          ${!usa.length ? `<span class="t12 fraco">Nenhuma administradora mapeada usa ${esc(nomeSis(e.sistema))} ainda.</span>` : `<span class="t12 fraco">Toda ligação para quem usa ${esc(nomeSis(e.sistema))} até o fim do prazo conta para esta brecha no relatório.</span>`}
          <button type="button" class="mini" style="align-self:flex-start" data-acao="cc-descartar" data-id="${e.id}" title="Não é relevante">Descartar</button>
        </div></div>
      ${aberto ? listaBrecha(e, usa, n) : ""}</article>`;
  }
  function cartaoMovimento(e) {
    const [tl, tc] = TIPO_EV[e.tipo] || TIPO_EV.outro, link = e.url_original || e.url;
    return `<article class="cc-mov2"><span class="t12 fraco num" style="font-weight:600">${ddmm(localSP(e.inicio).slice(0, 10))}</span>
      <div class="pilha" style="gap:10px;min-width:0">
        <div class="pilha" style="gap:4px"><span class="linha-flex" style="gap:6px"><span class="selo ${tc}">${tl}</span><span class="selo s-sis">${esc(nomeSis(e.sistema))}</span></span>
          <h3 class="cc-h3">${esc(e.titulo)}</h3><span class="t12 fraco">${esc(e.fonte || "")}${link ? ` · <a href="${esc(link)}" target="_blank" rel="noopener">abrir a matéria original</a>` : ""}</span></div>
        ${blocoTexto(e, "resumo", { vazio: "Sem resumo ainda." })}
        <div class="cc-para">${blocoTexto(e, "para_vendas", { vazio: "O que muda na demonstração?" })}${blocoTexto(e, "para_posvenda", { vazio: "Tem risco para os nossos clientes?" })}</div>
      </div>
      <button type="button" class="mini" style="align-self:flex-start" data-acao="cc-descartar" data-id="${e.id}">Descartar</button></article>`;
  }

  // ---- abertura animada da página: o globo da marca passa pelos concorrentes (toda vez que entra na página; cobre a tela na hora do clique e depois revela a página)
  const Abertura = (() => {
    let el = null, cv, ctx, raf = 0, fase = "off", t0 = 0, ult = 0, atual = -1, trocar = false, pino = -1, pinoT = 0, S2 = 0, dpr = 1, giro = 0, proj = [], timers = [];
    const N = 220, P = [], A = [], ouro = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), t = ouro * i; P.push({ x: Math.cos(t) * r, y, z: Math.sin(t) * r, g: Math.random() < 0.13, f: Math.random() * 6.3 }); }
    const vistos = new Set();
    P.forEach((p, i) => { P.map((q, k) => [k, (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2]).filter(([k]) => k !== i).sort((a, b) => a[1] - b[1]).slice(0, 4).forEach(([k]) => { const c = i < k ? `${i}-${k}` : `${k}-${i}`; if (!vistos.has(c)) { vistos.add(c); A.push([i, k]); } }); });
    const mix = (a, b, t) => a + (b - a) * t, cor = (t, a) => `rgba(${Math.round(mix(52, 110, t))},${Math.round(mix(98, 228, t))},${Math.round(mix(196, 255, t))},${a})`;
    // concorrentes da abertura, com a situação de agora (os que têm brecha ficam mais tempo na tela)
    function paradas() {
      const C = S.cc; if (!C.carregado || !S.lg.carregado) return null;
      const ativas = C.eventos.filter(brechaAtiva), nomes = [...new Set([...C.portais.map((p) => nomeSis(p.sistema)), ...C.eventos.map((e) => nomeSis(e.sistema))])];
      const lista = nomes.map((s) => {
        const g = grupoSis(s), br = ativas.filter((e) => grupoSis(e.sistema) === g), ps = C.portais.filter((p) => grupoSis(p.sistema) === g), u = quemUsa(s).length;
        const fora = ps.length && ps.every((p) => p.falhas >= 2), usaTxt = u ? ` · ${fmtN(u)} ${u === 1 ? "administradora usa" : "administradoras usam"}` : "";
        return { nome: s, sigla: s.replace(/[^A-Za-zÀ-ú]/g, "").slice(0, 3).toUpperCase(), alerta: br.length > 0, chip: fora ? "fora do ar" : br.length ? "brecha aberta" : ps.length ? "portal no ar" : "ok",
          txt: (fora ? "Portal fora do ar agora" : br.length ? (br[0].tipo === "queda" ? "Portal ficou fora do ar" : `Notícia: ${br[0].titulo}`) : ps.length ? "Portal no ar" : "Sem novidades") + usaTxt };
      }).sort((a, b) => (b.alerta - a.alerta) || (a.nome === "Superlógica" ? -1 : b.nome === "Superlógica" ? 1 : 0));
      const fim = ativas.length ? { nome: `${ativas.length} ${ativas.length === 1 ? "brecha aberta" : "brechas abertas"}`, palavra: "Concorrência", alerta: true, chip: "veja abaixo", txt: [...new Set(ativas.map((e) => nomeSis(e.sistema)))].join(", ") + (ativas.length === 1 ? " com brecha aberta" : " com brechas abertas") }
        : { nome: "Nenhuma brecha aberta", palavra: "Concorrência", alerta: false, chip: "tudo calmo", txt: "Todos os portais no ar e nenhuma notícia de problema." };
      return { lista, fim };
    }
    function montar() {
      el = document.createElement("div"); el.className = "ab"; el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<div class="ab-painel"><div class="ab-dentro"><div class="ab-grade"></div><h2 class="ab-palavra"></h2><canvas></canvas>
        <p class="ab-chip"><i></i><b></b><span></span></p><p class="ab-nome"></p><ol class="ab-trilho"></ol>
        <p class="ab-canto ce"><b><i></i>Concorrência</b><span>Mapa Comercial · PRG Software</span></p>
        <p class="ab-canto cd"><b class="ab-qtd">Conferindo os concorrentes</b><span>Portais testados a cada 15 min</span></p>
        <p class="ab-canto be"><span>Último teste</span><b class="ab-hora">--:--</b></p>
        <p class="ab-canto bd"><span>Conferindo a concorrência</span><b class="ab-pct">000%</b></p>
        <button class="ab-pular" type="button">Pular (Esc)</button></div></div>`;
      document.body.appendChild(el); cv = el.querySelector("canvas"); ctx = cv.getContext("2d");
      el.addEventListener("click", () => sair(true));
    }
    const q = (s) => el.querySelector(s);
    function medir() { dpr = Math.min(2, devicePixelRatio || 1); S2 = cv.clientWidth; cv.width = Math.round(S2 * dpr); cv.height = Math.round(S2 * dpr); }
    function desenhar(agora, dados) {
      const c = ctx, R = S2 * 0.42, cx = S2 / 2, cy = S2 / 2, foco = R * 3.2, cg = Math.cos(giro), sg = Math.sin(giro), ci = Math.cos(-0.28), si = Math.sin(-0.28);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, S2, S2);
      const h = c.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.25); h.addColorStop(0, "rgba(70,120,220,.22)"); h.addColorStop(1, "rgba(70,120,220,0)"); c.fillStyle = h; c.beginPath(); c.arc(cx, cy, R * 1.25, 0, 6.283); c.fill();
      proj = P.map((p, i) => { const x = p.x * cg + p.z * sg, z = -p.x * sg + p.z * cg, y2 = p.y * ci - z * si, z2 = p.y * si + z * ci, k = foco / (foco - z2 * R); return { i, x: cx + x * R * k, y: cy + y2 * R * k, t: (z2 + 1) / 2, p }; });
      c.lineWidth = 1;
      for (const [a, b] of A) { const u = proj[a], v = proj[b], tt = (u.t + v.t) / 2; c.strokeStyle = cor(tt, 0.05 + tt * tt * 0.42); c.beginPath(); c.moveTo(u.x, u.y); c.lineTo(v.x, v.y); c.stroke(); }
      for (const p of [...proj].sort((a, b) => a.t - b.t)) {
        const pul = 0.75 + 0.25 * Math.sin(agora * 0.0016 + p.p.f);
        if (p.p.g) { const rr = 5 + 9 * p.t, g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr); g.addColorStop(0, cor(p.t, (0.1 + 0.28 * p.t) * pul)); g.addColorStop(1, cor(p.t, 0)); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, rr, 0, 6.283); c.fill(); }
        c.fillStyle = cor(p.t, (0.18 + 0.82 * p.t * p.t) * pul); c.beginPath(); c.arc(p.x, p.y, 0.7 + 1.9 * p.t, 0, 6.283); c.fill();
      }
      if (pino >= 0 && dados) {
        const pp = proj[pino], mal = dados.alerta, s = Math.min(1, (agora - pinoT) / 350);
        c.strokeStyle = mal ? `rgba(255,107,107,${0.9 - s * 0.6})` : `rgba(111,228,255,${0.9 - s * 0.6})`; c.lineWidth = 1.5; c.beginPath(); c.arc(pp.x, pp.y, 6 + s * 16, 0, 6.283); c.stroke();
        c.fillStyle = mal ? "#FF6B6B" : "#6FE4FF"; c.beginPath(); c.arc(pp.x, pp.y, 4.5, 0, 6.283); c.fill();
        const chip = q(".ab-chip"), base = cv.getBoundingClientRect(), dentro = chip.parentNode.getBoundingClientRect();
        const gx = base.left - dentro.left + pp.x * (base.width / S2), gy = base.top - dentro.top + pp.y * (base.height / S2), w = chip.offsetWidth, x = gx + 16 + w > dentro.width - 10 ? gx - 16 - w : gx + 16;
        chip.style.opacity = 1; chip.style.transform = `translate(${Math.max(10, x).toFixed(1)}px,${(gy - 16).toFixed(1)}px)`;
      }
    }
    function escolherPino() { let m = -1, mt = -1; for (const p of proj) { const t = p.t - Math.abs(p.x - S2 * 0.56) / S2 * 0.8 - Math.abs(p.y - S2 * 0.42) / S2 * 0.8; if (t > mt) { mt = t; m = p.i; } } return m; }
    function mostrar(d, i, lista) {
      q(".ab-palavra").textContent = d.palavra || d.nome;
      const n = q(".ab-nome"); n.innerHTML = ""; const b = document.createElement("b"), s = document.createElement("span"); b.textContent = d.nome; s.textContent = d.txt; if (d.alerta) s.className = "alerta"; n.append(b, s);
      q(".ab-chip b").textContent = d.palavra ? d.nome : d.nome; q(".ab-chip span").textContent = d.chip; q(".ab-chip i").className = d.alerta ? "ruim" : "";
      [...q(".ab-trilho").children].forEach((li, k) => { li.className = (k < i ? "foi" : k === i ? "agora" : "") + (lista[k]?.alerta ? " alerta" : ""); });
    }
    let dados = null;
    function quadro(agora) {
      raf = 0; if (fase === "off") return;
      const dt = ult ? Math.min(50, agora - ult) : 16; ult = agora;
      if (fase === "entrando") {
        if (!dados) { dados = paradas(); if (dados) { const ol = q(".ab-trilho"); ol.innerHTML = dados.lista.map((d) => `<li class="${d.alerta ? "alerta" : ""}">${esc(d.sigla)}</li>`).join(""); q(".ab-qtd").textContent = `${dados.lista.length} concorrentes vigiados`; const ult2 = S.cc.portais.map((p) => p.ultimo_teste).filter(Boolean).sort().pop(); q(".ab-hora").textContent = ult2 ? localSP(ult2).slice(11, 16) : "--:--"; t0 = agora; } }
        const seg = (agora - t0) / 1000, MIN = 3.2, pr = dados ? Math.min(1, seg / MIN) : Math.min(0.12, seg / 10);
        if (dados) {
          const pesos = dados.lista.map((d) => (d.alerta ? 4 : 1)).concat([4]), total = pesos.reduce((a, b) => a + b, 0);
          let i = dados.lista.length, acc = 0; for (let k = 0; k < pesos.length; k++) { acc += pesos[k]; if (pr * total < acc) { i = k; break; } }
          if (i !== atual) { atual = i; mostrar(dados.lista[i] || dados.fim, i, dados.lista); trocar = true; }
          if (pr >= 1) sair(false);
        } else if (atual !== -2) { atual = -2; const n = q(".ab-nome"); n.innerHTML = "<b>Conferindo a concorrência…</b>"; }
        const v = Math.round(pr * 100); q(".ab-pct").textContent = `${v < 10 ? "00" : v < 100 ? "0" : ""}${v}%`;
      }
      giro += dt * (fase === "entrando" ? 0.0012 : 0.0004);
      if (S2) { const d = dados && atual >= 0 ? dados.lista[atual] || dados.fim : null; desenhar(agora, d); if (trocar && proj.length) { pino = escolherPino(); pinoT = agora; trocar = false; } }
      raf = requestAnimationFrame(quadro);
    }
    function sair(rapido) { if (fase !== "entrando") return; fase = "saindo"; timers.push(setTimeout(subir, rapido ? 0 : 650)); }
    function subir() {
      el.classList.add("saindo");
      const painel = q(".ab-painel");
      if (painel.animate) painel.animate([{ transform: "translateY(0)", borderBottomLeftRadius: "50% 0", borderBottomRightRadius: "50% 0" }, { transform: "translateY(-120%)", borderBottomLeftRadius: "50% 26vh", borderBottomRightRadius: "50% 26vh" }], { duration: 1000, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" });
      timers.push(setTimeout(fim, 1050));
    }
    function fim() { timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0; fase = "off"; el?.remove(); el = null; document.removeEventListener("keydown", tecla); }
    const tecla = (e) => { if (e.key === "Escape") sair(true); };
    function abrir() {
      if (fase !== "off" || S.view !== "concorrencia" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      montar(); medir(); dados = null; atual = -1; ult = 0; pino = -1; giro = Math.random() * 6; t0 = performance.now(); fase = "entrando";
      document.addEventListener("keydown", tecla);
      timers.push(setTimeout(() => { if (fase !== "off") fim(); }, 12000)); // nunca prende a pessoa
      raf = requestAnimationFrame(quadro);
    }
    addEventListener("resize", () => { if (fase !== "off") medir(); });
    return { abrir };
  })();

  function formEventoManual() {
    const lista = sistemasConhecidos().filter((n) => n !== NOSSO && n !== "Sem sistema");
    return `<section class="cartao pad"><form class="pilha" style="gap:12px" data-acao="cc-salvar" autocomplete="off">
      <b>Registrar à mão</b><span class="t13 fraco">Para o que o vigia não pega sozinho: algo que você viu no Reclame Aqui, que um cliente contou, que apareceu numa ligação.</span>
      <div class="form-grade">
        <div class="campo"><label for="cc-sis">Concorrente</label><select id="cc-sis" name="sistema" class="input" required><option value="">Escolha</option>${lista.map((n) => `<option>${esc(n)}</option>`).join("")}</select></div>
        <div class="campo"><label for="cc-tipo">O que foi</label><select id="cc-tipo" name="tipo" class="input">
          <optgroup label="Brecha (atacar)"><option value="brecha:reclamacoes">Muitas reclamações (Reclame Aqui)</option><option value="brecha:queda">Sistema fora do ar</option><option value="brecha:preco">Reajuste de preço</option><option value="brecha:noticia">Outro problema</option></optgroup>
          <optgroup label="Movimento (ficar sabendo)"><option value="movimento:lancamento">Lançamento</option><option value="movimento:parceria">Parceria ou aquisição</option><option value="movimento:outro">Mudança na empresa</option></optgroup></select></div>
        <div class="campo"><label for="cc-dia">Quando</label><input id="cc-dia" name="dia" type="date" class="input" value="${hojeISO()}" max="${hojeISO()}"></div>
      </div>
      <div class="campo"><label for="cc-tit">Resumo</label><input id="cc-tit" name="titulo" class="input" maxlength="300" required placeholder="Ex.: Superlógica com boletos duplicados, dezenas de reclamações"></div>
      <div class="form-grade"><div class="campo"><label for="cc-det">Detalhes (opcional)</label><input id="cc-det" name="detalhe" class="input" maxlength="2000"></div><div class="campo"><label for="cc-url">Link (opcional)</label><input id="cc-url" name="url" class="input" type="url" placeholder="https://"></div></div>
      <div class="linha-flex"><button type="submit" class="btn btn-primario">Registrar</button><button type="button" class="btn btn-sec" data-acao="cc-form">Cancelar</button><span class="t12 fraco">Brecha vale por 14 dias a partir do dia informado.</span></div>
    </form></section>`;
  }
  function telaConcorrencia() {
    const C = S.cc, L = S.lg;
    if (!C.abertura) { C.abertura = true; Abertura.abrir(); } // F5 ou Voltar do navegador direto na página: cobre antes de a tela aparecer
    if (!C.carregado) carregarConcorrencia();
    if (!L.carregado && !L.carregando) carregarLig();
    const cab = `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Concorrência</h1><p class="fraco" style="margin:0">O sistema testa os portais dos concorrentes a cada 15 minutos e procura notícias a cada 2 horas. Brecha é hora de ligar para quem usa aquele sistema; movimento é para o time ficar sabendo.</p></div>
      <div class="linha-flex"><button type="button" class="btn ${C.form ? "btn-sec" : "btn-primario"}" data-acao="cc-form">${C.form ? "Fechar" : "+ Registrar à mão"}</button></div></div>`;
    if (!C.carregado || !L.carregado) return cab + `<div class="cartao vazio">Carregando…</div>`;
    const brechas = C.eventos.filter((e) => e.categoria === "brecha"), ativas = brechas.filter(brechaAtiva), velhas = brechas.filter((e) => !brechaAtiva(e));
    const movs = C.eventos.filter((e) => e.categoria === "movimento");
    const abas = `<div class="si-abas" role="tablist">${[["brechas", "Brechas", ativas.length], ["movimentos", "Movimentos", movs.length], ["concorrentes", "Por concorrente", null]].map(([k, l, q]) => `<button type="button" role="tab" data-acao="cc-aba" data-v="${k}" aria-selected="${C.aba === k}">${l}${q != null ? ` <b>${fmtN(q)}</b>` : ""}</button>`).join("")}</div>`;
    let corpo = "";
    if (C.aba === "brechas") {
      corpo = (ativas.length ? `<div class="pilha" style="gap:14px">${ativas.map((e) => cartaoBrecha(e, true)).join("")}</div>` : `<div class="cartao vazio">Nenhuma brecha aberta agora. Quando um concorrente cair ou sair notícia de problema, aparece aqui e no Início.</div>`)
        + (velhas.length ? `<section class="pilha" style="gap:10px;margin-top:8px"><button type="button" class="mini" style="align-self:flex-start" data-acao="cc-velhas">${C.mostrarVelhas ? "Esconder" : "Ver"} brechas encerradas (${fmtN(velhas.length)})</button>${C.mostrarVelhas ? velhas.map((e) => cartaoBrecha(e, false)).join("") : ""}</section>` : "");
    } else if (C.aba === "movimentos") {
      corpo = movs.length ? `<div class="pilha" style="gap:14px">${movs.map(cartaoMovimento).join("")}</div>`
        : `<div class="cartao vazio">Nenhum lançamento, parceria ou mudança registrada ainda.</div>`;
    } else {
      const seis = Date.now() - 183 * 86400000;
      const nomes = [...new Set([...C.portais.map((p) => nomeSis(p.sistema)), ...C.eventos.map((e) => nomeSis(e.sistema))])].sort((a, b) => (a === "Superlógica" ? -1 : b === "Superlógica" ? 1 : a.localeCompare(b, "pt-BR")));
      corpo = `<div class="cc-conc">${nomes.map((s) => {
        const g = grupoSis(s), ps = C.portais.filter((p) => grupoSis(p.sistema) === g), ev = C.eventos.filter((e) => grupoSis(e.sistema) === g);
        const quedas = ev.filter((e) => e.tipo === "queda" && new Date(e.inicio).getTime() >= seis);
        const maior = quedas.reduce((m, e) => Math.max(m, (e.fim ? new Date(e.fim) : new Date()) - new Date(e.inicio)), 0);
        const fora = ps.length && ps.every((p) => p.falhas >= 2), ult = ps.map((p) => p.ultimo_teste).filter(Boolean).sort().pop();
        const durTxt = maior >= 2 * 86400000 ? `${Math.round(maior / 86400000)} dias` : maior >= 3600000 ? `${Math.round(maior / 3600000)} h` : maior ? "menos de 1 h" : "";
        return `<section class="cartao pad pilha" style="gap:10px"><div class="linha-flex" style="justify-content:space-between"><b>${esc(s)}</b>${ps.length ? `<span class="selo ${fora ? "s-errado" : "s-conf"}">${fora ? "Portal fora do ar" : "Portal no ar"}</span>` : '<span class="selo s-vazio">Sem portal para testar</span>'}</div>
          ${(() => { const nu = quemUsa(s).length, np = ev.filter((e) => e.categoria === "brecha" && e.tipo !== "queda").length, nm = ev.filter((e) => e.categoria === "movimento").length;
            return `<div class="cc-mini"><span><b class="num">${fmtN(nu)}</b> ${nu === 1 ? "administradora usa" : "administradoras usam"}</span><span><b class="num">${fmtN(quedas.length)}</b> ${quedas.length === 1 ? "queda" : "quedas"} em 6 meses${durTxt ? ` · maior: ${durTxt}` : ""}</span><span><b class="num">${fmtN(np)}</b> ${np === 1 ? "notícia de problema" : "notícias de problema"}</span><span><b class="num">${fmtN(nm)}</b> ${nm === 1 ? "movimento" : "movimentos"}</span></div>`; })()}
          ${ult ? `<span class="t11 fraco">Último teste do portal: ${esc(dataHoraBR(ult))}</span>` : ""}</section>`; }).join("")}</div>`;
    }
    return cab + (C.form ? formEventoManual() : "") + abas + corpo;
  }
  // Início: alerta quando há brecha aberta; sem brecha, só a última novidade
  function cartaoConcorrenciaInicio() {
    const C = S.cc;
    if (!C.carregado) { carregarConcorrencia(); return ""; }
    const ativas = C.eventos.filter(brechaAtiva).sort((a, b) => ((b.tipo === "queda" && !b.fim) - (a.tipo === "queda" && !a.fim)) || (a.inicio < b.inicio ? 1 : -1));
    if (ativas.length) {
      const e = ativas[0], usa = quemUsa(e.sistema).length, outras = ativas.length - 1;
      return `<section class="in-cartao in-cc in-cc-alerta ${e.tipo === "queda" && !e.fim ? "in-cc-urgente" : ""}" data-pedaco="concorrencia"><div class="in-cc-dentro">
        <div class="pilha" style="gap:6px;min-width:0"><span class="linha-flex" style="gap:6px"><span class="selo ${e.tipo === "queda" && !e.fim ? "s-errado" : "s-amarelo"}">${e.tipo === "queda" && !e.fim ? "Brecha agora" : "Brecha aberta"}</span><span class="selo s-sis">${esc(nomeSis(e.sistema))}</span></span>
          <h2 style="margin:0">${esc(e.titulo)}</h2><span class="t13 fraco">${e.tipo === "queda" && !e.fim ? `Desde ${esc(dataHoraBR(e.inicio))}` : `${esc(ddmm(localSP(e.inicio).slice(0, 10)))} · ${esc(e.fonte || "")}`} · vale até ${esc(ddmm(localSP(e.valido_ate || new Date(Date.now() + 14 * 86400000).toISOString()).slice(0, 10)))}${outras ? ` · e mais ${outras} ${outras === 1 ? "brecha" : "brechas"}` : ""}</span></div>
        <div class="in-cc-acao"><b class="num">${fmtN(usa)}</b><span>${usa === 1 ? "administradora usa" : "administradoras usam"}</span><button type="button" class="btn btn-primario" data-acao="cc-abrir" data-id="${e.id}">Montar lista de ligação</button></div></div></section>`;
    }
    const m = C.eventos.find((e) => e.categoria === "movimento");
    return `<section class="in-cartao in-cc" data-pedaco="concorrencia"><div class="in-cc-dentro"><div class="pilha" style="gap:4px;min-width:0"><span class="t12 fraco">Concorrência · nenhuma brecha aberta</span>
      ${m ? `<span class="t13"><b>${esc(nomeSis(m.sistema))}</b> · ${esc(m.titulo)} <span class="fraco">(${esc(ddmm(localSP(m.inicio).slice(0, 10)))})</span></span>` : '<span class="t13">O vigia está testando os portais e procurando notícias.</span>'}</div>
      <button type="button" class="in-link" data-acao="ir" data-view="concorrencia">Ver concorrência →</button></div></section>`;
  }
  // Relatório: o que cada brecha rendeu no período
  function secaoBrechasRel(m) {
    const C = S.cc; if (!C.carregado) { carregarConcorrencia(); return ""; }
    const por = new Map();
    for (const r of m.rs) if (r.brecha_id && r.tipo !== "anotacao") { if (!por.has(r.brecha_id)) por.set(r.brecha_id, []); por.get(r.brecha_id).push(r); }
    if (!por.size) return "";
    const linhas = [...por].map(([id, rs]) => { const e = C.eventos.find((x) => x.id === id); return { e, rs }; }).filter((x) => x.e);
    if (!linhas.length) return "";
    const n = (rs, f) => fmtN(rs.filter(f).length);
    return `<section class="rel-pg"><h2 class="rel-h">Brechas da concorrência</h2><p class="fraco" style="margin:0 0 10px">Ligações feitas para administradoras que usam o sistema do concorrente enquanto a brecha estava aberta (14 dias). Demonstrações e contratos que vieram depois contam para a brecha que abriu a conversa.</p>
      <div class="rolagem"><table class="tab-simples rel-tab"><thead><tr><th>Brecha</th><th>Ligações</th><th>Contatos</th><th>Demos agendadas</th><th>Demos realizadas</th><th>Contratos</th></tr></thead><tbody>
      ${linhas.map(({ e, rs }) => `<tr><td><b>${esc(nomeSis(e.sistema))}</b> · ${esc(e.titulo)}<br><span class="t11 fraco">${esc(ddmm(localSP(e.inicio).slice(0, 10)))}${e.fim ? ` a ${esc(ddmm(localSP(e.fim).slice(0, 10)))}` : ""}</span></td><td class="num">${fmtN(rs.length)}</td><td class="num">${n(rs, (r) => CONTATO_REAL.has(r.tipo))}</td><td class="num">${n(rs, (r) => r.tipo === "demo_agendada")}</td><td class="num">${n(rs, (r) => r.tipo === "demo_realizada")}</td><td class="num">${n(rs, (r) => r.tipo === "contrato")}</td></tr>`).join("")}
      </tbody></table></div></section>`;
  }

  /* ---- Agenda: retornos marcados e demonstrações agendadas, com aviso na hora */
  S.ag = { fichas: [], carregado: false, cnpjs: new Set(), modo: "mes", ref: hojeISO(), dia: hojeISO(), arrastando: null };
  let buscandoAgenda = null;
  async function carregarAgenda(doBanco) {
    if (!S.user || (S.perfil && !S.perfil.aprovado)) return;
    const L = S.lg, minhas = L.carregado && !L.dono, gs = ehGestor();
    if (minhas && !doBanco) S.ag.fichas = gs ? L.fichas.slice() : L.fichas.filter((f) => f.usuario_id === S.user.id);
    else if (!doBanco && L.carregando && !L.dono) return; // as fichas já estão vindo; carregarLig chama a agenda no fim
    else {
      if (buscandoAgenda) return buscandoAgenda;
      { let q = sb.from("fichas").select("id,usuario_id,nome,cidade,uf,cnpj,telefones,responsavel,etapa,retorno_em,retorno_nota,demo_em,demo_formato"); if (!gs) q = q.eq("usuario_id", S.user.id); buscandoAgenda = q.limit(20000); }
      const { data, error } = await buscandoAgenda.finally(() => { buscandoAgenda = null; });
      if (error) { console.error(error); return; }
      S.ag.fichas = data || [];
    }
    S.ag.carregado = true; S.ag.cnpjs = new Set(S.ag.fichas.map((f) => f.cnpj).filter(Boolean));
    if (S.view === "agenda" || S.view === "inicio") renderDados(); else atualizarContador();
    verificarAvisos();
  }
  function itensAgenda() {
    const out = [];
    for (const f of S.ag.fichas) {
      if (f.retorno_em) { const l = localSP(f.retorno_em); out.push({ tipo: "retorno", f, ts: f.retorno_em, dia: l.slice(0, 10), hora: l.slice(11, 16) }); }
      if (f.demo_em && f.etapa === "demo_agendada") { const l = localSP(f.demo_em); out.push({ tipo: "demo", f, ts: f.demo_em, dia: l.slice(0, 10), hora: l.slice(11, 16) }); }
    }
    // visitas e ligações do pós-vendas (as da própria pessoa)
    if (S.pv?.clientes) for (const v of S.pv.visitas) if (v.usuario_id === S.user?.id && v.status === "agendada") { const c = pvCliente(v.ficha_id); out.push({ tipo: "visita", vid: v.id, f: { id: v.ficha_id, nome: c?.nome || "Cliente", cidade: c?.cidade, retorno_nota: v.objetivo || (v.tipo === "visita" ? "Visita" : "Ligação de acompanhamento") }, ts: v.quando, dia: v.dia, hora: v.hora }); }
    return out.sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? -1 : 1));
  }
  // retorno vencido há mais de 7 dias = antigo (quase todos vieram do Agendor): fica fora das contagens e vai para "Antigos para revisar" na Agenda
  const DIAS_ANTIGO = 7;
  const ehAntigo = (i) => i.tipo === "retorno" && i.dia < somaDias(hojeISO(), -DIAS_ANTIGO);
  const pendentesAgenda = () => itensAgenda().filter((i) => i.tipo === "retorno" && i.dia <= hojeISO() && !ehAntigo(i)).length;
  function atualizarContador() {
    const el = $("#nav-agenda"); if (!el) return;
    const n = pendentesAgenda(), l = ehGestor() ? "Agenda do time" : "Agenda";
    el.innerHTML = `${navIco("agenda")}<span class="nav-rot">${l}</span>${n ? `<span class="contador"${n > 99 ? ' data-mini="99+"' : ""}>${fmtN(n)}</span>` : ""}`;
  }
  function itemLista(i) {
    const atr = i.tipo === "retorno" && i.dia < hojeISO();
    return `<button type="button" class="ag-linha ${i.tipo === "demo" ? "ag-demo" : atr ? "ag-atr" : ""}" data-acao="ag-abrir" data-id="${i.f.id}">
      <span class="ag-hora num">${atr ? ddmm(i.dia) : i.hora}</span>
      <span class="pilha" style="gap:1px;min-width:0"><b class="t13">${esc(i.f.nome)}</b><span class="t12 fraco">${i.tipo === "demo" ? `Demonstração ${i.f.demo_formato === "presencial" ? "presencial" : "virtual"}` : esc(i.f.retorno_nota || "Ligar de novo")}${i.f.cidade ? ` · ${esc(i.f.cidade)}` : ""}</span></span>
      <span class="selo ${i.tipo === "demo" ? "s-roxo" : atr ? "s-errado" : "s-ident"}">${i.tipo === "demo" ? "Demo" : atr ? "Atrasado" : "Retorno"}</span>
    </button>`;
  }
  function itemCal(i) {
    const atr = i.tipo === "retorno" && i.dia < hojeISO();
    return `<button type="button" class="ag-it ${i.tipo === "demo" ? "ag-it-demo" : atr ? "ag-it-atr" : ""}" data-acao="ag-abrir" data-id="${i.f.id}" ${i.tipo === "retorno" ? 'draggable="true" data-arrastar="1"' : ""} title="${esc(`${i.hora} · ${i.f.nome}${i.tipo === "demo" ? " (demonstração)" : i.f.retorno_nota ? " · " + i.f.retorno_nota : ""}`)}"><span class="num">${i.hora}</span> ${esc(i.f.nome)}</button>`;
  }
  function telaAgenda() {
    if (!(aeAba() === "minha" && aeMinhaDeSdr())) return aeTelaToda();
    if (!S.ae.carregado && !S.ae.carregando && !S.ae.erro) carregarAE(true);
    const A = S.ag, hj = hojeISO();
    const st = avisosStatus();
    const botaoAviso = st === "granted" ? "" : st === "denied" || st === "sem" ? "" : `<button type="button" class="btn btn-sec" data-acao="av-ativar">${ICONE.sino.replace('width="20" height="20"', 'width="18" height="18"')} Ativar avisos</button>`;
    const cab = `<div class="cabeca agn-cab"><div class="pilha" style="gap:4px"><h1>Agenda</h1><p class="fraco" style="margin:0">Organize seus contatos e próximos passos</p></div><div class="linha-flex">${botaoAviso}<button type="button" class="btn btn-primario agn-novo" data-acao="agn-novo">+ Novo compromisso</button></div></div>`;
    if (!A.carregado) { carregarAgenda(); return cab + aeAbas() + `<div class="cartao vazio">Carregando a agenda…</div>`; }
    if (ehPos() && !S.pv.clientes && !S.pv.carregando && !S.pv.erro) carregarPos(true);
    const itens = itensAgenda(), porDia = new Map();
    for (const i of itens) { if (!porDia.has(i.dia)) porDia.set(i.dia, []); porDia.get(i.dia).push(i); }
    const atrasados = itens.filter((i) => i.tipo === "retorno" && i.dia < hj && !ehAntigo(i));
    const antigos = itens.filter(ehAntigo).reverse(); // os mais recentes primeiro
    const deHoje = porDia.get(hj) || [];
    const pendentes = itens.filter((i) => i.tipo === "retorno" && i.dia >= hj);
    // foco do dia: ligar para quem tem retorno hoje ou atrasado; concluídas = administradoras com contato registrado hoje
    const aLigar = [...new Map([...atrasados, ...deHoje.filter((i) => i.tipo === "retorno")].map((i) => [i.f.id, i])).values()];
    const feitas = new Set((S.lg.regs || []).filter((r) => r.data === hj && r.usuario_id === S.user.id && LIGACAO.has(r.tipo)).map((r) => r.ficha_id));
    const h = +localSP(new Date().toISOString()).slice(11, 13), saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    const nome = (S.perfil?.nome || "").split(/\s+/)[0];
    const demosHoje = deHoje.filter((i) => i.tipo === "demo").length, retHoje = deHoje.filter((i) => i.tipo === "retorno").length;
    const pl = (n, um, varios) => `${fmtN(n)} ${n === 1 ? um : varios}`;
    const partesHoje = [retHoje ? pl(retHoje, "retorno", "retornos") : "", demosHoje ? pl(demosHoje, "demonstração", "demonstrações") : ""].filter(Boolean);
    const frase = partesHoje.length ? `Hoje ${ehGestor() ? "o time tem" : "você tem"} <span class="agn-azul">${partesHoje.join(" e ")}</span>.` : "Hoje você não tem retornos marcados.";
    const extra = [atrasados.length ? `${pl(atrasados.length, "retorno atrasado", "retornos atrasados")} para colocar em dia` : "", feitas.size ? `${pl(feitas.size, "contato registrado", "contatos registrados")} hoje` : ""].filter(Boolean);
    const primeiro = deHoje.find((i) => i.tipo === "retorno") || atrasados[0];
    const hero = `<section class="agn-hero"><div class="agn-hero-txt"><span class="agn-oi">${ICONE_SOL} ${saud}, ${esc(nome)}!</span><p class="agn-foco">${frase}</p>${extra.length ? `<span class="agn-sub">${extra.join(" · ")}</span>` : ""}</div>
      ${primeiro ? `<div class="agn-hero-acoes"><button type="button" class="btn btn-primario agn-comecar" data-acao="ag-abrir" data-id="${primeiro.f.id}">${ICONE_FONE_P} Começar ligações</button>${atrasados.length ? `<button type="button" class="agn-link" data-acao="agn-lista">Ver atrasados →</button>` : ""}</div>` : ""}</section>`;
    const card = (ic, rot, val, cls = "") => `<div class="agn-num ${cls}"><span class="agn-num-ic">${ic}</span><span class="pilha" style="gap:0"><span class="agn-num-r">${rot}</span><b>${val}</b></span></div>`;
    const nums = `<div class="agn-nums">${card(ICONE_CAL, "Hoje", `${deHoje.length} ${deHoje.length === 1 ? "compromisso" : "compromissos"}`)}${card(AGN_RELOGIO, "Pendentes", `${pendentes.length} ${pendentes.length === 1 ? "retorno" : "retornos"}`)}${card(ICONE_ALERTA, "Atrasados", `${atrasados.length} ${atrasados.length === 1 ? "item" : "itens"}`, atrasados.length ? "agn-num-atr" : "")}</div>`;
    // calendário: os compromissos dela da agenda da equipe entram só no calendário (as contagens continuam iguais)
    const porDiaCal = new Map([...porDia].map(([k, v]) => [k, v.slice()]));
    if (S.ae.carregado) for (const c of S.ae.comps) if (c.usuario_id === S.user.id && c.status !== "remarcada") { const l = localSP(c.inicio), d = l.slice(0, 10); if (!porDiaCal.has(d)) porDiaCal.set(d, []); porDiaCal.get(d).push({ tipo: "comp", c, dia: d, hora: l.slice(11, 16) }); porDiaCal.get(d).sort((a, b) => (a.hora < b.hora ? -1 : 1)); }
    let corpo;
    const chip = (i) => { if (i.tipo === "comp") return `<button type="button" class="agn-ev agn-ev-comp" data-acao="ae-ver" data-k="c" data-id="${i.c.id}" title="${esc(`${i.hora} · ${i.c.titulo}`)}"><span class="agn-ev-l1"><b class="num">${i.hora}</b> ${esc(i.c.titulo)}</span><span class="agn-ev-l2">${esc((i.c.tipos || []).join(" + "))}</span></button>`;
      const atr = i.tipo === "retorno" && i.dia < hj;
      return `<button type="button" class="agn-ev ${i.tipo === "demo" ? "agn-ev-demo" : i.tipo === "visita" ? "pv-ev" : atr ? "agn-ev-atr" : ""}" data-acao="${i.vid ? "pv-registrar" : "ag-abrir"}" data-id="${i.vid || i.f.id}" ${i.tipo === "retorno" ? 'draggable="true" data-arrastar="1"' : ""} title="${esc(`${i.hora} · ${i.f.nome}${i.tipo === "demo" ? " (demonstração)" : i.f.retorno_nota ? " · " + i.f.retorno_nota : ""}`)}"><span class="agn-ev-l1"><b class="num">${i.hora}</b> ${esc(i.f.nome)}</span><span class="agn-ev-l2">${i.tipo === "demo" ? "Demonstração" : esc(i.f.retorno_nota || i.f.responsavel || "Retorno")}</span></button>`; };
    if (A.modo === "mes") {
      const ini = A.ref.slice(0, 8) + "01", fimM = (() => { const d = isoData(ini); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return d.toISOString().slice(0, 10); })();
      const dias = []; for (let d = segundaDe(ini); d <= somaDias(segundaDe(fimM), 6); d = somaDias(d, 1)) dias.push(d);
      corpo = `<div class="agn-grade">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => `<span class="agn-sem">${d}</span>`).join("")}${dias.map((d) => { const its = porDiaCal.get(d) || [];
        return `<div class="ag-dia agn-dia ${d.slice(0, 7) !== ini.slice(0, 7) ? "agn-fora" : ""} ${d === hj ? "agn-hoje" : ""} ${d === A.dia && d !== hj ? "agn-sel" : ""}" data-dia="${d}"><button type="button" class="agn-n num" data-acao="ag-dia" data-dia="${d}" aria-label="${ddmm(d)}: ${its.length} compromissos">${+d.slice(8)}</button>${its.slice(0, 3).map(chip).join("")}${its.length > 3 ? `<button type="button" class="agn-mais" data-acao="agn-expandir" data-dia="${d}">+${its.length - 3} mais</button>` : ""}${A.aberto === d ? `<div class="agn-pop ${[5, 6].includes((isoData(d).getUTCDay() + 6) % 7) ? "agn-pop-dir" : ""}" role="dialog" aria-label="Compromissos de ${ddmm(d)}"><div class="agn-pop-cab"><b>${+d.slice(8)} de ${MESES[+d.slice(5, 7) - 1]} de ${d.slice(0, 4)}</b><button type="button" class="agn-pop-x" data-acao="agn-fechar-pop" aria-label="Fechar">×</button></div><div class="agn-pop-lista">${its.map(chip).join("")}</div></div>` : ""}</div>`; }).join("")}</div>`;
    } else {
      const ini = segundaDe(A.ref), dias = [0, 1, 2, 3, 4, 5, 6].map((n) => somaDias(ini, n));
      corpo = `<div class="agn-grade agn-grade-sem">${dias.map((d) => `<span class="agn-sem">${DIAS[isoData(d).getUTCDay()].slice(0, 3)} ${ddmm(d)}</span>`).join("")}${dias.map((d) => { const its = porDiaCal.get(d) || [];
        return `<div class="ag-dia agn-dia agn-col ${d === hj ? "agn-hoje" : ""} ${d === A.dia && d !== hj ? "agn-sel" : ""}" data-dia="${d}">${its.map(chip).join("") || '<span class="t12 fraco" style="padding:6px">—</span>'}</div>`; }).join("")}</div>`;
    }
    const mesNome = MESES[+A.ref.slice(5, 7) - 1], titulo = A.modo === "mes" ? `${mesNome[0].toUpperCase() + mesNome.slice(1)} de ${A.ref.slice(0, 4)}` : `${ddmm(segundaDe(A.ref))} a ${ddmm(somaDias(segundaDe(A.ref), 6))}`;
    const cal = `<section class="agn-cal"><div class="agn-cal-top"><div class="linha-flex"><button type="button" class="agn-seta" data-acao="ag-nav" data-v="-1" aria-label="Anterior">‹</button><button type="button" class="agn-seta" data-acao="ag-nav" data-v="1" aria-label="Próximo">›</button><b class="agn-mes">${titulo}</b></div>
      <div class="linha-flex"><div class="agn-seg" role="tablist">${[["mes", "Mês"], ["semana", "Semana"]].map(([k, l]) => `<button type="button" role="tab" data-acao="ag-modo" data-v="${k}" aria-selected="${A.modo === k}">${l}</button>`).join("")}</div><button type="button" class="agn-hojebt" data-acao="ag-hoje">Hoje</button></div></div>${corpo}</section>`;
    // lado direito: compromissos do dia escolhido e retornos prioritários (atrasados)
    const doDia = (porDia.get(A.dia) || []).filter((i) => A.dia !== hj || i.tipo === "demo" || !i.ts || new Date(i.ts) >= new Date(Date.now() - 30 * 60e3) || true);
    const linhaLado = (i, comData) => { const atr = i.tipo === "retorno" && i.dia < hj;
      return `<button type="button" class="agn-li" data-acao="ag-abrir" data-id="${i.f.id}"><span class="agn-li-h num">${comData ? ddmm(i.dia) : i.hora}</span><span class="agn-li-t"><b>${esc(i.f.nome)}</b><span>${i.tipo === "demo" ? `Demonstração ${i.f.demo_formato === "presencial" ? "presencial" : "virtual"}` : esc(i.f.retorno_nota || "Ligar de novo")}</span></span><i class="agn-pt ${i.tipo === "demo" ? "agn-pt-demo" : atr ? "agn-pt-atr" : ""}"></i></button>`; };
    const nomeDiaLado = A.dia === hj ? "Hoje" : `${DIAS[isoData(A.dia).getUTCDay()][0].toUpperCase() + DIAS[isoData(A.dia).getUTCDay()].slice(1)}`;
    const doDiaL = porDia.get(A.dia) || [], demosL = doDiaL.filter((i) => i.tipo === "demo"), retL = doDiaL.filter((i) => i.tipo !== "demo");
    const demoCard = (i) => `<button type="button" class="agn-demo" data-acao="ag-abrir" data-id="${i.f.id}"><span class="agn-demo-r">Demonstração ${i.f.demo_formato === "presencial" ? "presencial" : "virtual"}</span><span class="agn-demo-l"><b class="num">${i.hora}</b><span>${esc(i.f.nome)}</span></span>${i.f.responsavel || i.f.cidade ? `<span class="agn-demo-s">${esc([i.f.responsavel, i.f.cidade].filter(Boolean).join(" · "))}</span>` : ""}</button>`;
    const verAtr = A.verAtr;
    // retornos do dia em placas metálicas: o laser corre sozinho nos que já passaram do horário
    const agora = Date.now();
    const placa = (i) => {
      if (i.tipo !== "retorno") return chip(i);
      const atr = i.dia < hj || (i.ts && new Date(i.ts).getTime() < agora);
      const min = atr ? Math.floor((agora - new Date(i.ts).getTime()) / 60e3) : 0;
      const atrTxt = !atr ? "" : i.dia < hj ? `Atrasado desde ${ddmm(i.dia)}` : min >= 60 ? `Atrasado há ${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}` : `Atrasado há ${Math.max(1, min)} min`;
      return `<div class="ag-placa${atr ? " atrasada" : ""}"><button type="button" class="ag-placa-abrir" data-acao="ag-abrir" data-id="${i.f.id}" draggable="true" data-arrastar="1" title="${esc(`${i.hora} · ${i.f.nome}`)}">
        <span class="ag-miolo"><span class="ag-linha-e l-top"></span><span class="ag-linha-e l-bot"></span><span class="ag-linha-e l-esq"></span><span class="ag-linha-e l-dir"></span><span class="ag-laser"></span>
        <span class="ag-paraf p1"></span><span class="ag-paraf p2"></span><span class="ag-paraf p3"></span><span class="ag-paraf p4"></span>
        <span class="ag-placa-t"><b class="num ag-placa-h">${i.dia < hj ? ddmm(i.dia) : i.hora}</b>${esc(i.f.nome)}</span>
        <span class="ag-placa-n">${esc(i.f.retorno_nota || "Ligar de novo")}</span>${atrTxt ? `<span class="ag-placa-atr">${atrTxt}</span>` : ""}</span></button>
        <button type="button" class="ag-jafalei" data-acao="ag-jafalei" data-id="${i.f.id}" aria-label="Já falei com ${esc(i.f.nome)}: registrar o contato"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg><span>Já falei</span></button></div>`;
    };
    const bolhasAg = A.dia === hj && retL.length ? `<div class="ag-bolhas" aria-hidden="true">${Array.from({ length: 18 }, (_, k) => { const r = (n) => ((k * 9301 + n * 49297) % 233280) / 233280; const t = (r(1) * 5 + 3).toFixed(1); return `<span style="left:${(r(2) * 100).toFixed(1)}%;width:${t}px;height:${t}px;animation-duration:${(r(3) * 5 + 7).toFixed(1)}s;animation-delay:-${(r(4) * 10).toFixed(1)}s"></span>`; }).join("")}</div>` : "";
    const nAtrHoje = retL.filter((i) => i.tipo === "retorno" && (i.dia < hj || (i.ts && new Date(i.ts).getTime() < agora))).length;
    const lado = `<aside class="agn-lado"><section class="ag-sec-hoje">${bolhasAg}<h2>${nomeDiaLado}<span class="agn-lado-data">${ddmm(A.dia)}</span></h2>
        ${demosL.length ? `<div class="agn-bloco">${demosL.map(demoCard).join("")}</div>` : ""}
        <div class="agn-bloco"><span class="agn-bloco-t ag-bloco-t">${ehPos() ? "Visitas e ligações" : "Retornos"}${retL.length ? ` · ${retL.length}` : ""}${A.dia === hj && nAtrHoje ? `<span class="ag-atr-selo">${nAtrHoje} ${nAtrHoje === 1 ? "atrasado" : "atrasados"}</span>` : ""}</span>${retL.length ? retL.map(placa).join("") : `<p class="agn-vazio">Nenhum retorno ${A.dia === hj ? "para hoje" : "neste dia"}.</p>`}</div>
        ${!doDiaL.length && A.dia !== hj ? "" : ""}</section>
      ${atrasados.length ? `<section id="agn-prioritarios"><button type="button" class="agn-atr-cab" data-acao="agn-veratr" aria-expanded="${!!verAtr}"><span><b>Atrasados</b> · ${fmtN(atrasados.length)}</span><span class="agn-link">${verAtr ? "Esconder" : "Ver"}</span></button>
        ${verAtr ? `<div class="agn-bloco agn-atr-lista">${atrasados.slice(0, A.todosAtr ? atrasados.length : 30).map((i) => chip(i).replace('<b class="num">' + i.hora + "</b>", `<b class="num">${ddmm(i.dia)}</b>`)).join("")}${atrasados.length > 30 && !A.todosAtr ? `<button type="button" class="agn-mais" data-acao="agn-todos">Ver todos os ${fmtN(atrasados.length)}</button>` : ""}</div>` : ""}</section>` : ""}
      ${antigos.length ? `<section id="agn-antigos" class="agn-antigos"><button type="button" class="agn-atr-cab" data-acao="agn-verant" aria-expanded="${!!A.verAnt}"><span><b>Antigos para revisar</b> · ${fmtN(antigos.length)}</span><span class="agn-link">${A.verAnt ? "Esconder" : "Ver"}</span></button>
        ${A.verAnt ? `<p class="agn-ant-txt">Retornos vencidos há mais de ${DIAS_ANTIGO} dias, a maioria vindos do Agendor. Eles não entram mais na contagem de atrasados. Abra a ficha para remarcar ou tirar o retorno.</p><div class="agn-bloco agn-atr-lista">${antigos.slice(0, A.todosAnt ? antigos.length : 30).map((i) => chip(i).replace("agn-ev-atr", "agn-ev-ant").replace('<b class="num">' + i.hora + "</b>", `<b class="num">${ddmm(i.dia)}</b>`)).join("")}${antigos.length > 30 && !A.todosAnt ? `<button type="button" class="agn-mais" data-acao="agn-todosant">Ver todos os ${fmtN(antigos.length)}</button>` : ""}</div>` : ""}</section>` : ""}</aside>`;
    return cab + aeAbas() + `<div class="agn-duas"><div class="agn-esq">${hero}${nums}${cal}</div>${lado}</div>` + (A.novo ? gaveta(painelNovoCompromisso(), "agn-fechar") : S.pv.vis || S.pv.sel ? pvGavetas() : aeGavetas());
  }
  /* ------------------------------------------------- Agenda da equipe (v144) */
  // Minha agenda / Equipe na página Agenda. Compromissos de cada pessoa ficam em `compromissos` (visita, treinamento,
  // reunião...); as demonstrações continuam vindo das fichas (agenda_vendedor) e caem na linha de quem apresenta.
  // Todos veem a agenda de todos; cada um muda só a sua; quem tem a função Gestor muda a de todos (regra também no banco).
  S.ae = { aba: null, modo: "semana", ref: hojeISO(), ocultos: new Set(), carregado: false, carregando: false, erro: false, em: 0, comps: [], pessoas: [], tipos: [], produtos: [], atas: [], verAta: null, consent: null, transcricao: null, sel: null, form: null, res: null, salvando: false, apagar: null };
  const AE_CORES = ["#2C63DB", "#1E7A46", "#C2570F", "#5B2A86", "#0E7C86", "#B0367A", "#0A1847", "#8A6A00"];
  const AE_FUNCAO = { vendedor: "Vendedor", pos_vendas: "Pós-vendas", sdr: "SDR", gestor: "Gestor" };
  const AE_ORDEM = { vendedor: 1, pos_vendas: 2, sdr: 3, gestor: 4 };
  const aeSouGestor = () => S.perfil?.funcao === "gestor" && !!S.perfil?.aprovado;
  const aeAbaPadrao = () => (aeSouGestor() ? "equipe" : "minha");
  const aeAba = () => S.ae.aba || aeAbaPadrao();
  // a agenda de SDR (retornos e ligações) continua igual; as outras funções usam a lista nova em "Minha agenda"
  const aeMinhaDeSdr = () => !ehVendedor() && !ehPos() && !aeSouGestor();
  const aePessoa = (id) => S.ae.pessoas.find((p) => p.id === id);
  const aePodeMudar = (c) => !!c && (c.usuario_id === S.user?.id || aeSouGestor());
  const aeHora = () => localSP(new Date().toISOString()).slice(11, 16);
  const aeMin = (h) => { const [a, b] = String(h || "0:0").split(":").map(Number); return a * 60 + (b || 0); };
  const aeHHMM = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

  async function carregarAE(silencioso) {
    const E = S.ae; if (E.carregando || !S.user || !S.perfil?.aprovado) return; E.carregando = true; E.erro = false;
    try {
      const desde = new Date(Date.now() - 120 * 864e5).toISOString();
      const [p, c, t, pr] = await Promise.all([
        sb.from("perfis").select("id,nome,funcao").eq("aprovado", true),
        sb.from("compromissos").select("*").gte("inicio", desde).order("inicio").limit(5000),
        sb.from("compromisso_tipos").select("nome,ordem").order("ordem").order("nome"),
        sb.from("produtos").select("nome").eq("ativo", true).order("nome"),
      ]);
      if (p.error || c.error || t.error) throw p.error || c.error || t.error;
      const PRIM = ["SCC Online", "SCL Online", "SFP Win", "Workoffice"];
      E.produtos = [...new Set([...PRIM, ...((pr.data || []).map((x) => x.nome))])].filter((n) => PRIM.includes(n) || (pr.data || []).some((x) => x.nome === n));
      const ps = (p.data || []).slice().sort((a, b) => (AE_ORDEM[a.funcao] || 9) - (AE_ORDEM[b.funcao] || 9) || a.nome.localeCompare(b.nome, "pt-BR"));
      E.pessoas = ps.map((x, i) => ({ ...x, cor: AE_CORES[i % AE_CORES.length], curto: x.nome.split(/\s+/)[0] }));
      E.comps = c.data || []; E.tipos = (t.data || []).map((x) => x.nome);
      E.carregado = true; E.em = Date.now();
    } catch (e) { console.error(e); E.erro = true; if (!silencioso) toast("Não deu para carregar a agenda da equipe."); }
    finally { E.carregando = false; }
    // atas das reuniões (à parte: se falhar, a agenda abre igual)
    try { const desde = new Date(Date.now() - 120 * 864e5).toISOString(); const { data, error } = await sb.from("atas").select("id,compromisso_id,demo_id,titulo,dia,criado_por,origem,status,partes,duracao_seg,ata,texto,erro,criado_em").gte("criado_em", desde).order("criado_em", { ascending: false }).limit(2000); if (!error) E.atas = data || []; } catch { /* sem atas */ }
    if (!S.vend.demos && !S.vend.carregando) await carregarVendedor(true);
    if (S.view === "agenda" || S.view === "relatorios") renderDados();
  }
  // atualiza sozinha a cada minuto com a Agenda aberta (o Matheus acompanha em tempo real), menos com formulário aberto
  setInterval(() => { const E = S.ae; if (S.view === "agenda" && E.carregado && !E.form && !E.res && !E.sel && !E.verAta && document.visibilityState === "visible") { E.em = 0; carregarAE(true); carregarVendedor(true); } }, 60e3);

  // tudo o que aparece na agenda da equipe: compromissos + demonstrações (na linha de quem apresenta)
  function aeItens() {
    const E = S.ae, out = [], hj = hojeISO(), agora = aeHora();
    for (const c of E.comps) {
      const l = localSP(c.inicio), lf = localSP(c.fim), dia = l.slice(0, 10), ini = l.slice(11, 16), fim = lf.slice(0, 10) === dia ? lf.slice(11, 16) : "23:59";
      out.push({ k: "c", id: c.id, pessoa: c.usuario_id, dia, ini, fim, titulo: c.titulo, tipos: c.tipos || [], prods: c.produtos || [], urgente: c.urgente, status: c.status, end: c.endereco, c });
    }
    const vend = E.pessoas.filter((p) => p.funcao === "vendedor");
    for (const d of S.vend.demos || []) {
      if (!d.dia || !["agendada", "realizada", "nao_realizada"].includes(d.status)) continue;
      const ap = String(d.apresentador || "").trim().toLowerCase().split(/\s+/)[0];
      const p = E.pessoas.find((x) => x.curto.toLowerCase() === ap) || (ap ? null : vend[0]); if (!p) continue; // quem apresenta ainda sem conta: entra quando a conta for aprovada
      out.push({ k: "d", id: d.demo_id, pessoa: p.id, dia: d.dia, ini: d.hora, fim: aeHHMM(Math.min(aeMin(d.hora) + 60, 23 * 60 + 59)), titulo: d.nome, tipos: [d.formato === "presencial" ? "Demonstração presencial" : "Demonstração virtual"], prods: ["SCC Online"], urgente: false, status: d.status === "realizada" ? "realizada" : d.status === "nao_realizada" ? "cancelada" : null, end: [d.cidade, d.uf].filter(Boolean).join(" - "), d });
    }
    for (const i of out) i.pend = !i.status && (i.dia < hj || (i.dia === hj && i.fim <= agora));
    return out.sort((a, b) => (a.dia + a.ini < b.dia + b.ini ? -1 : 1));
  }
  const aeStatusTxt = (i) => (i.status === "realizada" ? (i.k === "d" ? "Aconteceu" : "Realizada") : i.status === "remarcada" ? "Remarcada" : i.status === "cancelada" ? (i.k === "d" ? "Não aconteceu" : "Cancelada") : i.pend ? "Como foi?" : "");
  const aeStatusCls = (i) => (i.status === "realizada" ? "ae-st-ok" : i.status === "remarcada" ? "ae-st-re" : i.status === "cancelada" ? "ae-st-ca" : i.pend ? "ae-st-pe" : "");

  function aeEv(i, comPessoa) {
    const p = aePessoa(i.pessoa), cls = i.status === "cancelada" || i.status === "remarcada" ? "ae-ev-off" : i.status ? "ae-ev-feito" : "";
    return `<button type="button" class="ae-ev ${cls}" style="--c:${p?.cor || "#5B6475"}" data-acao="ae-ver" data-k="${i.k}" data-id="${i.id}" title="${esc(`${i.ini}–${i.fim} · ${p?.curto || ""} · ${i.titulo}`)}">
      <span class="ae-ev-h num">${i.ini}–${i.fim}${comPessoa && p ? ` · ${esc(p.curto)}` : ""}</span>${i.urgente ? '<span class="ae-urg">Urgente</span>' : ""}
      <b>${esc(i.titulo)}</b><span class="ae-ev-t">${esc(i.tipos.join(" + "))}${i.prods?.length ? ` · <span class="ae-ev-p">${esc(i.prods.join(", "))}</span>` : ""}</span>${i.pend ? '<span class="ae-pend">falta o "como foi"</span>' : ""}${aeAtasDe(i).some((a) => a.status === "pronta") ? '<span class="ae-tem-ata">Ata</span>' : ""}</button>`;
  }
  function aeCab(sub) {
    const novo = aeAba() === "minha" && aeMinhaDeSdr()
      ? `<button type="button" class="btn btn-primario agn-novo" data-acao="agn-novo">+ Novo compromisso</button>`
      : `<button type="button" class="btn btn-primario agn-novo" data-acao="ae-novo">+ Novo compromisso</button>`;
    const st = avisosStatus(), botaoAviso = st === "granted" || st === "denied" || st === "sem" ? "" : `<button type="button" class="btn btn-sec" data-acao="av-ativar">${ICONE.sino.replace('width="20" height="20"', 'width="18" height="18"')} Ativar avisos</button>`;
    return `<div class="cabeca agn-cab"><div class="pilha" style="gap:4px"><h1>Agenda</h1><p class="fraco" style="margin:0">${sub}</p></div><div class="linha-flex">${botaoAviso}${novo}</div></div>`;
  }
  function aeAbas() {
    const a = aeAba(), E = S.ae;
    const modos = a === "equipe" ? `<div class="ae-seg" role="tablist" aria-label="Ver por">${[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([k, l]) => `<button type="button" role="tab" data-acao="ae-modo" data-v="${k}" aria-selected="${E.modo === k}">${l}</button>`).join("")}</div>` : "";
    return `<div class="ae-barra"><div class="ae-seg" role="tablist" aria-label="Agenda">${[["minha", "Minha agenda"], ["equipe", "Equipe"]].map(([k, l]) => `<button type="button" role="tab" data-acao="ae-aba" data-v="${k}" aria-selected="${a === k}">${l}</button>`).join("")}</div>${modos}</div>`;
  }
  // a página inteira quando não é a agenda de SDR (Equipe para todos; Minha agenda do vendedor, pós-vendas e gestor)
  function aeTelaToda() {
    const E = S.ae, a = aeAba();
    if (!E.carregado && !E.carregando && !E.erro) carregarAE(true); else if (E.carregado && !E.carregando && Date.now() - E.em > 60e3 && !E.form && !E.res) carregarAE(true);
    if (!S.ag.carregado) carregarAgenda();
    const sub = a === "equipe" ? (aeSouGestor() ? "A agenda de toda a equipe. Você vê e organiza a de todos." : "A agenda de toda a equipe. Você vê tudo e muda só a sua.") : "Seus compromissos, visitas e demonstrações";
    const corpo = !E.carregado ? `<div class="cartao vazio">${E.erro ? 'Não deu para carregar. <button type="button" class="mini" data-acao="ae-recarregar">Tentar de novo</button>' : "Carregando a agenda…"}</div>` : a === "equipe" ? aeEquipe() : aeMinha();
    return aeCab(sub) + aeAbas() + corpo + aeGavetas();
  }
  function aeGavetas() {
    const E = S.ae;
    if (S.vend.res) { const d = (S.vend.demos || []).find((x) => x.demo_id === S.vend.res); if (d) return gaveta(painelResultadoDemo(d), "vn-fechar"); }
    if (E.verAta) { const h = aeAtaHtml(); if (h) return gaveta(h, "ae-ata-fechar"); }
    if (E.form) return gaveta(aeFormHtml(), "ae-fechar");
    if (E.sel) { const h = aeDetalhe(); if (h) return gaveta(h, "ae-fechar"); }
    return "";
  }

  function aeResumo(itens) {
    const hj = hojeISO(), seg = segundaDe(hj), dom = somaDias(seg, 6);
    const n = (f) => fmtN(itens.filter(f).length);
    const card = (v, r, cls = "") => `<div class="ae-num ${cls}"><b class="num">${v}</b><span>${r}</span></div>`;
    return `<div class="ae-nums">${card(n((i) => i.dia === hj && i.status !== "cancelada" && i.status !== "remarcada"), "hoje")}${card(n((i) => i.dia >= seg && i.dia <= dom && i.status !== "remarcada"), "nesta semana")}${card(n((i) => i.dia >= seg && i.dia <= dom && i.status === "realizada"), "realizados na semana")}${card(n((i) => i.urgente && !i.status), "urgentes em aberto", "ae-num-urg")}${card(n((i) => i.pend), 'sem "como foi"', "ae-num-pe")}</div>`;
  }
  function aeEquipe() {
    const E = S.ae, todos = aeItens(), vis = E.pessoas.filter((p) => !E.ocultos.has(p.id)), ids = new Set(vis.map((p) => p.id));
    const itens = todos.filter((i) => ids.has(i.pessoa)), hj = hojeISO();
    const chips = E.pessoas.map((p) => `<button type="button" class="ae-pchip" style="--c:${p.cor}" data-acao="ae-pessoa" data-id="${p.id}" aria-pressed="${!E.ocultos.has(p.id)}"><i></i>${esc(p.curto)}</button>`).join("");
    let titulo, passo, corpo;
    if (E.modo === "dia") {
      titulo = `${DIAS[isoData(E.ref).getUTCDay()].slice(0, 3)} ${ddmm(E.ref)}${E.ref === hj ? " · hoje" : ""}`; passo = 1;
      const H0 = 7, H1 = 20, PX = 54, alt = (H1 - H0) * PX, top = (h) => Math.max(0, (aeMin(h) - H0 * 60) * PX / 60);
      const linhas = Array.from({ length: H1 - H0 }, (_, k) => `<div class="ae-hl" style="top:${k * PX}px"></div>`).join("");
      const cols = vis.map((p) => { const es = itens.filter((i) => i.pessoa === p.id && i.dia === E.ref);
        return `<div class="ae-dcol"><div class="ae-dcab" style="--c:${p.cor}"><i></i>${esc(p.curto)}</div><div class="ae-horas" style="height:${alt}px">${linhas}${es.map((i) => `<div class="ae-bl" style="top:${top(i.ini)}px;height:${Math.max(40, (aeMin(i.fim) - aeMin(i.ini)) * PX / 60 - 3)}px">${aeEv(i)}</div>`).join("")}</div></div>`; }).join("");
      corpo = `<p class="t12 fraco ae-dica">Os espaços em branco são horários livres.</p><div class="ae-rola"><div class="ae-dia" style="grid-template-columns:52px repeat(${vis.length || 1},minmax(160px,1fr))"><div><div class="ae-dcab"></div><div class="ae-horas" style="height:${alt}px">${Array.from({ length: H1 - H0 }, (_, k) => `<div class="ae-hl ae-hl-n" style="top:${k * PX}px">${H0 + k}h</div>`).join("")}</div></div>${cols || '<div class="vazio">Escolha ao menos uma pessoa.</div>'}</div></div>`;
    } else if (E.modo === "mes") {
      const ini = E.ref.slice(0, 8) + "01", m = +ini.slice(5, 7), c0 = segundaDe(ini), dias = Array.from({ length: 42 }, (_, k) => somaDias(c0, k));
      titulo = `${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} de ${ini.slice(0, 4)}`; passo = "m";
      corpo = `<div class="ae-mes">${["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => `<span class="ae-mdn">${d}</span>`).join("")}${dias.map((d) => { const es = itens.filter((i) => i.dia === d && i.status !== "remarcada");
        return `<div class="ae-md ${+d.slice(5, 7) !== m ? "ae-fora" : ""} ${d === hj ? "ae-hoje" : ""}"><button type="button" class="ae-mn num" data-acao="ae-irdia" data-dia="${d}">${+d.slice(8)}</button>${es.slice(0, 3).map((i) => { const p = aePessoa(i.pessoa); return `<button type="button" class="ae-ev ae-ev-mini ${i.status ? "ae-ev-feito" : ""}" style="--c:${p?.cor}" data-acao="ae-ver" data-k="${i.k}" data-id="${i.id}" title="${esc(`${i.ini} · ${p?.curto} · ${i.titulo}`)}"><span class="num">${i.ini}</span> ${i.urgente ? "! " : ""}<b>${esc(p?.curto || "")}</b> · ${esc(i.titulo)}</button>`; }).join("")}${es.length > 3 ? `<button type="button" class="agn-mais" data-acao="ae-irdia" data-dia="${d}">+${es.length - 3} mais</button>` : ""}</div>`; }).join("")}</div>`;
    } else {
      const ini = segundaDe(E.ref), dias = Array.from({ length: 6 }, (_, k) => somaDias(ini, k)); passo = 7;
      titulo = `${ddmm(dias[0])} a ${ddmm(dias[5])}`;
      corpo = `<div class="ae-rola"><table class="ae-sem"><thead><tr><th>Pessoa</th>${dias.map((d) => `<th class="${d === hj ? "ae-th-hoje" : ""}"><button type="button" data-acao="ae-irdia" data-dia="${d}">${DIAS[isoData(d).getUTCDay()].slice(0, 3)} ${ddmm(d)}</button></th>`).join("")}</tr></thead><tbody>
        ${vis.map((p) => `<tr><th scope="row" class="ae-quem" style="--c:${p.cor}"><i></i><span>${esc(p.curto)}<small>${AE_FUNCAO[p.funcao] || ""}</small></span></th>${dias.map((d) => { const es = itens.filter((i) => i.pessoa === p.id && i.dia === d); return `<td class="${d === hj ? "ae-td-hoje" : ""}">${es.map((i) => aeEv(i)).join("") || '<span class="ae-livre">livre</span>'}</td>`; }).join("")}</tr>`).join("") || `<tr><td colspan="7" class="vazio">Escolha ao menos uma pessoa.</td></tr>`}</tbody></table></div>`;
    }
    const faltam = E.pessoas.length < 5 ? `<p class="t12 fraco ae-dica">Aparecem aqui as pessoas com conta aprovada no sistema. Quem ainda não tem conta entra na agenda assim que for aprovado em Equipe.</p>` : "";
    return `<div class="ae-equipe">${aeResumo(itens)}<div class="ae-ctrl"><div class="linha-flex ae-nav"><button type="button" class="agn-seta" data-acao="ae-nav" data-v="-${passo}" aria-label="Anterior">‹</button><button type="button" class="agn-hojebt" data-acao="ae-hoje">Hoje</button><button type="button" class="agn-seta" data-acao="ae-nav" data-v="${passo}" aria-label="Próximo">›</button><b class="ae-tit">${titulo}</b></div><div class="ae-pessoas">${chips}</div></div>${corpo}${faltam}</div>`;
  }
  // Minha agenda (vendedor, pós-vendas, gestor): pendências de "como foi" e os próximos dias, com os retornos das fichas dele
  function aeMinha() {
    const eu = S.user.id, hj = hojeISO(), todos = aeItens().filter((i) => i.pessoa === eu && i.status !== "remarcada");
    if (S.ag.carregado) for (const r of itensAgenda()) if (r.tipo === "retorno" && r.dia >= somaDias(hj, -7)) todos.push({ k: "r", id: r.f.id, pessoa: eu, dia: r.dia, ini: r.hora, fim: r.hora, titulo: r.f.nome, tipos: ["Retorno"], end: r.f.retorno_nota || "", status: null, pend: false });
    todos.sort((a, b) => (a.dia + a.ini < b.dia + b.ini ? -1 : 1));
    const pend = todos.filter((i) => i.pend), prox = todos.filter((i) => i.dia >= hj && !i.pend);
    const linha = (i) => { const p = aePessoa(i.pessoa), stt = aeStatusTxt(i);
      return `<button type="button" class="ae-li" style="--c:${i.k === "r" ? "#5B6475" : p?.cor || "#2C63DB"}" data-acao="${i.k === "r" ? "ag-abrir" : "ae-ver"}" data-k="${i.k}" data-id="${i.id}"><span class="ae-li-h num">${i.dia < hj ? ddmm(i.dia) : i.ini}${i.k !== "r" && i.dia >= hj ? `<small>${i.fim}</small>` : ""}</span><span class="ae-li-t"><b>${esc(i.titulo)}</b>${i.urgente ? '<span class="ae-urg">Urgente</span>' : ""}${i.end ? `<small>${esc(i.end)}</small>` : ""}<span class="ae-tags">${i.tipos.map((t) => `<span>${esc(t)}</span>`).join("")}${(i.prods || []).map((t) => `<span class="ae-tag-p">${esc(t)}</span>`).join("")}</span></span><span class="ae-li-st">${i.k !== "r" && aeAtasDe(i).some((a) => a.status === "pronta") ? '<span class="ae-st ae-st-ata">Ata</span>' : ""}${stt ? `<span class="ae-st ${aeStatusCls(i)}">${stt}</span>` : ""}</span></button>`; };
    const grupos = new Map(); for (const i of prox) { if (!grupos.has(i.dia)) grupos.set(i.dia, []); grupos.get(i.dia).push(i); }
    const nomeDia = (d) => (d === hj ? "Hoje" : d === somaDias(hj, 1) ? "Amanhã" : DIAS[isoData(d).getUTCDay()][0].toUpperCase() + DIAS[isoData(d).getUTCDay()].slice(1));
    return `<div class="ae-minha">${pend.length ? `<section class="cartao ae-bloco ae-bloco-pe"><h2>Falta contar como foi · ${pend.length}</h2><p class="t12 fraco">É isso que monta o seu relatório da semana sozinho.</p>${pend.map(linha).join("")}</section>` : ""}
      ${grupos.size ? [...grupos].slice(0, 14).map(([d, l]) => `<section class="ae-gdia"><h3>${nomeDia(d)} · ${ddmm(d)}</h3>${l.map(linha).join("")}</section>`).join("") : '<div class="cartao vazio">Nada marcado para os próximos dias. Use "+ Novo compromisso" para colocar uma visita na sua agenda.</div>'}</div>`;
  }

  function aeDetalhe() {
    const E = S.ae, i = aeItens().find((x) => x.k === E.sel.k && String(x.id) === String(E.sel.id)); if (!i) { E.sel = null; return ""; }
    const p = aePessoa(i.pessoa), quando = `${DIAS[isoData(i.dia).getUTCDay()]}, ${ddmmaaaa(i.dia)}, ${i.ini} às ${i.fim}`;
    const cab = `<button type="button" class="mini fechar-painel" data-acao="ae-fechar">Fechar ✕</button><div class="pilha" style="gap:2px"><span class="ae-quem-t" style="--c:${p?.cor}"><i></i>${esc(p?.nome || "")} · ${AE_FUNCAO[p?.funcao] || ""}</span><h2>${esc(i.titulo)}</h2>${i.urgente ? '<span class="ae-urg ae-urg-g">Urgente · pedido do Matheus</span>' : ""}</div>`;
    if (i.k === "d") {
      const d = i.d, minha = S.ag.fichas.some((f) => f.id === d.ficha_id), pode = d.status === "agendada" && (i.pessoa === S.user.id || aeSouGestor());
      return `<aside class="cartao painel ae-det" aria-label="Demonstração">${cab}
        <dl class="ae-info"><dt>Quando</dt><dd>${quando}</dd><dt>Tipo</dt><dd>${esc(i.tipos[0])}</dd><dt>Produto</dt><dd><span class="ae-tags"><span class="ae-tag-p">SCC Online</span></span></dd><dt>Cidade</dt><dd>${esc(i.end || "—")}</dd><dt>Sistema</dt><dd>${esc(d.sistema || "—")}</dd><dt>Responsável</dt><dd>${esc(d.responsavel || "—")}</dd><dt>Agendada por</dt><dd>${esc(d.agendada_por || "—")}</dd>${d.nota ? `<dt>Anotação</dt><dd>${esc(d.nota)}</dd>` : ""}</dl>
        <div class="ae-caixa"><h3>Como foi</h3>${d.status === "agendada" ? (pode ? `<p class="t13 fraco" style="margin:0">Quem apresenta registra o resultado. Entra nos relatórios e em Oportunidades como sempre.</p><div><button type="button" class="btn btn-primario" data-acao="ae-demo-res" data-id="${d.demo_id}">Registrar resultado</button></div>` : `<p class="t13 fraco" style="margin:0">${esc(p?.curto || "Quem apresenta")} registra o resultado depois da demonstração.</p>`) : `<p style="margin:0"><span class="ae-st ${aeStatusCls(i)}">${aeStatusTxt(i)}</span></p>`}</div>
        ${aeAtaCaixa(i)}
        ${minha ? `<div class="linha-flex"><button type="button" class="btn btn-sec" data-acao="ag-abrir" data-id="${d.ficha_id}">Abrir a ficha</button></div>` : ""}</aside>`;
    }
    const c = i.c, pode = aePodeMudar(c), por = aePessoa(c.criado_por), R = E.res && E.res.id === c.id ? E.res : null;
    const resolvido = c.status ? `<p style="margin:0"><span class="ae-st ${aeStatusCls(i)}">${aeStatusTxt(i)}</span>${c.resolvido_em ? ` <span class="t12 fraco">em ${ddmm(localSP(c.resolvido_em).slice(0, 10))}</span>` : ""}</p>${c.nota ? `<p style="margin:0">${esc(c.nota)}</p>` : ""}` : "";
    let como;
    if (!pode) como = c.status ? resolvido : `<p class="t13 fraco" style="margin:0">${esc(aePessoa(c.usuario_id)?.curto || "A pessoa")} ainda não contou como foi.</p>`;
    else if (c.status && !R) como = `${resolvido}<div><button type="button" class="mini" data-acao="ae-res-mudar" data-id="${c.id}">Mudar</button></div>`;
    else { const r = R || { como: null, nota: "", dia: i.dia, ini: i.ini, fim: i.fim };
      como = `<div class="ae-res">${[["realizada", "Realizada"], ["remarcada", "Remarcada"], ["cancelada", "Cancelada"]].map(([k, l]) => `<button type="button" class="ae-res-b ae-res-${k}" data-acao="ae-res" data-v="${k}" data-id="${c.id}" aria-pressed="${r.como === k}">${l}</button>`).join("")}</div>
        ${r.como === "remarcada" && !c.status ? `<div class="ae-tres"><div class="campo"><label for="ae-r-dia">Novo dia</label><input id="ae-r-dia" data-ae-r="dia" type="date" class="input" value="${esc(r.dia)}"></div><div class="campo"><label for="ae-r-ini">Início</label><input id="ae-r-ini" data-ae-r="ini" type="time" class="input" value="${esc(r.ini)}"></div><div class="campo"><label for="ae-r-fim">Fim</label><input id="ae-r-fim" data-ae-r="fim" type="time" class="input" value="${esc(r.fim)}"></div></div>` : ""}
        <div class="campo"><label for="ae-r-nota">O que aconteceu (curto)</label><textarea id="ae-r-nota" data-ae-r="nota" class="input ae-txt" rows="3" maxlength="2000" placeholder="Ex.: treinei o financeiro, pediram mais um usuário">${esc(r.nota || "")}</textarea></div>
        <div class="linha-flex"><button type="button" class="btn btn-primario" data-acao="ae-res-salvar" data-id="${c.id}" ${E.salvando ? "disabled" : ""}>${E.salvando ? "Salvando…" : "Salvar"}</button>${R && c.status ? `<button type="button" class="btn btn-sec" data-acao="ae-res-cancelar">Cancelar</button>` : ""}</div>`; }
    const apagando = E.apagar === c.id;
    return `<aside class="cartao painel ae-det" aria-label="Compromisso">${cab}
      <dl class="ae-info"><dt>Quando</dt><dd>${quando}</dd><dt>Tipo</dt><dd><span class="ae-tags">${i.tipos.map((t) => `<span>${esc(t)}</span>`).join("")}</span></dd>${i.prods.length ? `<dt>Produto</dt><dd><span class="ae-tags">${i.prods.map((t) => `<span class="ae-tag-p">${esc(t)}</span>`).join("")}</span></dd>` : ""}${c.endereco ? `<dt>Endereço</dt><dd>${esc(c.endereco)}</dd>` : ""}${c.obs ? `<dt>Observação</dt><dd>${esc(c.obs)}</dd>` : ""}<dt>Marcado por</dt><dd>${esc(por?.curto || "—")}</dd></dl>
      <div class="ae-caixa"><h3>Como foi</h3>${como}</div>
      ${aeAtaCaixa(i)}
      ${pode ? `<div class="linha-flex"><button type="button" class="btn btn-sec" data-acao="ae-editar" data-id="${c.id}">Editar</button><button type="button" class="btn btn-perigo" data-acao="ae-apagar" data-id="${c.id}">${apagando ? "Clique de novo para excluir" : "Excluir"}</button></div>` : `<p class="ae-aviso">Você está vendo a agenda de ${esc(aePessoa(c.usuario_id)?.curto || "outra pessoa")}. Só ${esc(aePessoa(c.usuario_id)?.curto || "a pessoa")} e o Gestor podem mudar este compromisso.</p>`}</aside>`;
  }

  // formulário de compromisso (novo ou editar); o estado fica em S.ae.form, então nada se perde quando a tela redesenha
  function aeNovoForm(base) {
    const eu = S.user.id, E = S.ae, hj = hojeISO();
    const dia = base?.dia || (aeAba() === "equipe" && E.modo === "dia" ? E.ref : hj);
    let ini = "09:00"; if (dia === hj) { const m = Math.ceil((aeMin(aeHora()) + 30) / 30) * 30; if (m < 22 * 60) ini = aeHHMM(m); }
    return { id: null, pessoa: base?.pessoa || eu, dia, ini, fim: aeHHMM(aeMin(ini) + 60), tipos: ["Visita"], produtos: [], titulo: "", endereco: "", obs: "", urgente: false, novoTipo: "", confirmou: false, demoFicha: null, demoBusca: "", demoProd: ["SCC Online"] };
  }
  function aeFormHtml() {
    const F = S.ae.form, E = S.ae, eu = S.user.id, ges = aeSouGestor();
    const alvos = ges ? E.pessoas : E.pessoas.filter((p) => p.id === eu || (aeMinhaDeSdr() && p.funcao === "vendedor"));
    const alvo = aePessoa(F.pessoa), demo = !F.id && F.pessoa !== eu && !ges && alvo?.funcao === "vendedor";
    const ocup = (F.pessoa !== eu || ges) ? aeItens().filter((i) => i.pessoa === F.pessoa && i.dia === F.dia && i.status !== "cancelada" && i.status !== "remarcada" && !(i.k === "c" && i.id === F.id)) : [];
    const ocupHtml = (F.pessoa !== eu || ges) && alvo ? `<p class="ae-aviso"><b>Agenda de ${esc(alvo.curto)} em ${ddmm(F.dia)}:</b> ${ocup.length ? ocup.map((i) => `ocupado ${i.ini}–${i.fim}`).join(" · ") + ". O resto do dia está livre." : "o dia todo livre."}</p>` : "";
    const pessoaSel = alvos.length > 1 ? `<div class="campo"><label for="ae-f-pessoa">Na agenda de</label><select id="ae-f-pessoa" data-ae-f="pessoa" class="input" ${F.id ? "disabled" : ""}>${alvos.map((p) => `<option value="${p.id}" ${p.id === F.pessoa ? "selected" : ""}>${esc(p.nome)}${AE_FUNCAO[p.funcao] ? ` (${AE_FUNCAO[p.funcao]})` : ""}</option>`).join("")}</select></div>` : "";
    const demoComFim = `<div class="campo"><label for="ae-f-fim">Fim</label><input id="ae-f-fim" data-ae-f="fim" type="time" class="input" value="${esc(F.fim)}" required></div>`, demoSemFim = "<!--sem-fim-->";
    const quando = `<div class="ae-tres"><div class="campo"><label for="ae-f-dia">Dia</label><input id="ae-f-dia" data-ae-f="dia" type="date" class="input" value="${esc(F.dia)}" required></div><div class="campo"><label for="ae-f-ini">Início</label><input id="ae-f-ini" data-ae-f="ini" type="time" class="input" value="${esc(F.ini)}" required></div>${demo ? demoSemFim : demoComFim}</div>`;
    const prodChips = (lista, acao) => `<div class="ae-tipos">${E.produtos.map((t) => `<button type="button" class="ae-tipo ae-prod" data-acao="${acao}" data-v="${esc(t)}" aria-pressed="${lista.includes(t)}">${esc(t)}</button>`).join("")}</div>`;
    if (demo) {
      // SCC Online = demo do funil, agendada na ficha (conta nos relatórios e nos indicadores); os outros produtos entram direto na agenda dele
      const q = (F.demoBusca || "").trim(), ql = q.toLowerCase(), fichas = S.ag.fichas || [], sel = F.demoFicha ? fichas.find((f) => f.id === F.demoFicha) : null;
      const pelaFicha = F.demoProd.includes("SCC Online");
      const achadas = ql.length >= 2 ? fichas.filter((f) => `${f.nome} ${f.cidade || ""}`.toLowerCase().includes(ql)).slice(0, 8) : [];
      const livre = !pelaFicha && F.demoLivre ? F.demoLivre : "";
      const escolhida = sel ? `<b>${esc(sel.nome)}</b><span class="t12 fraco">${esc([sel.cidade, sel.uf].filter(Boolean).join(" - "))}</span>` : livre ? `<b>${esc(livre)}</b><span class="t12 fraco">Sem ficha</span>` : "";
      const pronto = pelaFicha ? !!sel : !!(sel || livre) && F.demoProd.length > 0;
      return `<aside class="cartao painel ae-form" aria-label="Agendar demonstração"><button type="button" class="mini fechar-painel" data-acao="ae-fechar">Fechar ✕</button>
        <div class="pilha" style="gap:2px"><h2>Demonstração para ${esc(alvo.curto)}</h2><span class="t13 fraco">Na agenda de ${esc(alvo.curto)} você marca só demonstração.</span></div>
        ${pessoaSel}
        <div class="campo"><span class="rotulo">De qual produto? (pode marcar mais de um)</span>${prodChips(F.demoProd, "ae-dprod")}<span class="t12 fraco">${pelaFicha ? "Com SCC Online a demo é agendada na ficha, como sempre: conta nos relatórios e cai sozinha na agenda dele." : "Sem SCC Online a demo entra direto na agenda dele."}</span></div>
        ${quando.replace(demoSemFim, pelaFicha ? demoSemFim : demoComFim)}${ocupHtml}
        ${escolhida ? `<div class="agn-escolhida"><span class="pilha" style="gap:0">${escolhida}</span><button type="button" class="mini" data-acao="ae-demo-trocar">Trocar</button></div>`
        : `<div class="campo"><label for="ae-f-dbusca">Administradora</label><input id="ae-f-dbusca" data-ae-f="demoBusca" class="input" placeholder="Digite o nome" value="${esc(F.demoBusca || "")}" autocomplete="off"></div><div class="agn-achadas">${achadas.map((f) => `<button type="button" class="agn-li" data-acao="ae-demo-escolher" data-id="${f.id}"><span class="agn-li-t"><b>${esc(f.nome)}</b><span>${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}</span></span></button>`).join("")}${!pelaFicha && q.length >= 2 ? `<button type="button" class="agn-li" data-acao="ae-demo-livre"><span class="agn-li-t"><b>Usar "${esc(q)}"</b><span>Sem ficha</span></span></button>` : ""}${!achadas.length && pelaFicha && q.length >= 2 ? '<p class="agn-vazio">Nenhuma administradora sua com esse nome.</p>' : ""}</div>`}
        ${pelaFicha ? "" : `<div class="campo"><label for="ae-f-end">Endereço</label><input id="ae-f-end" data-ae-f="endereco" class="input" maxlength="240" placeholder="Rua, número, cidade (ou Online)" value="${esc(F.endereco)}"></div><div class="campo"><label for="ae-f-obs">Observação</label><textarea id="ae-f-obs" data-ae-f="obs" class="input ae-txt" rows="3" maxlength="2000">${esc(F.obs)}</textarea></div>`}
        <div>${pelaFicha ? `<button type="button" class="btn btn-primario" data-acao="ae-demo-ficha" ${pronto ? "" : "disabled"}>Continuar: agendar a demo na ficha</button>` : `<button type="button" class="btn btn-primario" data-acao="ae-salvar" ${pronto && !E.salvando ? "" : "disabled"}>${E.salvando ? "Salvando…" : `Salvar na agenda de ${esc(alvo.curto)}`}</button>`}</div></aside>`;
    }
    const tipos = [...new Set([...E.tipos, ...F.tipos])];
    return `<aside class="cartao painel ae-form" aria-label="${F.id ? "Editar compromisso" : "Novo compromisso"}"><button type="button" class="mini fechar-painel" data-acao="ae-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${F.id ? "Editar compromisso" : "Novo compromisso"}</h2><span class="t13 fraco">${alvos.length > 1 ? "Escolha de quem é a agenda." : "Entra na sua agenda e todo o time vê."}</span></div>
      ${pessoaSel}${quando}${ocupHtml}
      <div class="campo"><span class="rotulo">Tipo (pode marcar mais de um)</span><div class="ae-tipos">${tipos.map((t) => `<button type="button" class="ae-tipo" data-acao="ae-tipo" data-v="${esc(t)}" aria-pressed="${F.tipos.includes(t)}">${esc(t)}</button>`).join("")}</div>
        <div class="linha-flex ae-novotipo"><input id="ae-f-novotipo" data-ae-f="novoTipo" class="input" maxlength="40" placeholder="Criar outro tipo" value="${esc(F.novoTipo || "")}"><button type="button" class="btn btn-sec" data-acao="ae-tipo-novo">Adicionar</button></div></div>
      <div class="campo"><span class="rotulo">Produto ou serviço (opcional, pode marcar mais de um)</span>${prodChips(F.produtos, "ae-prod")}</div>
      <div class="campo"><label for="ae-f-titulo">Administradora ou assunto</label><input id="ae-f-titulo" data-ae-f="titulo" class="input" maxlength="160" list="ae-adms" placeholder="Ex.: Atlântica Administradora" value="${esc(F.titulo)}"><datalist id="ae-adms">${[...new Set([...(S.ag.fichas || []).map((f) => f.nome), ...(S.op.lista || []).map((o) => o.nome)].filter(Boolean))].slice(0, 400).map((n) => `<option value="${esc(n)}"></option>`).join("")}</datalist></div>
      <div class="campo"><label for="ae-f-end">Endereço</label><input id="ae-f-end" data-ae-f="endereco" class="input" maxlength="240" placeholder="Rua, número, bairro, cidade (ou Online)" value="${esc(F.endereco)}"></div>
      <div class="campo"><label for="ae-f-obs">Observação</label><textarea id="ae-f-obs" data-ae-f="obs" class="input ae-txt" rows="3" maxlength="2000">${esc(F.obs)}</textarea></div>
      <label class="ae-chk"><input type="checkbox" data-ae-f="urgente" ${F.urgente ? "checked" : ""}> Urgente / pedido do Matheus</label>
      <div class="linha-flex"><button type="button" class="btn btn-primario" data-acao="ae-salvar" ${E.salvando ? "disabled" : ""}>${E.salvando ? "Salvando…" : F.confirmou ? "Salvar mesmo assim" : "Salvar"}</button><button type="button" class="btn btn-sec" data-acao="ae-fechar">Cancelar</button></div></aside>`;
  }
  function aeRedesenharForm() { const p = app.querySelector(".gaveta .ae-form"); if (!p) return render(); const foco = document.activeElement?.id, t = document.createElement("template"); t.innerHTML = aeFormHtml(); p.replaceWith(t.content.firstElementChild); if (foco) document.getElementById(foco)?.focus(); }
  function aeRedesenharDet() { const p = app.querySelector(".gaveta .ae-det"); if (!p) return render(); const t = document.createElement("template"); t.innerHTML = aeDetalhe(); p.replaceWith(t.content.firstElementChild); }

  async function aeSalvar() {
    const E = S.ae, F = E.form; if (!F || E.salvando) return;
    const alvo = aePessoa(F.pessoa), modoDemo = !F.id && F.pessoa !== S.user.id && !aeSouGestor() && alvo?.funcao === "vendedor";
    if (modoDemo) { const fx = F.demoFicha ? (S.ag.fichas || []).find((f) => f.id === F.demoFicha) : null; F.tipos = ["Demonstração"]; F.produtos = F.demoProd.slice(); F.titulo = fx?.nome || F.demoLivre || ""; }
    F.titulo = F.titulo.trim(); F.endereco = F.endereco.trim(); F.obs = F.obs.trim();
    if (!F.tipos.length) { toast("Marque pelo menos um tipo."); return; }
    if (!F.titulo) { toast("Escreva a administradora ou o assunto."); $("#ae-f-titulo")?.focus(); return; }
    if (!F.dia || !F.ini || !F.fim) { toast("Preencha o dia, o início e o fim."); return; }
    if (F.fim <= F.ini) { toast("O fim precisa ser depois do início."); $("#ae-f-fim")?.focus(); return; }
    const choque = aeItens().find((i) => i.pessoa === F.pessoa && i.dia === F.dia && !i.status && !(i.k === "c" && i.id === F.id) && i.ini < F.fim && F.ini < i.fim);
    if (choque && !F.confirmou) { F.confirmou = true; aeRedesenharForm(); toast(`${aePessoa(F.pessoa)?.curto || "A pessoa"} já tem ${choque.titulo} às ${choque.ini}. Clique de novo para salvar mesmo assim.`); return; }
    const ficha = (F.demoFicha && (S.ag.fichas || []).find((f) => f.id === F.demoFicha)) || (S.ag.fichas || []).find((f) => f.nome === F.titulo);
    const dados = { inicio: tsSP(F.dia, F.ini), fim: tsSP(F.dia, F.fim), tipos: F.tipos, produtos: F.produtos || [], titulo: F.titulo, endereco: F.endereco || null, obs: F.obs || null, urgente: F.urgente, ficha_id: ficha?.id || null };
    E.salvando = true; aeRedesenharForm();
    const q = F.id ? sb.from("compromissos").update(dados).eq("id", F.id) : sb.from("compromissos").insert({ ...dados, usuario_id: F.pessoa, criado_por: S.user.id });
    const { data, error } = await q.select("*").single();
    E.salvando = false;
    if (error) { console.error(error); toast("Não foi possível salvar. Tente de novo."); aeRedesenharForm(); return; }
    if (F.id) E.comps = E.comps.map((c) => (c.id === data.id ? data : c)); else E.comps.push(data);
    E.comps.sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
    const quem = aePessoa(data.usuario_id); E.form = null; E.sel = null; E.ref = F.dia;
    toast(F.id ? "Compromisso alterado." : data.usuario_id === S.user.id ? `Marcado na sua agenda: ${ddmm(F.dia)} às ${F.ini}.` : `Marcado na agenda de ${quem?.curto || "da pessoa"}: ${ddmm(F.dia)} às ${F.ini}.`);
    render();
  }
  async function aeSalvarResultado(id) {
    const E = S.ae, R = E.res, c = E.comps.find((x) => x.id === id); if (!R || !c || E.salvando) return;
    if (!R.como) { toast("Escolha: realizada, remarcada ou cancelada."); return; }
    if (R.como === "remarcada" && !c.status) {
      if (!R.dia || !R.ini || !R.fim || R.fim <= R.ini) { toast("Escolha o novo dia e um horário com fim depois do início."); return; }
      if (tsSP(R.dia, R.ini) === c.inicio || (R.dia + R.ini === localSP(c.inicio).slice(0, 16).replace("T", ""))) { toast("Escolha um dia ou horário diferente."); return; }
    }
    E.salvando = true; aeRedesenharDet();
    let novo = null;
    if (R.como === "remarcada" && !c.status) {
      const ins = await sb.from("compromissos").insert({ usuario_id: c.usuario_id, criado_por: S.user.id, inicio: tsSP(R.dia, R.ini), fim: tsSP(R.dia, R.fim), tipos: c.tipos, produtos: c.produtos || [], titulo: c.titulo, ficha_id: c.ficha_id, endereco: c.endereco, obs: [c.obs, `Remarcado de ${ddmm(localSP(c.inicio).slice(0, 10))} às ${localSP(c.inicio).slice(11, 16)}.`].filter(Boolean).join("\n"), urgente: c.urgente }).select("*").single();
      if (ins.error) { E.salvando = false; console.error(ins.error); toast("Não foi possível remarcar. Tente de novo."); aeRedesenharDet(); return; }
      novo = ins.data;
    }
    const mud = { status: R.como, nota: (R.nota || "").trim() || null, resolvido_em: new Date().toISOString(), resolvido_por: S.user.id };
    if (novo) mud.remarcado_para = novo.id;
    const { data, error } = await sb.from("compromissos").update(mud).eq("id", c.id).select("*").single();
    E.salvando = false;
    if (error) { console.error(error); toast("Não foi possível salvar. Tente de novo."); aeRedesenharDet(); return; }
    E.comps = E.comps.map((x) => (x.id === data.id ? data : x)); if (novo) E.comps.push(novo);
    E.comps.sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
    E.res = null; E.sel = null;
    toast(novo ? `Remarcado para ${ddmm(R.dia)} às ${R.ini}.` : "Salvo. Isso já entra no relatório.");
    render();
  }

  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("ae-")) return;
    const E = S.ae;
    switch (b.dataset.acao) {
      case "ae-aba": E.aba = b.dataset.v; E.sel = null; E.form = null; render(); break;
      case "ae-modo": E.modo = b.dataset.v; render(); break;
      case "ae-recarregar": E.erro = false; carregarAE(); render(); break;
      case "ae-pessoa": { const id = b.dataset.id; if (E.ocultos.has(id)) E.ocultos.delete(id); else E.ocultos.add(id); render(); break; }
      case "ae-hoje": E.ref = hojeISO(); render(); break;
      case "ae-nav": { const v = b.dataset.v; if (v.endsWith("m")) { const d = isoData(E.ref.slice(0, 8) + "01"); d.setUTCMonth(d.getUTCMonth() + (v.startsWith("-") ? -1 : 1)); E.ref = d.toISOString().slice(0, 10); } else E.ref = somaDias(E.ref, +v); render(); break; }
      case "ae-irdia": E.ref = b.dataset.dia; E.modo = "dia"; render(); break;
      case "ae-ver": E.sel = { k: b.dataset.k, id: b.dataset.k === "c" ? +b.dataset.id : +b.dataset.id }; E.res = null; E.apagar = null; render(); break;
      case "ae-fechar": E.sel = null; E.form = null; E.res = null; E.apagar = null; E.consent = null; E.verAta = null; E.transcricao = null; render(); break;
      case "ae-novo": E.form = aeNovoForm(); E.sel = null; render(); setTimeout(() => $("#ae-f-titulo")?.focus(), 40); break;
      case "ae-editar": { const c = E.comps.find((x) => x.id === +b.dataset.id); if (!c || !aePodeMudar(c)) break; const l = localSP(c.inicio);
        E.form = { id: c.id, pessoa: c.usuario_id, dia: l.slice(0, 10), ini: l.slice(11, 16), fim: localSP(c.fim).slice(11, 16), tipos: [...(c.tipos || [])], produtos: [...(c.produtos || [])], titulo: c.titulo, endereco: c.endereco || "", obs: c.obs || "", urgente: !!c.urgente, novoTipo: "", confirmou: false };
        E.sel = null; render(); break; }
      case "ae-tipo": { const F = E.form; if (!F) break; const t = b.dataset.v; F.tipos = F.tipos.includes(t) ? F.tipos.filter((x) => x !== t) : [...F.tipos, t]; b.setAttribute("aria-pressed", String(F.tipos.includes(t))); break; }
      case "ae-tipo-novo": { const F = E.form; if (!F) break; const t = (F.novoTipo || "").trim().replace(/\s+/g, " "); if (t.length < 2) { toast("Escreva o nome do tipo."); break; }
        const ja = E.tipos.find((x) => x.toLowerCase() === t.toLowerCase());
        if (!ja) { const { error } = await sb.from("compromisso_tipos").insert({ nome: t }); if (error && error.code !== "23505") { console.error(error); toast("Não deu para criar o tipo."); break; } E.tipos.push(t); toast(`Tipo "${t}" criado para todo o time.`); }
        const nome = ja || t; if (!F.tipos.includes(nome)) F.tipos.push(nome); F.novoTipo = ""; aeRedesenharForm(); break; }
      case "ae-salvar": await aeSalvar(); break;
      case "ae-res": { const c = E.comps.find((x) => x.id === +b.dataset.id); if (!c) break; const l = localSP(c.inicio);
        E.res = { ...(E.res && E.res.id === c.id ? E.res : { id: c.id, nota: c.nota || "", dia: l.slice(0, 10), ini: l.slice(11, 16), fim: localSP(c.fim).slice(11, 16) }), como: b.dataset.v }; aeRedesenharDet(); break; }
      case "ae-res-mudar": { const c = E.comps.find((x) => x.id === +b.dataset.id); if (!c) break; const l = localSP(c.inicio); E.res = { id: c.id, como: c.status === "remarcada" ? null : c.status, nota: c.nota || "", dia: l.slice(0, 10), ini: l.slice(11, 16), fim: localSP(c.fim).slice(11, 16) }; aeRedesenharDet(); break; }
      case "ae-res-cancelar": E.res = null; aeRedesenharDet(); break;
      case "ae-res-salvar": await aeSalvarResultado(+b.dataset.id); break;
      case "ae-apagar": { const id = +b.dataset.id; if (E.apagar !== id) { E.apagar = id; aeRedesenharDet(); setTimeout(() => { if (E.apagar === id) { E.apagar = null; if (app.querySelector(".gaveta .ae-det")) aeRedesenharDet(); } }, 5000); break; }
        const { error } = await sb.from("compromissos").delete().eq("id", id);
        if (error) { console.error(error); toast("Não foi possível excluir."); break; }
        E.comps = E.comps.filter((x) => x.id !== id); E.sel = null; E.apagar = null; toast("Compromisso excluído."); render(); break; }
      case "ae-demo-res": S.vend.res = +b.dataset.id; S.vend.como = "realizada"; E.sel = null; render(); break;
      case "ae-demo-escolher": if (E.form) { E.form.demoFicha = b.dataset.id; aeRedesenharForm(); } break;
      case "ae-demo-trocar": if (E.form) { E.form.demoFicha = null; E.form.demoLivre = ""; aeRedesenharForm(); setTimeout(() => $("#ae-f-dbusca")?.focus(), 30); } break;
      case "ae-demo-livre": if (E.form) { E.form.demoLivre = (E.form.demoBusca || "").trim(); aeRedesenharForm(); } break;
      case "ae-prod": { const F = E.form; if (!F) break; const t = b.dataset.v; F.produtos = F.produtos.includes(t) ? F.produtos.filter((x) => x !== t) : [...F.produtos, t]; b.setAttribute("aria-pressed", String(F.produtos.includes(t))); break; }
      case "ae-dprod": { const F = E.form; if (!F) break; const t = b.dataset.v; F.demoProd = F.demoProd.includes(t) ? F.demoProd.filter((x) => x !== t) : [...F.demoProd, t]; if (F.demoProd.includes("SCC Online")) F.demoLivre = ""; aeRedesenharForm(); break; }
      case "ae-demo-ficha": { const F = E.form; if (!F?.demoFicha) break; const quando = `${F.dia}T${F.ini}`, id = F.demoFicha;
        E.form = null; await abrirFicha(id); const L = S.lg; L.registrar = L.sel; L.passo = { k: L.sel, v: "demo" }; render();
        const fm = app.querySelector('form[data-acao="lg-salvar"][data-aba]'); if (fm) { irPasso(fm, "demo", true); const inp = fm.querySelector("#rg-demo-em"); if (inp) { inp.value = quando; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); } }
        toast("Confira o dia e a hora e salve a demo. Ela cai sozinha na agenda do vendedor."); break; }
    }
  });
  // campos do formulário e do "como foi": guardam no estado sem redesenhar (menos quando muda a pessoa ou o dia, que trocam o aviso de horários)
  app.addEventListener("input", (ev) => {
    const t = ev.target, E = S.ae;
    if (t.dataset.aeF && E.form) {
      const k = t.dataset.aeF; E.form[k] = t.type === "checkbox" ? t.checked : t.value;
      if (k === "ini" && E.form.ini && (!E.form.fim || E.form.fim <= E.form.ini)) { E.form.fim = aeHHMM(Math.min(aeMin(E.form.ini) + 60, 23 * 60 + 59)); const f = $("#ae-f-fim"); if (f) f.value = E.form.fim; }
      if (["dia", "ini", "fim", "pessoa"].includes(k)) E.form.confirmou = false;
      if (k === "demoBusca") { clearTimeout(E.esperaBusca); E.esperaBusca = setTimeout(aeRedesenharForm, 200); }
    } else if (t.dataset.aeR && E.res) E.res[t.dataset.aeR] = t.value;
  });
  app.addEventListener("change", (ev) => {
    const t = ev.target, E = S.ae; if (!t.dataset.aeF || !E.form) return;
    if (t.type === "checkbox") E.form[t.dataset.aeF] = t.checked;
    if (["pessoa", "dia"].includes(t.dataset.aeF)) { E.form[t.dataset.aeF] = t.value; aeRedesenharForm(); }
  });

  /* ------------------------------------------------- Gravação da reunião e ata (v161) */
  // Grava pelo microfone em partes de 5 minutos (cada parte sobe na hora para o bucket privado "reunioes" e já é
  // transcrita), mantém a tela acesa e, ao encerrar, pede a ata para a função ata-reuniao. Também aceita um áudio pronto.
  S.gr = null; // gravação em andamento: { ataId, chave, titulo, stream, rec, n, ini, mime, ext, fila, parando, parada, wake }
  S.grGerando = new Set();
  const GR_SEG = 5 * 60e3, GR_MAX_ARQ = 24 * 1024 * 1024;
  const aeChaveItem = (i) => `${i.k}:${i.id}`;
  const aeAtasDe = (i) => (S.ae.atas || []).filter((a) => (i.k === "c" ? a.compromisso_id === i.id : a.demo_id === i.id)).sort((a, b) => (a.criado_em < b.criado_em ? 1 : -1));
  const aePodeGravar = (i) => (i.k === "c" ? aePodeMudar(i.c) : i.pessoa === S.user?.id || aeSouGestor());
  const grTempo = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  const GR_ERROS = {
    sem_chave_openai: "A ata ainda não está ligada: falta colocar as chaves da OpenAI e da Anthropic no Supabase. O áudio ficou guardado; depois é só tocar em Gerar ata.",
    sem_chave_anthropic: "A ata ainda não está ligada: falta colocar a chave da Anthropic no Supabase. O áudio ficou guardado; depois é só tocar em Gerar ata.",
    audio_sem_fala: "Não deu para ouvir conversa nesse áudio.",
    sem_audio: "Essa gravação não tem áudio salvo.",
    transcricao_falhou: "A transcrição falhou. Tente de novo em alguns minutos.",
    sem_permissao: "Só quem gravou (ou o Gestor) pode gerar esta ata.",
    rede: "Sem conexão com o servidor. Tente de novo.",
  };

  function aeAtaCaixa(i) {
    const atas = aeAtasDe(i), pode = aePodeGravar(i), k = aeChaveItem(i), G = S.gr, aqui = G && G.chave === k;
    const linha = (a) => {
      const quem = aePessoa(a.criado_por)?.curto || "", qd = `${ddmm(localSP(a.criado_em).slice(0, 10))} ${localSP(a.criado_em).slice(11, 16)}`;
      const dur = a.duracao_seg ? ` · ${grTempo(a.duracao_seg)}` : "", origem = a.origem === "arquivo" ? "Áudio enviado" : "Gravação";
      const gerando = S.grGerando.has(a.id) || a.status === "processando", gravandoAgora = G && G.ataId === a.id;
      const minha = a.criado_por === S.user?.id || aeSouGestor();
      let acao = "";
      if (a.status === "pronta") acao = `<button type="button" class="btn btn-primario" data-acao="ae-ata-ver" data-id="${a.id}">Ver ata</button>`;
      else if (gravandoAgora) acao = `<span class="ae-st ae-st-gr">Gravando</span>`;
      else if (gerando) acao = `<span class="ae-st ae-st-re">Gerando a ata…</span>`;
      else if (minha) acao = `<button type="button" class="btn btn-sec" data-acao="ae-ata-gerar" data-id="${a.id}">${a.status === "erro" ? "Tentar de novo" : "Gerar ata"}</button>`;
      else acao = `<span class="ae-st ae-st-pe">${a.status === "erro" ? "Não deu certo" : "Sem ata ainda"}</span>`;
      const obs = a.status === "erro" && a.erro ? `<span class="t12 fraco">${esc(GR_ERROS[a.erro] || "Não deu para gerar a ata.")}</span>` : a.status === "gravando" && !gravandoAgora ? `<span class="t12 fraco">${a.partes ? `${a.partes} parte(s) de áudio guardada(s).` : "Sem áudio guardado."}</span>` : "";
      return `<div class="ae-ata-li"><span class="pilha" style="gap:0"><b>${origem}${dur}</b><span class="t12 fraco">${qd}${quem ? ` · ${esc(quem)}` : ""}</span>${obs}</span>${acao}</div>`;
    };
    let botoes = "";
    if (pode) {
      if (aqui) botoes = `<div class="ae-gr-agora"><span class="ae-gr-ponto"></span><b>Gravando · <span data-gr-tempo>${grTempo((Date.now() - G.ini) / 1000)}</span></b><button type="button" class="btn btn-perigo" data-acao="gr-encerrar">Encerrar e gerar a ata</button></div>`;
      else if (S.ae.consent === k) botoes = `<div class="ae-gr-consent"><b>O cliente foi avisado e concordou com a gravação?</b><span class="t12 fraco">Pela LGPD, avise no começo da reunião que ela será gravada para fazer a ata. O áudio é apagado depois de 30 dias; fica só a ata.</span><div class="linha-flex"><button type="button" class="btn btn-primario" data-acao="gr-iniciar">Sim, começar a gravar</button><button type="button" class="btn btn-sec" data-acao="gr-consent-nao">Cancelar</button></div></div>`;
      else botoes = `<div class="linha-flex"><button type="button" class="btn btn-primario" data-acao="gr-consent" ${G ? "disabled" : ""}>● Gravar reunião</button><label class="btn btn-sec ae-gr-arq">Enviar um áudio<input type="file" accept="audio/*,.m4a,.mp3,.wav,.webm,.ogg,.aac,.mp4" data-gr-arquivo hidden></label></div>${G ? '<span class="t12 fraco">Já tem uma gravação em andamento em outro compromisso.</span>' : ""}`;
    }
    return `<div class="ae-caixa ae-ata"><h3>Ata da reunião</h3>${atas.map(linha).join("")}${!atas.length && !pode ? `<p class="t12 fraco" style="margin:0">Ninguém gravou esta reunião.</p>` : ""}${botoes}</div>`;
  }

  // barra fixa que aparece em qualquer página enquanto grava ou gera a ata
  function grBarra() {
    let el = document.getElementById("gr-barra");
    const G = S.gr;
    if (!G && !S.grGerando.size) { if (el) el.hidden = true; return; }
    if (!el) { el = document.createElement("div"); el.id = "gr-barra"; el.setAttribute("role", "status"); document.body.appendChild(el); el.addEventListener("click", grCliqueBarra); }
    el.hidden = false;
    el.innerHTML = G
      ? `<span class="ae-gr-ponto ${G.parada ? "ae-gr-ponto-off" : ""}"></span><span class="gr-txt"><b>${G.parada ? "Gravação parou" : "Gravando"}</b> · ${esc(G.titulo)} · <span data-gr-tempo>${grTempo((Date.now() - G.ini) / 1000)}</span>${G.parada ? '<small>A tela bloqueou ou o microfone foi interrompido. O que já foi gravado está salvo.</small>' : ""}</span>${G.parada ? '<button type="button" data-gr="continuar">Continuar gravando</button>' : ""}<button type="button" data-gr="encerrar">Encerrar</button>`
      : `<span class="gr-txt"><b>Gerando a ata…</b> pode continuar usando o sistema.</span>`;
  }
  function grCliqueBarra(ev) { const b = ev.target.closest("[data-gr]"); if (!b) return; if (b.dataset.gr === "encerrar") grEncerrar(); else if (b.dataset.gr === "continuar") grContinuar(); }
  setInterval(() => { if (!S.gr) return; const t = grTempo((Date.now() - S.gr.ini) / 1000); document.querySelectorAll("[data-gr-tempo]").forEach((e) => (e.textContent = t)); }, 1000);
  window.addEventListener("beforeunload", (ev) => { if (S.gr) { ev.preventDefault(); ev.returnValue = ""; } });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.gr && !S.gr.parada) grTelaAcesa(); });
  async function grTelaAcesa() { try { if (S.gr && navigator.wakeLock) S.gr.wake = await navigator.wakeLock.request("screen"); } catch { /* sem suporte */ } }

  function grFormato() {
    const op = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    const mime = (window.MediaRecorder && op.find((m) => MediaRecorder.isTypeSupported(m))) || "";
    return { mime, ext: mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm" };
  }
  async function grSubir(ataId, n, blob, ext) {
    const caminho = `${ataId}/${String(n).padStart(3, "0")}.${ext}`;
    let erro;
    for (let t = 0; t < 3; t++) {
      const up = await sb.storage.from("reunioes").upload(caminho, blob, { contentType: blob.type || `audio/${ext}`, upsert: false });
      if (!up.error || /exist|duplicate/i.test(up.error.message || "") || String(up.error.statusCode) === "409") { erro = null; break; }
      erro = up.error; await new Promise((r) => setTimeout(r, 1500 * (t + 1)));
    }
    if (erro) throw erro;
    const ins = await sb.from("ata_partes").insert({ ata_id: ataId, n, caminho, bytes: blob.size });
    if (ins.error && ins.error.code !== "23505") throw ins.error;
    await sb.from("atas").update({ partes: n }).eq("id", ataId);
    const a = (S.ae.atas || []).find((x) => x.id === ataId); if (a) a.partes = n;
  }

  async function grIniciar(i) {
    if (S.gr) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast("Este navegador não grava áudio. Use o Chrome ou o Safari atualizado, ou envie um áudio gravado em outro app."); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { toast("O microfone não foi liberado. Libere o microfone para o sistema nas configurações do celular e tente de novo."); return; }
    const { data, error } = await sb.from("atas").insert({ compromisso_id: i.k === "c" ? i.id : null, demo_id: i.k === "d" ? i.id : null, titulo: i.titulo, dia: i.dia, criado_por: S.user.id, origem: "gravacao" }).select("*").single();
    if (error) { console.error(error); stream.getTracks().forEach((t) => t.stop()); toast("Não deu para começar a gravação. Tente de novo."); return; }
    S.ae.atas = [data, ...(S.ae.atas || [])];
    const { mime, ext } = grFormato();
    S.gr = { ataId: data.id, chave: aeChaveItem(i), titulo: i.titulo, stream, rec: null, n: 0, ini: Date.now(), mime, ext, fila: Promise.resolve(), parando: false, parada: false, falhas: 0 };
    S.ae.consent = null;
    grTelaAcesa(); grSegmento(); grBarra(); render();
    toast("Gravando. Deixe o celular perto e a tela ligada.");
  }
  function grSegmento() {
    const G = S.gr; if (!G) return;
    const chunks = [], rec = new MediaRecorder(G.stream, G.mime ? { mimeType: G.mime } : undefined), n = ++G.n;
    G.rec = rec;
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      clearTimeout(G.seg);
      const blob = new Blob(chunks, { type: (G.mime || rec.mimeType || "audio/webm").split(";")[0] });
      if (blob.size > 2000) G.fila = G.fila.then(() => grSubir(G.ataId, n, blob, G.ext).then(() => chamar("ata-reuniao", { acao: "transcrever", ata_id: G.ataId, n })).catch((e) => { console.error(e); G.falhas++; G.perdidas = (G.perdidas || []).concat([{ n, blob }]); }));
      else G.n--; // parte vazia não conta
      if (G.parando) grFinalizar();
      else if (G.stream.active && !G.parada) grSegmento();
    };
    rec.onerror = () => { G.parada = true; grBarra(); };
    G.stream.getAudioTracks().forEach((t) => (t.onended = () => { if (S.gr === G && !G.parando) { G.parada = true; try { if (rec.state !== "inactive") rec.stop(); } catch { /* já parou */ } grBarra(); } }));
    rec.start(1000);
    G.seg = setTimeout(() => { if (rec.state !== "inactive") rec.stop(); }, GR_SEG);
  }
  async function grContinuar() {
    const G = S.gr; if (!G) return;
    try { G.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { toast("O microfone não foi liberado."); return; }
    G.parada = false; grTelaAcesa(); grSegmento(); grBarra(); toast("Gravação continuando.");
  }
  function grEncerrar() {
    const G = S.gr; if (!G || G.parando) return;
    G.parando = true; clearTimeout(G.seg);
    if (G.rec && G.rec.state !== "inactive") G.rec.stop(); else grFinalizar();
  }
  async function grFinalizar() {
    const G = S.gr; if (!G || G.fim) return; G.fim = true;
    G.stream.getTracks().forEach((t) => t.stop());
    try { await G.wake?.release(); } catch { /* ok */ }
    await G.fila;
    // tenta de novo as partes que não subiram
    for (const p of G.perdidas || []) { try { await grSubir(G.ataId, p.n, p.blob, G.ext); } catch (e) { console.error(e); } }
    const dur = Math.round((Date.now() - G.ini) / 1000);
    await sb.from("atas").update({ duracao_seg: dur }).eq("id", G.ataId);
    const a = (S.ae.atas || []).find((x) => x.id === G.ataId); if (a) a.duracao_seg = dur;
    S.gr = null; grBarra();
    await grGerar(G.ataId);
  }
  async function grGerar(id) {
    if (S.grGerando.has(id)) return;
    S.grGerando.add(id); grBarra(); if (S.view === "agenda") render();
    const r = await chamar("ata-reuniao", { acao: "gerar", ata_id: id });
    S.grGerando.delete(id);
    const { data } = await sb.from("atas").select("*").eq("id", id).maybeSingle();
    if (data) S.ae.atas = (S.ae.atas || []).map((x) => (x.id === id ? data : x));
    grBarra();
    if (r.erro || data?.status !== "pronta") toast(GR_ERROS[r.erro] || GR_ERROS[data?.erro] || "Não deu para gerar a ata agora. O áudio ficou guardado; tente de novo daqui a pouco.");
    else { toast(`Ata pronta: ${data.titulo}.`); if (S.view === "agenda" && !S.ae.form) { S.ae.verAta = id; } }
    if (S.view === "agenda") render();
  }
  async function grArquivo(i, file) {
    if (!file) return;
    if (file.size > GR_MAX_ARQ) { toast("Esse áudio passa de 24 MB. Envie um arquivo menor (por exemplo, em partes) ou grave pelo sistema."); return; }
    toast("Enviando o áudio…");
    const { data, error } = await sb.from("atas").insert({ compromisso_id: i.k === "c" ? i.id : null, demo_id: i.k === "d" ? i.id : null, titulo: i.titulo, dia: i.dia, criado_por: S.user.id, origem: "arquivo" }).select("*").single();
    if (error) { console.error(error); toast("Não deu para enviar o áudio."); return; }
    S.ae.atas = [data, ...(S.ae.atas || [])];
    const ext = (file.name.split(".").pop() || "m4a").toLowerCase().replace(/[^a-z0-9]/g, "") || "m4a";
    try { await grSubir(data.id, 1, file, ext); } catch (e) { console.error(e); toast("O envio do áudio falhou. Tente de novo."); return; }
    await grGerar(data.id);
  }

  // ver a ata: seções, WhatsApp, e-mail, copiar, PDF e a transcrição completa
  function aeAtaHtml() {
    const a = (S.ae.atas || []).find((x) => x.id === S.ae.verAta); if (!a) { S.ae.verAta = null; return ""; }
    const A = a.ata || {}, quem = aePessoa(a.criado_por)?.nome || "", lis = (x) => (Array.isArray(x) ? x.filter(Boolean) : []);
    const sec = (t, itens) => (itens.length ? `<section class="ata-sec"><h3>${t}</h3><ul>${itens.map((v) => `<li>${esc(typeof v === "string" ? v : JSON.stringify(v))}</li>`).join("")}</ul></section>` : "");
    const passos = lis(A.proximos_passos).map((p) => `<li><b>${esc(p.o_que || "")}</b>${p.quem ? ` <span class="fraco">· ${esc(p.quem)}</span>` : ""}${p.prazo ? ` <span class="fraco">· ${esc(p.prazo)}</span>` : ""}</li>`).join("");
    const txt = a.texto || "", assunto = `Ata de reunião - ${a.titulo} - ${ddmm(a.dia)}`;
    const T = S.ae.transcricao && S.ae.transcricao.id === a.id ? S.ae.transcricao : null;
    return `<aside class="cartao painel ae-ata-ver" aria-label="Ata da reunião"><button type="button" class="mini fechar-painel" data-acao="ae-ata-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><span class="t12 fraco">Ata da reunião · ${ddmmaaaa(a.dia)}${a.duracao_seg ? ` · ${grTempo(a.duracao_seg)}` : ""}${quem ? ` · registrada por ${esc(quem)}` : ""}</span><h2>${esc(a.titulo)}</h2></div>
      <div class="linha-flex ae-ata-acoes"><a class="btn btn-primario" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">WhatsApp</a><a class="btn btn-sec" href="mailto:?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(txt.replace(/\*/g, ""))}">E-mail</a><button type="button" class="btn btn-sec" data-acao="ae-ata-copiar">Copiar</button><button type="button" class="btn btn-sec" data-acao="ae-ata-pdf">Baixar PDF</button></div>
      ${A.resumo ? `<section class="ata-sec"><h3>Resumo</h3><p>${esc(A.resumo)}</p></section>` : ""}
      ${sec("Participantes", lis(A.participantes))}
      ${A.sistema_atual ? `<section class="ata-sec"><h3>Sistema que usam hoje</h3><p>${esc(A.sistema_atual)}</p></section>` : ""}
      ${sec("Assuntos tratados", lis(A.assuntos))}${sec("Pedidos do cliente", lis(A.pedidos))}${sec("Problemas e reclamações", lis(A.problemas))}
      ${passos ? `<section class="ata-sec"><h3>Próximos passos</h3><ul>${passos}</ul></section>` : ""}
      ${A.temperatura ? `<section class="ata-sec"><h3>Clima da negociação</h3><p>${esc(A.temperatura)}</p></section>` : ""}
      <p class="t12 fraco" style="margin:0">Ata escrita por IA a partir da gravação. Confira antes de mandar para o cliente.</p>
      <details class="ata-trans" ${T ? "open" : ""}><summary data-acao="ae-ata-trans" data-id="${a.id}">Ver a transcrição completa</summary>${T ? (T.carregando ? '<p class="t12 fraco">Carregando…</p>' : `<div class="ata-trans-txt">${esc(T.texto || "Sem transcrição.")}</div>`) : ""}</details></aside>`;
  }
  async function aeAtaPdf(a) {
    const A = a.ata || {}, lis = (x) => (Array.isArray(x) ? x.filter(Boolean) : []), quem = aePessoa(a.criado_por)?.nome || "";
    toast("Preparando o PDF…");
    await pdfFontes();
    const sec = (t, html) => `<div class="rp-bl ata-pdf-sec"><h3>${t}</h3>${html}</div>`;
    const ul = (it) => `<ul>${it.map((v) => `<li>${esc(typeof v === "string" ? v : JSON.stringify(v))}</li>`).join("")}</ul>`;
    const blocos = [`<div class="rp-bl ata-pdf-cab"><span>Ata de reunião · ${ddmmaaaa(a.dia)}${a.duracao_seg ? ` · ${grTempo(a.duracao_seg)}` : ""}${quem ? ` · ${esc(quem)}` : ""}</span><h1>${esc(a.titulo)}</h1></div>`];
    if (A.resumo) blocos.push(sec("Resumo", `<p>${esc(A.resumo)}</p>`));
    if (lis(A.participantes).length) blocos.push(sec("Participantes", ul(lis(A.participantes))));
    if (A.sistema_atual) blocos.push(sec("Sistema que usam hoje", `<p>${esc(A.sistema_atual)}</p>`));
    for (const [t, k] of [["Assuntos tratados", "assuntos"], ["Pedidos do cliente", "pedidos"], ["Problemas e reclamações", "problemas"]]) if (lis(A[k]).length) blocos.push(sec(t, ul(lis(A[k]))));
    if (lis(A.proximos_passos).length) blocos.push(sec("Próximos passos", `<ul>${lis(A.proximos_passos).map((p) => `<li><b>${esc(p.o_que || "")}</b>${p.quem ? ` · ${esc(p.quem)}` : ""}${p.prazo ? ` · ${esc(p.prazo)}` : ""}</li>`).join("")}</ul>`));
    if (A.temperatura) blocos.push(sec("Clima da negociação", `<p>${esc(A.temperatura)}</p>`));
    document.getElementById("rel-print")?.remove();
    const box = document.createElement("div"); box.id = "rel-print"; document.body.appendChild(box);
    const mm = 96 / 25.4, ALT = (297 - 16 - 21) * mm;
    box.innerHTML = `<div class="rp-pg rp-medir"><div class="rp-corpo">${blocos.join("")}</div></div>`;
    const alt = [...box.querySelectorAll(".rp-bl")].map((el) => el.getBoundingClientRect().height + 5 * mm);
    const pags = [[]]; let usado = 0;
    blocos.forEach((b, k) => { if (usado + alt[k] > ALT && pags[pags.length - 1].length) { pags.push([]); usado = 0; } pags[pags.length - 1].push(b); usado += alt[k]; });
    box.innerHTML = pags.map((bs, n) => `<div class="rp-pg"><div class="rp-corpo">${bs.join("")}</div><div class="rp-rod"><span>Ata · ${esc(a.titulo)} · página ${n + 1} de ${pags.length}</span><span class="rp-selo">PRG Software · Grupo WorkOffice</span></div></div>`).join("");
    const antes = document.title;
    document.title = `Ata - ${a.titulo} - ${a.dia}`.replace(/[\\/:*?"<>|]/g, "-");
    document.head.insertAdjacentHTML("beforeend", '<style id="rp-pagina">@page { size: A4 portrait; margin: 0; }</style>');
    document.body.classList.add("imprimindo");
    const volta = () => { document.title = antes; document.body.classList.remove("imprimindo"); document.getElementById("rp-pagina")?.remove(); box.remove(); window.removeEventListener("afterprint", volta); };
    window.addEventListener("afterprint", volta);
    setTimeout(() => window.print(), 80);
  }

  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b) return;
    const ac = b.dataset.acao; if (!ac.startsWith("gr-") && !ac.startsWith("ae-ata-")) return;
    const E = S.ae, item = () => (E.sel ? aeItens().find((x) => x.k === E.sel.k && String(x.id) === String(E.sel.id)) : null);
    switch (ac) {
      case "gr-consent": { const i = item(); if (i) { E.consent = aeChaveItem(i); aeRedesenharDet(); } break; }
      case "gr-consent-nao": E.consent = null; aeRedesenharDet(); break;
      case "gr-iniciar": { const i = item(); if (i) await grIniciar(i); break; }
      case "gr-encerrar": grEncerrar(); break;
      case "ae-ata-gerar": await grGerar(+b.dataset.id); break;
      case "ae-ata-ver": E.verAta = +b.dataset.id; E.transcricao = null; render(); break;
      case "ae-ata-fechar": E.verAta = null; E.transcricao = null; render(); break;
      case "ae-ata-copiar": { const a = (E.atas || []).find((x) => x.id === E.verAta); try { await navigator.clipboard.writeText(a?.texto || ""); toast("Ata copiada. É só colar no WhatsApp ou no e-mail."); } catch { toast("Não deu para copiar."); } break; }
      case "ae-ata-pdf": { const a = (E.atas || []).find((x) => x.id === E.verAta); if (a) await aeAtaPdf(a); break; }
      case "ae-ata-trans": { ev.preventDefault(); const id = +b.dataset.id; if (E.transcricao?.id === id) { E.transcricao = null; render(); break; }
        E.transcricao = { id, carregando: true }; render();
        const { data } = await sb.from("ata_partes").select("n,transcricao,status").eq("ata_id", id).order("n");
        if (E.transcricao?.id === id) { E.transcricao = { id, texto: (data || []).filter((p) => p.transcricao).map((p) => p.transcricao).join("\n\n") }; render(); }
        break; }
    }
  });
  app.addEventListener("change", (ev) => {
    const t = ev.target; if (!t.matches?.("[data-gr-arquivo]")) return;
    const E = S.ae, i = E.sel ? aeItens().find((x) => x.k === E.sel.k && String(x.id) === String(E.sel.id)) : null;
    const f = t.files?.[0]; t.value = "";
    if (i && f) grArquivo(i, f);
  });

  /* ------------------------------------------------- Relatório de campo (v162) */
  // Vendedor e pós-vendas: o relatório sai sozinho da agenda (compromissos, "como foi", demonstrações e atas).
  // É o que cada um contava na reunião de sexta; o Gestor escolhe a pessoa em "De quem" e vê o mesmo relatório.
  const RC_FUNCOES = { vendedor: "Vendedor", pos_vendas: "Pós-vendas" };
  function relCampoAlvo() {
    const d = donoAtual(); if (!d || d === "todos") return null;
    const f = d === S.user.id ? S.perfil?.funcao : (S.lg.pessoas || []).find((p) => p.id === d)?.funcao;
    return RC_FUNCOES[f] ? { id: d, nome: nomePessoa(d) || "", funcao: f } : null;
  }
  function relCampoDados(alvoId, P) {
    const todos = aeItens().filter((i) => i.pessoa === alvoId);
    const itens = todos.filter((i) => i.dia >= P.ini && i.dia <= P.fim);
    const real = itens.filter((i) => i.status === "realizada");
    const ehDemo = (i) => i.k === "d" || i.tipos.some((t) => /demonstra/i.test(t));
    const conta = (arr, chave) => { const m = new Map(); arr.forEach((i) => chave(i).forEach((k) => m.set(k, (m.get(k) || 0) + 1))); return [...m].sort((a, b) => b[1] - a[1]); };
    const atasDe = (i) => aeAtasDe(i).filter((a) => a.status === "pronta");
    const passos = [];
    for (const i of itens) for (const a of atasDe(i)) for (const p of Array.isArray(a.ata?.proximos_passos) ? a.ata.proximos_passos : []) if (p?.o_que) passos.push({ ...p, adm: i.titulo });
    const proxIni = somaDias(P.fim, 1), proxFim = somaDias(P.fim, 7);
    return {
      itens, real, passos,
      total: itens.filter((i) => i.status !== "remarcada").length,
      realizados: real.length,
      remarcados: itens.filter((i) => i.status === "remarcada").length,
      cancelados: itens.filter((i) => i.status === "cancelada").length,
      pendentes: itens.filter((i) => i.pend).length,
      demos: real.filter(ehDemo).length,
      adms: new Set(real.map((i) => i.titulo.trim().toLowerCase())).size,
      urgentes: itens.filter((i) => i.urgente && i.status !== "remarcada"),
      atas: itens.reduce((t, i) => t + atasDe(i).length, 0),
      porTipo: conta(real, (i) => i.tipos.map((t) => (/demonstra/i.test(t) ? "Demonstração" : t))),
      porProduto: conta(real, (i) => i.prods || []),
      proximos: todos.filter((i) => i.dia >= proxIni && i.dia <= proxFim && !i.status),
      proxIni, proxFim, atasDe,
    };
  }
  const rcResultado = (i) => aeStatusTxt(i) || "Agendado";
  function telaRelCampo(alvo, ctrl, barra, P, secObs) {
    const E = S.ae, R = S.rl;
    ctrl = ctrl.replace("Montados sozinhos com as ligações registradas.", "A semana de cada um, montada sozinha pela agenda e pelo \"como foi\".");
    if (!E.carregado) { if (!E.carregando) carregarAE(true); return ctrl + barra + `<div class="cartao vazio">Carregando a agenda…</div>`; }
    const D = relCampoDados(alvo.id, P), funcao = RC_FUNCOES[alvo.funcao], hj = hojeISO();
    const cor = aePessoa(alvo.id)?.cor || "#2C63DB", ini = (alvo.nome || "?").trim()[0].toUpperCase();
    const porVir = D.itens.filter((i) => !i.status && !i.pend).length, urgOk = D.urgentes.filter((i) => i.status === "realizada").length;
    const p = D.total ? D.realizados / D.total : 0, rr = 31, cc = 2 * Math.PI * rr;
    const anel = `<svg class="rc2-anel" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="${rr}" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="9"/><circle cx="38" cy="38" r="${rr}" fill="none" stroke="#39B3F0" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(cc * p).toFixed(1)} ${cc.toFixed(1)}" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle" fill="#fff" font-size="16" font-weight="800">${Math.round(p * 100)}%</text></svg>`;
    const pil = (n, t, cls = "") => (n ? `<span class="rc2-pil ${cls}">${t}</span>` : "");
    const hero = `<section class="rc2-hero"><div class="rc2-topo"><div class="rc2-av" style="--c:${cor}">${esc(ini)}</div><div><div class="rc2-nome">${esc(alvo.nome)}</div><div class="rc2-meta">${funcao} · PRG Software</div></div><div class="rc2-per"><small>${P.nome}</small><b>${P.rotulo}</b></div></div>
      <div class="rc2-kpis"><div class="rc2-kp rc2-kp-anel">${anel}<div><b>${fmtN(D.realizados)}<small> de ${fmtN(D.total)}</small></b><span>atendimentos realizados</span></div></div><div class="rc2-kp"><b>${fmtN(D.adms)}</b><span>administradoras atendidas</span></div><div class="rc2-kp"><b>${fmtN(D.demos)}</b><span>demonstrações</span></div><div class="rc2-kp"><b>${fmtN(D.atas)}</b><span>atas de reunião</span></div></div>
      <div class="rc2-pils">${pil(D.remarcados, `${fmtN(D.remarcados)} ${D.remarcados === 1 ? "remarcado" : "remarcados"}`)}${pil(D.cancelados, `${fmtN(D.cancelados)} ${D.cancelados === 1 ? "cancelado" : "cancelados"}`)}${pil(D.pendentes, `${fmtN(D.pendentes)} sem "como foi"`, "rc2-pil-am")}${pil(porVir, `${fmtN(porVir)} ainda por vir`)}${pil(D.urgentes.length, `${urgOk} de ${D.urgentes.length} pedidos urgentes atendidos`)}</div></section>`;
    const stCls = (i) => (i.status === "realizada" ? "ok" : i.status === "cancelada" ? "ca" : i.status === "remarcada" ? "re" : i.pend ? "pe" : "ag");
    const grupos = new Map(); for (const i of D.itens) { if (!grupos.has(i.dia)) grupos.set(i.dia, []); grupos.get(i.dia).push(i); }
    const cartao = (i) => { const k = stCls(i), atas = D.atasDe(i), nota = (i.k === "c" ? i.c.nota : i.d?.nota) || "";
      return `<div class="rc2-at rc2-${k}${i.urgente ? " rc2-urg" : ""}"><div class="rc2-hr num">${i.ini}</div><div class="rc2-ac"><div class="rc2-act"><div><b>${esc(i.titulo)}</b>${i.end ? `<div class="rc2-end">${esc(i.end)}</div>` : ""}</div><span class="rc2-st rc2-st-${k}">${rcResultado(i)}</span></div>
        <div class="rc2-tags">${i.urgente ? '<span class="rc2-tg rc2-tg-u">Urgente · pedido do Matheus</span>' : ""}${i.tipos.map((t) => `<span class="rc2-tg">${esc(t)}</span>`).join("")}${(i.prods || []).map((t) => `<span class="rc2-tg rc2-tg-p">${esc(t)}</span>`).join("")}</div>
        ${nota ? `<p class="rc2-nota">${esc(nota)}</p>` : ""}${atas.length ? `<div class="rc2-ata"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/></svg><p><b>Ata:</b> ${esc(atas[0].ata?.resumo || "Ata pronta.")}</p><button type="button" data-acao="rc-ata" data-id="${atas[0].id}">Ver ata</button></div>` : ""}</div></div>`; };
    const linha = `<section class="rc2-card"><h2>Linha do tempo <small>${fmtN(D.itens.length)} na agenda</small></h2>${grupos.size ? [...grupos].map(([d, l]) => `<div class="rc2-dia">${DIAS[isoData(d).getUTCDay()].slice(0, 3)} ${ddmm(d)}${d === hj ? " · hoje" : ""}</div>${l.map(cartao).join("")}`).join("") : `<div class="vazio">Nada na agenda ${R.periodo === "dia" ? "neste dia" : "neste período"}.</div>`}</section>`;
    const barras = (lista, roxo) => { const max = Math.max(1, ...lista.map((x) => x[1])); return lista.length ? lista.map(([k, v]) => `<div class="rc2-barra"><span>${esc(k)}</span><span class="rc2-trilho"><i class="${roxo ? "rc2-roxo" : ""}" style="width:${Math.max(8, (v / max) * 100)}%"></i></span><em class="num">${fmtN(v)}</em></div>`).join("") : '<p class="rc2-vz">Nada realizado no período.</p>'; };
    const urg = `<section class="rc2-card"><h2>Pedidos urgentes do Matheus ${D.urgentes.length ? `<small>${urgOk} de ${D.urgentes.length} atendidos</small>` : ""}</h2>${D.urgentes.length ? `<div class="rc2-urgs">${D.urgentes.map((i) => `<div class="rc2-ur ${i.status === "realizada" ? "rc2-feito" : ""}"><span class="rc2-ck">${i.status === "realizada" ? "✓" : "!"}</span><span class="rc2-ur-t"><b>${esc(i.titulo)}</b><small>${DIAS[isoData(i.dia).getUTCDay()].slice(0, 3)} ${ddmm(i.dia)} às ${i.ini} · ${rcResultado(i)}</small></span></div>`).join("")}</div>` : '<p class="rc2-vz">Nenhum pedido urgente no período.</p>'}</section>`;
    const graf = `<section class="rc2-card"><h2>Por produto</h2>${barras(D.porProduto, true)}<h2 style="margin-top:14px">Por tipo</h2>${barras(D.porTipo)}</section>`;
    const passos = `<section class="rc2-card"><h2>Próximos passos das reuniões</h2>${D.passos.length ? `<div class="rc2-passos">${D.passos.map((q) => `<div class="rc2-ps"><span class="rc2-ps-b"></span><span><b>${esc(q.o_que)}</b><small>${esc(q.adm)}${q.quem ? ` · ${esc(q.quem)}` : ""}${q.prazo ? ` · prazo: ${esc(q.prazo)}` : ""}</small></span></div>`).join("")}</div>` : '<p class="rc2-vz">Nenhuma ata com próximos passos no período.</p>'}</section>`;
    const prox = `<section class="rc2-card"><h2>Agenda dos próximos dias <small>${ddmm(D.proxIni)} a ${ddmm(D.proxFim)}</small></h2>${D.proximos.length ? `<div class="rc2-prox">${D.proximos.map((i) => `<div class="rc2-px"><div class="rc2-pd"><small>${DIAS[isoData(i.dia).getUTCDay()].slice(0, 3)}</small><b>${i.dia.slice(8)}</b></div><span><b class="num">${i.ini}</b> ${esc(i.titulo)}${i.urgente ? ' <span class="rc2-tg rc2-tg-u">Urgente</span>' : ""}<small>${esc(i.tipos.join(" + "))}${i.prods?.length ? ` · ${esc(i.prods.join(", "))}` : ""}</small></span></div>`).join("")}</div>` : '<p class="rc2-vz">Nada marcado ainda.</p>'}</section>`;
    const aviso = D.pendentes && alvo.id === S.user.id ? `<p class="rc-aviso">${fmtN(D.pendentes)} ${D.pendentes === 1 ? "compromisso está" : "compromissos estão"} sem o "como foi". Preencha na Agenda para entrar aqui como realizado.</p>` : "";
    R._campo = rcPdf(alvo, P, D);
    const verAta = E.verAta ? (() => { const h = aeAtaHtml(); return h ? gaveta(h, "ae-ata-fechar") : ""; })() : "";
    return ctrl + barra + `<div class="rc2">${hero}${aviso}<div class="rc2-grade">${linha}<div class="rc2-lado">${urg}${graf}${passos}${prox}<div class="rc2-obs">${secObs}</div></div></div></div>` + verAta;
  }
  // PDF A4 no estilo da tela: faixa com a pessoa e os números, linha do tempo em cartões e os painéis
  function rcPdf(alvo, P, D) {
    const R = S.rl, B = [], add = (html, gap = 8, junto = false) => B.push({ html, gap, junto });
    const quem = alvo.nome, rel = relDe(R.periodo, P.ini), obs = (rel?.observacoes || []).filter((o) => o.titulo || o.texto);
    const urgOk = D.urgentes.filter((i) => i.status === "realizada").length;
    add(`<section class="rc2p-hero"><div class="rc2p-topo"><div><p class="rc2p-sobre">${P.nome}</p><p class="rc2p-per">${P.rotulo}</p></div><div class="rc2p-quem"><b>${esc(quem)}</b><span>${RC_FUNCOES[alvo.funcao]} · PRG Software</span></div></div>
      <div class="rc2p-kpis">${[[`${fmtN(D.realizados)}<small> de ${fmtN(D.total)}</small>`, "atendimentos realizados"], [fmtN(D.adms), "administradoras"], [fmtN(D.demos), "demonstrações"], [fmtN(D.atas), "atas de reunião"]].map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join("")}</div>
      <p class="rc2p-pils">${[D.remarcados && `${D.remarcados} remarcado(s)`, D.cancelados && `${D.cancelados} cancelado(s)`, D.pendentes && `${D.pendentes} sem "como foi"`, D.urgentes.length && `${urgOk} de ${D.urgentes.length} pedidos urgentes atendidos`].filter(Boolean).join(" · ")}</p></section>`, 0);
    if (obs.length) { add(`<h2 class="rp-t rp-h">Observações ${P.curto}</h2>`, 9, true); add(`<div class="rp-obs">${obs.map((o) => `<div class="rp-card"><h3>${esc(o.titulo)}</h3><p>${esc(o.texto)}</p></div>`).join("")}</div>`, 0); }
    add(`<h2 class="rp-t rp-h">Linha do tempo</h2>`, 9, true);
    if (!D.itens.length) add(`<p class="rp-vazio">Nada na agenda ${R.periodo === "dia" ? "neste dia" : "neste período"}.</p>`, 0);
    let diaAnt = "";
    D.itens.forEach((i) => {
      const k = i.status === "realizada" ? "ok" : i.status === "cancelada" ? "ca" : i.status === "remarcada" ? "re" : i.pend ? "pe" : "ag";
      const resumo = D.atasDe(i)[0]?.ata?.resumo || "", nota = (i.k === "c" ? i.c.nota : i.d?.nota) || "";
      const cab = i.dia !== diaAnt ? `<p class="rc2p-dia">${DIAS[isoData(i.dia).getUTCDay()]} ${ddmm(i.dia)}</p>` : ""; diaAnt = i.dia;
      add(`${cab}<div class="rc2p-at rc2p-${k}${i.urgente ? " rc2p-urg" : ""}"><span class="rc2p-hr">${i.ini}</span><div class="rc2p-ac"><div class="rc2p-act"><b>${esc(i.titulo)}</b><span class="rc2p-st">${rcResultado(i)}</span></div>
        <p class="rc2p-sub">${[i.end, i.tipos.join(" + "), (i.prods || []).join(", "), i.urgente ? "Urgente · pedido do Matheus" : ""].filter(Boolean).map(esc).join(" · ")}</p>${nota ? `<p>${esc(nota)}</p>` : ""}${resumo ? `<p class="rc2p-ata"><b>Ata:</b> ${esc(resumo)}</p>` : ""}</div></div>`, cab ? 4 : 2.5, false);
    });
    const lista = (t, itens) => { add(`<h2 class="rp-t rp-h">${t}</h2>`, 9, true); add(itens.length ? `<div class="rc-pdf-lista">${itens.join("")}</div>` : `<p class="rp-vazio">Nada no período.</p>`, 0); };
    if (D.urgentes.length) lista("Pedidos urgentes do Matheus", D.urgentes.map((i) => `<p><b>${i.status === "realizada" ? "✓" : "!"} ${esc(i.titulo)}</b> · ${ddmm(i.dia)} às ${i.ini} · ${rcResultado(i)}</p>`));
    const cont = (arr) => arr.map(([k, n]) => `${esc(k)} (${fmtN(n)})`).join(" · ");
    if (D.porProduto.length || D.porTipo.length) add(`<p class="rc-pdf-linha"><b>Por produto:</b> ${cont(D.porProduto) || "—"}</p><p class="rc-pdf-linha"><b>Por tipo:</b> ${cont(D.porTipo) || "—"}</p>`, 6);
    if (D.passos.length) lista("Próximos passos das reuniões", D.passos.map((q) => `<p><b>${esc(q.o_que)}</b> · ${esc(q.adm)}${q.quem ? ` · ${esc(q.quem)}` : ""}${q.prazo ? ` · prazo: ${esc(q.prazo)}` : ""}</p>`));
    lista(`Agenda dos próximos dias (${ddmm(D.proxIni)} a ${ddmm(D.proxFim)})`, D.proximos.map((i) => `<p><b>${DIAS[isoData(i.dia).getUTCDay()].slice(0, 3)} ${ddmm(i.dia)} · ${i.ini}</b> ${esc(i.titulo)} · ${esc(i.tipos.join(" + "))}${i.prods?.length ? ` · ${esc(i.prods.join(", "))}` : ""}${i.urgente ? " · Urgente" : ""}</p>`));
    return { B, P, quem };
  }
  app.addEventListener("click", (ev) => { const b = ev.target.closest('[data-acao="rc-ata"]'); if (!b) return; S.ae.verAta = +b.dataset.id; S.ae.transcricao = null; render(); });

  /* ------------------------------------------------- Indicadores: aba Conversão (v163) */
  // Quantas ligações viram uma demonstração e quantas demonstrações viram um contrato, no acumulado da equipe.
  // Ligações = a contagem trazida para o sistema (acumulado_base) + as tentativas registradas depois dela.
  const CV_TENT = new Set(["conversou", "sem_contato", "negativa", "demo_agendada"]);
  function cvDados() {
    const D = S.ind.d, base = S.ind.base || [];
    const ateDe = new Map(); let lig = 0, adms = 0;
    for (const b of base) { lig += +b.tentativas || 0; adms += +b.prospectadas || 0; const a = ateDe.get(b.usuario_id); if (!a || b.ate > a) ateDe.set(b.usuario_id, b.ate); }
    const novas = new Set();
    for (const r of D.regs || []) { if (!CV_TENT.has(r.tipo)) continue; const a = ateDe.get(r.usuario_id); if (a && r.data <= a) continue; lig++; novas.add(r.ficha_id); }
    adms += novas.size;
    const real = (D.demosRaw || []).filter((d) => d.status === "realizada" && d.realizada_em);
    const ctr = [...new Map((D.regs || []).filter((r) => r.tipo === "contrato").map((r) => [r.ficha_id, r])).values()];
    const dias = ctr.map((r) => { const ds = real.filter((d) => d.ficha_id === r.ficha_id && d.realizada_em <= r.data).map((d) => d.realizada_em).sort(); return ds.length ? Math.round((isoData(r.data) - isoData(ds[0])) / 864e5) : null; }).filter((x) => x != null);
    const hj = hojeISO(), mesAtual = hj.slice(0, 7);
    const meses = []; const ini = real.length ? real.map((d) => d.realizada_em).sort()[0].slice(0, 7) : mesAtual;
    for (let m = ini; m <= mesAtual; ) { meses.push([m, real.filter((d) => d.realizada_em.slice(0, 7) === m).length]); const d = isoData(m + "-01"); d.setUTCMonth(d.getUTCMonth() + 1); m = d.toISOString().slice(0, 7); }
    const completos = meses.filter(([m]) => m < mesAtual);
    const meta = +(D.metas?.demos_realizadas_mes ?? 6) || 6;
    return { lig, adms, demos: real.length, ctr: ctr.length, dias, meses, mesesCtr: new Set(ctr.map((r) => r.data.slice(0, 7))), porMes: completos.length ? completos.reduce((t, x) => t + x[1], 0) / completos.length : real.length, meta, desde: ini };
  }
  function secConversao() {
    const C = cvDados(), f = (n, c = 0) => (isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "—");
    const ligDemo = C.demos ? C.lig / C.demos : NaN, demCtr = C.ctr ? C.demos / C.ctr : NaN, ligCtr = C.ctr ? C.lig / C.ctr : NaN;
    const media = C.dias.length ? C.dias.reduce((a, b) => a + b, 0) / C.dias.length : NaN;
    const mesNome = (m) => MESES[+m.slice(5, 7) - 1].slice(0, 3);
    const desde = `${mesNome(C.desde)}/${C.desde.slice(0, 4)}`;
    const et = [[C.lig, "ligações feitas", 0.1], [C.adms, "administradoras contatadas", 0.14], [C.demos, "demonstrações realizadas", 0.2], [C.ctr, "contratos fechados", 1]];
    const tx = [null, C.lig ? C.adms / C.lig : NaN, C.adms ? C.demos / C.adms : NaN, C.demos ? C.ctr / C.demos : NaN];
    const pontos = (n, vd) => { const q = Math.max(1, Math.min(60, Math.round(n) || 1)); return `<div class="cv-pontos ${vd ? "cv-vd" : ""}" aria-hidden="true">${Array.from({ length: q }, (_, i) => `<i class="${i === q - 1 ? "cv-um" : ""}" style="animation-delay:${i * 18}ms"></i>`).join("")}</div>`; };
    S.ind._cv = { ligDemo, demCtr, porMes: C.porMes, meta: C.meta, meses: C.meses, mesesCtr: C.mesesCtr };
    const metaIni = S.ind.cvMeta || C.meta;
    requestAnimationFrame(() => { cvSim(); cvGrafico(); });
    return `<div class="cv">
      <section class="cv-hero" aria-label="Funil de conversão"><div class="cv-ht"><div><small>O caminho até o contrato</small><h2>Hoje, <em>1 contrato</em> custa cerca de <em>${f(Math.round(ligCtr))} ligações</em> e <em>${f(Math.round(demCtr))} demonstrações</em>.</h2></div><span class="cv-hper">Acumulado de ${desde} até hoje</span></div>
        <div class="cv-funil">${et.map(([v, l, a]) => `<div class="cv-et" style="--a:${a}"><b class="num">${f(v)}</b><span>${l}</span></div>`).join("")}</div>
        <div class="cv-taxas">${tx.map((t) => `<div class="cv-tx">${t == null ? "" : `<b>${f(t * 100, 1)}%</b> passam`}</div>`).join("")}</div></section>
      <div class="cv-duas">
        <section class="cv-card cv-rz" aria-label="Ligações por demonstração"><div class="cv-rzt"><span class="cv-ic cv-az"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></span><div><small>Prospecção</small><b>Ligações para agendar uma demonstração</b></div></div>
          <p class="cv-frase">A cada <span class="cv-big num">${f(Math.round(ligDemo))}</span> ligações, <br>sai <span style="color:var(--link)">1 demonstração</span>.</p>${pontos(ligDemo)}
          <div class="cv-leg"><span><i style="background:#DCE4F2"></i>ligação</span><span><i style="background:#2C63DB"></i>demonstração</span></div>
          <div class="cv-mini"><div><b class="num">${f(C.lig ? (C.demos / C.lig) * 100 : NaN, 1)}%</b><span>das ligações viram demo</span></div><div><b class="num">${f(C.demos ? C.adms / C.demos : NaN)}</b><span>administradoras contatadas por demo</span></div><div><b class="num">${f(C.porMes, 1)}</b><span>demos por mês, em média</span></div></div></section>
        <section class="cv-card cv-rz" aria-label="Demonstrações por contrato"><div class="cv-rzt"><span class="cv-ic cv-vdi"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 15l2 2 4-4"/></svg></span><div><small>Fechamento</small><b>Demonstrações para fechar um contrato</b></div></div>
          <p class="cv-frase">A cada <span class="cv-big cv-bigvd num">${f(Math.round(demCtr))}</span> demonstrações, <br>sai <span style="color:#1E9E5A">1 contrato</span>.</p>${pontos(demCtr, true)}
          <div class="cv-leg"><span><i style="background:#DCE4F2"></i>demonstração</span><span><i style="background:#1E9E5A"></i>contrato</span></div>
          <div class="cv-mini"><div><b class="num">${f(C.demos ? (C.ctr / C.demos) * 100 : NaN, 1)}%</b><span>das demos viram contrato</span></div><div><b class="num">${isFinite(media) ? `${f(Math.round(media))} dias` : "—"}</b><span>em média da demo ao contrato</span></div><div><b class="num">${C.dias.length ? `${Math.min(...C.dias)} a ${Math.max(...C.dias)}` : "—"}</b><span>dias: o mais rápido e o mais longo</span></div></div></section>
      </div>
      <section class="cv-card cv-sim" aria-label="Simulador da meta de demonstrações"><div>
          <h2>Quanto precisa para bater a meta?</h2><p>A meta é de <b>${f(C.meta)} demonstrações realizadas por mês</b>. Mexa no número de demos e veja quantas ligações isso pede, pelas proporções de hoje.</p>
          <div class="cv-ctl"><label for="cv-meta">Demos no mês <b class="num" id="cv-mv">${metaIni}</b></label><input id="cv-meta" type="range" min="1" max="20" value="${metaIni}"><div class="cv-marcas"><span>1</span><span>meta ${f(C.meta)}</span><span>20</span></div></div></div>
        <div class="cv-res"><div class="cv-rs cv-forte"><b class="num" id="cv-lig">—</b><span>ligações no mês</span></div><div class="cv-rs"><b class="num" id="cv-dia">—</b><span>ligações por dia útil (21 dias)</span></div><div class="cv-rs"><b class="num" id="cv-sem">—</b><span>demos por semana</span></div><div class="cv-rs"><b class="num" id="cv-ctr">—</b><span id="cv-ctr-t">contratos previstos no mês</span></div><p class="cv-hoje" id="cv-hoje"></p></div></section>
      <section class="cv-card cv-gr" aria-label="Demonstrações por mês"><div class="cv-grt"><h2>Demonstrações realizadas por mês</h2><span class="t12 fraco">linha tracejada: meta de ${f(C.meta)} demos por mês · em verde, os meses com contrato</span></div><div class="cv-fig"><svg id="cv-graf" role="img" aria-label="Demonstrações realizadas por mês"></svg></div></section>
      <p class="t12 fraco cv-nota"><b>De onde vêm os números:</b> as ligações somam a contagem trazida para o sistema (${f(S.ind.base?.reduce((t, b) => t + (+b.tentativas || 0), 0) || 0)} tentativas antes de começar a registrar) e cada contato registrado depois dela (Sem contato, Contato realizado, Negativa e Demo agendada). Demonstrações são as realizadas e contratos, os registrados na ficha. Atualiza sozinho a cada novo registro.</p></div>`;
  }
  function cvSim() {
    const V = S.ind._cv, el = document.getElementById("cv-meta"); if (!V || !el) return;
    const d = +el.value, lig = Math.ceil(d * V.ligDemo), ctr = isFinite(V.demCtr) ? d / V.demCtr : NaN, f = (n, c = 0) => (isFinite(n) ? n.toLocaleString("pt-BR", { minimumFractionDigits: c, maximumFractionDigits: c }) : "—");
    S.ind.cvMeta = d;
    const set = (id, t) => { const e = document.getElementById(id); if (e) e.textContent = t; };
    set("cv-mv", d); set("cv-lig", f(lig)); set("cv-dia", f(Math.ceil(lig / 21))); set("cv-sem", f(d / 4.3, 1)); set("cv-ctr", f(ctr, 1));
    const cada = isFinite(ctr) && ctr > 0 && ctr < 1 ? `1 contrato a cada ${f(Math.round(1 / ctr))} meses` : "contratos previstos no mês";
    set("cv-ctr-t", isFinite(ctr) && ctr > 0 && ctr < 1 ? `contrato previsto no mês (${cada})` : "contratos previstos no mês");
    const h = document.getElementById("cv-hoje");
    if (h) h.innerHTML = `Hoje a média é de <b>${f(V.porMes, 1)} demos por mês</b> (meta: ${f(V.meta)}). Para <b>${d} ${d === 1 ? "demo" : "demos"}</b> no mês seriam <b>${f(lig)} ligações</b>, ${d > V.porMes ? `<b>${f(d / V.porMes, 1)} vezes</b> o ritmo de demos de hoje` : "dentro do ritmo de hoje"}.`;
  }
  let cvRo = null;
  function cvGrafico() {
    const s = document.getElementById("cv-graf"), V = S.ind._cv; if (!s || !V) return;
    const draw = () => {
      const W = s.clientWidth, H = s.clientHeight; if (!W || !H) return;
      const pl = 34, pr = 10, pt = 14, pb = 30, n = V.meses.length || 1, max = Math.max(V.meta + 2, ...V.meses.map((m) => m[1])), bw = (W - pl - pr) / n, y = (v) => pt + (H - pt - pb) * (1 - v / max);
      let g = `<defs><linearGradient id="cv-gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39B3F0"/><stop offset="1" stop-color="#2C63DB"/></linearGradient><linearGradient id="cv-gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45C98A"/><stop offset="1" stop-color="#1E9E5A"/></linearGradient></defs>`;
      for (let v = 0; v <= max; v += 2) g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" stroke="#EEF1F6"/><text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#5B6475">${v}</text>`;
      V.meses.forEach(([m, v], i) => { const x = pl + i * bw + bw * 0.2, w = bw * 0.6, c = V.mesesCtr.has(m), nome = MESES[+m.slice(5, 7) - 1].slice(0, 3);
        g += `<rect x="${x}" y="${y(v)}" width="${w}" height="${Math.max(0, y(0) - y(v))}" rx="${Math.min(8, w / 3)}" fill="url(#${c ? "cv-gv" : "cv-gb"})"/><text x="${x + w / 2}" y="${y(v) - 6}" text-anchor="middle" font-size="12" font-weight="700" fill="#0A1847">${v}</text>${W > 420 || i % 2 === 0 ? `<text x="${x + w / 2}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#5B6475">${nome}</text>` : ""}`; });
      g += `<line x1="${pl}" x2="${W - pr}" y1="${y(V.meta)}" y2="${y(V.meta)}" stroke="#E0574A" stroke-width="2" stroke-dasharray="6 5"/><text x="${W - pr}" y="${y(V.meta) - 6}" text-anchor="end" font-size="11" font-weight="700" fill="#E0574A">meta ${V.meta}</text>`;
      s.setAttribute("viewBox", `0 0 ${W} ${H}`); s.innerHTML = g;
    };
    if (cvRo) cvRo.disconnect(); cvRo = new ResizeObserver(draw); cvRo.observe(s); draw();
  }
  app.addEventListener("input", (ev) => { if (ev.target.id === "cv-meta") cvSim(); });
  app.addEventListener("click", (ev) => { const b = ev.target.closest('[data-acao="in-aba"]'); if (!b) return; S.ind.aba = b.dataset.v; render(); });

  function recompensa() {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { toast(pendentesAgenda() ? "Mais um feito!" : "Agenda de hoje zerada!"); return; }
    const faltam = pendentesAgenda(), zerou = !faltam;
    const el = document.createElement("div"); el.className = "recompensa" + (zerou ? " zerou" : ""); el.setAttribute("role", "status");
    const n = zerou ? 70 : 38;
    el.innerHTML = Array.from({ length: n }, () => { const t = (Math.random() * 10 + 6).toFixed(1), x = (Math.random() * 100).toFixed(1), dx = ((Math.random() - .5) * 160).toFixed(0);
      return `<i style="left:${x}%;width:${t}px;height:${t}px;--dx:${dx}px;animation-duration:${(Math.random() * 1.2 + 1.6).toFixed(2)}s;animation-delay:${(Math.random() * .35).toFixed(2)}s"></i>`; }).join("")
      + `<div class="recompensa-card"><span class="recompensa-ok"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
        <b>${zerou ? "Agenda de hoje zerada!" : "Mais um feito!"}</b><span>${zerou ? "Todos os retornos de hoje resolvidos." : `${faltam === 1 ? "Falta 1 retorno" : `Faltam ${fmtN(faltam)} retornos`} para zerar a agenda.`}</span></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("sai"), zerou ? 2600 : 1900);
    setTimeout(() => el.remove(), zerou ? 3200 : 2500);
  }
  const ICONE_SOL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const ICONE_CAL = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 17.5h.01M12 17.5h.01"/></svg>';
  const ICONE_FONE = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/><path d="M15 3a6 6 0 0 1 6 6M15 6.5a2.5 2.5 0 0 1 2.5 2.5"/></svg>';
  const ICONE_FONE_P = ICONE_FONE.replace(/width="24" height="24"/, 'width="18" height="18"');
  const AGN_RELOGIO = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  const ICONE_ALERTA = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a6 6 0 0 0-6 6v3.5L4.5 15.5h15L18 12.5V9a6 6 0 0 0-6-6zM10 18a2 2 0 0 0 4 0z"/></svg>';
  function painelNovoCompromisso() {
    const A = S.ag, q = (A.novoBusca || "").trim().toLowerCase(), hj = hojeISO();
    const sel = A.novoFicha ? A.fichas.find((f) => f.id === A.novoFicha) : null;
    const achadas = q.length >= 2 ? A.fichas.filter((f) => `${f.nome} ${f.cidade || ""}`.toLowerCase().includes(q)).slice(0, 8) : [];
    return `<aside class="cartao painel agn-novo-p" aria-label="Novo compromisso"><button type="button" class="mini fechar-painel" data-acao="agn-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>Novo compromisso</h2><span class="t13 fraco">Marca um retorno para uma administradora sua. Ele aparece na agenda e avisa na hora.</span></div>
      ${sel ? `<div class="agn-escolhida"><span class="pilha" style="gap:0"><b>${esc(sel.nome)}</b><span class="t12 fraco">${esc([sel.cidade, sel.uf].filter(Boolean).join(" - "))}</span></span><button type="button" class="mini" data-acao="agn-trocar">Trocar</button></div>`
      : `<div class="campo"><label for="agn-busca">Administradora</label><input id="agn-busca" class="input" placeholder="Digite o nome" value="${esc(A.novoBusca || "")}" autocomplete="off"></div><div class="agn-achadas">${achadas.map((f) => `<button type="button" class="agn-li" data-acao="agn-escolher" data-id="${f.id}"><span class="agn-li-t"><b>${esc(f.nome)}</b><span>${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}</span></span></button>`).join("") || (q.length >= 2 ? '<p class="agn-vazio">Nenhuma administradora com esse nome.</p>' : "")}</div>`}
      <form class="pilha" style="gap:12px" data-acao="agn-salvar"><div class="linha-flex"><div class="campo"><label for="agn-dia">Dia</label><input id="agn-dia" name="dia" type="date" class="input" min="${hj}" value="${hj}" required></div><div class="campo"><label for="agn-hora">Hora</label><input id="agn-hora" name="hora" type="time" class="input" value="09:00" required></div></div>
        <div class="campo"><label for="agn-nota">O que fazer</label><input id="agn-nota" name="nota" class="input" maxlength="300" placeholder="Ex.: retornar sobre a proposta"></div>
        <div><button type="submit" class="btn btn-primario" ${sel ? "" : "disabled"}>Salvar compromisso</button></div></form></aside>`;
  }
  app.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("agn-")) return;
    const A = S.ag;
    switch (b.dataset.acao) {
      case "agn-novo": A.novo = true; A.novoFicha = null; A.novoBusca = ""; render(); setTimeout(() => $("#agn-busca")?.focus(), 30); break;
      case "agn-fechar": A.novo = false; render(); break;
      case "agn-escolher": A.novoFicha = b.dataset.id; render(); break;
      case "agn-trocar": A.novoFicha = null; render(); setTimeout(() => $("#agn-busca")?.focus(), 30); break;
      case "agn-todos": A.todosAtr = !A.todosAtr; render(); break;
      case "agn-expandir": A.aberto = A.aberto === b.dataset.dia ? null : b.dataset.dia; render(); break;
      case "agn-fechar-pop": A.aberto = null; render(); break;
      case "agn-veratr": A.verAtr = !A.verAtr; render(); break;
      case "agn-lista": A.verAtr = true; render(); setTimeout(() => $("#agn-prioritarios")?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); break;
      case "agn-verant": A.verAnt = !A.verAnt; render(); break;
      case "agn-todosant": A.todosAnt = !A.todosAnt; render(); break;
      case "agn-antigos": A.verAnt = true; irPara("agenda"); setTimeout(() => $("#agn-antigos")?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); break;
    }
  });
  document.addEventListener("click", (ev) => { if (!S.ag.aberto || S.view !== "agenda") return; if (ev.target.closest?.(".agn-pop, .agn-mais")) return; S.ag.aberto = null; render(); }, true);
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && S.ag.aberto && S.view === "agenda") { S.ag.aberto = null; render(); } });
  app.addEventListener("input", (ev) => { if (ev.target.id !== "agn-busca") return; clearTimeout(S.ag.esperaNovo); S.ag.esperaNovo = setTimeout(() => { const el = $("#agn-busca"); if (!el) return; S.ag.novoBusca = el.value; const p = el.selectionStart; render(); const n = $("#agn-busca"); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch { /* */ } } }, 200); });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target; if (f.dataset.acao !== "agn-salvar") return; ev.preventDefault();
    const A = S.ag, ficha = A.fichas.find((x) => x.id === A.novoFicha); if (!ficha) { toast("Escolha a administradora."); return; }
    const fd = new FormData(f), dia = String(fd.get("dia") || ""), hora = String(fd.get("hora") || "09:00"), nota = String(fd.get("nota") || "").trim() || null;
    if (!dia || dia < hojeISO()) { toast("Escolha hoje ou um dia que ainda vai chegar."); return; }
    const btn = f.querySelector("button[type=submit]"); if (btn) btn.disabled = true;
    const { data, error } = await sb.from("fichas").update({ retorno_em: tsSP(dia, hora), retorno_nota: nota }).eq("id", ficha.id).select("retorno_em,retorno_nota").single();
    if (error) { console.error(error); toast("Não foi possível salvar. Tente de novo."); if (btn) btn.disabled = false; return; }
    Object.assign(ficha, data); const lf = S.lg.fichas.find((x) => x.id === ficha.id); if (lf) Object.assign(lf, data); S.dv = (S.dv || 0) + 1;
    A.novo = false; A.dia = dia; A.ref = dia; toast(`Compromisso marcado: ${ddmm(dia)} às ${hora}, ${ficha.nome}.`); render();
  });
  async function remarcar(id, dia) {
    const f = S.ag.fichas.find((x) => x.id === id); if (!f?.retorno_em) return;
    const hora = localSP(f.retorno_em).slice(11, 16);
    if (diaDe(f.retorno_em) === dia) return;
    if (dia < hojeISO()) { toast("Esse dia já passou. Escolha hoje ou outro dia."); return; }
    const novo = tsSP(dia, hora);
    const { data, error } = await sb.from("fichas").update({ retorno_em: novo }).eq("id", id).select("retorno_em").single();
    if (error) { console.error(error); toast("Não foi possível remarcar. Tente de novo."); return; }
    f.retorno_em = data.retorno_em;
    const lf = S.lg.fichas.find((x) => x.id === id); if (lf) lf.retorno_em = data.retorno_em; S.dv = (S.dv || 0) + 1;
    S.ag.dia = dia; toast(`Retorno remarcado para ${ddmm(dia)} às ${hora}.`); render();
  }
  function faixaAgenda() {
    if (!S.ag.carregado || S.view === "agenda") return "";
    const hj = hojeISO(), its = itensAgenda().filter((i) => i.dia <= hj);
    if (!its.length) return "";
    let fechada; try { fechada = localStorage.getItem("mapa-faixa-agenda") === hj; } catch { fechada = false; }
    if (fechada) return "";
    const ret = its.filter((i) => i.tipo === "retorno" && !ehAntigo(i)), atr = ret.filter((i) => i.dia < hj).length, demos = its.filter((i) => i.tipo === "demo" && i.dia === hj).length;
    const partes = [];
    if (ret.length - atr) partes.push(`${ret.length - atr} ${ret.length - atr === 1 ? "retorno" : "retornos"} para hoje`);
    if (atr) partes.push(`${atr} ${atr === 1 ? "atrasado" : "atrasados"}`);
    if (demos) partes.push(`${demos} ${demos === 1 ? "demonstração" : "demonstrações"} hoje`);
    if (!partes.length) return "";
    const prox = ret.filter((i) => i.dia === hj).find((i) => i.ts && new Date(i.ts) > new Date());
    return `<section class="faixa-novas faixa-agenda" aria-label="Agenda de hoje"><div class="linha-flex" style="gap:12px;flex-wrap:nowrap"><div class="sino">${ICONE.sino}</div><div class="pilha" style="gap:2px"><strong>Você tem ${partes.join(", ").replace(/, ([^,]*)$/, " e $1")}.</strong>${prox ? `<span class="t12" style="color:#5B4A12">Próximo: ${prox.hora} · ${esc(prox.f.nome)}${prox.f.retorno_nota ? ` (${esc(prox.f.retorno_nota)})` : ""}</span>` : ""}</div></div><div class="linha-flex"><button type="button" class="btn btn-escuro" data-acao="ir" data-view="agenda">Ver agenda</button><button type="button" class="mini" data-acao="av-faixa-fechar">Fechar</button></div></section>`;
  }

  // Avisos no horário: notificação do navegador (computador ou celular), 5 minutos antes
  let swReg = null;
  const avisosStatus = () => (!("Notification" in window) ? "sem" : Notification.permission);
  async function registrarSw() { if (!("serviceWorker" in navigator) || swReg) return; try { swReg = await navigator.serviceWorker.register("sw.js"); } catch (e) { console.warn("sem service worker", e); } }
  async function ativarAvisos() {
    if (avisosStatus() === "sem") { toast("Este navegador não mostra avisos."); return; }
    const p = await Notification.requestPermission();
    if (p === "granted") { await registrarSw(); toast("Avisos ligados. Você recebe o resumo da agenda ao abrir o sistema no dia e um aviso 5 minutos antes de cada retorno."); verificarAvisos(); }
    else toast("Os avisos não foram liberados.");
    render();
  }
  // mostra a notificação; com o service worker ela ganha botões (o clique nos botões chega pelo sw.js)
  async function notificar(tit, op, aoClicar) {
    if (avisosStatus() !== "granted") return;
    if (!swReg) await registrarSw();
    try {
      if (swReg) await swReg.showNotification(tit, op);
      else { const { actions, ...simples } = op; const n = new Notification(tit, simples); n.onclick = () => { window.focus(); aoClicar(); n.close(); }; }
    } catch (e) { console.warn(e); }
  }
  function avisar(f, tipo, ts, adiado) {
    const h = localSP(ts).slice(11, 16);
    const tit = (adiado ? "Lembrete · " : "") + (tipo === "retorno" ? `${h} · Ligar para ${f.nome}` : `${h} · Demonstração com ${f.nome}`);
    const corpo = [tipo === "retorno" && f.retorno_nota ? f.retorno_nota : tipo === "demo" ? `Demonstração ${f.demo_formato === "presencial" ? "presencial" : "virtual"}` : "", f.responsavel ? `Responsável: ${f.responsavel}` : "", f.telefones || ""].filter(Boolean).join("\n");
    toast(tit);
    notificar(tit, { body: corpo, icon: "icone-512.png", badge: "favicon-32.png", tag: `${f.id}-${tipo}`, renotify: true, requireInteraction: true, data: { id: f.id, tipo, ts },
      actions: [{ action: "abrir", title: "Abrir ficha" }, { action: "adiar", title: "Adiar 10 min" }] }, () => abrirFicha(f.id));
  }
  // resumo da agenda: uma vez por dia por pessoa, na primeira vez que o sistema abre com a agenda carregada
  const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  function resumoDoDia() {
    const hj = hojeISO(), chave = `mapa-resumo-${S.user.id}`;
    try { if (localStorage.getItem(chave) === hj) return; } catch { /* sem armazenamento */ }
    const its = itensAgenda();
    const atr = its.filter((i) => i.tipo === "retorno" && i.dia < hj && !ehAntigo(i)), ret = its.filter((i) => i.tipo === "retorno" && i.dia === hj), demos = its.filter((i) => i.tipo === "demo" && i.dia === hj), vis = its.filter((i) => i.tipo === "visita" && i.dia === hj);
    try { localStorage.setItem(chave, hj); } catch { /* */ }
    if (!atr.length && !ret.length && !demos.length && !vis.length) return; // dia vazio: não incomoda
    const partes = [ret.length ? plural(ret.length, "retorno", "retornos") : "", demos.length ? plural(demos.length, "demo", "demos") : "", vis.length ? plural(vis.length, "visita", "visitas") : ""].filter(Boolean);
    const tit = partes.length ? `Sua agenda de hoje: ${partes.join(", ").replace(/, ([^,]*)$/, " e $1")}` : `Sua agenda de hoje: ${plural(atr.length, "retorno atrasado", "retornos atrasados")}`;
    const agora = localSP(new Date().toISOString()).slice(11, 16), prox = [...ret, ...vis].find((i) => i.hora >= agora) || ret[0] || vis[0], demo = demos.find((i) => i.hora >= agora) || demos[0];
    const linhas = [
      atr.length && partes.length ? `${plural(atr.length, "retorno atrasado", "retornos atrasados")} de dias anteriores` : "",
      prox ? `${prox.hora >= agora ? "Próximo" : "Primeiro"}: ${prox.hora} · ${prox.tipo === "visita" ? "" : "Ligar para "}${prox.f.nome}` : "",
      demo ? `Demo: ${demo.hora} · ${demo.f.nome} (${demo.f.demo_formato === "presencial" ? "presencial" : "virtual"})` : "",
    ].filter(Boolean);
    notificar(tit, { body: linhas.join("\n"), icon: "icone-512.png", badge: "favicon-32.png", tag: "resumo-do-dia", data: { view: "agenda" },
      actions: [{ action: "agenda", title: "Ver agenda" }, { action: "fechar", title: "Fechar" }] }, () => irPara("agenda"));
  }
  function irPara(view) { if (!S.user || !S.perfil?.aprovado) return; window.focus(); S.view = view; S.sel = null; S.selRow = null; render(); }
  // "Adiar 10 min": guarda e avisa de novo depois
  function lerAdiados() { try { return JSON.parse(localStorage.getItem("mapa-adiados") || "[]") || []; } catch { return []; } }
  function adiarAviso(d) {
    if (!d?.id) return;
    const l = lerAdiados().filter((x) => !(x.id === d.id && x.tipo === d.tipo)); l.push({ id: d.id, tipo: d.tipo, ts: d.ts, em: Date.now() + 10 * 60e3 });
    try { localStorage.setItem("mapa-adiados", JSON.stringify(l)); } catch { /* */ }
    toast("Certo, aviso de novo em 10 minutos.");
  }
  function verificarAvisos() {
    if (!S.user || !S.ag.carregado || ehGestor()) return;
    if (avisosStatus() === "granted") resumoDoDia();
    const ad = lerAdiados(); if (ad.length) {
      const resto = ad.filter((x) => { if (Date.now() < x.em) return true; if (Date.now() > x.em + 60 * 60e3) return false; const f = S.ag.fichas.find((y) => y.id === x.id); if (f) avisar(f, x.tipo, x.ts, true); return false; });
      if (resto.length !== ad.length) try { localStorage.setItem("mapa-adiados", JSON.stringify(resto)); } catch { /* */ }
    }
    let ja; try { ja = JSON.parse(localStorage.getItem("mapa-avisos") || "{}") || {}; } catch { ja = {}; }
    const agora = Date.now(); let mudou = false;
    for (const f of S.ag.fichas) for (const [ts, tipo] of [[f.retorno_em, "retorno"], [f.etapa === "demo_agendada" ? f.demo_em : null, "demo"]]) {
      if (!ts) continue;
      const t = new Date(ts).getTime(), k = `${f.id}|${tipo}|${t}`;
      if (ja[k] || agora < t - 5 * 60e3 || agora > t + 30 * 60e3) continue;
      ja[k] = agora; mudou = true; avisar(f, tipo, ts);
    }
    for (const k of Object.keys(ja)) if (agora - ja[k] > 3 * 864e5) { delete ja[k]; mudou = true; }
    if (mudou) try { localStorage.setItem("mapa-avisos", JSON.stringify(ja)); } catch { /* sem armazenamento */ }
    atualizarContador();
  }
  setInterval(verificarAvisos, 30e3);
  // voltando para a aba depois de 10 minutos: busca de novo (pode ter mudado em outro computador)
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.user && S.perfil?.aprovado && Date.now() - (S.carregadoEm || 0) > 6e5) atualizarDados(true); });
  // esquece o que estava guardado e busca tudo de novo (botão "Atualizar dados" no menu)
  function atualizarDados(silencioso) {
    if (S.lg.carregando || S.vd.carregando) return;
    Object.assign(S.lg, { carregado: false, textosFicha: new Set() });
    Object.assign(S.vd, { carregado: false });
    S.fx.cache.clear(); S.listas = null; S.equipe = null; S.carregadoEm = Date.now(); if (S.ind) S.ind.em = 0; if (S.op) S.op.em = 0; if (S.pv) S.pv.em = 0;
    S.inicio.desenhado = false; S.inicio.t0 = performance.now(); S.rowsProntas = !S.cidade || S.rowsProntas;
    carregarLig(); carregarVendas();
    if (!silencioso) toast("Atualizando os dados…");
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", (e) => {
    if (!S.user) return;
    if (e.data?.abrir) abrirFicha(e.data.abrir);
    else if (e.data?.ir) irPara(e.data.ir);
    else if (e.data?.adiar) adiarAviso(e.data.adiar);
  });

  /* ---- Relatórios: dia, semana e mês */
  function periodoDe(p, ref) {
    if (p === "dia") return { ini: ref, fim: ref, rotulo: ddmmaaaa(ref), sub: DIAS[isoData(ref).getUTCDay()], nome: "Relatório Diário", curto: "do Dia" };
    if (p === "semana") { const ini = segundaDe(ref); return { ini, fim: somaDias(ini, 6), rotulo: `${ddmm(ini)} – ${ddmm(somaDias(ini, 4))}`, sub: "", nome: "Relatório Semanal", curto: "da Semana" }; }
    const ini = ref.slice(0, 8) + "01", d = isoData(ini); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0);
    const mes = MESES[+ini.slice(5, 7) - 1];
    return { ini, fim: d.toISOString().slice(0, 10), rotulo: `${mes[0].toUpperCase() + mes.slice(1)} de ${ini.slice(0, 4)}`, sub: "", nome: "Relatório Mensal", curto: "do Mês" };
  }
  const relDe = (p, ini) => S.lg.rels.find((r) => r.usuario_id === donoAtual() && r.periodo === p && r.inicio === ini);
  function horaDe(r, f) {
    if (f.demo_em && localSP(f.demo_em).slice(0, 10) === r.data && localSP(f.demo_em).slice(11, 16) !== "12:00") return localSP(f.demo_em).slice(11, 16);
    const m = (r.texto || "").match(/às (\d{1,2}[:h]\d{2})/); if (m) return m[1].replace("h", ":");
    if (f.demo_em && localSP(f.demo_em).slice(0, 10) === r.data) return localSP(f.demo_em).slice(11, 16);
    return "";
  }
  function cartaoDemo(f, linha, extra = "") {
    // condomínios, e as unidades só quando a ficha tem essa informação
    const qtd = f.qtd_condominios != null && f.qtd_condominios !== "" ? `${fmtN(f.qtd_condominios)} ${+f.qtd_condominios === 1 ? "condomínio" : "condomínios"}${f.qtd_unidades ? ` | ${fmtN(f.qtd_unidades)} unidades` : ""}` : "—";
    return `<div class="rel-card" data-ficha="${f.id}"><b class="rel-card-nome">${esc(f.nome)}</b><b class="t12">${linha}</b>
      <span>Sistema usado: ${esc(f.sistema || "—")}</span><span>Quantos condomínios atende: ${esc(qtd)}</span><span>Nome do responsável: ${esc(f.responsavel || "—")}</span><span>Cidade: ${esc([f.cidade, f.uf].filter(Boolean).join(" - ") || "—")}</span>${extra}</div>`;
  }
  function barrasSvg(itens) {
    const max = Math.max(1, ...itens.map((i) => i[1])), W = 520, H = 250, bw = 74, gap = (W - 40 - bw * itens.length) / (itens.length - 1 || 1);
    return `<svg viewBox="0 0 ${W} ${H + 46}" class="rel-grafico" role="img" aria-label="Acumulado">${itens.map(([l, v], i) => { const h = Math.max(2, Math.round((v / max) * (H - 30))), x = 20 + i * (bw + gap), y = H - h;
      return `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${i < 2 ? "#16306F" : "#2C63DB"}"/><text x="${x + bw / 2}" y="${y - 8}" text-anchor="middle" font-size="16" font-weight="700" fill="#0A1847">${fmtN(v)}</text><text x="${x + bw / 2}" y="${H + 20}" text-anchor="middle" font-size="12" fill="#5B6475">${esc(l)}</text>`; }).join("")}<line x1="10" x2="${W - 10}" y1="${H}" y2="${H}" stroke="#CBD3E1"/></svg>`;
  }
  function telaRelatorios() {
    const L = S.lg, R = S.rl; R._campo = null;
    const ctrl = `<div class="cabeca rel-controles"><div class="pilha" style="gap:4px"><h1>Relatórios</h1><p class="fraco" style="margin:0">Montados sozinhos com as ligações registradas. Escreva as observações e baixe em PDF para mandar.</p></div>
      <div class="linha-flex" style="align-items:flex-end">${seletorPessoa("rl-dono")}</div></div>`;
    if (!L.carregado) { if (!L.carregando) carregarLig(); return ctrl + `<div class="cartao vazio">Carregando…</div>`; }
    const P = periodoDe(R.periodo, R.ref), m = metricas(P.ini, P.fim), rel = relDe(R.periodo, P.ini), aj = rel?.ajustes || {}, edita = souDono();
    const val = (k) => (aj[k] ?? m[k]);
    const ajustado = Object.keys(aj).length > 0;
    const barra = `<section class="cartao filtros rel-controles"><div class="linha-filtros" style="align-items:center;justify-content:space-between">
      <div class="abas" role="tablist">${[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(([k, l]) => `<button type="button" role="tab" class="aba" data-acao="rl-periodo" data-v="${k}" aria-selected="${R.periodo === k}">${l}</button>`).join("")}</div>
      <div class="linha-flex"><button type="button" class="mini" data-acao="rl-ant" aria-label="Período anterior">←</button><b class="num" style="min-width:150px;text-align:center">${P.rotulo}</b><button type="button" class="mini" data-acao="rl-prox" aria-label="Próximo período">→</button><button type="button" class="mini" data-acao="rl-hoje">Hoje</button></div>
      <button type="button" class="btn btn-primario" data-acao="rl-pdf">Baixar PDF</button></div></section>`;

    const quem = donoAtual() === "todos" ? "Equipe comercial" : nomePessoa(donoAtual());
    const capa = `<section class="rel-pg rel-capa"><span class="rel-sobre">${P.nome}</span><span class="rel-grande">${P.rotulo}</span>${P.sub ? `<span class="rel-sub">${P.sub[0].toUpperCase() + P.sub.slice(1)}</span>` : ""}
      <p class="fraco">Resumo das atividades de prospecção, follow-ups e oportunidades em andamento no período.</p><span class="t13"><b>${esc(quem || "")}</b> · PRG Software · Grupo WorkOffice</span></section>`;

    const obs = (rel?.observacoes || []).filter((o) => o.titulo || o.texto);
    let obsHtml;
    if (R.editObs && edita) {
      const lista = [0, 1, 2].map((i) => obs[i] || { titulo: "", texto: "" });
      obsHtml = `<form data-acao="rl-obs" class="pilha" style="gap:12px">${lista.map((o, i) => `<div class="rel-obs-ed"><input class="input" name="t${i}" value="${esc(o.titulo)}" placeholder="Título (ex.: Prospecção e agendamento)" maxlength="80"><textarea class="input lg-texto" name="x${i}" rows="4" placeholder="O que foi feito, foco, próximos passos…">${esc(o.texto)}</textarea></div>`).join("")}
        <div class="linha-flex"><button type="submit" class="btn btn-primario">Salvar observações</button><button type="button" class="btn btn-sec" data-acao="rl-obs-cancelar">Cancelar</button></div></form>`;
    } else obsHtml = obs.length ? `<div class="rel-obs">${obs.map((o) => `<div class="rel-obs-card"><b>${esc(o.titulo)}</b><span>${esc(o.texto)}</span></div>`).join("")}</div>`
      : `<div class="vazio rel-tela" style="padding:20px">Nenhuma observação escrita para este período.</div>`;
    const secObs = `<section class="rel-pg ${obs.length || R.editObs ? "" : "rel-sem-print"}"><div class="linha-flex" style="justify-content:space-between"><h2 class="rel-h">Observações ${P.curto}</h2>${edita && !R.editObs && donoAtual() !== "todos" ? `<button type="button" class="mini rel-tela" data-acao="rl-obs-editar">${obs.length ? "Editar" : "Escrever observações"}</button>` : ""}</div>${obsHtml}</section>`;
    // vendedor e pós-vendas: relatório de campo, montado com a agenda
    const campo = relCampoAlvo();
    if (campo) return telaRelCampo(campo, ctrl, barra, P, secObs);

    const nums = [["follow_up", "Follow-ups"], ["primeira_ligacao", "Novas administradoras contatadas"], ["demo_realizada", "Demonstrações realizadas"], ["demo_agendada", "Demonstrações agendadas"], ["sem_contato", "Sem contato"], ["negativa", "Negativas"]];
    const numsHtml = R.editAj && edita ? `<form data-acao="rl-aj" class="pilha" style="gap:12px"><span class="t13 fraco">Use só se algum número precisar de correção (por exemplo, ligações que não foram registradas). Deixe em branco para o sistema contar sozinho.</span>
        <div class="form-grade">${nums.map(([k, l]) => `<div class="campo"><label for="aj-${k}">${l} <span class="fraco">(contou ${m[k]})</span></label><input id="aj-${k}" name="${k}" type="number" min="0" class="input" value="${aj[k] ?? ""}"></div>`).join("")}</div>
        <div class="linha-flex"><button type="submit" class="btn btn-primario">Salvar números</button><button type="button" class="btn btn-sec" data-acao="rl-aj-cancelar">Cancelar</button></div></form>`
      : `<div class="rel-nums">${nums.map(([k, l]) => `<div><span class="rel-num">${fmtN(val(k))}</span><span class="rel-num-l">${l}</span></div>`).join("")}</div>`;
    const secNums = `<section class="rel-pg"><div class="linha-flex" style="justify-content:space-between"><h2 class="rel-h">Resultados ${P.curto}</h2>${edita && !R.editAj && donoAtual() !== "todos" ? `<button type="button" class="mini rel-tela" data-acao="rl-aj-editar">${ajustado ? "Corrigir números" : "Corrigir números à mão"}</button>` : ""}</div>
      <p class="rel-lead">${(() => { const n = ajustado ? (+val("follow_up") + +val("primeira_ligacao")) : m.ligacoes; return `<b>${fmtN(n)}</b> ${n === 1 ? "contato" : "contatos"}`; })()}${ajustado ? "" : ` com <b>${fmtN(m.pessoas)}</b> ${m.pessoas === 1 ? "administradora" : "administradoras diferentes"}`}${ajustado ? ' <span class="selo s-nao rel-tela">números corrigidos à mão</span>' : ""}</p>${numsHtml}
      ${R.periodo !== "dia" && m.ligacoes ? graficoPorDia(P, m) : ""}</section>`;

    const listaLig = (rs) => rs.length ? `<table class="tab-simples rel-tab"><thead><tr>${R.periodo === "dia" ? "" : "<th>Dia</th>"}<th>Administradora</th><th>Cidade</th><th>Ligação</th><th>Resultado</th><th>Anotação</th>${donoAtual() === "todos" ? "<th>Quem</th>" : ""}<th class="rel-tela"></th></tr></thead><tbody>${rs.map((r) => { const f = L.fichaPorId.get(r.ficha_id) || {}; return `<tr>${R.periodo === "dia" ? "" : `<td class="num">${ddmm(r.data)}</td>`}<td><b>${esc(f.nome || "")}</b></td><td>${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}</td><td>${contaComoContato(r) ? (r.nova ? "Contato novo" : "Follow-up") : r.tipo === "sem_contato" ? "Sem contato" : "—"}</td><td><span class="selo ${RES[r.tipo]?.c}">${esc(rotuloReg(r))}</span></td><td class="rel-anot">${esc(r.texto || "")}</td>${donoAtual() === "todos" ? `<td>${esc(nomePessoa(r.usuario_id))}</td>` : ""}<td class="rel-tela">${r.usuario_id === S.user.id ? `<button type="button" class="mini" data-acao="rl-reg-editar" data-id="${r.id}">Editar</button>` : ""}</td></tr>`; }).join("")}</tbody></table>` : `<div class="vazio" style="padding:20px">Nenhuma ligação registrada ${R.periodo === "dia" ? "neste dia" : "neste período"}.</div>`;
    const ordenados = [...m.rs].sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : a.criado_em < b.criado_em ? -1 : 1));
    const secLista = R.periodo === "dia" ? `<section class="rel-pg"><h2 class="rel-h">Ligações do dia</h2><div class="rolagem">${listaLig(ordenados)}</div></section>`
      : `<section class="rel-pg rel-sem-print"><details class="rel-tela"><summary><b>Ver todos os registros ${P.curto} (${m.rs.length})</b></summary><div class="rolagem" style="margin-top:10px">${listaLig(ordenados)}</div></details></section>`;

    const ag = m.rs.filter((r) => r.tipo === "demo_agendada"), re = m.rs.filter((r) => r.tipo === "demo_realizada");
    const cardsAg = ag.map((r) => { const f = L.fichaPorId.get(r.ficha_id); if (!f) return ""; const dt = f.demo_em ? localSP(f.demo_em) : ""; return cartaoDemo(f, dt ? `Demonstração ${f.demo_formato === "presencial" ? "presencial" : "virtual"} agendada: ${extenso(dt.slice(0, 10), dt.slice(11, 16))}` : `Demonstração agendada em ${ddmm(r.data)} (data da demo não informada)`); }).join("");
    const cardsRe = re.map((r) => { const f = L.fichaPorId.get(r.ficha_id); return f ? cartaoDemo(f, `Demonstração ${f.demo_formato === "presencial" ? "presencial" : "virtual"} realizada: ${extenso(r.data, horaDe(r, f))}`) : ""; }).join("");
    const secDestaque = `<section class="rel-pg"><span class="selo s-ident" style="align-self:flex-start">${R.periodo === "dia" ? "DIA" : R.periodo === "semana" ? "SEMANA" : "MÊS"} EM DESTAQUE</span>
      <h2 class="rel-h">Demonstrações agendadas</h2>${cardsAg ? `<div class="rel-cards">${cardsAg}</div>` : '<p class="fraco">Nenhuma demonstração agendada no período.</p>'}
      <h2 class="rel-h" style="margin-top:18px">Demonstrações realizadas</h2>${cardsRe ? `<div class="rel-cards">${cardsRe}</div>` : '<p class="fraco">Nenhuma demonstração realizada no período.</p>'}</section>`;

    let resto = ""; R._pdfAcum = null;
    if (R.periodo !== "dia") {
      const A = acumulado(P.fim);
      const ufs = [...new Set(L.fichas.filter((f) => f.uf && (L.porFicha.get(f.id) || []).some((r) => r.data <= P.fim)).map((f) => f.uf))].sort();
      const sis = {}; A.demos.forEach((f) => { if (f.sistema && !/sem sistema/i.test(f.sistema)) sis[f.sistema] = (sis[f.sistema] || 0) + 1; });
      const top = Object.entries(sis).sort((a, b) => b[1] - a[1]).slice(0, 3).map((x) => x[0]);
      const listaUf = ufs.length > 1 ? ufs.slice(0, -1).join(", ") + " e " + ufs[ufs.length - 1] : ufs[0] || "";
      const fimTxt = R.periodo === "semana" ? somaDias(P.ini, 4) : P.fim;
      const ordDemo = (fs) => fs.map((f) => { const r = (L.porFicha.get(f.id) || []).find((x) => x.tipo === "demo_realizada" && x.data <= P.fim); return { f, r }; }).sort((a, b) => (a.r.data < b.r.data ? -1 : 1));
      R._pdfAcum = { A, listaUf, top, fimTxt, ordDemo };
      resto = `<section class="rel-pg"><h2 class="rel-h">Acumulado até ${ddmm(fimTxt)}</h2><div class="rel-acum">${barrasSvg([["Tentativas", A.tentativas], ["Administradoras", A.prospectadas], ["Demonstrações", A.demos.length], ["Contratos", A.contratos.length]])}
        <div class="pilha" style="gap:12px"><b class="rel-sub2">Destaques do período</b><p style="margin:0">Com <b>${fmtN(A.tentativas)} tentativas de contato</b> e <b>${fmtN(A.prospectadas)} administradoras prospectadas</b>, o período acumulado resultou em <b>${fmtN(A.demos.length)} demonstrações realizadas</b> e <b>${fmtN(A.contratos.length)} ${A.contratos.length === 1 ? "contrato fechado" : "contratos fechados"}</b>.${listaUf ? ` Os atendimentos abrangeram administradoras em <b>${esc(listaUf)}</b>, com diferentes sistemas de gestão em uso.` : ""}</p>
        ${top.length ? `<div class="rel-info">As demonstrações contemplaram administradoras com rotinas e plataformas variadas, incluindo ${esc(top.join(", "))} e outros sistemas de administração.</div>` : ""}</div></div></section>
        <section class="rel-pg rel-painel-demos"><div class="rel-painel-cab"><h2 class="rel-h">Painel de Demonstrações Realizadas</h2><b class="t13">TOTAL: ${fmtN(A.demos.length)} ${A.demos.length === 1 ? "Demonstração" : "Demonstrações"}</b></div>
          ${A.demos.length ? `<div class="rel-cards">${ordDemo(A.demos).map(({ f, r }) => cartaoDemo(f, `Demonstração ${f.demo_formato === "presencial" ? "presencial" : "virtual"} realizada: ${extenso(r.data, horaDe(r, f))}`)).join("")}</div>` : '<p class="fraco">Nenhuma demonstração ainda.</p>'}</section>
        <section class="rel-pg"><div class="rel-painel-cab"><h2 class="rel-h">Painel de Contratos Fechados</h2><b class="t13">TOTAL: ${fmtN(A.contratos.length)} ${A.contratos.length === 1 ? "Contrato" : "Contratos"}</b></div>
          ${A.contratos.length ? `<div class="rel-cards">${A.contratos.map((f) => { const d = (L.porFicha.get(f.id) || []).find((x) => x.tipo === "demo_realizada"); return cartaoDemo(f, d ? `Demonstração ${f.demo_formato === "presencial" ? "presencial" : "virtual"} realizada: ${extenso(d.data, horaDe(d, f))}` : "", `<b class="t12">Contrato fechado dia ${ddmmaaaa(f.contrato_em || (L.porFicha.get(f.id) || []).find((x) => x.tipo === "contrato")?.data || "")}</b>`); }).join("")}</div>` : '<p class="fraco">Nenhum contrato fechado ainda.</p>'}</section>`;
    }
    R._pdf = { P, m, val, ajustado, obs, quem, ag, re, ordenados };
    const regEd = R.editReg && L.regs.find((x) => x.id === R.editReg);
    return ctrl + barra + `<div class="relatorio">${capa}${secObs}${secNums}${secLista}${secDestaque}${resto}</div>` + (regEd ? gaveta(painelEditarReg(regEd), "rl-reg-fechar") : "");
  }
  // corrigir um contato já registrado, direto do relatório: o resultado e a anotação
  const RES_EDITAVEL = [["sem_contato", "Sem contato"], ["conversou", "Contato realizado"], ["negativa", "Negativa"], ["anotacao", "Só anotação"]];
  function painelEditarReg(r) {
    const f = S.lg.fichaPorId.get(r.ficha_id) || {}, troca = RES_EDITAVEL.some(([k]) => k === r.tipo);
    const R = S.rl, tipo = R.editTipo || r.tipo, semestral = somaDias(hojeISO(), 182);
    return `<aside class="cartao painel rl-ed" aria-label="Corrigir contato"><button type="button" class="mini fechar-painel" data-acao="rl-reg-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${esc(f.nome || "")}</h2><span class="t13 fraco">Contato de ${ddmmaaaa(r.data)}${f.cidade ? ` · ${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}` : ""}</span></div>
      <form class="pilha" style="gap:16px" data-acao="rl-reg" data-id="${r.id}">
        ${troca ? `<div class="pilha" style="gap:8px"><span class="rotulo">O que aconteceu</span><div class="rg-opcoes">${RES_EDITAVEL.map(([k, l]) => `<label class="chip-radio"><input type="radio" name="tipo" value="${k}" ${tipo === k ? "checked" : ""} data-acao="rl-reg-tipo"><span>${l}</span></label>`).join("")}</div></div>`
          : `<p class="t13 fraco" style="margin:0">Este registro é <b>${esc(rotuloReg(r))}</b>. Aqui dá para corrigir só a anotação.</p>`}
        ${troca && tipo === "negativa" ? `<div class="pilha rg-neg" style="gap:8px"><span class="rotulo">Para onde vai essa negativa?</span>
          <div class="rg-opcoes rg-opcoes2"><label class="chip-radio"><input type="radio" name="neg_destino" value="follow" ${R.editDest === "follow" ? "checked" : ""} data-acao="rl-reg-dest"><span>Follow-up semestral</span></label><label class="chip-radio"><input type="radio" name="neg_destino" value="sem" ${R.editDest === "sem" ? "checked" : ""} data-acao="rl-reg-dest"><span>Sem interesse</span></label></div>
          ${R.editDest === "follow" ? `<div class="campo" style="max-width:200px"><label for="rl-neg-data">Próximo contato</label><input id="rl-neg-data" name="neg_retorno" type="date" class="input" value="${f.retorno_em && diaDe(f.retorno_em) > hojeISO() ? diaDe(f.retorno_em) : semestral}" min="${hojeISO()}"></div>` : ""}
          ${R.editDest === "sem" ? `<span class="t12 fraco">Sai das listas de ligação e vai para a aba <b>Sem interesse</b>.</span>` : ""}</div>` : ""}
        <div class="campo"><label for="rl-ed-texto">Anotação</label><textarea id="rl-ed-texto" name="texto" class="input lg-texto" rows="5" maxlength="4000">${esc(r.texto || "")}</textarea></div>
        <div class="linha-flex"><button type="submit" class="btn btn-primario">Salvar correção</button><button type="button" class="btn btn-sec" data-acao="rl-reg-fechar">Cancelar</button></div>
      </form></aside>`;
  }
  async function salvarEdicaoReg(form) {
    const L = S.lg, r = L.regs.find((x) => x.id === form.dataset.id); if (!r) return;
    const fd = new FormData(form), tipo = String(fd.get("tipo") || r.tipo), texto = String(fd.get("texto") || "").trim();
    const mud = {};
    if (texto !== (r.texto || "")) mud.texto = texto || null;
    if (tipo !== r.tipo) { mud.tipo = tipo; mud.detalhe = null; mud.detalhes = [tipo]; }
    const destEsc = tipo === "negativa" ? String(fd.get("neg_destino") || "") : "";
    if (destEsc) { const base = (mud.detalhes || r.detalhes || ["negativa"]).filter((k) => k !== "follow_semestral" && k !== "sem_interesse"); mud.detalhes = base.concat(destEsc === "follow" ? "follow_semestral" : "sem_interesse"); mud.detalhe = null; }
    let ficha = null;
    if (tipo === "negativa" && RES_EDITAVEL.some(([k]) => k === r.tipo)) {
      const dest = String(fd.get("neg_destino") || "");
      if (tipo !== r.tipo && !dest) { toast("Escolha para onde vai a negativa: Follow-up semestral ou Sem interesse."); return; }
      if (dest === "follow") { const nd = String(fd.get("neg_retorno") || ""); if (!nd || nd < hojeISO()) { toast("Escolha a data do próximo contato."); return; } ficha = { retorno_em: tsSP(nd, "09:00"), retorno_nota: "Follow-up semestral" }; }
      else if (dest === "sem") ficha = { retorno_em: null, retorno_nota: null };
    }
    if (!Object.keys(mud).length && !ficha) { S.rl.editReg = null; render(); return; }
    form.querySelectorAll("button[type=submit]").forEach((b) => (b.disabled = true));
    try {
      if (Object.keys(mud).length) { const { data, error } = await sb.from("registros").update(mud).eq("id", r.id).select().single(); if (error) throw error; Object.assign(r, data); }
      if (ficha) { const { error } = await sb.from("fichas").update(ficha).eq("id", r.ficha_id); if (error) throw error; }
      const { data: nf } = await sb.from("fichas").select(COLS_FICHA).eq("id", r.ficha_id).single();
      if (nf) { const i = L.fichas.findIndex((x) => x.id === nf.id); if (i >= 0) L.fichas[i] = nf; }
      derivar(); carregarAgenda();
      Object.assign(S.rl, { editReg: null, editTipo: null, editDest: null });
      toast("Contato corrigido."); render();
    } catch (e) { console.error(e); toast("Não foi possível salvar. Tente de novo."); form.querySelectorAll("button[type=submit]").forEach((b) => (b.disabled = false)); }
  }
  function graficoPorDia(P, m) {
    let pontos = [];
    if (S.rl.periodo === "semana") pontos = [0, 1, 2, 3, 4, 5, 6].map((i) => somaDias(P.ini, i)).filter((d, i) => i < 5 || m.lig.some((r) => r.data === d)).map((d) => [DIAS[isoData(d).getUTCDay()].slice(0, 3) + " " + ddmm(d), m.lig.filter((r) => r.data === d).length]);
    else { for (let d = segundaDe(P.ini); d <= P.fim; d = somaDias(d, 7)) { const a = d < P.ini ? P.ini : d, b = somaDias(d, 6) > P.fim ? P.fim : somaDias(d, 6); pontos.push([`${ddmm(a)}–${ddmm(b)}`, m.lig.filter((r) => r.data >= a && r.data <= b).length]); } }
    const max = Math.max(1, ...pontos.map((p) => p[1]));
    return `<div class="pilha" style="gap:8px;margin-top:6px"><b class="t13">Ligações por ${S.rl.periodo === "semana" ? "dia" : "semana"}</b><div class="rel-dias">${pontos.map(([l, v]) => `<div class="rel-dia"><span class="num t12"><b>${v}</b></span><span class="rel-dia-b"><i style="height:${Math.round((v / max) * 100)}%"></i></span><span class="t11 fraco">${l}</span></div>`).join("")}</div></div>`;
  }
  async function salvarRel(campos) {
    const L = S.lg, R = S.rl, P = periodoDe(R.periodo, R.ref), atual = relDe(R.periodo, P.ini);
    const linha = { usuario_id: S.user.id, periodo: R.periodo, inicio: P.ini, observacoes: atual?.observacoes || [], ajustes: atual?.ajustes || {}, ...campos, atualizado_em: new Date().toISOString() };
    const { data, error } = await sb.from("relatorios").upsert(linha).select().single();
    if (error) { console.error(error); toast("Não foi possível salvar. Tente de novo."); return false; }
    L.rels = L.rels.filter((r) => !(r.usuario_id === data.usuario_id && r.periodo === data.periodo && r.inicio === data.inicio)).concat(data);
    return true;
  }
  /* PDF dos relatórios: A4 em pé, no layout do Resumo Semanal (Sora + Plus Jakarta Sans).
     Monta blocos, mede cada um e distribui nas páginas sem deixar página quase vazia nem cortar cartão. */
  function pdfCartao(f, linha, extra = "") {
    const qtd = f.qtd_condominios != null && f.qtd_condominios !== "" ? `${fmtN(f.qtd_condominios)} ${+f.qtd_condominios === 1 ? "condomínio" : "condomínios"}${f.qtd_unidades ? ` · ${fmtN(f.qtd_unidades)} unidades` : ""}` : "";
    const l2 = [f.sistema ? `Sistema: <b>${esc(f.sistema)}</b>` : "", esc(qtd)].filter(Boolean).join(" · ");
    const l3 = [f.responsavel, [f.cidade, f.uf].filter(Boolean).join(" - ")].filter(Boolean).map(esc).join(" · ");
    return `<div class="rp-demo"><h4>${esc(f.nome)}</h4>${linha ? `<span>${linha}</span>` : ""}${l2 ? `<span>${l2}</span>` : ""}${l3 ? `<span>${l3}</span>` : ""}${extra}</div>`;
  }
  function pdfBlocos() {
    if (S.rl._campo) return S.rl._campo;
    const L = S.lg, R = S.rl, D = R._pdf; if (!D) return null;
    const { P, m, val, ajustado, obs, quem, ag, re, ordenados } = D, dia = R.periodo === "dia";
    const B = [], add = (html, gap = 8, junto = false) => B.push({ html, gap, junto });
    const fmtD = (f, r, tipo) => { const pres = f.demo_formato === "presencial" ? "presencial" : "virtual";
      if (tipo === "ag") { const dt = f.demo_em ? localSP(f.demo_em) : ""; return dt ? `Demonstração ${pres} agendada: <b>${extenso(dt.slice(0, 10), dt.slice(11, 16))}</b>` : `Agendada em ${ddmm(r.data)}`; }
      return `Demonstração ${pres} realizada: <b>${extenso(r.data, horaDe(r, f))}</b>`; };
    // capa
    const grande = dia ? `<b>${ddmm(P.ini)}</b> <small>${P.sub}</small>` : R.periodo === "semana" ? `<b>${ddmm(P.ini)}</b> – ${ddmm(somaDias(P.ini, 4))}` : `<b>${P.rotulo.split(" de ")[0]}</b> ${P.ini.slice(0, 4)}`;
    add(`<section class="rp-capa"><p class="rp-t rp-sobre">${P.nome}</p><p class="rp-t rp-data">${grande}</p><p class="rp-subt">${dia ? "Resumo das atividades de prospecção e follow-ups realizadas no dia." : "Resumo das atividades de prospecção, follow-ups e oportunidades em andamento no período."}</p><p class="rp-quem"><b>${esc(quem || "")}</b>${donoAtual() === "todos" ? "" : " · SDR"} · PRG Software</p></section>`, 0);
    // observações
    if (obs.length) { add(`<h2 class="rp-t rp-h">Observações ${P.curto}</h2>`, 9, true); add(`<div class="rp-obs">${obs.map((o) => `<div class="rp-card"><h3>${esc(o.titulo)}</h3><p>${esc(o.texto)}</p></div>`).join("")}</div>`, 0); }
    // resultados
    const n = ajustado ? (+val("follow_up") + +val("primeira_ligacao")) : m.ligacoes;
    add(`<h2 class="rp-t rp-h">Resultados ${P.curto}</h2><p class="rp-lead"><b>${fmtN(n)} ${n === 1 ? "contato" : "contatos"}</b>${ajustado ? "" : ` com <b>${fmtN(m.pessoas)} ${m.pessoas === 1 ? "administradora" : "administradoras"}</b>${m.pessoas === 1 ? "" : " diferentes"}`}.</p>`, 9, true);
    add(`<div class="rp-nums">${[["follow_up", "Follow-ups"], ["primeira_ligacao", "Novas administradoras"], ["sem_contato", "Sem contato"], ["demo_agendada", "Demos agendadas"], ["demo_realizada", "Demos realizadas"], ["negativa", "Negativas"]].map(([k, l]) => `<div><b>${fmtN(val(k))}</b><span>${l}</span></div>`).join("")}</div>`, 0);
    // ligações do dia (só no diário)
    if (dia) {
      const todos = donoAtual() === "todos", cols = `<colgroup><col style="width:32%"><col style="width:17%"><col></colgroup>`;
      add(`<h2 class="rp-t rp-h">Ligações do Dia</h2>`, 9, true);
      if (!ordenados.length) add(`<p class="rp-vazio">Nenhuma ligação registrada neste dia.</p>`, 0);
      else {
        add(`<table class="rp-tab rp-tab-cab">${cols}<thead><tr><th>Administradora</th><th>Resultado</th><th>Anotação</th></tr></thead></table>`, 0, true);
        ordenados.forEach((r, i) => { const f = L.fichaPorId.get(r.ficha_id) || {};
          const tipo = contaComoContato(r) ? (r.nova ? "Contato novo" : "Follow-up") : r.tipo === "sem_contato" ? "Sem contato" : "";
          const sub = [[f.cidade, f.uf].filter(Boolean).join(" - "), tipo, todos ? nomePessoa(r.usuario_id) : ""].filter(Boolean).map(esc).join(" · ");
          add(`<table class="rp-tab${i === ordenados.length - 1 ? " rp-tab-fim" : ""}">${cols}<tbody><tr><td><b>${esc(f.nome || "")}</b>${sub ? `<small>${sub}</small>` : ""}</td><td><span class="rp-sel ${RES[r.tipo]?.c === "s-errado" ? "rp-no" : ""}">${esc(rotuloReg(r))}</span></td><td>${esc(r.texto || "")}</td></tr></tbody></table>`, 0, i < ordenados.length - 1 && false); });
      }
    }
    // em destaque: agendadas | realizadas, em linhas de dois
    const cAg = ag.map((r) => { const f = L.fichaPorId.get(r.ficha_id); return f ? pdfCartao(f, fmtD(f, r, "ag")) : ""; }).filter(Boolean);
    const cRe = re.map((r) => { const f = L.fichaPorId.get(r.ficha_id); return f ? pdfCartao(f, fmtD(f, r, "re")) : ""; }).filter(Boolean);
    const quando = dia ? "no dia" : R.periodo === "semana" ? "na semana" : "no mês";
    add(`<span class="rp-tag">${dia ? "Dia" : R.periodo === "semana" ? "Semana" : "Mês"} em destaque</span><div class="rp-duas"><h2 class="rp-t2">Demonstrações agendadas</h2><h2 class="rp-t2">Demonstrações realizadas</h2></div>`, 9, true);
    const linhas = Math.max(1, cAg.length, cRe.length);
    for (let i = 0; i < linhas; i++) add(`<div class="rp-duas">${cAg[i] || (i === 0 ? `<p class="rp-vazio">Nenhuma demonstração agendada ${quando}.</p>` : "<div></div>")}${cRe[i] || (i === 0 ? `<p class="rp-vazio">Nenhuma demonstração realizada ${quando}.</p>` : "<div></div>")}</div>`, i ? 3.5 : 0, i < linhas - 1 && i === 0);
    // semanal e mensal: acumulado, contratos e o painel de todas as demos
    const X = R._pdfAcum;
    if (!dia && X) {
      const { A, listaUf, top, fimTxt, ordDemo } = X;
      add(`<h2 class="rp-t rp-h">Acumulado até ${ddmm(fimTxt)}</h2>`, 9, true);
      add(`<div class="rp-acum"><div class="rp-graf">${barrasSvg([["Tentativas", A.tentativas], ["Administradoras", A.prospectadas], ["Demonstrações", A.demos.length], ["Contratos", A.contratos.length]]).replace('class="rel-grafico"', 'class="rp-svg"')}</div>
        <div class="rp-dest"><h3>Destaques do período</h3><p>Com <b>${fmtN(A.tentativas)} tentativas de contato</b> e <b>${fmtN(A.prospectadas)} administradoras prospectadas</b>, o período acumulado resultou em <b>${fmtN(A.demos.length)} demonstrações realizadas</b> e <b>${fmtN(A.contratos.length)} ${A.contratos.length === 1 ? "contrato fechado" : "contratos fechados"}</b>${listaUf ? `, com administradoras em <b>${esc(listaUf)}</b>` : ""}.</p>
        ${top.length ? `<div class="rp-info"><i>i</i><span>As demonstrações contemplaram plataformas variadas, incluindo ${esc(top.join(", "))} e outros sistemas.</span></div>` : ""}</div></div>`, 0);
      const grade = (cards, titulo, total, info) => {
        add(`<div class="rp-topo"><div><h2 class="rp-t rp-h">${titulo}</h2><p class="rp-tot">TOTAL: ${total}</p></div><div class="rp-info"><i>i</i><span>${info}</span></div></div>`, 9, true);
        if (!cards.length) { add(`<p class="rp-vazio">Nada registrado ainda.</p>`, 4); return; }
        for (let i = 0; i < cards.length; i += 3) add(`<div class="rp-demos">${cards.slice(i, i + 3).join("")}</div>`, i ? 4 : 5);
      };
      grade(A.contratos.map((f) => { const d = (L.porFicha.get(f.id) || []).find((x) => x.tipo === "demo_realizada"); const em = f.contrato_em || (L.porFicha.get(f.id) || []).find((x) => x.tipo === "contrato")?.data || "";
        return pdfCartao(f, d ? fmtD(f, d, "re") : "", em ? `<span class="rp-ok">Contrato fechado em ${ddmmaaaa(em)}</span>` : ""); }),
        "Contratos Fechados", `${fmtN(A.contratos.length)} ${A.contratos.length === 1 ? "contrato" : "contratos"}`, "Administradoras que fecharam contrato com a PRG.");
      grade(ordDemo(A.demos).map(({ f, r }) => pdfCartao(f, fmtD(f, r, "re"))), "Painel de Demonstrações Realizadas", `${fmtN(A.demos.length)} ${A.demos.length === 1 ? "demonstração" : "demonstrações"}`, "Painel de acompanhamento com as demonstrações registradas.");
    }
    return { B, P, quem };
  }
  function pdfFontes() {
    if (!document.getElementById("rp-fontes")) document.head.insertAdjacentHTML("beforeend", '<link id="rp-fontes" rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@400;600;700&display=block">');
    const esp = ["600 20px Sora", "700 20px Sora", "400 20px Sora", "400 12px 'Plus Jakarta Sans'", "500 12px 'Plus Jakarta Sans'", "600 12px 'Plus Jakarta Sans'", "700 12px 'Plus Jakarta Sans'"];
    const pronto = new Promise((ok) => { const l = document.getElementById("rp-fontes"); if (l.sheet) ok(); else { l.addEventListener("load", ok, { once: true }); l.addEventListener("error", ok, { once: true }); } })
      .then(() => Promise.all(esp.map((f) => document.fonts.load(f).catch(() => null))));
    return Promise.race([pronto, new Promise((ok) => setTimeout(ok, 4000))]);
  }
  async function baixarPdf() {
    const dados = pdfBlocos(); if (!dados) { toast("Abra o relatório antes de baixar."); return; }
    toast("Preparando o PDF…");
    await pdfFontes();
    const { B, P, quem } = dados, mm = 96 / 25.4, ALT = (297 - 16 - 21) * mm;
    document.getElementById("rel-print")?.remove();
    const box = document.createElement("div"); box.id = "rel-print"; document.body.appendChild(box);
    // mede cada bloco na largura útil da página e distribui; se a última página ficar quase vazia,
    // tenta de novo um pouco mais compacto para caber em menos páginas
    const montar = (compacto) => {
      box.className = compacto ? "rp-compacto" : "";
      box.innerHTML = `<div class="rp-pg rp-medir"><div class="rp-corpo">${B.map((b) => `<div class="rp-bl">${b.html}</div>`).join("")}</div></div>`;
      const alt = [...box.querySelectorAll(".rp-bl")].map((el) => el.getBoundingClientRect().height), gap = (k) => B[k].gap * mm * (compacto ? 0.7 : 1);
      const pags = [[]]; let usado = 0;
      for (let i = 0; i < B.length; i++) {
        // um título vai junto com o que vem depois dele
        const grupo = [i]; while (B[grupo[grupo.length - 1]].junto && grupo[grupo.length - 1] + 1 < B.length) grupo.push(grupo[grupo.length - 1] + 1);
        const h = grupo.reduce((t, k, j) => t + alt[k] + (j || pags[pags.length - 1].length ? gap(k) : 0), 0);
        if (usado + h > ALT && pags[pags.length - 1].length) { pags.push([]); usado = 0; }
        const pg = pags[pags.length - 1];
        grupo.forEach((k) => { usado += alt[k] + (pg.length ? gap(k) : 0); pg.push(k); });
        i = grupo[grupo.length - 1];
      }
      return { pags, usado, compacto };
    };
    let res = montar(false);
    if (res.pags.length > 1 && res.usado < ALT * 0.35) { const c = montar(true); if (c.pags.length < res.pags.length) res = c; else box.className = ""; }
    const { pags, compacto } = res, fator = compacto ? 0.7 : 1;
    const rot = `${P.nome} · ${P.rotulo}${quem ? ` · ${esc(quem)}` : ""}`;
    box.innerHTML = pags.map((ks, n) => `<div class="rp-pg"><div class="rp-corpo">${ks.map((k, j) => `<div class="rp-bl" style="margin-top:${j ? (B[k].gap * fator).toFixed(2) : 0}mm">${B[k].html}</div>`).join("")}</div>
      <div class="rp-rod"><span>${rot} · página ${n + 1} de ${pags.length}</span><span class="rp-selo">PRG Software · Grupo WorkOffice</span></div></div>`).join("");
    const antes = document.title;
    document.title = `${P.nome} - ${P.rotulo.replace(/\//g, "-")}${donoAtual() === "todos" ? " - Equipe" : ` - ${nomePessoa(donoAtual()) || ""}`}`;
    document.head.insertAdjacentHTML("beforeend", '<style id="rp-pagina">@page { size: A4 portrait; margin: 0; }</style>');
    document.body.classList.add("imprimindo");
    const volta = () => { document.title = antes; document.body.classList.remove("imprimindo"); document.getElementById("rp-pagina")?.remove(); box.remove(); window.removeEventListener("afterprint", volta); };
    window.addEventListener("afterprint", volta);
    setTimeout(() => window.print(), 80);
  }


  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("cc-")) return;
    const C = S.cc, a = b.dataset.acao;
    switch (a) {
      case "cc-aba": C.aba = b.dataset.v; render(); break;
      case "cc-form": C.form = !C.form; render(); break;
      case "cc-velhas": C.mostrarVelhas = !C.mostrarVelhas; render(); break;
      case "cc-editar": C.editando = b.dataset.id ? { id: +b.dataset.id, campo: b.dataset.campo } : null; render(); if (C.editando) document.querySelector('form[data-acao="cc-texto"] textarea')?.focus(); break;
      case "cc-nota-apagar": {
        const { error } = await sb.from("concorrencia_notas").delete().eq("id", +b.dataset.id);
        if (error) { toast("Não deu para apagar. Tente de novo."); break; }
        C.notas = C.notas.filter((n) => n.id !== +b.dataset.id); render(); break;
      }
      case "cc-lista": C.sel = C.sel === +b.dataset.id ? null : +b.dataset.id; render(); break;
      case "cc-abrir": C.aba = "brechas"; C.sel = +b.dataset.id; S.view = "concorrencia"; C.abertura = true; Abertura.abrir(); S.voltarAtivo = true; render(); window.scrollTo(0, 0); break;
      case "cc-descartar": {
        const e = C.eventos.find((x) => x.id === +b.dataset.id); if (!e) break;
        const { error } = await sb.rpc("descartar_evento", { p_id: e.id, p_descartar: true });
        if (error) { toast("Não deu para descartar. Tente de novo."); break; }
        C.eventos = C.eventos.filter((x) => x.id !== e.id); if (C.sel === e.id) C.sel = null;
        toast("Descartado."); render(); break;
      }
      case "cc-ligar": {
        // abre a ficha já no registro de contato (empresa sem ficha: cria a ficha primeiro)
        b.disabled = true;
        if (b.dataset.ficha) { await abrirFicha(b.dataset.ficha); S.lg.registrar = S.lg.sel; render(); }
        else { const r = C.mapa.find((x) => x.cnpj === b.dataset.cnpj); if (r) { await abrirFichaDaEmpresa(r); if (S.lg.sel) { S.lg.registrar = S.lg.sel; render(); } } }
        break;
      }
    }
  });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target;
    if (f.dataset.acao === "cc-texto") {
      ev.preventDefault();
      const id = +f.dataset.id, campo = f.dataset.campo, texto = String(new FormData(f).get("texto") || "").trim();
      const { error } = await sb.rpc("editar_texto_evento", { p_id: id, p_campo: campo, p_texto: texto });
      if (error) { toast("Não deu para salvar. Tente de novo."); return; }
      const e = S.cc.eventos.find((x) => x.id === id); if (e) { e[campo] = texto || null; e.editado_por = S.user.id; }
      S.cc.editando = null; toast("Salvo."); render(); return;
    }
    if (f.dataset.acao === "cc-nota") {
      ev.preventDefault();
      const inp = f.querySelector("input"), texto = String(inp.value || "").trim(); if (!texto) { inp.focus(); return; }
      const { data, error } = await sb.from("concorrencia_notas").insert({ evento_id: +f.dataset.id, usuario_id: S.user.id, texto }).select().single();
      if (error) { toast("Não deu para anotar. Tente de novo."); return; }
      S.cc.notas.push(data); render(); return;
    }
    if (f.dataset.acao !== "cc-salvar") return;
    ev.preventDefault();
    const fd = new FormData(f), [categoria, tipo] = String(fd.get("tipo") || "").split(":");
    const sistema = String(fd.get("sistema") || ""), titulo = String(fd.get("titulo") || "").trim();
    if (!sistema) { toast("Escolha o concorrente."); return; }
    if (!titulo) { toast("Escreva um resumo do que aconteceu."); return; }
    const b = f.querySelector("button[type=submit]"); b.disabled = true;
    const { error } = await sb.rpc("registrar_evento_concorrencia", { p_sistema: sistema, p_categoria: categoria, p_tipo: tipo, p_titulo: titulo, p_detalhe: String(fd.get("detalhe") || ""), p_url: String(fd.get("url") || ""), p_dia: String(fd.get("dia") || hojeISO()) });
    b.disabled = false;
    if (error) { toast("Não deu para registrar. Tente de novo."); console.warn(error); return; }
    S.cc.form = false; S.cc.aba = categoria === "brecha" ? "brechas" : "movimentos";
    toast(categoria === "brecha" ? "Brecha registrada. Vale por 14 dias." : "Movimento registrado.");
    await carregarConcorrencia(true);
  });

  app.addEventListener("change", (ev) => {
    const sel = ev.target.closest?.('select[name="ps_cargo"]'); if (!sel || sel.value !== "__outro") return;
    const inp = Object.assign(document.createElement("input"), { name: "ps_cargo", className: "input", maxLength: 80, placeholder: "Escreva o papel" });
    inp.setAttribute("aria-label", "Papel"); sel.replaceWith(inp); inp.focus();
  });
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM") return;
    const a = b.dataset.acao, L = S.lg, R = S.rl, A = S.ag;
    if (!a.startsWith("lg-") && !a.startsWith("rl-") && !a.startsWith("ag-") && !a.startsWith("av-") && !a.startsWith("vd-") && !a.startsWith("in-") && a !== "ficha-empresa") { if (!a.startsWith("lg-apagar")) L.apagar = null; return; }
    if (a !== "lg-apagar-reg" && a !== "lg-apagar-ficha") L.apagar = null;
    switch (a) {
      case "ficha-empresa": if (S.selRow) { b.disabled = true; await abrirFichaDaEmpresa(S.selRow); } break;
      case "lg-abrir": await abrirFicha(b.dataset.id); break;
      case "vd-funil": S.vd.funil = +b.dataset.v; S.vd.porColuna = {}; atualizarVendas(); break;
      case "vd-status": S.vd.status = b.dataset.v; atualizarVendas(); break;
      case "vd-mais": S.vd.porColuna[b.dataset.v] = (S.vd.porColuna[b.dataset.v] || 40) + 40; atualizarVendas(); break;
      case "vd-abrir": { if (S.vd.arrastou) break; const n = S.vd.negocios.find((x) => x.id === b.dataset.id); if (n) await abrirFicha(n.ficha, n.dono); break; }
      case "vd-ganho": await ganharNegocio(b.dataset.id); break;
      case "vd-perdido": S.vd.perder = b.dataset.id; render(); break;
      case "vd-perda-cancelar": S.vd.perder = null; render(); break;
      case "vd-reabrir": await reabrirNegocio(b.dataset.id); break;
      case "lg-ret-tirar": {
        const id = b.dataset.id;
        if (L.retTirar !== id) { L.retTirar = id; atualizarCabecaFicha(id); setTimeout(() => { if (L.retTirar === id) { L.retTirar = null; atualizarCabecaFicha(id); } }, 5000); break; }
        L.retTirar = null; await ajustarRetorno(id, { retorno_em: null, retorno_nota: null }); toast("Retorno tirado."); break;
      }
      case "lg-registrar": {
        const v = b.dataset.v || "contato"; L.registrar = L.sel; L.passo = { k: L.sel, v }; render(); document.querySelector(".gaveta .painel")?.scrollTo(0, 0);
        const fm = app.querySelector('form[data-acao="lg-salvar"][data-aba]'); if (fm) irPasso(fm, v, true);
        const foco = { contato: '[name="res"]', retorno: "#rt-data", demo: "#rg-demo-em", envio: '#rg-envio [name="envio"]', dados: "#fx-nome" }[v];
        fm?.querySelector(foco)?.focus({ preventScroll: true });
        break;
      }
      case "lg-voltar-ficha": L.registrar = null; L.passo = null; render(); break;
      case "lg-passo": irPasso(b.closest("form"), b.dataset.v); if (b.dataset.v === "contato") document.querySelector('.gaveta [name="res"]')?.focus(); break;
      case "lg-gv-todos": L.gvMostrar = L.gvTodos === b.dataset.id ? (L.gvMostrar || 20) + 20 : 40; L.gvTodos = b.dataset.id; render(); break;
      case "in-continuar": {
        S.view = "mapeamento"; render(); window.scrollTo(0, 0);
        const prox = filtrados(S.rows).find((r) => !contatadaHoje(r.cnpj) && !fichaDoCnpj(r.cnpj)) || filtrados(S.rows).find((r) => !contatadaHoje(r.cnpj));
        if (prox) await selecionar(prox.cnpj);
        break;
      }
      case "lg-abrir-wpp": {
        const n = String($("#fx-whatsapp")?.value || $("#fx-numero_responsavel")?.value || "").replace(/\D/g, "");
        if (n.length < 10) { toast("Preencha o WhatsApp na ficha."); $("#fx-whatsapp")?.focus(); break; }
        window.open(`https://wa.me/${n.length <= 11 ? "55" + n : n}`, "_blank", "noopener"); const c = b.closest("form")?.querySelector('[name="envio"][value="whatsapp"]'); if (c) { c.checked = true; c.form.dataset.sujo = "1"; } break;
      }
      case "lg-abrir-email": {
        const e = String($("#fx-email")?.value || "").trim();
        if (!e.includes("@")) { toast("Preencha o e-mail para contato na ficha."); $("#fx-email")?.focus(); break; }
        window.open(`mailto:${encodeURIComponent(e)}`, "_blank"); const c = b.closest("form")?.querySelector('[name="envio"][value="email"]'); if (c) { c.checked = true; c.form.dataset.sujo = "1"; } break;
      }
      case "lg-sel": if (L.arrastou) { L.arrastou = false; break; } S.voltarAtivo = true; L.sel = b.dataset.id; L.novo = false; L.registrar = null; L.gvAberto = null; L.gvTodos = null; render(); if (window.innerWidth > 900) document.querySelector(".painel-lg")?.scrollIntoView({ block: "nearest" }); break;
      case "lg-fechar": if (S.voltarAtivo && history.state?.voltar) { history.back(); break; } L.sel = null; L.novo = false; L.registrar = null; L.passo = null; render(); break;
      case "lg-nova": L.novo = true; L.sel = null; L.passo = null; render(); $("#fx-nome")?.focus(); break;
      case "lg-etapa": { L.etapa = L.etapa === b.dataset.v ? "todas" : b.dataset.v; L.mostrar = 100; if (L.vista === "si") L.vista = "todas"; const e = $("#ax-etapas"); if (e) { e.innerHTML = axEtapasHtml(); axAtualizar(); sincronizarRota(); } else render(); break; }
      case "lg-vista": L.vista = b.dataset.v; L.mostrar = 100; axAtualizar(); $("#lg-lista")?.scrollTo?.(0, 0); break;
      case "lg-ver": {
        if (window.innerWidth <= 1000) { S.voltarAtivo = true; L.sel = b.dataset.id; L.novo = false; L.registrar = null; L.gvAberto = null; L.gvTodos = null; render(); break; }
        L.ver = b.dataset.id; L.axPorque = null;
        for (const x of app.querySelectorAll(".ax-it")) x.setAttribute("aria-pressed", String(x.dataset.id === L.ver));
        const p = $("#ax-painel"); if (p) { p.innerHTML = axPainel(); p.scrollTop = 0; } else render();
        break;
      }
      case "lg-ax-reg": {
        const v = b.dataset.v || "contato"; S.voltarAtivo = true; L.sel = b.dataset.id; L.novo = false; L.gvAberto = null; L.gvTodos = null;
        L.registrar = L.sel; L.passo = { k: L.sel, v }; render(); document.querySelector(".gaveta .painel")?.scrollTo(0, 0);
        const fm = app.querySelector('form[data-acao="lg-salvar"][data-aba]'); if (fm) irPasso(fm, v, true);
        const foco = { contato: '[name="res"]', retorno: "#rt-data", demo: "#rg-demo-em", envio: '#rg-envio [name="envio"]', dados: "#fx-nome" }[v];
        fm?.querySelector(foco)?.focus({ preventScroll: true });
        break;
      }
      case "lg-ax-porque": L.axPorque = L.axPorque === b.dataset.id ? null : b.dataset.id; { const p = $("#ax-painel"); if (p) p.innerHTML = axPainel(); } break;
      case "lg-ax-aba": L.axAba = b.dataset.v; { const p = $("#ax-painel"); if (p) p.innerHTML = axPainel(); } break;
      case "lg-ax-temp": S.lg.axLChave = null; await axSalvarTemp(b.dataset.id, b.dataset.v); break;
      case "lg-aba": L.aba = b.dataset.v; L.mostrar = 100; render(); break;
      case "lg-retomar": { const e = S.vd.etapas.find((x) => x.funil === S.vd.scc && x.ordem === 3); if (e) moverEtapaFicha(b.dataset.id, e.id); break; }
      case "lg-mais": L.mostrar += 100; axAtualizar(); break;
      case "lg-rel-dia": S.view = "relatorios"; R.periodo = "dia"; R.ref = hojeISO(); render(); break;
      case "lg-ps-add": case "lg-ps-sug": {
        const bl = b.closest(".ps-bloco"), lista = bl?.querySelector(".ps-lista"); if (!lista) break;
        const vazia = [...lista.querySelectorAll(".ps-linha")].find((l) => ![...l.querySelectorAll("input:not([type=hidden]):not([type=radio])")].some((i) => i.value.trim()));
        const temPrin = !!lista.querySelector('[name="ps_principal"]:checked');
        if (a === "lg-ps-sug" && vazia) vazia.remove();
        lista.insertAdjacentHTML("beforeend", linhaPessoa(a === "lg-ps-sug" ? { nome: b.dataset.nome, cargo: b.dataset.cargo } : {}, !temPrin || (a === "lg-ps-sug" && vazia?.querySelector(":checked"))));
        const nova = lista.lastElementChild;
        if (a === "lg-ps-sug") { b.remove(); const sug = bl.querySelector(".ps-sug"); if (sug && !sug.querySelector(".ps-chip")) sug.innerHTML = ""; nova.querySelector('[name="ps_tel"]')?.focus(); }
        else nova.querySelector('[name="ps_nome"]')?.focus();
        bl.dataset.mexeu = "1"; if (bl.closest("form")) bl.closest("form").dataset.sujo = "1";
        break;
      }
      case "lg-ps-tirar": {
        const l = b.closest(".ps-linha"), bl = b.closest(".ps-bloco"); if (!l || !bl) break;
        const id = l.querySelector('[name="ps_id"]')?.value, era = !!l.querySelector('[name="ps_principal"]:checked'), nome = l.querySelector('[name="ps_nome"]')?.value.trim();
        if (id) bl.querySelector(".ps-removidos").insertAdjacentHTML("beforeend", `<input type="hidden" name="ps_remover" value="${esc(id)}">`);
        l.remove();
        if (!bl.querySelector(".ps-linha")) bl.querySelector(".ps-lista").insertAdjacentHTML("beforeend", linhaPessoa({}, true));
        else if (era) { const r = bl.querySelector('[name="ps_principal"]'); if (r) r.checked = true; }
        bl.dataset.mexeu = "1"; if (bl.closest("form")) bl.closest("form").dataset.sujo = "1";
        if (nome) { const sug = bl.querySelector(".ps-sug"); if (sug) sug.innerHTML = sugestoesSocios(bl.dataset.basico, nomesNaLista(bl)); }
        toast(nome ? `${nome} sai da lista quando você salvar.` : "Linha tirada.");
        break;
      }
      case "lg-ret": {
        const n = +b.dataset.d, d = $("#rt-data"), h = $("#rt-hora");
        if (!d) break;
        if (b.dataset.d === "hoje") {
          // hoje: o próximo horário cheio ou meia hora, com pelo menos 30 minutos de folga
          d.value = hojeISO(); dpSemana?.(d); horaDeHoje(h);
          d.form && (d.form.dataset.sujo = "1"); break;
        }
        if (!n) { d.value = ""; if (h) h.value = ""; const no = $("#rt-nota"); if (no) no.value = ""; }
        else { d.value = diasUteis(n); if (h && !h.value) h.value = "09:00"; }
        break;
      }
      case "lg-editar-reg": {
        const r = L.regs.find((x) => x.id === b.dataset.id); if (!r) break;
        if (r.texto === undefined) { const { data } = await sb.from("registros").select("texto").eq("id", r.id).single(); r.texto = data?.texto ?? null; }
        L.editar = r.id; L.gvAberto = r.id; render();
        const t = document.getElementById(`fc-ed-texto-${r.id}`); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
        break;
      }
      case "lg-editar-cancelar": L.editar = null; render(); break;
      case "lg-apagar-reg": case "lg-apagar-ficha": {
        if (L.apagar !== b.dataset.id) { L.apagar = b.dataset.id; b.textContent = a === "lg-apagar-reg" ? "Confirmar" : "Clique de novo para apagar"; break; }
        const t = a === "lg-apagar-reg" ? "registros" : "fichas";
        const { error } = await sb.from(t).delete().eq("id", b.dataset.id);
        if (error) { toast("Não foi possível apagar."); break; }
        if (t === "fichas") { L.fichas = L.fichas.filter((f) => f.id !== b.dataset.id); L.regs = L.regs.filter((r) => r.ficha_id !== b.dataset.id); L.sel = null; carregarAgenda(); }
        else L.regs = L.regs.filter((r) => r.id !== b.dataset.id);
        L.apagar = null; derivar(); toast("Apagado."); render(); break;
      }
      case "ag-abrir": if (A.arrastou) { A.arrastou = false; break; } await abrirFicha(b.dataset.id); break;
      case "ag-jafalei": { b.disabled = true; A.jaFalei = b.dataset.id; await abrirFicha(b.dataset.id); S.lg.registrar = S.lg.sel; render(); break; }
      case "ag-dia": A.dia = b.dataset.dia; render(); break;
      case "ag-modo": A.modo = b.dataset.v; A.ref = A.dia; render(); break;
      case "ag-nav": {
        const s = +b.dataset.v;
        if (A.modo === "semana") A.ref = somaDias(segundaDe(A.ref), 7 * s);
        else { const d = isoData(A.ref.slice(0, 8) + "01"); d.setUTCMonth(d.getUTCMonth() + s); A.ref = d.toISOString().slice(0, 10); }
        render(); break;
      }
      case "ag-hoje": A.ref = A.dia = hojeISO(); render(); break;
      case "av-ativar": await ativarAvisos(); break;
      case "av-faixa-fechar": try { localStorage.setItem("mapa-faixa-agenda", hojeISO()); } catch { /* sem armazenamento */ } b.closest(".faixa-agenda")?.remove(); break;
      case "rl-periodo": R.periodo = b.dataset.v; R.editObs = R.editAj = false; render(); break;
      case "rl-ant": case "rl-prox": {
        const s = a === "rl-ant" ? -1 : 1;
        if (R.periodo === "dia") { let d = somaDias(R.ref, s); while ([0, 6].includes(isoData(d).getUTCDay()) && !L.regs.some((r) => r.data === d)) d = somaDias(d, s); R.ref = d; }
        else if (R.periodo === "semana") R.ref = somaDias(segundaDe(R.ref), 7 * s);
        else { const d = isoData(R.ref.slice(0, 8) + "01"); d.setUTCMonth(d.getUTCMonth() + s); R.ref = d.toISOString().slice(0, 10); }
        R.editObs = R.editAj = false; render(); break;
      }
      case "rl-hoje": R.ref = hojeISO(); render(); break;
      case "rl-pdf": baixarPdf(); break;
      case "rl-obs-editar": R.editObs = true; render(); break;
      case "rl-obs-cancelar": R.editObs = false; render(); break;
      case "rl-aj-editar": R.editAj = true; render(); break;
      case "rl-aj-cancelar": R.editAj = false; render(); break;
      case "rl-reg-editar": { const rg = L.regs.find((x) => x.id === b.dataset.id); Object.assign(R, { editReg: b.dataset.id, editTipo: null, editDest: rg?.detalhes?.includes("follow_semestral") ? "follow" : rg?.detalhes?.includes("sem_interesse") ? "sem" : null }); } render(); document.querySelector(".gaveta .painel")?.scrollTo(0, 0); break;
      case "rl-reg-fechar": Object.assign(R, { editReg: null, editTipo: null, editDest: null }); render(); break;
      case "rl-reg-tipo": case "rl-reg-dest": {
        // guarda o que já foi escrito antes de redesenhar a gaveta
        const fm = b.closest("form"), txt = fm?.elements.texto?.value;
        if (a === "rl-reg-tipo") R.editTipo = b.value; else R.editDest = b.value;
        render(); const t = document.querySelector('form[data-acao="rl-reg"] [name="texto"]'); if (t && txt != null) t.value = txt; break;
      }
      default: break;
    }
  });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target, a = f.dataset.acao;
    if (!a || !(a.startsWith("lg-") || a.startsWith("rl-") || a.startsWith("vd-"))) return;
    ev.preventDefault();
    if (a === "lg-salvar") f.dataset.depois = ev.submitter?.dataset.depois || "";
    if (a === "lg-salvar") salvarTudo(f, ["dados", "retorno", "tirar"].includes(ev.submitter?.value) ? ev.submitter.value : "ligacao");
    if (a === "vd-perda") { const m = new FormData(f).get("motivo"); if (!m) { toast("Escolha o motivo."); return; } const id = S.vd.perder; S.vd.perder = null; await perderNegocio(id, String(m)); }
    if (a === "rl-obs") { const fd = new FormData(f); const obs = [0, 1, 2].map((i) => ({ titulo: String(fd.get("t" + i) || "").trim(), texto: String(fd.get("x" + i) || "").trim() })).filter((o) => o.titulo || o.texto); if (await salvarRel({ observacoes: obs })) { S.rl.editObs = false; toast("Observações salvas."); render(); } }
    if (a === "rl-reg") salvarEdicaoReg(f);
    if (a === "lg-editar-salvar") salvarEdicaoHist(f);
    if (a === "rl-aj") { const fd = new FormData(f), aj = {}; for (const [k, v] of fd) if (String(v).trim() !== "") aj[k] = Math.max(0, parseInt(v, 10) || 0); if (await salvarRel({ ajustes: aj })) { S.rl.editAj = false; toast(Object.keys(aj).length ? "Números corrigidos." : "Números voltaram a ser contados pelo sistema."); render(); } }
  });
  app.addEventListener("input", (ev) => {
    const psb = ev.target.closest?.(".ps-bloco"); if (psb) psb.dataset.mexeu = "1";
    const fm = ev.target.closest?.('form[data-acao="lg-salvar"]'); if (fm) { fm.dataset.sujo = "1"; if (!$("#rg-painel")?.hidden) atualizarBlocoDemo(fm, false); }
    if (ev.target.id === "vd-busca") { const v = ev.target.value; clearTimeout(S.vd.espera); S.vd.espera = setTimeout(() => { const a = $("#vd-busca"); if (!a) return; S.vd.busca = a.value; atualizarVendas(); }, 200); void v; return; }
    if (ev.target.id === "lg-busca") { clearTimeout(S.lg.espera); S.lg.espera = setTimeout(() => { const a = $("#lg-busca"); if (!a) return; S.lg.busca = a.value; S.lg.mostrar = 150; axAtualizar(); sincronizarRota(); }, 200); }
  });
  app.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.classList.contains("sel-dono")) { S.lg.dono = t.value === S.user.id ? null : t.value; S.lg.carregado = false; S.lg.sel = null; S.lg.novo = false; S.rl.editObs = S.rl.editAj = false; render(); return; }
    if (t.classList.contains("sel-etapa")) { if (t.value) moverEtapaFicha(t.dataset.id, +t.value); return; }
    if (t.id === "vd-resp") { S.vd.resp = t.value; atualizarVendas(); return; }
    { const fm = t.closest?.('form[data-acao="lg-salvar"]'); if (fm) fm.dataset.sujo = "1"; }
    if (t.closest?.('[data-acao="lg-salvar"]') && !$("#rg-painel")?.hidden && t.name !== "res") atualizarBlocoDemo(t.form, false);
    if ((t.name === "res" || t.name === "neg_destino") && t.closest('[data-acao="lg-salvar"]')) atualizarNegativa(t.form);
    if (t.name === "res" && t.form) delete t.form.dataset.demoAuto; // ela escolheu o resultado: vale o que ela marcou
    if (t.dataset?.funcaoDe) { chamar("gerenciar-usuarios", { acao: "funcao", id: t.dataset.funcaoDe, funcao: t.value }).then((r) => { if (r.erro) toast(r.erro); else { toast("Função atualizada."); const u = S.equipe?.usuarios?.find((x) => x.id === t.dataset.funcaoDe); if (u) u.funcao = t.value; } }); }
    if (t.name === "sistema" && t.tagName === "SELECT" && t.form) { const o = t.form.elements.sistema_outro; if (o) { o.hidden = t.value !== "__outro"; if (!o.hidden) o.focus(); } }
    if ((t.name === "res" || t.name === "envio") && t.closest('[data-acao="lg-salvar"]')) {
      atualizarBlocoDemo(t.form, t.name === "res" && t.value === "demo_realizada");
      const c = $("#rg-conta"); if (c) c.innerHTML = avisoContagem(t.form);
    }
  });
  app.addEventListener("gaveta-abriu", (ev) => { S.lg.gvAberto = ev.detail; });
  app.addEventListener("toggle", (ev) => { const d = ev.target; if (d.matches?.(".fc-reg > details") && d.open) S.lg.gvAberto = d.dataset.id; }, true);
  // depois de um redesenho a ficha fica sem animação de entrada; ao mexer nela, as animações voltam para as próximas pastas
  const reativarEntrada = (ev) => { const sec = ev.target.closest?.(".mc-sem-entrada"); if (sec) sec.classList.remove("mc-sem-entrada"); };
  app.addEventListener("pointerdown", reativarEntrada, true);
  app.addEventListener("keydown", reativarEntrada, true);
  app.addEventListener("toggle", (ev) => { if (ev.target.classList?.contains("lg-bloco-dados")) S.lg.dadosAberto = ev.target.open; }, true);
  // arrastar um negócio para outra etapa (Vendas)
  app.addEventListener("dragstart", (ev) => { const c = ev.target.closest?.("[data-vd-arrastar]"); if (!c) return; S.vd.arrastando = c.dataset.vdArrastar; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", S.vd.arrastando); c.classList.add("ag-movendo"); });
  app.addEventListener("dragover", (ev) => { const col = ev.target.closest?.(".vd-col"); if (!col || !S.vd.arrastando) return; ev.preventDefault(); app.querySelectorAll(".qd-alvo").forEach((x) => x !== col && x.classList.remove("qd-alvo")); col.classList.add("qd-alvo"); });
  app.addEventListener("drop", (ev) => { const col = ev.target.closest?.(".vd-col"); if (!col || !S.vd.arrastando) return; ev.preventDefault(); const id = S.vd.arrastando; S.vd.arrastando = null; S.vd.arrastou = true; setTimeout(() => (S.vd.arrastou = false), 300); moverNegocio(id, +col.dataset.etapa); });
  app.addEventListener("dragend", () => { S.vd.arrastando = null; app.querySelectorAll(".qd-alvo").forEach((x) => x.classList.remove("qd-alvo")); });
  // arrastar um retorno para outro dia da agenda
  app.addEventListener("dragstart", (ev) => { const it = ev.target.closest?.("[data-arrastar]"); if (!it) return; S.ag.arrastando = it.dataset.id; ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", it.dataset.id); it.classList.add("ag-movendo"); });
  app.addEventListener("dragend", (ev) => { ev.target.classList?.remove("ag-movendo"); S.ag.arrastando = null; app.querySelectorAll(".ag-alvo").forEach((x) => x.classList.remove("ag-alvo")); });
  app.addEventListener("dragover", (ev) => { const d = ev.target.closest?.(".ag-dia"); if (!d || !S.ag.arrastando) return; ev.preventDefault(); app.querySelectorAll(".ag-alvo").forEach((x) => x !== d && x.classList.remove("ag-alvo")); d.classList.add("ag-alvo"); });
  app.addEventListener("drop", (ev) => { const d = ev.target.closest?.(".ag-dia"); if (!d || !S.ag.arrastando) return; ev.preventDefault(); const id = S.ag.arrastando; S.ag.arrastando = null; S.ag.arrastou = true; setTimeout(() => (S.ag.arrastou = false), 300); remarcar(id, d.dataset.dia); });


  /* ---- Ficha: tarefas, negócios e contatos (carregados só quando a ficha abre) */
  S.fx = { cache: new Map(), aba: null, form: null, verFeitas: false, salvando: false, novoFunil: null };
  const TIPO_TAREFA = [["ligacao", "Ligação"], ["whatsapp", "WhatsApp"], ["email", "E-mail"], ["reuniao", "Reunião"], ["visita", "Visita"], ["proposta", "Proposta"], ["tarefa", "Tarefa"]];
  const NOME_TAREFA = Object.fromEntries(TIPO_TAREFA);
  const COLS_TAREFA = "id,ficha_id,negocio_id,usuario_id,tipo,texto,prazo,dia_todo,concluida,concluida_em";
  const COLS_CONTATO = "id,ficha_id,usuario_id,nome,cargo,email,telefone,celular,whatsapp,observacoes";
  // busca tarefas e contatos de uma ficha (filtrando por ficha_id) e guarda; não busca de novo enquanto nada mudar
  function garantirFx(fichaId) {
    const C = S.fx.cache; if (C.has(fichaId)) return C.get(fichaId);
    const reg = { estado: "carregando", tarefas: [], contatos: [] }; C.set(fichaId, reg);
    if (!S.vd.carregado && !S.vd.carregando) carregarVendas();
    const cnpj = S.lg.fichaPorId?.get(fichaId)?.cnpj;
    Promise.all([
      cnpj ? sb.from("empresas").select("cnpj,whatsapp,whatsapp_em,telefone1,telefone2,email").eq("cnpj", cnpj).maybeSingle().then((r) => r.data || null) : null,
      sb.from("tarefas").select(COLS_TAREFA).eq("ficha_id", fichaId).order("prazo", { ascending: true, nullsFirst: false }).then(dados),
      sb.from("contatos").select(COLS_CONTATO).eq("ficha_id", fichaId).order("nome").then(dados),
      sb.from("google_fones").select("*").eq("ficha_id", fichaId).maybeSingle().then((r) => r.data || null, () => null),
    ]).then(([emp, t, c, g]) => { reg.emp = emp; reg.tarefas = t; reg.contatos = c; reg.google = g; reg.estado = "ok"; if (!g) buscarGoogle(fichaId, reg); }, (e) => { console.error(e); reg.estado = "erro"; C.delete(fichaId); })
      .finally(() => { atualizarPainelFx(fichaId); atualizarCanais(fichaId); atualizarPessoas(fichaId); atualizarDonos(fichaId); });
    return reg;
  }
  const tsTarefa = (t) => (t.prazo ? Date.parse(t.prazo) : Infinity);
  const tarefaAtrasada = (t) => !t.concluida && t.prazo && (t.dia_todo ? diaDe(t.prazo) < hojeISO() : Date.parse(t.prazo) < Date.now());
  function quandoTarefa(t) {
    if (!t.prazo) return "Sem prazo";
    const q = quandoTxt(t.prazo); return t.dia_todo ? q.split(" · ")[0] : q;
  }
  const ICO_FX = {
    ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    mais: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  };
  function abaInicial(fichaId, reg) {
    const pend = reg.tarefas.filter((t) => !t.concluida).length;
    if (pend) return "tarefas";
    return S.vd.negocios.some((n) => n.ficha === fichaId) ? "negocios" : "tarefas";
  }
  function painelFx(f, ro) {
    const X = S.fx, reg = garantirFx(f.id);
    if (X.fichaAba !== f.id) { X.fichaAba = f.id; X.aba = null; X.form = null; X.verFeitas = false; }
    const negs = S.vd.negocios.filter((n) => n.ficha === f.id).sort((a, b) => (a.status === "em_andamento" ? 0 : 1) - (b.status === "em_andamento" ? 0 : 1) || b.t - a.t);
    const pend = reg.tarefas.filter((t) => !t.concluida), atr = pend.filter(tarefaAtrasada).length;
    const aba = X.aba || (reg.estado === "ok" ? abaInicial(f.id, reg) : "tarefas");
    const abas = [["tarefas", "Tarefas", pend.length, atr], ["negocios", "Negócios", negs.length], ["contatos", "Contatos", reg.contatos.length]]
      .map(([k, l, n, a]) => `<button type="button" role="tab" class="fx-aba" data-acao="fx-aba" data-v="${k}" aria-selected="${aba === k}">${l}${reg.estado === "ok" || k === "negocios" ? `<b>${n}</b>` : ""}${a ? `<i title="${a} ${a === 1 ? "atrasada" : "atrasadas"}">${a}</i>` : ""}</button>`).join("");
    let corpo;
    if (reg.estado === "carregando" && aba !== "negocios") corpo = `<p class="fx-vazio">Carregando…</p>`;
    else if (aba === "tarefas") corpo = blocoTarefas(f, reg, ro);
    else if (aba === "negocios") corpo = blocoNegocios(f, negs, ro);
    else corpo = blocoContatos(f, reg, ro);
    return `<div class="fx-painel" id="fx-${f.id}" data-ficha="${f.id}"><div class="fx-abas" role="tablist" aria-label="Tarefas, negócios e contatos">${abas}</div><div class="fx-corpo" role="tabpanel">${corpo}</div></div>`;
  }
  function blocoTarefas(f, reg, ro) {
    const X = S.fx, pend = reg.tarefas.filter((t) => !t.concluida).sort((a, b) => tsTarefa(a) - tsTarefa(b));
    const feitas = reg.tarefas.filter((t) => t.concluida).sort((a, b) => (b.concluida_em || "").localeCompare(a.concluida_em || ""));
    const item = (t) => {
      const at = tarefaAtrasada(t);
      return `<li class="fx-tarefa ${at ? "fx-atrasada" : ""} ${t.concluida ? "fx-feita" : ""}" data-id="${t.id}">
        ${ro || t.concluida ? `<span class="fx-check ${t.concluida ? "on" : ""}" aria-hidden="true">${t.concluida ? ICO_FX.ok : ""}</span>` : `<button type="button" class="fx-check" data-acao="fx-concluir" data-id="${t.id}" aria-label="Concluir: ${esc(t.texto || NOME_TAREFA[t.tipo] || "tarefa")}" title="Concluir">${ICO_FX.ok}</button>`}
        <div class="fx-t"><span class="fx-t-cab"><span class="fx-tipo">${esc(NOME_TAREFA[t.tipo] || t.tipo)}</span><span class="fx-quando">${at ? "Atrasada · " : ""}${esc(t.concluida ? `Feita ${t.concluida_em ? quandoTxt(t.concluida_em).split(" · ")[0].toLowerCase() : ""}` : quandoTarefa(t))}</span></span>
          ${t.texto ? `<span class="fx-texto">${esc(t.texto).replace(/\n/g, "<br>")}</span>` : ""}</div></li>`;
    };
    const form = X.form === "tarefa" ? `<form class="fx-form" data-acao="fx-salvar-tarefa" data-ficha="${f.id}">
        <div class="fx-tipos" role="radiogroup" aria-label="Tipo">${TIPO_TAREFA.map(([k, l], i) => `<label><input type="radio" name="tipo" value="${k}" ${i === 0 ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>
        <div class="fx-linha"><label class="fx-campo">Dia<input type="date" name="dia" required value="${diasUteis(1)}" min="${hojeISO()}"></label><label class="fx-campo">Hora<input type="time" name="hora" value="09:00"></label></div>
        <label class="fx-campo">O que fazer<textarea name="texto" rows="3" placeholder="Ex.: ligar para a Meire e pedir o retorno sobre a proposta"></textarea></label>
        <div class="fx-botoes"><button type="submit" class="fx-salvar">Salvar tarefa</button><button type="button" class="fx-cancelar" data-acao="fx-form" data-v="">Cancelar</button></div></form>` : "";
    return `${ro ? "" : X.form === "tarefa" ? form : `<button type="button" class="fx-novo" data-acao="fx-form" data-v="tarefa">${ICO_FX.mais}Nova tarefa</button>`}
      ${pend.length ? `<ul class="fx-lista">${pend.map(item).join("")}</ul>` : `<p class="fx-vazio">Nenhuma tarefa pendente.</p>`}
      ${feitas.length ? `<button type="button" class="fx-mais" data-acao="fx-feitas">${X.verFeitas ? "Esconder" : "Ver"} concluídas (${feitas.length})</button>${X.verFeitas ? `<ul class="fx-lista">${feitas.slice(0, 20).map(item).join("")}</ul>` : ""}` : ""}`;
  }
  function blocoNegocios(f, negs, ro) {
    const V = S.vd, X = S.fx;
    if (!V.carregado) return `<p class="fx-vazio">Carregando…</p>`;
    const sig = (id) => V.funis.find((x) => x.id === id);
    const card = (n) => {
      const e = V.etapaPorId.get(n.etapa), fu = sig(n.funil), prods = (n.produtos || []).map((p) => V.produtoPorId.get(p)?.nome).filter(Boolean);
      const st = n.status === "ganho" ? '<span class="fx-st ganho">Ganho</span>' : n.status === "perdido" ? `<span class="fx-st perdido">Perdido${n.motivo ? ` · ${esc(n.motivo)}` : ""}</span>` : `<span class="fx-st">Em andamento · ${diasDesde(n.t)}d</span>`;
      return `<li class="fx-neg"><div class="fx-neg-cab"><b>${esc(n.titulo || n.empresa)}</b>${n.valor ? `<span class="fx-valor">${moeda(n.valor)}</span>` : ""}</div>
        <span class="fx-etapa">${esc(fu ? curtoFunil(fu) : "Funil")} · ${esc(e?.nome || "Sem etapa")}</span>
        <div class="fx-neg-pe">${st}${prods.map((p) => `<span class="fx-prod">${esc(p)}</span>`).join("")}<button type="button" class="fx-link" data-acao="fx-ver-funil" data-id="${n.id}">Ver no funil →</button></div></li>`;
    };
    let form = "";
    if (X.form === "negocio") {
      const funil = X.novoFunil || V.scc || V.funis[0]?.id, etapas = V.etapas.filter((e) => e.funil === funil && e.resultado === "aberta");
      const prods = [...V.produtoPorId.values()].sort((a, b) => COLL.compare(a.nome, b.nome));
      form = `<form class="fx-form" data-acao="fx-salvar-negocio" data-ficha="${f.id}">
        <div class="fx-linha"><label class="fx-campo">Funil<select name="funil" class="fx-sel-funil">${V.funis.map((x) => `<option value="${x.id}" ${x.id === funil ? "selected" : ""}>${esc(curtoFunil(x))}</option>`).join("")}</select></label>
          <label class="fx-campo">Etapa<select name="etapa">${etapas.map((e) => `<option value="${e.id}">${esc(e.nome)}</option>`).join("")}</select></label></div>
        <div class="fx-linha"><label class="fx-campo">Título<input name="titulo" maxlength="200" placeholder="Ex.: SCC Online" value=""></label><label class="fx-campo fx-curto">Valor (R$)<input name="valor" inputmode="decimal" placeholder="0,00"></label></div>
        <fieldset class="fx-campo"><legend>Produtos</legend><div class="fx-prods">${prods.map((p) => `<label><input type="checkbox" name="produto" value="${p.id}"><span>${esc(p.nome)}</span></label>`).join("")}</div></fieldset>
        <div class="fx-botoes"><button type="submit" class="fx-salvar">Criar negócio</button><button type="button" class="fx-cancelar" data-acao="fx-form" data-v="">Cancelar</button></div></form>`;
    }
    return `${ro ? "" : form || `<button type="button" class="fx-link-novo" data-acao="fx-form" data-v="negocio">+ novo negócio</button>`}
      ${negs.length ? `<ul class="fx-lista">${negs.map(card).join("")}</ul>` : `<p class="fx-vazio">Nenhum negócio nesta administradora.</p>`}`;
  }
  function formContato(f, c) {
    return `<form class="fx-form" data-acao="fx-salvar-contato" data-ficha="${f.id}" data-id="${c?.id || ""}">
      <div class="fx-linha"><label class="fx-campo">Nome<input name="nome" required maxlength="120" value="${esc(c?.nome || "")}"></label><label class="fx-campo">Cargo<input name="cargo" maxlength="80" placeholder="Ex.: Síndica, gerente" value="${esc(c?.cargo || "")}"></label></div>
      <div class="fx-linha"><label class="fx-campo">Telefone<input name="telefone" inputmode="tel" value="${esc(c?.telefone || c?.celular || "")}"></label><label class="fx-campo">WhatsApp<input name="whatsapp" inputmode="tel" value="${esc(c?.whatsapp || "")}"></label></div>
      <label class="fx-campo">E-mail<input name="email" type="email" value="${esc(c?.email || "")}"></label>
      <label class="fx-campo">Observações<textarea name="observacoes" rows="2">${esc(c?.observacoes || "")}</textarea></label>
      <div class="fx-botoes"><button type="submit" class="fx-salvar">${c ? "Salvar" : "Adicionar contato"}</button><button type="button" class="fx-cancelar" data-acao="fx-form" data-v="">Cancelar</button></div></form>`;
  }
  function blocoContatos(f, reg, ro) {
    const X = S.fx;
    const card = (c) => {
      if (X.form === "contato:" + c.id) return `<li>${formContato(f, c)}</li>`;
      const tel = c.telefone || c.celular, ini = c.nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
      const nt = nacional(tel), nw = nacional(c.whatsapp) || (ehCelular(nacional(c.celular)) ? nacional(c.celular) : ehCelular(nt) ? nt : "");
      const links = [nt ? `<span class="num">${esc(fmtTel(nt))}</span>` : "", c.email ? `<span>${esc(c.email)}</span>` : ""].filter(Boolean);
      const botoes = [nw ? botaoWpp(nw, c.nome, "ct-bt") : "", nt ? botaoLigar(nt, c.nome, "ct-bt") : "", c.email ? botaoEmail(c.email, c.nome, "ct-bt") : ""].join("");
      return `<li class="fx-contato"><span class="fx-ini" aria-hidden="true">${esc(ini)}</span><div class="fx-c"><span class="fx-c-cab"><b>${esc(c.nome)}</b>${c.cargo ? `<span>${esc(c.cargo)}</span>` : ""}</span>
        ${links.length ? `<span class="fx-links">${links.join("")}</span>` : ""}${botoes ? `<span class="ct-acoes ct-contato">${botoes}</span>` : ""}${c.observacoes ? `<span class="fx-texto">${esc(c.observacoes)}</span>` : ""}</div>
        ${ro ? "" : `<button type="button" class="fx-editar" data-acao="fx-form" data-v="contato:${c.id}">Editar</button>`}</li>`;
    };
    return `${ro ? "" : X.form === "contato" ? formContato(f, null) : `<button type="button" class="fx-novo" data-acao="fx-form" data-v="contato">${ICO_FX.mais}Adicionar contato</button>`}
      ${reg.contatos.length ? `<ul class="fx-lista">${reg.contatos.map(card).join("")}</ul>` : `<p class="fx-vazio">Nenhuma pessoa cadastrada ainda.</p>`}`;
  }
  // troca só o painel, sem refazer a tela inteira
  function atualizarPainelFx(fichaId) {
    const el = document.getElementById("fx-" + fichaId); if (!el) return;
    const f = S.lg.fichaPorId?.get(fichaId); if (!f) return;
    el.outerHTML = painelFx(f, f.usuario_id !== S.user.id);
  }
  const fichaLocal = (id) => S.lg.fichaPorId?.get(id);
  // o retorno da ficha acompanha a tarefa pendente mais próxima (é assim que veio do Agendor)
  async function ajustarRetorno(fichaId, mud) {
    const { error } = await sb.from("fichas").update(mud).eq("id", fichaId);
    if (error) { console.error(error); return; }
    const f = fichaLocal(fichaId); if (f) Object.assign(f, mud);
    const fa = S.ag.fichas?.find((x) => x.id === fichaId); if (fa) Object.assign(fa, mud);
    S.dv++; atualizarCabecaFicha(fichaId);
  }
  // cartão do retorno na ficha: sozinho, com Editar e Tirar retorno
  function retCardHtml(f, ro) {
    const hj = hojeISO(), L = S.lg;
    if (!f.retorno_em) return `<span class="fc-prox-k">Retorno</span><p class="fc-ret-t fc-ret-vazio">Nenhum retorno marcado.</p>${ro ? "" : `<div class="fc-ret-bts"><button type="button" class="btn btn-sec" data-acao="lg-registrar" data-v="retorno">Marcar retorno</button></div>`}`;
    const d = diaDe(f.retorno_em), atr = d < hj;
    return `<span class="fc-prox-k fc-ret-k">${atr ? "Retorno atrasado" : d === hj ? "Retorno de hoje" : "Retorno marcado"}</span>
      <p class="fc-ret-t">${esc(quandoTxt(f.retorno_em).replace(" · ", " às "))}</p>
      ${f.retorno_nota ? `<p class="fc-ret-nota">${esc(f.retorno_nota)}</p>` : ""}
      ${ro ? "" : `<div class="fc-ret-icones"><button type="button" class="fc-ret-ic" data-acao="lg-registrar" data-v="retorno" title="Editar retorno" aria-label="Editar retorno"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/></svg></button><button type="button" class="fc-ret-ic fc-ret-ic-tirar ${L.retTirar === f.id ? "fc-ret-ic-conf" : ""}" data-acao="lg-ret-tirar" data-id="${f.id}" title="${L.retTirar === f.id ? "Clique de novo para tirar o retorno" : "Tirar retorno"}" aria-label="${L.retTirar === f.id ? "Confirmar: tirar retorno" : "Tirar retorno"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>${L.retTirar === f.id ? "<span>Tirar?</span>" : ""}</button></div>`}`;
  }
  function atualizarCabecaFicha(fichaId) {
    const f = fichaLocal(fichaId), el = document.getElementById(`fc-ret-${fichaId}`);
    if (f && el) { el.className = `fc-ret-card ${f.retorno_em && diaDe(f.retorno_em) < hojeISO() ? "fc-ret-atrasado" : ""}`; el.innerHTML = retCardHtml(f, f.usuario_id !== S.user.id); }
  }
  function atualizarCabecaFichaAntigo(fichaId) {
    const f = fichaLocal(fichaId), el = document.querySelector(".fc-prox-t"); if (!f || !el) return;
    const hj = hojeISO();
    el.textContent = f.retorno_em ? `${diaDe(f.retorno_em) < hj ? "Retorno atrasado: era" : "Ligar de novo"} ${quandoTxt(f.retorno_em).toLowerCase().replace(" · ", " às ")}${f.retorno_nota ? `. ${f.retorno_nota}` : ""}.` : "Nenhum próximo passo marcado ainda.";
  }
  async function concluirTarefa(id, li) {
    const fichaId = li?.closest(".fx-painel")?.dataset.ficha, reg = S.fx.cache.get(fichaId), t = reg?.tarefas.find((x) => x.id === id);
    if (!t || t.concluida) return;
    const agora = agoraISO();
    t.concluida = true; t.concluida_em = agora;
    li.classList.add("fx-saindo");
    const { error } = await sb.from("tarefas").update({ concluida: true, concluida_em: agora }).eq("id", id);
    if (error) { console.error(error); t.concluida = false; t.concluida_em = null; li.classList.remove("fx-saindo"); toast("Não foi possível concluir. Tente de novo."); return; }
    setTimeout(() => atualizarPainelFx(fichaId), 260);
    const f = fichaLocal(fichaId);
    // o retorno só muda se ele era esta tarefa (ou estava vazio); um retorno marcado por fora fica como está
    if (f && (!f.retorno_em || Date.parse(f.retorno_em) === Date.parse(t.prazo))) {
      const prox = reg.tarefas.filter((x) => !x.concluida && x.prazo).sort((a, b) => tsTarefa(a) - tsTarefa(b))[0];
      await ajustarRetorno(fichaId, prox ? { retorno_em: prox.prazo, retorno_nota: (prox.texto || NOME_TAREFA[prox.tipo] || "").slice(0, 500) } : { retorno_em: null, retorno_nota: null });
      toast(prox ? `Tarefa concluída. Próximo retorno: ${quandoTarefa(prox).toLowerCase()}.` : "Tarefa concluída. Não há mais tarefas pendentes.");
    } else toast("Tarefa concluída.");
    carregarAgenda();
  }
  async function salvarTarefa(form) {
    const fichaId = form.dataset.ficha, fd = new FormData(form), dia = String(fd.get("dia") || ""), hora = String(fd.get("hora") || "");
    if (!dia) { toast("Escolha o dia."); return; }
    const novo = { ficha_id: fichaId, usuario_id: S.user.id, tipo: String(fd.get("tipo") || "tarefa"), texto: String(fd.get("texto") || "").trim() || null, prazo: tsSP(dia, hora || "09:00"), dia_todo: !hora, concluida: false };
    const { data, error } = await sb.from("tarefas").insert(novo).select(COLS_TAREFA).single();
    if (error) { console.error(error); toast("Não foi possível salvar a tarefa. Tente de novo."); return; }
    const reg = S.fx.cache.get(fichaId); reg?.tarefas.push(data);
    S.fx.form = null; atualizarPainelFx(fichaId); toast("Tarefa salva.");
    const f = fichaLocal(fichaId);
    if (f && (!f.retorno_em || Date.parse(data.prazo) < Date.parse(f.retorno_em))) await ajustarRetorno(fichaId, { retorno_em: data.prazo, retorno_nota: (data.texto || NOME_TAREFA[data.tipo]).slice(0, 500) });
    carregarAgenda();
  }
  async function salvarNegocio(form) {
    const V = S.vd, fichaId = form.dataset.ficha, f = fichaLocal(fichaId), fd = new FormData(form);
    const funil = +fd.get("funil"), etapa = +fd.get("etapa"), prods = fd.getAll("produto").map(Number);
    const valor = String(fd.get("valor") || "").replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, "");
    const titulo = String(fd.get("titulo") || "").trim() || prods.map((p) => V.produtoPorId.get(p)?.nome).filter(Boolean).join(" + ") || f?.nome || "Negócio";
    if (!etapa) { toast("Escolha a etapa."); return; }
    const { data, error } = await sb.from("negocios").insert({ ficha_id: fichaId, usuario_id: S.user.id, titulo: titulo.slice(0, 200), funil_id: funil, etapa_id: etapa, etapa_desde: agoraISO(), status: "em_andamento", valor: valor ? Number(valor) : null, origem: "prospeccao", inicio_em: hojeISO() }).select(COLS_NEG).single();
    if (error) { console.error(error); toast("Não foi possível criar o negócio. Tente de novo."); return; }
    if (prods.length) { const { error: e2 } = await sb.from("negocio_produtos").insert(prods.map((p) => ({ negocio_id: data.id, produto_id: p }))); if (!e2) data.negocio_produtos = prods.map((p) => ({ produto_id: p })); }
    V.negocios.push(mapNeg(data)); derivarVendas();
    S.fx.form = null; S.fx.novoFunil = null; atualizarPainelFx(fichaId); toast(`Negócio criado em ${V.etapaPorId.get(etapa)?.nome}.`);
  }
  async function salvarContato(form) {
    const fichaId = form.dataset.ficha, id = form.dataset.id, fd = new FormData(form);
    const d = Object.fromEntries(["nome", "cargo", "telefone", "whatsapp", "email", "observacoes"].map((k) => [k, String(fd.get(k) || "").trim() || null]));
    if (!d.nome) { toast("Escreva o nome."); return; }
    const reg = S.fx.cache.get(fichaId);
    const q = id ? sb.from("contatos").update(d).eq("id", id).select(COLS_CONTATO).single() : sb.from("contatos").insert({ ...d, ficha_id: fichaId, usuario_id: S.user.id }).select(COLS_CONTATO).single();
    const { data, error } = await q;
    if (error) { console.error(error); toast("Não foi possível salvar o contato. Tente de novo."); return; }
    if (reg) { const i = reg.contatos.findIndex((c) => c.id === data.id); if (i >= 0) reg.contatos[i] = data; else reg.contatos.push(data); reg.contatos.sort((a, b) => COLL.compare(a.nome, b.nome)); }
    S.fx.form = null; atualizarPainelFx(fichaId); atualizarCanais(fichaId); atualizarDonos(fichaId); toast(id ? "Contato atualizado." : "Contato adicionado.");
  }
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao^='fx-']"); if (!b) return;
    const X = S.fx, painel = b.closest(".fx-painel"), fichaId = painel?.dataset.ficha;
    switch (b.dataset.acao) {
      case "fx-aba": X.aba = b.dataset.v; X.form = null; atualizarPainelFx(fichaId); break;
      case "fx-form": X.form = b.dataset.v || null; X.novoFunil = null; atualizarPainelFx(fichaId); if (X.form) document.querySelector(`#fx-${fichaId} .fx-form input:not([type=radio]):not([type=checkbox]), #fx-${fichaId} .fx-form select`)?.focus(); break;
      case "fx-feitas": X.verFeitas = !X.verFeitas; atualizarPainelFx(fichaId); break;
      case "fx-concluir": b.disabled = true; await concluirTarefa(b.dataset.id, b.closest("li")); break;
      case "fx-ver-funil": { const n = S.vd.negocios.find((x) => x.id === b.dataset.id); if (!n) break; S.voltarAtivo = true; S.vd.funil = n.funil; S.vd.status = n.status; S.vd.busca = n.empresa; S.vd.resp = "todos"; S.lg.sel = null; S.view = "vendas"; render(); window.scrollTo(0, 0); break; }
    }
  });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target, a = f.dataset.acao; if (!a || !a.startsWith("fx-")) return;
    ev.preventDefault(); if (S.fx.salvando) return; S.fx.salvando = true;
    const bt = f.querySelector('[type="submit"]'); if (bt) bt.disabled = true;
    try {
      if (a === "fx-salvar-tarefa") await salvarTarefa(f);
      if (a === "fx-salvar-negocio") await salvarNegocio(f);
      if (a === "fx-salvar-contato") await salvarContato(f);
    } finally { S.fx.salvando = false; if (bt?.isConnected) bt.disabled = false; }
  });
  app.addEventListener("change", (ev) => {
    const t = ev.target; if (!t.classList?.contains("fx-sel-funil")) return;
    const V = S.vd, sel = t.form.querySelector('[name="etapa"]'); S.fx.novoFunil = +t.value;
    sel.innerHTML = V.etapas.filter((e) => e.funil === +t.value && e.resultado === "aberta").map((e) => `<option value="${e.id}">${esc(e.nome)}</option>`).join("");
  });

  /* ------------------------------------------------------------ eventos */
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || S.cidMenu) return;
    if (S.sel) { S.sel = null; S.selRow = null; render(); return; }
    if (S.view === "adms" && (S.lg.sel || S.lg.novo)) { S.lg.sel = null; S.lg.novo = false; render(); }
    if (S.view === "agenda" && (S.ae.sel || S.ae.form || S.ae.verAta)) { Object.assign(S.ae, { sel: null, form: null, res: null, apagar: null, consent: null, verAta: null, transcricao: null }); render(); }
  });
  document.addEventListener("click", (ev) => { if (S.cidMenu && !ev.target.closest(".cid-campo")) { S.cidMenu = false; render(); } });
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || b.tagName === "SELECT" || b.tagName === "INPUT") return;
    const a = b.dataset.acao;
    if (a !== "menu" && S.menu) { S.menu = false; }
    switch (a) {
      case "menu": S.menu = !S.menu; render(); break;
      case "sair": await sb.auth.signOut(); break;
      case "voltar": voltarTela(); break;
      case "fc-filtro": {
        const v = b.dataset.v; S.lg.histFiltro = { f: b.dataset.ficha, v };
        const sec = b.closest(".fc-hist");
        sec.querySelectorAll(".fc-filtro").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        sec.querySelectorAll(".fc-reg").forEach((li) => { li.hidden = v !== "todas" && li.dataset.cat !== v; });
        break;
      }
      case "atualizar": S.menu = false; atualizarDados(); render(); break;
      case "ir": if (b.closest("header")) fecharGavetas(); S.voltarAtivo = !b.closest("header"); S.view = b.dataset.view; if (S.view === "concorrencia") { S.cc.abertura = true; Abertura.abrir(); } S.sel = null; S.selRow = null; S.show = 60; render(); if (b.dataset.view === "regiao") localizarPendentes(S.uf); break;
      case "fechar-msg": S.msg = ""; render(); break;
      case "so-novas": S.soNovas = true; render(); break;
      case "tipo": S.tipo = b.dataset.v; S.show = 60; salvarPreferencias(); render(); break;
      case "sistema": S.sistema = b.dataset.v; render(); break;
      case "alternar": S[b.dataset.k] = !S[b.dataset.k]; S.show = 60; if (b.dataset.k === "soAtivas") carregarMapeamento(); else render(); break;
      case "aba": S.aba = b.dataset.aba; render(); break;
      case "cidade": S.cidade = b.dataset.v; S.cidadeId = b.dataset.id || null; S.aba = "lista"; S.show = 60; salvarPreferencias(); carregarMapeamento(); break;
      case "limpar-cidade": S.cidade = null; S.cidadeId = null; salvarPreferencias(); carregarMapeamento(); break;
      case "cid-menu": S.cidMenu = !S.cidMenu; S.cidBusca = ""; render(); if (S.cidMenu) { cidadesIbge(S.uf).then(() => { if (S.cidMenu) { const l = $("#cid-lista"); if (l) l.innerHTML = opcoesCidadesHtml(); const t = $("#cid-todas-sub"); if (t) t.textContent = textoTodas(); } contarCidades(S.uf); }); $("#cid-busca")?.focus(); } break;
      case "cid-ordem": S.cidOrdem = b.dataset.v; app.querySelectorAll(".cid-ord").forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === S.cidOrdem)); { const l = $("#cid-lista"); if (l) { l.innerHTML = opcoesCidadesHtml(); l.scrollTop = 0; } } break;
      case "cid-todas": S.cidMenu = false; S.cidade = null; S.cidadeId = null; S.aba = "lista"; S.show = 60; salvarPreferencias(); carregarMapeamento(); break;
      case "cid-escolher": {
        // cidade grande: avisa quanto tempo leva antes de começar
        const fonte = (S.totais.get(norm(b.dataset.nome)) || {}).total || 0;
        if (b.dataset.mapeada !== "true" && fonte > 600 && !b.dataset.certeza) {
          b.dataset.certeza = "1";
          b.innerHTML = `<span><b>${esc(b.dataset.nome)}</b>: ${fmtN(fonte)} empresas, leva uns ${fmtN(Math.ceil(fonte / 30 * 8 / 60))} min. Clique de novo para mapear.</span>`;
          break;
        }
        S.cidMenu = false;
        if (b.dataset.mapeada === "true") { S.cidade = b.dataset.nome; S.cidadeId = b.dataset.id || null; S.aba = "lista"; S.show = 60; salvarPreferencias(); carregarMapeamento(); }
        else mapearCidade(b.dataset.nome);
        break;
      }
      case "mapear-estado": {
        if (!b.dataset.certeza) {
          const n = cidadesDoEstado().filter((c) => !c.mapeada && !c.semEmpresas).length;
          b.dataset.certeza = "1";
          b.innerHTML = `${ICONE.pin} Confirmar: procurar ${fmtN(n)} cidades (leva uns ${fmtN(Math.max(1, Math.ceil(n * 5 / 60)))} min; deixe esta aba aberta)`;
          break;
        }
        mapearEstado(); break;
      }
      case "parar-estado": if (S.estado) { S.estado.parar = true; render(); } break;
      case "mais": S.show += 60; render(); break;
      case "sel": selecionar(b.dataset.cnpj); break;
      case "fechar-painel": S.sel = null; S.selRow = null; render(); break;
      case "marcar": marcar(b.dataset.campo, b.dataset.status, b.dataset.campo === "Sistema" ? (S.selRow?.sistema || null) : null); break;
      case "sis-corrigir": S.sisCorrigir = S.sel; render(); break;
      case "pista-ok": if (S.selRow && pistaDe(S.selRow)) await marcar("Sistema", "confirmado", S.selRow.sistema_pista); break;
      case "sis-cancelar": S.sisCorrigir = null; render(); break;
      case "sis-salvar": {
        const v = $("#sis-certo")?.value; if (!v) { toast("Escolha o sistema."); break; }
        const r = S.selRow; S.sisCorrigir = null;
        // se a equipe disse o mesmo que o site, é confirmação; se disse outro, é correção
        await marcar("Sistema", r && r.sistema && v === r.sistema ? "confirmado" : "errado", v); break;
      }
      case "desfazer": desfazer(b.dataset.campo); break;
      case "remover": remover(); break;
      case "copiar": copiar(); break;
      case "exportar": exportar(filtrados(S.rows), S.cidade ? `${S.cidade}/${S.uf}` : ufNome(S.uf)); break;
      case "exportar-regiao": exportar(filtrados(S.reg.rows, S.reg.tipo).sort((x, y) => S.reg.dist.get(x.cnpj) - S.reg.dist.get(y.cnpj)), `Região ${S.reg.lugar?.nome || ""} ${S.reg.raio} km`); break;
      case "lugar": { const l = S.reg.lugares[+b.dataset.i]; S.reg.lugar = l; S.reg.texto = l.nome + (l.detalhe ? ", " + l.detalhe : ""); S.reg.lugares = []; S.sel = null; S.selRow = null; carregarRegiao(); break; }
      case "raio": S.reg.raio = +b.dataset.v; carregarRegiao(); break;
      case "r-tipo": S.reg.tipo = b.dataset.v; render(); break;
      case "usuario": {
        if (b.dataset.op === "recusar" && !b.dataset.certeza) { b.dataset.certeza = "1"; b.textContent = "Clique de novo para recusar"; break; }
        b.disabled = true;
        const data = await chamar("gerenciar-usuarios", { acao: b.dataset.op, id: b.dataset.id, papel: b.dataset.papel });
        if (data.erro) toast(data.erro === "rede" ? "Não foi possível agora. Tente de novo." : data.erro);
        else { toast(b.dataset.op === "aprovar" ? "Acesso liberado" : b.dataset.op === "recusar" ? "Pedido recusado" : "Pronto"); if (b.dataset.op === "aprovar" || b.dataset.op === "recusar") S.pendentes = Math.max(0, (S.pendentes || 0) - 1); }
        S.equipe = null; render(); break;
      }
      case "nova-senha": {
        const senha = Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6).toUpperCase() + "!";
        const data = await chamar("gerenciar-usuarios", { acao: "senha", id: b.dataset.id, senha });
        if (data.erro) { toast(data.erro === "rede" ? "Não foi possível agora. Tente de novo." : data.erro); break; }
        b.outerHTML = `<span class="selo s-ident" style="font-size:12px">Senha nova: <b class="num" style="user-select:all">${esc(senha)}</b></span>`;
        break;
      }
      default: break;
    }
  });
  app.addEventListener("change", (ev) => {
    if (ev.target.id === "f-uf") { S.uf = ev.target.value; S.cidade = null; S.cidadeId = null; S.cidMenu = false; S.sel = null; S.selRow = null; salvarPreferencias(); carregarMapeamento().then(() => { localizarPendentes(S.uf); identificarSistemas(S.uf); }); }
  });
  app.addEventListener("input", (ev) => {
    if (ev.target.id === "cid-busca") { S.cidBusca = ev.target.value; const l = $("#cid-lista"); if (l) l.innerHTML = opcoesCidadesHtml(); return; }
    if (ev.target.id === "r-local") { S.reg.texto = ev.target.value; clearTimeout(buscaT); buscaT = setTimeout(() => buscarLugar(S.reg.texto), 450); }
  });
  app.addEventListener("keydown", (ev) => {
    if (ev.target.id === "r-local" && ev.key === "Enter") { ev.preventDefault(); if (S.reg.lugares[0]) app.querySelector('[data-acao="lugar"][data-i="0"]').click(); else buscarLugar(S.reg.texto); }
    if (ev.key === "Escape" && S.cidMenu) { S.cidMenu = false; render(); $(".cid-botao")?.focus(); return; }
    if (ev.target.id === "cid-busca" && ev.key === "Enter") { ev.preventDefault(); $("#cid-lista .cid-op")?.click(); return; }

  });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target;
    if (f.dataset.acao === "mapear-form") { ev.preventDefault(); mapearCidade($("#f-mapear").value); }
    if (f.dataset.acao === "criar-usuario") {
      ev.preventDefault();
      const btn = f.querySelector("button"); btn.disabled = true;
      const data = await chamar("gerenciar-usuarios", { acao: "criar", nome: $("#u-nome").value, email: $("#u-email").value, senha: $("#u-senha").value, papel: $("#u-papel").value, funcao: $("#u-funcao").value });
      if (data.erro) { toast(data.erro === "rede" ? "Não foi possível agora. Tente de novo." : data.erro); btn.disabled = false; return; }
      toast("Pessoa adicionada. Passe o e-mail e a senha inicial para ela."); S.equipe = null; render();
    }
  });

  /* ------------------------------------------------- Início do vendedor */
  // Quem é Vendedor abre o sistema nas demonstrações: as que a SDR agendou (via agenda_vendedor, só o necessário
  // para apresentar), a semana, a concorrência e as oportunidades para retomar.
  const ehVendedor = () => S.perfil?.funcao === "vendedor";
  const ehGestor = () => S.perfil?.funcao === "gestor" && S.perfil?.papel !== "admin";
  S.vend = { demos: null, carregando: false, erro: false, em: 0, res: null, salvando: false };
  async function carregarVendedor(silencioso) {
    const V = S.vend; if (V.carregando) return; V.carregando = true; V.erro = false;
    try { const { data, error } = await sb.rpc("agenda_vendedor"); if (error) throw error; V.demos = (data || []).map((d) => ({ ...d, dia: d.demo_em ? localSP(d.demo_em).slice(0, 10) : "", hora: d.demo_em ? localSP(d.demo_em).slice(11, 16) : "" })); V.em = Date.now(); }
    catch (e) { console.error(e); V.erro = true; if (!silencioso) toast("Não deu para carregar as demonstrações."); }
    finally { V.carregando = false; if (["inicio", "agenda", "relatorios"].includes(S.view)) renderDados(); }
  }
  const normSis = (s) => String(s || "").toLowerCase().replace(/group software|\(|\)/g, " ").replace(/condom[ií]nio21/, "cond21").trim().split(/\s+/)[0] || "";
  function telaInicioVendedor() {
    const V = S.vend, hj = hojeISO();
    if (!V.demos && !V.carregando && !V.erro) carregarVendedor(true); else if (V.demos && !V.carregando && Date.now() - V.em > 60000) carregarVendedor(true);
    if (!S.op.lista && !S.op.carregando && !S.op.erro) carregarOportunidades(true);
    if (!S.cc.carregado && !S.cc.carregando) carregarConcorrencia();
    if (!S.ag.carregado) carregarAgenda();
    const h = +localSP(new Date().toISOString()).slice(11, 13), saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    const nome = (S.perfil?.nome || "").split(/\s+/)[0];
    if (!V.demos) return `<div class="vn pedaco" data-pedaco="vend"><section class="vn-hero"><span class="agn-oi">${ICONE_SOL} ${saud}, ${esc(nome)}!</span><p class="agn-foco">${V.erro ? 'Não deu para carregar. <button type="button" class="mini" data-acao="vn-recarregar">Tentar de novo</button>' : "Carregando suas demonstrações…"}</p></section></div>`;
    const futuras = V.demos.filter((d) => d.status === "agendada" && d.dia >= hj).sort((a, b) => (a.demo_em < b.demo_em ? -1 : 1));
    const hojeD = futuras.filter((d) => d.dia === hj), depois = futuras.filter((d) => d.dia > hj).slice(0, 8);
    const pendentes = V.demos.filter((d) => d.status === "agendada" && d.dia && d.dia < hj);
    const ops = S.op.lista ? opItens() : [], retomar = ops.filter(opVence);
    const opsHoje = ops.filter((o) => o.aba === "depois" && o.retomar_em === hj).length;
    const brechas = S.cc.carregado ? S.cc.eventos.filter(brechaAtiva) : [], movs = S.cc.carregado ? S.cc.eventos.filter((e) => e.categoria !== "brecha").slice(0, 3) : [];
    const pl = (n, um, v) => `${fmtN(n)} ${n === 1 ? um : v}`;
    const partes = [hojeD.length ? `<span class="roxo">${pl(hojeD.length, "demonstração", "demonstrações")}</span>` : "", retomar.length ? `<span class="agn-azul">${pl(retomar.length, "retomada", "retomadas")}</span>` : ""].filter(Boolean);
    const frase = partes.length ? `Hoje você tem ${partes.join(" e ")}.` : "Hoje você não tem demonstrações marcadas.";
    const prox = hojeD.find((d) => new Date(d.demo_em) > new Date(Date.now() - 60 * 60e3)) || depois[0];
    const sub = [prox ? `Próxima: ${prox.dia === hj ? "hoje" : ddmm(prox.dia)} às ${prox.hora}, ${esc(prox.nome)}` : "", brechas.length ? pl(brechas.length, "alerta da concorrência", "alertas da concorrência") : "", pendentes.length ? `${pl(pendentes.length, "demo sem resultado", "demos sem resultado")}` : ""].filter(Boolean).join(" · ");
    const hero = `<section class="vn-hero"><div><span class="agn-oi">${ICONE_SOL} ${saud}, ${esc(nome)}!</span><p class="agn-foco">${frase}</p>${sub ? `<span class="agn-sub">${sub}</span>` : ""}</div>
      <div class="linha-flex">${prox ? `<a class="btn vn-bt-roxo" href="#vn-demo-${prox.demo_id}">Ver a próxima demo</a>` : ""}<button type="button" class="btn btn-sec" data-acao="ir" data-view="agenda">Minha agenda</button></div></section>`;
    const tels = (d) => { const n = nacional(d.whatsapp || "") || nacional(String(d.numero_responsavel || "").split(/[\/,;]/)[0]) || nacional(String(d.telefones || "").split(/[\/,;]/)[0]); return n; };
    const falta = (d) => { const ms = new Date(d.demo_em) - Date.now(); if (ms < -30 * 60e3) return "Já passou"; if (ms < 0) return "Agora"; const m = Math.round(ms / 60e3); return m < 60 ? `Daqui a ${m} min` : m < 24 * 60 ? `Daqui a ${Math.round(m / 60)} h` : ""; };
    const cartaoDemo = (d) => { const w = tels(d);
      return `<article class="vn-demo" id="vn-demo-${d.demo_id}"><div class="vn-demo-t"><span>Demonstração ${d.formato === "presencial" ? "presencial" : "virtual"}</span>${falta(d) ? `<span class="vn-pill">${falta(d)}</span>` : ""}</div>
        <div class="vn-demo-h"><b class="num">${d.hora}</b><span>${esc(d.nome)}</span></div>
        <dl><dt>Sistema</dt><dd>${esc(d.sistema || "—")}</dd><dt>Tamanho</dt><dd>${d.qtd_condominios ? `${fmtN(d.qtd_condominios)} condomínios${d.qtd_unidades ? ` · ${fmtN(d.qtd_unidades)} unidades` : ""}` : "—"}</dd><dt>Responsável</dt><dd>${esc(d.responsavel || "—")}${w ? ` · ${esc(fmtTel(w))}` : ""}</dd><dt>Cidade</dt><dd>${esc([d.cidade, d.uf].filter(Boolean).join(" - ") || "—")}</dd></dl>
        <span class="vn-por">Agendada${d.agendada_por ? ` pela ${esc(d.agendada_por)}` : ""}${d.agendada_em ? ` em ${ddmm(localSP(d.agendada_em).slice(0, 10))}` : ""}${d.nota ? ` · "${esc(d.nota.length > 140 ? d.nota.slice(0, 140) + "…" : d.nota)}"` : ""}</span>
        <div class="vn-demo-ac"><button type="button" data-acao="vn-resultado" data-id="${d.demo_id}">Registrar resultado</button>${w ? `<a href="https://wa.me/55${w}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${d.email ? `<a href="mailto:${esc(d.email)}">E-mail</a>` : ""}</div></article>`; };
    const linhaProx = (d) => `<div class="vn-pl"><span class="vn-pl-h num">${d.hora}</span><span class="vn-pl-t"><b>${esc(d.nome)}</b><small>${esc([d.sistema, d.qtd_condominios ? `${fmtN(d.qtd_condominios)} condomínios` : "", [d.cidade, d.uf].filter(Boolean).join(" - ")].filter(Boolean).join(" · "))}</small></span><span class="selo ${d.formato === "presencial" ? "s-ident" : "s-roxo"}">${d.formato === "presencial" ? "Presencial" : "Virtual"}</span></div>`;
    let proxHtml = "", diaAnt = "";
    for (const d of depois) { if (d.dia !== diaAnt) { diaAnt = d.dia; const dd = d.dia === somaDias(hj, 1) ? "Amanhã" : DIAS[isoData(d.dia).getUTCDay()]; proxHtml += `<div class="vn-dia-t">${dd[0].toUpperCase() + dd.slice(1)} · ${ddmm(d.dia)}</div>`; } proxHtml += linhaProx(d); }
    const pend = pendentes.length ? `<div class="vn-pend"><b>Sem resultado registrado</b>${pendentes.slice(0, 5).map((d) => `<div class="vn-pl"><span class="vn-pl-h num">${ddmm(d.dia)}</span><span class="vn-pl-t"><b>${esc(d.nome)}</b><small>Demo às ${d.hora}</small></span><button type="button" class="mini" data-acao="vn-resultado" data-id="${d.demo_id}">Registrar</button></div>`).join("")}</div>` : "";
    const secDemos = `<section class="cartao vn-cartao"><h2>Suas demonstrações de hoje</h2><p class="vn-leg">Agendadas pela SDR. Tudo o que você precisa saber antes de entrar.</p>
      ${hojeD.length ? `<div class="vn-demos">${hojeD.map(cartaoDemo).join("")}</div>` : `<p class="agn-vazio">Nenhuma demonstração hoje.</p>`}
      ${pend}${depois.length ? `<div class="vn-prox">${proxHtml}</div>` : ""}</section>`;
    // semana: demos + retomadas das oportunidades + retornos dele
    const seg = segundaDe(hj), dias = [0, 1, 2, 3, 4].map((n) => somaDias(seg, n));
    const evs = new Map(dias.map((d) => [d, []]));
    for (const d of V.demos) if (evs.has(d.dia) && d.status !== "reagendada") evs.get(d.dia).push({ h: d.hora, t: d.nome, s: d.status === "realizada" ? "Demo · feita" : d.status === "nao_realizada" ? "Demo · não aconteceu" : "Demonstração", c: "agn-ev-demo" });
    for (const o of ops) if (o.aba === "depois" && evs.has(o.retomar_em)) evs.get(o.retomar_em).push({ h: "", t: o.nome, s: "Retomar oportunidade", c: "" });
    if (S.ag.carregado) for (const i of itensAgenda()) if (i.tipo === "retorno" && evs.has(i.dia)) evs.get(i.dia).push({ h: i.hora, t: i.f.nome, s: i.f.retorno_nota || "Retorno", c: "", id: i.f.id });
    const semana = `<section class="cartao vn-cartao"><div class="vn-cab"><div><h2>Sua semana</h2><p class="vn-leg">Demonstrações e retornos, de segunda a sexta</p></div><button type="button" class="agn-link" data-acao="ir" data-view="agenda">Abrir a agenda →</button></div>
      <div class="vn-semana">${dias.map((d) => `<div class="vn-sd ${d === hj ? "vn-hoje" : ""}"><span class="vn-sd-t">${DIAS[isoData(d).getUTCDay()].slice(0, 3)} ${+d.slice(8)}${d === hj ? " · hoje" : ""}</span>${(evs.get(d) || []).sort((a, b) => (a.h || "99") < (b.h || "99") ? -1 : 1).map((e) => `<div class="agn-ev ${e.c}"><span class="agn-ev-l1">${e.h ? `<b class="num">${e.h}</b> ` : ""}${esc(e.t)}</span><span class="agn-ev-l2">${esc(e.s)}</span></div>`).join("") || '<span class="t12 fraco">—</span>'}</div>`).join("")}</div></section>`;
    // concorrência: brecha ativa e quantas que já viram a demo usam aquele sistema
    const alerta = (e) => { const viu = ops.filter((o) => o.aba !== "fechou" && normSis(o.sistema) && normSis(o.sistema) === normSis(e.sistema)).length;
      return `<div class="vn-alerta"><span class="vn-alerta-s"><i></i>Brecha · ${esc(e.sistema)} · ${ddmm(localSP(e.inicio).slice(0, 10))}</span><b>${esc(e.titulo)}</b>${viu ? `<p><b>${pl(viu, "administradora", "administradoras")}</b> que já viram a nossa demo ${viu === 1 ? "usa" : "usam"} ${esc(e.sistema)}. Boa hora para ligar.</p><button type="button" class="btn vn-bt-verm" data-acao="vn-ops-sis" data-sis="${esc(e.sistema)}">Ver ${viu === 1 ? "ela" : `as ${viu}`} e ligar</button>` : ""}</div>`; };
    const conc = `<section class="cartao vn-cartao"><div class="vn-cab"><h2>Concorrência agora</h2><button type="button" class="agn-link" data-acao="ir" data-view="concorrencia">Ver tudo →</button></div>
      ${!S.cc.carregado ? '<p class="agn-vazio">Carregando…</p>' : brechas.length ? brechas.slice(0, 2).map(alerta).join("") : '<p class="agn-vazio">Nenhuma brecha aberta agora.</p>'}
      ${movs.length ? `<div class="vn-movs">${movs.map((e) => `<div>${esc(e.titulo)}<small>${esc(e.sistema)} · ${ddmm(localSP(e.inicio).slice(0, 10))}</small></div>`).join("")}</div>` : ""}</section>`;
    const ret = `<section class="cartao vn-cartao"><div class="vn-cab"><h2>Retomar hoje</h2><button type="button" class="agn-link" data-acao="ir" data-view="oportunidades">Oportunidades →</button></div><p class="vn-leg">Quem já viu a demo e pediu para voltar a falar</p>
      ${retomar.length ? retomar.slice(0, 6).map((o) => `<button type="button" class="vn-rt" data-acao="vn-op" data-id="${o.ficha_id}"><span><b>${esc(o.nome)}</b><small>${esc(o.ultimo?.texto ? (o.ultimo.texto.length > 70 ? o.ultimo.texto.slice(0, 70) + "…" : o.ultimo.texto) : o.sistema || "")}</small></span><span class="selo ${o.retomar_em < hj ? "s-errado" : "s-nao"}">${o.retomar_em < hj ? "Atrasado" : "Hoje"}</span></button>`).join("") : '<p class="agn-vazio">Ninguém para retomar hoje.</p>'}</section>`;
    const mes = hj.slice(0, 8) + "01", eu = nome.toLowerCase();
    const feitasMes = V.demos.filter((d) => d.status === "realizada" && d.realizada_em >= mes && String(d.apresentador || "").toLowerCase() === eu).length;
    const nums = `<section class="cartao vn-cartao"><h2>Seu mês</h2><p class="vn-leg">${MESES[+hj.slice(5, 7) - 1][0].toUpperCase() + MESES[+hj.slice(5, 7) - 1].slice(1)}, até hoje</p><div class="vn-nums"><div><b class="num">${fmtN(feitasMes)}</b><span>demos feitas</span></div><div><b class="num">${fmtN(ops.filter((o) => o.aba === "negociando").length)}</b><span>em negociação</span></div><div><b class="num">${fmtN(ops.filter((o) => o.contrato && o.contrato >= mes).length)}</b><span>contratos</span></div></div></section>`;
    const d = V.res ? V.demos.find((x) => x.demo_id === V.res) : null;
    return `<div class="vn pedaco" data-pedaco="vend">${hero}<div class="vn-duas"><div class="vn-col">${secDemos}${semana}</div><div class="vn-col">${conc}${ret}${nums}</div></div></div>` + (d ? gaveta(painelResultadoDemo(d), "vn-fechar") : "");
  }
  function painelResultadoDemo(d) {
    const V = S.vend, como = V.como || "realizada";
    return `<aside class="cartao painel vn-res" aria-label="Resultado da demonstração"><button type="button" class="mini fechar-painel" data-acao="vn-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${esc(d.nome)}</h2><span class="t13 fraco">Demonstração ${d.dia ? `de ${ddmmaaaa(d.dia)} às ${d.hora}` : ""}</span></div>
      <form class="op-form" data-acao="vn-salvar" data-id="${d.demo_id}"><div class="pilha" style="gap:6px"><span class="rotulo">Como foi?</span><div class="linha-flex op-como">${[["realizada", "Aconteceu"], ["reagendada", "Reagendar"], ["nao_realizada", "Não aconteceu"]].map(([k, l]) => `<label class="op-chip ${k === "nao_realizada" ? "op-chip-negou" : k === "reagendada" ? "op-chip-depois" : "op-chip-fechou"}"><input type="radio" name="como" value="${k}" ${como === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></div>
        ${como === "reagendada" ? `<div class="campo" style="max-width:260px"><label for="vn-nova">Nova data e hora</label><input id="vn-nova" name="nova" type="datetime-local" class="input" required></div>` : ""}
        ${como === "realizada" ? `<textarea name="texto" class="input op-texto" rows="3" maxlength="2000" placeholder="Como foi? O que ficou combinado?"></textarea><p class="t12 fraco" style="margin:0">Entra nos relatórios da SDR como demo realizada por você, e a administradora vai para Oportunidades.</p>` : ""}
        <div><button type="submit" class="btn btn-primario" ${V.salvando ? "disabled" : ""}>${V.salvando ? "Salvando…" : "Salvar"}</button></div></form></aside>`;
  }
  app.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("vn-")) return;
    const V = S.vend;
    switch (b.dataset.acao) {
      case "vn-recarregar": carregarVendedor(); break;
      case "vn-resultado": V.res = +b.dataset.id; V.como = "realizada"; render(); break;
      case "vn-fechar": V.res = null; render(); break;
      case "vn-op": { S.op.aba = "depois"; S.op.sel = b.dataset.id; const o = opItens().find((x) => x.ficha_id === b.dataset.id); S.op.como = o?.situacao || "negociando"; S.voltarAtivo = true; S.view = "oportunidades"; render(); break; }
      case "vn-ops-sis": S.op.aba = "negociando"; S.op.busca = b.dataset.sis.split(/\s+/)[0]; S.voltarAtivo = true; S.view = "oportunidades"; render(); break;
    }
  });
  app.addEventListener("change", (ev) => { const t = ev.target; if (t.name === "como" && t.closest('[data-acao="vn-salvar"]')) { S.vend.como = t.value; render(); } });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target; if (f.dataset.acao !== "vn-salvar") return; ev.preventDefault();
    const V = S.vend; if (V.salvando) return;
    const fd = new FormData(f), como = String(fd.get("como") || "realizada"), nova = String(fd.get("nova") || "");
    if (como === "reagendada" && (!nova || new Date(nova + ":00-03:00") <= new Date())) { toast("Escolha uma data e hora que ainda vão chegar."); return; }
    V.salvando = true; render();
    const { error } = await sb.rpc("resultado_demo", { p_demo: +f.dataset.id, p_resultado: como, p_texto: String(fd.get("texto") || "") || null, p_nova: como === "reagendada" ? nova + ":00-03:00" : null });
    V.salvando = false;
    if (error) { console.error(error); toast("Não foi possível salvar. Tente de novo."); render(); return; }
    toast(como === "realizada" ? "Demo registrada como realizada." : como === "reagendada" ? "Demo reagendada." : "Marcada como não aconteceu.");
    V.res = null; S.op.em = 0; if (S.ind) S.ind.em = 0; await carregarVendedor(true); carregarOportunidades(true);
  });

  /* ------------------------------------------------- Pós-vendas: carteira, visitas e Início */
  // Quem é Pós-vendas cuida dos clientes (Funil de Acompanhamento): visitas presenciais, ligações de acompanhamento,
  // como o cliente está (satisfeito, em acompanhamento, insatisfeito) e venda de produtos adicionais.
  const ehPos = () => S.perfil?.funcao === "pos_vendas";
  S.pv = { clientes: null, visitas: [], adicionais: [], produtos: [], pessoas: [], carregando: false, erro: false, em: 0, aba: "todos", busca: "", sel: null, vis: null, como: "feita", salvando: false };
  const PV_SIT = [["Contato", "Para contatar", "s-neutro"], ["Acompanhamento", "Em acompanhamento", "s-ident"], ["Satisfeito", "Satisfeito", "s-conf"], ["Insatisfeito", "Insatisfeito", "s-errado"]];
  const PV_SIT_NOME = Object.fromEntries(PV_SIT.map(([k, l]) => [k, l])), PV_SIT_COR = Object.fromEntries(PV_SIT.map(([k, , c]) => [k, c]));
  const PV_ADICIONAIS = ["Boleto por Whatsapp", "Comprovantes", "Aplicativo administradora", "Integração Bancária", "Checkpay", "Condoconta", "Bureau", "Directbank"];
  async function carregarPos(silencioso) {
    const P = S.pv; if (P.carregando) return; P.carregando = true; P.erro = false;
    try {
      const desde = new Date(Date.now() - 120 * 864e5).toISOString();
      const [c, v, a, p, pe] = await Promise.all([
        sb.rpc("carteira_clientes"), sb.from("visitas").select("*").or(`status.eq.agendada,quando.gte.${desde}`).order("quando").limit(3000),
        sb.rpc("funil_adicionais"), sb.from("produtos").select("id,nome").eq("ativo", true).order("nome"), sb.from("perfis").select("id,nome").eq("aprovado", true),
      ]);
      for (const r of [c, v, a, p, pe]) if (r.error) throw r.error;
      P.clientes = c.data || []; P.visitas = (v.data || []).map((x) => ({ ...x, dia: localSP(x.quando).slice(0, 10), hora: localSP(x.quando).slice(11, 16) }));
      P.adicionais = a.data || []; P.produtos = p.data || []; P.pessoas = pe.data || []; P.em = Date.now();
    } catch (e) { console.error(e); P.erro = true; if (!silencioso) toast("Não deu para carregar os clientes."); }
    finally { P.carregando = false; if (["inicio", "clientes", "agenda"].includes(S.view)) renderDados(); }
  }
  const pvCliente = (id) => (S.pv.clientes || []).find((c) => c.ficha_id === id);
  const pvTel = (c) => nacional(c.whatsapp || "") || nacional(String(c.numero_responsavel || "").split(/[\/,;]/)[0]) || nacional(String(c.telefones || "").split(/[\/,;]/)[0]);
  const pvMapa = (c) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.endereco, c.cidade, c.uf].filter(Boolean).join(", ") || c.nome)}`;
  const pvSemContato = (c) => (c.ultimo_contato ? opDias(c.ultimo_contato) : 999);
  function pvAtencao() {
    const futuras = new Set(S.pv.visitas.filter((v) => v.status === "agendada" && v.dia >= hojeISO()).map((v) => v.ficha_id));
    return (S.pv.clientes || []).filter((c) => !futuras.has(c.ficha_id) && (c.situacao === "Insatisfeito" || pvSemContato(c) > 90))
      .sort((a, b) => (a.situacao === "Insatisfeito") - (b.situacao === "Insatisfeito") || pvSemContato(a) - pvSemContato(b)).reverse();
  }
  function pvSugestao() {
    const inf = (S.pv.clientes || []).filter((c) => c.produtos.length); if (inf.length < 3) return null;
    let melhor = null; for (const p of PV_ADICIONAIS) { const n = inf.filter((c) => !c.produtos.includes(p)).length; if (!melhor || n > melhor[1]) melhor = [p, n]; }
    return melhor && melhor[1] ? melhor : null;
  }
  const pvRotuloSem = (c) => { const d = pvSemContato(c); return d >= 999 ? "Nenhum contato registrado" : d === 0 ? "Contato hoje" : `Sem contato há ${d} ${d === 1 ? "dia" : "dias"}`; };

  function telaInicioPos() {
    const P = S.pv, hj = hojeISO();
    if (!P.clientes && !P.carregando && !P.erro) carregarPos(true); else if (P.clientes && !P.carregando && Date.now() - P.em > 60000) carregarPos(true);
    const h = +localSP(new Date().toISOString()).slice(11, 13), saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite", nome = (S.perfil?.nome || "").split(/\s+/)[0];
    if (!P.clientes) return `<div class="vn pedaco" data-pedaco="pos"><section class="vn-hero"><span class="agn-oi">${ICONE_SOL} ${saud}, ${esc(nome)}!</span><p class="agn-foco">${P.erro ? 'Não deu para carregar. <button type="button" class="mini" data-acao="pv-recarregar">Tentar de novo</button>' : "Carregando seus clientes…"}</p></section></div>`;
    const minhas = P.visitas.filter((v) => v.usuario_id === S.user.id && v.status === "agendada");
    const hoje = minhas.filter((v) => v.dia === hj), visHoje = hoje.filter((v) => v.tipo === "visita"), ligHoje = hoje.filter((v) => v.tipo === "ligacao");
    const depois = minhas.filter((v) => v.dia > hj).slice(0, 8), pend = minhas.filter((v) => v.dia < hj);
    const aten = pvAtencao(), insat = aten.filter((c) => c.situacao === "Insatisfeito").length;
    const pl = (n, um, v) => `${fmtN(n)} ${n === 1 ? um : v}`;
    const partes = [visHoje.length ? `<span class="pv-verde">${pl(visHoje.length, "visita", "visitas")}</span>` : "", ligHoje.length ? `<span class="agn-azul">${pl(ligHoje.length, "cliente para ligar", "clientes para ligar")}</span>` : ""].filter(Boolean);
    const prox = hoje.find((v) => new Date(v.quando) > new Date(Date.now() - 60 * 60e3)) || depois[0];
    const proxC = prox ? pvCliente(prox.ficha_id) : null;
    const sub = [prox && proxC ? `Próxima: ${prox.dia === hj ? "hoje" : ddmm(prox.dia)} às ${prox.hora}, ${esc(proxC.nome)}` : "", insat ? pl(insat, "cliente insatisfeito precisa de atenção", "clientes insatisfeitos precisam de atenção") : "", pend.length ? pl(pend.length, "visita sem resultado", "visitas sem resultado") : ""].filter(Boolean).join(" · ");
    const hero = `<section class="vn-hero"><div><span class="agn-oi">${ICONE_SOL} ${saud}, ${esc(nome)}!</span><p class="agn-foco">${partes.length ? `Hoje você tem ${partes.join(" e ")}.` : "Hoje você não tem visitas marcadas."}</p>${sub ? `<span class="agn-sub">${sub}</span>` : ""}</div>
      <div class="linha-flex">${prox ? `<a class="btn pv-bt" href="#pv-v-${prox.id}">Ver a próxima</a>` : ""}<button type="button" class="btn btn-sec" data-acao="ir" data-view="clientes">Meus clientes</button></div></section>`;
    const falta = (v) => { const ms = new Date(v.quando) - Date.now(); if (ms < -30 * 60e3) return "Já passou"; if (ms < 0) return "Agora"; const m = Math.round(ms / 60e3); return m < 60 ? `Daqui a ${m} min` : m < 1440 ? `Daqui a ${Math.round(m / 60)} h` : ""; };
    const cartao = (v) => { const c = pvCliente(v.ficha_id) || { nome: "Cliente", produtos: [] }, w = pvTel(c), faltam = PV_ADICIONAIS.filter((p) => c.produtos.length && !c.produtos.includes(p)).slice(0, 2);
      return `<article class="pv-vis ${v.tipo === "ligacao" ? "pv-vis-lig" : ""}" id="pv-v-${v.id}"><div class="vn-demo-t"><span>${v.tipo === "visita" ? "Visita presencial" : "Ligação de acompanhamento"}</span>${falta(v) ? `<span class="vn-pill">${falta(v)}</span>` : ""}</div>
        <div class="vn-demo-h"><b class="num">${v.hora}</b><span>${esc(c.nome)}</span></div>
        <dl>${v.tipo === "visita" ? `<dt>Endereço</dt><dd>${esc([c.endereco, [c.cidade, c.uf].filter(Boolean).join(" - ")].filter(Boolean).join(" · ") || "—")}</dd>` : ""}<dt>Contato</dt><dd>${esc(c.responsavel || "—")}${w ? ` · ${esc(fmtTel(w))}` : ""}</dd><dt>Cliente</dt><dd>${c.cliente_desde ? `desde ${MESES[+c.cliente_desde.slice(5, 7) - 1].slice(0, 3)}/${c.cliente_desde.slice(0, 4)}` : "—"}${c.qtd_condominios ? ` · ${fmtN(c.qtd_condominios)} condomínios` : ""} · ${esc(PV_SIT_NOME[c.situacao] || "")}</dd></dl>
        <div class="pv-chips">${c.produtos.length ? c.produtos.map((p) => `<span>${esc(p)}</span>`).join("") : '<span class="pv-chip-vazio">Produtos não marcados</span>'}</div>
        ${v.objetivo ? `<div class="pv-oferta"><b>Objetivo</b>${esc(v.objetivo)}</div>` : faltam.length ? `<div class="pv-oferta"><b>Dá para oferecer</b>${esc(faltam.join(" e "))} (ainda não tem)</div>` : ""}
        <div class="vn-demo-ac"><button type="button" data-acao="pv-registrar" data-id="${v.id}">Registrar ${v.tipo === "visita" ? "visita" : "ligação"}</button>${v.tipo === "visita" ? `<a href="${esc(pvMapa(c))}" target="_blank" rel="noopener">Como chegar</a>` : ""}${w ? `<a href="https://wa.me/55${w}" target="_blank" rel="noopener">WhatsApp</a>` : ""}</div></article>`; };
    const linha = (v) => { const c = pvCliente(v.ficha_id) || { nome: "Cliente" }; return `<div class="vn-pl"><span class="vn-pl-h pv-h num">${v.hora}</span><span class="vn-pl-t"><b>${esc(c.nome)}</b><small>${esc(v.objetivo || [c.cidade, c.uf].filter(Boolean).join(" - "))}</small></span><span class="selo ${v.tipo === "visita" ? "pv-selo" : "s-ident"}">${v.tipo === "visita" ? "Visita" : "Ligação"}</span></div>`; };
    let proxHtml = "", ant = ""; for (const v of depois) { if (v.dia !== ant) { ant = v.dia; const dd = v.dia === somaDias(hj, 1) ? "Amanhã" : DIAS[isoData(v.dia).getUTCDay()]; proxHtml += `<div class="vn-dia-t">${dd[0].toUpperCase() + dd.slice(1)} · ${ddmm(v.dia)}</div>`; } proxHtml += linha(v); }
    const pendHtml = pend.length ? `<div class="vn-pend"><b>Sem resultado registrado</b>${pend.slice(0, 5).map((v) => `<div class="vn-pl"><span class="vn-pl-h num">${ddmm(v.dia)}</span><span class="vn-pl-t"><b>${esc(pvCliente(v.ficha_id)?.nome || "Cliente")}</b><small>${v.tipo === "visita" ? "Visita" : "Ligação"} às ${v.hora}</small></span><button type="button" class="mini" data-acao="pv-registrar" data-id="${v.id}">Registrar</button></div>`).join("")}</div>` : "";
    const secHoje = `<section class="cartao vn-cartao"><h2>Suas visitas de hoje</h2><p class="vn-leg">Tudo sobre o cliente antes de chegar: o que ele já tem e o que dá para oferecer.</p>
      ${hoje.length ? `<div class="vn-demos">${hoje.map(cartao).join("")}</div>` : `<p class="agn-vazio">Nada marcado para hoje. Marque visitas e ligações em <button type="button" class="agn-link" data-acao="ir" data-view="clientes">Meus clientes</button>.</p>`}
      ${pendHtml}${depois.length ? `<div class="vn-prox">${proxHtml}</div>` : ""}</section>`;
    const seg = segundaDe(hj), dias = [0, 1, 2, 3, 4].map((n) => somaDias(seg, n));
    const semana = `<section class="cartao vn-cartao"><div class="vn-cab"><div><h2>Sua semana</h2><p class="vn-leg">Visitas e ligações de acompanhamento, de segunda a sexta</p></div></div>
      <div class="vn-semana">${dias.map((d) => `<div class="vn-sd ${d === hj ? "vn-hoje" : ""}"><span class="vn-sd-t">${DIAS[isoData(d).getUTCDay()].slice(0, 3)} ${+d.slice(8)}${d === hj ? " · hoje" : ""}</span>${P.visitas.filter((v) => v.usuario_id === S.user.id && v.dia === d && v.status !== "cancelada").map((v) => `<button type="button" class="agn-ev ${v.tipo === "visita" ? "pv-ev" : ""}" data-acao="pv-registrar" data-id="${v.id}"><span class="agn-ev-l1"><b class="num">${v.hora}</b> ${esc(pvCliente(v.ficha_id)?.nome || "Cliente")}</span><span class="agn-ev-l2">${v.tipo === "visita" ? "Visita" : "Ligação"}${v.status === "feita" ? " · feita" : ""}</span></button>`).join("") || '<span class="t12 fraco">—</span>'}</div>`).join("")}</div>
      <div class="pv-leg"><span><i class="pv-leg-v"></i>Visita</span><span><i></i>Ligação de acompanhamento</span></div></section>`;
    const atenHtml = `<section class="cartao vn-cartao"><div class="vn-cab"><h2>Clientes que precisam de atenção</h2></div><p class="vn-leg">Insatisfeitos ou há mais de 90 dias sem contato</p>
      ${aten.length ? aten.slice(0, 6).map((c) => `<button type="button" class="vn-rt" data-acao="pv-cliente" data-id="${c.ficha_id}"><span><b>${esc(c.nome)}</b><small>${esc(pvRotuloSem(c))}</small></span><span class="selo ${c.situacao === "Insatisfeito" ? "s-errado" : "s-nao"}">${c.situacao === "Insatisfeito" ? "Insatisfeito" : pvSemContato(c) >= 999 ? "Sem contato" : `${pvSemContato(c)} dias`}</span></button>`).join("") + (aten.length > 6 ? `<button type="button" class="agn-link" data-acao="pv-ver-atencao">Ver todos os ${aten.length}</button>` : "") : '<p class="agn-vazio">Todos os clientes estão em dia.</p>'}</section>`;
    const mx = Math.max(1, ...P.adicionais.map((a) => +a.n)), sug = pvSugestao();
    const adic = `<section class="cartao vn-cartao"><div class="vn-cab"><h2>Produtos adicionais</h2><button type="button" class="agn-link" data-acao="ir" data-view="vendas">Ver funil →</button></div><p class="vn-leg">Vendas para quem já é cliente</p>
      <div class="pv-funil">${P.adicionais.filter((a) => a.etapa !== "Sem interesse").map((a) => `<div><span>${esc(a.etapa.replace(" Serviços Adicionais", ""))}<i><b style="width:${(a.n / mx) * 100}%"></b></i></span><b class="num">${fmtN(a.n)}</b></div>`).join("")}</div>
      ${sug ? `<div class="pv-sug"><b>Ideia para vender:</b> ${pl(sug[1], "cliente ainda não tem", "clientes ainda não têm")} ${esc(sug[0])}.</div>` : `<div class="pv-sug">Marque os produtos de cada cliente em <b>Meus clientes</b> para ver sugestões de venda.</div>`}</section>`;
    const cnt = (k) => P.clientes.filter((c) => c.situacao === k).length;
    const cart = `<section class="cartao vn-cartao"><h2>Sua carteira</h2><p class="vn-leg">${pl(P.clientes.length, "cliente", "clientes")} no acompanhamento</p><div class="pv-cart"><div class="pv-ok"><b class="num">${cnt("Satisfeito")}</b><span>satisfeitos</span></div><div><b class="num">${cnt("Acompanhamento")}</b><span>em acompanhamento</span></div><div class="pv-ruim"><b class="num">${cnt("Insatisfeito")}</b><span>insatisfeitos</span></div><div><b class="num">${cnt("Contato")}</b><span>para contatar</span></div></div></section>`;
    return `<div class="vn pedaco" data-pedaco="pos">${hero}<div class="vn-duas"><div class="vn-col">${secHoje}${semana}</div><div class="vn-col">${atenHtml}${adic}${cart}</div></div></div>` + pvGavetas();
  }
  function pvGavetas() { const P = S.pv; const v = P.vis ? P.visitas.find((x) => x.id === P.vis) : null; const c = P.sel ? pvCliente(P.sel) : null; return v ? gaveta(painelVisita(v), "pv-fechar") : c ? gaveta(painelCliente(c), "pv-fechar") : ""; }

  function telaClientes() {
    const P = S.pv;
    if (!P.clientes && !P.carregando && !P.erro) carregarPos(true); else if (P.clientes && !P.carregando && Date.now() - P.em > 60000) carregarPos(true);
    const cab = `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Clientes</h1><p class="fraco" style="margin:0">A carteira do pós-vendas. Marque visitas e ligações, anote como o cliente está e o que ele já usa.</p></div></div>`;
    if (!P.clientes) return cab + `<div class="cartao vazio">${P.erro ? 'Não deu para carregar. <button type="button" class="mini" data-acao="pv-recarregar">Tentar de novo</button>' : "Carregando…"}</div>`;
    const aten = new Set(pvAtencao().map((c) => c.ficha_id)), q = P.busca.trim().toLowerCase();
    const abas = [["todos", "Todos"], ["atencao", "Precisam de atenção"], ...PV_SIT.map(([k, l]) => [k, l])];
    const conta = (k) => k === "todos" ? P.clientes.length : k === "atencao" ? aten.size : P.clientes.filter((c) => c.situacao === k).length;
    const lista = P.clientes.filter((c) => (P.aba === "todos" || (P.aba === "atencao" ? aten.has(c.ficha_id) : c.situacao === P.aba)) && (!q || `${c.nome} ${c.cidade || ""} ${c.responsavel || ""}`.toLowerCase().includes(q))).sort((a, b) => pvSemContato(b) - pvSemContato(a));
    const prox = new Map(); for (const v of P.visitas) if (v.status === "agendada" && v.dia >= hojeISO() && !prox.has(v.ficha_id)) prox.set(v.ficha_id, v);
    const barra = `<section class="cartao op-barra"><div class="abas" role="tablist">${abas.map(([k, l]) => `<button type="button" role="tab" class="aba" data-acao="pv-aba" data-v="${k}" aria-selected="${P.aba === k}">${l} <span class="op-n">${conta(k)}</span></button>`).join("")}</div>
      <input type="search" id="pv-busca" class="input op-busca" placeholder="Procurar cliente, cidade ou responsável" value="${esc(P.busca)}" aria-label="Procurar"></section>`;
    const linhas = lista.map((c) => { const v = prox.get(c.ficha_id); return `<button type="button" class="op-linha pv-linha" data-acao="pv-cliente" data-id="${c.ficha_id}">
      <span class="op-nome"><b>${esc(c.nome)}</b><span class="t12 fraco">${esc([c.cidade, c.uf].filter(Boolean).join(" - "))}${c.qtd_condominios ? ` · ${fmtN(c.qtd_condominios)} condomínios` : ""}</span></span>
      <span class="t12 fraco">${c.produtos.length ? esc(c.produtos.slice(0, 2).join(", ")) + (c.produtos.length > 2 ? ` +${c.produtos.length - 2}` : "") : "Produtos não marcados"}</span>
      <span class="t13 ${pvSemContato(c) > 90 ? "pv-atr" : ""}">${v ? `${v.tipo === "visita" ? "Visita" : "Ligação"} ${ddmm(v.dia)} ${v.hora}` : esc(pvRotuloSem(c))}</span>
      <span class="op-extra"><span class="selo ${PV_SIT_COR[c.situacao] || "s-neutro"}">${esc(PV_SIT_NOME[c.situacao] || c.situacao)}</span></span></button>`; }).join("");
    return cab + barra + `<section class="cartao op-lista">${linhas || '<div class="vazio">Nenhum cliente aqui.</div>'}</section>` + pvGavetas();
  }

  function painelCliente(c) {
    const P = S.pv, hj = hojeISO(), w = pvTel(c), vis = P.visitas.filter((v) => v.ficha_id === c.ficha_id).sort((a, b) => (a.quando < b.quando ? 1 : -1));
    const nomeP = (id) => (P.pessoas.find((p) => p.id === id)?.nome || "").split(/\s+/)[0];
    const tels = [...new Set(String([c.telefones, c.numero_responsavel].filter(Boolean).join(" / ")).split(/\s*[\/,;]\s*/).map((t) => t.trim()).filter(Boolean))];
    return `<aside class="cartao painel op-painel" aria-label="${esc(c.nome)}"><button type="button" class="mini fechar-painel" data-acao="pv-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${esc(c.nome)}</h2><span class="t13 fraco">${esc([c.endereco, [c.cidade, c.uf].filter(Boolean).join(" - ")].filter(Boolean).join(" · "))}</span><span class="t13 fraco">${c.cliente_desde ? `Cliente desde ${ddmmaaaa(c.cliente_desde)} · ` : ""}${esc(pvRotuloSem(c))}</span></div>
      <div class="op-contato">${c.responsavel ? `<span>Responsável: <b>${esc(c.responsavel)}</b></span>` : ""}${tels.map((t) => { const n = nacional(t); return n ? `<a href="tel:+55${n}" class="mini">${esc(fmtTel(n))}</a>` : `<span class="t13">${esc(t)}</span>`; }).join("")}${w ? `<a href="https://wa.me/55${w}" target="_blank" rel="noopener" class="mini">WhatsApp</a>` : ""}<a href="${esc(pvMapa(c))}" target="_blank" rel="noopener" class="mini">Como chegar</a></div>
      <div class="pilha" style="gap:6px"><span class="rotulo">Como está o cliente</span><div class="linha-flex">${PV_SIT.map(([k, l]) => `<button type="button" class="pv-sit ${c.situacao === k ? "pv-sit-on" : ""} pv-sit-${k}" data-acao="pv-situacao" data-v="${k}" data-id="${c.ficha_id}" ${!c.negocio_id ? "disabled" : ""}>${l}</button>`).join("")}</div></div>
      <div class="pilha" style="gap:6px"><span class="rotulo">Produtos que já usa</span><div class="pv-prods">${P.produtos.map((p) => `<label class="op-chip"><input type="checkbox" data-pv-prod="${p.id}" data-id="${c.ficha_id}" ${c.produtos.includes(p.nome) ? "checked" : ""}><span>${esc(p.nome)}</span></label>`).join("")}</div></div>
      <form class="op-form" data-acao="pv-agendar" data-id="${c.ficha_id}"><span class="rotulo">Marcar visita ou ligação</span>
        <div class="linha-flex">${[["visita", "Visita"], ["ligacao", "Ligação"]].map(([k, l], i) => `<label class="op-chip"><input type="radio" name="tipo" value="${k}" ${i === 0 ? "checked" : ""}><span>${l}</span></label>`).join("")}<input type="date" name="dia" class="input op-data" min="${hj}" value="${hj}" required aria-label="Dia"><input type="time" name="hora" class="input op-data" value="10:00" required aria-label="Hora" style="margin-left:0"></div>
        <input name="objetivo" class="input" maxlength="500" placeholder="Objetivo (ex.: apresentar o Aplicativo administradora)">
        <div><button type="submit" class="btn btn-primario" ${P.salvando ? "disabled" : ""}>Marcar</button></div></form>
      <div class="pilha" style="gap:8px"><b class="t13">Visitas e ligações</b>${vis.length ? vis.map((v) => `<div class="op-reg"><div class="op-reg-top"><span class="op-autor op-f-pos_vendas">${esc(nomeP(v.usuario_id))}</span><span class="t12 fraco">${ddmmaaaa(v.dia)} ${v.hora} · ${v.tipo === "visita" ? "Visita" : "Ligação"}</span><span class="selo ${v.status === "feita" ? "s-conf" : v.status === "cancelada" ? "s-errado" : "s-ident"}">${v.status === "feita" ? "Feita" : v.status === "cancelada" ? "Cancelada" : "Marcada"}</span>${v.situacao_cliente ? `<span class="selo ${PV_SIT_COR[v.situacao_cliente]}">${PV_SIT_NOME[v.situacao_cliente]}</span>` : ""}${v.status === "agendada" ? `<button type="button" class="mini" data-acao="pv-registrar" data-id="${v.id}">Registrar</button>` : ""}</div>${v.objetivo ? `<p class="fraco">${esc(v.objetivo)}</p>` : ""}${v.resultado ? `<p>${esc(v.resultado)}</p>` : ""}</div>`).join("") : '<p class="fraco t13" style="margin:0">Nenhuma visita ou ligação registrada aqui ainda.</p>'}</div></aside>`;
  }
  function painelVisita(v) {
    const P = S.pv, c = pvCliente(v.ficha_id) || { nome: "Cliente", situacao: "Contato" }, como = P.como;
    return `<aside class="cartao painel op-painel" aria-label="Registrar"><button type="button" class="mini fechar-painel" data-acao="pv-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${esc(c.nome)}</h2><span class="t13 fraco">${v.tipo === "visita" ? "Visita" : "Ligação"} de ${ddmmaaaa(v.dia)} às ${v.hora}${v.objetivo ? ` · ${esc(v.objetivo)}` : ""}</span></div>
      <form class="op-form" data-acao="pv-resultado" data-id="${v.id}"><div class="linha-flex op-como">${[["feita", "Aconteceu", "op-chip-fechou"], ["remarcar", "Remarcar", "op-chip-depois"], ["cancelada", "Não aconteceu", "op-chip-negou"]].map(([k, l, cl]) => `<label class="op-chip ${cl}"><input type="radio" name="como" value="${k}" ${como === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div>
        ${como === "feita" ? `<textarea name="resultado" class="input op-texto" rows="4" maxlength="3000" placeholder="Como foi? O que o cliente falou? Alguma oportunidade de produto adicional?"></textarea>
          <div class="pilha" style="gap:6px"><span class="rotulo">Como está o cliente?</span><div class="linha-flex">${PV_SIT.filter(([k]) => k !== "Contato").map(([k, l]) => `<label class="op-chip ${k === "Insatisfeito" ? "op-chip-negou" : k === "Satisfeito" ? "op-chip-fechou" : ""}"><input type="radio" name="sit" value="${k}" ${c.situacao === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></div>` : ""}
        ${como === "remarcar" ? `<div class="linha-flex"><input type="date" name="dia" class="input" min="${hojeISO()}" required aria-label="Novo dia"><input type="time" name="hora" class="input" value="${v.hora}" required aria-label="Nova hora"></div>` : ""}
        <div><button type="submit" class="btn btn-primario" ${P.salvando ? "disabled" : ""}>${P.salvando ? "Salvando…" : "Salvar"}</button></div></form></aside>`;
  }
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("pv-")) return;
    const P = S.pv;
    switch (b.dataset.acao) {
      case "pv-recarregar": carregarPos(); break;
      case "pv-aba": P.aba = b.dataset.v; render(); break;
      case "pv-ver-atencao": P.aba = "atencao"; S.voltarAtivo = true; S.view = "clientes"; render(); break;
      case "pv-cliente": P.sel = b.dataset.id; P.vis = null; render(); break;
      case "pv-registrar": P.vis = +b.dataset.id; P.como = "feita"; render(); break;
      case "pv-fechar": if (P.vis && P.sel) P.vis = null; else { P.vis = null; P.sel = null; } render(); break;
      case "pv-situacao": {
        const c = pvCliente(b.dataset.id); if (!c?.negocio_id || c.situacao === b.dataset.v) break;
        const { error } = await sb.rpc("situacao_cliente", { p_negocio: c.negocio_id, p_etapa: b.dataset.v });
        if (error) { console.error(error); toast("Não foi possível salvar."); break; }
        c.situacao = b.dataset.v; toast(`Cliente marcado como ${PV_SIT_NOME[b.dataset.v].toLowerCase()}.`); render(); break;
      }
    }
  });
  app.addEventListener("change", async (ev) => {
    const t = ev.target;
    if (t.name === "como" && t.closest('[data-acao="pv-resultado"]')) { S.pv.como = t.value; render(); return; }
    if (t.dataset.pvProd) {
      const id = t.dataset.id, prod = +t.dataset.pvProd, c = pvCliente(id), nomeProd = S.pv.produtos.find((p) => p.id === prod)?.nome;
      const r = t.checked ? await sb.from("cliente_produtos").insert({ ficha_id: id, produto_id: prod }) : await sb.from("cliente_produtos").delete().eq("ficha_id", id).eq("produto_id", prod);
      if (r.error) { console.error(r.error); toast("Não foi possível salvar."); t.checked = !t.checked; return; }
      if (c && nomeProd) c.produtos = t.checked ? [...new Set([...c.produtos, nomeProd])].sort() : c.produtos.filter((p) => p !== nomeProd);
    }
  });
  app.addEventListener("input", (ev) => { if (ev.target.id !== "pv-busca") return; clearTimeout(S.pv.espera); S.pv.espera = setTimeout(() => { const el = $("#pv-busca"); if (!el) return; S.pv.busca = el.value; const pos = el.selectionStart; renderDados(); const n = $("#pv-busca"); if (n && document.activeElement !== n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } }, 200); });
  app.addEventListener("submit", async (ev) => {
    const f = ev.target, a = f.dataset.acao; if (a !== "pv-agendar" && a !== "pv-resultado") return; ev.preventDefault();
    const P = S.pv; if (P.salvando) return; const fd = new FormData(f);
    P.salvando = true; render();
    try {
      if (a === "pv-agendar") {
        const dia = String(fd.get("dia") || ""), hora = String(fd.get("hora") || "10:00");
        if (!dia || dia < hojeISO()) throw new Error("dia");
        const { error } = await sb.from("visitas").insert({ ficha_id: f.dataset.id, usuario_id: S.user.id, tipo: String(fd.get("tipo") || "visita"), quando: tsSP(dia, hora), objetivo: String(fd.get("objetivo") || "").trim() || null });
        if (error) throw error; toast(`Marcado para ${ddmm(dia)} às ${hora}.`);
      } else {
        const id = +f.dataset.id, v = P.visitas.find((x) => x.id === id), como = String(fd.get("como") || "feita");
        if (como === "feita") {
          const sit = String(fd.get("sit") || "") || null;
          const { error } = await sb.from("visitas").update({ status: "feita", feita_em: new Date().toISOString(), resultado: String(fd.get("resultado") || "").trim() || null, situacao_cliente: sit }).eq("id", id);
          if (error) throw error;
          const c = pvCliente(v.ficha_id); if (sit && c?.negocio_id && c.situacao !== sit) { const r = await sb.rpc("situacao_cliente", { p_negocio: c.negocio_id, p_etapa: sit }); if (r.error) throw r.error; }
          toast("Registrado.");
        } else if (como === "remarcar") {
          const dia = String(fd.get("dia") || ""), hora = String(fd.get("hora") || v.hora); if (!dia || dia < hojeISO()) throw new Error("dia");
          const { error } = await sb.from("visitas").update({ quando: tsSP(dia, hora) }).eq("id", id); if (error) throw error; toast(`Remarcado para ${ddmm(dia)} às ${hora}.`);
        } else { const { error } = await sb.from("visitas").update({ status: "cancelada" }).eq("id", id); if (error) throw error; toast("Marcada como não aconteceu."); }
        P.vis = null;
      }
      P.salvando = false; await carregarPos(true);
    } catch (e) { console.error(e); toast(e.message === "dia" ? "Escolha hoje ou um dia que ainda vai chegar." : "Não foi possível salvar. Tente de novo."); }
    finally { P.salvando = false; render(); }
  });

  /* ------------------------------------------------- Oportunidades (pós-demo) */
  // Administradoras que viram a demo e ainda não fecharam. O time anota cada contato de negociação
  // (cada anotação guarda quem fez) e marca como ficou: em negociação, deixou para depois, negou ou fechou.
  S.op = { lista: null, contatos: [], pessoas: [], carregando: false, erro: false, em: 0, aba: "negociando", origem: "todas", busca: "", sel: null, como: "negociando", salvando: false, demos: [] };
  const OP_SIT = { negociando: "Em negociação", depois: "Deixou para depois", negou: "Negou", fechou: "Fechou contrato" };
  const OP_ABAS = [["negociando", "Em negociação"], ["depois", "Retomar depois"], ["negou", "Negaram"], ["fechou", "Fecharam"]];
  const OP_MOTIVOS = [["preco", "Preço"], ["contrato_atual", "Contrato com o sistema atual"], ["sem_momento", "Não é o momento"], ["funcionalidade", "Faltou alguma funcionalidade"], ["nao_gostou", "Não gostou do sistema (uso ou visual)"], ["sem_diferencial", "Não viu vantagem sobre o atual"], ["outro_sistema", "Escolheu outro sistema"], ["nao_responde", "Parou de responder"], ["outro", "Outro motivo"]];
  const OP_MOTIVO = Object.fromEntries(OP_MOTIVOS);
  const OP_AJUDA = { negociando: "Viram a demo e estão conversando", depois: "Pediram para falar mais para a frente", negou: "Disseram não, com o motivo anotado", fechou: "Viraram clientes do SCC Online" };
  // De onde veio: pela FUNÇÃO de quem agendou a primeira demo (não pelo nome), para valer mesmo se a pessoa mudar.
  // SDR agendou = Prospecção; vendedor ou gestor trouxe = Captação direta. Sem registro, conta como Prospecção.
  const OP_ORIGEM = { prospeccao: "Prospecção", direta: "Captação direta" };
  const OP_CANAIS = [["ligacao", "Ligação"], ["whatsapp", "WhatsApp"], ["email", "E-mail"], ["reuniao", "Reunião"]];
  const OP_CANAL = Object.fromEntries(OP_CANAIS);
  const opDias = (d) => Math.round((isoData(hojeISO()) - isoData(d)) / 864e5);
  const opQuando = (d) => { const n = opDias(d); return n <= 0 ? "hoje" : n === 1 ? "ontem" : `há ${n} dias`; };

  async function carregarOportunidades(silencioso) {
    const O = S.op; if (O.carregando) return; O.carregando = true; O.erro = false;
    try {
      const [lista, contatos, pessoas, dms] = await Promise.all([
        sb.rpc("lista_oportunidades"),
        sb.from("oportunidade_contatos").select("id,ficha_id,usuario_id,data,canal,texto,situacao,motivo,retomar_em,criado_em").order("data", { ascending: false }).order("id", { ascending: false }).limit(5000),
        sb.from("perfis").select("id,nome,funcao").eq("aprovado", true),
        sb.from("demos").select("id,ficha_id,agendada_por,reagendada_de").order("id").limit(5000),
      ]);
      for (const r of [lista, contatos, pessoas]) if (r.error) throw r.error;
      O.lista = lista.data || []; O.contatos = contatos.data || []; O.pessoas = pessoas.data || []; O.demos = dms && !dms.error ? dms.data || [] : []; O.em = Date.now();
    } catch (e) { console.error(e); O.erro = true; if (!silencioso) toast("Não deu para carregar as oportunidades. Tente de novo."); }
    finally { O.carregando = false; if (S.view === "propostas") { prDetectar(); renderDados(); } else if (S.view === "oportunidades" || (S.view === "inicio" && ehGestor())) renderDados(); else if (S.user) atualizarContadorOp(); }
  }
  function atualizarContadorOp() { const b = app.querySelector('.topo .nav-item[data-view="oportunidades"] .nav-rot'); if (b) b.innerHTML = rotuloNavOp(); }
  function opItens() {
    const O = S.op, porFicha = new Map();
    for (const c of O.contatos) { if (!porFicha.has(c.ficha_id)) porFicha.set(c.ficha_id, []); porFicha.get(c.ficha_id).push(c); }
    const primeira = new Map(); // primeira demo de cada ficha (a original, não a reagendada)
    for (const d of O.demos) { const p = primeira.get(d.ficha_id); if (!p || (p.reagendada_de && !d.reagendada_de)) primeira.set(d.ficha_id, d); }
    return (O.lista || []).map((o) => {
      const cs = porFicha.get(o.ficha_id) || [], d = primeira.get(o.ficha_id), p = d?.agendada_por ? O.pessoas.find((x) => x.id === d.agendada_por) : null;
      const origem = p && (p.funcao === "vendedor" || p.funcao === "gestor") ? "direta" : "prospeccao";
      return { ...o, aba: o.contrato ? "fechou" : o.situacao === "fechou" ? "fechou" : o.situacao, contatos: cs, ultimo: cs[0] || null, origem, agendou: p ? `${primeiroNome(p.nome)} · ${rotuloFuncao(p.funcao)}` : "" };
    });
  }
  const opVence = (o) => o.aba === "depois" && o.retomar_em && o.retomar_em <= hojeISO();
  function rotuloNavOp() { return "Oportunidades"; }
  const opPessoa = (id) => { const p = S.op.pessoas.find((x) => x.id === id); return { nome: (p?.nome || "").split(/\s+/)[0] || "Alguém", funcao: p?.funcao || "sdr", eu: id === S.user.id }; };

  function telaOportunidades() {
    const O = S.op;
    if (!O.lista && !O.carregando && !O.erro) carregarOportunidades(true);
    else if (O.lista && !O.carregando && Date.now() - O.em > 60000) carregarOportunidades(true);
    if (!S.pr.lista && !S.pr.carregando) carregarPropostas();
    const cab = `<div class="cabeca"><div class="pilha" style="gap:4px"><h1>Oportunidades</h1><p class="fraco" style="margin:0">Todas as administradoras que já viram a demonstração do SCC Online. Escolha a situação, veja de onde veio e clique numa administradora para registrar o contato.</p></div></div>`;
    if (!O.lista) return cab + `<div class="cartao vazio">${O.erro ? 'Não deu para carregar. <button type="button" class="mini" data-acao="op-recarregar">Tentar de novo</button>' : "Carregando…"}</div>`;
    const todos = opItens(), q = O.busca.trim().toLowerCase();
    const daOrigem = todos.filter((o) => O.origem === "todas" || o.origem === O.origem);
    const conta = (k) => daOrigem.filter((o) => o.aba === k).length;
    let lista = daOrigem.filter((o) => o.aba === O.aba && (!q || `${o.nome} ${o.cidade || ""} ${o.uf || ""} ${o.sistema || ""}`.toLowerCase().includes(q)));
    const ult = (o) => o.ultimo?.data || o.demo || "";
    if (O.aba === "negociando") lista.sort((a, b) => (ult(a) < ult(b) ? -1 : 1)); // quem está há mais tempo sem contato primeiro
    else if (O.aba === "depois") lista.sort((a, b) => ((a.retomar_em || "9") < (b.retomar_em || "9") ? -1 : 1));
    else lista.sort((a, b) => ((b.contrato || ult(b)) < (a.contrato || ult(a)) ? -1 : 1));
    const passo = (n, t) => `<h2 class="op-passo-tit"><span class="op-passo-n">${n}</span>${t}</h2>`;
    const quadros = `<section class="op-sec" aria-label="Situação">${passo(1, "Escolha a situação")}<div class="op-quadros">${OP_ABAS.map(([k, l]) => `<button type="button" class="op-quadro op-q-${k}" data-acao="op-aba" data-v="${k}" aria-pressed="${O.aba === k}">
        <span class="op-q-nome"><i aria-hidden="true"></i>${l}</span><b class="num">${conta(k)}</b><span class="op-q-ajuda">${OP_AJUDA[k]}</span></button>`).join("")}</div></section>`;
    const nOr = (k) => (k === "todas" ? todos : todos.filter((o) => o.origem === k)).length;
    const origem = `<section class="op-sec op-sec-linha" aria-label="Origem"><div class="op-origem-grupo">${passo(2, "De onde veio")}
        <div class="op-seg" role="group" aria-label="Origem">${[["todas", "Todas"], ["prospeccao", "Prospecção"], ["direta", "Captação direta"]].map(([k, l]) => `<button type="button" data-acao="op-origem" data-v="${k}" aria-pressed="${O.origem === k}">${l} <span class="op-n">${nOr(k)}</span></button>`).join("")}</div></div>
        <input type="search" id="op-busca" class="input op-busca" placeholder="Procurar administradora, cidade ou sistema" value="${esc(O.busca)}" aria-label="Procurar"></section>`;
    const linha = (o) => {
      const prox = opProximo(o), st = (cls, t) => `<span class="op-et ${cls}">${t}</span>`;
      const resp = o.aba === "fechou" ? st("op-et-ok", "Fechou") : o.aba === "negou" ? st("op-et-neg", "Negou") : o.aba === "depois" ? st("op-et-dep", "Para depois") : st("", "Resposta");
      return `<button type="button" class="op-linha${O.sel === o.ficha_id ? " op-sel" : ""}" data-acao="op-abrir" data-id="${o.ficha_id}" aria-pressed="${O.sel === o.ficha_id}">
        <span class="op-nome"><b>${esc(o.nome)}</b><span class="t12 fraco">${esc([o.cidade, o.uf].filter(Boolean).join(" - "))}${o.sistema ? " · " + esc(o.sistema) : ""}</span></span>
        <span><span class="op-origem op-o-${o.origem}">${OP_ORIGEM[o.origem]}</span></span>
        <span class="op-and">${st("op-et-ok", "Demo")}<span class="op-seta" aria-hidden="true">›</span>${st(o.contatos.length ? "op-et-ok" : "", "Contato")}<span class="op-seta" aria-hidden="true">›</span>${resp}</span>
        <span class="op-prox ${prox.cls}">${prox.t}</span></button>`;
    };
    const vazio = { negociando: "Nenhuma administradora em negociação.", depois: "Nenhuma deixou para depois.", negou: "Nenhuma negou até agora.", fechou: "Nenhum contrato fechado ainda." }[O.aba];
    const nomeAba = OP_ABAS.find(([k]) => k === O.aba)[1];
    const corpo = `<section class="cartao lista op-lista" aria-label="Lista">
      <div class="lista-cab">${passo(3, `${esc(nomeAba)} · ${lista.length}`)}<span class="t12 fraco">${O.aba === "negociando" ? "Quem está há mais tempo sem contato aparece primeiro" : O.aba === "depois" ? "A data de retomar mais próxima aparece primeiro" : "As mais recentes primeiro"}</span></div>
      <div class="rolagem"><div class="op-tab">
        <div class="op-linha op-cab" aria-hidden="true"><span>Administradora</span><span>Origem</span><span>Andamento</span><span>Próximo passo</span></div>
        ${lista.length ? lista.map(linha).join("") : `<div class="vazio">${q ? "Nada encontrado com essa busca." : O.origem === "direta" ? "Nenhuma oportunidade de captação direta nesta situação." : vazio}</div>`}
      </div></div></section>`;
    const sel = O.sel ? todos.find((o) => o.ficha_id === O.sel) : null;
    const lado = sel ? painelOp(sel) : `<aside class="cartao painel op-painel" data-vazio="true" aria-label="Detalhes"><div class="painel-vazio"><span class="painel-vazio-icone">${ICONE.busca}</span><b>Nenhuma administradora aberta</b><span class="fraco t13">Clique numa administradora da lista para ver quem participou, registrar o contato e ver o histórico.</span></div></aside>`;
    return cab + quadros + origem + `<div class="duas op-duas">${corpo}${lado}</div>`;
  }
  function opProximo(o) {
    const u = o.ultimo;
    if (o.aba === "fechou") return { t: `Contrato ${o.contrato ? ddmmaaaa(o.contrato) : "fechado"}`, cls: "op-p-ok" };
    if (o.aba === "negou") return { t: o.motivo ? esc(OP_MOTIVO[o.motivo] || "Motivo não anotado") : "Motivo não anotado", cls: "op-p-neutro" };
    if (o.aba === "depois") return o.retomar_em ? (opVence(o) ? { t: `Hora de retomar · ${ddmm(o.retomar_em)}`, cls: "op-p-alerta" } : { t: `Retomar em ${ddmm(o.retomar_em)}`, cls: "op-p-marcado" }) : { t: "Sem data para retomar", cls: "op-p-alerta" };
    if (!u) return { t: "Fazer o primeiro contato depois da demo", cls: "op-p-alerta" };
    const d = opDias(u.data);
    return { t: `Último contato ${opQuando(u.data)}`, cls: d > 15 ? "op-p-alerta" : "op-p-neutro" };
  }

  function painelOp(o) {
    const O = S.op, hj = hojeISO();
    const tels = [...new Set(String([o.telefones, o.numero_responsavel].filter(Boolean).join(" / ")).split(/\s*[\/,;]\s*/).map((t) => t.trim()).filter(Boolean))];
    const wpp = nacional(o.whatsapp || "");
    const contato = `<div class="op-contato">${o.responsavel ? `<span>Responsável: <b>${esc(o.responsavel)}</b></span>` : ""}${tels.map((t) => { const n = nacional(t); return n ? `<a href="tel:+55${n}" class="mini">${esc(fmtTel(n))}</a>` : `<span class="t13">${esc(t)}</span>`; }).join("")}
      ${wpp ? `<a href="https://wa.me/55${wpp}" target="_blank" rel="noopener" class="mini">WhatsApp ${esc(fmtTel(wpp))}</a>` : ""}${o.email ? `<a href="mailto:${esc(o.email)}" class="mini">${esc(o.email)}</a>` : ""}</div>`;
    const como = O.como;
    const form = o.aba === "fechou" ? "" : `<form class="op-form" data-acao="op-salvar" data-id="${o.ficha_id}">
      <b class="t13">Registrar contato</b>
      <div class="linha-flex op-canais" role="radiogroup" aria-label="Por onde">${OP_CANAIS.map(([k, l], i) => `<label class="op-chip"><input type="radio" name="canal" value="${k}" ${i === 0 ? "checked" : ""}><span>${l}</span></label>`).join("")}
        <input type="date" name="data" class="input op-data" value="${hj}" max="${hj}" aria-label="Dia do contato"></div>
      <textarea name="texto" class="input op-texto" rows="3" maxlength="2000" placeholder="O que conversaram?"></textarea>
      <div class="pilha" style="gap:6px"><span class="rotulo">Como ficou?</span><div class="linha-flex op-como" role="radiogroup">${Object.entries(OP_SIT).map(([k, l]) => `<label class="op-chip op-chip-${k}"><input type="radio" name="como" value="${k}" ${como === k ? "checked" : ""}><span>${l}</span></label>`).join("")}</div></div>
      ${como === "depois" ? `<div class="campo" style="max-width:220px"><label for="op-retomar">Retomar em</label><input id="op-retomar" name="retomar_em" type="date" class="input" min="${hj}" value="${esc(o.retomar_em && o.retomar_em >= hj ? o.retomar_em : "")}" required></div>` : ""}
      ${como === "negou" ? `<div class="campo" style="max-width:320px"><label for="op-motivo">Por que não foi para frente?</label><select id="op-motivo" name="motivo" class="input" required><option value="">Escolha o motivo</option>${OP_MOTIVOS.map(([k, l]) => `<option value="${k}" ${o.motivo === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>` : ""}
      ${como === "fechou" ? `<p class="t13 fraco" style="margin:0">Vai registrar o contrato na ficha (entra nos Relatórios e nos Indicadores) com o dia do contato.</p>` : ""}
      <div><button type="submit" class="btn btn-primario" ${O.salvando ? "disabled" : ""}>${O.salvando ? "Salvando…" : "Salvar contato"}</button></div></form>`;
    const hist = o.contatos.length ? o.contatos.map((c) => { const p = opPessoa(c.usuario_id);
      const mud = c.situacao ? `<span class="selo ${c.situacao === "negou" ? "s-errado" : c.situacao === "fechou" ? "s-conf" : c.situacao === "depois" ? "s-nao" : "s-ident"}">${OP_SIT[c.situacao]}${c.situacao === "depois" && c.retomar_em ? ` · retomar ${ddmm(c.retomar_em)}` : ""}${c.situacao === "negou" && c.motivo ? ` · ${esc(OP_MOTIVO[c.motivo])}` : ""}</span>` : "";
      return `<div class="op-reg"><div class="op-reg-top"><span class="op-autor op-f-${p.funcao}">${esc(p.nome)}${p.eu ? " (você)" : ""}</span><span class="t12 fraco">${ddmmaaaa(c.data)} · ${OP_CANAL[c.canal] || ""}</span>${mud}</div>${c.texto ? `<p>${esc(c.texto)}</p>` : ""}</div>`; }).join("")
      : `<p class="fraco t13" style="margin:0">Nenhum contato registrado depois da demo.</p>`;
    const prox = opProximo(o);
    return `<aside class="cartao painel op-painel" aria-label="${esc(o.nome)}"><button type="button" class="mini fechar-painel" data-acao="op-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:4px"><span class="op-origem op-o-${o.origem}" style="align-self:flex-start">${OP_ORIGEM[o.origem]}</span><h2>${esc(o.nome)}</h2><span class="t13 fraco">${esc([o.cidade, o.uf].filter(Boolean).join(" - "))}${o.sistema ? " · " + esc(o.sistema) : ""}${o.qtd_condominios ? ` · ${fmtN(o.qtd_condominios)} condomínios` : ""}</span></div>
      <div class="pilha" style="gap:8px"><span class="op-mini-tit">Quem participou</span><div class="op-quem">
        <div><span>${o.origem === "direta" ? "Trouxe a oportunidade" : "Agendou a demo"}</span><b>${esc(o.agendou || (o.origem === "direta" ? "—" : "SDR"))}</b></div>
        <div><span>Apresentou a demo</span><b>${esc(primeiroNome(o.apresentador) || "Leonardo")}</b></div></div>
        <span class="t12 fraco">Demo em ${o.demo ? ddmmaaaa(o.demo) : "—"}</span></div>
      ${(() => { const ps = prDaFicha(o.ficha_id), u = ps[0];
        return `<div class="pilha" style="gap:6px"><span class="op-mini-tit">Proposta</span>${u ? `<div class="op-prop"><span class="t13"><b>${esc(PR_NOME[u.tipo] || "SCC Online")}</b> · ${esc(u.mensal || "")}${u.mensal ? "/mês · " : ""}gerada em ${ddmmaaaa(String(u.criado_em).slice(0, 10))} por ${esc(opPessoa(u.usuario_id).nome)}${ps.length > 1 ? ` · ${ps.length} versões` : ""}</span><span class="linha-flex" style="gap:6px"><button type="button" class="mini" data-acao="pr-baixar" data-id="${u.id}">Baixar</button><button type="button" class="mini" data-acao="pr-nova" data-id="${o.ficha_id}">Nova versão</button></span></div>` : `<div class="op-prop"><span class="t13 fraco">Nenhuma proposta gerada no sistema.</span><button type="button" class="mini" data-acao="pr-nova" data-id="${o.ficha_id}">Criar proposta</button></div>`}</div>`; })()}
      <div class="pilha" style="gap:6px"><span class="op-mini-tit">Situação agora</span><span class="t13"><b>${o.aba === "fechou" ? "Fechou contrato" : OP_SIT[o.situacao]}</b></span><span class="op-prox ${prox.cls}">${prox.t}</span></div>
      ${contato}${form}<div class="pilha" style="gap:8px"><span class="op-mini-tit">Histórico de contatos</span>${hist}</div></aside>`;
  }

  async function salvarContatoOp(form) {
    const O = S.op; if (O.salvando) return;
    const fd = new FormData(form), id = form.dataset.id, como = String(fd.get("como") || "negociando"), texto = String(fd.get("texto") || "").trim(), hj = hojeISO();
    const data = String(fd.get("data") || hj) > hj ? hj : String(fd.get("data") || hj);
    const item = opItens().find((o) => o.ficha_id === id); if (!item) return;
    const mudou = como !== item.situacao;
    if (!texto && !mudou) { toast("Escreva o que conversaram ou mude como ficou."); form.elements.texto?.focus(); return; }
    const retomar = como === "depois" ? String(fd.get("retomar_em") || "") : null, motivo = como === "negou" ? String(fd.get("motivo") || "") : null;
    if (como === "depois" && !retomar) { toast("Escolha quando retomar."); form.elements.retomar_em?.focus(); return; }
    if (como === "negou" && !motivo) { toast("Escolha o motivo."); form.elements.motivo?.focus(); return; }
    O.salvando = true; render();
    try {
      const c = await sb.from("oportunidade_contatos").insert({ ficha_id: id, usuario_id: S.user.id, data, canal: String(fd.get("canal") || "ligacao"), texto: texto || null, situacao: mudou || como !== "negociando" ? como : null, motivo, retomar_em: retomar });
      if (c.error) throw c.error;
      const s = await sb.from("oportunidades").upsert({ ficha_id: id, situacao: como, motivo, retomar_em: retomar, atualizado_por: S.user.id, atualizado_em: new Date().toISOString() });
      if (s.error) throw s.error;
      if (como === "fechou") { const f = await sb.rpc("fechar_oportunidade", { p_ficha: id, p_data: data, p_texto: texto || null }); if (f.error) throw f.error; S.lg.carregado = false; if (S.ind) S.ind.em = 0; }
      toast(como === "fechou" ? "Contrato registrado." : "Contato salvo.");
      O.como = como === "fechou" ? "negociando" : como;
      await carregarOportunidades(true);
    } catch (e) { console.error(e); toast("Não foi possível salvar. Tente de novo."); }
    finally { O.salvando = false; render(); }
  }
  app.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("op-")) return;
    const O = S.op;
    switch (b.dataset.acao) {
      case "op-aba": O.aba = b.dataset.v; O.sel = null; render(); break;
      case "op-origem": O.origem = b.dataset.v; O.sel = null; render(); break;
      case "op-abrir": { O.sel = b.dataset.id; const o = opItens().find((x) => x.ficha_id === O.sel); O.como = o?.aba === "fechou" ? "negociando" : o?.situacao || "negociando"; render(); break; }
      case "op-fechar": O.sel = null; render(); break;
      case "op-recarregar": carregarOportunidades(); break;
    }
  });
  app.addEventListener("change", (ev) => { const t = ev.target; if (t.name === "como" && t.closest(".op-form")) { S.op.como = t.value; const f = t.closest("form"), txt = f.elements.texto?.value || "", dia = f.elements.data?.value, canal = f.querySelector('[name="canal"]:checked')?.value; render(); const n = app.querySelector(".op-form"); if (n) { if (n.elements.texto) n.elements.texto.value = txt; if (dia && n.elements.data) n.elements.data.value = dia; const r = canal && n.querySelector(`[name="canal"][value="${canal}"]`); if (r) r.checked = true; } } });
  app.addEventListener("input", (ev) => { if (ev.target.id !== "op-busca") return; clearTimeout(S.op.espera); S.op.espera = setTimeout(() => { const el = $("#op-busca"); if (!el) return; S.op.busca = el.value; const pos = el.selectionStart; renderDados(); const n = $("#op-busca"); if (n && document.activeElement !== n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } }, 200); });
  app.addEventListener("submit", (ev) => { const f = ev.target; if (f.dataset.acao !== "op-salvar") return; ev.preventDefault(); salvarContatoOp(f); });

  /* ------------------------------------------------- Propostas */
  // Cola as informações da proposta (administradora, produtos e valores) e o sistema monta o PowerPoint no modelo da PRG.
  // Quem lê a mensagem e mexe no PowerPoint é propostas.js (window.Propostas). Só entra o que veio na mensagem:
  // sem tarifa, sai o slide de tarifas; sem CheckPay, saem os slides do CheckPay; sem app, sai a customização.
  // O modelo (.pptx) fica no Storage (espaço "propostas", arquivo modelo.pptx); cada proposta gerada fica na tabela propostas.
  S.pr = { tipo: "scc", tipoManual: false, cliente: "adm", clienteManual: false, modelos: {}, msg: "", adm: "", sis: "", obs: "", ficha: null, editado: false, modelo: null, modeloInfo: undefined, gerando: false, lista: null, carregando: false, enviando: false };
  // cada produto tem o seu modelo no Storage: modelo-<tipo>.pptx (o primeiro modelo do SCC foi salvo como modelo.pptx)
  const PR_TIPOS = [["scc", "SCC Online"], ["scl", "SCL Online"], ["app", "Aplicativo Personalizado"], ["omp", "Omeupredio"], ["wo", "WO (WorkOffice)"], ["sfp", "SFP e eSocial"]];
  const PR_NOME = Object.fromEntries(PR_TIPOS);
  const prArquivo = (t) => `modelo-${t}.pptx`;
  function prTipoDaMensagem(txt) { // o produto principal da mensagem; na dúvida, SCC Online
    const t = prSa(txt);
    if (/\bscl\b/.test(t)) return "scl"; if (/e-?social|\bsfp\b/.test(t)) return "sfp"; // SFP e eSocial são o mesmo produto
    if (/workoffice|work office|\bwo\b/.test(t) && !/\bscc\b/.test(t)) return "wo";
    if (/\bscc\b/.test(t)) return "scc";
    if (/o ?meu ?predio|omeupredio/.test(t)) return "omp";
    if (/(app|aplicativo) personalizado/.test(t)) return "app";
    // sem produto escrito: o tipo de cliente diz o produto (imobiliária = SCL, construtora = WO)
    if (/\bimobiliaria\s*:/.test(t)) return "scl";
    if (/\bconstrutora\s*:/.test(t)) return "wo";
    return "scc";
  }
  const prSa = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const PR_COMUM = new Set(["administradora", "administracao", "administradoras", "condominios", "condominio", "gestao", "imobiliaria", "imobiliarias", "imoveis", "construtora", "construcoes", "incorporadora", "engenharia", "empreendimentos", "contabilidade", "condominial", "servicos", "ltda", "eireli", "grupo", "assessoria", "consultoria", "empresa", "empresas", "cia", "comercial", "solucoes", "nome"]);
  // tipo de cliente: o sistema escolhe pela mensagem (ou pelo produto: SCC e o resto = administradora, SCL = imobiliária,
  // WO = construtora) e a pessoa pode trocar. Pessoa física: o campo vira o nome da pessoa e não procura ficha.
  const PR_CLIENTES = [["adm", "Administradora"], ["imob", "Imobiliária"], ["constr", "Construtora"], ["pf", "Pessoa física"]];
  const PR_CLI_CAMPO = { adm: "Administradora", imob: "Imobiliária", constr: "Construtora", pf: "Nome da pessoa" };
  const prCliente = (P) => PR_CLI_CAMPO[P.cliente] || "Administradora";
  function prClienteDaMensagem(msg, tipo) {
    const t = prSa(msg);
    if (/pessoa fisica|\bcpf\b/.test(t)) return "pf";
    if (/\bimobiliaria\s*:/.test(t)) return "imob";
    if (/\bconstrutora\s*:/.test(t)) return "constr";
    if (/\badministradora\s*:/.test(t)) return "adm";
    return tipo === "scl" ? "imob" : tipo === "wo" ? "constr" : "adm";
  }
  const prChaves = (n) => prSa(n).replace(/[.\-&]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !PR_COMUM.has(w)); // "C.A.C" vira "cac"
  function prAdms() { // primeiro as que viram demo (Oportunidades), depois todas as fichas que a pessoa enxerga
    const vistos = new Set(), r = [];
    for (const a of [...(S.op.lista || []).map((o) => ({ id: o.ficha_id, nome: o.nome, sis: o.sistema || "" })), ...(S.pr.fichas || []).map((f) => ({ id: f.id, nome: f.nome, sis: f.sistema || "" }))])
      if (a.nome && !vistos.has(a.id)) { vistos.add(a.id); r.push(a); }
    return r;
  }
  // nomeExato: o texto é o nome do cliente escrito na mensagem; aí as palavras dos dois nomes têm de bater dos dois lados
  // ("Grupo F. Moura" não é "Moura Moro Administração de Condomínios", que tem "moro" a mais)
  function prAcharAdm(texto, nomeExato) {
    const t = " " + prSa(texto).replace(/[.\-&]/g, "").replace(/[^a-z0-9 ]/g, " ") + " ", tks = nomeExato ? prChaves(texto) : null; let melhor = null;
    if (nomeExato && !tks.length) return null;
    for (const a of prAdms()) { const ks = prChaves(a.nome); if (!ks.length) continue; const n = ks.filter((k) => t.includes(" " + k + " ")).length, nota = nomeExato ? (n / Math.max(ks.length, tks.length)) * (n === ks.length ? 1 : 0.5) : n / ks.length;
      if (n && (!melhor || nota > melhor.nota || (nota === melhor.nota && ks.length > melhor.ks))) melhor = { ...a, nota, ks: ks.length }; }
    return melhor && melhor.nota >= 0.5 ? melhor : null;
  }
  async function carregarPropostas() {
    const P = S.pr; if (P.carregando) return; P.carregando = true;
    try {
      const [l, m, fs] = await Promise.all([
        sb.from("propostas").select("id,tipo,origem,ficha_id,administradora,mensagem,dados,mensal,adesao,slides,usuario_id,criado_em").order("criado_em", { ascending: false }).limit(300),
        sb.storage.from("propostas").list("", { search: "modelo", limit: 100 }),
        sb.from("fichas").select("id,nome,sistema,cidade,uf").limit(10000),
      ]);
      if (!fs.error) P.fichas = fs.data || [];
      if (l.error) throw l.error;
      P.lista = l.data || [];
      const arqs = m.data || []; P.modelosInfo = {};
      for (const [t] of PR_TIPOS) { const a = arqs.find((x) => x.name === prArquivo(t)) || (t === "scc" ? arqs.find((x) => x.name === "modelo.pptx") : null); P.modelosInfo[t] = a ? { arquivo: a.name, em: a.updated_at || a.created_at || "" } : null; }
    } catch (e) { console.error(e); P.lista = P.lista || []; toast("Não deu para carregar as propostas."); }
    finally { P.carregando = false; if (S.view === "propostas") prDetectar(); if (S.view === "propostas" || S.view === "oportunidades") renderDados(); }
  }
  const prDaFicha = (id) => (S.pr.lista || []).filter((p) => p.ficha_id === id);

  function telaPropostas() {
    const P = S.pr;
    if (!P.lista && !P.carregando) carregarPropostas();
    if (!S.op.lista && !S.op.carregando && !S.op.erro) carregarOportunidades(true);
    const minhasN = (P.lista || []).length, feitas = P.aba === "feitas";
    const cab = `<div class="pr-topo"><div class="pilha" style="gap:4px"><h1 style="margin:0">Propostas</h1><p class="fraco" style="margin:0">${feitas ? "Todas as propostas que você já fez, em cards. Baixe de novo, faça uma nova versão ou exclua." : "Escolha o produto e cole as informações da proposta. O sistema monta tudo no modelo da PRG."}</p></div>
      <div class="pr-abas" role="tablist" aria-label="Páginas de Propostas">
        <button type="button" role="tab" data-acao="pr-aba" data-v="fazer" aria-selected="${!feitas}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Fazer proposta</button>
        <button type="button" role="tab" data-acao="pr-aba" data-v="feitas" aria-selected="${feitas}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>Propostas feitas${P.lista ? ` <span class="pr-abas-n">${minhasN}</span>` : ""}</button></div></div>`;
    if (feitas) return cab + telaPropostasFeitas();
    const admin = S.perfil?.papel === "admin", tem = !!P.msg.trim();
    const info = P.modelosInfo ? P.modelosInfo[P.tipo] : undefined, semModelo = info === null, nomeT = PR_NOME[P.tipo];
    const modelo = admin ? `<div class="pr-modelo2"><span class="t12">${info ? `<b>Modelo de ${esc(nomeT)}</b> em uso desde ${ddmmaaaa(String(info.em).slice(0, 10))}.` : info === undefined ? "Conferindo o modelo…" : `<b>${esc(nomeT)} ainda não tem modelo.</b> Envie uma proposta pronta desse produto: ela vira o modelo de todas.`}</span>
        <label class="mini pr-enviar ${semModelo ? "pr-enviar-1" : ""}">${P.enviando ? "Enviando…" : semModelo ? `Enviar o modelo` : "Trocar o modelo"}<input type="file" id="pr-modelo" accept=".pptx" hidden ${P.enviando ? "disabled" : ""}></label></div>`
      : semModelo ? `<div class="pr-modelo2"><span class="t12"><b>${esc(nomeT)} ainda não tem modelo.</b> Peça para a administradora do sistema enviar.</span></div>` : "";
    const qtd = (k) => (P.lista || []).filter((x) => (x.tipo || "scc") === k).length;
    const passo1 = `<section class="pr-passo"><div class="pr-passo-cab"><span class="pr-num">1</span><div><h2>Qual produto?</h2><p>O sistema já marca pelas informações, mas você pode trocar.</p></div>${tem && !P.tipoManual ? '<span class="pr-auto">reconhecido</span>' : ""}</div>
      <div class="pr-prodcards" role="radiogroup" aria-label="Produto da proposta">${PR_TIPOS.map(([k, l]) => { const m = P.modelosInfo ? !!P.modelosInfo[k] : null, q = qtd(k);
        return `<button type="button" role="radio" class="pr-pc" data-acao="pr-tipo" data-v="${k}" aria-checked="${P.tipo === k}" style="--c:${PR_COR[k]}"><span class="pr-pc-ic">${PR_SIGLA[k]}</span><span class="pr-pc-tx"><b>${esc(l)}</b><span class="pr-pc-st">${m === null ? "" : `<i class="${m ? "ok" : ""}">${m ? "Modelo pronto" : "Sem modelo"}</i>`}${q ? `<span>· ${q} ${q === 1 ? "proposta" : "propostas"}</span>` : ""}</span></span><span class="pr-pc-ck"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg></span></button>`; }).join("")}</div>${modelo}</section>`;
    const passo2 = `<section class="pr-passo"><div class="pr-passo-cab"><span class="pr-num ${tem ? "pr-num-ok" : ""}" id="pr-num2">2</span><div><h2>Informações da proposta</h2><p>${P.cliente === "pf" ? "Cliente" : prCliente(P)}, produtos e valores, do jeito que vieram.</p></div></div>
      <div class="pr-caixa"><textarea id="pr-msg" class="pr-texto" aria-label="Informações da proposta" spellcheck="false">${esc(P.msg)}</textarea>
      <div class="pr-dica" ${tem ? "hidden" : ""}><span class="pr-dica-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4h6v3H9zM9 11h6M9 15h4"/></svg></span><b>Cole aqui as informações da proposta</b><span>Não precisa arrumar nada.</span></div></div>
      <div id="pr-avisos">${prAvisos()}</div>
      <details class="pr-corrigir" open><summary>Algo errado? Corrigir antes de baixar</summary>
      <div class="pr-cli"><span class="pr-sec">Tipo de cliente <span class="pr-sec-obs">${P.clienteManual ? "escolhido por você" : tem ? "reconhecido pelas informações" : ""}</span></span><div class="op-seg pr-cli-seg" role="radiogroup" aria-label="Tipo de cliente">${PR_CLIENTES.map(([k, l]) => `<button type="button" role="radio" data-acao="pr-cliente" data-v="${k}" aria-checked="${P.cliente === k}" aria-pressed="${P.cliente === k}">${l}</button>`).join("")}</div></div>
      <div class="pr-grade"><div class="campo"><label for="pr-adm">${prCliente(P)}</label><input id="pr-adm" class="input" ${P.cliente === "pf" ? "" : 'list="pr-lista-adm"'} value="${esc(P.adm)}" autocomplete="off"><datalist id="pr-lista-adm">${prAdms().map((x) => `<option value="${esc(x.nome)}">`).join("")}</datalist></div>
      ${P.tipo === "scc" ? `<div class="campo"><label for="pr-sis">Sistema que usa hoje</label><input id="pr-sis" class="input" value="${esc(P.sis)}"></div>
      <div class="campo"><label for="pr-obs">Observação da migração</label><input id="pr-obs" class="input" value="${esc(P.obs)}"></div>` : ""}</div></details></section>`;
    const dicas = `<div class="pr-dicas"><b>Como fica a proposta</b><span>Só entra o que veio nas informações. No SCC Online: sem tarifa, sai o slide de tarifas; sem CheckPay, saem os slides do CheckPay; sem app, sai a customização.</span><span>A adesão sai à vista e em 3x com 10%. Para o PDF, abra o PowerPoint e use Arquivo › Salvar como PDF.</span></div>`;
    return cab + `<div class="pr-layout2"><div class="pr-esq">${passo1}${passo2}</div><aside class="pr-dir"><div class="pr-card" id="pr-res">${prResultado()}</div>${dicas}</aside></div>`;
  }
  // De onde veio o cliente: pela primeira demo da ficha e a FUNÇÃO de quem agendou (igual a Oportunidades).
  // Vendedor/gestor agendou = captação direta; outra função (SDR) = prospecção; sem ficha ou sem demo = captação direta.
  const PR_ORIG = { prospeccao: "Prospecção", direta: "Captação direta" };
  function prOrigemFicha(fichaId) {
    if (!fichaId) return "direta";
    const ds = (S.op.demos || []).filter((d) => d.ficha_id === fichaId); if (!ds.length) return "direta";
    const d = ds.find((x) => !x.reagendada_de) || ds[0], pes = d.agendada_por ? (S.op.pessoas || []).find((x) => x.id === d.agendada_por) : null;
    return pes && (pes.funcao === "vendedor" || pes.funcao === "gestor") ? "direta" : "prospeccao";
  }
  const prOrigem = () => (S.pr.origemManual ? S.pr.origem : prOrigemFicha(S.pr.ficha));

  /* ---- página 2: propostas feitas, em cards ---- */
  const fmtMoeda = (n) => "R$ " + n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const PR_COR = { scc: "#2C63DB", scl: "#1F3FD8", app: "#6D3FCF", omp: "#0A8793", wo: "#B4400E", sfp: "#1E7A46" };
  const prValor = (s) => { const m = String(s || "").match(/R\$ ?([\d.]+,\d{2})/); return m ? +m[1].replace(/\./g, "").replace(",", ".") : 0; };
  function prBaseFeitas() { const P = S.pr, o = P.orig || "todas"; return (P.lista || []).filter((p) => o === "todas" || (p.origem || "direta") === o); }
  function telaPropostasFeitas() {
    const P = S.pr; if (!P.lista) return `<div class="cartao vazio">Carregando…</div>`;
    const b = prBaseFeitas(), hj = hojeISO(), mes = hj.slice(0, 7), semana = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
    const doMes = b.filter((p) => String(p.criado_em).slice(0, 7) === mes);
    const ic = { doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', pr: '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6"/>', din: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>' };
    const nomeMes = (k) => new Date(k + "-15T12:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const resumo = [[ic.doc, "#2C63DB", doMes.length, `propostas em ${new Date(hj + "T12:00").toLocaleDateString("pt-BR", { month: "long" })}`], [ic.cal, "#0A8793", b.filter((p) => String(p.criado_em).slice(0, 10) >= semana).length, "nos últimos 7 dias"],
      [ic.pr, "#6D3FCF", new Set(b.map((p) => p.ficha_id || p.administradora)).size, "administradoras"], [ic.din, "#1E7A46", fmtMoeda(doMes.reduce((s, p) => s + prValor(p.mensal), 0)), "em mensalidades propostas no mês"]]
      .map(([i, c, n, l]) => `<div class="pr-res-n"><i style="background:${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg></i><div><b>${n}</b><span>${l}</span></div></div>`).join("");
    const usados = [...new Set(b.map((p) => p.tipo || "scc"))], prodSel = usados.includes(P.prod) ? P.prod : "todos";
    const barra = `<div class="pr-barra"><div class="op-seg" role="group" aria-label="De onde veio o cliente">${[["todas", "Todas"], ["prospeccao", "Prospecção"], ["direta", "Captação direta"]].map(([k, l]) => `<button type="button" data-acao="pr-orig" data-v="${k}" aria-pressed="${(P.orig || "todas") === k}">${l}</button>`).join("")}</div>
      <div class="pr-filtros" role="group" aria-label="Produto">${[["todos", "Todos"], ...usados.map((t) => [t, PR_NOME[t] || "SCC Online"])].map(([k, l]) => `<button type="button" data-acao="pr-prod" data-v="${k}" aria-pressed="${prodSel === k}">${k !== "todos" ? `<i style="background:${PR_COR[k]}"></i>` : ""}${esc(l)}</button>`).join("")}</div>
      <input type="search" id="pr-busca" class="input pr-busca" placeholder="Procurar administradora" value="${esc(P.busca || "")}" aria-label="Procurar administradora"></div>`;
    return `<div class="pr-feitas"><div class="pr-resumo">${resumo}</div>${barra}<div id="pr-cards" class="pr-cards">${prCards()}</div></div>`;
  }
  function prCards() {
    const P = S.pr, b = prBaseFeitas(), q = prSa(P.busca || "").trim(), usados = new Set(b.map((p) => p.tipo || "scc")), prod = usados.has(P.prod) ? P.prod : "todos";
    const l = b.filter((p) => (prod === "todos" || (p.tipo || "scc") === prod) && (!q || prSa(p.administradora).includes(q)));
    if (!l.length) return `<div class="pr-vazio"><b>${q ? "Nada encontrado" : (P.orig || "todas") === "todas" ? "Nenhuma proposta feita ainda" : (P.orig === "prospeccao" ? "Nenhuma proposta de prospecção ainda" : "Nenhuma proposta de captação direta ainda")}</b><span>${q ? "Tente outro nome." : "As propostas que você baixar em Fazer proposta aparecem aqui."}</span></div>`;
    const grupos = new Map(); for (const p of l) { const k = String(p.criado_em).slice(0, 7); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(p); }
    const versao = (p) => { const irmas = (P.lista || []).filter((x) => (x.tipo || "scc") === (p.tipo || "scc") && (p.ficha_id ? x.ficha_id === p.ficha_id : x.administradora === p.administradora)).sort((a, c) => (a.criado_em < c.criado_em ? -1 : 1)); return [irmas.indexOf(p) + 1, irmas.length]; };
    const ficha = (id) => (S.pr.fichas || []).find((f) => f.id === id) || (S.op.lista || []).find((o) => o.ficha_id === id);
    const card = (p) => {
      const t = p.tipo || "scc", d = p.dados || {}, ca = Propostas.calcAdesao(d.adesao || p.adesao), f = p.ficha_id ? ficha(p.ficha_id) : null, [v, nv] = versao(p);
      const tags = [...(d.itens || []).map((i) => i.rotulo.replace(/:$/, "")), d.appCustomizacao && "Customização do app", d.condoconta && "Tarifa CondoConta", d.directbank && "Tarifa DirectBank"].filter(Boolean);
      const dt = String(p.criado_em).slice(0, 10), pes = opPessoa(p.usuario_id), meu = p.usuario_id === S.user.id || S.perfil?.papel === "admin";
      return `<article class="pr-card"><div class="pr-faixa" style="--c:${PR_COR[t]}"><span class="pr-faixa-prod">${esc(PR_NOME[t] || "SCC Online")}</span><h3>${esc(p.administradora)}</h3><span class="pr-faixa-orig">${esc(PR_ORIG[p.origem || "direta"])}</span><span class="pr-faixa-data">${ddmmaaaa(dt)}${f && f.cidade ? ` · ${esc(f.cidade)}${f.uf ? " - " + esc(f.uf) : ""}` : ""}</span></div>
        <div class="pr-corpo"><div class="pr-mensal"><b>${esc(p.mensal || "—")}</b>${p.mensal ? "<span>por mês</span>" : ""}</div>
          <div class="pr-adesao"><span>Adesão</span><b>${ca ? `${esc(ca.vista)} à vista ou ${esc(ca.parcelado)}` : esc(d.adesao || p.adesao || "Não informada")}</b></div>
          <div class="pr-tags">${tags.length ? tags.map((x) => `<span class="pr-tag2">${esc(x)}</span>`).join("") : '<span class="pr-tag2 pr-tag-sem">Sem adicionais</span>'}</div>
          <div class="pr-rodape"><span class="pr-quem"><span class="pr-av">${esc((pes.nome || "?")[0])}</span>${esc(pes.nome)}</span>${nv > 1 ? `<span class="pr-versoes">versão ${v} de ${nv}</span>` : "<span>versão 1</span>"}</div></div>
        <div class="pr-acoes2"><button type="button" class="mini pr-b-baixar" data-acao="pr-baixar" data-id="${p.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>Baixar</button>
          <button type="button" class="mini" data-acao="pr-versao" data-id="${p.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Nova versão</button>
          ${meu ? `<button type="button" class="mini pr-excluir pr-b-lixo" data-acao="pr-excluir" data-id="${p.id}" aria-label="Excluir a proposta de ${esc(p.administradora)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3"/></svg></button>` : ""}</div></article>`;
    };
    return [...grupos].map(([k, ps]) => `<div class="pr-mes">${esc(new Date(k + "-15T12:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }))} · ${ps.length}</div><div class="pr-grade">${ps.map(card).join("")}</div>`).join("");
  }
  function prDados() { const P = S.pr, d = Propostas.lerMensagem(P.msg); return { d, dados: { ...d, produto: PR_NOME[P.tipo], administradora: P.adm.trim(), tipoCliente: P.cliente, sistema: /^sem sistema$/i.test(P.sis.trim()) ? "" : P.sis.trim(), obsMigracao: P.obs.trim() } }; }
  const PR_SIGLA = { scc: "SCC", scl: "SCL", app: "APP", omp: "OMP", wo: "WO", sfp: "SFP" };
  function prAvisos() { // embaixo da caixa: o que não deu para ler e o que falta saber
    const P = S.pr; if (!P.msg.trim()) return "";
    const { d } = prDados(), out = [];
    if (!P.adm) out.push("Diga para qual administradora é a proposta em <b>Corrigir antes de baixar</b>.");
    if (d.naoEntendi.length) out.push(`<b>Não entendi estas linhas, elas não entram:</b> ${d.naoEntendi.map(esc).join(" · ")}`);
    const novos = d.itens.filter((i) => i.novo); if (novos.length) out.push(`Item novo, confira: ${novos.map((i) => esc(i.rotulo.replace(/:$/, ""))).join(", ")}.`);
    return out.map((t) => `<p class="pr-aviso">${t}</p>`).join("");
  }
  function prResultado() {
    const P = S.pr, cor = PR_COR[P.tipo], nomeT = PR_NOME[P.tipo];
    const capa = (h, sub, selo) => `<div class="pr-capa" style="--c:${cor}"><span class="pr-etq"><i></i>${esc(nomeT)}</span><h3>${h}</h3><p>${sub}</p>${selo || ""}</div>`;
    if (!P.msg.trim()) return capa("Sua proposta", "Aparece aqui enquanto você cola as informações.") + `<div class="pr-vazio2"><div class="pr-pap" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><b>Esperando as informações</b><span>Cole na caixa ao lado e a proposta se monta sozinha.</span></div><button type="button" class="pr-baixar" disabled>Baixar PowerPoint</button>`;
    const { d } = prDados(), ca = Propostas.calcAdesao(d.adesao), scc = P.tipo === "scc";
    const f = P.ficha ? (P.fichas || []).find((x) => x.id === P.ficha) || (S.op.lista || []).find((x) => x.ficha_id === P.ficha) : null;
    const sub = [f && f.cidade ? esc(f.cidade) + (f.uf ? " - " + esc(f.uf) : "") : "", P.tipo === "scc" && P.sis ? "usa " + esc(P.sis) : ""].filter(Boolean).join(" · ") || "Confira o nome antes de baixar";
    const selo = P.editado ? '<span class="pr-selo pr-selo-at">Corrigido por você</span>' : P.ficha ? '<span class="pr-selo">Reconhecida pelas informações</span>' : P.cliente === "pf" ? '<span class="pr-selo">Pessoa física</span>' : `<span class="pr-selo pr-selo-at">${P.adm ? "Não achei a ficha" : `${PR_CLI_CAMPO[P.cliente]} não reconhecida`}</span>`;
    const check = d.itens.some((i) => /check ?pay/i.test(i.rotulo)), tar = d.condoconta || d.directbank;
    const tags = [...d.itens.map((i) => [i.rotulo.replace(/:$/, ""), i.valor]), d.appCustomizacao && ["Customização", d.appCustomizacao], d.condoconta && ["CondoConta", d.condoconta.tarifa], d.directbank && ["DirectBank", d.directbank.tarifa]].filter(Boolean);
    const sai = scc ? [!check && "slides do CheckPay", !tar && "slide de tarifas", !d.appCustomizacao && "customização do app"].filter(Boolean) : [];
    const n = 19 - (check ? 0 : 2) - (tar ? 0 : 1);
    const sisA = prSa(P.sis.trim()), semSis = !sisA || /^(sem sistema|nenhum|nao tem|nao usa|nao sei|planilha)/.test(sisA), ehSuper = /superl[oó]?gica/.test(sisA);
    const imp = P.tipo !== "scc" ? "" : semSis ? "sem o passo de conversão" : ehSuper ? "conversão da Superlógica" : P.sis.trim() ? `estudo de conversão do ${esc(P.sis.trim())}` : "";
    const anteriores = P.ficha ? prDaFicha(P.ficha).filter((x) => (x.tipo || "scc") === P.tipo) : [];
    const o = prOrigem(), semMod = P.modelosInfo?.[P.tipo] === null;
    return capa(esc(P.adm || "Administradora não identificada"), sub, selo) + `<div class="pr-corpo2">
      <div class="pr-mens"><small>Mensalidade</small><b>${esc(d.mensal || "—")}</b>${d.mensal ? "<span> por mês</span>" : ""}${d.notaMensal ? `<em>${esc(d.notaMensal)}</em>` : ""}</div>
      <div class="pr-ades">${ca ? `<div><span>Adesão à vista</span><b>${esc(ca.vista)}</b></div><div><span>Ou em 3x (com 10%)</span><b>${esc(ca.parcelado)}</b></div>` : `<div class="pr-ades-1"><span>Adesão</span><b>${esc(d.adesao || "Não veio nas informações")}</b></div>`}</div>
      ${tags.length ? `<div><div class="pr-sec">Adicionais</div><div class="pr-tags">${tags.map(([r, v]) => `<span class="pr-tag2">${esc(r)} · ${esc(v)}</span>`).join("")}</div></div>` : ""}
      ${scc ? `<div class="pr-nsl"><b>${n}</b><span>slides${sai.length ? ` · saem: ${esc(sai.join(", "))}` : " · com tudo"}${imp ? `<br>Implementação: ${imp}` : ""}</span></div>` : `<div class="pr-nsl"><span>Os slides vêm do modelo de ${esc(nomeT)}. O sistema coloca o nome e os valores; se sobrar algum "xxx", ele avisa.</span></div>`}
      ${anteriores.length ? `<p class="t12 fraco" style="margin:0">Já tem ${anteriores.length === 1 ? "1 proposta" : anteriores.length + " propostas"} de ${esc(nomeT)} para ela (a última em ${ddmmaaaa(String(anteriores[0].criado_em).slice(0, 10))}). Esta vira a versão ${anteriores.length + 1}.</p>` : ""}
      <div><div class="pr-sec">De onde veio o cliente <span class="pr-sec-obs">${P.origemManual ? "escolhido por você" : P.ficha ? "pela demo da ficha" : "sem ficha: confira"}</span></div><div class="op-seg pr-orig" role="radiogroup" aria-label="De onde veio o cliente">${Object.entries(PR_ORIG).map(([k, l]) => `<button type="button" role="radio" data-acao="pr-origem" data-v="${k}" aria-checked="${o === k}" aria-pressed="${o === k}">${l}</button>`).join("")}</div></div>
      ${P.feita ? `<div class="pr-pronta"><span><b>Proposta pronta.</b> Já está nas propostas feitas.</span><button type="button" class="mini" data-acao="pr-aba" data-v="feitas">Ver</button></div>` : ""}
      </div><button type="button" class="pr-baixar" data-acao="pr-gerar" ${P.gerando || !P.adm || semMod ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>${P.gerando ? "Montando…" : semMod ? `Falta o modelo de ${esc(nomeT)}` : "Baixar PowerPoint"}</button>`;
  }
  function prAtualizar() { const r = $("#pr-res"); if (!r) return; r.innerHTML = prResultado(); const tem = !!S.pr.msg.trim(); const d = $(".pr-dica"); if (d) d.hidden = tem; const n = $("#pr-num2"); if (n) n.classList.toggle("pr-num-ok", tem); const av = $("#pr-avisos"); if (av) av.innerHTML = prAvisos(); }
  function prDetectar() {
    const P = S.pr; if (P.editado) return;
    if (!P.clienteManual) P.cliente = prClienteDaMensagem(P.msg, P.tipoManual ? P.tipo : prTipoDaMensagem(P.msg));
    const t = P.msg.trim() ? Propostas.lerMensagem(P.msg).titulo : "", a = P.cliente === "pf" ? null : prAcharAdm(t || P.msg, !!t); // com o nome escrito na mensagem, procura só por ele
    P.ficha = a ? a.id : null; P.adm = a ? a.nome : t || ""; P.sis = a ? a.sis : "";
    for (const [id, v] of [["#pr-adm", P.adm], ["#pr-sis", P.sis]]) { const el = $(id); if (el && document.activeElement !== el) el.value = v; }
    const det = $(".pr-corrigir"); if (det && P.msg.trim() && !P.adm) det.open = true;
  }
  async function prModelo(tipo) {
    const P = S.pr; if (P.modelos[tipo]) return P.modelos[tipo];
    const info = P.modelosInfo?.[tipo]; if (!info) throw new Error("modelo not found");
    const { data, error } = await sb.storage.from("propostas").download(info.arquivo); if (error) throw error;
    P.modelos[tipo] = await data.arrayBuffer(); return P.modelos[tipo];
  }
  function prBaixar(blob, nome) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome + ".pptx"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
  async function prMontar(dados, tipo) {
    const r = await Propostas.gerarProposta(await prModelo(tipo || "scc"), dados, { JSZip: window.JSZip, tipo: "blob" });
    prBaixar(new Blob([r.arquivo], { type: "application/vnd.openxmlformats-officedocument.presentationml.presentation" }), r.nome);
    return r;
  }
  async function prGerar() {
    const P = S.pr; if (P.gerando) return;
    const { d, dados } = prDados(); if (!dados.administradora) { toast("Diga para qual administradora é a proposta."); return; }
    if (!d.mensal && !d.adesao && !d.itens.length) { toast("Não achei valores. Confira se colou as informações da proposta, com adesão e mensalidade."); return; }
    P.gerando = true; prAtualizar();
    try {
      const r = await prMontar(dados, P.tipo);
      const { error } = await sb.from("propostas").insert({ tipo: P.tipo, origem: prOrigem(), ficha_id: P.ficha, administradora: dados.administradora, mensagem: P.msg, dados, mensal: d.mensal || null, adesao: d.adesao || null, slides: r.slides, usuario_id: S.user.id });
      if (error) { console.error(error); toast("O PowerPoint baixou, mas não deu para salvar no histórico."); }
      else { P.feita = true; toast(r.avisos.length ? "Proposta pronta. " + r.avisos.join(" ") : "Proposta pronta e salva."); }
      await carregarPropostas();
    } catch (e) { console.error(e); toast(/not.?found|404|Object/i.test(String(e?.message || e)) ? "O modelo da proposta ainda não foi enviado." : "Não deu para montar a proposta. Tente de novo."); }
    finally { P.gerando = false; if (S.view === "propostas") prAtualizar(); }
  }
  async function prEnviarModelo(arq) {
    const P = S.pr; if (!arq) return;
    if (!/\.pptx$/i.test(arq.name)) { toast("Envie um arquivo do PowerPoint (.pptx)."); return; }
    P.enviando = true; render();
    try {
      const buf = await arq.arrayBuffer();
      await Propostas.gerarProposta(buf, { ...Propostas.lerMensagem("SCC Online:\nAdesão: R$ 1,00\nMensalidade: R$ 1,00"), administradora: "Teste" }, { JSZip: window.JSZip, tipo: "uint8array" }); // confere se o modelo funciona antes de trocar
      const { error } = await sb.storage.from("propostas").upload(prArquivo(P.tipo), arq, { upsert: true, contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
      if (error) throw error;
      P.modelos[P.tipo] = buf; toast(`Modelo de ${PR_NOME[P.tipo]} salvo.`); await carregarPropostas();
    } catch (e) { console.error(e); toast("Não deu para usar esse arquivo como modelo. Envie uma proposta pronta no formato da PRG."); }
    finally { P.enviando = false; render(); }
  }
  app.addEventListener("input", (ev) => {
    const t = ev.target, P = S.pr;
    if (t.id === "pr-busca") { P.busca = t.value; const c = $("#pr-cards"); if (c) c.innerHTML = prCards(); return; }
    if (t.id === "pr-msg") {
      const cliAntes = P.cliente;
      P.msg = t.value; P.editado = false; P.feita = false; P.origemManual = false; if (!P.msg.trim()) P.clienteManual = false; prDetectar();
      const tipo = P.tipoManual ? P.tipo : prTipoDaMensagem(P.msg);
      if (tipo !== P.tipo || P.cliente !== cliAntes || (!P.msg.trim()) !== (!$("#pr-res")?.innerHTML.trim())) { // trocou o produto: redesenha e volta o cursor para o texto
        P.tipo = tipo; const pos = t.selectionStart; render(); const n = $("#pr-msg"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } return;
      }
      prAtualizar(); return;
    }
    if (t.id === "pr-adm" || t.id === "pr-sis" || t.id === "pr-obs") {
      P.editado = true; P[t.id.slice(3)] = t.value;
      if (t.id === "pr-adm") { const a = prAdms().find((x) => prSa(x.nome) === prSa(t.value)); P.ficha = a ? a.id : null; if (a && $("#pr-sis") && !$("#pr-sis").value) { P.sis = a.sis; $("#pr-sis").value = a.sis; } }
      prAtualizar();
    }
  });
  app.addEventListener("change", (ev) => { if (ev.target.id === "pr-modelo") prEnviarModelo(ev.target.files[0]); });
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || !b.dataset.acao.startsWith("pr-")) return;
    if (b.dataset.acao === "pr-gerar") prGerar();
    else if (b.dataset.acao === "pr-aba") { S.pr.aba = b.dataset.v; render(); window.scrollTo(0, 0); }
    else if (b.dataset.acao === "pr-orig") { S.pr.orig = b.dataset.v; S.pr.prod = "todos"; render(); }
    else if (b.dataset.acao === "pr-origem") { S.pr.origem = b.dataset.v; S.pr.origemManual = true; prAtualizar(); }
    else if (b.dataset.acao === "pr-prod") { S.pr.prod = b.dataset.v; render(); }
    else if (b.dataset.acao === "pr-versao") { // nova versão: volta para Fazer proposta com a mensagem e a administradora dessa proposta
      const p = (S.pr.lista || []).find((x) => String(x.id) === b.dataset.id); if (!p) return;
      Object.assign(S.pr, { aba: "fazer", msg: p.mensagem || "", adm: p.administradora, sis: p.dados?.sistema || "", obs: p.dados?.obsMigracao || "", ficha: p.ficha_id, editado: true, tipo: p.tipo || "scc", tipoManual: true, cliente: p.dados?.tipoCliente || (p.tipo === "scl" ? "imob" : p.tipo === "wo" ? "constr" : "adm"), clienteManual: true, feita: false, origem: p.origem || "direta", origemManual: true });
      render(); window.scrollTo(0, 0); setTimeout(() => $("#pr-msg")?.focus(), 50); toast("Mude os valores na mensagem e baixe: vira uma versão nova.");
    }
    else if (b.dataset.acao === "pr-tipo") { S.pr.tipo = b.dataset.v; S.pr.tipoManual = true; if (!S.pr.clienteManual) S.pr.cliente = prClienteDaMensagem(S.pr.msg, S.pr.tipo); render(); }
    else if (b.dataset.acao === "pr-cliente") {
      const P = S.pr; P.cliente = b.dataset.v; P.clienteManual = true;
      if (P.cliente === "pf" && P.ficha) { P.ficha = null; } // pessoa física não tem ficha de empresa
      render(); $("#pr-adm")?.focus();
    }
    else if (b.dataset.acao === "pr-baixar") {
      const p = (S.pr.lista || []).find((x) => String(x.id) === b.dataset.id); if (!p) return;
      b.disabled = true; try { await prMontar({ ...p.dados, produto: PR_NOME[p.tipo] || "SCC Online", administradora: p.administradora }, p.tipo || "scc"); } catch (e) { console.error(e); toast("Não deu para montar de novo."); } finally { b.disabled = false; }
    } else if (b.dataset.acao === "pr-excluir") { // dois cliques: o primeiro pede confirmação no próprio botão
      if (!b.dataset.conf) { const antes = b.innerHTML; b.dataset.conf = "1"; b.textContent = "Confirmar exclusão"; b.classList.add("pr-excluir-conf"); setTimeout(() => { if (b.isConnected) { delete b.dataset.conf; b.innerHTML = antes; b.classList.remove("pr-excluir-conf"); } }, 4000); return; }
      b.disabled = true;
      const { error } = await sb.from("propostas").delete().eq("id", +b.dataset.id);
      if (error) { console.error(error); toast("Não deu para excluir."); b.disabled = false; return; }
      S.pr.lista = (S.pr.lista || []).filter((x) => String(x.id) !== b.dataset.id); toast("Proposta excluída."); renderDados();
    } else if (b.dataset.acao === "pr-nova") { // vindo de Oportunidades: já com a administradora
      const o = (S.op.lista || []).find((x) => x.ficha_id === b.dataset.id);
      Object.assign(S.pr, { aba: "fazer", feita: false, origemManual: false, msg: "", adm: o?.nome || "", sis: o?.sistema || "", obs: "", ficha: b.dataset.id, editado: true, tipo: "scc", tipoManual: false, cliente: "adm", clienteManual: false });
      S.voltarAtivo = true; S.view = "propostas"; render(); setTimeout(() => $("#pr-msg")?.focus(), 50);
    }
  });

  /* ------------------------------------------------- Indicadores Comerciais */
  // Central de indicadores para a gestão. Nada é digitado aqui além das metas: tudo sai dos registros de contato,
  // das demonstrações (tabela demos, preenchida pelos gatilhos), do histórico de etapas dos negócios e dos contratos.
  // Cada número conta para quem fez aquela parte: a SDR liga e agenda; o vendedor apresenta e fecha;
  // o Matheus (gestor) só aparece com as demos que apresentou cobrindo as férias do Leonardo.
  S.ind = { per: "mes", ref: hojeISO(), ini: "", fim: "", resp: "todos", graf: "vol", bar: "tent", tab: "resp", d: null, carregando: false, em: 0, erro: false, drill: null, metas: false, salvando: false };
  const IND_METAS = [
    ["ligacoes_dia", "Tentativas de contato por dia", "SDR"], ["ligacoes_semana", "Tentativas de contato por semana", "SDR"], ["ligacoes_mes", "Tentativas de contato por mês", "SDR"],
    ["contatos_mes", "Contatos efetivados por mês", "SDR"], ["demos_agendadas_semana", "Demos agendadas por semana", "SDR"], ["demos_agendadas_mes", "Demos agendadas por mês", "SDR"],
    ["demos_realizadas_mes", "Demos realizadas por mês", "Vendedor"], ["contratos_mes", "Contratos por mês", "Vendedor"],
    ["conv_lig_demo", "Conversão desejada: tentativas → demo (%)", "SDR"], ["conv_demo_contrato", "Conversão desejada: demo → contrato (%)", "Vendedor"],
  ];
  const IND_CORES = ["#087CF0", "#0D2854", "#39C8FF", "#5B7FBF", "#2FA6A0", "#B98A2E", "#8FA8D6", "#C2473D", "#9AA6BD"];
  const ehGestao = () => S.perfil?.papel === "admin" || S.perfil?.funcao === "gestor";
  const pct = (a, b) => (b ? (a / b) * 100 : NaN);
  const fP = (v) => (isFinite(v) ? v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%" : "–");
  const f1 = (v) => (isFinite(v) ? v.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "–");
  const primeiroNome = (n) => String(n || "").trim().split(/\s+/)[0] || "";
  const diaSP = (ts) => (ts ? localSP(ts).slice(0, 10) : "");
  const diaUtil = (iso) => ![0, 6].includes(isoData(iso).getUTCDay());
  function uteisEntre(a, b) { let n = 0; for (let d = a; d <= b; d = somaDias(d, 1)) if (diaUtil(d)) n++; return n; }
  const fimDoMes = (iso) => { const d = isoData(iso.slice(0, 8) + "01"); d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(0); return d.toISOString().slice(0, 10); };
  const somaMeses = (iso, n) => { const d = isoData(iso.slice(0, 8) + "01"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };

  // o período escolhido e o período de comparação (mesmo tamanho, logo antes)
  function indPeriodo() {
    const I = S.ind, hj = hojeISO();
    let ini, fim, nome, cmpIni, cmpFim;
    if (I.per === "dia") { ini = fim = I.ref; nome = I.ref === hj ? "Hoje" : ddmmaaaa(I.ref); let p = somaDias(ini, -1); while (!diaUtil(p)) p = somaDias(p, -1); cmpIni = cmpFim = p; }
    else if (I.per === "semana") { ini = segundaDe(I.ref); fim = somaDias(ini, 6); nome = `Semana de ${ddmm(ini)} a ${ddmm(somaDias(ini, 4))}`; cmpIni = somaDias(ini, -7); cmpFim = somaDias(fim, -7); }
    else if (I.per === "mes") { ini = I.ref.slice(0, 8) + "01"; fim = fimDoMes(ini); const m = MESES[+ini.slice(5, 7) - 1]; nome = `${m[0].toUpperCase() + m.slice(1)} de ${ini.slice(0, 4)}`; cmpIni = somaMeses(ini, -1); cmpFim = fimDoMes(cmpIni); }
    else if (I.per === "ano") { ini = I.ref.slice(0, 4) + "-01-01"; fim = I.ref.slice(0, 4) + "-12-31"; nome = `Ano de ${ini.slice(0, 4)}`; cmpIni = (+ini.slice(0, 4) - 1) + "-01-01"; cmpFim = (+ini.slice(0, 4) - 1) + "-12-31"; }
    else { ini = I.ini || somaDias(hj, -29); fim = I.fim || hj; if (ini > fim) [ini, fim] = [fim, ini]; const n = Math.round((isoData(fim) - isoData(ini)) / 864e5) + 1; nome = `${ddmmaaaa(ini)} a ${ddmmaaaa(fim)}`; cmpFim = somaDias(ini, -1); cmpIni = somaDias(ini, -n); }
    // período em andamento: compara só até o mesmo ponto (ex.: 1 a 26/11 com 1 a 26/10)
    const corre = fim >= hj && ini <= hj, ate = corre ? hj : fim;
    if (corre && I.per !== "dia") { const dias = Math.round((isoData(hj) - isoData(ini)) / 864e5); const lim = I.per === "mes" ? somaDias(cmpIni, dias) : I.per === "ano" ? somaDias(cmpIni, dias) : somaDias(cmpIni, dias); if (lim < cmpFim) cmpFim = lim; }
    return { ini, fim, ate, nome, cmpIni, cmpFim, corre };
  }

  async function carregarIndicadores(silencioso) {
    const I = S.ind; if (I.carregando) return; I.carregando = true; I.erro = false;
    if (!silencioso) renderDados();
    try {
      const [regs, demos, fichas, negocios, hist, etapas, funis, metas, pessoas, props, ops, base] = await Promise.all([
        tudo(() => sb.from("registros").select("id,ficha_id,usuario_id,data,tipo,detalhe,canal,criado_em").neq("tipo", "anotacao").order("id"), "ind-regs"),
        tudo(() => sb.from("demos").select("id,ficha_id,usuario_id,agendada_por,agendada_em,demo_em,status,realizada_em,apresentador,reagendada_de,origem").order("id"), "ind-demos"),
        tudo(() => sb.from("fichas").select("id,usuario_id,nome,cidade,uf,sistema,qtd_condominios,responsavel,criado_em,demo_formato").order("id"), "ind-fichas"),
        tudo(() => sb.from("negocios").select("id,ficha_id,funil_id,etapa_id,status").order("id"), "ind-neg"),
        tudo(() => sb.from("negocio_etapas").select("negocio_id,etapa_id,em").order("id"), "ind-hist"),
        sb.from("etapas").select("id,funil_id,ordem,nome"), sb.from("funis").select("id,sigla,nome"),
        sb.from("metas_comerciais").select("chave,valor"), sb.from("perfis").select("id,nome,funcao,papel").eq("aprovado", true).order("nome"),
        sb.from("propostas").select("id,ficha_id,administradora,tipo,origem,mensal,criado_em").order("criado_em").limit(5000),
        sb.from("oportunidades").select("ficha_id,situacao"),
        sb.from("acumulado_base").select("usuario_id,ate,tentativas,prospectadas"),
      ]);
      for (const r of [etapas, funis, metas, pessoas]) if (r.error) throw r.error;
      I.d = montarBase({ regs, demos, fichas, negocios, hist, etapas: etapas.data || [], funis: funis.data || [], metas: metas.data || [], pessoas: pessoas.data || [], props: props.error ? [] : props.data || [], ops: ops.error ? [] : ops.data || [] });
      I.d.demosRaw = demos; I.base = base.error ? [] : base.data || [];
      I.em = Date.now();
    } catch (e) { console.error(e); I.erro = true; if (!silencioso) toast("Não deu para carregar os indicadores. Tente de novo."); }
    finally { I.carregando = false; if (S.view === "indicadores" || (S.view === "inicio" && ehGestor())) renderDados(); }
  }

  // organiza o que veio do banco uma vez por carga
  function montarBase(b) {
    const fichaPorId = new Map(b.fichas.map((f) => [f.id, f]));
    const scc = b.funis.find((f) => f.sigla === "SCC")?.id;
    const ordemEtapa = new Map(b.etapas.filter((e) => e.funil_id === scc).map((e) => [e.id, e.ordem]));
    const negPorId = new Map(b.negocios.filter((n) => n.funil_id === scc).map((n) => [n.id, n]));
    // propostas enviadas: as feitas na página Propostas, uma por administradora (a primeira manda a data; versões novas não contam de novo).
    // A situação vem de Oportunidades e dos contratos: fechou/contrato = virou contrato; negou = recusada; o resto = em aberto.
    const sitOp = new Map(b.ops.map((o) => [o.ficha_id, o.situacao]));
    const temContrato = new Set(b.regs.filter((r) => r.tipo === "contrato").map((r) => r.ficha_id));
    const propostas = new Map();
    for (const p of b.props) {
      const k = p.ficha_id || "nome:" + String(p.administradora || "").trim().toLowerCase(), dia = diaSP(p.criado_em), at = propostas.get(k);
      if (!at) propostas.set(k, { ficha_id: p.ficha_id, administradora: p.administradora, enviada: dia, versoes: 1, tipo: p.tipo, origem: p.origem });
      else { at.versoes++; if (dia < at.enviada) at.enviada = dia; }
    }
    for (const p of propostas.values()) { const sit = p.ficha_id ? sitOp.get(p.ficha_id) : null; p.situacao = (p.ficha_id && temContrato.has(p.ficha_id)) || sit === "fechou" ? "contrato" : sit === "negou" ? "recusada" : "aberta"; }
    // demos: cada agendamento original e a cadeia de reagendamentos até a situação final
    const demoPorId = new Map(b.demos.map((d) => [d.id, d]));
    const raiz = (d) => { let x = d, i = 0; while (x.reagendada_de && demoPorId.has(x.reagendada_de) && i++ < 20) x = demoPorId.get(x.reagendada_de); return x; };
    const finalDe = new Map(); // id da raiz -> última da cadeia
    for (const d of b.demos) { const r = raiz(d); const at = finalDe.get(r.id); if (!at || d.id > at.id) finalDe.set(r.id, d); }
    for (const d of b.demos) { d.raiz = raiz(d); d.dia = diaSP(d.demo_em); d.agDia = diaSP(d.agendada_em); }
    const ultimaRealizada = new Map(); // ficha -> quem apresentou a última demo
    for (const d of b.demos) if (d.status === "realizada") { const u = ultimaRealizada.get(d.ficha_id); if (!u || d.realizada_em > u.realizada_em) ultimaRealizada.set(d.ficha_id, d); }
    const primeiroContato = new Map();
    const regs = b.regs.filter((r) => LIGACAO.has(r.tipo) || ["demo_realizada", "contrato"].includes(r.tipo));
    for (const r of regs) if (LIGACAO.has(r.tipo)) { const p = primeiroContato.get(r.ficha_id); if (!p || r.data < p) primeiroContato.set(r.ficha_id, r.data); }
    const metas = Object.fromEntries(b.metas.filter((m) => m.valor != null).map((m) => [m.chave, +m.valor]));
    // responsáveis: as contas do time e quem apresentou demo sem ter conta (o Matheus)
    const pessoas = b.pessoas.map((p) => ({ k: "u:" + p.id, id: p.id, nome: p.nome, curto: primeiroNome(p.nome), funcao: p.funcao || "sdr" }));
    for (const d of b.demos) { const n = primeiroNome(d.apresentador); if (n && !pessoas.some((p) => p.curto.toLowerCase() === n.toLowerCase())) pessoas.push({ k: "a:" + n, id: null, nome: n, curto: n, funcao: n.toLowerCase() === "matheus" ? "gestor" : "vendedor" }); }
    return { ...b, regs, fichaPorId, propostas: [...propostas.values()], demoPorId, finalDe, ultimaRealizada, primeiroContato, metas, pessoas };
  }

  // quem está filtrado: conta da SDR, conta do vendedor, ou alguém que só aparece como apresentador
  function indQuem() {
    const D = S.ind.d, k = S.ind.resp;
    if (k === "todos" || !D) return { todos: true, papel: "equipe" };
    const p = D.pessoas.find((x) => x.k === k); if (!p) return { todos: true, papel: "equipe" };
    const papel = p.funcao === "vendedor" ? "vendedor" : p.funcao === "gestor" ? "gestor" : p.funcao === "pos_vendas" ? "pos" : "sdr";
    return { todos: false, papel, id: p.id, nome: p.nome, curto: p.curto };
  }
  const apresentou = (Q, nome) => Q.todos || primeiroNome(nome).toLowerCase() === Q.curto.toLowerCase();
  const apresDaFicha = (D, fichaId) => D.ultimaRealizada.get(fichaId)?.apresentador || "Leonardo";

  // todos os números de um período para quem está filtrado
  function indCalcular(ini, fim, ate) {
    const D = S.ind.d, Q = indQuem(), hj = hojeISO();
    const regOk = (r) => Q.todos || r.usuario_id === Q.id;
    const noP = (d) => d && d >= ini && d <= fim;
    const tent = D.regs.filter((r) => LIGACAO.has(r.tipo) && noP(r.data) && regOk(r));
    const cont = tent.filter((r) => r.tipo !== "sem_contato");
    const agendadas = D.demos.filter((d) => !d.reagendada_de && d.agendada_em && noP(d.agDia) && (Q.todos || d.agendada_por === Q.id));
    const reag = D.demos.filter((d) => d.reagendada_de && noP(d.agDia) && (Q.todos || d.agendada_por === Q.id || d.raiz.agendada_por === Q.id));
    const realizadas = D.demos.filter((d) => d.status === "realizada" && noP(d.realizada_em) && (Q.papel === "sdr" ? d.raiz.agendada_por === Q.id : apresentou(Q, d.apresentador)));
    // demos que deveriam ter acontecido no período (data da demo já passou): para o comparecimento
    const previstas = D.demos.filter((d) => d.status !== "reagendada" && noP(d.status === "realizada" ? d.realizada_em : d.dia) && (d.status === "realizada" ? d.realizada_em : d.dia) <= hj
      && (Q.todos || (Q.papel === "sdr" ? d.raiz.agendada_por === Q.id : apresentou(Q, d.apresentador))));
    const naoFeitas = previstas.filter((d) => d.status === "nao_realizada"), semResultado = previstas.filter((d) => d.status === "agendada" && d.dia < hj);
    const contratos = D.regs.filter((r) => r.tipo === "contrato" && noP(r.data) && (Q.todos || (Q.papel !== "sdr" && apresentou(Q, apresDaFicha(D, r.ficha_id)))));
    const propostas = D.propostas.filter((p) => noP(p.enviada) && (Q.todos || (Q.papel !== "sdr" && p.ficha_id && apresentou(Q, apresDaFicha(D, p.ficha_id)))));
    const vale = Q.todos || Q.papel === "sdr";
    return {
      tent: vale ? tent : [], lig: vale ? tent.filter((r) => r.canal === "ligacao") : [], cont: vale ? cont : [], semContato: vale ? tent.filter((r) => r.tipo === "sem_contato") : [],
      neg: vale ? tent.filter((r) => r.tipo === "negativa") : [], agendadas: Q.papel === "vendedor" || Q.papel === "gestor" ? D.demos.filter((d) => !d.reagendada_de && d.agendada_em && noP(d.agDia) && apresentou(Q, (D.finalDe.get(d.id) || d).apresentador)) : agendadas,
      reag, realizadas, previstas, naoFeitas, semResultado, contratos, propostas, ini, fim, ate: ate || fim, Q,
      uteis: uteisEntre(ini, ate || fim),
    };
  }

  // a situação final de cada demo agendada no período (segue a cadeia de reagendamentos)
  function situacaoDemo(D, d) {
    const f = D.finalDe.get(d.raiz.id) || d, hj = hojeISO();
    if (f.status === "realizada") return "Realizada";
    if (f.status === "nao_realizada") return "Não aconteceu";
    if (f.status === "agendada" && f.dia && f.dia >= hj) return "Ainda vai acontecer";
    return "Aguardando resultado";
  }

  // funil por empresa: cada administradora conta uma vez, em todas as etapas que alcançou até o fim do período
  function indFunil(M) {
    const D = S.ind.d, Q = M.Q, fim = M.ate;
    const set = new Set([...M.tent.map((r) => r.ficha_id), ...M.agendadas.map((d) => d.ficha_id), ...M.realizadas.map((d) => d.ficha_id), ...M.contratos.map((r) => r.ficha_id), ...M.propostas.map((p) => p.ficha_id).filter((id) => D.ultimaRealizada.has(id))]);
    const regsAte = new Map();
    for (const r of D.regs) if (r.data <= fim && set.has(r.ficha_id)) { if (!regsAte.has(r.ficha_id)) regsAte.set(r.ficha_id, []); regsAte.get(r.ficha_id).push(r); }
    const demosAte = new Map();
    for (const d of D.demos) if (set.has(d.ficha_id) && ((d.agDia && d.agDia <= fim) || (d.realizada_em && d.realizada_em <= fim))) { if (!demosAte.has(d.ficha_id)) demosAte.set(d.ficha_id, []); demosAte.get(d.ficha_id).push(d); }
    const propAte = new Set(D.propostas.filter((p) => p.enviada <= fim).map((p) => p.ficha_id));
    const E = { abord: 0, contato: 0, interesse: 0, agend: 0, realiz: 0, prop: 0, ctr: 0 }, ids = { abord: [], contato: [], interesse: [], agend: [], realiz: [], prop: [], ctr: [] };
    for (const id of set) {
      const rs = regsAte.get(id) || [], ds = demosAte.get(id) || [];
      // proposta e contrato só entram no funil de quem teve demo realizada (propostas sem demo ficam fora do funil)
      const realiz = ds.some((d) => d.status === "realizada" && d.realizada_em <= fim);
      const ctrReg = rs.some((r) => r.tipo === "contrato");
      const prop = realiz && (ctrReg || propAte.has(id)), ctr = realiz && ctrReg;
      const agend = realiz || ds.length > 0 || rs.some((r) => r.tipo === "demo_agendada");
      const interesse = agend || rs.some((r) => r.tipo === "conversou");
      const contato = interesse || rs.some((r) => r.tipo === "negativa");
      const marca = (k, v) => { if (v) { E[k]++; ids[k].push(id); } };
      marca("abord", true); marca("contato", contato); marca("interesse", interesse); marca("agend", agend); marca("realiz", realiz); marca("prop", prop); marca("ctr", ctr);
    }
    let etapas = [["abord", "Empresas abordadas"], ["contato", "Contato efetivado"], ["interesse", "Conversa com interesse"], ["agend", "Demo agendada"], ["realiz", "Demo realizada"], ["prop", "Proposta enviada"], ["ctr", "Contrato fechado"]];
    if (Q.papel === "sdr") etapas = etapas.slice(0, 5);
    if (Q.papel === "vendedor" || Q.papel === "gestor") etapas = etapas.slice(3);
    return etapas.map(([k, l]) => ({ k, l, n: E[k], ids: ids[k] }));
  }

  // séries no tempo: dia a dia (até 45 dias), semana a semana (até ~7 meses) ou mês a mês
  function indSerie(M) {
    const ini = M.ini, fim = M.ate, dias = Math.round((isoData(fim) - isoData(ini)) / 864e5) + 1;
    const passo = dias <= 45 ? "dia" : dias <= 215 ? "semana" : "mes";
    const chave = (d) => (passo === "dia" ? d : passo === "semana" ? segundaDe(d) : d.slice(0, 7) + "-01");
    const pontos = new Map();
    for (let d = passo === "semana" ? segundaDe(ini) : passo === "mes" ? ini.slice(0, 8) + "01" : ini; d <= fim; d = passo === "dia" ? somaDias(d, 1) : passo === "semana" ? somaDias(d, 7) : somaMeses(d, 1)) {
      if (passo === "dia" && !diaUtil(d) && !M.tent.some((r) => r.data === d)) continue;
      pontos.set(d, { tent: 0, cont: 0, ag: 0, real: 0, ctr: 0 });
    }
    const soma = (d, k) => { const p = pontos.get(chave(d)); if (p) p[k]++; };
    M.tent.forEach((r) => soma(r.data, "tent")); M.cont.forEach((r) => soma(r.data, "cont")); M.agendadas.forEach((d) => soma(d.agDia, "ag")); M.realizadas.forEach((d) => soma(d.realizada_em, "real")); M.contratos.forEach((r) => soma(r.data, "ctr"));
    const rot = (d) => (passo === "dia" ? ddmm(d) : passo === "semana" ? ddmm(d) : MESES[+d.slice(5, 7) - 1].slice(0, 3));
    return { passo, pontos: [...pontos.entries()].map(([d, v]) => ({ d, r: rot(d), ...v })) };
  }

  /* ---- desenho: gráficos em SVG (largura fixa no viewBox, sem biblioteca) */
  function svgLinha(serie, chaves, nomes, cores, taxa) {
    const W = 640, H = 240, pl = 40, pr = 12, pt = 14, pb = 28, n = serie.length;
    if (!n) return '<p class="fraco t13">Sem dados no período.</p>';
    const val = (p, k) => (taxa ? (k === "tc" ? pct(p.cont, p.tent) : pct(p.ag, p.tent)) || 0 : p[k]);
    const mx = Math.max(1, ...serie.flatMap((p) => chaves.map((k) => val(p, k)))) * 1.12;
    const X = (i) => pl + (n < 2 ? (W - pl - pr) / 2 : (i * (W - pl - pr)) / (n - 1)), Y = (v) => pt + (H - pt - pb) * (1 - v / mx);
    let g = "";
    for (let k = 0; k <= 4; k++) { const v = (mx * k) / 4; g += `<line x1="${pl}" x2="${W - pr}" y1="${Y(v)}" y2="${Y(v)}" class="bi-grade"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" class="bi-eixo">${taxa ? Math.round(v) + "%" : mx < 10 ? f1(v) : fmtN(Math.round(v))}</text>`; }
    const passo = Math.ceil(n / 10);
    serie.forEach((p, i) => { if (i % passo === 0 || i === n - 1) g += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="bi-eixo">${esc(p.r)}</text>`; });
    const linhas = chaves.map((k, j) => { const d = serie.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(val(p, k)).toFixed(1)}`).join("");
      return (j === 0 && !taxa ? `<path d="${d}L${X(n - 1)},${Y(0)}L${X(0)},${Y(0)}Z" class="in-area"/>` : "") + `<path d="${d}" pathLength="1" class="in-linha" style="stroke:${cores[j]}"/>` + serie.map((p, i) => `<circle cx="${X(i)}" cy="${Y(val(p, k))}" r="3.5" style="fill:${cores[j]}" class="in-ponto"><title>${esc(p.r)} · ${nomes[j]}: ${taxa ? fP(val(p, k)) : fmtN(val(p, k))}</title></circle>`).join(""); }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" class="in-svg" role="img" aria-label="${esc(nomes.join(" e "))} ao longo do período">${g}${linhas}</svg>`;
  }
  function svgBarras(itens) { // [rótulo, atual, anterior]
    const W = 640, H = 240, pl = 34, pb = 28, pt = 16, n = itens.length; if (!n) return '<p class="fraco t13">Sem dados no período.</p>';
    const mx = Math.max(1, ...itens.flatMap((i) => [i[1], i[2]])) * 1.15, cw = (W - pl) / n, bw = Math.min(28, cw * 0.32), Y = (v) => pt + (H - pt - pb) * (1 - v / mx);
    let g = "";
    for (let k = 0; k <= 4; k++) { const v = (mx * k) / 4; g += `<line x1="${pl}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" class="bi-grade"/><text x="${pl - 6}" y="${Y(v) + 4}" text-anchor="end" class="bi-eixo">${mx < 10 ? f1(v) : Math.round(v)}</text>`; }
    itens.forEach(([r, a, b], i) => { const cx = pl + cw * i + cw / 2, b0 = H - pb;
      g += `<rect x="${cx - bw - 2}" y="${Y(b)}" width="${bw}" height="${Math.max(0, b0 - Y(b))}" rx="4" class="in-barra in-barra-ant"><title>${esc(r)} · período anterior: ${fmtN(b)}</title></rect>`;
      g += `<rect x="${cx + 2}" y="${Y(a)}" width="${bw}" height="${Math.max(0, b0 - Y(a))}" rx="4" class="in-barra"><title>${esc(r)}: ${fmtN(a)} · anterior: ${fmtN(b)}</title></rect>`;
      if (n <= 14 || i % 2 === 0) g += `<text x="${cx}" y="${H - 8}" text-anchor="middle" class="bi-eixo">${esc(r)}</text>`; });
    return `<svg viewBox="0 0 ${W} ${H}" class="in-svg" role="img" aria-label="Comparação com o período anterior">${g}</svg>`;
  }
  function rosca(id, itens, rotulo, vazio) {
    itens = itens.filter((i) => i[1] > 0); const tot = itens.reduce((s, i) => s + i[1], 0);
    if (!tot) return `<p class="fraco t13 in-vazio">${esc(vazio || "Nenhum registro neste período.")}</p>`;
    const R = 60, C = 2 * Math.PI * R; let acc = 0;
    const arcos = itens.map(([n, v, cor], i) => { const len = (v / tot) * C, o = `<circle r="${R}" cx="85" cy="85" style="stroke:${cor};--da:${Math.max(0, len - 1.5).toFixed(2)};--c:${C.toFixed(2)}" stroke-dasharray="${Math.max(0, len - 1.5).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-acc).toFixed(2)}" class="in-arco" data-acao="in-drill" data-tipo="${id}" data-cat="${esc(n)}"><title>${esc(n)}: ${fmtN(v)} (${fP((v / tot) * 100)})</title></circle>`; acc += len; return o; }).join("");
    return `<div class="in-rosca"><div class="in-rosca-g"><svg viewBox="0 0 170 170">${arcos}</svg><div class="in-rosca-meio"><b class="num">${fmtN(tot)}</b><span>${esc(rotulo)}</span></div></div>
      <div class="in-leg">${itens.map(([n, v, cor]) => `<button type="button" data-acao="in-drill" data-tipo="${id}" data-cat="${esc(n)}"><i style="background:${cor}"></i><span>${esc(n)}</span><b class="num">${fmtN(v)}</b><em class="num">${fP((v / tot) * 100)}</em></button>`).join("")}</div></div>`;
  }
  function variacao(a, b, inverso) {
    if (!isFinite(a) || !isFinite(b) || b === 0) return "";
    const v = ((a - b) / b) * 100; if (Math.abs(v) < 0.5) return '<span class="in-delta">= anterior</span>';
    const bom = inverso ? v < 0 : v > 0;
    return `<span class="in-delta ${bom ? "in-up" : "in-dn"}" title="Comparado com o período anterior">${v > 0 ? "▲" : "▼"} ${fP(Math.abs(v))}</span>`;
  }

  // a meta do período escolhido (só o que a gestão definiu; nada é inventado)
  function metaDoPeriodo(chaveMes, chaveSemana, chaveDia) {
    const M = S.ind.d.metas, I = S.ind, P = indPeriodo();
    if (I.per === "dia") return chaveDia && M[chaveDia] != null ? M[chaveDia] : null;
    if (I.per === "semana") { if (chaveSemana && M[chaveSemana] != null) return M[chaveSemana]; if (chaveDia && M[chaveDia] != null) return M[chaveDia] * 5; return null; }
    if (I.per === "mes") { if (chaveMes && M[chaveMes] != null) return M[chaveMes]; if (chaveSemana && M[chaveSemana] != null) return Math.round((M[chaveSemana] * uteisEntre(P.ini, P.fim)) / 5); if (chaveDia && M[chaveDia] != null) return M[chaveDia] * uteisEntre(P.ini, P.fim); return null; }
    if (I.per === "ano") { if (chaveMes && M[chaveMes] != null) return M[chaveMes] * 12; return null; }
    const u = uteisEntre(P.ini, P.fim); // personalizado: proporcional aos dias úteis
    if (chaveDia && M[chaveDia] != null) return M[chaveDia] * u;
    if (chaveMes && M[chaveMes] != null) return Math.round(((M[chaveMes] * u) / 21) * 10) / 10;
    return null;
  }

  function telaIndicadores() {
    const I = S.ind, D = I.d;
    if (!D && !I.carregando && !I.erro) carregarIndicadores(true);
    else if (D && !I.carregando && Date.now() - I.em > 60000) carregarIndicadores(true);
    const P = indPeriodo();
    const cab = `<div class="cabeca bi-cab"><div class="pilha" style="gap:4px"><h1>Indicadores Comerciais</h1><p class="fraco" style="margin:0">Calculados sozinhos a partir das ligações, demonstrações, propostas e contratos registrados. Só as metas são digitadas, pela gestão.</p></div>
      <div class="linha-flex in-tela">${ehGestao() ? '<button type="button" class="btn btn-sec" data-acao="in-metas">Metas e parâmetros</button>' : ""}<button type="button" class="btn btn-sec" data-acao="in-excel">Baixar Excel</button><button type="button" class="btn btn-primario" data-acao="in-pdf">Baixar PDF</button></div></div>`;
    const abasInd = ehGestao() ? `<div class="cv-abas" role="tablist" aria-label="Indicadores">${[["geral", "Visão geral"], ["conv", "Conversão"]].map(([k, l]) => `<button type="button" role="tab" data-acao="in-aba" data-v="${k}" aria-selected="${(I.aba || "geral") === k}">${l}</button>`).join("")}</div>` : "";
    if (D && ehGestao() && I.aba === "conv") return cab.replace(/<div class="linha-flex in-tela">[\s\S]*?<\/div><\/div>$/, "</div>").replace('<p class="fraco" style="margin:0">Calculados sozinhos a partir das ligações, demonstrações, propostas e contratos registrados. Só as metas são digitadas, pela gestão.</p>', '<p class="fraco" style="margin:0">Quanto esforço vira uma demonstração, e quantas demonstrações viram um contrato.</p>') + abasInd + secConversao();
    if (!D) return cab + `<div class="cartao vazio">${I.erro ? 'Não deu para carregar. <button type="button" class="mini" data-acao="in-recarregar">Tentar de novo</button>' : "Carregando os indicadores…"}</div>`;
    const Q = indQuem();
    const filtros = `<section class="cartao in-filtros in-tela"><div class="abas" role="tablist">${[["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"], ["ano", "Ano"], ["custom", "Personalizado"]].map(([k, l]) => `<button type="button" role="tab" class="aba" data-acao="in-per" data-v="${k}" aria-selected="${I.per === k}">${l}</button>`).join("")}</div>
      ${I.per === "custom" ? `<div class="linha-flex"><input type="date" class="input bi-data" id="in-ini" value="${esc(P.ini)}" aria-label="De"><span class="fraco">até</span><input type="date" class="input bi-data" id="in-fim" value="${esc(P.fim)}" aria-label="Até"></div>`
      : `<div class="linha-flex"><button type="button" class="mini" data-acao="in-ant" aria-label="Período anterior">←</button><b class="num in-per-nome">${esc(P.nome)}</b><button type="button" class="mini" data-acao="in-prox" aria-label="Próximo período">→</button>${P.corre ? "" : '<button type="button" class="mini" data-acao="in-hoje">Atual</button>'}</div>`}
      <div class="campo in-resp"><label for="in-resp">Responsável</label><select id="in-resp" class="input"><option value="todos">Toda a equipe</option>${D.pessoas.map((p) => `<option value="${esc(p.k)}" ${I.resp === p.k ? "selected" : ""}>${esc(p.curto)} · ${esc(rotuloFuncao(p.funcao))}${p.id ? "" : " (sem conta)"}</option>`).join("")}</select></div>
      <span class="in-atual t12 fraco"><i class="in-vivo"></i>${I.carregando ? "Atualizando…" : `Atualizado às ${localSP(new Date(I.em).toISOString()).slice(11, 16)}`} <button type="button" class="mini" data-acao="in-recarregar">Atualizar</button></span></section>`;
    const M = indCalcular(P.ini, P.fim, P.ate), A = indCalcular(P.cmpIni, P.cmpFim, P.cmpFim);
    const quem = Q.todos ? "Equipe comercial" : `${Q.curto} · ${rotuloFuncao(indPapelFuncao(Q))}`;
    const capa = `<div class="in-print-cab"><b>Indicadores Comerciais</b><span>${esc(P.nome)} · ${esc(quem)}</span><span>Comparado com ${ddmmaaaa(P.cmpIni)}${P.cmpIni !== P.cmpFim ? " a " + ddmmaaaa(P.cmpFim) : ""} · Gerado em ${ddmmaaaa(hojeISO())} às ${localSP(new Date().toISOString()).slice(11, 16)} por ${esc(S.perfil?.nome || "")}</span></div>`;
    const html = cab + abasInd + filtros + `<div class="in-corpo">${capa}${secKpis(M, A)}${secMetas(M, P)}${secFunil(M)}${secGraficos(M, A, P)}${secPartes(M, P)}${secAnalise(M, A, P)}${secTabelas(M, P)}
      <p class="t12 fraco in-nota">Como os números são contados: tentativas de contato = registros de Sem contato, Contato realizado, Negativa e Demo agendada (ligação, WhatsApp ou e-mail), contados desde que os contatos passaram a ser registrados no sistema (25/11/2026). Contato efetivado = tentativas menos as de Sem contato. Demo agendada conta uma vez por agendamento; reagendar não conta de novo. Demo realizada conta para quem apresentou. Contrato = registro de Contrato fechado. Propostas vêm das etapas do funil SCC (datas anteriores a 26/11/2026 são as do Agendor). As demos de antes da página existir entram como realizadas, sem data de agendamento.</p></div>`
      + (I.drill ? gaveta(painelDrill(M), "in-fechar") : "") + (I.metas ? gaveta(painelMetas(), "in-fechar") : "");
    requestAnimationFrame(animarIndicadores);
    return html;
  }
  const indPapelFuncao = (Q) => (Q.papel === "sdr" ? "sdr" : Q.papel === "pos" ? "pos_vendas" : Q.papel);

  function kpiCard(k, rotulo, v, ant, sub, opts = {}) {
    return `<button type="button" class="in-kpi ${opts.taxa ? "in-taxa" : ""}" data-acao="in-drill" data-tipo="${k}"><span class="in-kpi-top"><span>${rotulo}</span>${variacao(v, ant, opts.inverso)}</span>
      <b class="in-kpi-v num in-conta" data-k="${k}" data-v="${isFinite(v) ? v : ""}" data-taxa="${opts.taxa ? 1 : ""}">${opts.taxa ? fP(v) : fmtN(v)}</b><span class="in-kpi-sub">${sub}</span></button>`;
  }
  function secKpis(M, A) {
    const Q = M.Q, mDem = metaDoPeriodo("demos_agendadas_mes", "demos_agendadas_semana"), mTen = metaDoPeriodo("ligacoes_mes", "ligacoes_semana", "ligacoes_dia"), mCtr = metaDoPeriodo("contratos_mes");
    const comp = (r) => r.realizadas.length + r.naoFeitas.length;
    let cards;
    if (Q.papel === "vendedor" || Q.papel === "gestor") cards = [
      kpiCard("real", "Demos realizadas", M.realizadas.length, A.realizadas.length, comp(M) ? `${fP(pct(M.realizadas.length, comp(M)))} de comparecimento` : "nenhuma demo prevista no período"),
      kpiCard("ag", "Demos marcadas para ele", M.agendadas.length, A.agendadas.length, "agendadas pela SDR no período"),
      kpiCard("prop", "Propostas enviadas", M.propostas.length, A.propostas.length, M.propostas.length ? `${M.propostas.filter((p) => p.situacao === "aberta").length} em aberto · ${M.propostas.filter((p) => p.situacao === "recusada").length} recusada(s)` : "nenhuma no período"),
      kpiCard("ctr", "Contratos fechados", M.contratos.length, A.contratos.length, mCtr != null && Q.papel === "vendedor" ? `meta ${f1(mCtr)} · ${fP(pct(M.contratos.length, mCtr))}` : "contrato registrado na ficha"),
      kpiCard("conv", "Conversão demo → contrato", pct(M.contratos.length, M.realizadas.length), pct(A.contratos.length, A.realizadas.length), "contratos ÷ demos realizadas", { taxa: true }),
    ];
    else {
      cards = [
        kpiCard("tent", "Tentativas de contato", M.tent.length, A.tent.length, `${fmtN(M.lig.length)} por ligação · ${fmtN(M.tent.length - M.lig.length)} WhatsApp/e-mail${mTen != null ? ` · ${fP(pct(M.tent.length, mTen))} da meta` : ""}`),
        kpiCard("cont", "Contatos efetivados", M.cont.length, A.cont.length, `${fP(pct(M.cont.length, M.tent.length))} das tentativas`),
        kpiCard("ag", "Demos agendadas", M.agendadas.length, A.agendadas.length, mDem != null ? `meta ${f1(mDem)} · ${fP(pct(M.agendadas.length, mDem))} atingido` : `${fP(pct(M.agendadas.length, M.tent.length))} das tentativas`),
      ];
      if (Q.papel === "sdr") cards.push(
        kpiCard("real", "Demos que aconteceram", M.realizadas.length, A.realizadas.length, comp(M) ? `${fP(pct(M.realizadas.length, comp(M)))} das que tinham data no período` : "das demos que ela agendou"),
        kpiCard("conv", "Conversão tentativa → demo", pct(M.agendadas.length, M.tent.length), pct(A.agendadas.length, A.tent.length), "demos agendadas ÷ tentativas", { taxa: true }));
      else cards.push(
        kpiCard("real", "Demos realizadas", M.realizadas.length, A.realizadas.length, comp(M) ? `${fP(pct(M.realizadas.length, comp(M)))} de comparecimento` : "nenhuma demo prevista no período"),
        kpiCard("ctr", "Contratos fechados", M.contratos.length, A.contratos.length, M.realizadas.length ? `${fP(pct(M.contratos.length, M.realizadas.length))} das demos realizadas` : "contrato registrado na ficha"));
    }
    return `<section class="in-sec"><div class="in-tit"><h2>Visão geral</h2><span class="t13 fraco in-tela">Clique num número para ver os registros que formam ele</span></div><div class="in-kpis">${cards.join("")}</div></section>`;
  }

  function secMetas(M, P) {
    const Q = M.Q, hj = hojeISO();
    const todos = [
      ["Tentativas de contato", "SDR", M.tent.length, metaDoPeriodo("ligacoes_mes", "ligacoes_semana", "ligacoes_dia"), "sdr"],
      ["Contatos efetivados", "SDR", M.cont.length, metaDoPeriodo("contatos_mes"), "sdr"],
      ["Demos agendadas", "SDR", M.agendadas.length, metaDoPeriodo("demos_agendadas_mes", "demos_agendadas_semana"), "sdr"],
      ["Demos realizadas", "Vendedor", M.realizadas.length, metaDoPeriodo("demos_realizadas_mes"), "vend"],
      ["Contratos fechados", "Vendedor", M.contratos.length, metaDoPeriodo("contratos_mes"), "vend"],
    ];
    if (Q.papel === "gestor") return `<section class="in-sec"><div class="in-tit"><h2>Metas do período</h2></div><div class="cartao bi-cartao"><p class="fraco" style="margin:0">O gestor não tem meta própria. Aqui aparecem só as demos que ele apresentou cobrindo as férias do vendedor: <b>${fmtN(M.realizadas.length)}</b> neste período.</p></div></section>`;
    const lista = todos.filter((t) => Q.todos || (Q.papel === "sdr" ? t[4] === "sdr" : t[4] === "vend"));
    const comMeta = lista.filter((t) => t[3] != null), semMeta = lista.filter((t) => t[3] == null);
    const totU = uteisEntre(P.ini, P.fim), passou = uteisEntre(P.ini, P.corre ? hj : P.fim), resta = P.corre ? Math.max(0, totU - uteisEntre(P.ini, hj)) : 0;
    const esperado = totU ? Math.min(100, (passou / totU) * 100) : 100;
    const selo = (p) => !isFinite(p) ? ["", ""] : p >= 100 ? ["in-ok", "Meta batida"] : p >= esperado - 5 ? ["in-ritmo", "Dentro do esperado"] : p >= esperado - 20 ? ["in-abaixo", "Abaixo do esperado"] : ["in-atencao", "Precisa de atenção"];
    const cards = comMeta.map(([n, papel, r, m]) => {
      const p = pct(r, m), [cl, tx] = selo(p), falta = Math.max(0, m - r), proj = P.corre && passou >= 3 && resta > 0 ? (r / passou) * totU : null;
      return `<div class="cartao in-meta"><div class="in-meta-top"><div><b>${n}</b><span class="t12 fraco">${papel}</span></div><span class="selo ${cl}">${tx}</span></div>
        <div class="in-meta-num"><b class="num">${fmtN(r)}</b> <span class="fraco">de ${f1(m)} · ${fP(p)}</span></div>
        <div class="bi-trilho" title="O traço mostra onde deveria estar hoje"><b style="--w:${Math.min(100, p || 0)}%"></b>${P.corre ? `<i style="left:${esperado}%"></i>` : ""}</div>
        <div class="in-meta-det"><span>Falta <b class="num">${falta ? f1(falta) : "nada"}</b></span><span>Diferença <b class="num">${r - m > 0 ? "+" : ""}${f1(r - m)}</b></span>
        <span>Precisa por dia útil <b class="num">${resta && falta ? f1(falta / resta) : "–"}</b></span><span>Projeção <b class="num">${proj != null ? `${fmtN(proj)} (${fP(pct(proj, m))})` : P.corre ? "pouco histórico" : "período fechado"}</b></span></div></div>`;
    });
    const aviso = semMeta.length ? `<p class="t12 fraco" style="margin:6px 0 0">Sem meta definida para: ${semMeta.map((t) => t[0].toLowerCase()).join(", ")}.${ehGestao() ? ' <button type="button" class="mini in-tela" data-acao="in-metas">Definir metas</button>' : " A gestão define em Metas e parâmetros."}</p>` : "";
    return `<section class="in-sec"><div class="in-tit"><h2>Metas do período</h2><span class="t13 fraco">Definidas pela gestão. O realizado vem do sistema.</span></div>${cards.length ? `<div class="in-metas">${cards.join("")}</div>` : ""}${aviso}</section>`;
  }

  function secFunil(M) {
    const E = indFunil(M); M.funil = E;
    const mx = Math.max(1, E[0]?.n || 0); let pior = -1, piorV = -1;
    for (let i = 1; i < E.length; i++) { if (!E[i - 1].n) continue; const perda = 1 - E[i].n / E[i - 1].n; if (perda > piorV) { piorV = perda; pior = i; } }
    M.piorFunil = pior;
    const linhas = E.map((e, i) => { const conv = i ? pct(e.n, E[i - 1].n) : NaN;
      return `${i ? `<div class="in-f-perda ${i === pior && piorV > 0 ? "in-f-pior" : ""}">${i === pior && piorV > 0 ? "● Maior perda: " : ""}${isFinite(conv) ? `${fP(100 - conv)} não passaram` : ""}</div>` : ""}
      <button type="button" class="in-f-linha" data-acao="in-drill" data-tipo="funil" data-cat="${e.k}"><span class="in-f-nome">${e.l}</span><span class="in-f-barra"><b style="--w:${Math.max(7, Math.sqrt(e.n / mx) * 100)}%">${fmtN(e.n)}</b></span><span class="in-f-conv num">${i ? fP(conv) : ""}</span></button>`; }).join("");
    const nota = M.Q.papel === "sdr" ? "A parte da SDR vai até a demo acontecer; proposta e contrato ficam com o vendedor." : M.Q.papel === "vendedor" || M.Q.papel === "gestor" ? "A parte de quem apresenta começa na demo marcada pela SDR." : "SDR: da abordagem à demo agendada · Vendedor: da demo ao contrato.";
    const res = rosca("res", (() => { const c = { "Sem contato": 0, "Conversou": 0, "Pediu retorno": 0, "Só por e-mail/WhatsApp": 0, "Negativa": 0, "Demo agendada": 0 };
      for (const r of M.tent) { const k = r.tipo === "sem_contato" ? "Sem contato" : r.tipo === "negativa" ? "Negativa" : r.tipo === "demo_agendada" ? "Demo agendada" : r.detalhe === "pediu_retorno" ? "Pediu retorno" : r.detalhe === "material_enviado" ? "Só por e-mail/WhatsApp" : "Conversou"; c[k]++; }
      return [["Conversou", c["Conversou"], "#087CF0"], ["Demo agendada", c["Demo agendada"], "#39C8FF"], ["Pediu retorno", c["Pediu retorno"], "#5B7FBF"], ["Só por e-mail/WhatsApp", c["Só por e-mail/WhatsApp"], "#2FA6A0"], ["Negativa", c["Negativa"], "#0D2854"], ["Sem contato", c["Sem contato"], "#C9D2E3"]]; })(),
      "tentativas", M.Q.papel === "vendedor" || M.Q.papel === "gestor" ? "Contatos de prospecção são da SDR." : "Nenhuma tentativa de contato registrada neste período.");
    return `<section class="in-sec in-duas"><div class="cartao bi-cartao"><h3>Funil comercial</h3><p class="in-leg">Cada administradora conta uma vez, em todas as etapas que já alcançou. Em vermelho, onde mais se perde.</p><div class="in-funil">${linhas}</div><p class="t12 fraco" style="margin:8px 0 0">${nota}</p></div>
      <div class="cartao bi-cartao"><h3>Resultado dos contatos</h3><p class="in-leg">O que aconteceu em cada tentativa do período</p>${res}</div></section>`;
  }

  function secGraficos(M, A, P) {
    const I = S.ind, Q = M.Q, vend = Q.papel === "vendedor" || Q.papel === "gestor";
    const S1 = indSerie(M), titPasso = { dia: "dia a dia", semana: "semana a semana", mes: "mês a mês" }[S1.passo];
    let chaves, nomes, cores, taxa = false;
    if (vend) { chaves = ["real", "ctr"]; nomes = ["Demos realizadas", "Contratos"]; cores = ["#087CF0", "#0D2854"]; }
    else if (I.graf === "taxa") { chaves = ["tc", "ta"]; nomes = ["Contato efetivo", "Tentativa → demo"]; cores = ["#087CF0", "#0D2854"]; taxa = true; }
    else { chaves = ["tent", "cont"]; nomes = ["Tentativas", "Contatos efetivados"]; cores = ["#087CF0", "#39C8FF"]; }
    const linha = `<div class="cartao bi-cartao"><div class="in-cab-g"><div><h3>Evolução ${titPasso}</h3><p class="in-leg">${esc(P.nome)}</p></div>${vend ? "" : `<div class="abas in-tela" role="tablist"><button type="button" class="aba" data-acao="in-graf" data-v="vol" aria-selected="${I.graf !== "taxa"}">Volume</button><button type="button" class="aba" data-acao="in-graf" data-v="taxa" aria-selected="${I.graf === "taxa"}">Taxas</button></div>`}</div>
      <div class="in-mini-leg">${nomes.map((n, i) => `<span style="--c:${cores[i]}">${n}</span>`).join("")}</div>${svgLinha(S1.pontos, chaves, nomes, cores, taxa)}</div>`;
    // barras: cada pedaço do período com o mesmo pedaço do período anterior
    const opcoes = vend ? [["real", "Demos realizadas"], ["ctr", "Contratos"]] : [["tent", "Tentativas"], ["cont", "Contatos"], ["ag", "Demos agendadas"], ["real", "Demos realizadas"], ["ctr", "Contratos"]];
    if (!opcoes.some((o) => o[0] === I.bar)) I.bar = opcoes[0][0];
    const S2 = indSerie(A), itens = S1.pontos.map((p, i) => [p.r, p[I.bar], S2.pontos[i]?.[I.bar] || 0]);
    const barras = `<div class="cartao bi-cartao"><div class="in-cab-g"><div><h3>Comparação com o período anterior</h3><p class="in-leg">${titPasso[0].toUpperCase() + titPasso.slice(1)} · ${opcoes.find((o) => o[0] === I.bar)[1].toLowerCase()}</p></div></div>
      <div class="in-chips in-tela">${opcoes.map(([k, l]) => `<button type="button" class="aba" data-acao="in-bar" data-v="${k}" aria-selected="${I.bar === k}">${l}</button>`).join("")}</div>
      <div class="in-mini-leg"><span style="--c:#087CF0">Período escolhido</span><span style="--c:#B9C6DC">Período anterior</span></div>${svgBarras(itens)}</div>`;
    // roscas
    const D = S.ind.d, sit = {}; for (const d of M.agendadas) { const s = situacaoDemo(D, d); sit[s] = (sit[s] || 0) + 1; }
    const situacao = rosca("sit", [["Realizada", sit["Realizada"] || 0, "#087CF0"], ["Ainda vai acontecer", sit["Ainda vai acontecer"] || 0, "#39C8FF"], ["Aguardando resultado", sit["Aguardando resultado"] || 0, "#B98A2E"], ["Não aconteceu", sit["Não aconteceu"] || 0, "#C2473D"]], "demos", "Nenhuma demo agendada neste período.");
    const props = rosca("prop", [["Em aberto", M.propostas.filter((p) => p.situacao === "aberta").length, "#E8A13A"], ["Virou contrato", M.propostas.filter((p) => p.situacao === "contrato").length, "#1E9E5A"], ["Recusada", M.propostas.filter((p) => p.situacao === "recusada").length, "#C2473D"]], "propostas", Q.papel === "sdr" ? "Propostas são do vendedor, não da SDR." : "Nenhuma proposta enviada neste período.");
    const sis = {}; for (const id of new Set(M.tent.map((r) => r.ficha_id))) { const s = D.fichaPorId.get(id)?.sistema || "Não informado"; sis[s] = (sis[s] || 0) + 1; }
    const sisOrd = Object.entries(sis).sort((a, b) => (a[0] === "Não informado") - (b[0] === "Não informado") || b[1] - a[1]);
    const topo = sisOrd.slice(0, 7), resto = sisOrd.slice(7).reduce((s, x) => s + x[1], 0);
    const sistemas = rosca("sis", topo.map(([n, v], i) => [n, v, n === "Não informado" ? "#DCE2EC" : IND_CORES[i % IND_CORES.length]]).concat(resto ? [["Outros", resto, "#9AA6BD"]] : []), "empresas", vend ? "Prospecção é da SDR." : "Nenhuma empresa abordada neste período.");
    return `<section class="in-sec in-duas">${linha}${barras}</section>
      <section class="in-sec in-tres"><div class="cartao bi-cartao"><h3>Situação das demos agendadas</h3><p class="in-leg">O que aconteceu com as demos marcadas no período${M.reag.length ? ` · ${M.reag.length} reagendamento(s), sem contar de novo` : ""}</p>${situacao}</div>
      <div class="cartao bi-cartao"><h3>Propostas enviadas</h3><p class="in-leg">Situação hoje das propostas enviadas no período</p>${props}</div>
      <div class="cartao bi-cartao"><h3>Sistemas das empresas abordadas</h3><p class="in-leg">Do campo “Sistema usado” da ficha</p>${sistemas}</div></section>`;
  }

  // cada um na sua parte: meta × realizado de cada função
  function secPartes(M, P) {
    const D = S.ind.d, Q = M.Q, blocos = [];
    const barra = (rot, r, m, cor) => { const mx = Math.max(r, m || 0, 1) * 1.1; return `<div class="in-bh"><div class="in-bh-top"><span>${rot}</span><span class="num">${fmtN(r)}${m != null ? ` de ${f1(m)} · <b>${fP(pct(r, m))}</b>` : ""}</span></div><div class="in-bh-t"><b style="--w:${(r / mx) * 100}%;background:${cor}"></b>${m != null ? `<i style="left:${(m / mx) * 100}%"></i>` : ""}</div></div>`; };
    for (const p of D.pessoas) {
      if (!Q.todos && p.k !== S.ind.resp) continue;
      const salva = S.ind.resp; S.ind.resp = p.k; const R = indCalcular(P.ini, P.fim, P.ate); S.ind.resp = salva;
      const f = p.funcao;
      if (f === "sdr") blocos.push(`<div class="in-pessoa"><b>${esc(p.curto)}</b> <span class="t12 fraco">SDR · prospecta e agenda</span></div>` + barra("Tentativas de contato", R.tent.length, metaDoPeriodo("ligacoes_mes", "ligacoes_semana", "ligacoes_dia"), "#087CF0") + barra("Demos agendadas", R.agendadas.length, metaDoPeriodo("demos_agendadas_mes", "demos_agendadas_semana"), "#39C8FF"));
      else if (f === "vendedor") blocos.push(`<div class="in-pessoa"><b>${esc(p.curto)}</b> <span class="t12 fraco">Vendedor · apresenta e fecha</span></div>` + barra("Demos realizadas", R.realizadas.length, metaDoPeriodo("demos_realizadas_mes"), "#0D2854") + barra("Contratos", R.contratos.length, metaDoPeriodo("contratos_mes"), "#1E9E5A"));
      else if (f === "gestor" && (R.realizadas.length || !Q.todos)) blocos.push(`<div class="in-pessoa"><b>${esc(p.curto)}</b> <span class="t12 fraco">Gestor · apresentou cobrindo férias</span></div>` + barra("Demos apresentadas", R.realizadas.length, null, "#5B7FBF"));
    }
    // eficiência: fórmulas abertas
    const D2 = S.ind.d, tempos = M.agendadas.map((d) => { const p = D2.primeiroContato.get(d.ficha_id); return p && d.agDia >= p ? (isoData(d.agDia) - isoData(p)) / 864e5 : null; }).filter((x) => x != null);
    const fech = M.contratos.map((r) => { const d = D2.ultimaRealizada.get(r.ficha_id); return d && r.data >= d.realizada_em ? (isoData(r.data) - isoData(d.realizada_em)) / 864e5 : null; }).filter((x) => x != null);
    const media = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
    const vend = Q.papel === "vendedor" || Q.papel === "gestor";
    const linhas = (vend ? [] : [
      ["Tentativas por demo agendada", M.agendadas.length ? f1(M.tent.length / M.agendadas.length) : "–", "tentativas ÷ demos agendadas"],
      ["Contatos por demo agendada", M.agendadas.length ? f1(M.cont.length / M.agendadas.length) : "–", "contatos efetivados ÷ demos agendadas"],
      ["Tempo médio 1º contato → agendamento", isFinite(media(tempos)) ? `${f1(media(tempos))} dias` : "–", "data do agendamento − data do 1º contato registrado"],
    ]).concat(Q.papel === "sdr" ? [] : [
      ["Taxa de comparecimento", fP(pct(M.realizadas.length, M.realizadas.length + M.naoFeitas.length)), "realizadas ÷ (realizadas + não aconteceram)"],
      ["Propostas em aberto", fP(pct(M.propostas.filter((p) => p.situacao === "aberta").length, M.propostas.length)), "em aberto ÷ propostas enviadas"],
      ["Taxa de perda comercial", fP(pct(M.naoFeitas.length + M.propostas.filter((p) => p.situacao === "recusada").length, M.agendadas.length + M.realizadas.length ? Math.max(M.agendadas.length, M.realizadas.length) : 0)), "(demos que não aconteceram + propostas recusadas) ÷ demos"],
      ["Tempo médio demo → fechamento", isFinite(media(fech)) ? `${Math.round(media(fech))} dias` : "sem contratos", "data do contrato − data da demo realizada"],
    ]);
    return `<section class="in-sec in-duas"><div class="cartao bi-cartao"><h3>Cada um na sua parte</h3><p class="in-leg">Meta × realizado de cada função · o traço escuro é a meta</p><div class="in-partes">${blocos.join('<hr class="in-sep">') || '<p class="fraco t13">Sem dados.</p>'}</div></div>
      <div class="cartao bi-cartao"><h3>Indicadores de eficiência</h3><p class="in-leg">Fórmulas abertas, para qualquer um conferir</p><table class="in-efic"><tbody>${linhas.map(([n, v, f]) => `<tr><td>${n}<span>${f}</span></td><td class="num">${v}</td></tr>`).join("")}</tbody></table></div></section>`;
  }

  // análise: só frases que os números sustentam, sempre com o número
  function secAnalise(M, A, P) {
    const pos = [], att = [], gar = [], mel = [], proj = [], Q = M.Q, hj = hojeISO();
    const varr = (a, b) => (b ? ((a - b) / b) * 100 : NaN), cmp = `${ddmm(P.cmpIni)}${P.cmpIni !== P.cmpFim ? "–" + ddmm(P.cmpFim) : ""}`;
    const vend = Q.papel === "vendedor" || Q.papel === "gestor";
    if (!vend) {
      const v = varr(M.tent.length, A.tent.length); if (isFinite(v) && Math.abs(v) >= 5 && A.tent.length >= 10) (v > 0 ? pos : att).push(`Tentativas de contato ${v > 0 ? "subiram" : "caíram"} <b>${fP(Math.abs(v))}</b> em relação a ${cmp} (${fmtN(A.tent.length)} → ${fmtN(M.tent.length)}).`);
      const ta = pct(M.agendadas.length, M.tent.length), tp = pct(A.agendadas.length, A.tent.length);
      if (isFinite(ta) && isFinite(tp) && M.tent.length >= 20 && A.tent.length >= 20 && Math.abs(ta - tp) >= 0.3) { if (ta < tp && M.tent.length > A.tent.length) att.push(`A conversão tentativa → demo caiu de <b>${fP(tp)}</b> para <b>${fP(ta)}</b>, apesar de mais tentativas.`); else (ta > tp ? pos : att).push(`Conversão tentativa → demo ${ta > tp ? "melhorou" : "piorou"}: <b>${fP(tp)}</b> → <b>${fP(ta)}</b>.`); }
      const tc = pct(M.cont.length, M.tent.length); if (M.tent.length >= 20 && tc < 30) mel.push(`Só <b>${fP(tc)}</b> das tentativas viraram conversa. Vale testar outros horários e canais (WhatsApp, e-mail).`);
    }
    if (M.funil && M.piorFunil > 0) { const e = M.funil, i = M.piorFunil; if (e[i - 1].n >= 3) gar.push(`Maior perda entre <b>${e[i - 1].l.toLowerCase()}</b> e <b>${e[i].l.toLowerCase()}</b>: só <b>${fP(pct(e[i].n, e[i - 1].n))}</b> avançam (${fmtN(e[i].n)} de ${fmtN(e[i - 1].n)}).`); }
    if (M.semResultado.length) att.push(`<b>${M.semResultado.length}</b> demo(s) já passaram da data e ainda não têm resultado registrado.`);
    if (M.naoFeitas.length >= 2) { gar.push(`<b>${M.naoFeitas.length}</b> demo(s) marcadas não aconteceram no período.`); mel.push("Confirmar as demos por WhatsApp na véspera ajuda a reduzir as que não acontecem."); }
    if (!Q.todos ? false : M.agendadas.length) { const fe = M.agendadas.filter((d) => situacaoDemo(S.ind.d, d) === "Realizada").length; const dec = M.agendadas.filter((d) => ["Realizada", "Não aconteceu"].includes(situacaoDemo(S.ind.d, d))).length; if (dec >= 2) (pct(fe, dec) >= 80 ? pos : att).push(`Das demos agendadas no período que já tinham data, <b>${fe} de ${dec}</b> (${fP(pct(fe, dec))}) foram realizadas.`); }
    const abertas = M.propostas.filter((p) => p.situacao === "aberta").length; if (Q.papel !== "sdr" && M.propostas.length >= 3 && pct(abertas, M.propostas.length) >= 50) { att.push(`<b>${abertas}</b> de ${M.propostas.length} propostas enviadas no período (${fP(pct(abertas, M.propostas.length))}) ainda estão em aberto.`); mel.push(`Fazer follow-up das <b>${abertas}</b> propostas em aberto.`); }
    if (Q.todos) { const mat = M.realizadas.filter((d) => primeiroNome(d.apresentador).toLowerCase() === "matheus").length; if (mat) pos.push(`O Matheus apresentou <b>${mat}</b> demo(s) cobrindo as férias do Leonardo.`); }
    // projeções: só no período em andamento e com pelo menos 3 dias úteis de histórico
    const totU = uteisEntre(P.ini, P.fim), passou = uteisEntre(P.ini, hj);
    if (P.corre && passou >= 3 && passou < totU) {
      const lin = (rot, r, m) => { if (m == null) return; const pj = (r / passou) * totU; proj.push(`${rot}: mantido o ritmo (${f1(r / passou)} por dia útil), o período fecha com <b>${fmtN(pj)}</b>, <b>${fP(pct(pj, m))}</b> da meta de ${f1(m)}.`); if (pj < m) att.push(`${rot} abaixo do ritmo da meta: faltam <b>${f1(m - r)}</b> em ${totU - passou} dia(s) útil(eis).`); };
      if (!vend) { lin("Tentativas de contato", M.tent.length, metaDoPeriodo("ligacoes_mes", "ligacoes_semana", "ligacoes_dia")); lin("Demos agendadas", M.agendadas.length, metaDoPeriodo("demos_agendadas_mes", "demos_agendadas_semana")); }
      if (Q.papel !== "sdr") lin("Contratos", M.contratos.length, metaDoPeriodo("contratos_mes"));
    }
    const B = [["Destaques positivos", "#1E9E5A", pos], ["Pontos de atenção", "#E8A13A", att], ["Gargalos comerciais", "#C2473D", gar], ["Oportunidades de melhoria", "#087CF0", mel], ["Projeções", "#0D2854", proj]];
    return `<section class="in-sec"><div class="in-tit"><h2>Análise de Performance Comercial</h2><span class="t13 fraco">Só aparece o que os números sustentam</span></div><div class="in-analise">${B.map(([t, c, l]) => `<div class="cartao in-an"><h3><i style="background:${c}"></i>${t}</h3>${l.length ? `<ul>${l.map((x) => `<li>${x}</li>`).join("")}</ul>` : '<p class="fraco t13">Nada que os números sustentem neste período.</p>'}</div>`).join("")}</div></section>`;
  }

  function linhasPorResp(P) {
    const D = S.ind.d, Q = indQuem(), out = [];
    for (const p of D.pessoas) {
      if (!Q.todos && p.k !== S.ind.resp) continue;
      const salva = S.ind.resp; S.ind.resp = p.k; const R = indCalcular(P.ini, P.fim, P.ate); S.ind.resp = salva;
      const sdr = p.funcao === "sdr";
      if (!sdr && !R.realizadas.length && !R.contratos.length && !R.propostas.length && p.funcao !== "vendedor") continue;
      out.push({ nome: p.curto, funcao: rotuloFuncao(p.funcao), tent: sdr ? R.tent.length : null, cont: sdr ? R.cont.length : null, ag: R.agendadas.length, agRot: sdr ? "" : "marcadas para ele", real: R.realizadas.length, prop: sdr ? null : R.propostas.length, ctr: sdr ? null : R.contratos.length });
    }
    return out;
  }
  function linhasDemos(M) {
    const D = S.ind.d, ids = new Set([...M.agendadas.map((d) => d.id), ...M.realizadas.map((d) => d.id), ...M.previstas.map((d) => d.id)]);
    return [...ids].map((id) => D.demoPorId.get(id)).filter(Boolean).sort((a, b) => ((b.dia || "") < (a.dia || "") ? -1 : 1));
  }
  function secTabelas(M, P) {
    const I = S.ind, D = I.d, abas = [["resp", "Por responsável"], ["sem", "Por semana"], ["demos", "Demonstrações"]];
    const c = (v) => `<td class="num">${v == null ? "–" : fmtN(v)}</td>`;
    const tResp = () => { const L = linhasPorResp(P); return `<table class="tab-simples in-tab"><thead><tr><th>Responsável</th><th>Função</th><th class="num">Tentativas</th><th class="num">Contatos</th><th class="num">Demos agendadas</th><th class="num">Demos realizadas</th><th class="num">Propostas</th><th class="num">Contratos</th></tr></thead><tbody>${L.map((l) => `<tr><td><b>${esc(l.nome)}</b></td><td>${esc(l.funcao)}</td>${c(l.tent)}${c(l.cont)}<td class="num">${fmtN(l.ag)}${l.agRot ? ` <span class="t11 fraco">${l.agRot}</span>` : ""}</td>${c(l.real)}${c(l.prop)}${c(l.ctr)}</tr>`).join("")}</tbody></table>`; };
    const tSem = () => { const S1 = indSerie(M); return `<table class="tab-simples in-tab"><thead><tr><th>${{ dia: "Dia", semana: "Semana de", mes: "Mês" }[S1.passo]}</th><th class="num">Tentativas</th><th class="num">Contatos</th><th class="num">Demos agendadas</th><th class="num">Demos realizadas</th><th class="num">Contratos</th></tr></thead><tbody>${S1.pontos.map((p) => `<tr><td>${esc(S1.passo === "mes" ? MESES[+p.d.slice(5, 7) - 1] + " " + p.d.slice(0, 4) : ddmmaaaa(p.d))}</td>${c(p.tent)}${c(p.cont)}${c(p.ag)}${c(p.real)}${c(p.ctr)}</tr>`).join("")}</tbody></table>`; };
    const tDemos = () => { const L = linhasDemos(M); if (!L.length) return '<p class="fraco t13" style="padding:12px 0">Nenhuma demonstração neste período.</p>';
      const pode = (d) => S.perfil?.papel === "admin" || D.fichaPorId.get(d.ficha_id)?.usuario_id === S.user.id;
      return `<table class="tab-simples in-tab"><thead><tr><th>Administradora</th><th>Sistema</th><th>Agendada</th><th>Demo</th><th>Apresenta</th><th>Situação</th></tr></thead><tbody>${L.map((d) => { const f = D.fichaPorId.get(d.ficha_id) || {}; const hj = hojeISO(); const st = d.status === "realizada" ? ["s-conf", "Realizada"] : d.status === "nao_realizada" ? ["s-errado", "Não aconteceu"] : d.status === "reagendada" ? ["s-nao", "Reagendada"] : d.dia && d.dia < hj ? ["s-nao", "Aguardando resultado"] : ["s-roxo", "Agendada"];
        const ant = d.reagendada_de ? D.demoPorId.get(d.reagendada_de) : null;
        return `<tr><td><b>${esc(f.nome || "")}</b><br><span class="t12 fraco">${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}</span></td><td>${esc(f.sistema || "—")}</td><td>${d.agDia ? ddmmaaaa(d.agDia) : '<span class="fraco">antes do sistema</span>'}${d.agendada_por ? ` <span class="t12 fraco">· ${esc(primeiroNome(D.pessoas.find((p) => p.id === d.agendada_por)?.nome))}</span>` : ""}</td>
          <td>${d.status === "realizada" ? ddmmaaaa(d.realizada_em) : d.dia ? ddmmaaaa(d.dia) : "—"}${ant ? ` <span class="t12 fraco">(era ${ant.dia ? ddmm(ant.dia) : "—"})</span>` : ""}</td>
          <td>${pode(d) && d.status !== "reagendada" ? `<select class="input in-apres" data-id="${d.id}" aria-label="Quem apresenta">${[...new Set(["Leonardo", "Matheus", d.apresentador])].map((n) => `<option ${n === d.apresentador ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>` : esc(d.apresentador)}</td>
          <td><span class="selo ${st[0]}">${st[1]}</span>${pode(d) && d.status === "agendada" && d.dia && d.dia < hj ? `<div class="linha-flex in-tela" style="margin-top:6px"><button type="button" class="mini mini-erro" data-acao="in-naofeita" data-id="${d.id}">Não aconteceu</button><button type="button" class="mini" data-acao="in-ficha" data-id="${d.ficha_id}">Registrar realizada na ficha</button></div>` : ""}</td></tr>`; }).join("")}</tbody></table>`; };
    const bloco = (k) => (k === "resp" ? tResp() : k === "sem" ? tSem() : tDemos());
    return `<section class="in-sec"><div class="cartao bi-cartao"><div class="in-cab-g"><div><h3>Detalhamento</h3><p class="in-leg">Mesmo período e responsável de toda a página</p></div><div class="abas in-tela" role="tablist">${abas.map(([k, l]) => `<button type="button" class="aba" role="tab" data-acao="in-tab" data-v="${k}" aria-selected="${I.tab === k}">${l}</button>`).join("")}</div></div>
      <div class="rolagem in-tela">${bloco(I.tab)}</div>${abas.map(([k, l]) => `<div class="in-so-print"><h3>${l}</h3>${bloco(k)}</div>`).join("")}</div></section>`;
  }

  // o detalhe de um número: os registros que formam ele
  function painelDrill(M) {
    const D = S.ind.d, { tipo, cat } = S.ind.drill, fichaLinha = (id, extra) => { const f = D.fichaPorId.get(id) || {}; return `<button type="button" class="in-reg" data-acao="in-ficha" data-id="${esc(id)}"><span><b>${esc(f.nome || "Administradora")}</b><span class="t12 fraco">${esc([f.cidade, f.uf].filter(Boolean).join(" - "))}${f.sistema ? " · " + esc(f.sistema) : ""}</span></span><span class="t12 fraco">${extra || ""}</span></button>`; };
    const rotTipo = { sem_contato: "Sem contato", conversou: "Conversou", negativa: "Negativa", demo_agendada: "Demo agendada" };
    let titulo = "", itens = [];
    const regsLista = (rs) => rs.sort((a, b) => (a.data < b.data ? 1 : -1)).map((r) => fichaLinha(r.ficha_id, `${ddmm(r.data)} · ${rotTipo[r.tipo] || r.tipo}${r.canal !== "ligacao" ? ` · ${r.canal === "whatsapp" ? "WhatsApp" : "e-mail"}` : ""}`));
    const demosLista = (ds) => ds.map((d) => fichaLinha(d.ficha_id, `${d.status === "realizada" ? "realizada " + ddmm(d.realizada_em) : d.dia ? "demo " + ddmm(d.dia) : ""}${d.agDia ? ` · agendada ${ddmm(d.agDia)}` : ""} · ${esc(d.apresentador)}`));
    if (tipo === "tent") { titulo = "Tentativas de contato"; itens = regsLista([...M.tent]); }
    else if (tipo === "cont") { titulo = "Contatos efetivados"; itens = regsLista([...M.cont]); }
    else if (tipo === "ag") { titulo = "Demos agendadas"; itens = demosLista(M.agendadas); }
    else if (tipo === "real") { titulo = "Demos realizadas"; itens = demosLista(M.realizadas); }
    else if (tipo === "ctr" || tipo === "conv" && (M.Q.papel === "vendedor" || M.Q.papel === "gestor")) { titulo = "Contratos fechados"; itens = M.contratos.map((r) => fichaLinha(r.ficha_id, `contrato ${ddmm(r.data)}`)); }
    else if (tipo === "conv") { titulo = "Demos agendadas no período"; itens = demosLista(M.agendadas); }
    else if (tipo === "prop") { const m = { "Em aberto": "aberta", "Virou contrato": "contrato", "Recusada": "recusada" }[cat]; titulo = cat ? `Propostas: ${cat.toLowerCase()}` : "Propostas enviadas"; itens = M.propostas.filter((p) => !m || p.situacao === m).map((p) => p.ficha_id ? fichaLinha(p.ficha_id, `enviada ${ddmm(p.enviada)}${p.versoes > 1 ? ` · ${p.versoes} versões` : ""}`) : `<div class="in-reg"><span><b>${esc(p.administradora)}</b><span class="t12 fraco">enviada ${ddmm(p.enviada)} · sem ficha no sistema</span></span></div>`); }
    else if (tipo === "sit") { titulo = `Demos agendadas: ${String(cat).toLowerCase()}`; itens = demosLista(M.agendadas.filter((d) => situacaoDemo(D, d) === cat)); }
    else if (tipo === "res") { titulo = `Contatos: ${String(cat).toLowerCase()}`; const k = (r) => r.tipo === "sem_contato" ? "Sem contato" : r.tipo === "negativa" ? "Negativa" : r.tipo === "demo_agendada" ? "Demo agendada" : r.detalhe === "pediu_retorno" ? "Pediu retorno" : r.detalhe === "material_enviado" ? "Só por e-mail/WhatsApp" : "Conversou"; itens = regsLista(M.tent.filter((r) => k(r) === cat)); }
    else if (tipo === "sis") { titulo = `Empresas abordadas que usam ${cat}`; const ids = [...new Set(M.tent.map((r) => r.ficha_id))].filter((id) => { const s = D.fichaPorId.get(id)?.sistema || "Não informado"; return cat === "Outros" ? true : s === cat; }); itens = ids.map((id) => fichaLinha(id, "")); }
    else if (tipo === "funil") { const e = (M.funil || []).find((x) => x.k === cat); titulo = e ? `Funil: ${e.l.toLowerCase()}` : "Funil"; itens = (e?.ids || []).map((id) => fichaLinha(id, "")); }
    return `<aside class="cartao painel in-drill" aria-label="${esc(titulo)}"><button type="button" class="mini fechar-painel" data-acao="in-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${esc(titulo)}</h2><span class="t13 fraco">${esc(indPeriodo().nome)} · ${itens.length} registro(s) · clique para abrir a ficha</span></div>
      <div class="in-regs">${itens.join("") || '<p class="fraco">Nenhum registro.</p>'}</div></aside>`;
  }
  function painelMetas() {
    const M = S.ind.d?.metas || {};
    return `<aside class="cartao painel in-drill" aria-label="Metas e parâmetros"><button type="button" class="mini fechar-painel" data-acao="in-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>Metas e parâmetros</h2><span class="t13 fraco">Só a gestão muda. Deixe em branco o que não tem meta: nada é inventado. O realizado continua vindo sozinho do sistema.</span></div>
      <form data-acao="in-metas-salvar" class="in-form-metas">${IND_METAS.map(([k, l, papel]) => `<div class="campo"><label for="mt-${k}">${l} <span class="fraco">· ${papel}</span></label><input id="mt-${k}" name="${k}" type="number" min="0" step="any" class="input" value="${M[k] ?? ""}"></div>`).join("")}
      <div class="linha-flex" style="grid-column:1/-1"><button type="submit" class="btn btn-primario" ${S.ind.salvando ? "disabled" : ""}>Salvar metas</button><button type="button" class="btn btn-sec" data-acao="in-fechar">Cancelar</button></div></form></aside>`;
  }

  // números contando até o valor novo; um brilho rápido quando um número mudou desde a última vez
  const IND_ULT = new Map();
  function animarIndicadores() {
    const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const el of app.querySelectorAll(".in-conta:not([data-feito])")) {
      el.dataset.feito = "1"; const k = el.dataset.k + "|" + S.ind.per + "|" + S.ind.resp, para = el.dataset.v === "" ? NaN : +el.dataset.v, taxa = !!el.dataset.taxa;
      const de = IND_ULT.has(k) ? IND_ULT.get(k) : 0; IND_ULT.set(k, para);
      const fmt = (v) => (taxa ? fP(v) : fmtN(Math.round(v)));
      if (IND_ULT.has(k) && de !== para && isFinite(de) && de !== 0) el.closest(".in-kpi")?.classList.add("in-mudou");
      if (reduz || !isFinite(para) || de === para) { el.textContent = fmt(para); continue; }
      const t0 = performance.now(), dur = 700, passo = (t) => { const x = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - x, 3); el.textContent = fmt(de + (para - de) * e); if (x < 1) requestAnimationFrame(passo); };
      requestAnimationFrame(passo);
    }
  }

  // Excel: as mesmas tabelas da página, do período e responsável escolhidos
  let xlsxCarregando = null;
  function carregarXlsx() {
    if (window.XLSX) return Promise.resolve();
    if (!xlsxCarregando) xlsxCarregando = new Promise((ok, erro) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"; s.onload = ok; s.onerror = () => { xlsxCarregando = null; erro(new Error("xlsx")); }; document.head.appendChild(s); });
    return xlsxCarregando;
  }
  async function baixarExcelInd() {
    try { await carregarXlsx(); } catch { toast("Não deu para preparar o Excel agora. Tente de novo."); return; }
    const P = indPeriodo(), M = indCalcular(P.ini, P.fim, P.ate), A = indCalcular(P.cmpIni, P.cmpFim, P.cmpFim), D = S.ind.d, Q = M.Q;
    const quem = Q.todos ? "Toda a equipe" : Q.curto, gerado = `${ddmmaaaa(hojeISO())} ${localSP(new Date().toISOString()).slice(11, 16)}`;
    const resumo = [["Indicadores Comerciais"], ["Período", P.nome, `${ddmmaaaa(P.ini)} a ${ddmmaaaa(P.fim)}`], ["Responsável", quem], ["Comparado com", `${ddmmaaaa(P.cmpIni)} a ${ddmmaaaa(P.cmpFim)}`], ["Gerado em", gerado, S.perfil?.nome || ""], [],
      ["Indicador", "Período", "Período anterior", "Meta", "% da meta"],
      ...[["Tentativas de contato", M.tent.length, A.tent.length, metaDoPeriodo("ligacoes_mes", "ligacoes_semana", "ligacoes_dia")], ["Contatos efetivados", M.cont.length, A.cont.length, metaDoPeriodo("contatos_mes")], ["Demos agendadas", M.agendadas.length, A.agendadas.length, metaDoPeriodo("demos_agendadas_mes", "demos_agendadas_semana")], ["Reagendamentos", M.reag.length, A.reag.length, null], ["Demos realizadas", M.realizadas.length, A.realizadas.length, metaDoPeriodo("demos_realizadas_mes")], ["Demos que não aconteceram", M.naoFeitas.length, A.naoFeitas.length, null], ["Propostas enviadas", M.propostas.length, A.propostas.length, null], ["Contratos fechados", M.contratos.length, A.contratos.length, metaDoPeriodo("contratos_mes")]]
        .map(([n, a, b, m]) => [n, a, b, m ?? "", m ? Math.round((a / m) * 1000) / 10 : ""]),
      [], ["Taxa", "Período (%)", "Período anterior (%)", "Fórmula"],
      ...[["Contato efetivo", pct(M.cont.length, M.tent.length), pct(A.cont.length, A.tent.length), "contatos ÷ tentativas"], ["Tentativa → demo", pct(M.agendadas.length, M.tent.length), pct(A.agendadas.length, A.tent.length), "demos agendadas ÷ tentativas"], ["Comparecimento", pct(M.realizadas.length, M.realizadas.length + M.naoFeitas.length), pct(A.realizadas.length, A.realizadas.length + A.naoFeitas.length), "realizadas ÷ (realizadas + não aconteceram)"], ["Demo → contrato", pct(M.contratos.length, M.realizadas.length), pct(A.contratos.length, A.realizadas.length), "contratos ÷ demos realizadas"]]
        .map(([n, a, b, f]) => [n, isFinite(a) ? Math.round(a * 10) / 10 : "", isFinite(b) ? Math.round(b * 10) / 10 : "", f])];
    const funil = [["Etapa", "Empresas", "% da etapa anterior"], ...indFunil(M).map((e, i, E) => [e.l, e.n, i && E[i - 1].n ? Math.round((e.n / E[i - 1].n) * 1000) / 10 : ""])];
    const resp = [["Responsável", "Função", "Tentativas", "Contatos", "Demos agendadas", "Demos realizadas", "Propostas", "Contratos"], ...linhasPorResp(P).map((l) => [l.nome, l.funcao, l.tent ?? "", l.cont ?? "", l.ag, l.real, l.prop ?? "", l.ctr ?? ""])];
    const S1 = indSerie(M), serie = [[{ dia: "Dia", semana: "Semana de", mes: "Mês" }[S1.passo], "Tentativas", "Contatos", "Demos agendadas", "Demos realizadas", "Contratos"], ...S1.pontos.map((p) => [ddmmaaaa(p.d), p.tent, p.cont, p.ag, p.real, p.ctr])];
    const demos = [["Administradora", "Cidade", "Sistema", "Agendada em", "Agendada por", "Data da demo", "Realizada em", "Apresenta", "Situação"], ...linhasDemos(M).map((d) => { const f = D.fichaPorId.get(d.ficha_id) || {}; return [f.nome || "", [f.cidade, f.uf].filter(Boolean).join(" - "), f.sistema || "", d.agDia ? ddmmaaaa(d.agDia) : "antes do sistema", primeiroNome(D.pessoas.find((p) => p.id === d.agendada_por)?.nome), d.dia ? ddmmaaaa(d.dia) : "", d.realizada_em ? ddmmaaaa(d.realizada_em) : "", d.apresentador, { realizada: "Realizada", nao_realizada: "Não aconteceu", reagendada: "Reagendada", agendada: d.dia && d.dia < hojeISO() ? "Aguardando resultado" : "Agendada" }[d.status]]; })];
    const wb = XLSX.utils.book_new();
    for (const [nome, dados, larg] of [["Resumo", resumo, [30, 16, 22, 30, 12]], ["Funil", funil, [30, 12, 20]], ["Por responsável", resp, [16, 14, 12, 12, 16, 16, 12, 12]], ["Evolução", serie, [14, 12, 12, 16, 16, 12]], ["Demonstrações", demos, [34, 22, 20, 14, 14, 14, 14, 12, 20]]]) {
      const ws = XLSX.utils.aoa_to_sheet(dados); ws["!cols"] = larg.map((w) => ({ wch: w })); XLSX.utils.book_append_sheet(wb, ws, nome);
    }
    XLSX.writeFile(wb, `Indicadores Comerciais - ${P.nome.replace(/\//g, "-")} - ${quem}.xlsx`);
  }
  function baixarPdfInd() {
    const P = indPeriodo(), Q = indQuem(), antes = document.title;
    document.title = `Indicadores Comerciais - ${P.nome.replace(/\//g, "-")} - ${Q.todos ? "Equipe" : Q.curto}`;
    document.body.classList.add("imprimindo-ind");
    const volta = () => { document.title = antes; document.body.classList.remove("imprimindo-ind"); window.removeEventListener("afterprint", volta); };
    window.addEventListener("afterprint", volta);
    setTimeout(() => window.print(), 60);
  }
  async function salvarMetas(form) {
    const I = S.ind; if (I.salvando) return; I.salvando = true;
    const fd = new FormData(form), linhas = [], apagar = [];
    for (const [k] of IND_METAS) { const v = String(fd.get(k) ?? "").trim().replace(",", "."); if (v === "") apagar.push(k); else if (isFinite(+v) && +v >= 0) linhas.push({ chave: k, valor: +v, atualizado_por: S.user.id, atualizado_em: new Date().toISOString() }); }
    try {
      if (linhas.length) { const { error } = await sb.from("metas_comerciais").upsert(linhas); if (error) throw error; }
      if (apagar.length) { const { error } = await sb.from("metas_comerciais").delete().in("chave", apagar); if (error) throw error; }
      I.metas = false; toast("Metas salvas. Os indicadores já usam os valores novos."); await carregarIndicadores(true);
    } catch (e) { console.error(e); toast("Não foi possível salvar as metas."); }
    finally { I.salvando = false; render(); }
  }
  function moverPeriodo(n) {
    const I = S.ind;
    if (I.per === "dia") { let d = somaDias(I.ref, n); while (!diaUtil(d)) d = somaDias(d, n); I.ref = d; }
    else if (I.per === "semana") I.ref = somaDias(I.ref, 7 * n);
    else if (I.per === "mes") I.ref = somaMeses(I.ref, n);
    else if (I.per === "ano") I.ref = (+I.ref.slice(0, 4) + n) + I.ref.slice(4);
  }
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || b.tagName === "FORM" || !b.dataset.acao.startsWith("in-")) return;
    const I = S.ind, a = b.dataset.acao;
    switch (a) {
      case "in-per": I.per = b.dataset.v; if (I.per !== "custom") I.ref = hojeISO(); render(); break;
      case "in-ant": moverPeriodo(-1); render(); break;
      case "in-prox": moverPeriodo(1); render(); break;
      case "in-hoje": I.ref = hojeISO(); render(); break;
      case "in-graf": I.graf = b.dataset.v; renderDados(); break;
      case "in-bar": I.bar = b.dataset.v; renderDados(); break;
      case "in-tab": I.tab = b.dataset.v; renderDados(); break;
      case "in-recarregar": carregarIndicadores(); break;
      case "in-drill": I.drill = { tipo: b.dataset.tipo, cat: b.dataset.cat || null }; render(); break;
      case "in-fechar": I.drill = null; I.metas = false; render(); break;
      case "in-metas": if (ehGestao()) { I.metas = true; I.drill = null; render(); } break;
      case "in-pdf": baixarPdfInd(); break;
      case "in-excel": baixarExcelInd(); break;
      case "in-ficha": { const id = b.dataset.id, f = I.d?.fichaPorId.get(id), dono = f && f.usuario_id !== S.user.id && S.perfil?.papel === "admin" ? "todos" : null; I.drill = null; S.voltarAtivo = true; S.view = "adms"; if ((S.lg.dono || null) !== dono) { S.lg.dono = dono; S.lg.carregado = false; } S.lg.sel = id; render(); window.scrollTo(0, 0); break; }
      case "in-naofeita": {
        b.disabled = true;
        const { error } = await sb.from("demos").update({ status: "nao_realizada" }).eq("id", +b.dataset.id);
        if (error) { console.error(error); toast("Não foi possível salvar."); b.disabled = false; return; }
        toast("Marcada como não aconteceu."); carregarIndicadores(true); break;
      }
    }
  });
  app.addEventListener("change", async (ev) => {
    const t = ev.target;
    if (t.id === "in-resp") { S.ind.resp = t.value; render(); return; }
    if (t.id === "in-ini" || t.id === "in-fim") { S.ind[t.id === "in-ini" ? "ini" : "fim"] = t.value; if (S.ind.ini && S.ind.fim) render(); return; }
    if (t.classList.contains("in-apres")) {
      const { error } = await sb.from("demos").update({ apresentador: t.value }).eq("id", +t.dataset.id);
      if (error) { console.error(error); toast("Não foi possível salvar."); return; }
      toast(`Apresentação atribuída a ${t.value}.`); carregarIndicadores(true);
    }
  });
  app.addEventListener("submit", (ev) => { const f = ev.target; if (f.dataset.acao !== "in-metas-salvar") return; ev.preventDefault(); if (ehGestao()) salvarMetas(f); });
  // na tela de indicadores, confere os dados de novo a cada 2 minutos (quando a aba está aberta)
  setInterval(() => { if (S.view === "indicadores" && S.user && document.visibilityState === "visible" && !S.ind.drill && !S.ind.metas) carregarIndicadores(true); }, 120000);

  /* ------------------------------------------------------------- início */
  /* ---- rota: a tela atual fica no endereço (#/vendas?funil=SCC). F5 volta para o mesmo lugar e o Voltar do navegador funciona */
  /* ------------------------------------------------- Termos de Adesão */
  // Escolhe o produto, cola as informações do cliente do jeito que chegaram (e, se tiver, o cartão CNPJ em PDF).
  // Ao colar, abre por cima da página o termo já montado, com a cara do documento: tudo é editável ali mesmo
  // (campos, quem assina e as linhas da tabela de valores). "Salvar e baixar" guarda em Termos feitos e baixa o Word.
  // Quem lê as informações e monta as linhas é termos.js (window.Termos), com as regras combinadas (ver o topo de termos.js).
  // Modelos no Storage (espaço "propostas", arquivo termo-<produto>.docx); cada termo feito fica na tabela termos.
  // Camadas dos dados: base da Receita (pelo CNPJ) < cartão CNPJ em PDF < mensagem (razão social) / PDF (demais) < o que a pessoa mudou no termo.
  // produtos dos termos: os das propostas + os que só têm termo (Integração Bancária, Bureau, DirectBank)
  const TM_TIPOS = [...PR_TIPOS, ["ib", "Integração Bancária"], ["bureau", "Bureau"], ["directbank", "DirectBank"]];
  const TM_NOME = Object.fromEntries(TM_TIPOS);
  const TM_COR = { ...PR_COR, ib: "#0E6E8C", bureau: "#5A6478", directbank: "#B0256A" };
  const TM_SIGLA = { ...PR_SIGLA, ib: "IB", bureau: "BUR", directbank: "DB" };
  const TM_VAZIO = () => ({ msg: "", base: {}, parsed: null, pdf: null, pdfNome: "", db: null, ed: {}, linhas: null, nTest: null, propId: null, propManual: false, ficha: null, tipoManual: false, aberto: false, editId: null, soVer: false });
  S.tm = { aba: "fazer", tipo: "scc", ...TM_VAZIO(), lista: null, carregando: false, modelosInfo: undefined, modelos: {}, gerando: false, enviando: false, busca: "" };
  const tmArquivo = (t) => `termo-${t}.docx`;
  const TM_CAMPOS_EMP = ["cliente", "doc", "logradouro", "numero", "complemento", "bairro", "cidade", "uf", "cep", "telefone", "celular", "inscricao"];
  async function carregarTermos() {
    const T = S.tm; if (T.carregando) return; T.carregando = true;
    try {
      if (!S.pr.lista && !S.pr.carregando) carregarPropostas();
      const [l, m] = await Promise.all([
        sb.from("termos").select("id,tipo,cliente,ficha_id,proposta_id,mensagem,dados,usuario_id,criado_em").order("criado_em", { ascending: false }).limit(300),
        sb.storage.from("propostas").list("", { search: "termo-", limit: 100 }),
      ]);
      if (l.error) throw l.error;
      T.lista = l.data || []; T.modelosInfo = {};
      for (const [t] of TM_TIPOS) { const a = (m.data || []).find((x) => x.name === tmArquivo(t)); T.modelosInfo[t] = a ? { arquivo: a.name, em: a.updated_at || a.created_at || "" } : null; }
    } catch (e) { console.error(e); T.lista = T.lista || []; toast("Não deu para carregar os termos."); }
    finally { T.carregando = false; if (S.view === "termos") render(); }
  }
  // o valor de um campo: o que a pessoa mudou; a razão social vem primeiro da mensagem (nome da empresa); o resto, do PDF, da mensagem e da Receita
  function tmV(k) {
    const T = S.tm;
    if (k in T.ed) return T.ed[k];
    if (k === "cliente") {
      if (T.base.cliente) return T.base.cliente;
      if (T.pdf?.cliente) return Termos.razaoEhPessoa(T.pdf.cliente, T.pdf.fantasia) ? T.pdf.fantasia : T.pdf.cliente;
      return T.db?.cliente || "";
    }
    if (T.pdf && TM_CAMPOS_EMP.includes(k) && T.pdf[k]) return T.pdf[k];
    if (T.base[k] != null && T.base[k] !== "") return T.base[k];
    if (T.db && T.db[k]) return T.db[k];
    if (k === "numero_proposta") return String(new Date().getFullYear());
    if (k === "consultor") return "Leonardo Santana";
    return "";
  }
  function tmLer() { // relê a mensagem e acha produto, proposta, ficha e cadastro na Receita
    const T = S.tm, hoje = new Date(), d = Termos.calcular(Termos.lerMensagem(T.msg, hoje), hoje);
    if (!T.tipoManual && T.msg.trim()) T.tipo = prTipoDaMensagem(T.msg);
    T.parsed = d;
    T.base = { cliente: d.cliente, doc: d.doc, logradouro: d.logradouro, numero: d.numero, complemento: d.complemento, bairro: d.bairro, cidade: d.cidade, uf: d.uf, cep: d.cep,
      telefone: d.telefone, celular: d.celular, inscricao: d.inscricao, consultor: d.consultor, resp_nome: d.resp.nome, resp_cpf: d.resp.cpf, resp_email: d.resp.email };
    d.testemunhas.forEach((t, i) => { T.base[`t${i}_nome`] = t.nome; T.base[`t${i}_cpf`] = t.cpf; T.base[`t${i}_email`] = t.email; });
    T.base.nTest = d.testemunhas.length;
    tmLigar();
  }
  function tmLigar() { // proposta do cliente (app personalizado) e ficha (CNPJ e endereço da Receita)
    const T = S.tm, nome = tmV("cliente");
    if (!T.propManual) { const p = tmAcharProposta(nome, T.tipo); T.propId = p ? p.id : null; }
    const f = nome ? prAcharAdm(nome, true) : null; T.ficha = f ? f.id : (T.propId ? (S.pr.lista || []).find((x) => x.id === T.propId)?.ficha_id || null : null);
    const cnpj = docSo(tmV("doc")).length === 14 ? docSo(tmV("doc")) : docSo((S.pr.fichas || []).find((x) => x.id === T.ficha)?.cnpj || "");
    if (cnpj.length === 14 && T.db?.cnpjBusca !== cnpj) tmBuscarCnpj(cnpj);
  }
  const docSo = (s) => String(s || "").replace(/\D/g, "");
  function tmAcharProposta(nome, tipo) {
    if (!nome) return null;
    const ks = prChaves(nome); if (!ks.length) return null;
    let melhor = null;
    for (const p of S.pr.lista || []) {
      const pk = prChaves(p.administradora || ""); if (!pk.length) continue;
      const n = pk.filter((k) => ks.includes(k)).length; if (n < Math.max(1, Math.min(pk.length, ks.length))) continue;
      const nota = n / Math.max(pk.length, ks.length) + ((p.tipo || "scc") === tipo ? 1 : 0);
      if (!melhor || nota > melhor.nota) melhor = { p, nota };
    }
    return melhor ? melhor.p : null;
  }
  async function tmBuscarCnpj(cnpj) { // cadastro da Receita: primeiro a base do sistema, depois a BrasilAPI
    const T = S.tm; T.db = { cnpjBusca: cnpj };
    let r = null;
    try { const { data } = await sb.from("empresas").select("razao_social,logradouro,numero,complemento,bairro,municipio,uf,cep,telefone1,email").eq("cnpj", cnpj).maybeSingle(); if (data) r = { cliente: data.razao_social, logradouro: data.logradouro, numero: data.numero, complemento: data.complemento, bairro: data.bairro, cidade: data.municipio, uf: data.uf, cep: data.cep, telefone: data.telefone1 }; } catch { /* */ }
    if (!r) try { const x = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`).then((res) => (res.ok ? res.json() : null)); if (x) r = { cliente: x.razao_social, logradouro: [x.descricao_tipo_de_logradouro, x.logradouro].filter(Boolean).join(" "), numero: x.numero, complemento: x.complemento, bairro: x.bairro, cidade: x.municipio, uf: x.uf, cep: x.cep, telefone: x.ddd_telefone_1 }; } catch { /* */ }
    if (S.tm.db?.cnpjBusca !== cnpj) return;
    if (r) { for (const k of Object.keys(r)) r[k] = r[k] ? String(r[k]).trim() : ""; if (r.cep) r.cep = Termos.fmtCep(r.cep); if (r.telefone) r.telefone = Termos.fmtFone(r.telefone); r.doc = Termos.fmtDoc(cnpj); }
    T.db = { ...(r || {}), cnpjBusca: cnpj, achou: !!r };
    if (S.view === "termos") tmAtualizar(true);
  }
  // cartão CNPJ em PDF: lê o texto com o pdf.js (carregado só quando precisa)
  let pdfjsP = null;
  async function tmLerPdf(arq) {
    const T = S.tm; if (!arq) return;
    if (!/\.pdf$/i.test(arq.name) && arq.type !== "application/pdf") { toast("Escolha o cartão CNPJ em PDF."); return; }
    T.pdfNome = arq.name; T.pdf = { lendo: true }; tmAtualizar(true);
    try {
      pdfjsP = pdfjsP || import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs").then((m) => { m.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs"; return m; });
      const pdfjs = await pdfjsP, doc = await pdfjs.getDocument({ data: await arq.arrayBuffer() }).promise, itens = [];
      for (let i = 1; i <= Math.min(doc.numPages, 3); i++) { const c = await (await doc.getPage(i)).getTextContent(); for (const it of c.items) if (it.str && it.str.trim()) itens.push(it.str); }
      const r = Termos.lerCartaoCnpj(itens);
      if (!r.cnpj && !r.razao) { T.pdf = null; toast("Não consegui ler esse PDF. Ele é o cartão CNPJ da Receita?"); tmAtualizar(true); return; }
      T.pdf = { cliente: r.razao, fantasia: r.fantasia, doc: r.cnpj, logradouro: r.logradouro, numero: r.numero, complemento: r.complemento, bairro: r.bairro, cidade: r.cidade, uf: r.uf, cep: r.cep, telefone: r.telefone ? Termos.fmtFone(r.telefone) : "" };
      toast("Cartão CNPJ lido: CNPJ e endereço preenchidos.");
      tmLigar(); T.aberto = true; render();
    } catch (e) { console.error(e); T.pdf = null; toast("Não deu para ler o PDF. Tente de novo."); tmAtualizar(true); }
  }
  // quantas testemunhas aparecem no termo (pelo menos uma linha para preencher)
  const tmNTest = () => { const T = S.tm; return T.nTest != null ? T.nTest : Math.max(1, T.base.nTest || 0); };
  // linhas da tabela de valores: as que a pessoa mexeu ou as montadas pelas informações
  function tmLinhasAuto() {
    const T = S.tm, p = T.propId ? (S.pr.lista || []).find((x) => x.id === T.propId) : null;
    const d = { ...(T.parsed || Termos.lerMensagem("")), produto: TM_NOME[T.tipo] };
    return Termos.montarLinhas(d, { appPersonalizado: !!p?.dados?.appCustomizacao });
  }
  const tmLinhas = () => S.tm.linhas || tmLinhasAuto();
  function tmDados() { // tudo o que vai no termo
    const T = S.tm, v = tmV, test = [];
    for (let i = 0; i < tmNTest(); i++) test.push({ nome: v(`t${i}_nome`), cpf: v(`t${i}_cpf`), email: v(`t${i}_email`) });
    const linhas = tmLinhas().map((l) => ({ ...l, val: l.tipo === "adesao" && !String(l.val || "").trim() ? "Isenta" : l.val }));
    return { produto: TM_NOME[T.tipo], cliente: v("cliente"), doc: v("doc"), logradouro: v("logradouro"), numero: v("numero"), complemento: v("complemento"), bairro: v("bairro"),
      cidade: v("cidade"), uf: v("uf"), cep: v("cep"), telefone: v("telefone"), celular: v("celular"), inscricao: v("inscricao"),
      resp: { nome: v("resp_nome"), cpf: v("resp_cpf"), email: v("resp_email") }, testemunhas: test, linhas,
      numero_proposta: v("numero_proposta"), consultor: v("consultor"), validade: v("validade") };
  }
  function tmFaltas(d) {
    const f = [];
    if (!d.cliente) f.push("razão social"); if (!d.doc) f.push("CNPJ ou CPF"); if (!d.logradouro) f.push("endereço"); if (!d.numero) f.push("número do endereço");
    if (!d.cidade || !d.uf) f.push("cidade e UF"); if (!d.cep) f.push("CEP");
    if (!d.resp.nome) f.push("nome do responsável"); if (!d.resp.cpf) f.push("CPF do responsável"); if (!d.resp.email) f.push("e-mail do responsável");
    const cfg = Termos.cfgProduto(d.produto);
    if (!d.consultor && !cfg.semCabecalho) f.push("consultor");
    if (cfg.exigeMensal && !d.linhas.some((l) => /^mensalidade/i.test(String(l.txt || "").trim()))) f.push("mensalidade");
    if (d.linhas.some((l) => !["modulos", "nota_app", "fidelidade", "obs"].includes(l.tipo) && String(l.txt || "").trim() && !String(l.val || "").trim())) f.push("valor de alguma linha da tabela");
    return f;
  }
  function telaTermos() {
    const T = S.tm;
    if (!T.lista && !T.carregando) carregarTermos();
    const feitos = T.aba === "feitos";
    const cab = `<div class="pr-topo"><div class="pilha" style="gap:4px"><h1 style="margin:0">Termos de Adesão</h1><p class="fraco" style="margin:0">${feitos ? "Todos os termos já feitos. Veja, edite, baixe de novo ou exclua." : "Cole as informações do cliente do jeito que vieram. O termo abre pronto para você revisar, mexer e salvar."}</p></div>
      <div class="pr-abas" role="tablist" aria-label="Páginas de Termos de Adesão">
        <button type="button" role="tab" data-acao="tm-aba" data-v="fazer" aria-selected="${!feitos}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Fazer termo</button>
        <button type="button" role="tab" data-acao="tm-aba" data-v="feitos" aria-selected="${feitos}"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>Termos feitos${T.lista?.length ? ` <span class="pr-qtd">${T.lista.length}</span>` : ""}</button>
      </div></div>`;
    if (feitos) return cab + tmFeitos();
    const admin = S.perfil?.papel === "admin", tem = !!T.msg.trim(), info = T.modelosInfo ? T.modelosInfo[T.tipo] : undefined, nomeT = TM_NOME[T.tipo];
    const modelo = admin ? `<div class="pr-modelo2"><span class="t12">${info ? `<b>Termo de ${esc(nomeT)}</b> em uso desde ${ddmmaaaa(String(info.em).slice(0, 10))}.` : info === undefined ? "Conferindo o modelo…" : `<b>${esc(nomeT)} ainda não tem modelo de termo.</b> Envie o termo em Word (.docx): ele vira o modelo de todos.`}</span>
        <label class="mini pr-enviar ${info === null ? "pr-enviar-1" : ""}">${T.enviando ? "Enviando…" : info === null ? "Enviar o modelo" : "Trocar o modelo"}<input type="file" id="tm-modelo" accept=".docx" hidden ${T.enviando ? "disabled" : ""}></label></div>`
      : info === null ? `<div class="pr-modelo2"><span class="t12"><b>${esc(nomeT)} ainda não tem modelo de termo.</b> Peça para a administradora do sistema enviar.</span></div>` : "";
    const passo1 = `<section class="pr-passo"><div class="pr-passo-cab"><span class="pr-num">1</span><div><h2>Qual produto?</h2><p>O sistema já marca pelas informações, mas você pode trocar.</p></div>${tem && !T.tipoManual ? '<span class="pr-auto">reconhecido</span>' : ""}</div>
      <div class="pr-prodcards" role="radiogroup" aria-label="Produto do termo">${TM_TIPOS.map(([k, l]) => { const m = T.modelosInfo ? !!T.modelosInfo[k] : null, q = (T.lista || []).filter((x) => (x.tipo || "scc") === k).length;
        return `<button type="button" role="radio" class="pr-pc" data-acao="tm-tipo" data-v="${k}" aria-checked="${T.tipo === k}" style="--c:${TM_COR[k]}"><span class="pr-pc-ic">${TM_SIGLA[k]}</span><span class="pr-pc-tx"><b>${esc(l)}</b><span class="pr-pc-st">${m === null ? "" : `<i class="${m ? "ok" : ""}">${m ? "Modelo pronto" : "Sem modelo"}</i>`}${q ? ` · ${q} ${q === 1 ? "termo" : "termos"}` : ""}</span></span></button>`; }).join("")}</div>${modelo}</section>`;
    const passo2 = `<section class="pr-passo"><div class="pr-passo-cab"><span class="pr-num ${tem || T.pdf ? "pr-num-ok" : ""}">2</span><div><h2>Informações do cliente</h2><p>Cole do jeito que veio. Assim que você colar, o termo abre pronto para revisar.</p></div>${tem ? '<button type="button" class="mini tm-limpar" data-acao="tm-limpar">Começar outro</button>' : ""}</div>
      <div class="pr-caixa"><textarea id="tm-msg" class="pr-texto" aria-label="Informações do cliente" spellcheck="false">${esc(T.msg)}</textarea>
      <div class="pr-dica" ${tem ? "hidden" : ""}><span class="pr-dica-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4h6v3H9zM9 11h6M9 15h4"/></svg></span><b>Cole aqui as informações do cliente</b><span>Não precisa arrumar nada.</span></div></div>
      <label class="tm-pdf" id="tm-pdf"><span class="tm-pdf-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 18v-6m0 0-2.5 2.5M12 12l2.5 2.5"/></svg></span><span class="pilha" style="gap:1px"><b>Arraste aqui o cartão CNPJ (PDF)</b><span class="t12 fraco">Opcional. Ou clique para escolher. O sistema lê CNPJ e endereço.</span></span><span id="tm-pdf-st">${tmPdfSt()}</span><input type="file" id="tm-pdf-arq" accept="application/pdf,.pdf" hidden></label>
      <div id="tm-ligado">${tmLigado()}</div></section>`;
    return cab + `<div class="pr-layout2"><div class="pr-esq">${passo1}${passo2}</div><aside class="pr-dir"><div class="pr-card tm-card" id="tm-res">${tmResultado()}</div>
      <div class="pr-dicas"><b>Como o termo é montado</b><span>Razão social: o nome da empresa que veio nas informações. O nome do responsável só entra se a empresa for registrada no nome dele.</span><span>A adesão nunca some: sem valor, fica "Isenta". Proposta nº é o ano atual. "APP Omeupredio Personalizado" só entra nos módulos quando o app personalizado foi contratado.</span><span>Testemunhas: só as que vierem nas informações. O que não veio fica em amarelo; nada é inventado. Ano que já passou vira o próximo, com aviso.</span></div></aside></div>`
      + (T.aberto ? tmOverlay() : "");
  }
  const tmPdfSt = () => { const T = S.tm; return T.pdf?.lendo ? '<span class="tm-pdf-ok tm-pdf-lendo">Lendo…</span>' : T.pdf ? `<span class="tm-pdf-ok">${esc(T.pdfNome)} · lido ✓</span><button type="button" class="tm-pdf-x" data-acao="tm-pdf-tirar" aria-label="Tirar o cartão CNPJ">✕</button>` : ""; };
  function tmLigado() {
    const T = S.tm; if (!T.msg.trim() && !T.pdf) return "";
    const p = T.propId ? (S.pr.lista || []).find((x) => x.id === T.propId) : null;
    const db = T.db?.achou && !T.pdf ? `<div class="tm-prop tm-prop-db"><span class="tm-prop-ic">✓</span><span><b>Achei o CNPJ na base da Receita.</b> O que a mensagem não trazia do endereço veio de lá.</span></div>` : "";
    return (p ? `<div class="tm-prop"><span class="tm-prop-ic">✓</span><span><b>Achei a proposta de ${esc(p.administradora)}</b> (${esc(PR_NOME[p.tipo || "scc"])}, ${ddmmaaaa(String(p.criado_em).slice(0, 10))}).${p.dados?.appCustomizacao ? " Ela tem app personalizado: entra nos módulos." : ""}</span></div>` : "") + db;
  }
  function tmResultado() {
    const T = S.tm, tem = T.msg.trim() || T.pdf;
    if (!tem) return `<div class="pr-vazio"><span class="pr-vazio-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg></span><b>O termo aparece aqui</b><span>Cole as informações do cliente ao lado.</span></div>`;
    const d = tmDados(), faltas = tmFaltas(d);
    const lado = [d.cidade && d.uf ? `${d.cidade} - ${d.uf}` : d.cidade, d.doc ? (docSo(d.doc).length === 11 ? "CPF " : "CNPJ ") + d.doc : ""].filter(Boolean).join(" · ");
    return `<div class="tm-card-cab"><span class="tm-chip">${esc(TM_NOME[T.tipo].toUpperCase())} · TERMO DE ADESÃO</span><h3>${esc(d.cliente || "Cliente sem nome")}</h3><span class="tm-sub">${esc(lado || "Confira os dados antes de salvar")}</span></div>
      <div class="tm-f-v">${d.linhas.filter((l) => l.tipo !== "modulos" && l.tipo !== "nota_app").map((l) => `<span>${esc(String(l.txt || "").slice(0, 70))}${String(l.txt || "").length > 70 ? "…" : ""} <b>${esc(l.val || "")}</b></span>`).join("")}</div>
      <div class="tm-check">${faltas.length ? faltas.map((f) => `<span class="at">! Falta ${esc(f)}</span>`).join("") : '<span class="ok">✓ Tudo preenchido</span>'}</div>
      <button type="button" class="btn tm-baixar" data-acao="tm-abrir"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Revisar e salvar o termo</button>`;
  }
  /* ---- o termo por cima da página: a cara do documento, tudo editável */
  // campos que podem ficar em branco (não ficam amarelos)
  const TMO_OPC = new Set(["validade", "complemento", "telefone", "celular", "inscricao"]);
  const tmoIn = (k, cls = "", extra = "") => { const opc = cls.includes("tmo-opc") || TMO_OPC.has(k);
    return `<input class="tmo-in ${cls} ${opc ? "tmo-opc" : ""} ${tmV(k) ? "" : "tm-vazio"}" data-tm="${k}" value="${esc(tmV(k))}" placeholder="${opc ? "" : "falta"}" autocomplete="off" spellcheck="false" ${S.tm.soVer ? "readonly" : ""} ${extra}>`; };
  const tmoCel = (rot, k, cls = "", extra = "") => `<label class="tmo-c ${cls}"><span class="tmo-r">${rot}</span>${tmoIn(k, "", extra)}</label>`;
  function tmoAvisos() {
    const T = S.tm, d = tmDados(), faltas = tmFaltas(d), p = T.parsed || {};
    const prop = T.propId ? (S.pr.lista || []).find((x) => x.id === T.propId) : null;
    const bl = [];
    bl.push(faltas.length ? `<div class="tmo-av tmo-av-falta"><b>Falta preencher</b>${faltas.map((f) => `<span>${esc(f)}</span>`).join("")}<i>Está em amarelo no termo. Se não veio, pode deixar em branco.</i></div>` : `<div class="tmo-av tmo-av-ok"><b>✓ Tudo preenchido</b><i>Dá uma última olhada e salve.</i></div>`);
    if ((p.avisos || []).length) bl.push(`<div class="tmo-av tmo-av-info"><b>Ajustei</b>${p.avisos.map((a) => `<span>${esc(a)}</span>`).join("")}</div>`);
    if ((p.naoEntendi || []).length) bl.push(`<div class="tmo-av tmo-av-nao"><b>Não encaixei estas linhas</b>${p.naoEntendi.map((a) => `<span>“${esc(a)}”</span>`).join("")}<i>Se forem do termo, coloque no lugar certo.</i></div>`);
    if (prop) bl.push(`<div class="tmo-av tmo-av-info"><b>Proposta do cliente</b><span>${esc(prop.administradora)} · ${ddmmaaaa(String(prop.criado_em).slice(0, 10))}${prop.dados?.appCustomizacao ? " · com app personalizado" : ""}</span></div>`);
    if (T.db?.achou && !T.pdf) bl.push(`<div class="tmo-av tmo-av-info"><b>Receita Federal</b><span>Achei o CNPJ: o que faltava do endereço veio de lá.</span></div>`);
    return bl.join("");
  }
  function tmoPessoas() {
    const n = tmNTest(), ps = [["resp", "Responsável"], ...Array.from({ length: n }, (_, i) => [`t${i}`, "Testemunha"])];
    const linha = ([k, rot], campo, i) => `<div class="tmo-p"><b>${rot}:</b>${tmoIn(`${k}_${campo}`, k === "resp" ? "" : "tmo-opc", `aria-label="${campo === "nome" ? "Nome" : "E-mail"} (${rot.toLowerCase()})"`)}${campo === "nome" && k !== "resp" ? `<button type="button" class="tmo-x" data-acao="tm-test-tirar" data-i="${i - 1}" aria-label="Tirar esta testemunha">✕</button>` : ""}</div>`;
    const cpf = ([k, rot]) => `<div class="tmo-p">${tmoIn(`${k}_cpf`, k === "resp" ? "" : "tmo-opc", `aria-label="CPF (${rot.toLowerCase()})"`)}</div>`;
    return `<div class="tmo-c tmo-g-contato"><span class="tmo-r">Contato</span>${ps.map((p, i) => linha(p, "nome", i)).join("")}<button type="button" class="tmo-mais" data-acao="tm-test-add">+ Testemunha</button></div>
      <div class="tmo-c tmo-g-cpf"><span class="tmo-r">CPF</span>${ps.map(cpf).join("")}</div>
      <div class="tmo-c tmo-g-email"><span class="tmo-r">E-mail</span>${ps.map((p, i) => linha(p, "email", i)).join("")}</div>`;
  }
  function tmOverlay() {
    const T = S.tm, P = TM_NOME[T.tipo], info = T.modelosInfo ? T.modelosInfo[T.tipo] : undefined, linhas = tmLinhas(), cfg = Termos.cfgProduto(P);
    const val = linhas.map((l, i) => `<tr class="tmo-l tmo-l-${esc(l.tipo || "outro")}">
        <td><textarea class="tmo-ta" data-tml="${i}" data-c="txt" rows="1" aria-label="Texto da linha ${i + 1}" spellcheck="false" ${T.soVer ? "readonly" : ""}>${esc(l.txt || "")}</textarea></td>
        <td class="tmo-v">${["modulos", "nota_app", "obs"].includes(l.tipo) ? "" : `<textarea class="tmo-ta tmo-ta-v ${String(l.val || "").trim() || l.tipo === "adesao" ? "" : "tm-vazio"}" data-tml="${i}" data-c="val" rows="1" placeholder="${l.tipo === "adesao" ? "Isenta" : "valor"}" aria-label="Valor da linha ${i + 1}" spellcheck="false" ${T.soVer ? "readonly" : ""}>${esc(l.val || "")}</textarea>`}</td>
        <td class="tmo-xc">${(l.tipo === "adesao" && cfg.adesaoSempre) || l.tipo === "modulos" ? "" : `<button type="button" class="tmo-x" data-acao="tm-lin-tirar" data-i="${i}" aria-label="Tirar esta linha">✕</button>`}</td></tr>`).join("");
    const pode = !!info && !T.gerando;
    queueMicrotask(tmoDepois);
    return `<div class="tmo-fundo" data-acao="tm-fechar"></div>
      <div class="tmo ${T.soVer ? "tmo-ver" : ""}" role="dialog" aria-modal="true" aria-labelledby="tmo-t">
        <header class="tmo-topo"><div class="pilha" style="gap:2px;min-width:0"><span class="tmo-chip">${esc(P)} · ${T.soVer ? "Termo salvo" : T.editId ? "Termo salvo · editando" : "Termo de adesão"}</span><b id="tmo-t">${esc(tmV("cliente") || "Cliente sem nome")}</b></div>
          <div class="tmo-acoes"><button type="button" class="btn btn-sec" data-acao="tm-fechar">Voltar</button>${T.soVer ? `<button type="button" class="btn btn-sec" data-acao="tm-rebaixar" data-id="${esc(T.editId)}">Baixar Word</button><button type="button" class="btn tmo-salvar" data-acao="tm-editar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Editar</button>` : `${T.editId ? `<button type="button" class="btn btn-sec" data-acao="tm-salvar" data-novo="1" ${pode ? "" : "disabled"}>Salvar como novo</button>` : ""}
          <button type="button" class="btn tmo-salvar" data-acao="tm-salvar" ${pode ? "" : "disabled"}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg>${T.gerando ? "Salvando…" : info === null ? `Falta o modelo de ${esc(P)}` : info === undefined ? "Conferindo o modelo…" : T.editId ? "Salvar alterações e baixar" : "Salvar e baixar Word"}</button>`}</div></header>
        <div class="tmo-corpo">
          <aside class="tmo-lado" id="tmo-avisos">${tmoAvisos()}</aside>
          <div class="tmo-folha-wrap"><article class="tmo-folha" aria-label="Termo de adesão">
            <div class="tmo-cab"><img src="marca/workoffice-escuro.png" alt="workoffice"><span>R. Guaiaó 66, Aparecida - Conj 1613 e 1614<br>Santos/SP - CEP 11035-260<br>+55 13 3221-5119<br>www.workoffice.com.br</span></div>
            <h2 class="tmo-titulo">${esc(cfg.titulo || P)} - FORMULÁRIO DE ADESÃO</h2>
            ${cfg.semCabecalho ? "" : `<div class="tmo-g tmo-g3">${tmoCel("Proposta Nº", "numero_proposta")}<label class="tmo-c"><span class="tmo-r">Consultor / Agente Comercial</span>${tmoIn("consultor", "", 'list="tm-pessoas"')}<datalist id="tm-pessoas">${(S.op.pessoas || S.lg.pessoas || []).map((p) => `<option value="${esc(p.nome)}">`).join("")}</datalist></label>${tmoCel("Validade da proposta", "validade")}</div>`}
            <div class="tmo-g tmo-g4">
              ${tmoCel("Razão social", "cliente", "tmo-s3")}${tmoCel("CNPJ/CPF", "doc")}
              ${tmoCel("Endereço", "logradouro", "tmo-s2")}${tmoCel("Número", "numero")}${tmoCel("Complemento", "complemento")}
              ${tmoCel("Bairro", "bairro")}${tmoCel("Cidade", "cidade")}${tmoCel("Estado", "uf", "", 'maxlength="2"')}${tmoCel("CEP", "cep")}
              ${tmoPessoas()}
              ${tmoCel("Telefone", "telefone", "tmo-g-tel")}
              ${tmoCel("Inscrição Municipal", "inscricao", "tmo-s3")}${tmoCel("Telefone celular", "celular")}
            </div>
            <p class="tmo-legal">O presente formulário é parte integrante do CONTRATO DE TERMOS E CONDIÇÕES DE USO DA PLATAFORMA WORKOFFICE.COM.BR e apenas terá validade legal se forem analisados em conjunto. Sendo assim, sob nenhuma hipótese este formulário poderá ser interpretado como um contrato apartado, novo ou adicional a qualquer outro senão aquele aqui mencionado.</p>
            <table class="tmo-val"><tbody>${val}</tbody></table>
            <div class="tmo-lin-acoes"><button type="button" class="tmo-mais" data-acao="tm-lin-add">+ Linha</button>${T.linhas ? '<button type="button" class="tmo-mais tmo-refazer" data-acao="tm-lin-refazer">Refazer a tabela pelas informações</button>' : ""}</div>
            <p class="tmo-legal">Na certeza de estarmos oferecendo os serviços que irão colaborar com o sucesso do projeto e missão de sua empresa, nos colocamos a sua disposição.</p>
            <p class="tmo-legal"><b>O aceite desta Proposta efetiva-se mediante a assinatura eletrônica do presente via D4sign.</b></p>
          </article></div>
        </div>
      </div>`;
  }
  const tmoAjusta = (ta) => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; };
  function tmoDepois() { // depois de desenhar: textareas do tamanho do texto e foco no termo
    const o = app.querySelector(".tmo"); if (!o) return;
    o.querySelectorAll(".tmo-ta").forEach(tmoAjusta);
  }
  function tmAbrir() { const T = S.tm; T.aberto = true; render(); tmoDepois(); const f = app.querySelector(".tmo .tm-vazio:not(.tmo-opc)") || app.querySelector(".tmo-salvar"); f?.focus({ preventScroll: true }); }
  function tmFechar() { const T = S.tm; if (T.editId) { const tipo = T.tipo; Object.assign(T, TM_VAZIO(), { tipo, aba: "feitos" }); render(); return; } T.aberto = false; render(); $("#tm-msg")?.focus({ preventScroll: true }); }
  function tmoRedesenhar() { // redesenha o termo aberto sem perder a rolagem
    const o = app.querySelector(".tmo-corpo"), y = o ? o.scrollTop : 0, fy = app.querySelector(".tmo-folha-wrap")?.scrollTop || 0;
    render(); tmoDepois(); const n = app.querySelector(".tmo-corpo"); if (n) n.scrollTop = y; const fw = app.querySelector(".tmo-folha-wrap"); if (fw) fw.scrollTop = fy;
  }
  function tmAtualizar() { // redesenha só as partes que mudam (sem perder o foco de quem está digitando)
    const T = S.tm; if (S.view !== "termos" || T.aba !== "fazer") return;
    const r = $("#tm-res"); if (r) r.innerHTML = tmResultado();
    const l = $("#tm-ligado"); if (l) l.innerHTML = tmLigado();
    const st = $("#tm-pdf-st"); if (st) st.innerHTML = tmPdfSt();
    const av = $("#tmo-avisos"); if (av) av.innerHTML = tmoAvisos();
    const t = $("#tmo-t"); if (t) t.textContent = tmV("cliente") || "Cliente sem nome";
  }
  function tmFeitos() {
    const T = S.tm; if (!T.lista) return '<div class="pr-vazio"><b>Carregando…</b></div>';
    const q = prSa(T.busca), xs = T.lista.filter((x) => !q || prSa(x.cliente).includes(q));
    const busca = `<div class="campo" style="max-width:420px;margin-bottom:14px"><label for="tm-busca">Procurar</label><input id="tm-busca" class="input" type="search" value="${esc(T.busca)}" placeholder="Nome do cliente"></div>`;
    if (!xs.length) return busca + `<div class="pr-vazio"><b>${T.lista.length ? "Nada com esse nome." : "Nenhum termo feito ainda."}</b></div>`;
    return busca + `<div class="pr-grade">${xs.map((x) => { const meu = x.usuario_id === S.user.id || S.perfil?.papel === "admin", d = x.dados || {}, t = x.tipo || "scc";
      const mens = (d.linhas || []).find((l) => /^mensalidade/i.test(String(l.txt || "").trim()) && l.val) || (d.linhas || []).find((l) => l.tipo !== "adesao" && l.val) || null, mv = mens ? mens.val : d.mensal?.valor ? Termos.reais(d.mensal.valor) : "";
      const rotMv = mens && /^mensalidade/i.test(String(mens.txt || "").trim()) ? "mensalidade" : mens ? String(mens.txt || "").split(/[(.]/)[0].trim().slice(0, 40).toLowerCase() : "";
      const ades = (d.linhas || []).find((l) => l.tipo === "adesao"), pes = { nome: (((S.op.pessoas || S.lg.pessoas || []).find((y) => y.id === x.usuario_id)?.nome) || "").split(/\s+/)[0] || "Alguém" };
      return `<article class="pr-card"><div class="pr-faixa" style="--c:${TM_COR[t]}"><span class="pr-faixa-prod">${esc(TM_NOME[t] || "SCC Online")} · Termo de adesão</span><h3>${esc(x.cliente)}</h3><span class="pr-faixa-data">${ddmmaaaa(String(x.criado_em).slice(0, 10))}${d.cidade ? ` · ${esc(d.cidade)}${d.uf ? " - " + esc(d.uf) : ""}` : ""}</span></div>
        <div class="pr-corpo"><div class="pr-mensal"><b>${esc(mv || "—")}</b>${mv ? `<span>${esc(rotMv || "mensalidade")}</span>` : ""}</div>
          <div class="pr-adesao"><span>Adesão</span><b>${esc(ades ? ades.val || "Isenta" : d.adesao?.isento ? "Isenta" : d.adesao?.total ? Termos.reais(d.adesao.total) : "—")}</b></div>
          <div class="pr-adesao"><span>Responsável</span><b>${esc(d.resp?.nome || "—")}</b></div>
          <div class="pr-rodape"><span class="pr-quem"><span class="pr-av">${esc((pes.nome || "?")[0])}</span>${esc(pes.nome)}</span></div></div>
        <div class="pr-acoes2"><button type="button" class="mini pr-b-baixar" data-acao="tm-abrir-salvo" data-ver="1" data-id="${x.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>Ver</button><button type="button" class="mini" data-acao="tm-abrir-salvo" data-id="${x.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>Editar</button><button type="button" class="mini pr-b-lixo" data-acao="tm-rebaixar" data-id="${x.id}" aria-label="Baixar o termo de ${esc(x.cliente)} em Word" title="Baixar em Word"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/></svg></button>
        ${meu ? `<button type="button" class="mini pr-excluir pr-b-lixo" data-acao="tm-excluir" data-id="${x.id}" aria-label="Excluir o termo de ${esc(x.cliente)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3"/></svg></button>` : ""}</div></article>`; }).join("")}</div>`;
  }
  async function tmModelo(tipo) {
    const T = S.tm; if (T.modelos[tipo]) return T.modelos[tipo];
    const info = T.modelosInfo?.[tipo]; if (!info) throw new Error("sem modelo");
    const { data, error } = await sb.storage.from("propostas").download(info.arquivo); if (error) throw error;
    T.modelos[tipo] = await data.arrayBuffer(); return T.modelos[tipo];
  }
  function tmBaixarArquivo(blob, nome) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nome.replace(/[\\/:*?"<>|]/g, "-") + ".docx"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }
  async function tmGerar(d, tipo, salvar, comoNovo) {
    const r = await Termos.preencherTermo(await tmModelo(tipo), d, { JSZip: window.JSZip });
    if (salvar) {
      const T = S.tm, guarda = JSON.parse(JSON.stringify(d));
      const linha = { tipo, cliente: d.cliente || "Sem nome", ficha_id: T.ficha, proposta_id: T.propId, mensagem: T.msg, dados: { ...guarda, ed: T.ed, nTest: T.nTest, linhasEd: !!T.linhas, pdf: T.pdf } };
      let feito = false;
      if (T.editId && !comoNovo) { // termo aberto de Termos feitos: grava por cima
        const { data, error } = await sb.from("termos").update(linha).eq("id", T.editId).select("id");
        if (error) console.error(error); else if (data && data.length) feito = true;
        if (!feito) toast("Não deu para mudar o termo salvo; vou guardar como um termo novo.");
      }
      if (!feito) { const { error } = await sb.from("termos").insert(linha); if (error) { console.error(error); toast("Não deu para salvar o termo. Tente de novo."); return false; } }
      T.lista = null; carregarTermos();
    }
    tmBaixarArquivo(r.arquivo, r.nome);
    if (r.avisos.length) toast(r.avisos.join(" "));
    return true;
  }
  const tmDeGuardado = (x) => { const d = x.dados || {}; const conv = (s) => (s ? new Date(s) : null);
    if (d.adesao) { d.adesao.primeira = conv(d.adesao.primeira); d.adesao.datas = (d.adesao.datas || []).map(conv); } if (d.mensal) d.mensal.inicio = conv(d.mensal.inicio); return d; };
  // pega o que mudou numa linha da tabela de valores (a partir daí as linhas ficam como a pessoa deixou)
  const tmLinhasEditaveis = () => { const T = S.tm; if (!T.linhas) T.linhas = tmLinhasAuto().map((l) => ({ ...l })); return T.linhas; };
  // testemunhas como estão na tela (para tirar uma do meio)
  function tmTestAtuais() { const xs = []; for (let i = 0; i < tmNTest(); i++) xs.push({ nome: tmV(`t${i}_nome`), cpf: tmV(`t${i}_cpf`), email: tmV(`t${i}_email`) }); return xs; }
  function tmAbrirSalvo(x, soVer) {
    const T = S.tm, d = x.dados || {};
    Object.assign(T, TM_VAZIO(), { aba: "fazer", tipo: x.tipo || "scc", tipoManual: true, msg: x.mensagem || "", pdf: d.pdf || null, pdfNome: d.pdf ? "cartão CNPJ" : "", propId: x.proposta_id, propManual: !!x.proposta_id, editId: x.id, soVer: !!soVer });
    tmLer();
    const ed = { ...(d.ed || {}) };
    for (const k of ["cliente", "doc", "logradouro", "numero", "complemento", "bairro", "cidade", "uf", "cep", "telefone", "celular", "inscricao", "numero_proposta", "consultor", "validade"]) if (d[k] != null) ed[k] = String(d[k]);
    if (d.resp) { ed.resp_nome = d.resp.nome || ""; ed.resp_cpf = d.resp.cpf || ""; ed.resp_email = d.resp.email || ""; }
    const ts = (d.testemunhas || []).filter((t) => t.nome || t.cpf || t.email);
    ts.forEach((t, i) => { ed[`t${i}_nome`] = t.nome || ""; ed[`t${i}_cpf`] = t.cpf || ""; ed[`t${i}_email`] = t.email || ""; });
    if (!ts.length) { ed.t0_nome = ""; ed.t0_cpf = ""; ed.t0_email = ""; }
    T.ed = ed; T.nTest = Math.max(1, ts.length);
    T.linhas = Array.isArray(d.linhas) && d.linhas.length ? d.linhas.map((l) => ({ ...l })) : null;
    tmAbrir();
  }
  let tmColando = false;
  app.addEventListener("paste", (ev) => {
    const t = ev.target; if (S.view !== "termos" || t.id !== "tm-msg") return;
    const T = S.tm, tudo = !t.value.trim() || (t.selectionStart === 0 && t.selectionEnd === t.value.length);
    if (tudo) { const tipo = T.tipo, tipoManual = T.tipoManual, pdf = T.pdf, pdfNome = T.pdfNome; Object.assign(T, TM_VAZIO(), { tipo, tipoManual, pdf, pdfNome }); } // o produto escolhido na mão continua // cliente novo: nada do anterior
    tmColando = true;
  });
  app.addEventListener("input", (ev) => {
    const t = ev.target, T = S.tm; if (S.view !== "termos") return;
    if (t.id === "tm-busca") { T.busca = t.value; render(); const b = $("#tm-busca"); if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); } return; }
    if (t.id === "tm-msg") {
      const tipoAntes = T.tipo; T.msg = t.value; tmLer();
      const dica = t.closest(".pr-caixa")?.querySelector(".pr-dica"); if (dica) dica.hidden = !!T.msg.trim();
      if (tmColando) { tmColando = false; if (T.msg.trim()) { tmAbrir(); return; } }
      if (T.tipo !== tipoAntes) { const pos = t.selectionStart; render(); const n = $("#tm-msg"); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch { /* */ } } return; }
      tmAtualizar(); return;
    }
    if (t.dataset.tml != null) {
      const L = tmLinhasEditaveis(), l = L[+t.dataset.tml]; if (!l) return;
      l[t.dataset.c] = t.value;
      tmoAjusta(t); if (t.dataset.c === "val") t.classList.toggle("tm-vazio", !t.value.trim() && l.tipo !== "adesao");
      if (!app.querySelector(".tmo-refazer")) { const a = app.querySelector(".tmo-lin-acoes"); if (a) a.insertAdjacentHTML("beforeend", '<button type="button" class="tmo-mais tmo-refazer" data-acao="tm-lin-refazer">Refazer a tabela pelas informações</button>'); }
      tmAtualizar(); return;
    }
    if (t.dataset.tm) {
      const k = t.dataset.tm; T.ed[k] = t.value; t.classList.toggle("tm-vazio", !t.value && !t.classList.contains("tmo-opc"));
      if (k === "cliente") tmLigar();
      if (k === "doc" && docSo(t.value).length === 14) tmBuscarCnpj(docSo(t.value));
      tmAtualizar();
    }
  });
  app.addEventListener("change", (ev) => {
    if (ev.target.id === "tm-pdf-arq") { tmLerPdf(ev.target.files[0]); ev.target.value = ""; }
    if (ev.target.id === "tm-modelo") tmEnviarModelo(ev.target.files[0]);
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && S.view === "termos" && S.tm.aberto && !DP.el) { ev.preventDefault(); tmFechar(); } });
  app.addEventListener("dragover", (ev) => { const z = ev.target.closest?.("#tm-pdf"); if (!z) return; ev.preventDefault(); z.classList.add("tm-pdf-sobre"); });
  app.addEventListener("dragleave", (ev) => { ev.target.closest?.("#tm-pdf")?.classList.remove("tm-pdf-sobre"); });
  app.addEventListener("drop", (ev) => { const z = ev.target.closest?.("#tm-pdf"); if (!z) return; ev.preventDefault(); z.classList.remove("tm-pdf-sobre"); tmLerPdf(ev.dataTransfer.files[0]); });
  async function tmEnviarModelo(arq) {
    const T = S.tm; if (!arq) return;
    if (!/\.docx$/i.test(arq.name)) { toast("Envie o termo em Word (.docx)."); return; }
    T.enviando = true; render();
    try {
      const buf = await arq.arrayBuffer(); await JSZip.loadAsync(buf); // confere se é um Word de verdade
      const { error } = await sb.storage.from("propostas").upload(tmArquivo(T.tipo), arq, { upsert: true, contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
      if (error) throw error;
      T.modelos[T.tipo] = buf; toast(`Modelo do termo de ${TM_NOME[T.tipo]} salvo.`);
    } catch (e) { console.error(e); toast("Não deu para enviar o modelo. Ele é um arquivo .docx?"); }
    finally { T.enviando = false; T.lista = null; carregarTermos(); }
  }
  app.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-acao]"); if (!b || !b.dataset.acao.startsWith("tm-")) return;
    const T = S.tm, a = b.dataset.acao;
    if (a === "tm-aba") { T.aba = b.dataset.v; T.aberto = false; render(); window.scrollTo(0, 0); }
    else if (a === "tm-tipo") { T.tipo = b.dataset.v; T.tipoManual = true; if (!T.propManual) tmLigar(); render(); }
    else if (a === "tm-pdf-tirar") { ev.preventDefault(); T.pdf = null; T.pdfNome = ""; tmLigar(); tmAtualizar(); }
    else if (a === "tm-abrir") tmAbrir();
    else if (a === "tm-fechar") tmFechar();
    else if (a === "tm-limpar") { const tipo = T.tipo; Object.assign(T, TM_VAZIO(), { tipo }); render(); $("#tm-msg")?.focus(); }
    else if (a === "tm-test-add") { T.nTest = tmNTest() + 1; tmoRedesenhar(); app.querySelector(`.tmo [data-tm="t${T.nTest - 1}_nome"]`)?.focus(); }
    else if (a === "tm-test-tirar") {
      const xs = tmTestAtuais(); xs.splice(+b.dataset.i, 1);
      for (let i = 0; i < xs.length + 1; i++) for (const c of ["nome", "cpf", "email"]) T.ed[`t${i}_${c}`] = xs[i] ? xs[i][c] : "";
      T.nTest = Math.max(1, xs.length); tmoRedesenhar();
    }
    else if (a === "tm-lin-add") { const L = tmLinhasEditaveis(); L.push({ tipo: "outro", txt: "", val: "" }); tmoRedesenhar(); const tas = app.querySelectorAll(".tmo-ta"); tas[tas.length - 1]?.focus(); }
    else if (a === "tm-lin-tirar") { const L = tmLinhasEditaveis(); L.splice(+b.dataset.i, 1); tmoRedesenhar(); }
    else if (a === "tm-lin-refazer") { T.linhas = null; tmoRedesenhar(); toast("Tabela refeita pelas informações coladas."); }
    else if (a === "tm-abrir-salvo") { const x = (T.lista || []).find((y) => String(y.id) === b.dataset.id); if (x) tmAbrirSalvo(x, !!b.dataset.ver); }
    else if (a === "tm-editar") { T.soVer = false; tmoRedesenhar(); app.querySelector(".tmo-folha .tmo-in")?.focus({ preventScroll: true }); }
    else if (a === "tm-salvar") {
      const d = tmDados(); if (!d.cliente) { toast("Escreva a razão social do cliente."); app.querySelector('.tmo [data-tm="cliente"]')?.focus(); return; }
      T.gerando = true; tmoRedesenhar();
      let ok = false;
      const editando = !!T.editId && !b.dataset.novo;
      try { ok = await tmGerar(d, T.tipo, true, !!b.dataset.novo); }
      catch (e) { console.error(e); toast("Não deu para montar o termo. Confira se o modelo está certo."); }
      finally { T.gerando = false; }
      if (ok) { const tipo = T.tipo; Object.assign(T, TM_VAZIO(), { tipo, aba: editando ? "feitos" : "fazer" }); render(); window.scrollTo(0, 0); toast(editando ? `Termo de ${d.cliente} atualizado e baixado.` : `Termo de ${d.cliente} salvo em Termos feitos e baixado.`); }
      else tmoRedesenhar();
    }
    else if (a === "tm-rebaixar") {
      const x = (T.lista || []).find((y) => String(y.id) === b.dataset.id); if (!x) return;
      b.disabled = true; try { await tmGerar(tmDeGuardado(JSON.parse(JSON.stringify(x))), x.tipo || "scc", false); } catch (e) { console.error(e); toast("Não deu para montar o termo. Confira se o modelo está certo."); } finally { b.disabled = false; }
    }
    else if (a === "tm-versao") {
      const x = (T.lista || []).find((y) => String(y.id) === b.dataset.id); if (!x) return; const d = x.dados || {};
      Object.assign(T, TM_VAZIO(), { aba: "fazer", tipo: x.tipo || "scc", tipoManual: true, msg: x.mensagem || "", ed: d.ed || {}, pdf: d.pdf || null, pdfNome: d.pdf ? "cartão CNPJ" : "", propId: x.proposta_id, propManual: !!x.proposta_id });
      tmLer();
      if (d.linhas && (d.linhasEd || !x.mensagem)) T.linhas = d.linhas.map((l) => ({ ...l }));
      T.nTest = d.nTest != null ? d.nTest : d.extraTest ? Math.max(1, T.base.nTest || 0) + d.extraTest : null;
      tmAbrir(); toast("Mude o que precisar e salve: vira um termo novo.");
    }
    else if (a === "tm-excluir") {
      const x = (T.lista || []).find((y) => String(y.id) === b.dataset.id); if (!x) return;
      if (b.dataset.certeza !== "1") { // dois cliques: o primeiro pede confirmação no próprio botão
        b.dataset.certeza = "1"; b.classList.add("pr-excluir-conf"); b.textContent = "Confirmar exclusão"; b.setAttribute("aria-label", `Confirmar: excluir o termo de ${x.cliente}`);
        setTimeout(() => { if (b.isConnected && b.dataset.certeza === "1") render(); }, 4000); return;
      }
      const { error } = await sb.from("termos").delete().eq("id", x.id);
      if (error) { toast("Não deu para excluir."); return; } T.lista = T.lista.filter((y) => y.id !== x.id); render(); toast("Termo excluído.");
    }
  });

  /* ---- Raio-X: digita o nome e a cidade (ou cola o print do Google) e o sistema acha a administradora:
     dono (sócios na Receita), CNPJ, telefones e e-mail. Procura primeiro no banco (tabela empresas / view mapa);
     se não achar, lista a cidade na fonte pública (acao "listar" de buscar-administradoras), grava as parecidas
     (acao "gravar") e mostra. O print é lido no navegador (Tesseract.js, carregado só na hora). */
  S.rx = { fase: "entrada", aba: "nome", nome: "", cidade: "", lista: "", buscando: false, etapa: "", res: null, print: null, fila: [], filaSel: -1 };
  const RX_COLS = "cnpj,cnpj_basico,razao_social,nome_fantasia,situacao,data_inicio,tipo,uf,municipio,logradouro,numero,complemento,bairro,cep,telefone1,telefone2,whatsapp,email,porte,site,site_situacao,sistema,sistema_status,sistema_marcado,sistema_pista,sistema_em,removido";
  const RX_TITULOS = [
    ["Qual vai ser a ", "próxima administradora", " que vamos prospectar?"],
    ["Toda administradora tem um dono. ", "Vamos descobrir quem é.", ""],
    ["Achou no Google? ", "Em segundos você sabe com quem falar.", ""],
  ];
  // palavras que quase toda administradora tem no nome: não servem para diferenciar uma da outra
  const RX_GENERICAS = new Set(("ltda me epp eireli sa s a ss slu cia de da do das dos e em o a the administracao administracoes administradora administradoras adm adms admin "
    + "condominio condominios condominial condominiais condom predial prediais imoveis imovel imobiliaria imobiliarias bens servicos servico gestao gestora assessoria consultoria "
    + "sindico sindicos sindica profissional empreendimentos negocios solucoes grupo empresa empresarial").split(" "));
  const rxPalavras = (s) => norm(s).replace(/&/g, " e ").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);
  // 0 a 1: quanto do nome digitado aparece no nome da empresa (as palavras que diferenciam valem mais)
  function rxNota(q, r) {
    const alvo = rxPalavras(`${r.razao_social || ""} ${r.nome_fantasia || r.nome || ""}`); if (!alvo.length) return 0;
    const todas = rxPalavras(q).filter((w) => w.length >= 2), nucleo = todas.filter((w) => !RX_GENERICAS.has(w) && w.length >= 3);
    const usa = nucleo.length ? nucleo : todas; if (!usa.length) return 0;
    const tem = (w) => alvo.some((a) => a === w || (w.length >= 4 && (a.startsWith(w) || w.startsWith(a) && a.length >= 4)));
    let n = usa.filter(tem).length / usa.length;
    if (nucleo.length && todas.length > nucleo.length) n = n * .85 + .15 * (todas.filter(tem).length / todas.length);
    return Math.round(n * 100) / 100;
  }
  const rxDigitos = (s) => String(s || "").replace(/\D/g, "");
  function rxFone(s) {
    let d = rxDigitos(s); if (d.startsWith("55") && d.length >= 12) d = d.slice(2); if (d.length < 10 || d.length > 11) return "";
    const n = d.slice(2); return n.length === 9 ? `(${d.slice(0, 2)}) ${n.slice(0, 5)}-${n.slice(5)}` : `(${d.slice(0, 2)}) ${n.slice(0, 4)}-${n.slice(4)}`;
  }
  // "Mongaguá/SP", "Mongaguá - SP", "Mongaguá, São Paulo", "Mongaguá"
  function rxCidade(t) {
    let s = String(t || "").trim().replace(/\s+/g, " "); if (!s) return { cidade: "", uf: "" };
    let m = s.match(/^(.*?)[\s,/-]+([A-Za-z]{2})$/);
    if (m && UFS.some((u) => u[0] === m[2].toUpperCase())) return { cidade: m[1].trim(), uf: m[2].toUpperCase() };
    m = s.match(/^(.*?)[,/-]\s*([^,/-]+)$/);
    if (m) { const u = UFS.find((x) => norm(x[1]) === norm(m[2])); if (u) return { cidade: m[1].trim(), uf: u[0] }; }
    return { cidade: s, uf: "" };
  }
  const rxDono = (s) => /administrador|presidente|diretor|titular|empres[aá]rio/i.test(s.qualificacao || "");

  // procura no banco: pelo CNPJ, pelo telefone do print ou pelo nome (na cidade, ou no Brasil todo se não tiver cidade)
  async function rxNoBanco({ nome, cidade, uf, tel, cnpj }) {
    if (cnpj) { const { data } = await sb.from("mapa").select(RX_COLS).eq("cnpj", cnpj).limit(1); return { rows: data || [], porTel: false }; }
    if (tel) {
      const { data } = await sb.from("mapa").select(RX_COLS).or(`telefone1.eq.${tel},telefone2.eq.${tel}`).limit(20);
      const ok = (data || []).filter((r) => !nome || rxNota(nome, r) >= .5);
      if (ok.length) return { rows: ok, porTel: true };
    }
    if (!nome) return { rows: [], porTel: false };
    let q = sb.from("mapa").select(RX_COLS).limit(3000);
    if (cidade) q = q.ilike("municipio", norm(cidade).replace(/[%_]/g, ""));
    if (uf) q = q.eq("uf", uf);
    if (!cidade) {
      const nucleo = rxPalavras(nome).filter((w) => !RX_GENERICAS.has(w) && w.length >= 3).sort((a, b) => b.length - a.length);
      const w = nucleo[0] || rxPalavras(nome).sort((a, b) => b.length - a.length)[0]; if (!w) return { rows: [], porTel: false };
      q = q.or(`razao_social.ilike.%${w}%,nome_fantasia.ilike.%${w}%`).limit(200);
    }
    const { data } = await q;
    return { rows: (data || []).map((r) => ({ ...r, nota: rxNota(nome, r) })).filter((r) => r.nota >= .5).sort((a, b) => b.nota - a.nota).slice(0, 8), porTel: false };
  }
  // fora do banco: lista a cidade na fonte pública, separa as parecidas e grava (a função consulta a Receita)
  async function rxNaFonte(nome, cidade, uf, avisar) {
    const achadas = []; let pagina = 1, voltas = 0, total = 0;
    while (pagina && voltas < 8) {
      avisar(voltas ? `Procurando na lista de ${cidade}… (${fmtN(total)} empresas olhadas)` : `Não estava no sistema. Procurando na lista de ${cidade}…`);
      const r = await chamar(FUNCAO, { acao: "listar", cidade, uf, pagina });
      if (r.erro) return { erro: r.erro === "cidade_nao_encontrada" ? `Não achei a cidade "${cidade}/${uf}" na fonte. Confira o nome da cidade.` : "A fonte pública não respondeu agora. Tente de novo em instantes." };
      total += (r.empresas || []).length;
      for (const e of r.empresas || []) { const n = rxNota(nome, { razao_social: e.nome }); if (n >= .5) achadas.push({ ...e, nota: n }); }
      if (achadas.some((a) => a.nota >= 1)) break;
      pagina = r.proxima; voltas++;
    }
    if (!achadas.length) return { rows: [], olhadas: total };
    achadas.sort((a, b) => b.nota - a.nota);
    const cnpjs = achadas.slice(0, 5).map((a) => a.cnpj);
    avisar("Achei. Buscando o dono e os telefones na Receita…");
    const g = await chamar(FUNCAO, { acao: "gravar", cnpjs });
    if (g.erro) return { erro: "Achei na lista, mas a Receita não respondeu agora. Tente de novo em instantes." };
    const { data } = await sb.from("mapa").select(RX_COLS).in("cnpj", cnpjs);
    const nota = new Map(achadas.map((a) => [a.cnpj, a.nota]));
    return { rows: (data || []).map((r) => ({ ...r, nota: nota.get(r.cnpj) || rxNota(nome, r) })).sort((a, b) => b.nota - a.nota), olhadas: total, novas: true };
  }
  // uma busca completa: devolve { status: "achada" | "parecidas" | "nada" | "erro", cands, escolhido, porTel, msg }
  async function rxProcurar(p, avisar = () => {}) {
    const cnpj = rxDigitos(p.nome).length === 14 ? rxDigitos(p.nome) : "";
    const tel = rxFone(p.tel), base = { ...p, cnpj, tel };
    avisar(cnpj ? "Procurando o CNPJ…" : "Procurando nas empresas do sistema…");
    let { rows, porTel } = await rxNoBanco(base);
    if (cnpj && !rows.length) {
      avisar("Buscando o CNPJ na Receita…");
      const g = await chamar(FUNCAO, { acao: "gravar", cnpjs: [cnpj] });
      if (g.erro) return { status: "erro", msg: "A Receita não respondeu agora. Tente de novo em instantes." };
      if (g.holdings) return { status: "nada", msg: "Esse CNPJ é de uma holding (empresa de participações), não de uma administradora." };
      rows = (await sb.from("mapa").select(RX_COLS).eq("cnpj", cnpj).limit(1)).data || [];
    }
    let fonte = false;
    if (!cnpj && !porTel && !(rows[0]?.nota >= 1) && p.cidade) {
      if (!p.uf) return { status: rows.length ? "parecidas" : "nada", cands: rows, msg: rows.length ? "" : "Coloque a UF junto da cidade (ex.: Mongaguá/SP) para eu procurar na Receita." };
      const f = await rxNaFonte(p.nome, p.cidade, p.uf, avisar);
      if (f.erro && !rows.length) return { status: "erro", msg: f.erro };
      const vistos = new Set(rows.map((r) => r.cnpj));
      rows = [...rows, ...(f.rows || []).filter((r) => !vistos.has(r.cnpj))].sort((a, b) => (b.nota || 0) - (a.nota || 0));
      fonte = !!f.novas;
      if (!rows.length) return { status: "nada", msg: `Olhei ${fmtN(f.olhadas || 0)} empresas de ${p.cidade}/${p.uf} e nenhuma tem esse nome. Tente só a palavra principal do nome, ou o CNPJ.` };
    }
    if (!rows.length) return { status: "nada", msg: p.cidade ? "Não achei. Confira o nome e a cidade." : "Não achei no sistema. Coloque a cidade com a UF (ex.: Mongaguá/SP) para eu procurar na Receita." };
    rows = rows.filter((r) => !r.removido || rows.length === 1);
    await carregarSocios(rows.map((r) => r.cnpj_basico));
    // confere pelo telefone do print quando ele veio
    if (tel && !porTel) { const t = rows.find((r) => r.telefone1 === tel || r.telefone2 === tel); if (t) { porTel = true; rows = [t, ...rows.filter((r) => r !== t)]; } }
    const fortes = rows.filter((r) => (r.nota ?? 1) >= 1);
    const certo = cnpj || porTel || rows.length === 1 || fortes.length === 1;
    const escolhido = certo ? (porTel || cnpj ? rows[0] : fortes[0] || rows[0]).cnpj : null;
    return { status: certo ? "achada" : "parecidas", cands: rows.slice(0, 8), escolhido, porTel, fonte };
  }

  // ---- leitura do print (no navegador)
  let rxOcr = null;
  function rxCarregarOcr() {
    if (window.Tesseract) return Promise.resolve();
    if (!rxOcr) rxOcr = new Promise((ok, falha) => { const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; s.onload = ok; s.onerror = () => { rxOcr = null; falha(new Error("ocr")); }; document.head.appendChild(s); });
    return rxOcr;
  }
  const RX_ESTADOS = new Map(UFS.map(([s, n]) => [norm(n), s]));
  function rxLerTexto(txt) {
    const linhas = String(txt || "").split(/\n+/).map((l) => l.replace(/[|•·]+/g, " ").replace(/\s+/g, " ").trim()).filter((l) => l.length > 2);
    const tudo = linhas.join("\n");
    const tm = tudo.match(/\(?\b(\d{2})\)?\s*(9?\d{4})\s*[-.\s]?\s*(\d{4})\b/);
    const tel = tm ? rxFone(tm[1] + tm[2] + tm[3]) : "";
    let cidade = "", uf = "", endereco = "";
    const end = linhas.find((l) => /^endere[cç]o/i.test(l));
    if (end) {
      endereco = end.replace(/^endere[cç]o\s*:?\s*/i, "");
      const i = linhas.indexOf(end), cont = linhas[i + 1] && /\d{5}-?\d{3}/.test(linhas[i + 1]) ? " " + linhas[i + 1] : "";
      const m = (endereco + cont).match(/-\s*([A-Za-zÀ-ú' .]+?)\s*-\s*([A-Z]{2})\b/);
      if (m) { cidade = m[1].trim(); uf = m[2]; }
      endereco = endereco.replace(/,?\s*\d{5}-?\d{3}.*$/, "").replace(/,?\s*[A-Za-zÀ-ú' .]+\s*-\s*[A-Z]{2}\b.*$/, "").trim();
    }
    if (!cidade) {
      const m = tudo.match(/\bem\s+([A-ZÀ-Ú][A-Za-zÀ-ú' ]+?),\s*([A-Za-zÀ-ú ]+?)\s*(?:\n|$)/);
      if (m) { cidade = m[1].trim(); uf = RX_ESTADOS.get(norm(m[2])) || ""; }
    }
    const ruim = (l) => /:|avalia|ver fotos|ver por fora|rotas|^site\b|hor[aá]rio|aberto|fecha|reabre|escrit[oó]rio da empresa|google/i.test(l) || (l.replace(/[^0-9]/g, "").length > l.length / 3);
    let nome = linhas.find((l) => !ruim(l) && l.length <= 70 && /administra|condom|\badm\b|im[oó]ve|imobili|s[ií]ndic|gest[aã]o|predial/i.test(l)) || "";
    if (!nome) { const i = linhas.findIndex((l) => /^\d[,.]\d\b/.test(l)); if (i > 0 && !ruim(linhas[i - 1])) nome = linhas[i - 1]; }
    if (!nome) nome = linhas.filter((l) => !ruim(l) && /[a-zà-ú]{3}/i.test(l)).slice(0, 6).sort((a, b) => b.length - a.length)[0] || "";
    return { nome: nome.replace(/[^\wÀ-ú&.'\- ]+/g, "").trim(), tel, cidade, uf, endereco };
  }
  async function rxLerPrint(arquivo) {
    const R = S.rx;
    if (R.print?.url) URL.revokeObjectURL(R.print.url);
    R.print = { url: URL.createObjectURL(arquivo), lendo: true, prog: 0, campos: null };
    R.fase = "busca"; R.aba = "print"; R.res = null; R.filaSel = -1; rxPintar(true);
    try {
      await rxCarregarOcr();
      const { data } = await window.Tesseract.recognize(arquivo, "por", { logger: (m) => { if (m.status === "recognizing text" && S.rx.print) { S.rx.print.prog = Math.round(m.progress * 100); const el = $("#rx-prog"); if (el) el.textContent = `${S.rx.print.prog}%`; } } });
      const c = rxLerTexto(data.text);
      R.print.lendo = false; R.print.campos = c;
      if (!c.nome && !c.tel) { R.erro = ""; R.etapa = ""; R.print.falhou = true; rxPintar(); return; }
      R.nome = c.nome; R.cidade = c.cidade ? `${c.cidade}${c.uf ? "/" + c.uf : ""}` : "";
      rxPintar();
      await rxBuscar({ nome: c.nome, cidade: c.cidade, uf: c.uf, tel: c.tel });
    } catch (e) {
      console.error(e); R.print.lendo = false; R.print.falhou = true; rxPintar();
    }
  }

  async function rxBuscar(p) {
    const R = S.rx; if (R.buscando) return;
    R.buscando = true; R.res = null; R.filaSel = -1; R.etapa = "Procurando…"; rxPintar();
    try { R.res = await rxProcurar(p, (t) => { R.etapa = t; const el = $("#rx-status"); if (el) el.textContent = t; }); R.res.q = p; }
    catch (e) { console.error(e); R.res = { status: "erro", msg: "Algo deu errado na busca. Tente de novo." }; }
    finally { R.buscando = false; R.etapa = ""; if (R.res?.escolhido) rxGuardarRecente(R.res); rxPintar(); }
  }
  async function rxRodarFila(texto) {
    const R = S.rx;
    const itens = String(texto || "").split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 30).map((l) => {
      const m = l.match(/^(.*?)\s+[-–—|;]\s+(.+)$/) || l.match(/^(.*?),\s*(.+)$/);
      const { cidade, uf } = rxCidade(m ? m[2] : "");
      return { nome: (m ? m[1] : l).trim(), cidade, uf, status: "fila", res: null };
    });
    if (!itens.length) { toast("Escreva uma administradora por linha, com a cidade."); return; }
    R.fila = itens; R.res = null; R.filaSel = -1; R.buscando = true; rxPintar();
    for (let i = 0; i < itens.length; i++) {
      const it = itens[i]; it.status = "buscando"; R.etapa = `Procurando ${i + 1} de ${itens.length}: ${it.nome}`; rxPintar();
      try { it.res = await rxProcurar(it, (t) => { const el = $("#rx-status"); if (el) el.textContent = `${i + 1} de ${itens.length} · ${t}`; }); it.res.q = it; }
      catch { it.res = { status: "erro", msg: "Algo deu errado." }; }
      it.status = it.res.status;
      if (it.res.escolhido) rxGuardarRecente(it.res);
      if (R.filaSel < 0 && it.res.status === "achada") R.filaSel = i;
    }
    R.buscando = false; R.etapa = ""; rxPintar();
  }

  // últimas consultas (só neste navegador)
  const rxRecentes = () => { try { return JSON.parse(localStorage.getItem("rx-recentes") || "[]"); } catch { return []; } };
  function rxGuardarRecente(res) {
    const r = res.cands?.find((x) => x.cnpj === res.escolhido); if (!r) return;
    const l = [{ cnpj: r.cnpj, nome: nomeEmp(r), cidade: titulo(r.municipio || ""), uf: r.uf || "" }, ...rxRecentes().filter((x) => x.cnpj !== r.cnpj)].slice(0, 8);
    try { localStorage.setItem("rx-recentes", JSON.stringify(l)); } catch { /* sem armazenamento */ }
  }

  // ---- tela
  const rxResAtual = () => (S.rx.filaSel >= 0 ? S.rx.fila[S.rx.filaSel]?.res : S.rx.res);
  function rxCaixa() {
    const R = S.rx;
    if (R.fase === "entrada") return `<div class="rx-palco-botao rx-alvo"><span class="rx-anel" aria-hidden="true" data-texto="Nome e cidade · Print do Google · Dono · CNPJ · Telefone · "></span>
      <button type="button" class="rx-cta" data-acao="rx-abrir"><span>Procurar</span><span>agora</span><span class="rx-seta" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button></div>`;
    const aba = (k, l) => `<button type="button" class="rx-aba" data-acao="rx-aba" data-aba="${k}" aria-pressed="${R.aba === k}">${l}</button>`;
    const dis = R.buscando ? "disabled" : "";
    let corpo = "";
    if (R.aba === "nome") corpo = `<form class="rx-form" data-acao="rx-buscar" autocomplete="off">
        <label class="rx-campo rx-c-nome">Nome da administradora ou CNPJ<input name="nome" value="${esc(R.nome)}" placeholder="Ex.: Lazer Administração" required ${dis}></label>
        <label class="rx-campo rx-c-cid">Cidade/UF<input name="cidade" value="${esc(R.cidade)}" placeholder="Ex.: Mongaguá/SP" ${dis}></label>
        <button type="submit" class="rx-ir" ${dis}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>Fazer raio-X</button></form>`;
    else if (R.aba === "print") corpo = `<label class="rx-solta${R.print?.lendo ? " lendo" : ""}"><input type="file" accept="image/*" class="rx-arquivo" hidden ${dis}>
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/></svg>
        <b>${R.print?.lendo ? `Lendo o print… <span id="rx-prog">${R.print.prog || 0}%</span>` : "Cole o print aqui"}</b><span>Ctrl + V em qualquer lugar da página, arraste a imagem ou clique para escolher. Serve o cartão do Google, um site ou um anúncio. A imagem não sai do seu computador.</span></label>`;
    else corpo = `<form class="rx-form rx-form-lista" data-acao="rx-fila"><label class="rx-campo">Uma administradora por linha, com a cidade
        <textarea name="lista" rows="5" placeholder="Exata Administração - Santos/SP&#10;Metra Condomínios - Praia Grande/SP" ${dis}>${esc(R.lista)}</textarea></label>
        <button type="submit" class="rx-ir" ${dis}>Fazer raio-X da lista</button></form>`;
    return `<div class="rx-caixa rx-alvo"><div class="rx-abas" role="group" aria-label="Como procurar">${aba("nome", "Nome e cidade")}${aba("print", "Colar print")}${aba("lista", "Várias de uma vez")}</div>${corpo}
      <p class="rx-status" id="rx-status" role="status">${esc(R.etapa)}</p></div>`;
  }
  function rxPessoas(r) {
    const soc = [...(S.socios.get(r.cnpj_basico) || [])].sort((a, b) => Number(rxDono(b)) - Number(rxDono(a)));
    if (!soc.length) return `<div class="rx-donos-vazio">A Receita não informa os sócios desta empresa. Na ligação, pergunte quem é o responsável.</div>`;
    const donos = soc.filter(rxDono);
    const nota = donos.length > 1 ? `Os ${donos.length} são sócios-administradores na Receita. Na ligação, peça por qualquer um deles.` : donos.length ? "Peça por este nome na ligação." : "Ninguém aparece como administrador na Receita: peça pelo sócio.";
    return `<div class="rx-donos">${soc.slice(0, 6).map((s) => `<div class="rx-dono${rxDono(s) ? " principal" : ""}"><span class="rx-ini">${esc(ini(s.nome))}</span><span class="rx-dn"><b>${esc(nomeBonito(s.nome))}</b><span>${esc(s.qualificacao || "Sócio")}</span></span>
      <button type="button" class="rx-copiar" data-acao="rx-copiar" data-txt="${esc(nomeBonito(s.nome))}" aria-label="Copiar o nome ${esc(nomeBonito(s.nome))}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg></button></div>`).join("")}</div>
      <p class="rx-nota">${nota}${soc.length > 6 ? ` Mais ${soc.length - 6} sócios na Receita.` : ""}</p>`;
  }
  function rxSistema(r) {
    const s = sistemaDe(r), p = pistaDe(r);
    if (s.nome) return `<div class="rx-sis ${s.nome === NOSSO ? "rx-s-nosso" : "rx-s-ok"}"><span class="rx-rot">Sistema que usa</span><b>${esc(s.nome === NOSSO ? "SCC Online · já é cliente" : nomeSistema(s.nome))}</b><span>${s.nivel === "confirmado" ? "Confirmado pelo time." : "Visto pelo link do portal no site dela."}</span></div>`;
    if (p) return `<div class="rx-sis rx-s-pista"><span class="rx-rot">Sistema que usa</span><b>Pista: ${esc(nomeSistema(p))}</b><span>Existe um portal com o nome dela. Confirme na ligação.</span></div>`;
    const dom = String(r.email || "").split("@")[1] || "";
    const porque = !r.email ? "Sem e-mail na Receita, então não há site para olhar." : /gmail|hotmail|outlook|yahoo|terra|uol|bol|live|icloud|globo|ig\./i.test(dom) ? `O e-mail é de provedor (${esc(dom)}), então não há site próprio para olhar.` : r.sistema_em ? `O site ${esc(r.site || dom)} não mostra o sistema.` : "";
    return `<div class="rx-sis rx-s-aviso"><span class="rx-rot">Sistema que usa</span><b>${r.sistema_em || porque ? "Não deu para saber" : "Ainda não verificado"}</b><span>${porque || "Dá para olhar o site dela agora."} ${porque ? "Vale perguntar na ligação." : ""}</span>
      ${!r.sistema_em && !porque ? `<button type="button" class="rx-mini" data-acao="rx-sistema" data-cnpj="${r.cnpj}">Verificar o site</button>` : ""}</div>`;
  }
  function rxCartao(r, res) {
    const tels = [...new Set([r.telefone1, r.telefone2].filter(Boolean))];
    const zap = r.whatsapp || tels.map((t) => rxDigitos(t)).find((d) => d.length === 11 && d[2] === "9");
    const ano = r.data_inicio ? r.data_inicio.slice(0, 4) : "";
    const ativa = /ativa/i.test(r.situacao || "") && !/inativa/i.test(r.situacao || "");
    const end = [titulo(r.logradouro || ""), r.numero].filter(Boolean).join(", ") + (r.bairro ? ` · ${titulo(r.bairro)}` : "");
    const f = S.lg.carregado ? fichaDoCnpj(r.cnpj) : null;
    const telPrint = res?.q?.tel && tels.includes(rxFone(res.q.tel));
    return `<article class="rx-res" data-cnpj="${r.cnpj}">
      <div class="rx-res-cab"><span class="rx-logo">${esc(ini(nomeEmp(r)))}</span>
        <div class="rx-res-nome"><h2>${esc(nomeEmp(r))}</h2>${r.nome_fantasia ? `<span class="rx-razao">${esc(r.razao_social || "")}</span>` : r.razao_social && nomeEmp(r) !== titulo(r.razao_social) ? `<span class="rx-razao">${esc(r.razao_social)}</span>` : ""}
          <div class="rx-selos"><span class="selo ${ativa ? "s-conf" : "s-errado"}">${ativa ? "Ativa na Receita" : esc(titulo(r.situacao || "Situação não informada"))}</span>${r.municipio ? `<span class="selo s-ident">${esc(titulo(r.municipio))}/${esc(r.uf || "")}</span>` : ""}${ano ? `<span class="selo s-ident">Desde ${ano}</span>` : ""}${r.porte ? `<span class="selo s-ident">${esc(r.porte)}</span>` : ""}${res?.fonte ? '<span class="selo s-roxo">Nova no sistema</span>' : ""}</div></div>
        ${telPrint || res?.porTel ? `<div class="rx-confere"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>É ela: o telefone do print é o mesmo do CNPJ</div>` : ""}
      </div>
      <div class="rx-bloco-dono"><span class="rx-sec">Quem é o dono</span>${rxPessoas(r)}</div>
      <div class="rx-dados">
        <div class="rx-tel"><span class="rx-rot">Telefone${tels.length > 1 ? "s" : ""} do CNPJ</span>${tels.length ? tels.map((t) => `<div class="rx-num"><b class="num">${esc(t)}</b><a class="rx-ligar" href="tel:+55${rxDigitos(t)}">Ligar</a></div>`).join("") : '<b class="fraco">Sem telefone na Receita</b>'}
          ${zap ? `<a class="rx-zap" href="https://wa.me/${rxDigitos(zap).length <= 11 ? "55" : ""}${rxDigitos(zap)}" target="_blank" rel="noopener">WhatsApp ${r.whatsapp ? "do site" : ""}</a>` : ""}</div>
        <div class="rx-info"><div><span class="rx-rot">CNPJ</span><b class="num">${fmtCnpj(r.cnpj)}</b></div>
          <div><span class="rx-rot">E-mail</span>${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : '<span class="fraco">Não informado</span>'}</div>
          <div><span class="rx-rot">Endereço</span><span>${esc(end || "Não informado")}${r.cep ? ` · ${esc(String(r.cep).replace(/^(\d{5})(\d{3})$/, "$1-$2"))}` : ""}</span></div></div>
        ${rxSistema(r)}
      </div>
      <div class="rx-acoes"><button type="button" class="rx-principal" data-acao="rx-ficha" data-cnpj="${r.cnpj}">${f ? "Abrir ficha" : "Cadastrar e abrir ficha"}</button>
        <button type="button" class="btn btn-sec" data-acao="rx-tudo" data-cnpj="${r.cnpj}">Copiar tudo</button>
        <span class="rx-onde">${f ? "Você já tem ficha dela" : res?.fonte ? "Acabou de entrar no mapeamento" : "Já está no mapeamento"}</span></div>
    </article>`;
  }
  function rxResultado() {
    const R = S.rx, res = rxResAtual();
    if (R.buscando && !R.fila.length) return `<div class="rx-res rx-esperando"><span class="rx-radar" aria-hidden="true"></span><b>${esc(R.etapa || "Procurando…")}</b><span class="fraco t13">Quando a administradora não está no sistema, a busca na Receita leva alguns segundos.</span></div>`;
    if (!res) return "";
    if (res.status === "erro" || res.status === "nada") return `<div class="rx-res rx-vazio"><b>${res.status === "erro" ? "Não deu certo" : "Não encontrei"}</b><span>${esc(res.msg || "")}</span></div>`;
    const sel = res.cands.find((x) => x.cnpj === res.escolhido);
    if (sel) return rxCartao(sel, res) + (res.cands.length > 1 ? `<details class="rx-outras"><summary>Não é esta? Ver mais ${res.cands.length - 1} parecida${res.cands.length > 2 ? "s" : ""}</summary>${rxLista(res.cands.filter((x) => x !== sel))}</details>` : "");
    return `<div class="rx-res rx-escolha"><div class="rx-escolha-cab"><b>Encontrei ${res.cands.length} parecidas</b><span class="fraco t13">Qual delas é a que você procura?</span></div>${rxLista(res.cands)}</div>`;
  }
  const rxLista = (cands) => `<div class="rx-cands">${cands.map((r) => { const soc = (S.socios.get(r.cnpj_basico) || []).filter(rxDono); return `<button type="button" class="rx-cand" data-acao="rx-escolher" data-cnpj="${r.cnpj}">
      <span class="rx-ini">${esc(ini(nomeEmp(r)))}</span><span class="rx-dn"><b>${esc(nomeEmp(r))}</b><span>${esc(titulo(r.municipio || ""))}/${esc(r.uf || "")} · ${fmtCnpj(r.cnpj)}${soc[0] ? ` · ${esc(nomeBonito(soc[0].nome))}` : ""}</span></span><span class="rx-e">É esta →</span></button>`; }).join("")}</div>`;
  function rxLado() {
    const R = S.rx, p = R.print, partes = [];
    if (p) {
      const c = p.campos;
      partes.push(`<section class="cartao rx-lado-c"><div class="rx-lado-cab"><b>Print lido</b>${p.lendo ? '<span class="selo s-amarelo">Lendo…</span>' : c && !p.falhou ? `<span class="selo s-conf">${[c.nome, c.tel, c.endereco, c.cidade].filter(Boolean).length} de 4 campos</span>` : '<span class="selo s-errado">Não consegui ler</span>'}</div>
        <div class="rx-print${p.lendo ? " lendo" : ""}"><img src="${p.url}" alt="Print colado"><span class="rx-varre" aria-hidden="true"></span></div>
        ${c ? `<dl class="rx-lidos"><div><dt>Nome</dt><dd>${esc(c.nome || "—")}</dd></div><div><dt>Telefone</dt><dd>${esc(c.tel || "—")}</dd></div><div><dt>Endereço</dt><dd>${esc(c.endereco || "—")}</dd></div><div><dt>Cidade</dt><dd>${esc(c.cidade ? c.cidade + (c.uf ? "/" + c.uf : "") : "—")}</dd></div></dl>` : ""}
        ${p.falhou ? '<p class="t13 fraco" style="margin:0">Não deu para ler o nome nem o telefone. Digite na aba "Nome e cidade".</p>' : ""}</section>`);
    }
    if (R.fila.length) {
      const cor = { achada: ["s-conf", "Achada"], parecidas: ["s-amarelo", "Escolher"], nada: ["s-errado", "Não achada"], erro: ["s-errado", "Erro"], buscando: ["s-ident", "Procurando…"], fila: ["s-vazio", "Na fila"] };
      partes.push(`<section class="cartao rx-lado-c"><div class="rx-lado-cab"><b>Lista</b><span class="t12 fraco">${R.fila.filter((x) => x.status === "achada").length} de ${R.fila.length} achadas</span></div>
        <div class="rx-fila">${R.fila.map((it, i) => { const [cl, tx] = cor[it.status] || cor.fila; const r = it.res?.cands?.find((x) => x.cnpj === it.res.escolhido); return `<button type="button" class="rx-fila-i" data-acao="rx-fila-sel" data-i="${i}" aria-pressed="${R.filaSel === i}" ${it.res ? "" : "disabled"}>
          <span class="rx-dn"><b>${esc(r ? nomeEmp(r) : it.nome)}</b><span>${esc(it.cidade || "sem cidade")}${it.uf ? "/" + it.uf : ""}</span></span><span class="selo ${cl}">${tx}</span></button>`; }).join("")}</div></section>`);
    }
    const rec = rxRecentes();
    if (!p && !R.fila.length && rec.length) partes.push(`<section class="cartao rx-lado-c"><div class="rx-lado-cab"><b>Últimas consultas</b></div><div class="rx-fila">${rec.map((x) => `<button type="button" class="rx-fila-i" data-acao="rx-recente" data-cnpj="${x.cnpj}"><span class="rx-dn"><b>${esc(x.nome)}</b><span>${esc(x.cidade)}${x.uf ? "/" + x.uf : ""}</span></span><span class="rx-e">Ver →</span></button>`).join("")}</div></section>`);
    return partes.join("");
  }
  function rxCorpo() {
    const res = rxResultado(), lado = rxLado();
    return res || lado ? `<div class="rx-corpo${lado ? "" : " so-res"}"><div class="rx-col">${res}</div>${lado ? `<aside class="rx-col-lado">${lado}</aside>` : ""}</div>` : "";
  }
  // Mede o aviso de retornos do topo para o palco do Raio-X caber inteiro logo abaixo dele (o aviso chega depois e pode ser fechado)
  let rxFaixaObs = null;
  function rxFaixaMedir() {
    const pe = document.querySelector('[data-pedaco="faixa"]');
    const f = pe && pe.firstElementChild;
    document.body.style.setProperty("--rx-faixa", f && f.offsetHeight ? (f.offsetHeight + 18) + "px" : "0px");
    if (!rxFaixaObs && typeof MutationObserver === "function") {
      let pend = false;
      rxFaixaObs = new MutationObserver(() => { if (S.view !== "raiox" || pend) return; pend = true; requestAnimationFrame(() => { pend = false; rxFaixaMedir(); }); });
      rxFaixaObs.observe(app, { childList: true, subtree: true });
    }
  }
  function telaRaioX() {
    const R = S.rx, compacto = R.fase === "busca" && (R.res || R.fila.length || R.buscando || R.print);
    return `<section class="rx-palco${compacto ? " compacto" : ""}" aria-labelledby="rx-titulo">
      <canvas class="rx-cv" aria-hidden="true"></canvas>
      <div class="rx-in">
        <p class="rx-eti"><span class="rx-ponto" aria-hidden="true"></span>Raio-X da administradora</p>
        <div class="rx-tits" id="rx-titulo">${RX_TITULOS.map(([a, b, c], i) => `<h1 class="rx-tit${i === 0 ? " rx-on" : ""}" ${i ? 'aria-hidden="true"' : ""}>${esc(a)}<em>${esc(b)}</em>${esc(c)}</h1>`).join("")}</div>
        <div class="rx-meio">${rxCaixa()}</div>
        <ul class="rx-garantias"><li>Procura primeiro nas empresas do sistema</li><li>Confere na Receita</li><li>Aceita print do Google</li></ul>
      </div>
    </section>
    <div class="rx-baixo">${rxCorpo()}</div>`;
  }
  // redesenha só o que mudou na página (o campo magnético continua rodando)
  function rxPintar(caixa) {
    if (S.view !== "raiox") return;
    const palco = app.querySelector(".rx-palco"); if (!palco) { renderDados(); return; }
    const R = S.rx, compacto = R.fase === "busca" && !!(R.res || R.fila.length || R.buscando || R.print);
    palco.classList.toggle("compacto", compacto);
    const meio = palco.querySelector(".rx-meio");
    const ativo = document.activeElement, foco = ativo && meio.contains(ativo) ? ativo.name : null;
    if (caixa !== false) { meio.innerHTML = rxCaixa(); if (foco) meio.querySelector(`[name="${foco}"]`)?.focus(); }
    app.querySelector(".rx-baixo").innerHTML = rxCorpo();
    // o pedaço "tela" guardado passa a ser o atual: a próxima atualização de dados não redesenha a página à toa
    const t = document.createElement("template"); t.innerHTML = htmlLogado();
    const n = t.content.querySelector('[data-pedaco="tela"]'); if (n) PEDACOS.set("tela", n.outerHTML);
    requestAnimationFrame(() => window.RaioX?.medir());
  }
  function rxTextoTudo(r) {
    const soc = (S.socios.get(r.cnpj_basico) || []).map((s) => `${nomeBonito(s.nome)} (${s.qualificacao || "Sócio"})`);
    return [nomeEmp(r), r.razao_social, `CNPJ: ${fmtCnpj(r.cnpj)}`, soc.length ? `Sócios: ${soc.join("; ")}` : "", `Telefone: ${[r.telefone1, r.telefone2].filter(Boolean).join(" / ") || "não informado"}`,
      r.email ? `E-mail: ${r.email}` : "", `Endereço: ${[titulo(r.logradouro || ""), r.numero].filter(Boolean).join(", ")}${r.bairro ? " - " + titulo(r.bairro) : ""} - ${titulo(r.municipio || "")}/${r.uf || ""}`].filter(Boolean).join("\n");
  }
  async function rxCopiar(txt) { try { await navigator.clipboard.writeText(txt); toast("Copiado."); } catch { toast("Não deu para copiar."); } }
  const rxAchar = (cnpj) => { const res = rxResAtual(); return res?.cands?.find((x) => x.cnpj === cnpj); };

  app.addEventListener("click", async (ev) => {
    if (S.view !== "raiox") return;
    const b = ev.target.closest("[data-acao]"); if (!b || !app.contains(b)) return;
    const R = S.rx;
    switch (b.dataset.acao) {
      case "rx-abrir": R.fase = "busca"; R.aba = "nome"; rxPintar(); window.RaioX?.onda(); setTimeout(() => app.querySelector('.rx-caixa [name="nome"]')?.focus(), 60); break;
      case "rx-aba": R.aba = b.dataset.aba; rxPintar(); break;
      case "rx-escolher": { const res = rxResAtual(); if (res) { res.escolhido = b.dataset.cnpj; res.porTel = false; res.status = "achada"; rxGuardarRecente(res); rxPintar(false); app.querySelector(".rx-baixo")?.scrollIntoView({ behavior: "smooth", block: "start" }); } break; }
      case "rx-fila-sel": R.filaSel = +b.dataset.i; rxPintar(false); break;
      case "rx-recente": R.fase = "busca"; R.fila = []; R.filaSel = -1; R.print = null; R.nome = b.querySelector("b")?.textContent || ""; await rxBuscar({ nome: b.dataset.cnpj }); break;
      case "rx-copiar": rxCopiar(b.dataset.txt); break;
      case "rx-tudo": { const r = rxAchar(b.dataset.cnpj); if (r) rxCopiar(rxTextoTudo(r)); break; }
      case "rx-sistema": {
        b.disabled = true; b.textContent = "Olhando o site…";
        const x = await chamar(FUNCAO, { acao: "sistema", cnpjs: [b.dataset.cnpj] });
        const r = rxAchar(b.dataset.cnpj), v = x.resultados?.[0];
        if (r && v) Object.assign(r, { sistema: v.sistema, site: v.site, site_situacao: v.site_situacao, sistema_pista: v.sistema_pista, whatsapp: v.whatsapp || r.whatsapp, sistema_em: new Date().toISOString() });
        else toast("Não deu para olhar o site agora.");
        rxPintar(false); break;
      }
      case "rx-ficha": {
        const r = rxAchar(b.dataset.cnpj); if (!r) return;
        b.disabled = true; b.textContent = "Abrindo…";
        await abrirFichaDaEmpresa(r); break;
      }
    }
  });
  app.addEventListener("submit", (ev) => {
    if (S.view !== "raiox") return;
    const f = ev.target, R = S.rx;
    if (f.dataset.acao === "rx-buscar") {
      ev.preventDefault();
      R.nome = f.elements.nome.value.trim(); R.cidade = f.elements.cidade.value.trim(); if (!R.nome) return;
      R.fila = []; R.print = null; const c = rxCidade(R.cidade);
      rxBuscar({ nome: R.nome, cidade: c.cidade, uf: c.uf });
    } else if (f.dataset.acao === "rx-fila") {
      ev.preventDefault(); R.lista = f.elements.lista.value; R.print = null; rxRodarFila(R.lista);
    }
  });
  app.addEventListener("input", (ev) => {
    if (S.view !== "raiox" || !ev.target.closest(".rx-caixa")) return;
    const t = ev.target; if (t.name === "nome") S.rx.nome = t.value; else if (t.name === "cidade") S.rx.cidade = t.value; else if (t.name === "lista") S.rx.lista = t.value;
  });
  app.addEventListener("change", (ev) => { if (S.view === "raiox" && ev.target.matches(".rx-arquivo") && ev.target.files[0]) rxLerPrint(ev.target.files[0]); });
  app.addEventListener("dragover", (ev) => { if (S.view === "raiox" && ev.target.closest?.(".rx-palco")) { ev.preventDefault(); ev.target.closest(".rx-palco").classList.add("arrastando"); } });
  app.addEventListener("dragleave", (ev) => { if (S.view === "raiox" && !ev.relatedTarget?.closest?.(".rx-palco")) app.querySelector(".rx-palco")?.classList.remove("arrastando"); });
  app.addEventListener("drop", (ev) => {
    if (S.view !== "raiox" || !ev.target.closest?.(".rx-palco")) return;
    ev.preventDefault(); app.querySelector(".rx-palco")?.classList.remove("arrastando");
    const a = [...(ev.dataTransfer?.files || [])].find((x) => x.type.startsWith("image/")); if (a && !S.rx.buscando) rxLerPrint(a);
  });
  // Ctrl+V com imagem em qualquer lugar da página do Raio-X
  document.addEventListener("paste", (ev) => {
    if (S.view !== "raiox" || S.rx.buscando || S.rx.print?.lendo) return;
    const it = [...(ev.clipboardData?.items || [])].find((x) => x.type.startsWith("image/")); if (!it) return;
    ev.preventDefault(); rxLerPrint(it.getAsFile());
  });


  /* ---- Guia do SDR: perguntas e respostas sobre produtos, diferenciais, objeções, concorrentes e o mercado de condomínios,
     em bolhas (bolhas.js, adaptado do "FAQ Bolhas Flutuantes"). Conteúdo na tabela guia_itens (o time lê, a gestão edita).
     O conteúdo fica só no banco (o site é público; nada do material interno vai para o repositório). */
  S.gd = { itens: null, carregando: false, erro: "", cat: "produtos", busca: "", edit: null, salvando: false };
  const GD_CATS = [["produtos", "Nossos produtos"], ["diferenciais", "Diferenciais"], ["objecoes", "Objeções"], ["ligacao", "Na ligação"], ["concorrentes", "Concorrentes"],
    ["condominio", "Como funciona um condomínio"], ["fiscal", "Fiscal e financeiro"], ["processo", "Nosso processo"], ["empresa", "PRG e Grupo WorkOffice"]];
  const gdNomeCat = (k) => (GD_CATS.find((c) => c[0] === k) || [k, k])[1];
  async function carregarGuia(forcar) {
    const G = S.gd; if (G.carregando || (G.itens && !forcar)) return;
    G.carregando = true; G.erro = "";
    try {
      const { data, error } = await sb.from("guia_itens").select("*").order("ordem").order("criado_em");
      if (error) throw error;
      G.itens = data || [];
    } catch (e) { console.error(e); G.erro = "Não deu para carregar o Guia. Tente de novo."; }
    finally { G.carregando = false; if (S.view === "guia") render(); }
  }
  // texto simples -> HTML: parágrafos separados por linha em branco, "- item" vira lista, "1. item" vira lista numerada
  function gdHtml(t) {
    return String(t || "").trim().split(/\n\s*\n/).map((b) => {
      let ls = b.split("\n").map((l) => l.trim()).filter(Boolean);
      const tit = ls.length && /^##\s/.test(ls[0]) ? `<h4 class="gd-sub">${esc(ls.shift().replace(/^##\s+/, ""))}</h4>` : "";
      if (tit) return tit + (ls.length ? gdHtml(ls.join("\n")) : "");
      if (ls.length && ls.every((l) => /^[-•]\s/.test(l))) return `<ul>${ls.map((l) => `<li>${esc(l.replace(/^[-•]\s+/, ""))}</li>`).join("")}</ul>`;
      if (ls.length && ls.every((l) => /^\d+[.)]\s/.test(l))) return `<ol class="gd-ol">${ls.map((l) => `<li>${esc(l.replace(/^\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`;
      return `<p>${ls.map(esc).join("<br>")}</p>`;
    }).join("");
  }
  // busca do Guia: ignora pontuação e palavras vazias ("o que é", "como"), aceita começo de palavra e ordena pela relevância
  const GD_VAZIAS = new Set("o a os as um uma uns umas de do da dos das e é eh que oque qual quais quem como onde quando porque por pra para pro com sem em no na nos nas se ser sao são isso esse essa este esta me eu voce você ao aos à às mais muito tem ter faz fazer funciona significa sobre".split(" "));
  const gdPalavras = (q) => norm(q).replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w && !GD_VAZIAS.has(w));
  function gdNota(i, ws) {
    const campos = [[norm(`${i.pergunta} ${i.curta || ""}`), 3], [norm(`${i.tags || ""} ${gdNomeCat(i.categoria)}`), 2], [norm(i.resposta), 1]].map(([t, p]) => [t.replace(/[^a-z0-9 ]+/g, " ").split(/\s+/), p]);
    let n = 0, achou = 0;
    for (const w of ws) {
      let melhor = 0;
      for (const [pal, p] of campos) if (pal.some((x) => x === w || (w.length >= 4 && (x.startsWith(w) || (w.startsWith(x) && x.length >= 4))))) melhor = Math.max(melhor, p);
      if (melhor) { achou++; n += melhor; }
    }
    return achou ? n + achou * 4 + (achou === ws.length ? 10 : 0) : 0;
  }
  const gdBuscar = (itens, q) => { const ws = gdPalavras(q); if (!ws.length) return []; return itens.map((i) => [i, gdNota(i, ws)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([i]) => i); };
  const GD_LACO = '<svg class="upw-bub__loop" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M58 22C130 4 262 6 290 46c22 34-40 64-136 68C58 118 4 96 10 62 15 32 76 14 150 12"/></svg>';
  function gdItemLi(i, comCat) {
    const ed = ehGestao() ? `<button type="button" class="upw-bub__edit gd-ed-lista" data-acao="gd-editar" data-id="${i.id}">Editar</button>` : "";
    return `<li class="upw-bub__item" data-id="${i.id}" data-peso="${i.peso || 1}" data-tags="${esc(i.tags || "")}"${i.curta ? ` data-curta="${esc(i.curta)}"` : ""}>
      ${comCat ? `<span class="gd-cat-selo">${esc(gdNomeCat(i.categoria))}</span>` : ""}<h3>${esc(i.pergunta)}</h3><div>${gdHtml(i.resposta)}</div>${ed}</li>`;
  }
  // Por dentro da Adm: o prédio da administradora, andar por andar (página própria em por-dentro.html)
  // ---- Na ligação: roteiro didático para falar com o dono da administradora (conteúdo fixo, editado aqui)
  const RL = {
    passos: [
      { t: "Passe pela recepção", obj: "Chegar no dono, sem virar um \"vendedor\" para a recepcionista.",
        frase: "Bom dia! Aqui é a [seu nome], da PRG Software. Eu queria falar com o [nome do dono], ele está?",
        dicas: ["Peça pelo nome do dono (o Raio-X traz os sócios). Quem pede pelo nome soa como alguém que já conhece.", "Se perguntarem do que se trata: \"É sobre o sistema que vocês usam nos condomínios. É rapidinho.\"", "Ele não está? Não desligue sem uma destas três: o melhor dia e horário, o WhatsApp ou o e-mail dele, ou aos cuidados de quem mandar."] },
      { t: "Ganhe os primeiros 15 segundos", obj: "Fazer o dono aceitar continuar a conversa.",
        frase: "[Nome], tudo bem? Aqui é a [seu nome], da PRG Software. A gente faz sistema só para administradora de condomínio, há mais de 30 anos. Vou ser rápida: posso te fazer duas perguntas?",
        dicas: ["Pedir licença baixa a defesa. \"Duas perguntas\" é pequeno e concreto, a pessoa quase sempre deixa.", "Fale o seu nome e o da PRG devagar. Pressa soa como telemarketing.", "Sorria enquanto fala: dá para ouvir."] },
      { t: "Ache a dor com perguntas", obj: "Descobrir o que mais incomoda hoje. Quem fala mais é o cliente.",
        frase: "Hoje, qual é a parte que mais toma tempo da equipe de vocês no fechamento do mês?",
        dicas: ["Depois de perguntar, fique quieta e deixe a pessoa falar.", "Use as perguntas da seção \"Perguntas que acham a dor\" e anote as respostas na ficha.", "Repita a dor com as palavras dela: \"Então hoje vocês lançam as despesas na mão, é isso?\""] },
      { t: "Conecte a dor a um diferencial", obj: "Mostrar que a PRG resolve exatamente aquilo. Um ou dois diferenciais, não dez.",
        frase: "Faz sentido. É justamente isso que o SCC resolve: [diferencial que bate com a dor].",
        dicas: ["Escolha o diferencial pela dor (veja \"Diferenciais em linguagem de dono\").", "Fale do resultado, não da função: \"vocês param de digitar\" vende mais que \"temos leitura de documentos\".", "Se ela usa um concorrente, abra a ficha da administradora: o \"Como ganhar\" mostra o ataque certo."] },
      { t: "Feche a demonstração", obj: "Sair da ligação com dia e hora marcados.",
        frase: "Isso fica muito mais claro vendo. São 30 minutos com o Leonardo, sem compromisso. Fica melhor terça de manhã ou quinta à tarde?",
        dicas: ["Sempre ofereça duas opções de horário. Pergunta de sim ou não vira \"vou ver e te falo\".", "Confirme o e-mail ou o WhatsApp para mandar o convite.", "Registre na hora como Demo agendada."] }],
    ganchos: [
      { s: "Usa a Superlógica", f: "Quando vocês abrem um chamado na Superlógica, em quanto tempo resolve?", p: "Suporte e banco (a automação completa só existe na Conta Superlógica)." },
      { s: "Usa sistema instalado (Condomínio21, Systemar, Alterdata, Data Digitus)", f: "Vocês conseguem acessar o sistema de casa, sem depender do computador do escritório?", p: "SCC 100% online, com o app junto." },
      { s: "Usa app ou sistema novo (uCondo, Seu Condomínio, Icondev, ap.controle, BRCondomínio)", f: "A folha e o eSocial dos condomínios saem do sistema ou do contador?", p: "Folha (SFP) integrada, eSocial e Reinf direto para o governo." },
      { s: "É contabilidade que também administra", f: "Vocês fazem a folha dos condomínios num sistema e o financeiro em outro?", p: "Tudo num sistema só: o dado entra uma vez." },
      { s: "Não sei o sistema", f: "Hoje, qual é a parte que mais toma tempo da equipe no fechamento do mês?", p: "Depende da resposta: banco, despesas, fiscal ou prestação de contas." },
      { s: "Administradora crescendo", f: "Quantos condomínios vocês querem ter no ano que vem? A equipe de hoje dá conta sem contratar?", p: "Automação: CheckPay, baixa automática, fiscal automático." },
      { s: "Gancho de dinheiro", f: "Hoje a tarifa dos boletos dos condomínios fica toda com o banco?", p: "CondoConta: a administradora define a tarifa e fica com a diferença." },
      { s: "Gancho de dinheiro (obras)", f: "Quando o condomínio precisa de uma obra, quem ganha com a cotação?", p: "Central de Compras: compara fornecedores e a administradora pode ganhar uma porcentagem." }],
    perguntas: [
      ["Quantos condomínios vocês administram?", "O tamanho da operação e da proposta."],
      ["Qual sistema vocês usam hoje?", "Qual \"Como ganhar\" usar. Anote na ficha."],
      ["Como fazem a baixa dos boletos e a conciliação?", "Se tem trabalho manual de banco (leva e traz de arquivo)."],
      ["Como lançam as despesas: na mão ou automático?", "Gancho para o CheckPay."],
      ["Quem faz a folha e os impostos (eSocial, Reinf)?", "Gancho para o fiscal automático e a SFP."],
      ["O dinheiro cai direto na conta do condomínio?", "Se passa por intermediário (conta digital, iugu, BRWEB)."],
      ["Como o síndico aprova a prestação de contas?", "Gancho para a Pasta Digital Interativa."],
      ["O que mais toma tempo da equipe hoje?", "A dor principal. Comece por ela."]],
    difs: [
      { dor: "Baixa de boleto na mão, dinheiro passando por terceiro", sol: "Integração bancária direta", txt: "Funciona com todos os bancos tradicionais e com as cooperativas Sicredi e Sicoob. O dinheiro cai direto na conta do condomínio e a baixa é automática.", f: "Aqui o condomínio fica no banco dele, até Sicredi e Sicoob, e a baixa dos boletos é automática." },
      { dor: "Despesa digitada boleto por boleto", sol: "CheckPay", txt: "Os fornecedores mandam boletos e notas para um e-mail exclusivo. O sistema lê, identifica o condomínio pelo CNPJ e lança sozinho, com o documento anexado.", f: "Com o CheckPay, ninguém aqui cadastra boleto na mão: o sistema lê o e-mail e lança." },
      { dor: "Medo de multa do eSocial e da Reinf", sol: "Fiscal automático + folha integrada", txt: "O eSocial e a EFD-Reinf são gerados e transmitidos direto ao governo, sem portal. A folha (SFP, da PRG) é integrada, então o dado entra uma vez só.", f: "O eSocial e a Reinf saem do próprio sistema, direto para o governo. Sem depender do contador." },
      { dor: "Prestação de contas em PDF enorme e vai e vem com o síndico", sol: "Pasta Digital Interativa", txt: "Gráficos e indicadores, cada comprovante ligado ao lançamento, e o síndico e o conselho aprovam, reprovam e comentam ali dentro. O PDF tradicional continua existindo.", f: "O síndico aprova a prestação de contas dentro da pasta, e a conversa fica registrada." },
      { dor: "Administradora que quer ganhar mais", sol: "CondoConta e Central de Compras", txt: "Na CondoConta, a administradora define a tarifa do boleto e fica com a margem. Na Central de Compras, o sistema compara fornecedores e a administradora pode ganhar uma porcentagem da contratação.", f: "O sistema não é só custo: ele também gera receita para vocês." },
      { dor: "Imprimir, envelopar e entregar boletos", sol: "Bureau de impressão", txt: "A PRG tem estrutura própria, desde 2003, para imprimir, envelopar e entregar os boletos. A maioria dos concorrentes não tem.", f: "A gente imprime, envelopa e entrega os boletos para vocês." },
      { dor: "Planilha para lembrar manutenção, apólice e mandato", sol: "Gestão preventiva (Home e Controle)", txt: "Calendário com lembretes de manutenções obrigatórias, assembleias, vistorias, vencimento de apólice e de mandato do síndico. Multas por unidade com controle de reincidência.", f: "Acabam as planilhas paralelas: o sistema avisa o que vence." },
      { dor: "Síndico e morador ligando o dia todo", sol: "App Omeupredio", txt: "Mais de 35 funções: 2ª via, extrato do condomínio em tempo real, aprovação de pagamento pelo síndico, assembleia com votação, reservas, visitas, encomendas. Com a marca da administradora é vendido à parte.", f: "O síndico vê o extrato e aprova pagamento pelo celular, sem ligar para vocês." },
      { dor: "Procurar regra na convenção ou escrever advertência", sol: "Alex, a IA do SCC", txt: "Responde perguntas sobre atas e convenção (\"quem é o novo síndico?\") e escreve cartas de advertência e de multa. A mesma tecnologia lê os documentos no CheckPay.", f: "O Alex acha a regra na convenção e escreve a advertência para vocês." },
      { dor: "Sistema que só abre no escritório", sol: "100% na nuvem", txt: "O SCC é 100% online, na nuvem da Microsoft (Azure). Abre de qualquer lugar, sem servidor e sem instalar nada.", f: "Vocês acessam de casa, do celular, de onde estiverem." }],
    objecoes: [
      ["\"Já usamos outro sistema\"", "\"Faz sentido. Muitas administradoras que hoje estão com a gente vieram de outros sistemas. O que chamou a atenção foi a automação e o suporte mais próximo.\" Depois puxe um diferencial que bate com a dor."],
      ["\"Estamos satisfeitos\"", "Quer dizer: não quero ter trabalho de mudar. \"Que bom! A ideia não é trocar o que funciona, é mostrar o que dá para automatizar. Hoje o sistema atende 100% do que vocês precisam?\""],
      ["\"O nosso é mais barato\"", "\"Preço importa mesmo. O que muitos clientes percebem é que a automação economiza horas da equipe, e a CondoConta e a Central de Compras ainda geram receita.\" Não fale valor na ligação: peça os dados e leve para a proposta."],
      ["\"Trocar dá muito trabalho\"", "\"Super entendo. Por isso a implantação é acompanhada de perto e a migração pode ser feita aos poucos.\" Da Superlógica, a PRG converte os dados automaticamente."],
      ["\"Agora não é prioridade\"", "\"Perfeito. Posso te mostrar em 30 minutos? Muita administradora descobre algo que vira prioridade depois.\" Se não avançar, marque Follow-up semestral."],
      ["\"Manda por e-mail\"", "\"Mando sim! Prefere no WhatsApp ou no e-mail? Aos cuidados de quem?\" E já combine: \"Posso te ligar quinta para saber o que achou?\""]],
    nao: ["Não leia o roteiro como robô: use as frases como base e fale do seu jeito.", "Não fale mal do concorrente: pergunte e deixe o cliente contar.", "Não fale preço na ligação: peça condomínios, unidades e produtos e leve para a proposta.", "Não despeje todos os diferenciais: um ou dois que batem com a dor.", "Não desligue sem um próximo passo: demo, retorno marcado ou material enviado com data para ligar."],
    depois: ["O resultado: Sem contato, Contato realizado, Negativa ou Demo agendada.", "Com quem falou e o que combinou.", "Sistema que usa e quantos condomínios.", "O próximo retorno, com data e com quem falar."],
  };
  function telaLigacao() {
    const passos = RL.passos.map((p, i) => `<details class="rl-passo"${i === 0 ? " open" : ""}><summary><span class="rl-num">${i + 1}</span><span class="rl-pt"><b>${esc(p.t)}</b><em>${esc(p.obj)}</em></span><span class="rl-seta" aria-hidden="true"></span></summary>
      <div class="rl-corpo"><p class="rl-frase"><span>Fale assim</span>"${esc(p.frase)}"</p><ul class="rl-dicas">${p.dicas.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div></details>`).join("");
    const ganchos = RL.ganchos.map((g) => `<div class="rl-gancho"><span class="rl-sit">${esc(g.s)}</span><p>"${esc(g.f)}"</p><small>Puxa para: ${esc(g.p)}</small></div>`).join("");
    const perg = RL.perguntas.map(([q, r]) => `<li><b>${esc(q)}</b><span>${esc(r)}</span></li>`).join("");
    const difs = RL.difs.map((d) => `<details class="rl-dif"><summary><span class="rl-dor">Dor: ${esc(d.dor)}</span><b>${esc(d.sol)}</b><span class="rl-mais">Ver mais</span></summary><div class="rl-difc"><p>${esc(d.txt)}</p><p class="rl-frase rl-frase-p"><span>Fale assim</span>"${esc(d.f)}"</p></div></details>`).join("");
    const obj = RL.objecoes.map(([o, r]) => `<details class="rl-obj"><summary>${esc(o)}</summary><p>${esc(r)}</p></details>`).join("");
    return `<div class="rl">
      <section class="rl-hero"><p class="rl-olho">Na ligação</p><h1>Do alô à demo.</h1><p>Como passar pela recepção, abrir a conversa com o dono da administradora, achar a dor e marcar a demonstração.</p>
        <div class="rl-regras"><div><b>Você não vende o sistema na ligação.</b><span>Você vende os 30 minutos da demo.</span></div><div><b>Fale 30%, ouça 70%.</b><span>Quem pergunta conduz a conversa.</span></div><div><b>Uma dor, um diferencial.</b><span>Não despeje tudo o que o SCC faz.</span></div></div></section>
      <section class="rl-sec"><h2>O caminho da ligação, em 5 passos</h2><p class="rl-leg">Clique em cada passo para ver a frase e as dicas.</p><div class="rl-passos">${passos}</div></section>
      <section class="rl-sec"><h2>Ganchos para abrir a conversa</h2><p class="rl-leg">Escolha pela situação da administradora. A ficha mostra o sistema que ela usa.</p><div class="rl-ganchos">${ganchos}</div></section>
      <section class="rl-sec rl-duas"><div><h2>Perguntas que acham a dor</h2><p class="rl-leg">Pergunte, fique quieta e anote. A resposta mostra qual diferencial puxar.</p><ul class="rl-perg">${perg}</ul></div>
        <div><h2>Não faça</h2><ul class="rl-nao">${RL.nao.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>
        <h2 style="margin-top:22px">Depois de desligar, registre</h2><ul class="rl-ok">${RL.depois.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div></section>
      <section class="rl-sec"><h2>Diferenciais em linguagem de dono</h2><p class="rl-leg">Comece pela dor que o cliente contou. Clique para ver o que o SCC faz e a frase pronta.</p><div class="rl-difs">${difs}</div></section>
      <section class="rl-sec"><h2>Objeções mais comuns</h2><p class="rl-leg">Sempre nesta ordem: concorda ("Entendo"), valida ("Faz sentido") e mostra a vantagem ("Por isso...").</p><div class="rl-objs">${obj}</div></section>
      <section class="rl-sec rl-fim"><b>Vai ligar para quem usa um concorrente?</b><span>Abra a ficha da administradora: no fim dela, "Como ganhar do [sistema]" traz o ataque, os preços e as frases certas para aquele sistema.</span><button type="button" class="btn" data-acao="ir" data-view="adms">Abrir Administradoras</button></section>
    </div>`;
  }
  function telaPorDentro() {
    return `<section class="pd-tela" aria-label="Por dentro da Adm"><iframe class="pd-frame" src="por-dentro.html?v=${VERSAO_PD}" title="Por dentro da Adm: os departamentos de uma administradora e como o SCC Online ajuda cada um" loading="eager"></iframe></section>`;
  }
  const VERSAO_PD = "124";
  function telaGuia() {
    const G = S.gd, gestao = ehGestao();
    if (!G.itens) { if (!G.carregando && !G.erro) setTimeout(() => carregarGuia(), 0); return `<div class="cartao pad">${G.erro ? `<p class="erro-txt">${esc(G.erro)}</p><button type="button" class="btn btn-sec" data-acao="gd-recarregar">Tentar de novo</button>` : '<span class="fraco">Carregando o Guia…</span>'}</div>`; }
    const busca = G.busca.trim(), achados = busca ? gdBuscar(G.itens, busca) : null;
    const daCat = G.itens.filter((i) => i.categoria === G.cat);
    const cats = GD_CATS.map(([k, n]) => { const c = G.itens.filter((i) => i.categoria === k).length; return c || gestao ? `<button type="button" class="gd-cat" data-acao="gd-cat" data-cat="${k}" aria-pressed="${!busca && G.cat === k}">${esc(n)}<span>${c}</span></button>` : ""; }).join("");
    const cab = `<div class="upw-bub__head">
        <div><p class="upw-bub__eyebrow upw-bub__rise"><span class="upw-bub__dots" aria-hidden="true"></span>Guia do SDR</p>
          <h2 class="upw-bub__title upw-bub__rise" style="--upw-d: .08s">Tudo para a próxima <em class="upw-bub__em">ligação.${GD_LACO}</em></h2></div>
        <div><p class="upw-bub__lead upw-bub__rise" style="--upw-dl: .16s">Produtos, diferenciais, objeções, concorrentes e o dia a dia de um condomínio, explicados do jeito que se fala com o cliente.<span class="upw-bub__hint"> Abra uma bolha para ler a resposta.</span></p>
          <div class="gd-ferr upw-bub__rise" style="--upw-dl: .24s">
            <div class="upw-bub__search gd-busca" role="search"><svg class="upw-bub__ic upw-bub__lupa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/></svg>
              <input id="gd-busca" class="upw-bub__input" type="search" aria-label="Buscar no Guia" placeholder="Busque: Reinf, Superlógica, rateio..." autocomplete="off" value="${esc(G.busca)}"></div>
            ${busca ? "" : '<label class="upw-bub__switch"><input class="upw-bub__sw" type="checkbox" role="switch">Ver em lista</label>'}
          </div></div></div>
      <div class="gd-cats" role="group" aria-label="Assuntos">${cats}</div>`;
    const pe = `<div class="upw-bub__foot upw-bub__rise" style="--upw-dl: .4s"><p class="upw-bub__ask">${gestao ? "Faltou alguma pergunta?" : "Faltou alguma pergunta? Peça para a gestão acrescentar."}</p>${gestao ? '<button type="button" class="gd-nova" data-acao="gd-nova">Nova pergunta<svg class="upw-bub__ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg></button>' : ""}</div>`;
    let corpo;
    if (busca) corpo = `<p class="gd-res-tit">${achados.length ? `${achados.length} ${achados.length === 1 ? "resposta" : "respostas"} para "${esc(busca)}"` : `Nada encontrado para "${esc(busca)}".`}</p><ol class="upw-bub__list gd-lista-busca">${achados.map((i) => gdItemLi(i, true)).join("")}</ol>`;
    else if (!daCat.length) corpo = `<p class="gd-res-tit">Ainda não há perguntas em "${esc(gdNomeCat(G.cat))}".</p>`;
    else corpo = `<div class="upw-bub__stage" role="group" aria-label="Perguntas de ${esc(gdNomeCat(G.cat))} em bolhas"></div><ol class="upw-bub__list">${daCat.map((i) => gdItemLi(i)).join("")}</ol>`;
    const secao = `<section class="upw-sec-bubbles${busca ? " gd-buscando" : ""}" data-edita="${gestao ? 1 : 0}" data-cat="${G.cat}"><div class="upw-bub__wrap">${cab}${corpo}${pe}</div></section>`;
    return secao + (G.edit ? gaveta(gdEditor(), "gd-fechar") : "");
  }
  function gdEditor() {
    const G = S.gd, i = G.edit === "novo" ? { categoria: G.cat, peso: 1 } : G.itens.find((x) => x.id === G.edit) || {};
    return `<aside class="cartao painel gd-editor" aria-label="${G.edit === "novo" ? "Nova pergunta" : "Editar pergunta"}"><button type="button" class="mini fechar-painel" data-acao="gd-fechar">Fechar ✕</button>
      <div class="pilha" style="gap:2px"><h2>${G.edit === "novo" ? "Nova pergunta" : "Editar pergunta"}</h2><span class="t13 fraco">O que você salvar aqui aparece para todo o time no Guia.</span></div>
      <form class="pilha" style="gap:14px" data-acao="gd-salvar">
        <div class="campo"><label for="gd-cat">Assunto</label><select id="gd-cat" name="categoria" class="input">${GD_CATS.map(([k, n]) => `<option value="${k}" ${k === i.categoria ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></div>
        <div class="campo"><label for="gd-q">Pergunta</label><input id="gd-q" name="pergunta" class="input" required value="${esc(i.pergunta || "")}" placeholder="Ex.: O que é o CheckPay?"></div>
        <div class="campo"><label for="gd-curta">Texto curto da bolha <span class="fraco">(opcional)</span></label><input id="gd-curta" name="curta" class="input" maxlength="60" value="${esc(i.curta || "")}" placeholder="Se a pergunta for longa"></div>
        <div class="campo"><label for="gd-r">Resposta</label><textarea id="gd-r" name="resposta" class="input" rows="12" required placeholder="Linha em branco separa parágrafos. Comece a linha com - para lista, ou 1. para lista numerada.">${esc(i.resposta || "")}</textarea></div>
        <div class="linha-flex" style="gap:12px;align-items:flex-end">
          <div class="campo"><label for="gd-peso">Tamanho da bolha</label><select id="gd-peso" name="peso" class="input">${[[3, "Grande (essencial)"], [2, "Média"], [1, "Pequena"]].map(([v, n]) => `<option value="${v}" ${+i.peso === v ? "selected" : ""}>${n}</option>`).join("")}</select></div>
          <div class="campo" style="flex:1 1 220px"><label for="gd-tags">Palavras para a busca <span class="fraco">(opcional)</span></label><input id="gd-tags" name="tags" class="input" value="${esc(i.tags || "")}" placeholder="ex.: boleto banco baixa"></div>
        </div>
        <div class="linha-flex" style="gap:10px"><button type="submit" class="btn btn-primario" ${G.salvando ? "disabled" : ""}>${G.salvando ? "Salvando…" : "Salvar"}</button>
          ${G.edit !== "novo" ? `<button type="button" class="btn btn-sec gd-apagar" data-acao="gd-apagar" data-id="${i.id}">Apagar pergunta</button>` : ""}</div>
      </form></aside>`;
  }
  app.addEventListener("click", async (ev) => {
    if (S.view !== "guia") return;
    const b = ev.target.closest("[data-acao]"); if (!b || !app.contains(b)) return;
    const G = S.gd;
    switch (b.dataset.acao) {
      case "gd-cat": G.cat = b.dataset.cat; G.busca = ""; render(); break;
      case "gd-recarregar": G.erro = ""; carregarGuia(true); render(); break;
      case "gd-nova": G.edit = "novo"; render(); setTimeout(() => $("#gd-q")?.focus(), 50); break;
      case "gd-editar": if (b.dataset.id) { G.edit = b.dataset.id; render(); } break;
      case "gd-fechar": G.edit = null; render(); break;
      case "gd-apagar": {
        if (b.dataset.certeza !== "1") { b.dataset.certeza = "1"; b.textContent = "Confirmar: apagar"; setTimeout(() => { if (b.isConnected) { b.dataset.certeza = ""; b.textContent = "Apagar pergunta"; } }, 4000); return; }
        const { error } = await sb.from("guia_itens").delete().eq("id", b.dataset.id);
        if (error) { toast("Não deu para apagar."); return; }
        G.itens = G.itens.filter((x) => x.id !== b.dataset.id); G.edit = null; render(); toast("Pergunta apagada."); break;
      }
    }
  });
  app.addEventListener("submit", async (ev) => {
    if (S.view !== "guia" || ev.target.dataset.acao !== "gd-salvar") return;
    ev.preventDefault();
    const G = S.gd, f = ev.target, el = f.elements;
    const dados = { categoria: el.categoria.value, pergunta: el.pergunta.value.trim(), curta: el.curta.value.trim() || null, resposta: el.resposta.value.trim(), peso: +el.peso.value || 1, tags: el.tags.value.trim() || null };
    if (!dados.pergunta || !dados.resposta) return;
    G.salvando = true; render();
    let r;
    if (G.edit === "novo") { dados.ordem = Math.max(0, ...G.itens.filter((x) => x.categoria === dados.categoria).map((x) => x.ordem || 0)) + 1; r = await sb.from("guia_itens").insert(dados).select().single(); }
    else r = await sb.from("guia_itens").update(dados).eq("id", G.edit).select().single();
    G.salvando = false;
    if (r.error) { console.error(r.error); toast("Não deu para salvar. Tente de novo."); render(); return; }
    G.itens = G.edit === "novo" ? [...G.itens, r.data] : G.itens.map((x) => (x.id === r.data.id ? r.data : x));
    G.cat = dados.categoria; G.busca = ""; G.edit = null; render(); toast("Salvo no Guia.");
  });
  app.addEventListener("input", (ev) => {
    if (S.view !== "guia" || ev.target.id !== "gd-busca") return;
    clearTimeout(S.gd.espera);
    S.gd.espera = setTimeout(() => {
      const el = $("#gd-busca"); if (!el) return; S.gd.busca = el.value; const p = el.selectionStart; render();
      const n = $("#gd-busca"); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch { /* */ } }
    }, 250);
  });

  const VIEWS = ["inicio", "raiox", "ligacao", "guia", "pordentro", "mapeamento", "regiao", "adms", "vendas", "oportunidades", "propostas", "termos", "clientes", "agenda", "relatorios", "indicadores", "concorrencia", "listas", "equipe"];
  const ROTA = {
    agenda: {
      aba: [() => (S.ae.aba && S.ae.aba !== aeAbaPadrao() ? S.ae.aba : null), (v) => { if (v === "minha" || v === "equipe") S.ae.aba = v; }],
      modo: [() => (aeAba() === "equipe" && S.ae.modo !== "semana" ? S.ae.modo : null), (v) => { if (["dia", "semana", "mes"].includes(v)) S.ae.modo = v; }],
    },
    mapeamento: { emp: [() => S.sel, (v) => { S.rotaEmp = v; }] },
    adms: {
      ficha: [() => S.lg.sel, (v) => { S.lg.sel = v; }],
      dono: [() => S.lg.dono, () => {}], // aplicado em aplicarRota (troca de dono recarrega as fichas)
      etapa: [() => (S.lg.etapa !== "todas" ? S.lg.etapa : null), (v) => { S.lg.etapa = v; }],
      busca: [() => S.lg.busca || null, (v) => { S.lg.busca = v; }],
    },
    vendas: {
      funil: [() => S.vd.funis.find((f) => f.id === S.vd.funil)?.sigla || S.vd.funilRota || null, (v) => { S.vd.funilRota = v; aplicarFunilDaRota(); }],
      status: [() => (S.vd.status !== "em_andamento" ? S.vd.status : null), (v) => { S.vd.status = v; }],
      resp: [() => (S.vd.resp !== "todos" ? S.vd.resp : null), (v) => { S.vd.resp = v; }],
      busca: [() => S.vd.busca || null, (v) => { S.vd.busca = v; }],
    },
    oportunidades: {
      aba: [() => (S.op.aba !== "negociando" ? S.op.aba : null), (v) => { if (OP_ABAS.some(([k]) => k === v)) S.op.aba = v; }],
    },
    indicadores: {
      periodo: [() => (S.ind.per !== "mes" ? S.ind.per : null), (v) => { if (["dia", "semana", "mes", "ano", "custom"].includes(v)) S.ind.per = v; }],
      ref: [() => (S.ind.per !== "custom" && S.ind.ref !== hojeISO() ? S.ind.ref : null), (v) => { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) S.ind.ref = v; }],
      de: [() => (S.ind.per === "custom" ? S.ind.ini || null : null), (v) => { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) S.ind.ini = v; }],
      ate: [() => (S.ind.per === "custom" ? S.ind.fim || null : null), (v) => { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) S.ind.fim = v; }],
      resp: [() => (S.ind.resp !== "todos" ? S.ind.resp : null), (v) => { S.ind.resp = v; }],
    },
    relatorios: {
      periodo: [() => (S.rl.periodo !== "dia" ? S.rl.periodo : null), (v) => { S.rl.periodo = v; }],
      ref: [() => (S.rl.ref !== hojeISO() ? S.rl.ref : null), (v) => { S.rl.ref = v; }],
    },
  };
  function rotaAtual() {
    const q = new URLSearchParams();
    for (const [k, [ler]] of Object.entries(ROTA[S.view] || {})) { const v = ler(); if (v != null && v !== "") q.set(k, v); }
    const t = q.toString(); return `#/${S.view}${t ? "?" + t : ""}`;
  }
  // o que muda de "lugar" (tela, ficha, empresa) entra no histórico; filtros só substituem o endereço
  const lugarDa = (h) => { const [v, q = ""] = h.replace(/^#\/?/, "").split("?"), p = new URLSearchParams(q); return [v, p.get("ficha"), p.get("emp")].join("|"); };
  let aplicandoRota = false;
  function sincronizarRota() {
    if (aplicandoRota || !S.user || !S.perfil?.aprovado) return;
    const h = rotaAtual(); if (h === location.hash) return;
    const url = location.pathname + location.search + h;
    const estado = { voltar: !!S.voltarAtivo };
    if (location.hash && lugarDa(h) !== lugarDa(location.hash)) history.pushState(estado, "", url); else history.replaceState({ voltar: !!history.state?.voltar || estado.voltar && !location.hash }, "", url);
  }
  function aplicarRota(h) {
    const [v, q = ""] = String(h || "").replace(/^#\/?/, "").split("?");
    if (!VIEWS.includes(v) || (v === "equipe" && S.perfil?.papel !== "admin")) return false;
    S.view = v; S.sel = null; S.selRow = null; S.rotaEmp = null;
    if (v === "adms") { S.lg.sel = null; S.lg.etapa = "todas"; S.lg.busca = ""; }
    const p = new URLSearchParams(q);
    for (const [k, [, escrever]] of Object.entries(ROTA[v] || {})) if (p.has(k)) escrever(p.get(k));
    if (v === "adms") {
      const dono = p.get("dono") || null;
      if (dono !== (S.lg.dono || null)) { S.lg.dono = dono; S.lg.carregado = false; }
    }
    return true;
  }
  function aplicarFunilDaRota() {
    const V = S.vd; if (!V.funilRota || !V.funis.length) return;
    const f = V.funis.find((x) => x.sigla === V.funilRota); if (f) V.funil = f.id; V.funilRota = null;
  }
  window.addEventListener("popstate", () => {
    if (!S.user || !S.perfil?.aprovado) return;
    aplicandoRota = true; S.voltarAtivo = !!history.state?.voltar;
    if (!aplicarRota(location.hash)) aplicarRota("#/inicio");
    render(); aplicandoRota = false;
    if (S.rotaEmp) { selecionar(S.rotaEmp); S.rotaEmp = null; }
    if (S.view === "adms" && !S.lg.carregado && !S.lg.carregando) carregarLig();
  });
  /* ---- versão nova no ar: o GitHub Pages deixa o index.html em cache por 10 minutos. O app confere a versão publicada
     (sem cache) ao abrir, ao voltar para a aba e a cada 30 minutos. Na abertura troca sozinho; depois mostra um aviso. */
  const VERSAO = +(document.querySelector('meta[name="versao"]')?.content || 0);
  let avisouVersao = false;
  async function conferirVersao(abrindo) {
    try {
      const r = await fetch(`index.html?nc=${Date.now()}`, { cache: "no-store" }); if (!r.ok) return;
      const nova = +((await r.text()).match(/name="versao" content="(\d+)"/)?.[1] || 0);
      if (!nova || nova <= VERSAO) return;
      const ir = () => location.replace(`${location.pathname}?v=${nova}${location.hash}`);
      // na abertura troca sozinho, mas só uma vez por versão (evita ficar recarregando se o servidor ainda mandar a antiga)
      let tentou; try { tentou = sessionStorage.getItem("mc-versao-tentada") === String(nova); sessionStorage.setItem("mc-versao-tentada", String(nova)); } catch { tentou = true; }
      if (abrindo && !tentou) return ir();
      if (avisouVersao) return; avisouVersao = true;
      const el = document.createElement("div"); el.className = "aviso-versao"; el.setAttribute("role", "status");
      el.innerHTML = `<span>Saiu uma versão nova do sistema.</span><button type="button">Atualizar agora</button>`;
      el.querySelector("button").addEventListener("click", ir); document.body.appendChild(el);
    } catch { /* sem rede: tenta de novo depois */ }
  }
  // tira o ?v= do endereço depois de abrir a versão nova
  if (/[?&]v=\d+/.test(location.search)) history.replaceState(null, "", location.pathname + location.search.replace(/[?&]v=\d+/, "").replace(/^&/, "?") + location.hash);
  conferirVersao(true);
  setInterval(() => conferirVersao(false), 30 * 60e3);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") conferirVersao(false); });
  function voltarTela() {
    const L = S.lg;
    if (L.registrar) { L.registrar = null; L.passo = null; render(); return; }
    if (S.voltarAtivo && history.state?.voltar) { history.back(); return; }
    if (S.view === "adms" && L.sel) { L.sel = null; L.novo = false; render(); return; }
    S.voltarAtivo = false; S.view = "inicio"; render();
  }
  let iniciando = null;
  function iniciar() { if (!iniciando) iniciando = iniciarAgora().finally(() => { iniciando = null; }); return iniciando; }
  async function iniciarAgora() {
    const { data } = await sb.auth.getSession();
    S.user = data.session?.user || null;
    if (!S.user) return render();
    S.inicio.t0 = performance.now();
    S.perfilP = carregarPerfil();
    carregarLig(); carregarVendas(); const mapeando = carregarMapeamento();
    await S.perfilP;
    if (S.perfil?.aprovado && location.hash) { aplicandoRota = true; aplicarRota(location.hash); S.voltarAtivo = !!history.state?.voltar; }
    render(); aplicandoRota = false;
    if (!S.perfil.aprovado) return;
    if (S.rotaEmp) { selecionar(S.rotaEmp); S.rotaEmp = null; }
    carregarLig(); carregarAgenda();
    if (avisosStatus() === "granted") registrarSw();
    const abrir = new URLSearchParams(location.search).get("abrir");
    if (abrir) { history.replaceState(null, "", location.pathname); abrirFicha(abrir); }
    await mapeando;
    localizarPendentes(S.uf);
    identificarSistemas(S.uf);
  }
  sb.auth.onAuthStateChange((evento, sessao) => {
    if (evento === "PASSWORD_RECOVERY") { S.recuperando = true; S.user = sessao?.user || null; render(); return; }
    if (evento === "SIGNED_IN" && !S.user && !S.recuperando && !iniciando) { iniciar(); return; }
    if (evento === "SIGNED_OUT") { S.user = null; S.perfil = null; S.pendentes = 0; S.equipe = null; S.lg = { ...S.lg, dono: null, carregado: false, fichas: [], regs: [], base: [], rels: [], pessoas: null, sel: null, novo: false }; S.ag = { ...S.ag, fichas: [], carregado: false, cnpjs: new Set() }; S.rows = []; S.sel = null; S.selRow = null; S.menu = false; render(); }
  });


  /* ---- Início do gestor (Matheus): o comercial inteiro numa tela, só para acompanhar */
  S.gs = { adic: null, carregando: false, em: 0 };
  async function carregarGestor() {
    const G = S.gs;
    if (!S.ind.d && !S.ind.carregando) carregarIndicadores(true);
    if (!S.op.lista && !S.op.carregando) carregarOportunidades(true);
    if (G.adic || G.carregando) return; G.carregando = true;
    try {
      const { data: fs } = await sb.from("funis").select("id,nome");
      const ad = (fs || []).find((f) => /adicionais/i.test(f.nome))?.id;
      const desde = somaMeses(hojeISO().slice(0, 8) + "01", -1);
      const { data, error } = ad ? await sb.from("negocios").select("id,status,conclusao_em").eq("funil_id", ad).eq("status", "ganho").gte("conclusao_em", desde).limit(5000) : { data: [] };
      if (error) throw error;
      G.adic = data || []; G.em = Date.now();
    } catch (e) { console.error(e); G.adic = []; }
    finally { G.carregando = false; if (S.view === "inicio") renderDados(); }
  }
  function telaInicioGestor() {
    const I = S.ind, D = I.d;
    if (!D || !S.op.lista || !S.gs.adic) carregarGestor();
    if (!D) return `<div class="gs pedaco" data-pedaco="gestor"><div class="cartao vazio">${I.erro ? "Não deu para carregar os números. Use Atualizar dados no menu." : "Carregando o resumo do comercial…"}</div></div>`;
    const hj = hojeISO(), iniM = hj.slice(0, 8) + "01", fimM = somaDias(somaMeses(iniM, 1), -1), iniA = somaMeses(iniM, -1), fimA = somaDias(iniM, -1);
    const respAntes = I.resp; I.resp = "todos";
    const M = indCalcular(iniM, fimM, hj), A = indCalcular(iniA, fimA);
    I.resp = respAntes;
    const mes = MESES[+iniM.slice(5, 7) - 1], mesA = MESES[+iniA.slice(5, 7) - 1], Mes = mes[0].toUpperCase() + mes.slice(1);
    const pl = (n, um, varios) => `${fmtN(n)} ${n === 1 ? um : varios}`;
    // meta e ritmo
    const meta = D.metas.demos_agendadas_mes || 6, ag = M.agendadas.length, falta = Math.max(0, meta - ag);
    const uteisRest = uteisEntre(somaDias(hj, 1), fimM), semanas = Math.max(1, Math.ceil(uteisRest / 5));
    const pct = Math.min(100, Math.round((ag / meta) * 100));
    const h = +localSP(new Date().toISOString()).slice(11, 13), saud = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
    const nome = primeiroNome(S.perfil?.nome) || "Matheus";
    const hero = `<section class="gs-hero"><div><span class="gs-oi">${saud}, ${esc(nome)}!</span><p>${Mes} está com <span class="gs-roxo">${pl(ag, "demo agendada", "demos agendadas")}</span> e <span class="gs-verde">${pl(M.contratos.length, "contrato fechado", "contratos fechados")}</span>.</p>
      <small>${falta ? `Faltam ${pl(falta, "demo", "demos")} para a meta e ${uteisRest === 1 ? "resta 1 dia útil" : `restam ${uteisRest} dias úteis`} no mês.` : "A meta de demos do mês já foi batida."}</small></div>
      <div class="gs-meta"><div class="gs-meta-l"><span>Meta do mês · demos agendadas</span><b class="num">${fmtN(ag)} <small>de ${fmtN(meta)}</small></b></div><div class="gs-barra"><i style="width:${pct}%"></i></div>
      <em>${pct}% da meta${falta ? ` · precisa de ${Math.ceil(falta / semanas)} por semana até o fim do mês` : " · meta batida"}</em></div></section>`;
    // os 4 números do mês contra o mês passado
    const comp = (a, b, pctMode) => { if (a === b) return `<em class="gs-eq">= ${mesA}</em>`; const up = a > b, d = pctMode && b ? `${Math.round(Math.abs(a - b) / b * 100)}%` : fmtN(Math.abs(a - b)); return `<em class="${up ? "gs-up" : "gs-dn"}">${up ? "↑" : "↓"} ${d} vs ${mesA}</em>`; };
    const adicM = S.gs.adic ? S.gs.adic.filter((n) => n.conclusao_em >= iniM && n.conclusao_em <= fimM).length : null;
    const adicA = S.gs.adic ? S.gs.adic.filter((n) => n.conclusao_em >= iniA && n.conclusao_em <= fimA).length : null;
    const kpi = (l, a, b, pm) => `<div class="gs-kpi"><span>${l}</span><b class="num">${a == null ? "…" : fmtN(a)}</b>${a == null ? "" : comp(a, b, pm)}</div>`;
    const kpis = `<section class="gs-kpis">${kpi("Contatos no mês", M.cont.length, A.cont.length, true)}${kpi("Demos realizadas", M.realizadas.length, A.realizadas.length)}${kpi("Contratos fechados", M.contratos.length, A.contratos.length)}${kpi("Propostas enviadas", M.propostas.length, A.propostas.length)}</section>`;
    // o time agora
    const seg = segundaDe(hj), sex = somaDias(seg, 4), dom = somaDias(seg, 6), naSemana = (d) => d && d >= seg && d <= dom;
    const linha = (l, v) => `<li>${l} <b class="num">${v}</b></li>`;
    const tag = (ok, txt) => `<span class="gs-tag ${ok ? "gs-ok" : "gs-at"}">${txt}</span>`;
    const ini2 = (n) => String(n || "").split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
    const cards = [];
    for (const p of D.pessoas.filter((x) => x.id && (x.funcao || "sdr") === "sdr")) {
      const rs = D.regs.filter((r) => r.usuario_id === p.id && contaComoContato(r));
      const hojeN = rs.filter((r) => r.data === hj).length, semN = rs.filter((r) => naSemana(r.data)).length;
      const agS = D.demos.filter((d) => !d.reagendada_de && naSemana(d.agDia) && d.agendada_por === p.id).length;
      const negS = D.regs.filter((r) => r.usuario_id === p.id && r.tipo === "negativa" && naSemana(r.data)).length;
      cards.push(`<div class="gs-pes"><header><span class="gs-av gs-av-lu">${ini2(p.nome)}</span><div><b>${esc(p.curto)}</b><span>SDR · prospecção</span></div></header><ul>${linha("Contatos hoje", fmtN(hojeN))}${linha("Contatos na semana", fmtN(semN))}${linha("Demos agendadas", fmtN(agS))}${linha("Negativas", fmtN(negS))}</ul>${diaUtil(hj) && !hojeN ? tag(false, "Nenhum contato hoje") : tag(true, "Em atividade")}</div>`);
    }
    const semRes = D.demos.filter((d) => d.status === "agendada" && d.dia && d.dia < hj);
    for (const p of D.pessoas.filter((x) => x.funcao === "vendedor")) {
      const Q = { todos: false, curto: p.curto }, ap = (d) => apresentou(Q, d.apresentador || "Leonardo");
      const demS = D.demos.filter((d) => d.status !== "reagendada" && naSemana(d.status === "realizada" ? d.realizada_em : d.dia) && ap(d)).length;
      const prox = D.demos.filter((d) => d.status === "agendada" && d.dia >= hj && ap(d)).sort((a, b) => (a.demo_em < b.demo_em ? -1 : 1))[0];
      const proxTxt = prox ? `${prox.dia === hj ? "hoje" : DIAS[isoData(prox.dia).getUTCDay()].slice(0, 3)} ${localSP(prox.demo_em).slice(11, 16)}` : "—";
      const propS = D.propostas.filter((x) => naSemana(x.enviada) && apresentou(Q, apresDaFicha(D, x.ficha_id))).length;
      const sr = semRes.filter(ap).length;
      cards.push(`<div class="gs-pes"><header><span class="gs-av gs-av-le">${ini2(p.nome)}</span><div><b>${esc(p.curto)}</b><span>Vendedor · demos</span></div></header><ul>${linha("Demos na semana", fmtN(demS))}${linha("Próxima demo", proxTxt)}${linha("Propostas enviadas", fmtN(propS))}${linha("Sem resultado", fmtN(sr))}</ul>${sr ? tag(false, sr === 1 ? "1 demo sem resultado" : `${sr} demos sem resultado`) : tag(true, "Em dia")}</div>`);
    }
    const P = S.pv, posP = D.pessoas.filter((x) => x.funcao === "pos_vendas" && x.id);
    if (false && P.clientes) { // pós-vendas fica para depois
      const vis = P.visitas || [], feitasS = vis.filter((v) => v.status === "feita" && naSemana(localSP(v.feita_em || v.quando).slice(0, 10))).length;
      const atras = vis.filter((v) => v.status === "agendada" && v.dia < hj).length, risco = pvAtencao().length;
      const adS = (S.gs.adic || []).filter((n) => naSemana(n.conclusao_em)).length;
      const nomes = posP.length ? posP.map((x) => x.curto).join(" e ") : "Pós-vendas";
      cards.push(`<div class="gs-pes"><header><span class="gs-av gs-av-pv">PV</span><div><b>${esc(nomes)}</b><span>Pós-vendas · carteira</span></div></header><ul>${linha("Visitas na semana", fmtN(feitasS))}${linha("Adicionais vendidos", fmtN(adS))}${linha("Clientes em risco", fmtN(risco))}${linha("Visitas atrasadas", fmtN(atras))}</ul>${risco ? tag(false, risco === 1 ? "1 cliente em risco" : `${risco} clientes em risco`) : atras ? tag(false, `${atras} visitas atrasadas`) : tag(true, "Carteira em dia")}</div>`);
    }
    const time = `<section class="cartao gs-sec"><h2>O time agora <small>semana de ${ddmm(seg)} a ${ddmm(sex)}</small></h2><div class="gs-time">${cards.join("")}</div></section>`;
    // funil do mês
    const et = [["Contatos", M.cont.length, "#2563EB"], ["Demos agendadas", M.agendadas.length, "#4B6FE0"], ["Demos realizadas", M.realizadas.length, "#6B3FB8"], ["Propostas", M.propostas.length, "#8A5BC9"], ["Contratos", M.contratos.length, "#1E7A46"]];
    const mx = Math.max(1, ...et.map((e) => e[1]));
    const funil = `<section class="cartao gs-sec"><h2>Funil do mês <small>${mes} · % de passagem entre etapas</small></h2><div class="gs-funil">${et.map(([l, n, c], i) => {
      const prev = i ? et[i - 1][1] : 0, taxa = i ? (prev ? `${(n / prev * 100).toLocaleString("pt-BR", { maximumFractionDigits: n / prev < 0.1 ? 1 : 0 })}%` : "—") : "";
      return `<div class="gs-et"${i ? ` data-c="${taxa}"` : ""}><b class="num">${fmtN(n)}</b><span>${l}</span><div class="gs-et-bar" style="width:${Math.max(12, Math.round(92 * Math.sqrt(n / mx)))}%;background:${c}"></div></div>`; }).join("")}</div></section>`;
    // demos dos próximos 7 dias
    const ate = somaDias(hj, 6), prox = D.demos.filter((d) => d.status === "agendada" && d.dia >= hj && d.dia <= ate).sort((a, b) => (a.demo_em < b.demo_em ? -1 : 1));
    const proxHtml = `<section class="cartao gs-sec gs-prox"><h2>Demos dos próximos 7 dias <small>${prox.length ? pl(prox.length, "marcada", "marcadas") : ""}</small></h2>${prox.length ? `<ul>${prox.map((d) => {
      const f = D.fichaPorId.get(d.ficha_id) || {}, quem = primeiroNome(d.apresentador) || "Leonardo", mt = quem.toLowerCase() === "matheus";
      const info = [f.demo_formato === "presencial" ? "Presencial" : "Virtual", localSP(d.demo_em).slice(11, 16), [f.cidade, f.uf].filter(Boolean).join(" - "), f.sistema ? `usa ${f.sistema}` : ""].filter(Boolean).map(esc).join(" · ");
      return `<li><span class="gs-dia">${DIAS[isoData(d.dia).getUTCDay()].slice(0, 3).toUpperCase()}<b>${d.dia.slice(8, 10)}</b></span><div><b>${esc(f.nome || "")}</b><span>${info}</span></div><span class="gs-quem${mt ? " gs-quem-mt" : ""}">${mt ? "Matheus cobre" : esc(quem)}</span></li>`; }).join("")}</ul>` : `<p class="fraco" style="margin:0">Nenhuma demonstração marcada para os próximos 7 dias.</p>`}</section>`;
    // precisa da sua atenção
    const at = [];
    if (semRes.length) {
      const d0 = semRes[0], f0 = D.fichaPorId.get(d0.ficha_id) || {};
      at.push(["r", "!", semRes.length === 1 ? `Demo da ${f0.nome || "administradora"} sem resultado` : `${semRes.length} demos sem resultado`,
        semRes.length === 1 ? `Aconteceu em ${ddmm(d0.dia)} · ${esc(primeiroNome(d0.apresentador) || "Leonardo")} ainda não registrou como foi` : semRes.slice(0, 3).map((d) => esc(D.fichaPorId.get(d.ficha_id)?.nome || "")).join(", ") + (semRes.length > 3 ? "…" : "")]);
    }
    if (S.op.lista) {
      const paradas = opItens().filter((o) => o.aba === "negociando" && opDias(o.ultimo?.data || o.demo) > 15).sort((a, b) => ((a.ultimo?.data || a.demo) < (b.ultimo?.data || b.demo) ? -1 : 1));
      if (paradas.length) at.push(["o", "⏱", `${pl(paradas.length, "oportunidade parada", "oportunidades paradas")} há mais de 15 dias`, esc(paradas.slice(0, 3).map((o) => o.nome).join(", ")) + (paradas.length > 3 ? "…" : "") + ` · ${paradas.length === 1 ? "última conversa" : "a mais antiga"} em ${ddmmaaaa(paradas[0].ultimo?.data || paradas[0].demo)}`]);
    }
    if (false && P.clientes) { const r = pvAtencao().length; if (r) at.push(["v", "↓", `${pl(r, "cliente da carteira em risco", "clientes da carteira em risco")}`, "Insatisfeitos ou sem contato há mais de 90 dias, sem visita marcada"]); }
    if (falta) at.push(["o", "◎", `Faltam ${pl(falta, "demo", "demos")} para a meta`, `${uteisRest === 1 ? "Resta 1 dia útil" : `Restam ${uteisRest} dias úteis`} em ${mes}`]);
    const aten = `<section class="cartao gs-sec gs-aten"><h2>Precisa da sua atenção</h2>${at.length ? `<ul>${at.map(([c, i, t, sub]) => `<li><span class="gs-ic gs-ic-${c}">${i}</span><div><b>${esc(t)}</b><span>${sub}</span></div></li>`).join("")}</ul>` : `<p class="fraco" style="margin:0">Tudo em dia por aqui.</p>`}</section>`;
    const atalho = (acao, v, ic, t, sub) => `<button type="button" data-acao="${acao}" data-view="${v}"><i>${ic}</i><div>${t}<span>${sub}</span></div></button>`;
    const atalhos = `<section class="cartao gs-sec"><h2>Atalhos</h2><div class="gs-atalhos">${atalho("ir", "indicadores", "▤", "Indicadores", "BI completo do comercial")}${atalho("gs-rel", "relatorios", "⤓", "Relatório da semana", "Baixar o PDF da semana")}${atalho("ir", "oportunidades", "◷", "Oportunidades", "Pós-demo em aberto")}${atalho("ir", "agenda", "▦", "Agenda do time", "Retornos e demos marcados")}</div></section>`;
    return `<div class="gs pedaco" data-pedaco="gestor">${hero}${kpis}<div class="gs-duas"><div class="gs-col">${time}${funil}${proxHtml}</div><div class="gs-col">${aten}${atalhos}</div></div></div>`;
  }
  app.addEventListener("click", (ev) => {
    const b = ev.target.closest('[data-acao="gs-rel"]'); if (!b) return;
    Object.assign(S.rl, { periodo: "semana", ref: hojeISO(), editObs: false, editAj: false });
    S.view = "relatorios"; render();
    // com os dados já carregados, abre direto o PDF da semana
    if (S.lg.carregado) setTimeout(() => baixarPdf(), 250);
  });
  /* ---- Calendário de escolher data, no visual da Agenda (troca o calendário do navegador nos campos de data).
     No celular continua o calendário do próprio aparelho, que é melhor para o dedo. */
  const DP = { el: null, input: null, mes: null, sel: null };
  const dpFino = () => window.matchMedia("(pointer: fine)").matches;
  const dpIso = (d) => d.toISOString().slice(0, 10);
  function dpMarcados() {
    const set = new Set(), add = (ts) => { if (ts) set.add(localSP(ts).slice(0, 10)); };
    for (const f of S.lg?.fichas || []) { add(f.retorno_em); if (f.etapa === "demo_agendada") add(f.demo_em); }
    return set;
  }
  function dpDesenhar() {
    const P = DP.el, inp = DP.input; if (!P || !inp) return;
    const ini = isoData(DP.mes + "-01"), dow = ini.getUTCDay(), hoje = hojeISO(), min = (inp.min || "").slice(0, 10), max = (inp.max || "").slice(0, 10), marc = dpMarcados();
    const cel = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(ini); d.setUTCDate(1 - dow + i); const iso = dpIso(d), fora = iso.slice(0, 7) !== DP.mes, off = (min && iso < min) || (max && iso > max);
      cel.push(`<button type="button" class="dp-d${fora ? " fora" : ""}${[0, 6].includes(d.getUTCDay()) ? " fds" : ""}${iso === hoje ? " hoje" : ""}${iso === DP.sel ? " sel" : ""}${marc.has(iso) ? " tem" : ""}" data-dp="dia" data-v="${iso}" ${off ? "disabled" : ""}><span>${d.getUTCDate()}</span></button>`);
    }
    const nome = MESES[+DP.mes.slice(5, 7) - 1];
    const comHora = inp.type === "datetime-local", hora = comHora ? (inp.value.slice(11, 16) || DP.hora || "09:00") : "";
    P.innerHTML = `<div class="dp-cab"><b class="dp-mes">${nome[0].toUpperCase() + nome.slice(1)} de ${DP.mes.slice(0, 4)}</b><button type="button" class="dp-nav" data-dp="ant" aria-label="Mês anterior">‹</button><button type="button" class="dp-nav" data-dp="prox" aria-label="Próximo mês">›</button></div>
      <div class="dp-g">${["D", "S", "T", "Q", "Q", "S", "S"].map((x) => `<span class="dp-s">${x}</span>`).join("")}${cel.join("")}</div>
      ${marc.size ? `<div class="dp-leg"><i></i> dia que já tem retorno ou demo marcados</div>` : ""}
      ${comHora ? `<div class="dp-hora"><label for="dp-hora">Hora</label><input id="dp-hora" type="time" class="input" value="${hora}" step="300"></div>` : ""}
      <div class="dp-atalhos">${[["0", "Hoje"], ["1", "Amanhã"], ["7", "1 semana"], ["30", "1 mês"], ["182", "6 meses"]].map(([n, l]) => `<button type="button" data-dp="atalho" data-v="${n}" class="${DP.sel === somaDias(hoje, +n) ? "on" : ""}">${l}</button>`).join("")}</div>
      <div class="dp-rod"><button type="button" class="dp-lk" data-dp="limpar">Limpar</button><button type="button" class="dp-ok" data-dp="ok">Escolher</button></div>`;
  }
  function dpPosicionar() {
    const P = DP.el, inp = DP.input; if (!P || !inp?.isConnected) return dpFechar();
    const r = inp.getBoundingClientRect(), w = P.offsetWidth, h = P.offsetHeight, vw = innerWidth, vh = innerHeight;
    let top = r.bottom + 8; if (top + h > vh - 8 && r.top - h - 8 > 8) top = r.top - h - 8; top = Math.max(8, Math.min(top, vh - h - 8));
    P.style.top = top + "px"; P.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + "px";
  }
  function dpAbrir(inp) {
    if (DP.input === inp && DP.el) return;
    dpFechar();
    DP.input = inp; DP.sel = inp.value ? inp.value.slice(0, 10) : null; DP.mes = (DP.sel || hojeISO()).slice(0, 7);
    DP.el = document.createElement("div"); DP.el.className = "dp"; DP.el.setAttribute("role", "dialog"); DP.el.setAttribute("aria-label", "Escolher data");
    document.body.appendChild(DP.el); dpDesenhar(); dpPosicionar();
    inp.closest(".dp-wrap")?.classList.add("dp-aberto");
  }
  function dpFechar() { DP.input?.closest(".dp-wrap")?.classList.remove("dp-aberto"); DP.el?.remove(); DP.el = null; DP.input = null; }
  // retorno para hoje: se a hora está vazia ou já passou, sugere o próximo horário cheio ou meia hora, com 30 minutos de folga
  function horaDeHoje(h) {
    if (!h) return;
    const agora = localSP(new Date().toISOString()), min = +agora.slice(11, 13) * 60 + +agora.slice(14, 16) + 30, slot = Math.ceil(min / 30) * 30;
    if (!h.value || h.value <= agora.slice(11, 16)) h.value = slot < 24 * 60 ? `${String(Math.floor(slot / 60)).padStart(2, "0")}:${String(slot % 60).padStart(2, "0")}` : "23:30";
  }
  function dpAplicar(valor) {
    const inp = DP.input; if (!inp) return;
    if (valor && inp.type === "datetime-local") valor += "T" + ($("#dp-hora")?.value || "09:00");
    inp.value = valor || "";
    inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true }));
    if (inp.id === "rt-data" && valor === hojeISO()) horaDeHoje($("#rt-hora"));
    dpSemana(inp); dpFechar(); inp.focus({ preventScroll: true });
  }
  function dpSemana(inp) {
    const w = inp.closest(".dp-wrap"), sp = w?.querySelector(".dp-sem"); if (!sp) return;
    const v = inp.value.slice(0, 10); sp.textContent = v && inp.type === "date" ? DIAS[isoData(v).getUTCDay()] : "";
  }
  // campo estreito: esconde o dia da semana para não encostar na data
  const dpTamanho = new ResizeObserver((es) => es.forEach((e) => e.target.classList.toggle("dp-estreito", e.contentRect.width < 250)));
  // embrulha cada campo de data (uma vez) com o ícone e o dia da semana
  function dpPreparar(raiz) {
    if (!dpFino()) return;
    raiz.querySelectorAll('input[type="date"]:not([data-dp-ok]), input[type="datetime-local"]:not([data-dp-ok])').forEach((inp) => {
      inp.dataset.dpOk = "1"; inp.classList.add("dp-on");
      const w = document.createElement("span"); w.className = "dp-wrap"; inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      w.insertAdjacentHTML("beforeend", `<span class="dp-sem" aria-hidden="true"></span><button type="button" class="dp-ico" tabindex="-1" aria-label="Abrir calendário"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg></button>`);
      dpSemana(inp); dpTamanho.observe(w);
    });
  }
  new MutationObserver(() => { dpPreparar(app); if (DP.input && !DP.input.isConnected) dpFechar(); }).observe(app, { childList: true, subtree: true });
  dpPreparar(app);
  document.addEventListener("mousedown", (ev) => {
    if (DP.el && !DP.el.contains(ev.target) && !ev.target.closest?.(".dp-wrap")) dpFechar();
  });
  document.addEventListener("click", (ev) => {
    const ico = ev.target.closest?.(".dp-ico"); if (ico) { ev.preventDefault(); const inp = ico.parentNode.querySelector("input"); if (DP.input === inp) dpFechar(); else dpAbrir(inp); return; }
    const inp = ev.target.closest?.("input.dp-on"); if (inp && !inp.disabled && !inp.readOnly) { dpAbrir(inp); return; }
    const b = ev.target.closest?.("[data-dp]"); if (!b || !DP.el?.contains(b)) return;
    const k = b.dataset.dp;
    if (k === "ant" || k === "prox") { const d = isoData(DP.mes + "-01"); d.setUTCMonth(d.getUTCMonth() + (k === "ant" ? -1 : 1)); DP.hora = $("#dp-hora")?.value; DP.mes = dpIso(d).slice(0, 7); dpDesenhar(); dpPosicionar(); }
    else if (k === "dia") { DP.sel = b.dataset.v; DP.hora = $("#dp-hora")?.value; DP.mes = DP.sel.slice(0, 7); dpDesenhar(); }
    else if (k === "atalho") { DP.sel = somaDias(hojeISO(), +b.dataset.v); DP.hora = $("#dp-hora")?.value; DP.mes = DP.sel.slice(0, 7); dpDesenhar(); dpPosicionar(); }
    else if (k === "hoje") { DP.sel = hojeISO(); DP.hora = $("#dp-hora")?.value; DP.mes = DP.sel.slice(0, 7); dpDesenhar(); dpPosicionar(); }
    else if (k === "limpar") dpAplicar("");
    else if (k === "ok") { if (!DP.sel) { toast("Escolha um dia."); return; } dpAplicar(DP.sel); }
  });
  document.addEventListener("dblclick", (ev) => { const b = ev.target.closest?.('[data-dp="dia"]'); if (b && DP.el?.contains(b)) dpAplicar(b.dataset.v); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && DP.el) { ev.stopPropagation(); dpFechar(); } }, true);
  document.addEventListener("input", (ev) => { if (ev.target.classList?.contains("dp-on")) dpSemana(ev.target); });
  addEventListener("resize", () => DP.el && dpPosicionar());
  document.addEventListener("scroll", () => DP.el && dpPosicionar(), true);
  iniciar();
})();
