'use strict';
/* Spese – grafica "liquid glass" (v11).
   La logica (bal, delta, per, gen, stats, salvataggio, import/export) è identica:
   cambiano solo l'HTML disegnato, i colori predefiniti delle categorie e le animazioni. */
const KEY='spese-v6',ACC={main:'Conto principale',sat:'Satispay',pv:'Salvadanaio viaggi',pa:'Salvadanaio assicurazione auto'};
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),pd=s=>new Date(s+'T12:00:00');
const eur=n=>n.toLocaleString('it-IT',{style:'currency',currency:'EUR'});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Palette predefinita (armoniosa, colori pieni)
const CATS=[['cibo','Cibo','🍝','#ff6b6b'],['casa','Casa','🏠','#9b6cff'],['trasporti','Trasporti','🚌','#2f7bff'],['salute','Salute','💊','#20c997'],['svago','Svago','🎬','#ffb020'],['abbigliamento','Abbigliamento','👕','#e05297'],['regali','Regali','🎁','#ff8fc7'],['bollette','Bollette','💡','#f7d046'],['ristoranti','Ristoranti','🍕','#ff8a3d'],['caffe','Caffè','☕','#c58b5c'],['pulizie','Pulizie','🧹','#4cd964'],['sport','Sport','🏃','#17c3d6'],['persona','Cura persona','💇','#c86bfa'],['altro','Altro','📦','#7c83fd'],['viaggi','Viaggi','✈️','#45b4ff'],['assicurazione','Assicurazione auto','🚗','#0fa3a3']];
const INC_C='#1fbf86';
// Colori predefiniti delle versioni precedenti: servono solo per la migrazione
const OLDC={cibo:['#e57373'],casa:['#ba68c8','#a78bfa'],trasporti:['#64b5f6','#3b82f6'],salute:['#4db6ac','#2dd4bf'],svago:['#ffb74d','#f472b6'],abbigliamento:['#7986cb','#6366f1'],regali:['#f06292','#e879f9'],bollette:['#fff176','#fde047'],ristoranti:['#ff8a65','#fb923c'],caffe:['#a1887f','#d29a6a'],pulizie:['#81c784','#4ade80'],sport:['#4dd0e1','#22d3ee'],persona:['#ce93d8','#c084fc'],altro:['#90a4ae','#a3e635'],viaggi:['#42a5f5','#38bdf8'],assicurazione:['#8d6e63','#f59e0b'],stip:['#1f8a70','#34d399'],altre:['#1f8a70','#34d399']};
const NEWC=Object.fromEntries(CATS.map(c=>[c[0],c[3]]).concat([['stip',INC_C],['altre',INC_C]]));
function def(){const t=ymd(new Date());return{sd:15,carry:false,dark:false,target:300,init:{main:0,sat:0,pv:400,pa:250},tx:[],
cats:CATS.map(([id,n,e,c])=>({id,n,e,c})),inc:[{id:'stip',n:'Stipendio',e:'💼',c:INC_C},{id:'altre',n:'Altre entrate',e:'💰',c:INC_C}],
rec:[{id:'1',n:'Accantonamento viaggi',a:20,acc:'sat',to:'pv',cat:'viaggi',f:'w',d:1,from:t},{id:'2',n:'Accantonamento assicurazione auto',a:50,acc:'sat',to:'pa',cat:'assicurazione',f:'m',d:15,from:t}]}}
function load(){try{const s=JSON.parse(localStorage[KEY]);if(s&&s.tx)return s}catch(e){}return def()}
let S=load(),ui={tab:'home',view:'main',off:0,flt:1,rf:'all',acc:null,sh:null,op:{}};
const save=()=>{localStorage[KEY]=JSON.stringify(S)};
const addD=(x,k)=>{x=new Date(x);x.setDate(x.getDate()+k);return x};
const bal=(a,b)=>S.tx.reduce((s,t)=>{if(b&&t.date>=b)return s;if(t.acc==a)s+=t.type=='inc'?t.a:-t.a;if(t.to==a)s+=t.a;return s},S.init[a]||0);
const delta=(t,a)=>(t.acc==a?(t.type=='inc'?t.a:-t.a):0)+(t.to==a?t.a:0);
function per(o){const t=new Date();let m=t.getMonth();if(t.getDate()<S.sd)m--;const f=k=>ymd(new Date(t.getFullYear(),m+o+k,S.sd));return{s:f(0),n:f(1)}}
const lab=p=>{const f=d=>d.toLocaleDateString('it-IT',{day:'numeric',month:'short'});return f(pd(p.s))+' – '+f(addD(pd(p.n),-1))};
// Genera ricorrenze e ricarica Satispay (con la data giusta, anche se apro l'app dopo)
function gen(){const td=ymd(new Date());
S.rec.forEach(r=>{if(r.off){r.last=td;return}for(let x=pd(r.last?ymd(addD(pd(r.last),1)):r.from);ymd(x)<=td;x=addD(x,1)){if(r.f=='m'?x.getDate()==r.d:r.f=='w'?x.getDay()==r.d:x>=pd(r.from)&&Math.round((x-pd(r.from))/864e5)%14==0){const id='r'+r.id+ymd(x);if(!S.tx.some(t=>t.id==id))S.tx.push({id,date:ymd(x),type:'exp',acc:r.acc,to:r.to||undefined,cat:r.cat,a:r.a,note:r.n,auto:1})}}r.last=td});
if(!S.from){let x=new Date();x=new Date(x.getFullYear(),x.getMonth()+(x.getDate()>S.sd?1:0),S.sd);S.from=ymd(x)}
for(let x=pd(S.from);ymd(x)<=td;x=new Date(x.getFullYear(),x.getMonth()+1,S.sd)){const d=ymd(x),id='top'+d;if(S.tx.some(t=>t.id==id))continue;const a=Math.max(0,Math.round((S.target-bal('sat',d))*100)/100);if(a>0)S.tx.push({id,date:d,type:'top',acc:'main',to:'sat',a,note:'Ricarica Satispay',auto:1})}
S.tx.sort((a,b)=>a.date<b.date?-1:1);save()}
function stats(v,p){let e=0,i=0,top=0,bc={};S.tx.forEach(t=>{if(t.date<p.s||t.date>=p.n)return;
if(t.type=='inc'){if(v=='all'||t.acc==v)i+=t.a}else if(t.type=='exp'){if(v=='all'?(t.acc=='main'||t.acc=='sat'):t.acc==v){e+=t.a;bc[t.cat]=(bc[t.cat]||0)+t.a}}else if(t.type=='top'&&v=='main')top+=t.a});
const sal=v=='main'?(S.carry?bal('main',p.n):i-e-top):v=='sat'?bal('sat',p.n):(S.carry?bal('main',p.n)+bal('sat',p.n):i-e);return{e,i,bc,sal}}
const catOf=t=>t.type=='top'?{e:'🔁',n:'Ricarica Satispay'}:(t.type=='inc'?S.inc:S.cats).find(c=>c.id==t.cat)||{e:'❓',n:'?'};
const sg=n=>(n>=0?'':'−')+eur(Math.abs(n));

