/* LogoDemocracy · El rey sin reino (pages/viaje.html): interfaz del juego. Los problemas, el motor y la lectura están en archivos aparte,
   idénticos a los del servidor (logodemocracy-api/src/services/rf/viaje). Nada de esto usa IA. */
(function () {
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const {P,CAPS,revisar}=Viaje,M=Motor,L=Lectura,N=M.NOMBRES,DIA=864e5,ESPERA=14,CLAVE='ld_ulises_v1',ARTE='/assets/images/viaje/',API='/api/reyfilosofo/aprendizaje/viaje';
/* ——— Escena: 895 × 1120 unidades, como las ilustraciones ——— */
const VISTAS=[['nave',344,[[.314,.854,15],[.571,.367,12]]],['luna',559,[[.5,.5,34]]],['ojo',525,[[.512,.498,40]]],['loto',434,[]],['itaca',551,[[.351,.004,20]]]];
['fondo-luz','astro-luz','rey',...VISTAS.map(v=>v[0])].forEach(f=>{new Image().src=`${ARTE}${f}.webp`});
const AV=[[612,84,'Mensaje nuevo'],[690,142,'Solo por hoy'],[596,214,'Te mencionaron'],[716,276,'Mira esto'],[604,404,'¿Sigues ahí?'],[640,470,'Última oportunidad'],[590,556,'Tienes 112 avisos'],[616,716,'Recomendado para ti']];
const im=(f,w=895,h=1120)=>`<image href="${ARTE}${f}.webp" width="${w}" height="${h}"/>`;
$('#esc').innerHTML=`<svg preserveAspectRatio="xMidYMid slice" role="img" aria-label="Una persona con traje y casco, fuera de su nave, mira el espacio. Abajo, un planeta al amanecer y una reparación a medias.">
<defs><radialGradient id="br"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffb08f"/><stop offset=".55" stop-color="#ff6b3d" stop-opacity=".55"/><stop offset="1" stop-color="#ff6b3d" stop-opacity="0"/></radialGradient><radialGradient id="bl"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#cbb8ff" stop-opacity="0"/></radialGradient><pattern id="ln" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 1h8" stroke="#15161b" stroke-width="2" opacity=".42"/></pattern></defs>
${im('fondo')}<g class="luz">${im('fondo-luz')}</g><g id="itaca" opacity="0"><circle cx="742" cy="196" r="34" fill="url(#bl)"/></g><circle id="antena" cx="733" cy="672" r="40" fill="url(#bl)" opacity="0"/>
<g id="visita"><g id="obj"></g></g><g id="avisos">${AV.map(a=>`<g class="aviso"><rect height="50"/><text x="18" y="34">${a[2]}</text></g>`).join('')}</g>
<g id="rey"><svg x="588" y="92" width="276" height="346" viewBox="0 0 500 626"><rect width="500" height="626" fill="#15161b"/><g id="cara">${im('rey',500,626)}</g><rect width="500" height="626" fill="url(#ln)"/><rect id="barrido" width="500" height="46" fill="#cbb8ff" opacity=".13"/></svg><rect x="588" y="92" width="276" height="346" fill="none" stroke="#cbb8ff" stroke-width="5"/></g>
<g class="resp">${im('astro')}<g class="luz">${im('astro-luz')}</g></g></svg>`;
const ajusta=()=>$$('.aviso').forEach((g,i)=>{const w=g.querySelector('text').getComputedTextLength()+36;g.querySelector('rect').setAttribute('width',w);g.setAttribute('transform',`translate(${Math.min(AV[i][0],882-w)} ${AV[i][1]})`)});
ajusta();document.fonts&&document.fonts.ready.then(ajusta);
/* Encuadre: qué parte de la ilustración se ve según el alto disponible. */
const ALTO={'':72,trabajo:158,hoja:330,lectura:72};
function encuadre(){const e=$('#esc'),w=e.clientWidth,h=e.clientHeight;if(!w||!h)return;const k=h/w;let W=895,H=895*k,X=0;if(H>1120){H=1120;W=1120/k;X=(895-W)*.55}
 const y=Math.max(0,Math.min(1120-H,ALTO[$('#todo').className.slice(3)]??72));$('#esc>svg').setAttribute('viewBox',`${X.toFixed(1)} ${y.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}`)}
new ResizeObserver(encuadre).observe($('#esc'));
const luz=v=>$('#todo').style.setProperty('--l',v),avisos=n=>$$('.aviso').forEach((a,i)=>a.style.opacity=i<n?1:0),itaca=v=>$('#itaca').style.opacity=v;
/* Mientras más avanza la persona, más nítida llega la transmisión. */
const rey=v=>{$('#rey').setAttribute('class',v?'on':'');const c=S?S.caps.filter(k=>hechos(k).every(Boolean)).length:0;$('#cara').style.filter=`blur(${[9,6,4,2,1,0][c]}px)`;$('#antena').style.opacity=c/5};
let vista=null;
/* estado «aquí»: se acerca un poco con cada problema, sin tocar nunca el casco */
function visita(c,estado){const v=$('#visita');if(vista!==c){vista=c;const V=c==null?null:VISTAS[c];
  $('#obj').innerHTML=V?`<g transform="translate(-280 ${-V[1]/2})">${im(V[0],560,V[1])}${V[2].map((l,i)=>`<circle class="late" cx="${560*l[0]}" cy="${V[1]*l[1]}" r="${l[2]}" fill="url(#${c===4?'bl':'br'})" style="animation-delay:-${i*.8}s"/>`).join('')}${c===1?'<g fill="none" stroke="#ff6b3d" stroke-width="5"><circle class="onda" cx="280" cy="280" r="300"/><circle class="onda" cx="280" cy="280" r="300" style="animation-delay:-2s"/></g>':''}</g>`:'';
  v.style.transition='none';v.style.transform='translate(960px,120px) scale(.12)';v.style.opacity=0;v.getBoundingClientRect();v.style.transition=''}
 if(c==null)return;const k=hechos(c).filter(Boolean).length,e=(c===4?.50:.43)+k*.026;v.style.transform=estado==='lejos'?'translate(980px,90px) scale(.1)':`translate(${738-k*2}px,${290+k*3}px) scale(${e})`;v.style.opacity=estado==='aqui'?1:0}
/* ——— Guardado en este navegador ——— */
let S=null;
const guarda=()=>{try{localStorage.setItem(CLAVE,JSON.stringify(S))}catch(e){}};
const lee=()=>{try{const s=JSON.parse(localStorage.getItem(CLAVE));return s&&s.v===1&&s.est?s:null}catch(e){return null}};
/* Minutos seguidos de juego: una pausa de más de 20 minutos empieza otra sesión. */
function pulso(){const t=Date.now();if(!S.ult||t-S.ult>20*6e4){S.ses=t;S.sesiones=(S.sesiones||0)+1}S.ult=t;return (t-S.ses)/6e4}
const hechos=c=>P.filter(p=>p.c===c).map(p=>S.est.hechos.some(h=>h.id===p.id)?'h':S.est.saltos.some(h=>h.id===p.id)?'s':'');
const van=()=>S.est.hechos.length+S.est.saltos.length;
function ambiente(c){const k=hechos(c).filter(Boolean).length;luz(Math.min(1,.2+.05*c+k*.15));avisos(Math.max(0,5-c-k));}
/* ——— Pantallas ——— */
const clase=c=>{$('#todo').className='vj '+(c||'');encuadre()};
function pinta(h,c){clase(c);const p=$('#pan');p.innerHTML=h;scrollTo(0,c?$('#todo').offsetTop:0);p.focus({preventScroll:true})}
const al=(s,f)=>{const b=$(s);if(b)b.onclick=f};
const dice=t=>`<p class="quien">El Rey Filósofo, por transmisión</p><p class="narra">${t}</p>`;
const paso=(h,b,f,c)=>{pinta(h+`<button class="sigue" id="ok">${b}</button>`,c);al('#ok',f)};
const barra=(c,act)=>`<div class="barra"><span><b>${CAPS[c].t}</b>, capítulo ${c+1} de 5</span><span class="pasos" role="img" aria-label="${hechos(c).filter(Boolean).length} de 5 problemas">${hechos(c).map((x,i)=>`<i class="${i+1===act?'a':x}"></i>`).join('')}</span><button id="bit">Bitácora</button></div>`;
const fecha=t=>new Date(t).toLocaleDateString('es',{day:'numeric',month:'long'});

function portada(){rey(false);visita(null);itaca(0);luz(.1);avisos(8);
 paso(`<h1>El rey sin reino</h1><p class="narra">Una nave en silencio. Una reparación a medias. Alguien que dejó de mirar.</p><p class="nota">Son 5 capítulos de unos 10 minutos. Juégalos hoy o de a poco: tu viaje se guarda solo. Lo que respondas le sirve al Rey Filósofo para conocer cómo aprendes, y lo puedes borrar cuando quieras.</p>`,'Empezar',quien)}
function quien(){pinta(`<h2>¿Quién comanda la nave Ulises?</h2><label>Tu nombre, si quieres<input id="nom" maxlength="24" autocomplete="off" enterkeyhint="done"></label><button class="sigue" id="ok">Salir a reparar</button>`);
 al('#ok',()=>{S={v:1,viaje:1,nombre:$('#nom').value.trim(),est:M.crear(4),caps:[],act:null,inicio:Date.now()};pulso();guarda();prologo()})}
function prologo(){luz(.16);avisos(2);
 paso('<p class="narra">Once días de vuelo rumbo a Ítaca. La radio lleva demasiado tiempo en silencio, así que saliste a reparar la antena.</p>','Seguir trabajando',()=>{avisos(8);
  paso('<p class="narra">Aparece un aviso en tu visor. Y otro. Los contestas todos sin soltar la herramienta. No recuerdas cuándo fue la última vez que miraste lo que tienes enfrente.</p>','Atender la radio',()=>{avisos(0);rey(true);
   paso(dice((S.nombre?esc(S.nombre)+'. ':'')+'Por fin. Te llamé cuarenta veces.'),'¿No estaba rota la antena?',()=>paso(dice('La antena funciona. Lo que falló fue tu atención. La entregaste de a poco: un aviso, después otro. Nos pasa a todos.'),'¿Y cómo se recupera?',()=>
    paso(dice('Mirando bien una cosa a la vez. Te esperan cinco encuentros antes de casa.')+'<p class="narra">Mientras decides, voy a observar cómo examinas lo que otros dan por hecho. Es para conocerte. No es una nota.</p>','Empezar el viaje',sigue)))})})}
/* Decide qué toca ahora. */
function sigue(){if(S.fin)return cerrado();const p=S.act?P.find(x=>x.id===S.act.id):M.elegir(S.est,P);if(!p)return final();
 if(!S.caps.includes(p.c))return entrada(p.c);problema(p)}
function entrada(c){const C=CAPS[c];ambiente(c);itaca(c===4?0:.15*c);rey(false);visita(c,'aqui');
 paso(`<h2>${c+1}. ${C.t}</h2><p class="narra">${C.intro[0]}</p>${`<p class="quien">El Rey Filósofo</p><p class="narra">${C.intro[1]}</p>`}`,'Empezar este capítulo',()=>{S.caps.push(c);guarda();sigue()})}
/* ——— Un problema ——— */
function problema(p){if(!S.act){S.act={id:p.id,r:null,int:0,pis:0,ap:null,pri:null,msg:null,t0:Date.now(),gas:[]};guarda()}
 const A=S.act;if(A.r==null)A.r=p.tipo==='uno'?-1:p.tipo==='ordena'?[]:p.tipo==='separa'?p.o.map(()=>-1):p.o.map(()=>0);
 rey(false);itaca(p.c===4?0:.15*p.c);visita(p.c,'aqui');ambiente(p.c);
 const op=(i,x='')=>`<button data-i="${i}" aria-pressed="${p.tipo==='uno'?A.r===i:!!A.r[i]}"${A.gas.includes(i)?' disabled':''}>${p.o[i]}${x}</button>`;let cu='';
 if(p.tipo==='uno')cu=`<div class="lista" id="op">${p.o.map((_,i)=>op(i)).join('')}</div>`;
 if(p.tipo==='elige')cu=`<div class="lista" id="op">${p.o.map((_,i)=>op(i)).join('')}</div>`;
 if(p.tipo==='grupos')cu=p.g.map(g=>`<div class="lista"><h3 class="o">${g[0]}</h3><div class="tres" data-op>${p.o.slice(g[1],g[2]).map((_,k)=>op(g[1]+k)).join('')}</div></div>`).join('');
 if(p.tipo==='separa')cu=`<div class="lista" id="sp">${p.o.map((t,i)=>`<div class="sep" role="group" aria-label="${t}"><span>${t}</span><div class="dos"><button data-i="${i}" data-v="1" aria-pressed="${A.r[i]===1}">Lo sé</button><button data-i="${i}" data-v="0" aria-pressed="${A.r[i]===0}">Lo supongo</button></div></div>`).join('')}</div>`;
 if(p.tipo==='ordena')cu=`<div class="lista" id="or">${p.o.map((t,i)=>`<button class="ord" data-i="${i}" aria-pressed="${A.r.includes(i)}"><span>${t}</span><em>${A.r.includes(i)?A.r.indexOf(i)+1:''}</em></button>`).join('')}</div><p class="nota">Toca otra vez una acción para sacarla del orden.</p>`;
 pinta(`${barra(p.c,p.n)}<div><p class="nota">Nivel ${p.n}, ${N[p.n].toLowerCase()}</p><h2>${p.t}</h2></div><p>${p.e}</p>${p.cita?`<div class="cita"><span>«${p.cita[0]}».</span><span>y por eso</span><span>«${p.cita[1]}».</span></div>`:''}${p.hip?`<div class="hip"><div>${p.hip[0]}</div><div>${p.hip[1]}</div></div>`:''}${p.datos?`<ul class="datos">${p.datos.map(d=>`<li>${d}</li>`).join('')}</ul>`:''}${p.r?`<ul class="datos">${p.r.map((c,i)=>`<li class="${A.msg&&A.msg.rotas.includes(i)?'mal':''}">${c[0]}</li>`).join('')}</ul>`:''}<h3>${p.q}</h3>${cu}
 <div id="av" aria-live="polite" class="lista">${A.msg?`<div class="caja mal"><b>Todavía no.</b>${A.msg.dice?`<p>${A.msg.dice}</p>`:p.r?`<p>${A.msg.rotas.length===1?'Hay una condición que no se cumple.':`Hay ${A.msg.rotas.length} condiciones que no se cumplen.`}</p>`:''}</div>`:''}${p.h.slice(0,A.pis).map(h=>`<div class="caja"><p class="quien">Atenea, tu nave</p><p>${h}</p></div>`).join('')}</div>
 ${A.int?'':`<h3>¿Cuánto confías en tu respuesta?</h3><div class="tres" id="ap">${M.APUESTAS.map((a,i)=>`<button aria-pressed="${A.ap===i}">${a.t}</button>`).join('')}</div>`}
 <button class="sigue" id="ya">Decidir</button><div class="dos">${A.pis<2?`<button id="pi">${A.pis?'Otra pista':'Pedir una pista'}</button>`:''}${A.int?'<button id="sal">Ver la salida</button>':'<button id="pas">Pasar este</button>'}</div>`,'trabajo');
 const listo=()=>{const r=A.r,c=p.tipo==='uno'?r>=0:p.tipo==='separa'?r.every(v=>v>=0):p.tipo==='ordena'?r.length===p.o.length:p.tipo==='elige'?r.filter(Boolean).length===p.k:r.filter(Boolean).length===3;$('#ya').disabled=!(c&&(A.int||A.ap!=null))};
 const marca=()=>{$$('#op button,[data-op] button').forEach(b=>b.setAttribute('aria-pressed',p.tipo==='uno'?A.r===+b.dataset.i:!!A.r[b.dataset.i]));guarda();listo()};
 $$('#op button,[data-op] button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(p.tipo==='uno')A.r=i;else if(p.tipo==='grupos'){const g=p.g.find(g=>i>=g[1]&&i<g[2]);for(let k=g[1];k<g[2];k++)A.r[k]=k===i?1:0}else if(A.r[i])A.r[i]=0;else if(A.r.filter(Boolean).length<p.k)A.r[i]=1;marca()});
 $$('#sp button').forEach(b=>b.onclick=()=>{A.r[+b.dataset.i]=+b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));guarda();listo()});
 $$('#or button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,k=A.r.indexOf(i);k<0?A.r.push(i):A.r.splice(k,1);$$('#or button').forEach(x=>{const q=A.r.indexOf(+x.dataset.i);x.setAttribute('aria-pressed',q>=0);x.querySelector('em').textContent=q<0?'':q+1});guarda();listo()});
 $$('#ap button').forEach((b,i)=>b.onclick=()=>{A.ap=i;$$('#ap button').forEach(x=>x.setAttribute('aria-pressed',x===b));guarda();listo()});
 const ver=()=>{const z=$$('#av .caja').pop();if(z)z.scrollIntoView({block:'center'})};
 al('#pi',()=>{A.pis++;guarda();problema(p);ver()});al('#bit',()=>bitacora());
 al('#sal',()=>resuelve(p,false));al('#pas',()=>{S.est=M.saltar(S.est,p);S.act=null;manda({tipo:'problema',id:p.id,salto:true});guarda();despues(p)});
 al('#ya',()=>{const v=revisar(p,A.r);A.int++;if(A.pri==null){A.pri=v.ok;A.pisPri=A.pis;A.cruda=Array.isArray(A.r)?A.r.slice():A.r}if(v.ok)return resuelve(p,true);A.msg={rotas:v.rotas,dice:v.dice};if(p.tipo==='uno'){A.gas.push(A.r);A.r=-1}guarda();problema(p);ver()});listo()}
const nombra=(p)=>p.tipo==='uno'?p.o[p.ok]:p.tipo==='separa'?'Lo sabes: '+p.o.filter((_,i)=>p.ok[i]).join('. ')+'.':solucion(p);
function solucion(p){const n=p.o.length;if(p.tipo==='ordena'){let s;(function f(a){if(s)return;if(a.length===n){if(revisar(p,a).ok)s=a;return}for(let i=0;i<n;i++)if(!a.includes(i))f(a.concat(i))})([]);return s.map((i,k)=>`${k+1}. ${p.o[i]}`).join('<br>')}
 for(let m=0;m<1<<n;m++){const r=p.o.map((_,i)=>m>>i&1),k=r.reduce((a,b)=>a+b);if(k===(p.k||3)&&(p.tipo!=='grupos'||p.g.every(g=>r.slice(g[1],g[2]).reduce((a,b)=>a+b)===1))&&revisar(p,r).ok)return p.o.filter((_,i)=>r[i]).join(' + ').replace(/: \d min/g,'')+'.'}}
function resuelve(p,ok){const A=S.act,min=pulso(),sola=A.pri&&!A.pisPri;
 S.est=M.registrar(S.est,{id:p.id,n:p.n,ok:!!A.pri,pri:A.cruda===undefined?null:A.cruda,pistas:A.pisPri||0,tot:A.pis,apuesta:A.ap==null?0:A.ap,okFinal:ok,intentos:A.int,seg:Math.round((Date.now()-A.t0)/1000),min:Math.round(min)});S.act=null;const u=S.est.hechos[S.est.hechos.length-1];
 manda({tipo:'problema',id:p.id,primera:u.pri,final:ok?A.r:null,pistas:u.pistas,pistasTot:u.tot,apuesta:u.apuesta,intentos:u.intentos,seg:u.seg,min:u.min});guarda();ambiente(p.c);
 const h=S.est.hechos[S.est.hechos.length-1],ap=M.APUESTAS[h.apuesta].t.replace(/^./,c=>c.toLowerCase());
 pinta(`${barra(p.c,0)}<div class="caja ${ok?'bien':''}"><h2>${ok?(sola?'Lo viste sin ayuda.':h.ok?'Con una pista, lo viste.':'Cambiaste de camino, y llegaste.'):'Esta era la salida.'}</h2>${ok?'':`<p><b>${nombra(p)}</b></p>`}<p>${p.w}</p></div><p class="nota">Dijiste «${ap}» y ${h.ok?'acertaste':'no era'} al primer intento. ${h.puntos>0?'+':''}${h.puntos} ${Math.abs(h.puntos)===1?'punto':'puntos'}.</p><button class="sigue" id="ok">Seguir</button>`,'trabajo');
 al('#ok',()=>despues(p));al('#bit',()=>bitacora())}
function despues(p){if(hechos(p.c).every(Boolean))return salida(p.c);sigue()}
/* ——— Lo que cree el Rey: todo sale de lectura.js ——— */
const lee2=()=>L.leer(S.est);
const ficha=c=>`<article class="ficha"><h3>${c.titulo}</h3><p>${esc(c.texto)}</p><details><summary>Por qué lo creo</summary><ul>${c.porque.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details></article>`;
/* Al cerrar cada capítulo el Rey adelanta una sola cosa, distinta cada vez. */
const ADELANTO=[[],['confianza'],['suposiciones','preguntas','tropiezo'],['tropiezo','conclusiones','fuerte']];
function adelanto(c){const l=lee2();if(!l.listo)return dice(l.n<3?'Todavía te conozco poco. Sigue, y te cuento.':'Tengo una sospecha, pero es pronto para decirla. Necesito verte unas veces más.');
 const x=ADELANTO[c].map(id=>l.cartas.find(k=>k.id===id)).find(Boolean);return dice('Empiezo a conocerte. Por ahora te veo así.')+escala(l.resumen)+(x?ficha(x):'')}
const escala=r=>`<div class="niv">${[1,2,3,4,5].map(i=>`<div class="${i===r.nivel?'n':i>=r.rango[0]&&i<=r.rango[1]?'p':''}"><i></i>${N[i]}</div>`).join('')}</div>`;
function salida(c){const C=CAPS[c];luz(1);avisos(0);rey(false);if(c<4)visita(c,'lejos');itaca(c<4?1:0);
 paso(`<h2>${C.t}: capítulo completo</h2><p class="narra">${C.fin}</p><p class="nota">En el mito: ${C.eco[0].toLowerCase()+C.eco.slice(1)}</p>`.replace('mito: ulises','mito: Ulises'),'Escuchar al Rey',()=>{rey(true);
  if(c===4)return final();
  pinta(`${adelanto(c)}<button class="sigue" id="ok">Seguir a «${CAPS[c+1].t}»</button><button id="pausa">Parar aquí por hoy</button>`);
  al('#ok',sigue);al('#pausa',()=>{rey(false);pinta('<h2>Buen lugar para parar.</h2><p class="narra">Tu viaje quedó guardado. Cuando vuelvas, la nave estará donde la dejaste.</p><p class="nota">Ya puedes cerrar esta página.</p><button id="ok">Seguir jugando</button>');al('#ok',sigue)})})}
/* La hipótesis completa, en cuatro pantallas que avanzan hacia el lado. */
const PARTES=[['veo','Lo que veo de ti'],['decides','Cómo decides'],['creces','Dónde creces'],['llevas','Para llevarte']];
function final(k){k=k||0;if(!S.fin){S.fin=Date.now();guarda()}rey(true);luz(1);avisos(0);itaca(0);visita(4,'lejos');const l=lee2(),r=l.resumen;
 if(!l.listo){pinta(`<h1>Todavía no te conozco</h1><p class="narra">Pasaste la mayoría de los problemas, y con lo que vi no puedo decir nada justo sobre ti.</p><p class="narra">En el próximo viaje quédate un rato más en cada encuentro, aunque no estés seguro. De ahí aprendo yo, y también tú.</p><button class="sigue" id="ok">Cerrar el viaje</button>`);al('#ok',cerrado);return}
 const g=PARTES[k],cs=l.cartas.filter(c=>c.grupo===g[0]);let c='';
 if(k===0)c=`<p class="nota">Después de ${l.n} problemas. Es una hipótesis: puede estar equivocada, y la puedes discutir.</p>${escala(r)}${cs.map(ficha).join('')}`;
 if(k===1)c=cs.map(ficha).join('');
 if(k===2)c=(cs.map(ficha).join('')||'<p class="narra">No encontré un punto donde te costara claramente más. Tu desempeño fue parejo.</p>')+`<div class="caja"><h3>Lo que todavía no sé</h3><p>Solo te vi examinar ideas ajenas, y en un solo viaje. No sé cómo aprendes otras cosas, ni cómo te va cuando el tema te importa de verdad.</p></div>`;
 if(k===3)c=`${l.practica.length?`<h3>${l.practica.length>1?'Dos cosas':'Una cosa'} para probar estos días</h3><ol class="prac">${l.practica.map(t=>`<li>${t}</li>`).join('')}</ol>`:''}<div class="caja bien"><h3>Mi apuesta</h3><p>${l.prediccion.texto}</p></div><h3>¿Te reconoces en esto?</h3><div class="tres" id="re"><button>Me representa</button><button>Puedo más</button><button>Me queda grande</button></div><p class="nota" id="rr" aria-live="polite"></p>`;
 pinta(`<div class="barra"><span>Mi hipótesis sobre ti, ${k+1} de 4</span><span class="pasos" aria-hidden="true">${PARTES.map((_,i)=>`<i class="${i===k?'a':i<k?'h':''}"></i>`).join('')}</span></div><h1>${g[1]}</h1>${c}<div class="dos">${k?'<button id="an">Atrás</button>':''}<button class="sigue" id="ok">${k<3?'Seguir':'Cerrar el viaje'}</button></div>`,'lectura');
 $$('#re button').forEach((b,i)=>{b.setAttribute('aria-pressed',S.eco===i);b.disabled=S.eco!=null;b.onclick=()=>{S.eco=i;if(i)S.est=M.ajustar(S.est,i===1?1:-1);manda({tipo:'palabra',eco:i});guarda();$$('#re button').forEach((x,q)=>{x.setAttribute('aria-pressed',q===i);x.disabled=true});$('#rr').textContent=i?'Lo anoté. Tu palabra mueve mi hipótesis, y en el próximo viaje la pondremos a prueba.':'Entonces partiremos de aquí la próxima vez.'}});
 al('#an',()=>final(k-1));al('#ok',()=>k<3?final(k+1):cerrado())}
function cerrado(){rey(false);luz(1);avisos(0);visita(4,'aqui');const abre=S.fin+ESPERA*DIA,ya=Date.now()>=abre;
 pinta(`<h1>Este viaje terminó.</h1><p class="narra">La atención es todo lo que tienes. Úsala en lo que quieras.</p><p class="nota">${ya?'Ya pasaron las dos semanas. La segunda ruta, con otra historia, todavía se está construyendo.':`Habrá otra ruta, con otra historia, desde el ${fecha(abre)}. Ese tiempo sirve para que la próxima medición hable de ti y no de tu memoria.`}</p><button id="ok">Volver a ver mi hipótesis</button><button id="bit">Abrir mi bitácora</button><a class="boton" href="/pages/rey-filosofo.html">Ver mi perfil en el Rey Filósofo</a>`);al('#ok',()=>final(0));al('#bit',()=>bitacora())}
/* ——— Bitácora ——— */
const pun=c=>`<i class="pun ${c}" role="img" aria-label="${c==='t'?'sin ayuda':c==='m'?'con ayuda':'viste la salida'}"></i>`;
function bitacora(){const l=lee2(),r=l.resumen;rey(false);
 pinta(`<h2>Bitácora${S.nombre?' de '+esc(S.nombre):''}</h2><p class="nota">${van()} de 25 problemas. ${S.est.puntos} puntos en este viaje.</p><h3 class="o">Lo que el Rey cree de ti</h3>${l.listo?escala(r)+l.cartas.map(ficha).join(''):'<p>Todavía es pronto. Necesito verte en algunos problemas más.</p>'}
 <h3 class="o">Tu recorrido</h3><table><tr><th>Capítulo</th>${[1,2,3,4,5].map(i=>`<th class="c">${i}</th>`).join('')}</tr>${CAPS.map((C,c)=>`<tr><td>${C.t}</td>${P.filter(p=>p.c===c).map(p=>{const h=S.est.hechos.find(h=>h.id===p.id),s=S.est.saltos.find(h=>h.id===p.id);return `<td class="c">${h?(h.ok&&!h.pistas?pun('t'):h.okFinal?pun('m'):pun('')):s?'–':''}</td>`}).join('')}</tr>`).join('')}</table><p class="nota">${pun('t')} sin ayuda al primer intento. ${pun('m')} con ayuda o en otro intento. ${pun('')} viste la salida. – lo pasaste.</p>
 <details><summary>Cómo funciona este juego</summary><table><tr><th>Nivel</th><th>Qué pide</th></tr>${['Notar una suposición','Separar lo que sabes de lo que supones','Elegir la prueba que distingue','Ver qué no puede ser cierto a la vez','Crear un plan que cumpla todo'].map((t,i)=>`<tr><td>${i+1}. ${N[i+1]}</td><td>${t}</td></tr>`).join('')}</table><p>Cada capítulo es una misma situación en sus cinco niveles. Todos la recorren en el mismo orden, de lo más simple a lo más complejo, para poder comparar tu viaje con el próximo.</p><table><tr><th>Apuesta</th><th class="c">Aciertas</th><th class="c">Fallas</th></tr>${M.APUESTAS.map(a=>`<tr><td>${a.t}</td><td class="c">+${a.paga[0]}</td><td class="c">${a.paga[1]>0?'+':''}${a.paga[1]}</td></tr>`).join('')}</table><p>Si lo logras sin ayuda sumas además el nivel del problema; con ayuda, un punto más. Lo que más rinde es apostar lo que de verdad crees. Los puntos no cambian tu nivel.</p><p>Tu nivel sale solo de tu primer intento sin pistas. Los demás intentos muestran hasta dónde llegas con ayuda. Pasar un problema no cuenta en contra, y un error después de 40 minutos seguidos pesa la mitad.</p><p class="nota">P(acierto) = azar + (1 − azar) ÷ (1 + e^−(1,4 · (tu nivel − nivel del problema) + 1,1)). Después de cada respuesta se aplica Bayes. Son valores iniciales: falta ajustarlos con viajes reales. No es una prueba psicológica.</p></details>
 <button class="sigue" id="vol">Volver al viaje</button><div class="dos"><button id="cop">Copiar mi viaje</button><a class="boton" href="/pages/rey-filosofo.html">Ver mi perfil</a></div><p class="nota">Cada respuesta queda en tu perfil del Rey Filósofo. Ahí la puedes revisar, cuestionar o borrar.</p><div id="sub" aria-live="polite" class="lista"></div>`,'hoja');
 al('#vol',sigue);al('#cop',async()=>{const t=JSON.stringify({juego:'ulises-1',resumen:M.resumen(S.est),eco:S.eco,sesiones:S.sesiones,est:S.est});try{await navigator.clipboard.writeText(t);$('#sub').innerHTML='<p>Copiado. Pégalo donde quieras compartirlo.</p>'}catch(e){$('#sub').innerHTML=`<label>Selecciona y copia este texto<input readonly value="${esc(t)}"></label>`;$('#sub input').select()}});}
/* ——— Perfil: cada respuesta viaja al servidor, que la corrige por su cuenta ——— */
const ID=()=>window.LDIdentityProvider||{},quienEs=()=>{try{return{s:ID().getSessionId&&ID().getSessionId(),t:ID().getToken&&ID().getToken()}}catch(e){return{}}};
let enviando=null;
function manda(x){(S.cola=S.cola||[]).push(x);guarda();vacia()}
/* En orden y de a una. Solo se descarta lo que el servidor rechaza (400); si falla la red, se reintenta después. */
function vacia(){if(enviando||!S||!S.cola||!S.cola.length)return enviando||Promise.resolve();const de=S,x=S.cola[0],{s,t}=quienEs(),H={'Content-Type':'application/json'};if(t)H.Authorization='Bearer '+t;
 return enviando=fetch(API,{method:'POST',headers:H,body:JSON.stringify(s?{...x,sessionId:s}:x),keepalive:true}).then(r=>{if(!r.ok&&r.status!==400)throw 0;de.cola.shift();if(S===de)guarda();enviando=null;return vacia()}).catch(()=>{enviando=null})}
addEventListener('online',vacia);
/* Rehace el viaje desde lo guardado en el perfil: sirve para seguir en otro equipo. */
function rehace(d){let est=M.crear(4);d.hechos.forEach(o=>{const p=P.find(x=>x.id===o.id);if(p)est=o.salto?M.saltar(est,p):M.registrar(est,{id:p.id,n:p.n,ok:o.ok,pri:o.primera,pistas:o.pistas,tot:o.pistasTot,apuesta:o.apuesta,okFinal:o.okFinal,intentos:o.intentos,seg:o.seg,min:o.min})});
 if(d.eco)est=M.ajustar(est,d.eco===1?1:-1);const ult=Date.parse(d.ultimo)||Date.now(),n=est.hechos.length+est.saltos.length;
 return {v:1,viaje:1,nombre:S&&S.nombre||'',est,caps:CAPS.map((_,c)=>c).filter(c=>d.hechos.some(o=>P.some(p=>p.id===o.id&&p.c===c))),act:null,inicio:Date.parse(d.inicio)||ult,ult,cola:[],...(d.eco==null?{}:{eco:d.eco}),...(n>=P.length?{fin:ult}:{})}}
async function trae(){await vacia();if(S&&S.cola&&S.cola.length)return;const {s,t}=quienEs();
 try{const r=await fetch(API+(s?'?sessionId='+encodeURIComponent(s):''),{headers:t?{Authorization:'Bearer '+t}:{}});if(!r.ok)return;const d=await r.json();
  /* Solo si en otro equipo se avanzó más, y mientras la persona no haya empezado a jugar aquí. */
  if(!enPortada||!Array.isArray(d.hechos)||d.viaje!==1||d.hechos.length<=(S?van():0))return;S=rehace(d);guarda();abre()}catch(e){}}
/* ——— Al abrir ——— */
let enPortada=true;
function abre(){if(!S)return portada();if(S.fin)return cerrado();const v=Date.now()-(S.ult||S.inicio)>30*DIA;ambiente(Math.min(4,Math.max(0,...S.caps)));
 pinta(`<h1>${S.nombre?esc(S.nombre)+', tu':'Tu'} nave sigue donde la dejaste.</h1><p class="narra">Llevas ${van()} de 25 problemas.</p>${v?'<p class="nota">Pasó más de un mes. Tus primeras respuestas hablan de otro momento.</p>':''}<button class="sigue" id="ok">Seguir el viaje</button><button id="bit">Abrir mi bitácora</button>`);al('#ok',()=>{pulso();guarda();S.caps.length?sigue():prologo()});al('#bit',()=>bitacora())}
S=lee();abre();$('#pan').addEventListener('click',e=>{if(e.target.closest('button'))enPortada=false},true);trae();
})();
