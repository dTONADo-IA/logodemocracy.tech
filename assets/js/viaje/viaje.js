/* LogoDemocracy · Los viajes del Rey Filósofo (pages/viaje.html): la pantalla. No sabe de historias ni de habilidades:
   todo viene de viajes/ y habilidades/, idénticos a los del servidor (node scripts/viajes.js). Nada de esto usa IA. */
(function () {
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const C=Contenido,M=Motor,L=Lectura,N=M.NOMBRES,revisar=C.revisar,DIA=864e5,ARTE='/assets/images/viaje/',API='/api/reyfilosofo/aprendizaje/viaje',QUE=((document.currentScript||{}).src||'').split('?')[1]||'1';
/* V: el viaje en juego. CAPS, P y H: sus capítulos, su secuencia de problemas y la habilidad que entrena. previo: la lectura del viaje anterior. S: lo que lleva la persona. */
let V,CAPS,P,H,previo=null,S=null;
/* ——— Escena: 895 × 1120 unidades, como las ilustraciones ——— */
const im=(f,w=895,h=1120)=>`<image href="${ARTE}${f}.webp" width="${w}" height="${h}"/>`;
function escena(){const AV=V.escena.avisos;vista=undefined;
 const Q=V.escena.cuadros;(Q?['rey-casco']:['fondo-luz','astro-luz','rey-casco']).concat(CAPS.map(c=>c.img[0])).forEach(f=>{new Image().src=ARTE+f+'.webp'});
 $('#esc').innerHTML=`<svg preserveAspectRatio="xMidYMid slice" role="img" aria-label="${V.escena.casa}">
<defs><radialGradient id="br"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffb08f"/><stop offset=".55" stop-color="#ff6b3d" stop-opacity=".55"/><stop offset="1" stop-color="#ff6b3d" stop-opacity="0"/></radialGradient><radialGradient id="bl"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#cbb8ff" stop-opacity="0"/></radialGradient><pattern id="ln" width="8" height="7" patternUnits="userSpaceOnUse"><path d="M0 1h8" stroke="#15161b" stroke-width="2" opacity=".42"/></pattern></defs>
${Q?'<g id="cuadro"></g><rect class="noche" width="895" height="1120"/>':im('fondo')+`<g class="luz">${im('fondo-luz')}</g>`}<g id="itaca" opacity="0"><circle cx="742" cy="196" r="34" fill="url(#bl)"/></g><circle id="antena" cx="733" cy="672" r="40" fill="url(#bl)" opacity="0"/>
<g id="visita"><g id="obj"></g></g><g id="avisos">${AV.map(a=>`<g class="aviso"><rect height="50"/><text x="18" y="34">${a[2]}</text></g>`).join('')}</g>
<g id="rey"><svg x="588" y="92" width="276" height="346" viewBox="0 0 500 626"><rect width="500" height="626" fill="#15161b"/><g id="cara">${im('rey-casco',500,626)}</g><rect width="500" height="626" fill="url(#ln)"/><rect id="barrido" width="500" height="46" fill="#cbb8ff" opacity=".13"/></svg><rect x="588" y="92" width="276" height="346" fill="none" stroke="#cbb8ff" stroke-width="5"/></g>
${Q?'':`<g class="resp">${im('astro')}<g class="luz">${im('astro-luz')}</g></g>`}</svg>`;
 const ajusta=()=>$$('.aviso').forEach((g,i)=>{const w=g.querySelector('text').getComputedTextLength()+36;g.querySelector('rect').setAttribute('width',w);g.setAttribute('transform',`translate(${Math.min(AV[i][0],882-w)} ${AV[i][1]})`)});
 ajusta();document.fonts&&document.fonts.ready.then(ajusta);encuadre()}
/* Encuadre: qué parte de la ilustración se ve según el alto disponible. */
const ALTO={'':72,trabajo:158,hoja:330,lectura:72};
function encuadre(){const e=$('#esc'),w=e.clientWidth,h=e.clientHeight;if(!w||!h||!e.firstElementChild)return;const k=h/w;let W=895,H=895*k,X=0;if(H>1120){H=1120;W=1120/k;X=(895-W)*.55}
 /* En las historias con cuadros, cada uno dice dónde está lo que importa. Cuando habla el Rey, manda su recuadro. */
 const I=V&&V.escena.cuadros&&vista!=null&&!$('#rey.on')&&CAPS[vista].img,y=Math.max(0,Math.min(1120-H,I?I[H<520?2:1]-H/2:ALTO[$('#todo').className.slice(3)]??72));$('#esc>svg').setAttribute('viewBox',`${X.toFixed(1)} ${y.toFixed(1)} ${W.toFixed(1)} ${H.toFixed(1)}`)}
new ResizeObserver(encuadre).observe($('#esc'));
const luz=v=>$('#todo').style.setProperty('--l',v),avisos=n=>$$('.aviso').forEach((a,i)=>a.style.opacity=i<n?1:0),itaca=v=>$('#itaca').style.opacity=V.escena.destino?v:0;
const listos=()=>S?S.caps.filter(k=>hechos(k).every(Boolean)).length:0;
/* Mientras más avanza la persona, más nítida llega la transmisión. */
const rey=v=>{$('#rey').setAttribute('class',v?'on':'');const f=listos()/CAPS.length,b=V.num===1?[9,6,4,2,1,0][listos()]:3*(1-f);$('#cara').style.filter=`blur(${b}px)`;$('#antena').style.opacity=V.escena.cuadros?0:V.num===1?f:1;encuadre()};
let vista;
/* estado «aquí»: se acerca un poco con cada problema, sin tocar nunca el casco */
function visita(c,estado){if(V.escena.cuadros)return cuadro(c);const v=$('#visita'),I=c==null?null:CAPS[c].img,x=I&&I[3];if(vista!==c){vista=c;
  $('#obj').innerHTML=I?`<g transform="translate(-280 ${-I[1]/2})">${im(I[0],560,I[1])}${I[2].map((l,i)=>`<circle class="late" cx="${560*l[0]}" cy="${I[1]*l[1]}" r="${l[2]}" fill="url(#${x==='claro'?'bl':'br'})" style="animation-delay:-${i*.8}s"/>`).join('')}${x==='onda'?'<g fill="none" stroke="#ff6b3d" stroke-width="5"><circle class="onda" cx="280" cy="280" r="300"/><circle class="onda" cx="280" cy="280" r="300" style="animation-delay:-2s"/></g>':''}</g>`:'';
  v.style.transition='none';v.style.transform='translate(960px,120px) scale(.12)';v.style.opacity=0;v.getBoundingClientRect();v.style.transition=''}
 if(c==null)return;const k=hechos(c).filter(Boolean).length,e=(x==='claro'?.50:.43)+k*.026;v.style.transform=estado==='lejos'?'translate(980px,90px) scale(.1)':`translate(${738-k*2}px,${290+k*3}px) scale(${e})`;v.style.opacity=estado==='aqui'?1:0}
/* Una escena por capítulo, desde los ojos de la persona. La nueva entra sobre la anterior. */
function cuadro(c){if(c==null||vista===c)return;vista=c;const K=CAPS[c],g=$('#cuadro'),n=document.createElementNS('http://www.w3.org/2000/svg','g');n.setAttribute('class','entra');n.innerHTML=`<g class="acerca" style="transform-origin:447px ${K.img[1]}px">${im(K.img[0])}</g>`;g.append(n);
 setTimeout(()=>{while(g.firstChild!==n&&n.parentNode===g)g.firstChild.remove()},1600);$('#esc>svg').setAttribute('aria-label',K.ve);encuadre()}
/* ——— Guardado en este navegador: una casilla por viaje ——— */
const clave=v=>v.num===1?'ld_ulises_v1':'ld-viaje:'+v.id;
const guarda=()=>{try{localStorage.setItem(clave(V),JSON.stringify(S))}catch(e){}};
const lee=v=>{try{const s=JSON.parse(localStorage.getItem(clave(v)));return s&&s.v===1&&s.est?s:null}catch(e){return null}};
/* Minutos seguidos de juego: una pausa de más de 20 minutos empieza otra sesión. */
function pulso(){const t=Date.now();if(!S.ult||t-S.ult>20*6e4){S.ses=t;S.sesiones=(S.sesiones||0)+1}S.ult=t;return (t-S.ses)/6e4}
const hechos=c=>S?P.filter(p=>p.c===c).map(p=>S.est.hechos.some(h=>h.id===p.id)?'h':S.est.saltos.some(h=>h.id===p.id)?'s':''):[];
/* Una historia puede crecer después de publicada. Lo respondido vale igual, porque cada problema conserva su id; lo nuevo queda por jugar. */
const faltan=(v,s)=>C.secuencia(v,null).filter(p=>!s.est.hechos.concat(s.est.saltos).some(h=>h.id===p.id));
const nuevos=(v,s)=>s&&s.fin?[...new Set(faltan(v,s).map(p=>p.c))].length:0,dicen=n=>n===1?'1 capítulo nuevo':n+' capítulos nuevos';
const van=()=>S.est.hechos.length+S.est.saltos.length;
/* Un capítulo salió mal si al menos tres primeras decisiones no eran. Cambia la historia, nunca la dificultad. */
const costo=c=>S.est.hechos.filter(h=>!h.ok&&P.some(p=>p.id===h.id&&p.c===c)).length>=3;
function ambiente(c,mal){const k=hechos(c).filter(Boolean).length;luz(Math.min(1,.2+.05*c+k*.15));avisos(Math.max(0,5-c-k)+(mal?2:0))}
/* ——— Qué viaje toca ——— */
/* Cada viaje se puede jugar en cualquier orden. Si la persona ya terminó uno de la habilidad cuyas trampas pueden volver, vuelven dos; si no, no. */
const estadoDe=v=>V===v?S:lee(v);
function anterior(v){const q=(v.vuelven||[])[0],mio=estadoDe(v);if(!q)return null;
 const u=C.lista().filter(x=>x!==v&&x.habilidad===q.hab).map(x=>({v:x,s:estadoDe(x)})).filter(x=>x.s&&x.s.fin&&(!mio||x.s.fin<=mio.inicio)).sort((a,b)=>b.s.fin-a.s.fin)[0];
 if(!u)return null;const l=L.leer(u.s.est,u.v,null);return l.listo?l:null}
function toma(v){V=null;S=lee(v);const a=anterior(v);V=v;CAPS=v.capitulos;H=C.habilidades[v.habilidad];previo=a;P=C.secuencia(v,a);
 if(S&&S.act&&!P.some(p=>p.id===S.act.id))S.act=null;
 /* Si la historia creció, los capítulos cambiaron de número: se anotan de nuevo los que ya empezó. */
 if(S&&S.nc!==CAPS.length){S.nc=CAPS.length;S.caps=CAPS.map((_,c)=>c).filter(c=>hechos(c).some(Boolean)||S.act&&P.some(p=>p.id===S.act.id&&p.c===c))}}
/* ——— Pantallas ——— */
const clase=c=>{$('#todo').className='vj '+(c||'');encuadre()};
function pinta(h,c){clase(c);const p=$('#pan');p.innerHTML=h;scrollTo(0,c&&c!=='lista-h'?$('#todo').offsetTop:0);p.focus({preventScroll:true})}
const al=(s,f)=>{const b=$(s);if(b)b.onclick=f};
const dice=t=>`<p class="quien">El Rey Filósofo, por transmisión</p><p class="narra">${t}</p>`;
const paso=(h,b,f,c)=>{pinta(h+`<button class="sigue" id="ok">${b}</button>`,c);al('#ok',f)};
const barra=(c,act)=>{const x=hechos(c),i=P.filter(p=>p.c===c).findIndex(p=>p.id===act);return `<div class="barra"><span><b>${CAPS[c].t}</b>, capítulo ${c+1} de ${CAPS.length}</span><span class="pasos" role="img" aria-label="${x.filter(Boolean).length} de ${x.length} problemas">${x.map((h,k)=>`<i class="${k===i?'a':h}"></i>`).join('')}</span><button id="bit">Bitácora</button></div>`};
const fecha=t=>new Date(t).toLocaleDateString('es',{day:'numeric',month:'long'});

/* La entrada del juego: todas las historias juntas, de a cuatro, y el progreso arriba. Se eligen en cualquier orden. */
const SERV={ganadas:{},avances:{}},DEJUEGO=()=>{const I=window.LDInsignias,m=I&&I.catalogo.find(x=>x.id==='juego');return m?m.insignias:[]};
const estado=v=>{const s=lee(v);if(!s)return ['Sin empezar','',0];const n=s.est.hechos.length+s.est.saltos.length,t=C.secuencia(v,null).length;return s.fin?(nuevos(v,s)?[dicen(nuevos(v,s)),'m',Math.min(1,n/t)]:['Terminada','t',1]):[`Vas en ${Math.min(n,t)} de ${t}`,'m',Math.min(1,n/t)]};
const carril=(v,t)=>`<span class="carril" role="img" aria-label="${t}"><i style="width:${Math.round(100*v)}%"></i></span>`;
let hoja=0;
function inicio(k){enPortada=true;V=S=null;const T=C.lista(),n=Math.ceil(T.length/4),fin=T.filter(v=>(lee(v)||{}).fin).length,I=DEJUEGO(),g=I.filter(i=>SERV.ganadas[i.id]).length;hoja=Math.max(0,Math.min(n-1,k==null?hoja:k));
 pinta(`<h1>Juega a conocerte</h1><button class="avance" id="pro"><span><b>Mi progreso</b><em>${fin} de ${T.length} historias${I.length?`, ${g} de ${I.length} insignias`:''}</em></span>${carril(fin/T.length,`${fin} de ${T.length} historias terminadas`)}</button>
 <h2>Elige una historia</h2><div class="historias">${T.slice(hoja*4,hoja*4+4).map(v=>{const e=estado(v);return `<button data-v="${v.id}"><span class="mini${v.imagen.llena?' llena':''}"><img src="${ARTE}${v.imagen.archivo}.webp" alt=""${v.imagen.lugar?` style="object-position:${v.imagen.lugar}"`:''}></span><span class="txt"><b>${v.titulo}</b><span>Se trata de ${C.habilidades[v.habilidad].entrena}.</span><em class="${e[1]}">${e[0]}</em>${e[1]==='m'?carril(e[2],e[0]):''}</span></button>`}).join('')}</div>
 ${n>1?`<div class="dos"><button id="an"${hoja?'':' disabled'}>Anterior</button><button id="si"${hoja<n-1?'':' disabled'}>Siguiente</button></div>`:''}`,'lista-h');
 $$('.historias button').forEach(b=>b.onclick=()=>entra(C.lista().find(v=>v.id===b.dataset.v)));al('#pro',progreso);al('#an',()=>inicio(hoja-1));al('#si',()=>inicio(hoja+1))}
/* Lo logrado jugando. Las insignias de los demás módulos son piezas de la hipótesis y viven en el perfil. */
function progreso(){enPortada=true;V=S=null;const I=DEJUEGO(),L=C.lista().map(lee).filter(Boolean),h=L.flatMap(s=>s.est.hechos),solo=h.filter(x=>x.ok&&!x.pistas).length;
 pinta(`<h1>Mi progreso</h1>${h.length?`<div class="cifras"><div><b>${h.length}</b><span>${h.length===1?'problema pensado':'problemas pensados'}</span></div><div><b>${solo}</b><span>sin ayuda, al primer intento</span></div></div>`:'<p class="narra">Todavía no juegas ninguna historia. Aquí verás lo que vas logrando.</p>'}
 ${I.length?`<h2>Insignias del juego</h2><ul class="logros">${I.map(i=>{const f=SERV.ganadas[i.id],a=SERV.avances[i.id];return `<li class="${f?'on':''}">${LDInsignias.medalla(!!f,'juego')}<div><b>${i.nombre}</b><span>${i.como}</span>${!f&&a?carril(a.van/a.meta,`${a.van} de ${a.meta}`)+`<em>${a.van} de ${a.meta}</em>`:''}</div></li>`}).join('')}</ul>`:''}
 <button class="sigue" id="ok">Ver las historias</button><a class="boton" href="/pages/rey-filosofo.html#perfil-aprendizaje">Ver mi hipótesis de aprendizaje</a>`,'lista-h');al('#ok',()=>inicio())}
async function premios(){const I=window.LDInsignias;if(!I)return;try{SERV.ganadas=await I.recargar();DEJUEGO().forEach(i=>{const a=I.avance(i.id);if(a)SERV.avances[i.id]=a;else delete SERV.avances[i.id]})}catch(e){}}
/* Una historia por dentro: si es nueva se presenta; si no, sigue donde quedó. */
function entra(v){toma(v);escena();rey(false);itaca(0);luz(.55);avisos(0);visita(V.cara||0,'aqui');
 if(S){enPortada=false;return abre()}
 pinta(`<h1>${V.titulo}</h1><p class="narra">${V.portada.narra}</p><p class="nota">Se trata de ${H.entrena}. ${V.portada.dura}</p><button class="sigue" id="ok">Jugar esta historia</button><button id="todos">Ver todas las historias</button>`);
 al('#ok',()=>{enPortada=false;quien()});al('#todos',()=>inicio())}
function quien(){const ant=C.lista().map(lee).filter(Boolean).pop();
 pinta(`<h2>${V.quien.t}</h2><label>Tu nombre, si quieres<input id="nom" maxlength="24" autocomplete="off" enterkeyhint="done" value="${esc(ant&&ant.nombre||'')}"></label><p class="nota">Juégalo hoy o de a poco: se guarda solo. Lo que respondas le sirve al Rey Filósofo para conocer cómo aprendes, y lo puedes borrar cuando quieras.</p><button class="sigue" id="ok">${V.quien.boton}</button>`);
 al('#ok',()=>{S={v:1,viaje:V.num,nc:CAPS.length,nombre:$('#nom').value.trim(),est:M.crear(4),caps:[],act:null,inicio:Date.now()};pulso();guarda();prologo(0)})}
function prologo(i){const x=V.prologo[i];if(!x)return sigue();if(x.luz!=null)luz(x.luz);if(x.avisos!=null)avisos(x.avisos);rey(!!x.rey);
 const u=C.lista().filter(v=>v!==V).map(v=>({v,s:lee(v)})).filter(q=>q.s&&q.s.est.hechos.length).sort((a,b)=>(b.s.ult||0)-(a.s.ult||0))[0],pon=t=>t.replace('{nombre}',S.nombre?esc(S.nombre)+'. ':'').replace('{recuerdo}',()=>u?esc(L.recuerdo(u.s.est,u.v)):''),habla=!u&&x.nuevo||x.dice;
 paso((habla?dice(pon(habla)):'')+(x.narra?`<p class="narra">${x.narra}</p>`:''),x.boton,()=>prologo(i+1))}
/* Decide qué toca ahora. */
function sigue(){if(S.fin)return cerrado();const p=S.act?P.find(x=>x.id===S.act.id):M.elegir(S.est,P);if(!p)return final();
 if(!S.caps.includes(p.c))return entrada(p.c);problema(p)}
function entrada(c){const K=CAPS[c],ult=c===CAPS.length-1;ambiente(c);itaca(ult?0:.15*c);rey(false);visita(c,'aqui');
 /* Lo que se decidió antes se encuentra al final. */
 const huellas=ult?CAPS.slice(0,c).filter((k,i)=>costo(i)).map(k=>`<p class="narra">${k.huella}</p>`).join(''):'';
 paso(`<h2>${c+1}. ${K.t}</h2><p class="narra">${K.intro[0]}</p>${huellas}<p class="quien">El Rey Filósofo</p><p class="narra">${K.intro[1]}</p>`,'Empezar este capítulo',()=>{S.caps.push(c);guarda();sigue()})}
/* ——— Un problema ——— */
const NIVEL_AYUDA=['Pedir una señal','Pedir una pista','Dar un paso juntos'];
const atenea=(h)=>`<div class="caja"><p class="quien">Atenea, tu nave</p><p>${h}</p></div>`;
function problema(p){if(!S.act){S.act={id:p.id,r:null,int:0,pis:0,ap:null,pri:null,msg:null,t0:Date.now(),gas:[]};guarda()}
 const A=S.act,HP=C.habilidades[C.habDe(V,p)],dos=p.dos||['Lo sé','Lo supongo'];if(A.r==null)A.r=p.tipo==='uno'?-1:p.tipo==='ordena'?[]:p.tipo==='separa'?p.o.map(()=>-1):p.o.map(()=>0);
 rey(false);itaca(p.c===CAPS.length-1?0:.15*p.c);visita(p.c,'aqui');ambiente(p.c,A.int);
 const op=(i,x='')=>`<button data-i="${i}" aria-pressed="${p.tipo==='uno'?A.r===i:!!A.r[i]}"${A.gas.includes(i)?' disabled':''}>${p.o[i]}${x}</button>`;let cu='';
 if(p.tipo==='uno')cu=`<div class="lista" id="op">${p.o.map((_,i)=>op(i)).join('')}</div>`;
 if(p.tipo==='elige')cu=`<div class="lista" id="op">${p.o.map((_,i)=>op(i)).join('')}</div>`;
 if(p.tipo==='grupos')cu=p.g.map(g=>`<div class="lista"><h3 class="o">${g[0]}</h3><div class="tres" data-op>${p.o.slice(g[1],g[2]).map((_,k)=>op(g[1]+k)).join('')}</div></div>`).join('');
 if(p.tipo==='separa')cu=`<div class="lista" id="sp">${p.o.map((t,i)=>`<div class="sep" role="group" aria-label="${t}"><span>${t}</span><div class="dos"><button data-i="${i}" data-v="1" aria-pressed="${A.r[i]===1}">${dos[0]}</button><button data-i="${i}" data-v="0" aria-pressed="${A.r[i]===0}">${dos[1]}</button></div></div>`).join('')}</div>`;
 if(p.tipo==='ordena')cu=`<div class="lista" id="or">${p.o.map((t,i)=>`<button class="ord" data-i="${i}" aria-pressed="${A.r.includes(i)}"><span>${t}</span><em>${A.r.includes(i)?A.r.indexOf(i)+1:''}</em></button>`).join('')}</div><p class="nota">Toca otra vez una acción para sacarla del orden.</p>`;
 const ayudas=[A.pis>0?p.h[0]:'',A.pis>1?HP.formas[p.n][A.forma||'principio']:'',A.pis>2?p.h[1]:''].filter(Boolean).map(atenea).join('');
 pinta(`${barra(p.c,p.id)}<div><p class="nota">Nivel ${p.n}, ${N[p.n].toLowerCase()}</p><h2>${p.t}</h2></div><p>${p.e}</p>${p.cita?`<div class="cita"><span>«${p.cita[0]}».</span><span>y por eso</span><span>«${p.cita[1]}».</span></div>`:''}${p.cita1?`<div class="cita"><span>«${p.cita1}».</span></div>`:''}${p.hip?`<div class="hip"><div>${p.hip[0]}</div><div>${p.hip[1]}</div></div>`:''}${p.datos?`<ul class="datos">${p.datos.map(d=>`<li>${d}</li>`).join('')}</ul>`:''}${p.r?`<ul class="datos">${p.r.map((c,i)=>`<li class="${A.msg&&A.msg.rotas.includes(i)?'mal':''}">${c[0]}</li>`).join('')}</ul>`:''}<h3>${p.q}</h3>${cu}
 <div id="av" aria-live="polite" class="lista">${A.msg?`<div class="caja mal"><p>${p.mal}</p><p><b>Todavía no.</b> ${A.msg.dice?A.msg.dice:p.r?(A.msg.rotas.length===1?'Hay una condición que no se cumple.':`Hay ${A.msg.rotas.length} condiciones que no se cumplen.`):''}</p></div>`:''}${ayudas}${A.elige?`<div class="lista" id="fo"><h3>¿Cómo quieres la pista?</h3><div class="dos">${C.FORMAS.map(f=>`<button data-f="${f[0]}">${f[1]}</button>`).join('')}</div></div>`:''}</div>
 ${A.int?'':`<h3>¿Cuánto confías en tu respuesta?</h3><div class="tres" id="ap">${M.APUESTAS.map((a,i)=>`<button aria-pressed="${A.ap===i}">${a.t}</button>`).join('')}</div>`}
 <button class="sigue" id="ya">Decidir</button><div class="dos">${A.pis<3&&!A.elige?`<button id="pi">${NIVEL_AYUDA[A.pis]}</button>`:''}${A.int?'<button id="sal">Ver la salida</button>':'<button id="pas">Pasar este</button>'}</div>`,'trabajo');
 const listo=()=>{const r=A.r,c=p.tipo==='uno'?r>=0:p.tipo==='separa'?r.every(v=>v>=0):p.tipo==='ordena'?r.length===p.o.length:p.tipo==='elige'?r.filter(Boolean).length===p.k:r.filter(Boolean).length===3;$('#ya').disabled=!(c&&(A.int||A.ap!=null))};
 const marca=()=>{$$('#op button,[data-op] button').forEach(b=>b.setAttribute('aria-pressed',p.tipo==='uno'?A.r===+b.dataset.i:!!A.r[b.dataset.i]));guarda();listo()};
 $$('#op button,[data-op] button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;if(p.tipo==='uno')A.r=i;else if(p.tipo==='grupos'){const g=p.g.find(g=>i>=g[1]&&i<g[2]);for(let k=g[1];k<g[2];k++)A.r[k]=k===i?1:0}else if(A.r[i])A.r[i]=0;else if(A.r.filter(Boolean).length<p.k)A.r[i]=1;marca()});
 $$('#sp button').forEach(b=>b.onclick=()=>{A.r[+b.dataset.i]=+b.dataset.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));guarda();listo()});
 $$('#or button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,k=A.r.indexOf(i);k<0?A.r.push(i):A.r.splice(k,1);$$('#or button').forEach(x=>{const q=A.r.indexOf(+x.dataset.i);x.setAttribute('aria-pressed',q>=0);x.querySelector('em').textContent=q<0?'':q+1});guarda();listo()});
 $$('#ap button').forEach((b,i)=>b.onclick=()=>{A.ap=i;$$('#ap button').forEach(x=>x.setAttribute('aria-pressed',x===b));guarda();listo()});
 const ver=()=>{const z=$('#fo')||$$('#av .caja').pop();if(z)z.scrollIntoView({block:'center'})};
 al('#pi',()=>{if(A.pis===1)A.elige=true;else A.pis++;guarda();problema(p);ver()});$$('#fo button').forEach(b=>b.onclick=()=>{A.forma=b.dataset.f;A.pis=2;A.elige=false;guarda();problema(p);ver()});al('#bit',()=>bitacora());
 al('#sal',()=>resuelve(p,false));al('#pas',()=>{S.est=M.saltar(S.est,p);S.act=null;manda({tipo:'problema',id:p.id,salto:true});guarda();despues(p)});
 al('#ya',()=>{const v=revisar(p,A.r);A.int++;if(A.pri==null){A.pri=v.ok;A.pisPri=A.pis;A.cruda=Array.isArray(A.r)?A.r.slice():A.r}if(v.ok)return resuelve(p,true);A.msg={rotas:v.rotas,dice:v.dice};if(p.tipo==='uno'){A.gas.push(A.r);A.r=-1}guarda();problema(p);const z=$('#av .mal');if(z)z.scrollIntoView({block:'center'})});listo()}
const nombra=p=>p.tipo==='uno'?p.o[p.ok]:p.tipo==='separa'?(p.dos?p.dos[0]:'Lo sabes')+': '+p.o.filter((_,i)=>p.ok[i]).join('. ')+'.':solucion(p);
function solucion(p){const n=p.o.length;if(p.tipo==='ordena'){let s;(function f(a){if(s)return;if(a.length===n){if(revisar(p,a).ok)s=a;return}for(let i=0;i<n;i++)if(!a.includes(i))f(a.concat(i))})([]);return s.map((i,k)=>`${k+1}. ${p.o[i]}`).join('<br>')}
 for(let m=0;m<1<<n;m++){const r=p.o.map((_,i)=>m>>i&1),k=r.reduce((a,b)=>a+b);if(k===(p.k||3)&&(p.tipo!=='grupos'||p.g.every(g=>r.slice(g[1],g[2]).reduce((a,b)=>a+b)===1))&&revisar(p,r).ok)return p.o.filter((_,i)=>r[i]).join(' + ').replace(/: \d min/g,'')+'.'}}
const CON=['Lo viste sin ayuda.','Con una señal, lo viste.','Con una pista, lo viste.','Lo vieron juntos.'];
function resuelve(p,ok){const A=S.act,min=pulso();
 S.est=M.registrar(S.est,{id:p.id,n:p.n,ok:!!A.pri,pri:A.cruda===undefined?null:A.cruda,pistas:A.pisPri||0,tot:A.pis,forma:A.forma||null,aparte:C.habDe(V,p)!==V.habilidad,apuesta:A.ap==null?0:A.ap,okFinal:ok,intentos:A.int,seg:Math.round((Date.now()-A.t0)/1000),min:Math.round(min)});S.act=null;
 const h=S.est.hechos[S.est.hechos.length-1],ap=M.APUESTAS[h.apuesta].t.replace(/^./,c=>c.toLowerCase());
 manda({tipo:'problema',id:p.id,primera:h.pri,final:ok?A.r:null,pistas:h.pistas,pistasTot:h.tot,forma:h.forma||null,apuesta:h.apuesta,intentos:h.intentos,seg:h.seg,min:h.min});guarda();ambiente(p.c);
 pinta(`${barra(p.c)}<div class="caja ${ok?'bien':''}"><h2>${ok?(h.ok?CON[h.pistas]:'Cambiaste de camino, y llegaste.'):'Esta era la salida.'}</h2>${ok?'':`<p><b>${nombra(p)}</b></p>`}<p>${p.w}</p></div><p class="nota">Dijiste «${ap}» y ${h.ok?'acertaste':'no era'} al primer intento. ${h.puntos>0?'+':''}${h.puntos} ${Math.abs(h.puntos)===1?'punto':'puntos'}.</p><button class="sigue" id="ok">Seguir</button>`,'trabajo');
 al('#ok',()=>despues(p));al('#bit',()=>bitacora())}
function despues(p){if(hechos(p.c).every(Boolean))return salida(p.c);sigue()}
/* ——— Lo que cree el Rey: todo sale de lectura.js. Solo se cuenta al final: saberlo antes cambiaría cómo se juega lo que falta. ——— */
const lectura=()=>L.leer(S.est,V,previo);
const ficha=c=>`<article class="ficha"><h3>${c.titulo}</h3><p>${esc(c.texto)}</p>${c.firme?'':'<p class="nota">Es una primera señal. Otra historia la puede confirmar o corregir.</p>'}<details><summary>Por qué lo creo</summary><ul>${c.porque.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details></article>`;
const escala=r=>`<div class="niv">${[1,2,3,4,5].map(i=>`<div class="${i===r.nivel?'n':i>=r.rango[0]&&i<=r.rango[1]?'p':''}"><i></i>${N[i]}</div>`).join('')}</div>`;
function salida(c){const K=CAPS[c],ult=c===CAPS.length-1,queda=M.elegir(S.est,P);luz(1);avisos(0);rey(false);if(!ult)visita(c,'lejos');itaca(ult?0:1);
 const eco=/^Ulises|^Penélope/.test(K.eco)?K.eco:K.eco[0].toLowerCase()+K.eco.slice(1);
 paso(`<h2>${K.t}: capítulo completo</h2><p class="narra">${costo(c)?K.finMal:K.fin}</p><p class="nota">En el mito: ${eco}</p>`,K.dato?'Seguir':'Escuchar al Rey',()=>dato(K,()=>{rey(true);
  if(!queda)return final();
  pinta(`${dice(K.entre||'Queda algo que todavía no te conté.')}<button class="sigue" id="ok">Seguir a «${CAPS[queda.c].t}»</button><button id="pausa">Parar aquí por hoy</button>`);
  al('#ok',sigue);al('#pausa',()=>{rey(false);pinta('<h2>Buen lugar para parar.</h2><p class="narra">Tu historia quedó guardada. Cuando vuelvas, todo estará donde lo dejaste.</p><p class="nota">Ya puedes cerrar esta página.</p><button class="sigue" id="ok">Seguir jugando</button><button id="todos">Ver todas las historias</button>');al('#ok',sigue);al('#todos',()=>inicio())})}))}
/* Un dato de la vida real que conversa con el capítulo. Es opcional y no se evalúa. */
function dato(K,f){if(!K.dato)return f();paso(`<div class="caja dato"><p class="quien">Esto pasó de verdad</p><h2>${K.dato.t}</h2>${K.dato.p.map(t=>`<p>${t}</p>`).join('')}</div>`,'Escuchar al Rey',f,'lectura')}
/* La hipótesis completa, en cuatro pantallas que avanzan hacia el lado. */
const PARTES=[['veo','Lo que veo de ti'],['decides','Cómo decides'],['creces','Dónde creces'],['llevas','Para llevarte']];
function final(k){k=k||0;if(!S.fin){S.fin=Date.now();guarda()}rey(true);luz(1);avisos(0);itaca(0);visita(CAPS.length-1,'lejos');const l=lectura(),r=l.resumen;
 if(!l.listo){pinta(`<h1>Todavía no te conozco</h1><p class="narra">Pasaste la mayoría de los problemas, y con lo que vi no puedo decir nada justo sobre ti.</p><p class="narra">En la próxima historia quédate un rato más en cada encuentro, aunque no tengas certeza. De ahí aprendo yo, y también tú.</p><button class="sigue" id="ok">Cerrar la historia</button>`);al('#ok',cerrado);return}
 const g=PARTES[k],cs=l.cartas.filter(c=>c.grupo===g[0]);let c='';
 if(k===0)c=`<p class="nota">Después de ${l.n} problemas. Es una hipótesis: puede estar equivocada, y la puedes discutir.</p>${escala(r)}${cs.map(ficha).join('')}`;
 if(k===1)c=cs.map(ficha).join('');
 if(k===2)c=(cs.map(ficha).join('')||'<p class="narra">No encontré un punto donde te costara claramente más. Tu desempeño fue parejo.</p>')+`<div class="caja"><h3>Lo que todavía no sé</h3><p>${H.noSe}</p></div>`;
 if(k===3)c=`${l.practica.length?`<h3>${l.practica.length>1?'Dos cosas':'Una cosa'} para probar estos días</h3><ol class="prac">${l.practica.map(t=>`<li>${t}</li>`).join('')}</ol>`:''}<div class="caja bien"><h3>Mi apuesta</h3><p>${l.prediccion.texto}</p></div><h3>¿Te reconoces en esto?</h3><div class="tres" id="re"><button>Me representa</button><button>Puedo más</button><button>Me queda grande</button></div><p class="nota" id="rr" aria-live="polite"></p>`;
 pinta(`<div class="barra"><span>Mi hipótesis sobre ti, ${k+1} de 4</span><span class="pasos" aria-hidden="true">${PARTES.map((_,i)=>`<i class="${i===k?'a':i<k?'h':''}"></i>`).join('')}</span></div><h1>${g[1]}</h1>${c}<div class="dos">${k?'<button id="an">Atrás</button>':''}<button class="sigue" id="ok">${k<3?'Seguir':'Cerrar la historia'}</button></div>`,'lectura');
 $$('#re button').forEach((b,i)=>{b.setAttribute('aria-pressed',S.eco===i);b.disabled=S.eco!=null;b.onclick=()=>{S.eco=i;manda({tipo:'palabra',eco:i});guarda();$$('#re button').forEach((x,q)=>{x.setAttribute('aria-pressed',q===i);x.disabled=true});$('#rr').textContent=i?'Lo anoté aparte. No cambia lo que medí: la diferencia entre lo que ves tú y lo que vi yo es justo lo que pondremos a prueba en la próxima historia.':'Lo anoté. Partiremos de aquí la próxima vez.'}});
 al('#an',()=>final(k-1));al('#ok',()=>k<3?final(k+1):cerrado())}
function cerrado(){rey(false);luz(1);avisos(0);visita(CAPS.length-1,'aqui');const nue=nuevos(V,S),queda=C.lista().some(v=>v!==V&&!(lee(v)||{}).fin);
 pinta(`<h1>Esta historia terminó.</h1><p class="narra">${V.cierre.narra}</p><p>${V.cierre.misterio}</p><p class="nota">${queda?'Te esperan otras historias, en el orden que quieras.':'Jugaste todas las historias que existen por ahora. Vendrán más.'}</p>
 ${nue?`<div class="caja"><h3>Esta historia tiene ${dicen(nue)}</h3><p>Ocurren antes del final que ya viste. Lo que respondiste sigue valiendo, y con más respuestas el Rey Filósofo puede confirmar lo que cree de ti.</p></div><button class="sigue" id="nue">Jugar lo nuevo</button>`:''}<button${nue?'':' class="sigue"'} id="otro">${queda?'Elegir otra historia':'Ver todas las historias'}</button><button id="ok">Volver a ver este resultado</button><button id="bit">Abrir mi bitácora</button><a class="boton" href="/pages/rey-filosofo.html#perfil-aprendizaje">Ver mi hipótesis de aprendizaje</a>`);
 al('#nue',()=>{S.fin=null;pulso();guarda();sigue()});al('#otro',()=>{history.replaceState(null,'',location.pathname);inicio()});vacia().then(()=>{if(window.LDInsignias)LDInsignias.revisar();premios()});al('#ok',()=>final(0));al('#bit',()=>bitacora())}
/* ——— Bitácora ——— */
const pun=c=>`<i class="pun ${c}" role="img" aria-label="${c==='t'?'sin ayuda':c==='m'?'con ayuda':'viste la salida'}"></i>`;
function bitacora(){const l=lectura(),r=l.resumen;rey(false);
 pinta(`<h2>Bitácora${S.nombre?' de '+esc(S.nombre):''}</h2><p class="nota">«${V.titulo}»: ${van()} de ${P.length} problemas. ${S.est.puntos} puntos en esta historia.</p><h3 class="o">Lo que el Rey cree de ti</h3>${!S.fin?'<p>Te lo cuenta completo al terminar la historia. Saberlo antes cambiaría cómo juegas.</p>':l.listo?escala(r)+l.cartas.map(ficha).join(''):'<p>Pasaste la mayoría de los problemas. Con lo que vi no puedo decir nada justo sobre ti.</p>'}
 <h3 class="o">Tu recorrido</h3><table><tr><th>Capítulo</th>${[1,2,3,4,5].map(i=>`<th class="c">${i}</th>`).join('')}</tr>${CAPS.map((K,c)=>`<tr><td>${K.t}</td>${V.P.filter(p=>p.c===c).map(p=>{const h=S.est.hechos.find(h=>h.id===p.id),s=S.est.saltos.find(h=>h.id===p.id);return `<td class="c">${h?(h.ok&&!h.pistas?pun('t'):h.okFinal?pun('m'):pun('')):s?'–':''}</td>`}).join('')}</tr>`).join('')}</table><p class="nota">${pun('t')} sin ayuda al primer intento. ${pun('m')} con ayuda o en otro intento. ${pun('')} viste la salida. – lo pasaste.</p>
 <details><summary>Cómo funciona este juego</summary><table><tr><th>Nivel</th><th>Qué pide</th></tr>${H.pide.slice(1).map((t,i)=>`<tr><td>${i+1}. ${N[i+1]}</td><td>${t}</td></tr>`).join('')}</table><p>Cada capítulo es una misma situación en sus cinco niveles, de lo más simple a lo más complejo. En todas las historias es igual, para poder comparar uno con otro.</p><p>La ayuda sube de a un peldaño: una señal, una pista en la forma que elijas, un paso juntos y la salida. El peldaño que necesitas muestra dónde estás aprendiendo.</p><table><tr><th>Apuesta</th><th class="c">Aciertas</th><th class="c">Fallas</th></tr>${M.APUESTAS.map(a=>`<tr><td>${a.t}</td><td class="c">+${a.paga[0]}</td><td class="c">${a.paga[1]>0?'+':''}${a.paga[1]}</td></tr>`).join('')}</table><p>Si lo logras sin ayuda sumas además el nivel del problema; con ayuda, un punto más. Lo que más rinde es apostar lo que de verdad crees. Los puntos no cambian tu nivel.</p><p>Tu nivel sale solo de tu primer intento sin pistas. Los demás intentos muestran hasta dónde llegas con ayuda. Pasar un problema no cuenta en contra, y un error después de 40 minutos seguidos pesa la mitad.</p><p class="nota">P(acierto) = azar + (1 − azar) ÷ (1 + e^−(1,4 · (tu nivel − nivel del problema) + 1,1)). Después de cada respuesta se aplica Bayes. Son valores iniciales: falta ajustarlos con viajes reales. No es una prueba psicológica.</p></details>
 <button class="sigue" id="vol">Volver a la historia</button><div class="dos"><button id="cop">Copiar mi resultado</button><a class="boton" href="/pages/rey-filosofo.html">Ver mi hipótesis de aprendizaje</a></div><p class="nota">Cada respuesta queda en tu perfil del Rey Filósofo. Ahí la puedes revisar, cuestionar o borrar.</p><div id="sub" aria-live="polite" class="lista"></div>`,'hoja');
 al('#vol',sigue);al('#cop',async()=>{const t=JSON.stringify({juego:V.id,resumen:M.resumen(S.est),eco:S.eco,sesiones:S.sesiones,est:S.est});try{await navigator.clipboard.writeText(t);$('#sub').innerHTML='<p>Copiado. Pégalo donde quieras compartirlo.</p>'}catch(e){$('#sub').innerHTML=`<label>Selecciona y copia este texto<input readonly value="${esc(t)}"></label>`;$('#sub input').select()}})}
/* ——— Perfil: cada respuesta viaja al servidor, que la corrige por su cuenta ——— */
const ID=()=>window.LDIdentityProvider||{},quienEs=()=>{try{return{s:ID().getSessionId&&ID().getSessionId(),t:ID().getToken&&ID().getToken()}}catch(e){return{}}};
let enviando=null;
function manda(x){(S.cola=S.cola||[]).push({viaje:V.num,...x});guarda();vacia()}
/* En orden y de a una, de cualquier viaje. Solo se descarta lo que el servidor rechaza (400); si falla la red, se reintenta después. */
const cola=()=>{for(const v of C.lista()){const s=estadoDe(v);if(s&&s.cola&&s.cola.length)return {v,s}}return null};
function vacia(){if(enviando)return enviando;const q=cola();if(!q)return Promise.resolve();const {s,t}=quienEs(),K={'Content-Type':'application/json'};if(t)K.Authorization='Bearer '+t;
 return enviando=fetch(API,{method:'POST',headers:K,body:JSON.stringify(s?{viaje:q.v.num,...q.s.cola[0],sessionId:s}:{viaje:q.v.num,...q.s.cola[0]}),keepalive:true}).then(r=>{if(!r.ok&&r.status!==400)throw 0;const e=estadoDe(q.v);if(e&&e.cola){e.cola.shift();try{localStorage.setItem(clave(q.v),JSON.stringify(e))}catch(x){}}enviando=null;return vacia()}).catch(()=>{enviando=null})}
addEventListener('online',vacia);
/* Rehace un viaje desde lo guardado en el perfil: sirve para seguir en otro equipo. */
function rehace(v,d,nombre){let est=M.crear(4);const cap={};d.hechos.forEach(o=>{const p=C.problema(v,o.id);if(!p)return;if(p.c!=null)cap[p.c]=1;
  est=o.salto?M.saltar(est,p):M.registrar(est,{id:p.id,n:p.n,ok:o.ok,pri:o.primera,pistas:o.pistas,tot:o.pistasTot,forma:o.forma,aparte:C.habDe(v,p)!==v.habilidad,apuesta:o.apuesta,okFinal:o.okFinal,intentos:o.intentos,seg:o.seg,min:o.min})});
 const ult=Date.parse(d.ultimo)||Date.now(),fin=d.hechos.some(o=>o.id===v.P[v.P.length-1].id);
 return {v:1,viaje:v.num,nombre,est,caps:Object.keys(cap).map(Number),act:null,inicio:Date.parse(d.inicio)||ult,ult,cola:[],...(d.eco==null?{}:{eco:d.eco}),...(fin?{fin:ult}:{})}}
async function trae(){await vacia();if(cola())return;const {s,t}=quienEs();
 try{const r=await fetch(API+(s?'?sessionId='+encodeURIComponent(s):''),{headers:t?{Authorization:'Bearer '+t}:{}});if(!r.ok)return;const d=await r.json();
  /* Solo si en otro equipo se avanzó más, y mientras la persona no haya empezado a jugar aquí. */
  if(!enPortada||!Array.isArray(d.viajes))return;let nuevo=false;const nombre=S&&S.nombre||'';
  d.viajes.forEach(x=>{const v=C.viaje(x.viaje),mio=v&&lee(v);if(!v||x.hechos.length<=(mio?mio.est.hechos.length+mio.est.saltos.length:0))return;try{localStorage.setItem(clave(v),JSON.stringify(rehace(v,x,mio?mio.nombre:nombre)));nuevo=true}catch(e){}});
  await premios();if(enPortada&&$('.lista-h .historias'))inicio()}catch(e){}}
/* ——— Al abrir ——— */
let enPortada=true;
function abre(){if(!S)return quien();if(S.fin)return cerrado();const v=Date.now()-(S.ult||S.inicio)>30*DIA;ambiente(Math.min(CAPS.length-1,Math.max(0,...S.caps)));
 pinta(`<h1>${S.nombre?esc(S.nombre)+', «':'«'}${V.titulo}» sigue donde lo dejaste.</h1><p class="narra">Llevas ${van()} de ${P.length} problemas.</p>${v?'<p class="nota">Pasó más de un mes. Tus primeras respuestas hablan de otro momento.</p>':''}<button class="sigue" id="ok">Seguir la historia</button><button id="bit">Abrir mi bitácora</button><button id="todos">Ver todas las historias</button>`);al('#todos',()=>inicio());al('#ok',()=>{pulso();guarda();S.caps.length?sigue():prologo(0)});al('#bit',()=>bitacora())}
/* Los viajes se cargan desde su lista: sumar uno no toca este archivo. */
const carga=f=>new Promise((si,no)=>{const e=document.createElement('script');e.src='/assets/js/viaje/'+f+'.js?'+QUE;e.onload=si;e.onerror=no;document.head.appendChild(e)});
Promise.all(ViajesLista.habilidades.map(h=>carga('habilidades/'+h)).concat(ViajesLista.viajes.map(v=>carga('viajes/'+v)))).then(()=>{const q=new URLSearchParams(location.search),v=C.lista().find(x=>x.id===q.get('viaje'));V=null;q.get('ver')==='progreso'?premios().then(progreso):v?entra(v):inicio();trae()})
 .catch(()=>{$('#pan').innerHTML='<h1>No se pudo cargar la historia</h1><p class="narra">Revisa tu conexión y vuelve a abrir la página. Lo que llevabas está guardado.</p>'});
})();