/* ---------- Migrazione colori ----------
   Cambia il colore di una categoria SOLO se è ancora uguale a un vecchio predefinito.
   I colori scelti da te restano come sono. */
function mig(){let ch=0;['cats','inc'].forEach(k=>(S[k]||[]).forEach(c=>{const o=OLDC[c.id];if(o&&NEWC[c.id]&&o.includes(String(c.c||'').toLowerCase())){c.c=NEWC[c.id];ch=1}}));if(ch)save()}

/* ---------- Colori: utilità ---------- */
const hex=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'#8e9aa6';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// colore del simbolo sopra il disco: scuro sui colori chiari, bianco sugli altri
const ink=c=>{const[r,g,b]=rgb(hex(c));return (r*.299+g*.587+b*.114)/255>.7?'#1d2421':'#ffffff'};
const shade=(h,k)=>'#'+rgb(hex(h)).map(v=>Math.round(v*(1-k)).toString(16).padStart(2,'0')).join('');
// disco pieno di colore con riflesso in alto e alone
const bst=c=>{const h=hex(c);return `background:linear-gradient(150deg,${h},${shade(h,.2)});box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 4px 12px ${h}55`};

/* ---------- Icone ---------- */
const IC={cibo:'<path d="M5 9h14l-1.5 10h-11zM8 9l3-5M16 9l-3-5"/>',casa:'<path d="M3 11l9-7 9 7M6 10v10h12V10M10 20v-6h4v6"/>',trasporti:'<path d="M4 15v-4l2-5h12l2 5v4zM4 15v3M20 15v3M6 11h12M7 13h.01M17 13h.01"/>',salute:'<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M12 8v8M8 12h8"/>',svago:'<path d="M5 5h14l-7 8zM12 13v7M8 20h8"/>',abbigliamento:'<path d="M8 4l-5 4 3 3 2-1v10h8V10l2 1 3-3-5-4c-1 2-5 2-8 0z"/>',regali:'<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7C8 7 7 3 10 3s2 4 2 4zm0 0c4 0 5-4 2-4s-2 4-2 4z"/>',bollette:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10c1 1 1 3 1 3h6s0-2 1-3a6 6 0 0 0-4-10z"/>',ristoranti:'<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-3 2-3 8 0 9"/>',caffe:'<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v3M12 3v3"/>',pulizie:'<path d="M8 10h8v11H8zM10 10V6h4v4M14 6h3M19 5h.01M19 8h.01"/>',sport:'<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10zM12 3v4M16 10l5-2M14.5 15l3 4M9.5 15l-3 4M8 10L3 8"/>',persona:'<path d="M9 3h6v5H9zM8 8h8v13H8zM12 12v5"/>',altro:'<path d="M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9"/>',viaggi:'<path d="M3 13l18-8-6 15-3-6zM12 14l9-9"/>',assicurazione:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',stip:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 14h2"/>',altre:'<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-1-1.5-5-1.5-5 .5 0 2.5 5 1.5 5 4 0 2-4 2-5 .5M12 6.5v11"/>',more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>'};
// Icone dell'interfaccia (barra in basso, conti, pulsanti)
const NI={home:'<path d="M3 11l9-7 9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
list:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.8"/>',
wallet:'<path d="M5 7V6a2 2 0 0 1 2-2h10v3"/><rect x="3" y="7" width="18" height="13" rx="3"/><path d="M16 13.5h2"/>',
rep:'<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
gear:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
more:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',minus:'<path d="M6 12h12"/>',plus:'<path d="M12 6v12M6 12h12"/>',
top:'<path d="M4 8h14l-3-3M20 16H6l3 3"/>',chev:'<path d="M6 9l6 6 6-6"/>',back:'<path d="M15 5l-7 7 7 7"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
bank:'<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20h18"/>',
phone:'<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/>',
pig:'<path d="M5 11.5a7 6 0 0 1 11.5-3.5H19v3l2 1v3h-2l-1.5 2v3h-3v-2h-4v2h-3v-3C6 16 5 14 5 11.5z"/><path d="M15.5 11h.01"/><path d="M10 6.5h3"/>'};
const svg=(p,c='currentColor',w=1.8)=>`<svg viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ico=c=>c.em||!IC[c.id]?`<span class=em>${esc(c.e)}</span>`:svg(IC[c.id],ink(c.c),1.9);
const TOPC={id:'top',e:'🔁',n:'Ricarica Satispay',c:'#5eead4'};
// 16 posti attorno all'anello: 4 in alto, 4 per lato, 4 in basso (griglia 4 x 6)
const POS=['1/1','1/2','1/3','1/4','2/1','2/4','3/1','3/4','4/1','4/4','5/1','5/4','6/1','6/2','6/3','6/4'];
const SHA={main:'Principale',sat:'Satispay',pv:'Viaggi',pa:'Assicurazione'};
const DW=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
const dmy=s=>s.split('-').reverse().join('/');
const dayLab=s=>{const n=new Date();if(s==ymd(n))return'Oggi';if(s==ymd(addD(n,-1)))return'Ieri';return pd(s).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long',year:s.slice(0,4)==String(n.getFullYear())?undefined:'numeric'})};

/* ---------- Anello della Home (SVG a fette) ----------
   Fette ordinate dalla più grande, partendo dalle ore 12.
   Tutte con estremità arrotondate e spazi uguali; le fette piccolissime
   hanno una lunghezza minima per restare visibili (le % esatte sono sotto le icone). */
function ring(bc,tot){const R=43.5,W=11,C=2*Math.PI*R,G=2.4;
if(!(tot>0))return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class=trk cx=50 cy=50 r=${R} stroke-width=${W} /></svg>`;
const sl=S.cats.filter(c=>bc[c.id]>0).map(c=>[bc[c.id],hex(c.c)]);
Object.keys(bc).forEach(id=>{if(bc[id]>0&&!S.cats.some(c=>c.id==id))sl.push([bc[id],TOPC.c])});
sl.sort((x,y)=>y[0]-x[0]);
const dot=(col,len,deg,i,cap)=>`<circle class=sl cx=50 cy=50 r=${R} stroke="${col}" stroke-width=${W} stroke-linecap=${cap} stroke-dasharray="${len.toFixed(2)} ${C.toFixed(2)}" transform="rotate(${deg.toFixed(2)} 50 50)" style="--l:${len.toFixed(2)};animation-delay:${Math.min(i*45,450)}ms" />`;
if(sl.length==1)return `<svg viewBox="0 0 100 100" aria-hidden="true">${dot(sl[0][1],C,-90,0,'butt')}</svg>`;
const MIN=Math.min(W+G+1.2,C/sl.length),L=sl.map(()=>0),fix=sl.map(()=>false);
for(let k=0;k<sl.length;k++){const nf=fix.filter(Boolean).length,free=C-nf*MIN,sum=sl.reduce((s,x,i)=>s+(fix[i]?0:x[0]),0);let ch=false;
sl.forEach((x,i)=>{if(fix[i])return;L[i]=sum>0?x[0]/sum*free:MIN;if(L[i]<MIN){fix[i]=true;ch=true}});if(!ch)break}
sl.forEach((x,i)=>{if(fix[i])L[i]=MIN});
let s=0;return `<svg viewBox="0 0 100 100" aria-hidden="true">${sl.map(([v,col],i)=>{const len=Math.max(L[i]-G-W,.1),deg=(s+(G+W)/2)/C*360-90;s+=L[i];return dot(col,len,deg,i,'round')}).join('')}</svg>`}

