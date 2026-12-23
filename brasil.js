/* Mapeamento Brasil: "Brasil explorado" (v235)
   Página ilustrativa: mostra até onde o comercial já chegou, por estado, cidade e administradora. Só lê os dados do sistema.
   Mapa em relevo com three.js (lib/), contornos em geo/explorado/. A versão anterior (planejar e importar planilha) está no histórico do GitHub, v234. */
(function(){
"use strict";
const HTML=`<section class="x-mar" aria-label="Mapa do Brasil explorado">
 <div id="bx-cenaW"><div id="bx-cena" role="img" aria-label="Mapa do Brasil em relevo. Os estados explorados aparecem acesos. A lista completa está logo abaixo do mapa."></div><div id="bx-rot" aria-hidden="true"></div><div id="bx-zoom" role="group" aria-label="Zoom do mapa"><button type="button" id="bx-zM" aria-label="Aproximar"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button type="button" id="bx-zm" aria-label="Afastar"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button type="button" id="bx-z0" aria-label="Centralizar o mapa"><svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button></div><span id="bx-espera">Abrindo o mapa…</span></div>
 <div class="x-lado" id="bx-lado">
  <div id="bx-cabB"><h1>Brasil explorado</h1><p class="x-sub">Onde a PRG já chegou</p></div>
  <div id="bx-numB"><dl class="x-nums">
   <div class="x-g"><dt>dos 27 estados<br>explorados</dt><dd id="bx-nE">0</dd></div>
   <div class="x-g"><dt>cidades<br>exploradas</dt><dd id="bx-nC">0</dd></div>
   <div><dt>adms com contato tentado</dt><dd id="bx-nT">0</dd></div>
   <div><dt>adms em que falamos com alguém</dt><dd id="bx-nF">0</dd></div></dl></div>
  <div id="bx-fatB"><p class="x-fatos" id="bx-fatos"></p></div>
  <div id="bx-pUF" hidden></div>
 </div>
 <div class="x-tempo"><button id="bx-play" type="button"><svg viewBox="0 0 16 16" aria-hidden="true"><path id="bx-pIc" d="M3 1.5v13l11-6.5z"/></svg><span id="bx-pTx">Ver o mapa acender</span></button>
  <input id="bx-t" type="range" min="0" step="1" aria-label="Mês do mapa"><span id="bx-mes"></span></div>
 <div id="bx-coord"><svg viewBox="-32 -32 64 64" aria-hidden="true"><circle r="22" fill="none" stroke="#7fb0ec" stroke-width=".8"/><path d="M0-30 4-4 30 0 4 4 0 30-4 4-30 0-4-4Z" fill="#cfe6ff"/><path d="M0-30 0 0 4-4ZM30 0 0 0 4 4ZM0 30 0 0-4 4ZM-30 0 0 0-4-4Z" fill="#2c63b8"/></svg><span id="bx-ll"></span><br>Arraste para mover<br>Role para dar zoom<br>Botão direito para girar</div>
 <button id="bx-descer" type="button">Ver estado por estado</button><div id="bx-dica" hidden></div>
</section>
<section class="x-est"><h2>Estado por estado</h2><p>Quanto mais viva a cor, mais cidades exploradas. Clique em um estado para ver as cidades dele.</p><div id="bx-gr"></div></section>
<footer class="x-nota"><div><p>Os números vêm dos registros do sistema e se atualizam sozinhos.</p><p><b>Mapeada:</b> já achamos as adms da cidade. <b>Explorada:</b> já tentamos contato com pelo menos uma adm.</p><p id="bx-obs"></p><p><b>Prospectadas:</b> todas as adms ativas que temos na cidade. <b>Faltam:</b> as que ninguém tentou ainda.</p></div></footer>`;
let A=null,root=null,vivo=null,carregando=false,CI=null,CN=null,empresas=[],outros={fichas:[],regs:[]},assin='',quem=null,lidoEm=0;
const so=t=>String(t||'').replace(/\D/g,'');
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const chave=s=>norm(String(s||'').toLowerCase().replace(/\b(ltda|me|epp|eireli|s\/?a|s\/s)\b\.?/g,''));
const limpa=s=>String(s||'').replace(/\s*-?\s*(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})\s*$/,'').trim()||'Sem nome';
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const achaCidade=(u,n)=>u&&n?CN.get(u+norm(n))||null:null;
/* c contrato, d demonstração, x sem interesse, f falei, t só tentei, n nunca. "Indisponível" sem conversa registrada é só tentativa. */
function situacao(f,rs){const tem=(...t)=>rs.some(r=>t.includes(r.tipo)),v=rs.filter(r=>r.tipo!=='anotacao'),ult=v[v.length-1];
 if(f.contrato_em||f.etapa==='contrato'||f.funil==='contrato'||tem('contrato'))return'c';
 if(f.demo_em||f.etapa==='demo_agendada'||f.etapa==='demo_realizada'||f.funil==='demonstracao'||tem('demo_agendada','demo_realizada'))return'd';
 if(f.funil==='sem_interesse'||f.etapa==='negativa'||ult&&ult.tipo==='negativa')return'x';
 if(tem('conversou'))return'f';
 if(f.contato_anterior||f.funil==='contato'||f.funil==='follow_semestral')return f.funil==='indisponivel'?'t':'f';
 if(tem('sem_contato')||f.funil==='indisponivel'&&rs.length)return't';
 return'n'}
/* as fichas desta conta vêm do próprio sistema (sempre atuais); as do resto da equipe, de uma leitura à parte */
function ligacoes(){const l=A.lig(),vistas=new Set(l.fichas.map(f=>f.id)),porFicha=new Map(l.porFicha);
 for(const r of outros.regs){if(vistas.has(r.ficha_id))continue;if(!porFicha.has(r.ficha_id))porFicha.set(r.ficha_id,[]);porFicha.get(r.ficha_id).push(r)}
 return{fichas:l.fichas.concat(outros.fichas.filter(f=>!vistas.has(f.id))),porFicha}}
const js=src=>new Promise((ok,erro)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();erro(new Error(src))};document.head.append(s)});
const json=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()});
const marca=()=>{const l=A.lig();return A.versao()+'|'+l.fichas.length+'|'+outros.fichas.length+'|'+empresas.length};
async function ler(){const eu=A.eu;const [emp,of,or]=await Promise.all([
  A.tudo(()=>A.sb.from('mapa').select('cnpj,razao_social,nome_fantasia,uf,municipio,municipio_ibge').eq('removido',false).neq('referencia_receita','exemplo').eq('situacao','ATIVA').order('cnpj'),'mbx-explorado'),
  A.tudo(()=>A.sb.from('fichas').select('id,usuario_id,cnpj,nome,cidade,uf,etapa,funil,contrato_em,demo_em,contato_anterior').neq('usuario_id',eu).order('id'),'mbx-outras-fichas'),
  A.tudo(()=>A.sb.from('registros').select('id,ficha_id,tipo,data,criado_em').neq('usuario_id',eu).order('id'),'mbx-outros-regs')]);
 or.sort((a,b)=>a.data<b.data?-1:a.data>b.data?1:a.criado_em<b.criado_em?-1:1);empresas=emp;outros={fichas:of,regs:or};lidoEm=Date.now()}