/* ---------- Home ---------- */
function home(){const p=per(ui.off),v=ui.view,st=stats(v,p),tot=st.e,hasInc=S.tx.some(t=>t.type=='inc'&&t.date>=p.s&&t.date<p.n);
const m=S.cats.length>16,vis=m?S.cats.slice(0,15):S.cats,pc=x=>tot>0&&x?Math.round(x/tot*100)+'%':'';
const hid=m?S.cats.slice(15).reduce((s,c)=>s+(st.bc[c.id]||0),0):0;
const cl=(c,i)=>`<button class="cl ${tot>0&&!st.bc[c.id]?'z':''}" style="grid-area:${POS[i]}" data-x="cat:${esc(c.id)}" aria-label="${esc(c.n)}"><span class=bub style="${bst(c.c)}">${ico(c)}</span><small>${pc(st.bc[c.id])}</small></button>`;
const nb=o=>ui.off+o>=-12&&ui.off+o<=1?`<button data-x="off:${o}" class="ps ${o<0?'l':'r'}">${lab(per(ui.off+o))}</button>`:'<span class=ps></span>';
const VW=[['all','Tutti i conti'],['main','Conto principale'],['sat','Satispay']];
return `<div class=home>
<div class=hd><h1>Spese</h1><span class="vsel gl"><select data-p="@view" aria-label="Conto da mostrare">${VW.map(([k,l])=>`<option value=${k} ${v==k?'selected':''}>${l}</option>`).join('')}</select>${svg(NI.chev)}</span></div>
<div class=pr>${nb(-1)}<b class="pc gl">${lab(p)}</b>${nb(1)}</div>
${!hasInc&&v!='sat'&&ui.off==0?`<button class=warn data-x="sal">⚠️ Stipendio non ancora inserito · tocca per aggiungerlo</button>`:''}
<div class=wh>${vis.map((c,i)=>cl(c,i)).join('')}${m?`<button class=cl style="grid-area:${POS[15]}" data-x="new:exp" aria-label="Altre categorie"><span class="bub more">${svg(NI.more)}</span><small>${pc(hid)}</small></button>`:''}
<div class=rw><button class=ring data-x=pie aria-label="Dettaglio del periodo">${ring(st.bc,tot)}<span class="hole gl">${tot>0?`<small>Uscite</small><b>${eur(tot)}</b>`:'<em>Nessuna spesa in questo periodo</em>'}</span></button></div></div>
<div class=bar><button class="disc out" data-x="new:exp" aria-label="Nuova uscita">${svg(NI.minus,'currentColor',2.4)}</button><div class="saldo gl"><small>Saldo</small><b class="${st.sal<0?'neg':'pos'}">${sg(st.sal)}</b></div><button class="disc in" data-x="new:inc" aria-label="Nuova entrata">${svg(NI.plus,'currentColor',2.4)}</button></div></div>`}

/* ---------- Riga movimento (Elenco e dettaglio conto) ---------- */
function rowT(t,a,nd){const tp=t.type=='top',c=tp?TOPC:catOf(t),d=a?delta(t,a):(t.type=='inc'?t.a:-t.a),tr=tp&&!a;
return `<div class=r data-x="edit:${t.id}"><span class=bub style="${bst(c.c)}">${tp?svg(NI.top,ink(TOPC.c),1.9):ico(c)}</span><div class=rt><span>${esc(t.note||c.n)}</span><small>${nd?'':dmy(t.date)+' · '}${ACC[t.acc]}${t.to?' → '+ACC[t.to]:''}${t.auto?' · automatico':''}</small></div><b class="amt ${tr?'':d<0?'neg':'pos'}">${tr?'↔ '+eur(t.a):sg(d)}</b></div>`}

/* ---------- Elenco ---------- */
function list(){const since=per(-(ui.flt-1)).s,L=S.tx.filter(t=>t.date>=since).reverse(),G=[];
L.forEach(t=>{const g=G[G.length-1];if(g&&g.d==t.date)g.t.push(t);else G.push({d:t.date,t:[t]})});
return `<header class=ph><h2>Movimenti</h2><p class=help>${L.length} ${L.length==1?'movimento':'movimenti'} · tocca una voce per modificarla</p></header>
<div class=pills>${[[1,'Periodo corrente'],[3,'3 mesi'],[6,'6 mesi'],[12,'12 mesi']].map(([k,l])=>`<button class="pill ${ui.flt==k?'on':''}" data-x="flt:${k}">${l}</button>`).join('')}</div>
${G.map(g=>`<h4 class=day>${dayLab(g.d)}</h4><div class="card lite">${g.t.map(t=>rowT(t,null,1)).join('')}</div>`).join('')||'<div class="card lite empty">Nessun movimento. Tocca + o − nella Home per aggiungerne uno.</div>'}`}

/* ---------- Conti ---------- */
const AC={main:['#1fbf86',NI.bank,'Conto bancario'],sat:['#ff5a6e',NI.phone,'Si ricarica a inizio mese'],pv:['#45b4ff',NI.pig,'Salvadanaio'],pa:['#0fa3a3',NI.pig,'Salvadanaio']};
function conti(){if(ui.acc){const a=ui.acc,L=S.tx.filter(t=>t.acc==a||t.to==a).reverse(),b=bal(a),ac=AC[a]||AC.main;
return `<button class="back gl" data-x=back>${svg(NI.back)}Conti</button>
<div class="card hero"><div class=ah><span class="bub lg" style="${bst(ac[0])}">${svg(ac[1],ink(ac[0]))}</span><span>${ACC[a]}</span></div><div class="big ${b<0?'neg':''}">${eur(b)}</div><small class=mu>Saldo iniziale: ${eur(S.init[a]||0)}</small>
<div class=btns><button class=pill data-x="init:${a}">Modifica saldo iniziale</button><button class=pill data-x="setbal:${a}">Imposta saldo attuale</button></div>
<p class=help>“Imposta saldo attuale”: scrivi quanto hai oggi su questo conto e l'app corregge da sola il saldo iniziale.</p></div>
<h3>Movimenti</h3>${L.length?`<div class="card lite">${L.map(t=>rowT(t,a)).join('')}</div>`:'<div class="card lite empty">Nessun movimento.</div>'}`}
const ks=Object.keys(ACC),B={};ks.forEach(k=>B[k]=bal(k));const tot=ks.reduce((s,k)=>s+B[k],0),sv=Math.max(0,B.pv)+Math.max(0,B.pa);
return `<header class=ph><h2>Conti</h2></header>
<div class="card hero"><small class=mu>Totale su tutti i conti</small><div class="big ${tot<0?'neg':''}">${eur(tot)}</div></div>
<p class=help>Tocca un conto per vedere i suoi movimenti. I salvadanai si riempiono con gli accantonamenti da Satispay; per spendere da un salvadanaio, sceglilo come conto quando inserisci la spesa.</p>
${ks.map(k=>{const ac=AC[k]||AC.main,pig=k=='pv'||k=='pa',q=sv>0?Math.max(0,B[k])/sv*100:0;
return `<div class="card acc" data-x="acc:${k}"><span class="bub lg" style="${bst(ac[0])}">${svg(ac[1],ink(ac[0]))}</span><div class=rt><span>${ACC[k]}</span><small>${ac[2]}</small></div><b class="${B[k]<0?'neg':''}">${eur(B[k])}</b>${pig?`<div class=prog><span><i style="width:${q.toFixed(1)}%;background:linear-gradient(90deg,${ac[0]}88,${ac[0]})"></i></span><small>${Math.round(q)}% dei risparmi nei salvadanai</small></div>`:''}</div>`}).join('')}`}