async function iniciar(){if(carregando)return;carregando=true;const eu=A.eu,esp=root.querySelector('#bx-espera');
 try{const [base,cids]=await Promise.all([json('geo/explorado/base.json?v=1'),CI?null:json('geo/explorado/cidades.json?v=1'),A.garantirLig(),ler(),window.THREE?null:js('lib/three-0.158.0.min.js').catch(()=>null)]);
  if(cids){CI=new Map();CN=new Map();for(const u in cids)for(const c of cids[u]){c.uf=u;CI.set(c[0],c);CN.set(u+norm(c[1]),c[0])}}
  if(A.eu!==eu)return;if(!A.lig())throw new Error('fichas');quem=eu;assin=marca();vivo=pagina(root,base)}
 catch(e){console.error(e);if(esp){esp.innerHTML='Não consegui abrir o mapa agora.<br><button type="button" class="x-tenta">Tentar de novo</button>';esp.querySelector('button').onclick=()=>{esp.textContent='Abrindo o mapa…';iniciar()}}}
 finally{carregando=false}}
function conferir(){if(!vivo||!A.lig())return;const m=marca();if(m!==assin){assin=m;vivo.novo()}}
window.MapaBrasil={
 montar(el,api){A=api;if(quem&&quem!==A.eu){vivo?.para();vivo=null;quem=null;el.replaceChildren()}
  if(!el.firstElementChild){root=document.createElement('div');root.className='bx '+(el.clientWidth>820?'x-larg':'x-estreito');root.innerHTML=HTML;el.append(root);vivo=null;iniciar();return}
  if(vivo){vivo.volta();A.garantirLig().then(conferir);if(Date.now()-lidoEm>300000&&!carregando){lidoEm=Date.now();ler().then(conferir).catch(e=>console.warn(e))}}},
 atualizar(){conferir()},
 sair(){vivo?.para()}};