/* ---------- Abbonamenti e ricorrenze ---------- */
function recRow(r){const c=S.cats.find(x=>x.id==r.cat)||{e:'🔁'};
return `<div class="card lite rc ${r.off?'dim':''}" data-x="rec:${r.id}"><span class=bub style="${bst(c.c)}">${ico(c)}</span><div class=rt><span>${esc(r.n)}</span><small>${ACC[r.acc]}${r.to?' → '+ACC[r.to]:''}${r.via?' · PayPal':''} · ${r.f=='b'?'ogni 2 settimane dal '+dmy(r.from):r.f=='m'?'ogni mese il '+r.d:'ogni '+DW[r.d]}${r.off?' · in pausa':''}</small></div><b class=amt>${eur(r.a)}</b><button class="sw ${r.off?'':'on'}" data-x="tog:${r.id}" aria-label="${r.off?'Attiva':'Metti in pausa'}"><i></i></button></div>`}
function rec(){const f=ui.rf,L=S.rec.filter(r=>f=='all'||(f=='pp'?r.via:r.acc==f));
const mo=L.filter(r=>!r.off).reduce((s,r)=>s+(r.f=='m'?r.a:r.f=='w'?r.a*52/12:r.a*26/12),0);
return `<header class=ph><h2>Abbonamenti</h2><p class=help>Abbonamenti e ricorrenze si registrano da soli, alla data giusta, ogni volta che apri l'app. Ogni voce esce dal conto scelto; "PayPal" è solo un'etichetta per filtrare.</p></header>
<div class=pills>${[['all','Tutti'],['main','Principale'],['sat','Satispay'],['pp','PayPal']].map(([k,l])=>`<button data-x="rf:${k}" class="pill ${f==k?'on':''}">${l}</button>`).join('')}</div>
${L.length?`<div class="card sum"><small>Circa al mese<br>(solo voci attive)</small><b>${eur(mo)}</b></div>`:''}
${L.map(recRow).join('')||'<div class="card lite empty">Nessuna voce.</div>'}
<button class=cta data-x="rec:new">+ Nuova ricorrenza</button>`}

/* ---------- Altro ---------- */
function tg(p,on,label,help){return `<label class=tgr><span>${label}${help?`<small>${help}</small>`:''}</span><span class=tg><input type=checkbox data-p=${p} ${on?'checked':''}><i></i></span></label>`}
function catEd(k,t){return `<details class="card cat" data-k=${k} ${ui.op[k]?'open':''}><summary>${t}<span class=cnt>${S[k].length}</span>${svg(NI.chev)}</summary>${S[k].map((c,i)=>`<div class=ce><input class=emo data-p="${k}.${i}.e" value="${esc(c.e)}" aria-label="Emoji"><input data-p="${k}.${i}.n" value="${esc(c.n)}" aria-label="Nome"><input type=color data-p="${k}.${i}.c" value="${c.c||'#90a4ae'}" aria-label="Colore"><button class=ic data-x="catup:${k}:${i}" aria-label="Sposta su">▲</button><button class="ic dng" data-x="catdel:${k}:${i}" aria-label="Elimina">${svg(NI.trash)}</button></div>`).join('')}<button class=add data-x="catadd:${k}">+ Aggiungi categoria</button></details>`}
function altro(){return `<header class=ph><h2>Altro</h2></header>
<h3>Mese e ricarica</h3><div class="card set">
<label class=fld><span>Giorno di inizio del mese<small>Il "mese" dell'app parte da questo giorno (1-28). Con 15 va dal 15 al 14 del mese dopo.</small></span><input type=number min=1 max=28 inputmode=numeric data-p=sd data-num value=${S.sd}></label>
<label class=fld><span>Ricarica Satispay fino a (€)<small>A inizio mese Satispay viene ricaricata dal conto principale fino a questo importo.</small></span><input type=number inputmode=decimal data-p=target data-num value=${S.target}></label>
${tg('carry',S.carry,'Riporta il saldo dal periodo precedente','Se attivo, il Saldo in Home include anche i mesi passati, non solo il periodo mostrato.')}</div>
<h3>Aspetto</h3><div class="card set">${tg('dark',S.dark,'Tema scuro')}</div>
<h3>Categorie</h3>${catEd('cats','Categorie di spesa')}${catEd('inc','Categorie di entrata')}
<p class=help>Tocca l'emoji per cambiarla, il pallino per il colore, ▲ per spostare la categoria più in alto. In Home c'è posto per 16 categorie: dalla 16ª in poi finiscono nel tasto "…".</p>
<h3>Backup</h3><div class="card bk"><button data-x=exp>Esporta JSON (backup completo)</button><button data-x=csv>Esporta CSV</button><button data-x=imp>Importa JSON</button><button class=dng data-x=reset>Cancella tutti i dati</button></div>
<p class=help>Fai un backup JSON ogni tanto: è l'unico modo per ritrovare i dati se cambi telefono o cancelli Safari.</p>`}

/* ---------- Pannelli a comparsa ---------- */
// Apre il pannello; se era già aperto (es. cambio Uscita/Entrata) non rifà l'animazione
function openSh(html){const sh=$('#sh'),was=!sh.hidden;sh.innerHTML=html;sh.classList.toggle('re',was);sh.hidden=false;centerSel()}
// Porta al centro la categoria/conto selezionati nelle file scorrevoli
function centerSel(){document.querySelectorAll('#sh .chips .on').forEach(b=>{const p=b.parentNode;p.scrollLeft=b.offsetLeft-p.clientWidth/2+b.offsetWidth/2})}
const chips=(f,items,sel)=>`<input type=hidden id=${f} value="${esc(sel)}"><div class=chips>${items.map(([k,l])=>`<button class="pill ${k==sel?'on':''}" data-x="pick:${k}" data-f=${f}>${l}</button>`).join('')}</div>`;
const catChips=(f,cs,sel)=>`<input type=hidden id=${f} value="${esc(sel)}"><div class="chips cats">${cs.map(c=>`<button class="cp ${c.id==sel?'on':''}" data-x="pick:${esc(c.id)}" data-f=${f}><span class=bub style="${bst(c.c)}">${ico(c)}</span><small>${esc(c.n)}</small></button>`).join('')}</div>`;
function sheet(o){ui.sh=o;const ex=o.type!='inc',cs=ex?S.cats:S.inc,cat=cs.some(c=>c.id==o.cat)?o.cat:((cs[0]||{}).id||''),acc=ACC[o.acc]?o.acc:'main';
openSh(`<div class=box><div class=grab></div>
<div class="seg ${ex?'x':'i'}"><button data-x="stype:exp" class="${ex?'on':''}">Uscita</button><button data-x="stype:inc" class="${!ex?'on':''}">Entrata</button></div>
<label class="money ${ex?'out':'in'}"><span>${ex?'−':'+'}</span><input id=fa inputmode=decimal placeholder="0,00" autocomplete=off value="${o.a==null?'':esc(String(o.a).replace('.',','))}"><span>€</span></label>
<div class=fl>Categoria</div>${catChips('fc',cs,cat)}
<div class=fl>Conto</div>${chips('fk',Object.keys(ACC).map(k=>[k,SHA[k]]),acc)}
<div class=two><label class=lb>Data<input id=fd type=date value="${o.date||ymd(new Date())}"></label><label class=lb>Nota<input id=fn placeholder="Facoltativa" value="${esc(o.note)}"></label></div>
<div class=row>${o.id?'<button class=dng data-x=del>Elimina</button>':''}<button data-x=close>Annulla</button><button class=pri data-x=save>Salva</button></div></div>`);
if(!o.id)setTimeout(()=>$('#fa').focus(),50)}
const gather=()=>({id:ui.sh.id,type:ui.sh.type,a:$('#fa').value,cat:$('#fc').value,acc:$('#fk').value,date:$('#fd').value,note:$('#fn').value});
function recSheet(id){const r=S.rec.find(x=>x.id==id)||{f:'m',d:15,acc:'main',cat:'altro',a:''};ui.sh={rec:r.id||'new'};
const ak=r.acc=='sat'?'sat':'main',cat=S.cats.some(c=>c.id==r.cat)?r.cat:((S.cats[0]||{}).id||''),to=r.to=='pv'||r.to=='pa'?r.to:'';
openSh(`<div class=box data-f=${r.f}><div class=grab></div><h3 class=st>${r.id?'Modifica ricorrenza':'Nuova ricorrenza'}</h3>
<label class=lb>Nome<input id=rn value="${esc(r.n)}" placeholder="Es. Netflix"></label>
<label class="money out sm"><span>−</span><input id=ra inputmode=decimal placeholder="0,00" autocomplete=off value="${r.a===''||r.a==null?'':esc(String(r.a).replace('.',','))}"><span>€</span></label>
<div class=fl>Esce da</div>${chips('rk',[['main',ACC.main],['sat',ACC.sat]],ak)}
<div class=fl>Categoria</div>${catChips('rc',S.cats,cat)}
<div class=fl>Frequenza</div>${chips('rf2',[['m','Ogni mese'],['w','Ogni settimana'],['b','Ogni 2 settimane']],r.f)}
<label class="lb fq m">Giorno del mese (1-28)<input id=rd type=number min=1 max=28 inputmode=numeric value="${r.f=='m'?r.d:15}"></label>
<label class="lb fq w">Giorno della settimana<select id=rw>${['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'].map((n,i)=>`<option value=${i} ${r.f=='w'&&r.d==i?'selected':''}>${n}</option>`).join('')}</select></label>
<label class="lb fq b">Primo giorno<input id=rs type=date value="${r.from||ymd(new Date())}"></label>
<div class=fl>Accantona in un salvadanaio</div>${chips('rt',[['','No'],['pv','Viaggi'],['pa','Assicurazione auto']],to)}
<p class=help>Con un salvadanaio, l'importo esce dal conto e finisce lì (conta comunque come spesa).</p>
<label class=tgr><span>Si paga con PayPal<small>Solo un'etichetta per il filtro: l'importo scende comunque dal conto scelto.</small></span><span class=tg><input id=rp type=checkbox ${r.via?'checked':''}><i></i></span></label>
<div class=row>${r.id?'<button class=dng data-x=rdel>Elimina</button>':''}<button data-x=close>Annulla</button><button class=pri data-x=rsave>Salva</button></div></div>`)}