function pagina(root,base){
const $=i=>root.querySelector('#bx-'+i),F=n=>n.toLocaleString('pt-BR'),pl=(n,a,b)=>F(n)+' '+(n===1?a:b);
const reduz=matchMedia('(prefers-reduced-motion:reduce)').matches;
const MN='janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
const merc=y=>Math.log(Math.tan(Math.PI/4+y*Math.PI/360))*180/Math.PI,inv=y=>Math.atan(Math.exp(y*Math.PI/180))*360/Math.PI-90;
const esc=A.esc,nor=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const D={est:base.est,ondas:base.ondas,cid:[],adms:[],por:new Map()},E=new Map(D.est.map(e=>[e.u,e])),total=D.est.reduce((s,e)=>s+e.m,0);
let maxE=1,meses=[],FIM=0,T=0,uf=null,cid=null,filtro='q',tocando=false;
const hj=new Date();
const dia=s=>{const[a,m,d]=s.split('-');return +d+' de '+MN[m-1]+(+a===hj.getFullYear()?'':' de '+a)};
/* junta as fichas (de toda a equipe que esta conta enxerga) com as empresas mapeadas, uma vez cada administradora */
function calcular(){const antes=FIM&&T===FIM;const {fichas,porFicha}=ligacoes(),m=new Map(),nomes=new Map(),P={c:5,d:4,x:3,f:2,t:1,n:0};
 for(const f of fichas){const cn=so(f.cnpj),ib=achaCidade(f.uf,f.cidade),k=cn||(ib?'n'+ib+chave(f.nome):'f'+f.id),rs=porFicha.get(f.id)||[],s=situacao(f,rs),p=s!=='n'&&rs.length?rs[0].data:null,u=rs.length?rs[rs.length-1].data:null;
  let a=m.get(k);if(!a){a={k,cn,n:limpa(A.titulo(f.nome)),s,p,u,ib,uf:f.uf||null,fid:f.id,dono:f.usuario_id};m.set(k,a);if(ib&&!cn)nomes.set(ib+chave(f.nome),a);continue}
  if(P[s]>P[a.s]){a.s=s;a.n=limpa(A.titulo(f.nome))}if(p&&(!a.p||p<a.p))a.p=p;if(u&&(!a.u||u>a.u))a.u=u;if(!a.ib&&ib){a.ib=ib;a.uf=f.uf}if(f.usuario_id===A.eu&&a.dono!==A.eu){a.fid=f.id;a.dono=f.usuario_id}}
 for(const r of empresas){const cn=so(r.cnpj),ib=CI.has(String(r.municipio_ibge))?String(r.municipio_ibge):achaCidade(r.uf,r.municipio),a=m.get(cn);if(a){if(!a.ib&&ib){a.ib=ib;a.uf=r.uf}continue}
  if(ib&&[r.nome_fantasia,r.razao_social].some(n=>chave(n).length>4&&nomes.has(ib+chave(n))))continue;
  m.set(cn,{k:cn,cn,n:limpa(A.nomeEmp(r)),s:'n',p:null,u:null,ib,uf:r.uf,cnpj:r.cnpj})}
 D.adms=[...m.values()];
 const ini=D.adms.reduce((x,a)=>a.p&&a.p<x?a.p:x,hoje()).slice(0,7),fim=hoje().slice(0,7);meses=[];for(let y=+ini.slice(0,4),q=+ini.slice(5);;){const s=y+'-'+String(q).padStart(2,'0');meses.push(s);if(s>=fim)break;if(++q>12){q=1;y++}}
 FIM=meses.length;const im=new Map(meses.map((x,i)=>[x,i]));D.adms.forEach(a=>a.k=a.p?im.get(a.p.slice(0,7))??FIM:FIM);
 D.por.forEach(c=>{c.l=[];c.q=c.t=c.f=0;c.p=null});
 for(const a of D.adms){if(!a.ib)continue;let c=D.por.get(a.ib);if(!c){const i=CI.get(a.ib);c={ib:a.ib,n:i[1],u:i.uf,x:i[2],y:i[3],l:[],q:0,t:0,f:0,p:null};D.por.set(a.ib,c)}c.l.push(a);c.q++;if(a.s!=='n'){c.t++;if(a.s!=='t')c.f++;if(a.p&&(!c.p||a.p<c.p))c.p=a.p}}
 const o=s=>s==='n'?2:s==='t'?1:0;D.cid=[...D.por.values()];D.cid.forEach(c=>{c.e=c.q;c.k=c.t&&c.p?im.get(c.p.slice(0,7))??FIM:FIM;c.l.sort((a,b)=>o(a.s)-o(b.s)||a.n.localeCompare(b.n,'pt-BR'))});
 D.est.forEach(e=>{e.cs=D.cid.filter(c=>c.u===e.u&&c.q);e.ex=e.cs.filter(c=>c.t).length;e.mp=e.cs.length-e.ex;e.t=D.adms.filter(a=>a.s!=='n'&&(a.ib?CI.get(a.ib).uf:a.uf)===e.u).length});
 maxE=Math.max(1,...D.est.map(e=>e.ex));if(antes||T>FIM)T=FIM}
calcular();T=FIM;
function textos(){const ult=D.cid.filter(c=>c.t&&c.p).sort((a,b)=>b.p.localeCompare(a.p))[0],top=[...D.est].sort((a,b)=>b.ex-a.ex)[0];
 $('fatos').innerHTML=ult?`Última cidade explorada: <b>${esc(ult.n)}, ${ult.u}</b>, em ${dia(ult.p)}.<br>Estado mais avançado: <b>${top.n}</b>, com ${pl(top.ex,'cidade','cidades')}.`:'O mapa acende no primeiro contato registrado.';
 const semD=D.cid.filter(c=>c.t&&!c.p).length,semC=D.adms.filter(a=>a.s!=='n'&&!a.ib).length;
 $('obs').textContent=`O Brasil tem ${F(total)} cidades. ${pl(semD,'cidade explorada não tem','cidades exploradas não têm')} data de contato e só ${semD===1?'entra':'entram'} no fim da linha do tempo, em "Hoje". ${pl(semC,'adm sem cidade no cadastro conta','adms sem cidade no cadastro contam')} no total, mas não ${semC===1?'aparece':'aparecem'} no mapa.`;}
/* números */
let mostra=[0,0,0,0],alvoN=[0,0,0,0];
function numeros(){const cs=D.cid.filter(c=>c.t&&c.k<=T),m=D.adms.filter(a=>a.s!=='n'&&(T===FIM||a.k<=T));
 alvoN=[new Set(cs.map(c=>c.u)).size,cs.length,m.length,m.filter(a=>a.s!=='t').length]}
function pintaN(){['nE','nC','nT','nF'].forEach((id,i)=>{const d=alvoN[i]-mostra[i];mostra[i]=reduz||Math.abs(d)<.6?alvoN[i]:mostra[i]+d*.14;$(id).textContent=F(Math.round(mostra[i]))});return alvoN.some((v,i)=>v!==mostra[i])}
/* lista de estados */
const cor=(e)=>{if(!e.ex)return e.mp?'#A9BFE6':'#D5DDEB';const k=Math.sqrt(e.ex/maxE),a=[142,190,236],b=[31,95,212];return`rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*k))})`};
const sil=e=>{const p=e.g.flat(),X=p.map(q=>q[0]),Y=p.map(q=>-merc(q[1])),x=Math.min(...X),y=Math.min(...Y);return`<svg viewBox="${x} ${y} ${Math.max(...X)-x} ${Math.max(...Y)-y}" aria-hidden="true"><path fill="${cor(e)}" d="${e.g.map(r=>'M'+r.map(q=>q[0]+' '+(-merc(q[1])).toFixed(2)).join('L')+'Z').join('')}"/></svg>`};
const bt=(e,s)=>`<button type="button" data-u="${e.u}">${sil(e)}<b>${e.n}</b><span>${s}</span></button>`;
function lista(){const A=[...D.est].sort((a,b)=>b.ex-a.ex||b.t-a.t),g1=A.filter(e=>e.ex),g2=A.filter(e=>!e.ex&&e.mp),g3=A.filter(e=>!e.ex&&!e.mp).sort((a,b)=>a.n.localeCompare(b.n));
$('gr').innerHTML=`<h3>${g1.length} estados explorados</h3><div class="x-gr">${g1.map(e=>bt(e,pl(e.ex,'cidade','cidades'))).join('')}</div>`+(g2.length?`<h3>${g2.length} mapeados, esperando o primeiro contato</h3><div class="x-gr x-p">${g2.map(e=>bt(e,pl(e.mp,'cidade mapeada','cidades mapeadas'))).join('')}</div>`:'')+(g3.length?`<h3>${g3.length} para descobrir</h3><div class="x-gr x-p">${g3.map(e=>bt(e,pl(e.m,'cidade','cidades'))).join('')}</div>`:'')}
$('gr').onclick=e=>{const b=e.target.closest('[data-u]');if(b){ir(b.dataset.u);root.querySelector('.x-mar').scrollIntoView({behavior:reduz?'auto':'smooth'})}};
/* painel do estado e da cidade */
const ST={n:'Nunca tentei',t:'Tentei, não consegui falar',f:'Consegui falar',x:'Consegui falar, sem interesse',d:'Demonstração',c:'Contrato fechado'},pt=x=>x==='n'?'':x==='t'?'t':'f';
const passa={q:()=>true,t:a=>a.s!=='n',f:a=>pt(a.s)==='f',n:a=>a.s==='n'};
function painel(manter){const p=$('pUF'),rol=manter&&p.querySelector('.x-cs')?.scrollTop||0,txt=manter&&p.querySelector('.x-bus')?.value||'';['cabB','numB','fatB'].forEach(i=>$(i).hidden=!!uf);p.hidden=!uf;root.querySelector('.x-mar').classList.toggle('x-uf',!!uf);if(!uf)return;cid?pCidade(p):pEstado(p);const b=p.querySelector('.x-bus');if(b&&txt){b.value=txt;b.oninput()}if(rol)p.querySelector('.x-cs').scrollTop=rol}
function busca(p,pinta){const b=p.querySelector('.x-bus');if(b)b.oninput=()=>pinta(nor(b.value.trim()));pinta('')}
function pEstado(p){const e=E.get(uf),l=e.cs.filter(c=>c.t).sort((a,b)=>b.t-a.t),m=e.cs.filter(c=>!c.t).sort((a,b)=>b.q-a.q);
 p.innerHTML=`<button class="x-volta" type="button">Voltar para o Brasil</button><h1>${e.n}</h1><p class="x-sub">${e.ex?`${F(e.ex)} de ${F(e.m)} cidades exploradas`:e.mp?`${pl(e.mp,'cidade mapeada','cidades mapeadas')}, esperando o primeiro contato`:e.m===1?'Ainda não exploramos o Distrito Federal':`Ainda não exploramos. São ${F(e.m)} cidades esperando`}</p>`+
 (e.ex?`<div class="x-prog"><i style="width:${e.ex*100/e.m}%"></i></div>`:'')+'<div style="height:16px;flex:none"></div>'+(e.cs.length>10?'<input class="x-bus" id="bx-bC" type="search" placeholder="Procurar cidade" aria-label="Procurar cidade">':'')+'<ul class="x-cs"></ul>';
 const li=c=>`<li><button type="button" data-c="${c.ib}"><b>${esc(c.n)}</b><em>${pl(c.q,'adm','adms')}</em><small>${c.t?`tentei ${F(c.t)}, consegui ${F(c.f)}`:'ninguém tentou ainda'}</small><i style="--f:${c.f*100/c.q}%;--t:${c.t*100/c.q}%"></i></button></li>`;
 busca(p,q=>{const f=x=>x.filter(c=>nor(c.n).includes(q)),a=f(l),b=f(m);p.querySelector('.x-cs').innerHTML=a.map(li).join('')+(b.length&&l.length?`<li class="x-sep">Mapeadas, esperando o primeiro contato</li>`:'')+b.map(li).join('')+(!a.length&&!b.length&&q?'<li class="x-vz">Nenhuma cidade com esse nome por aqui.</li>':'')});
 p.querySelector('.x-cs').onclick=v=>{const b=v.target.closest('[data-c]');if(b)irC(D.por.get(b.dataset.c))};p.querySelector('.x-volta').onclick=()=>ir(null)}
function pCidade(p){const c=cid,e=E.get(uf),n={q:c.q,t:c.t,f:c.f,n:c.q-c.t};
 p.innerHTML=`<button class="x-volta" type="button">Voltar para ${e.n}</button><h1>${esc(c.n)}</h1><div class="x-q4" role="group" aria-label="Filtrar as administradoras">${[['q','Prospectadas',''],['t','Tentei falar','<i class="x-pt x-t"></i>'],['f','Consegui falar','<i class="x-pt x-f"></i>'],['n','Faltam','<i class="x-pt"></i>']].map(x=>`<button type="button" data-f="${x[0]}" aria-pressed="${filtro===x[0]}"><b>${F(n[x[0]])}</b><span>${x[2]}${x[1]}</span></button>`).join('')}</div>`+(c.q>10?'<input class="x-bus" id="bx-bA" type="search" placeholder="Procurar administradora" aria-label="Procurar administradora">':'')+'<ul class="x-cs x-ad"></ul>';
 const ul=p.querySelector('.x-cs');let q='',mx=80;
 const pinta=()=>{const l=c.l.filter(a=>passa[filtro](a)&&nor(a.n).includes(q));ul.innerHTML=l.slice(0,mx).map(a=>`<li><button type="button" data-a="${c.l.indexOf(a)}"><i class="x-pt ${pt(a.s)&&'x-'+pt(a.s)}"></i><b>${esc(a.n)}</b><small>${ST[a.s]}${a.u&&a.s!=='n'?', último registro em '+a.u.slice(8,10)+'/'+a.u.slice(5,7)+'/'+a.u.slice(0,4):''}</small></button></li>`).join('')+(l.length>mx?`<li><button type="button" data-m="1" style="display:block;text-align:center;background:#17408c;border-radius:12px"><b>Mostrar mais ${F(Math.min(80,l.length-mx))} de ${F(l.length-mx)}</b></button></li>`:'')+(l.length?'':`<li class="x-vz">${q?'Nenhuma administradora com esse nome.':'Nenhuma administradora aqui.'}</li>`)};
 busca(p,v=>{q=v;mx=80;pinta()});
 p.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filtro=b.dataset.f;mx=80;p.querySelectorAll('[data-f]').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta();ul.scrollTop=0});
 ul.onclick=v=>{const b=v.target.closest('button');if(!b)return;if(b.dataset.m){mx+=80;pinta();return}const a=c.l[b.dataset.a];if(!a||b.disabled)return;b.disabled=true;abrirAdm(a).finally(()=>{b.disabled=false})};
 p.querySelector('.x-volta').onclick=()=>irC(null)}