/* ---------- Barra in basso e sfondo (creati qui, così index.html non cambia) ---------- */
const NAV=[['home','Home',NI.home],['list','Elenco',NI.list],['conti','Conti',NI.wallet],['rec','Abbonamenti',NI.rep],['altro','Altro',NI.gear]];
function navInit(){let n=$('nav');if(!n){n=document.createElement('nav');document.body.appendChild(n)}
n.innerHTML=NAV.map(([t,l,p])=>`<button data-x="tab:${t}" data-t="${t}" aria-label="${l}">${svg(p)}<span>${l}</span></button>`).join('');
if(!$('.bgfx')){const b=document.createElement('div');b.className='bgfx';b.setAttribute('aria-hidden','true');b.innerHTML='<i></i><i></i><i></i>';document.body.prepend(b)}}

let lastV='';
function render(){mig();document.body.className=(S.dark?'dark ':'')+(ui.tab=='home'?'hm':'');
const ap=$('#app'),k=ui.tab+'|'+(ui.acc||'');ap.innerHTML={home,list,conti,rec,altro}[ui.tab]();
if(k!=lastV){ap.classList.remove('in');void ap.offsetWidth;ap.classList.add('in');window.scrollTo(0,0);lastV=k}
document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t==ui.tab));
const tc=document.querySelector('meta[name="theme-color"]');if(tc)tc.setAttribute('content',S.dark?'#050a08':'#e7f0ec')}
const close=()=>{$('#sh').hidden=true;ui.sh=null};
const dl=(n,t,m)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m}));a.download=n;a.click()};
document.addEventListener('click',e=>{const el=e.target.closest('[data-x]');if(!el){if(e.target.id=='sh')close();return}
const[a,g]=[el.dataset.x.split(':')[0],el.dataset.x.split(':').slice(1).join(':')];
if(a=='tab'){ui.tab=g;ui.acc=null;render()}else if(a=='view'){ui.view=g;render()}else if(a=='off'){ui.off+=+g;render()}
else if(a=='cat')sheet({type:'exp',cat:g,acc:ui.view=='sat'?'sat':'main'});
else if(a=='new')sheet({type:g,cat:g=='inc'?'stip':'altro',acc:ui.view=='sat'?'sat':'main'});
else if(a=='pick'){$('#'+el.dataset.f).value=g;el.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b==el));if(el.dataset.f=='rf2')el.closest('.box').dataset.f=g}
else if(a=='flt'){ui.flt=+g;render()}
else if(a=='pie'){const p=per(ui.off),st=stats(ui.view,p),L=S.cats.filter(c=>st.bc[c.id]).sort((x,y)=>st.bc[y.id]-st.bc[x.id]);
openSh(`<div class=box><div class=grab></div><h3 class=st>${lab(p)}</h3><div class=ctr><div><small>Entrate</small><b class=pos>${eur(st.i)}</b></div><div><small>Uscite</small><b class=neg>${eur(st.e)}</b></div><div><small>Differenza</small><b class="${st.i-st.e<0?'neg':''}">${sg(st.i-st.e)}</b></div></div>${L.length?`<div class="card lite">${L.map(c=>{const v=st.bc[c.id];return `<div class=r><span class=bub style="${bst(c.c)}">${ico(c)}</span><div class=rt><span>${esc(c.n)}</span><span class=bar2><i style="width:${(v/st.e*100).toFixed(1)}%;background:${hex(c.c)}"></i></span></div><b class=amt>${eur(v)}<small>${Math.round(v/st.e*100)}%</small></b></div>`}).join('')}</div>`:'<p class=help>Nessuna spesa in questo periodo.</p>'}<button data-x=close>Chiudi</button></div>`)}
else if(a=='sal')sheet({type:'inc',cat:'stip',acc:'main'});
else if(a=='edit'){const t=S.tx.find(x=>x.id==g);if(t.type=='top'){if(confirm('Eliminare questa ricarica? Verrà ricalcolata solo se la cancelli e cambi la data.')){S.tx=S.tx.filter(x=>x!=t);save();render()}}else sheet({...t})}
else if(a=='stype')sheet({...gather(),type:g,cat:undefined,acc:$('#fk').value});
else if(a=='save'){const o=gather(),n=parseFloat(String(o.a).replace(',','.'));if(!(n>0)||!o.date)return alert('Inserisci un importo e una data.');const old=S.tx.find(x=>x.id==o.id),t={id:o.id||'m'+Date.now(),date:o.date,type:o.type,acc:o.acc,cat:o.cat,a:Math.round(n*100)/100,note:o.note};if(old&&old.to&&o.type=='exp'&&old.acc==o.acc)t.to=old.to;S.tx=S.tx.filter(x=>x.id!=t.id).concat(t).sort((x,y)=>x.date<y.date?-1:1);save();close();render()}
else if(a=='del'){if(confirm('Eliminare il movimento?')){S.tx=S.tx.filter(x=>x.id!=ui.sh.id);save();close();render()}}
else if(a=='close')close();
else if(a=='acc'){ui.acc=g;render()}else if(a=='back'){ui.acc=null;render()}
else if(a=='setbal'){const v=prompt('Saldo attuale di '+ACC[g]+' (€):',bal(g).toFixed(2).replace('.',','));const n=v===null?NaN:parseFloat(v.replace(',','.'));if(!isNaN(n)){S.init[g]=Math.round(((S.init[g]||0)+n-bal(g))*100)/100;save();render()}}
else if(a=='init'){const v=prompt('Saldo iniziale di '+ACC[g]+' (€):',S.init[g]||0);if(v!==null&&!isNaN(parseFloat(v.replace(',','.')))){S.init[g]=parseFloat(v.replace(',','.'));save();render()}}
else if(a=='tog'){const r=S.rec.find(x=>x.id==g);r.off=r.off?undefined:true;if(!r.off)r.last=ymd(new Date());save();render()}
else if(a=='rf'){ui.rf=g;render()}else if(a=='rec')recSheet(g);
else if(a=='rsave'){const n=parseFloat($('#ra').value.replace(',','.')),f=$('#rf2').value;if(!$('#rn').value||!(n>0))return alert('Inserisci nome e importo.');const old=S.rec.find(x=>x.id==ui.sh.rec),r={id:old?old.id:'u'+Date.now(),n:$('#rn').value,a:n,acc:$('#rk').value,cat:$('#rc').value,f,d:f=='m'?Math.min(28,Math.max(1,+$('#rd').value||15)):+$('#rw').value,to:$('#rt').value||undefined,via:$('#rp').checked?'pp':undefined,from:f=='b'?$('#rs').value:old?old.from:ymd(new Date()),last:old?old.last:undefined,off:old?old.off:undefined};S.rec=S.rec.filter(x=>x!=old).concat(r);save();close();gen();render()}
else if(a=='rdel'){if(confirm('Eliminare la ricorrenza? I movimenti già registrati restano.')){S.rec=S.rec.filter(x=>x.id!=ui.sh.rec);save();close();render()}}
else if(a=='catadd'){S[g].push({id:'c'+Date.now(),n:'Nuova',e:'🏷️',c:'#90a4ae'});save();render();document.querySelector('details:last-of-type')}
else if(a=='catup'){const[k,s]=g.split(':'),j=+s;if(j>0){[S[k][j-1],S[k][j]]=[S[k][j],S[k][j-1]];save();render()}}
else if(a=='catdel'){const[k,i]=g.split(':');if(confirm('Eliminare la categoria? I movimenti già registrati restano ma senza icona.')){S[k].splice(+i,1);save();render()}}
else if(a=='exp')dl('spese-backup-'+ymd(new Date())+'.json',JSON.stringify(S),'application/json');
else if(a=='csv')dl('spese-'+ymd(new Date())+'.csv','Data;Tipo;Conto;Verso;Categoria;Importo;Nota\n'+S.tx.map(t=>[t.date,t.type,ACC[t.acc],t.to?ACC[t.to]:'',catOf(t).n,String(t.a).replace('.',','),'"'+(t.note||'').replace(/"/g,'""')+'"'].join(';')).join('\n'),'text/csv');
else if(a=='imp')$('#imp').click();
else if(a=='reset'&&confirm('Cancellare TUTTI i dati? Fai prima un backup.')){S=def();save();gen();render()}});
document.addEventListener('change',e=>{const el=e.target;if(el.id=='imp'){const f=el.files[0];if(!f)return;f.text().then(x=>{try{const s=JSON.parse(x);if(!s.tx)throw 0;S=s;save();gen();render()}catch(err){alert('File non valido.')}});return}
const p=el.dataset.p;if(!p)return;let v=el.type=='checkbox'?el.checked:el.dataset.num!==undefined?+el.value:el.value;
if(p=='@flt'){ui.flt=v;render();return}
if(p=='@view'){ui.view=v;render();return}
if(p=='sd'){v=Math.min(28,Math.max(1,v||15))}
const k=p.split('.');let o=S;k.slice(0,-1).forEach(x=>o=o[x]);o[k[k.length-1]]=v;if(k[k.length-1]=='e')o.em=true;save();if(p=='sd'||p=='carry'||p=='dark'||p=='target')render()});
// Ricorda quali liste di categorie sono aperte in "Altro"
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.k)ui.op[d.dataset.k]=d.open},true);
let sx=0;document.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
document.addEventListener('touchend',e=>{if(ui.tab!='home'||!$('#sh').hidden)return;const d=e.changedTouches[0].clientX-sx;if(Math.abs(d)>70){const o=ui.off+(d<0?1:-1);if(o>=-12&&o<=1){ui.off=o;render()}}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
navInit();gen();render();