function irC(c){cid=c;filtro='q';painel();voa();acorda();if(!root.classList.contains('x-larg'))root.querySelector('.x-mar').scrollIntoView({behavior:reduz?'auto':'smooth'})}
/* tempo */
const t=$('t');t.max=FIM;
let aplica3D=()=>{},voa=()=>{},acorda=()=>{},limites=()=>Promise.resolve(),sinc=()=>{};
function tempo(v,arcos){const ant=T;T=v;t.value=v;t.style.setProperty('--v',v*100/FIM+'%');const[a,m]=(meses[v]||'').split('-');$('mes').textContent=v===FIM?'Hoje':MN[m-1]+' de '+a;t.setAttribute('aria-valuetext',$('mes').textContent);numeros();aplica3D(arcos?ant:null);acorda()}
let rel=0;function para(){tocando=false;clearTimeout(rel);$('pTx').textContent='Ver o mapa acender';$('pIc').setAttribute('d','M3 1.5v13l11-6.5z')}
function toca(){if(uf)ir(null);tocando=true;$('pTx').textContent='Pausar';$('pIc').setAttribute('d','M3 2h3.6v12H3zM9.4 2H13v12H9.4z');if(T===FIM)tempo(0,false);
 const passo=()=>{if(!tocando)return;if(T>=FIM)return para();tempo(T+1,true);rel=setTimeout(passo,D.cid.some(c=>c.t&&c.k===T)?430:150)};rel=setTimeout(passo,500)}
$('play').onclick=()=>tocando?para():toca();t.oninput=()=>{para();tempo(+t.value,false)};
function ir(u){if(u)para();uf=u;cid=null;if(u)limites(u);if(u&&T!==FIM)tempo(FIM,false);painel();voa();acorda()}
addEventListener('keydown',e=>{if(e.key==='Escape'&&uf&&root.isConnected&&!document.querySelector('.gaveta,.opf-fundo'))cid?irC(null):ir(null)});
/* mapa em relevo */
function cena(){
 const box=$('cena'),R=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;box.append(R.domElement);
 const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.2,400),CX=-54,CY=merc(-15);
 const P=(x,y)=>[x-CX,merc(y)-CY],C=c=>new THREE.Color(c);
 S.add(new THREE.HemisphereLight('#dcecff','#2a4c9a',1.5));const sol=new THREE.DirectionalLight('#ffffff',2.3);sol.position.set(-26,20,34);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);Object.assign(sol.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:120});sol.shadow.bias=-.0006;sol.shadow.normalBias=.03;S.add(sol);
 const chao=new THREE.Mesh(new THREE.PlaneGeometry(160,160),new THREE.ShadowMaterial({color:'#04103a',opacity:.42}));chao.receiveShadow=true;S.add(chao);
 const linha=(pts,cor,op,fecha)=>new(fecha?THREE.LineLoop:THREE.Line)(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:cor,transparent:true,opacity:op}));
 D.ondas.forEach((o,i)=>S.add(linha(o.map(q=>new THREE.Vector3(...P(...q),.02)),'#bfe0ff',.42-.075*i,true)));
 for(let x=-90;x<=-20;x+=10)S.add(linha([-50,25].map(y=>new THREE.Vector3(...P(x,y),.01)),'#9cc6ff',.13));
 for(let y=-50;y<=20;y+=10)S.add(linha([-100,-10].map(x=>new THREE.Vector3(...P(x,y),.01)),'#9cc6ff',.13));
 const forma=g=>g.map(r=>new THREE.Shape(r.map(q=>new THREE.Vector2(...P(...q)))));
 const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));return new THREE.CanvasTexture(c)};
 const tf=cv(4,128,x=>{const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.55,'rgba(200,240,255,.55)');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(0,0,4,128)});
 const tb=cv(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.22,'rgba(225,247,255,.85)');g.addColorStop(1,'rgba(150,220,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
 const cil=new THREE.CylinderGeometry(.028,.075,1,10,1,true);cil.rotateX(Math.PI/2);cil.translate(0,0,.5);
 const mats=[];
 for(const e of D.est){const G=e.G=new THREE.Group(),m=e.M=new THREE.Mesh(new THREE.ExtrudeGeometry(forma(e.g),{depth:1,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:'#1c4b9c',roughness:.62,metalness:.04}));m.castShadow=m.receiveShadow=true;m.userData.u=e.u;mats.push(m);
  const Tp=e.T=new THREE.Group();e.g.forEach(r=>Tp.add(linha(r.map(q=>new THREE.Vector3(...P(...q),.012)),'#eaf6ff',.6,true)));G.add(m,Tp);S.add(G);e.h=.45;e.lift=0;e.cor=C('#1c4b9c');
}
 /* cria no mapa as cidades que ainda não estão nele; os contornos entram quando o arquivo do estado chega */
 sinc=()=>{for(const c of D.cid){const e=E.get(c.u),Tp=e.T;
   if(!c.pos){const[x,y]=P(c.x,c.y);c.r=0;c.a=0;c.pos=[x,y];c.B=new THREE.Mesh(cil,new THREE.MeshBasicMaterial({map:tf,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));c.S=new THREE.Sprite(new THREE.SpriteMaterial({map:tb,transparent:true,depthWrite:false}));c.B.position.set(x,y,.01);c.S.position.set(x,y,.06);Tp.add(c.B,c.S);nome('x-cd',c.n,{x:c.x,y:c.y,c,e})}
   if(!c.K&&e.mun){const m=e.mun.find(m=>m.i===c.ib);if(m){const g=[m.g[0]];c.K=new THREE.Group();c.M=new THREE.Mesh(new THREE.ExtrudeGeometry(forma(g),{depth:1,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:'#fff',roughness:.6,transparent:true,opacity:0}));c.M.castShadow=c.M.receiveShadow=true;c.L=linha(g[0].map(q=>new THREE.Vector3(...P(...q),1.01)),'#ffffff',0,true);c.g=g;c.cor=C('#bfeaff');c.K.add(c.M,c.L);Tp.add(c.K)}}
   c.H=.3+Math.sqrt(c.t)*.4}
  nomes.sort((a,b)=>(a.c?1:0)-(b.c?1:0)||(a.c?b.c.t-a.c.t||b.c.q-a.c.q:0));aplica3D(null);acorda()};
 const BR=C('#ffffff'),HV=C('#ffffff'),EX=C('#a5e3ff'),EXa=C('#6cc4f5'),MP=C('#3f8fe0'),MPa=C('#367fcf'),FD=C('#1a4fa6');let sobreC=null;
 /* contorno de todas as cidades do estado */
 limites=u=>{const e=E.get(u);if(!e)return Promise.resolve();return e.lim=e.lim||fetch(`geo/explorado/mun-${u}.json?v=1`).then(r=>r.json()).then(l=>{const p=[];e.mun=l.map(([i,n,g])=>{const X=g.flat().map(q=>q[0]),Y=g.flat().map(q=>q[1]);g.forEach(r=>r.forEach((q,i)=>{const w=r[(i+1)%r.length];p.push(...P(...q),.013,...P(...w),.013)}));return{i,n,g,b:[Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]}});const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));e.D=new THREE.LineSegments(G,new THREE.LineBasicMaterial({color:'#bfe2ff',transparent:true,opacity:0}));e.T.add(e.D);sinc();if(uf===u&&cid&&!livre)voa()}).catch(()=>{e.lim=null})};
 const munEm=(e,x,y)=>e.mun?.find(m=>x>=m.b[0]&&x<=m.b[2]&&y>=m.b[1]&&y<=m.b[3]&&m.g.some(r=>{let d=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[f,g]=r[j];if((b>y)!==(g>y)&&x<(f-a)*(y-b)/(g-b)+a)d=!d}return d}));
 /* rotas saindo de Santos */
 const arcos=[],san=P(-46.33,-23.96);
 function arco(c){const a=new THREE.Vector3(...san,1.1),b=new THREE.Vector3(...c.pos,1.1),d=a.distanceTo(b);if(d<.4)return;const m=a.clone().lerp(b,.5);m.z=1.6+d*.32;const l=linha(new THREE.QuadraticBezierCurve3(a,m,b).getPoints(48),'#ffffff',.9);l.geometry.setDrawRange(0,0);l.t0=performance.now();S.add(l);arcos.push(l)}
 aplica3D=ant=>{for(const e of D.est){const n=e.cs.filter(c=>c.t&&c.k<=T).length,k=n?Math.sqrt(n/maxE):0,mp=T===FIM&&e.mp&&!n;e.corA=n?C('#2f86dc').lerp(C('#4cc6ff'),k):C(mp?'#2f66b8':'#1c4b9c');e.hA=n?.72+.6*k:mp?.62:.58;
   for(const c of e.cs)c.a=c.k<=T?1:0;}
  if(ant!==null&&!reduz)D.cid.filter(c=>c.t&&c.k===T).sort((a,b)=>b.t-a.t).slice(0,14).forEach(arco)};
 /* câmera */
 let W=1,H=1,larg=true,livre=false,dMax=90;const at={x:0,y:0,z:0,d:60,i:.62,o:0,r:0},de={...at};let mx=0,my=0;
 voa=()=>{const lados=larg?.62:.98;let w=40,h=40,x=0,y=0;if(uf){const p=(cid?.g||(cid?[[[cid.x-.2,cid.y-.2],[cid.x+.2,cid.y+.2]]]:E.get(uf).g)).flat().map(q=>P(...q)),X=p.map(q=>q[0]),Y=p.map(q=>q[1]);x=(Math.max(...X)+Math.min(...X))/2;y=(Math.max(...Y)+Math.min(...Y))/2;w=Math.max(cid?1.1:2.4,Math.max(...X)-Math.min(...X))*1.15;h=Math.max(cid?1.1:2.4,Math.max(...Y)-Math.min(...Y))*1.1}
  const tan=Math.tan(Math.PI/12);de.d=Math.max(h/(2*tan*(larg?.9:.94)),w/(2*tan*(W/H)*lados));if(uf)de.d+=cid?.8:1.2;de.z=uf?E.get(uf).hA:0;de.x=x;de.y=y-(uf?0:larg?1.2:.3);de.i=uf?.72:.56;de.o=larg?.165:0;de.r=0;livre=false;if(!uf)dMax=de.d*1.12};
 function mede(){const w=root.clientWidth;if(!w)return;root.classList.toggle('x-larg',w>820);root.classList.toggle('x-estreito',w<=820);root.classList.toggle('x-mini',w<=600);larg=w>820;W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;R.setSize(W,H,false);cam.aspect=W/H;voa();if(!mede.ok){Object.assign(at,de);if(!reduz)at.d*=1.35;mede.ok=1}acorda()}
 /* nomes */
 const rot=$('rot'),nomes=[];const nome=(cl,tx,o)=>{const s=document.createElement('span');s.className=cl;s.textContent=tx;rot.append(s);nomes.push({s,...o});return s};
 nome('x-oc','Oceano Atlântico',{x:-41,y:-29.5,z:0,oc:1});nome('x-oc','Oceano Pacífico',{x:-74.5,y:-29,z:0,oc:1});
 D.est.forEach(e=>nome('x-sg',e.u,{x:e.c[0],y:e.c[1],e}));

 const v=new THREE.Vector3(),tela=(x,y,z)=>{v.set(x,y,z).project(cam);return[(v.x+1)*W/2,(1-v.y)*H/2]};
 function rotulos(){const usados=[];const lim=larg?Math.min(390,W*.35)+70:0;if(cid){const i=nomes.findIndex(n=>n.c===cid);if(i>=0)nomes.unshift(...nomes.splice(i,1))}for(const n of nomes){const zc=n.e?n.e.h+n.e.lift:0;let[X,Y]=tela(...P(n.x,n.y),zc+(n.c?.05:.1)),ve=1;
   if(n.oc){ve=uf?0:1;const w=n.s.offsetWidth/2;if(X-w<lim||X+w>W-(larg?112:8)||Y>H-100)ve=0}
   else if(n.c){ve=(uf?uf===n.c.u:at.d<24&&n.c.t)&&n.c.r>.5&&n.c.q&&Y>8&&Y<H-(larg?90:8)?1:0;if(ve){const w=n.c.n.length*7.6+18,b=[X+7,Y-13,X+9+w,Y+13];if(b[2]>W-6||X<lim||usados.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]))ve=0;else usados.push(b)}}
   else{ve=uf||at.d<24?0:1;const a=!n.e.ex;if(n.ap!==a){n.ap=a;n.s.classList.toggle('x-ap',a)}}
   if(n.v!==ve){n.v=ve;n.s.style.opacity=ve}if(n.c){const f=n.c===cid;if(n.f!==f){n.f=f;n.s.classList.toggle('x-fo',f)}}if(ve||n.oc)n.s.style.transform=`translate(${Math.round(X)}px,${Math.round(Y)}px) translate(${n.c?'8px':'-50%'},-50%)`}}
 /* laço: só desenha quando algo muda */
 function camera(){const i=at.i+at.ty,z=at.z+Math.cos(i)*at.d,hz=Math.sin(i)*at.d;const gr=at.r+at.tx*1.4;cam.position.set(at.x+Math.sin(gr)*hz,at.y-Math.cos(gr)*hz,z);cam.up.set(0,1,0);cam.lookAt(at.x,at.y,at.z);cam.setViewOffset(W,H,-W*at.o,larg?H*.035:0,W,H);cam.updateMatrixWorld();}
 let raf=0,sobre=null,tp=0;const ap=(a,b,k)=>a+(b-a)*k;
 function quadro(now){raf=0;const dt=Math.min(.05,(now-tp)/1000||.016);tp=now;let mexe=pintaN();const k=reduz?1:1-Math.exp(-dt*3.6),kr=reduz?1:1-Math.exp(-dt*5.5);
  for(const q of['x','y','z','d','i','o','r']){if(Math.abs(de[q]-at[q])>.0004*Math.max(1,at.d/20)){at[q]=ap(at[q],de[q],k);mexe=true}else at[q]=de[q]}
  const tx=larg&&!uf&&!livre?mx*.05:0,ty=larg&&!uf&&!livre?my*.035:0;at.tx=ap(at.tx||0,tx,k);at.ty=ap(at.ty||0,ty,k);if(Math.abs(at.tx-tx)+Math.abs(at.ty-ty)>.0008)mexe=true;
  camera();
  const fator=Math.min(1,Math.max(.05,Math.min(.34,at.d/45),at.d/72));
  for(const e of D.est){const la=e.u===uf?0:e.u===sobre&&!uf?.7:0;if(Math.abs(e.hA-e.h)>.002||Math.abs(la-e.lift)>.002||Math.abs(e.corA.r-e.cor.r)+Math.abs(e.corA.b-e.cor.b)+Math.abs(e.corA.g-e.cor.g)>.004){e.h=ap(e.h,e.hA,kr);e.lift=ap(e.lift,la,kr);e.cor.lerp(e.corA,kr);mexe=true}
   e.apaga=ap(e.apaga??1,uf&&uf!==e.u?.5:1,k);if(Math.abs(e.apaga-(uf&&uf!==e.u?.5:1))>.004)mexe=true;
   const fd=uf===e.u?1:0;e.fd=ap(e.fd??0,fd,k);if(Math.abs(e.fd-fd)>.004)mexe=true;e.M.material.color.copy(e.cor).lerp(FD,e.fd).multiplyScalar(e.apaga);if(e.D){const od=uf===e.u?.42:!uf&&at.d<26?.2:0;e.D.material.opacity=ap(e.D.material.opacity,od,k);e.D.visible=e.D.material.opacity>.01;if(Math.abs(e.D.material.opacity-od)>.004)mexe=true}e.M.scale.z=e.h;e.G.position.z=e.lift;e.T.position.z=e.h;
   for(const c of e.cs){if(Math.abs(c.a-c.r)>.003){c.r=ap(c.r,c.a,kr);mexe=true}else c.r=c.a;const ec=cid&&uf===e.u&&c!==cid?.3:1;c.ec=ap(c.ec??1,ec,k);if(Math.abs(c.ec-ec)>.004)mexe=true;const o=c.r*e.apaga*c.ec*(uf===e.u?.9:1);if(c.K){const dn=uf===e.u,sel=c===cid,al=Math.min(1.3,Math.max(.07,at.d/20)),hb=(sel?.2:c.t?.12:.05)*al*(dn?1:.35);c.hb=ap(c.hb??.01,hb,k);if(Math.abs(c.hb-hb)>.003)mexe=true;
     const op=c.r*(dn?1:e.apaga*(c.t?.85:.3));c.op=ap(c.op??0,op,kr);if(Math.abs(c.op-op)>.004)mexe=true;c.K.visible=c.op>.01;c.K.scale.z=Math.max(.002,c.hb*c.r);c.M.material.opacity=c.op;c.M.material.depthWrite=c.op>.95;
     const ca=sel?BR:c===sobreC?HV:c.t?(cid&&dn?EXa:EX):(cid&&dn?MPa:MP);c.cor.lerp(ca,kr);if(Math.abs(c.cor.r-ca.r)+Math.abs(c.cor.g-ca.g)>.006)mexe=true;c.M.material.color.copy(c.cor);c.L.material.opacity=c.op*(dn?.95:.25)}
    const topo=c.K?c.K.scale.z:0;if(c.B){c.B.position.z=topo+.01;c.S.position.z=topo+.03}
    if(c.B){c.B.visible=c.S.visible=c.t>0&&o>.01;c.B.scale.set(fator,fator,Math.max(.001,c.H*c.r*Math.max(.45*Math.min(1,at.d/16),fator)));c.B.material.opacity=o;const s=(.34+Math.sqrt(c.t)*.07)*fator*(1+(1-c.r)*2);c.S.scale.set(s,s,1);c.S.material.opacity=o}}}
  for(let j=arcos.length-1;j>=0;j--){const l=arcos[j],p=(now-l.t0)/1300;mexe=true;l.geometry.setDrawRange(0,Math.ceil(Math.min(1,p*2.2)*49));l.material.opacity=.85*Math.max(0,1-Math.max(0,p-.45)/.55);if(p>=1){S.remove(l);l.geometry.dispose();l.material.dispose();arcos.splice(j,1)}}
  R.render(S,cam);rotulos();if(mexe)acorda()}
  acorda=()=>{if(!raf&&root.isConnected)raf=requestAnimationFrame(quadro)};
 /* ponteiro */
 const ray=new THREE.Raycaster(),pt=new THREE.Vector2(),plano=new THREE.Plane(new THREE.Vector3(0,0,1),-.6),q=new THREE.Vector3(),dica=$('dica');
 const gms=(a,s)=>{a=Math.abs(a);return`${Math.floor(a)}° ${String(Math.floor(a%1*60)).padStart(2,'0')}′ ${s}`};
 function mira(ev){const r=box.getBoundingClientRect();pt.set((ev.clientX-r.left)/r.width*2-1,1-(ev.clientY-r.top)/r.height*2);ray.setFromCamera(pt,cam);return ray.intersectObjects(mats)[0]?.object.userData.u||null}
 function miraC(ev){if(!uf)return null;const r=box.getBoundingClientRect(),x=ev.clientX-r.left,y=ev.clientY-r.top,e=E.get(uf),h=e.h;const o=ray.intersectObjects(e.cs.filter(c=>c.M).map(c=>c.M))[0]?.object;if(o)return e.cs.find(c=>c.M===o);let m=null,md=12;for(const c of e.cs){const[X,Y]=tela(...c.pos,h),d=Math.hypot(X-x,Y-y);if(d<md){md=d;m=c}}return m}
 $('ll').textContent=gms(-23.96,'S')+', '+gms(-46.33,'O');
 const mar=root.querySelector('.x-mar');
 const chaoEm=(x,y)=>{const r=box.getBoundingClientRect();pt.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);ray.setFromCamera(pt,cam);plano.constant=-at.z;return ray.ray.intersectPlane(plano,new THREE.Vector3())};
 const cerca=()=>{de.x=Math.max(-24,Math.min(22,de.x));de.y=Math.max(-22,Math.min(24,de.y))};
 function zoom(f,x,y){const p=x==null?null:chaoEm(x,y),d=Math.max(1.1,Math.min(dMax,de.d*f)),k=d/de.d;if(Math.abs(k-1)<.0005)return false;if(p&&p.distanceTo(cam.position)<at.d*4){de.x=p.x+(de.x-p.x)*k;de.y=p.y+(de.y-p.y)*k}de.d=d;livre=true;cerca();acorda();return true}
 function move(p,x,y){const q=chaoEm(x,y);if(!q||!p||q.distanceTo(cam.position)>at.d*4)return;const X=de.x,Y=de.y;de.x+=p.x-q.x;de.y+=p.y-q.y;cerca();at.x+=de.x-X;at.y+=de.y-Y;livre=true;camera();acorda()}
 let uz=0;box.addEventListener('wheel',ev=>{const dy=ev.deltaY*(ev.deltaMode===1?32:ev.deltaMode===2?400:1);if(dy>0&&de.d>=dMax*.995&&performance.now()-uz>700)return;ev.preventDefault();uz=performance.now();para();$('dica').hidden=true;zoom(Math.exp(Math.max(-240,Math.min(240,dy))*.0016),ev.clientX,ev.clientY)},{passive:false});
 $('zM').onclick=()=>zoom(.62);$('zm').onclick=()=>zoom(1.6);$('z0').onclick=()=>{voa();acorda()};
 $('descer').onclick=()=>root.querySelector('.x-est').scrollIntoView({behavior:reduz?'auto':'smooth'});
 let pega=null,arrastou=false;
 box.addEventListener('contextmenu',ev=>ev.preventDefault());
 box.addEventListener('pointerdown',ev=>{arrastou=false;if(ev.pointerType!=='mouse'||ev.button>2)return;ev.preventDefault();pega={x:ev.clientX,y:ev.clientY,lx:ev.clientX,ly:ev.clientY,p:chaoEm(ev.clientX,ev.clientY),g:ev.button!==0||ev.shiftKey}});
 addEventListener('pointermove',ev=>{if(!pega)return;if(!arrastou&&Math.hypot(ev.clientX-pega.x,ev.clientY-pega.y)<5)return;if(!arrastou){arrastou=true;for(const q of['x','y','z','d','i','r'])de[q]=at[q];box.classList.add('x-pega');$('dica').hidden=true}
  if(pega.g){de.r-=(ev.clientX-pega.lx)*.005;de.i=Math.max(.12,Math.min(1.12,de.i-(ev.clientY-pega.ly)*.004));livre=true;acorda()}else move(pega.p,ev.clientX,ev.clientY);pega.lx=ev.clientX;pega.ly=ev.clientY});
 const solta=()=>{pega=null;box.classList.remove('x-pega')};addEventListener('pointerup',solta);addEventListener('pointercancel',solta);addEventListener('blur',solta);
 let dois=null;const meio=t=>({x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2,d:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)});
 box.addEventListener('touchstart',ev=>{if(ev.touches.length===2){ev.preventDefault();dois=meio(ev.touches);arrastou=true}},{passive:false});
 box.addEventListener('touchmove',ev=>{if(!dois||ev.touches.length!==2)return;ev.preventDefault();const m=meio(ev.touches),p=chaoEm(dois.x,dois.y);move(p,m.x,m.y);if(m.d>10)zoom(dois.d/m.d,m.x,m.y);dois=m},{passive:false});
 box.addEventListener('touchend',()=>{dois=null});
 box.addEventListener('pointermove',ev=>{if(ev.pointerType!=='mouse'||arrastou&&pega)return;const u=mira(ev);if(u&&(uf===u||at.d<26))limites(u);mx=pt.x;my=pt.y;if(ray.ray.intersectPlane(plano,q)){const la=inv(q.y+CY),lo=q.x+CX;$('ll').textContent=gms(la,la<0?'S':'N')+', '+gms(lo,'O')}
  sobre=u;const cc=u&&u===uf?miraC(ev):null,mos=cc&&cc!==cid;sobreC=mos?cc:null;let vaz=null;if(u&&u===uf&&!cc){plano.constant=-E.get(u).h;const g=ray.ray.intersectPlane(plano,new THREE.Vector3());if(g)vaz=munEm(E.get(u),g.x+CX,inv(g.y+CY))}box.style.cursor=mos||u&&u!==uf?'pointer':'grab';if(mos||vaz||u&&u!==uf){const e=E.get(u),r=mar.getBoundingClientRect();dica.innerHTML=vaz?`<b>${esc(vaz.n)}</b>Ainda não mapeada`:mos?`<b>${esc(cc.n)}</b>${pl(cc.q,'adm','adms')}, tentei ${F(cc.t)}, consegui ${F(cc.f)}`:`<b>${e.n}</b>${e.ex?`${pl(e.ex,'cidade explorada','cidades exploradas')}, ${pl(e.t,'adm','adms')}`:e.mp?pl(e.mp,'cidade mapeada','cidades mapeadas'):'Ainda não explorado'}`;dica.hidden=false;const X=Math.min(ev.clientX-r.left+18,r.width-dica.offsetWidth-12);dica.style.transform=`translate(${X}px,${ev.clientY-r.top+18}px)`}else dica.hidden=true;acorda()});
 box.addEventListener('pointerleave',()=>{sobre=sobreC=null;mx=my=0;dica.hidden=true;acorda()});
 box.addEventListener('click',ev=>{if(arrastou){arrastou=false;return}const u=mira(ev);dica.hidden=true;if(u&&u===uf){const c=miraC(ev);if(c&&c!==cid)irC(c)}else if(u!==uf)ir(u)});
 for(const e of D.est)e.corA=C('#1c4b9c'),e.hA=.58;sinc();D.cid.forEach(c=>c.a=0);
 const ro=new ResizeObserver(mede);ro.observe(box);mede();
}
async function abrirAdm(a){try{if(a.fid)return await A.abrirFichaDe(a.fid,a.dono);await A.abrirEmpresa(a.cnpj)}catch(e){console.error(e);A.toast('Não consegui abrir a ficha agora. Tente de novo.')}}
textos();lista();numeros();
let ok=true;try{cena()}catch(e){console.error(e);ok=false}
$('espera').hidden=ok;if(!ok){$('zoom').hidden=true;$('espera').textContent='Este navegador não abriu o mapa em relevo. Os números e a lista de estados continuam funcionando.';root.classList.toggle('x-larg',root.clientWidth>820);root.classList.toggle('x-estreito',root.clientWidth<=820)}
tempo(reduz||!ok?FIM:0,false);if(!ok){mostra=[...alvoN];pintaN()}else if(!reduz)setTimeout(()=>{if(!uf&&T===0&&!tocando&&root.isConnected)toca();else if(T===0)tempo(FIM,false)},700);
/* contornos: primeiro os estados com mais cidades exploradas, um de cada vez */
if(ok)(async()=>{for(const e of [...D.est].filter(e=>e.cs.length).sort((a,b)=>b.ex-a.ex)){await limites(e.u)}})();
return{novo(){const f=T===FIM;calcular();t.max=FIM;textos();lista();sinc();tempo(f?FIM:Math.min(T,FIM),false);if(uf)painel(true)},para,volta(){acorda()}};
}
})();
