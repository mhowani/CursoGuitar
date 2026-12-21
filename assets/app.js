"use strict";
/* ===== Utilidades ===== */
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const mod=(n,m=12)=>((n%m)+m)%m;
const rgba=(h,a)=>{const v=parseInt(h.slice(1),16);return `rgba(${v>>16&255},${v>>8&255},${v&255},${a})`};

/* ===== Modelos (de MusicStyle.swift, DailyPlanner.swift…) ===== */
const STYLES={
 fundamentos:{name:"Fundamentos",ic:"🚶",color:"#34c759",second:"#30b0c7",guitars:["espanola","acustica","electrica"],summary:"Lectura de tablatura y partitura, notas del mástil, acordes y técnica para todos. Empieza aquí por la Fase 0: la postura, la afinación y tus primeros acordes."},
 clasica:{name:"Clásica",ic:"🎼",color:"#a2845e",second:"#ff9500",guitars:["espanola"],summary:"Arpegios, escalas y estudios de Sor, Carulli, Giuliani y Tárrega, todos de dominio público."},
 flamenco:{name:"Flamenco",ic:"👏",color:"#ff3b30",second:"#ff2d55",guitars:["espanola"],summary:"Compás, rasgueos, picado, alzapúa y trémolo, por rumba, tangos, sevillanas, soleá y bulerías."},
 pop:{name:"Pop y canción",ic:"⭐",color:"#ff2d55",second:"#af52de",guitars:["acustica","espanola","electrica"],summary:"Acordes abiertos, ritmos de rasgueo, cejilla y cómo acompañar canciones."},
 blues:{name:"Blues",ic:"🎤",color:"#007aff",second:"#32ade6",guitars:["electrica","acustica"],summary:"La forma de 12 compases, el shuffle, la pentatónica, los bends y el slide."},
 rock:{name:"Rock",ic:"⚡",color:"#af52de",second:"#5856d6",guitars:["electrica"],summary:"Power chords, palm mute, riffs, solos y el sonido con distorsión."}
};
const STYLE_ORDER=["fundamentos","clasica","flamenco","pop","blues","rock"];
const GUITARS={espanola:"Española",acustica:"Acústica",electrica:"Eléctrica"};
const guitarStyles=g=>STYLE_ORDER.filter(s=>s!=="fundamentos"&&STYLES[s].guitars.includes(g));
const LEVELS=[{id:0,name:"Fase 0",hours:12},{id:1,name:"Nivel 1",hours:70},{id:2,name:"Nivel 2",hours:175},{id:3,name:"Nivel 3",hours:300}];
const LEVEL_ID={cero:0,inicial:1,intermedio:2,avanzado:3};
const KINDS={teoria:{name:"Lectura y teoría",ic:"👁",color:"#af52de"},tecnica:{name:"Práctica técnica",ic:"🖐",color:"#30b0c7"},repertorio:{name:"Repertorio",ic:"📄",color:"#007aff"}};
const BLOCKS={teoria:{name:"Lectura y teoría",ic:"👁",color:"#af52de"},tecnica:{name:"Técnica",ic:"🖐",color:"#30b0c7"},repertorio:{name:"Repertorio",ic:"📄",color:"#007aff"},libre:{name:"Toque libre",ic:"✨",color:"#ff9500"}};
const grad=s=>`linear-gradient(135deg,${STYLES[s].color},${STYLES[s].second})`;
LESSONS.forEach(l=>{l.level=LEVEL_ID[l.level];});
const lessonById=id=>LESSONS.find(l=>l.id===id);
const fits=(l,g)=>!g||!l.guitars||l.guitars.includes(g);
const lessonsOf=(style,level,kind,g)=>LESSONS.filter(l=>l.style===style&&(level==null||l.level===level)&&(!kind||l.kind===kind)&&fits(l,g));

/* ===== Estado guardado en el navegador ===== */
const KEY="guitarcurso.web.v1";
const DEF={minutes:40,level:0,favorite:"clasica",guitar:"espanola",levelStart:0,done:{},sessions:[],steps:{}};
let S;try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){S=Object.assign({},DEF)}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const totalMinutes=()=>S.sessions.reduce((t,x)=>t+x.minutes,0);
const hoursInLevel=()=>Math.max(totalMinutes()-S.levelStart,0)/60;
const dayKey=d=>{d=new Date(d);return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate()};
function streak(){
  const days=new Set([...S.sessions.map(x=>dayKey(x.date)),...Object.values(S.done).map(dayKey)]);
  let d=new Date();if(!days.has(dayKey(d)))d.setDate(d.getDate()-1);let n=0;
  while(days.has(dayKey(d))){n++;d.setDate(d.getDate()-1)}return n;
}
function minutesThisWeek(){const d=new Date(),dow=(d.getDay()+6)%7;const st=new Date(d.getFullYear(),d.getMonth(),d.getDate()-dow).getTime();return S.sessions.filter(x=>x.date>=st).reduce((t,x)=>t+x.minutes,0)}

/* ===== Plan diario (DailyPlanner.swift) ===== */
const Planner={
  split(m){m=Math.min(Math.max(m,15),60);const t=Math.round(m*.2),te=Math.round(m*.3),l=m<20?0:Math.round(m*.12);return{teoria:t,tecnica:te,libre:l,repertorio:m-t-te-l}},
  style(date,level,g,fav){if(level===0)return"fundamentos";const wd=date.getDay()+1;if(wd<2||wd>6)return fav==="fundamentos"?guitarStyles(g)[0]:fav;const s=guitarStyles(g);return s[(wd-2)%s.length]},
  next(style,level,kind,g,done){const l=lessonsOf(style,level,kind,g);return l.find(x=>!done[x.id])||l[0]||null},
  plan(){
    const done=S.done,g=S.guitar,lv=S.level,sp=this.split(S.minutes),ds=this.style(new Date(),lv,g,S.favorite);
    const rep=this.next(ds,lv,"repertorio",g,done)||this.next("fundamentos",lv,"repertorio",g,done);
    const ft=lessonsOf("fundamentos",lv,"tecnica",g);
    const tech=ft.find(x=>!done[x.id])||this.next(ds,lv,"tecnica",g,done)||ft[0]||null;
    const blocks=[{kind:"teoria",minutes:sp.teoria,lesson:this.next("fundamentos",lv,"teoria",g,done),note:"Termina con unos minutos del juego de notas del mástil."},
      {kind:"tecnica",minutes:sp.tecnica,lesson:tech,note:"Afina antes de empezar. Siempre con metrónomo y lento."},
      {kind:"repertorio",minutes:sp.repertorio,lesson:rep,note:"Estilo del día: "+STYLES[ds].name+"."}];
    if(sp.libre>0)blocks.push({kind:"libre",minutes:sp.libre,lesson:null,note:lv===0?"Rasguea los acordes que ya sabes con el ritmo que quieras.":"Improvisa con lo aprendido o toca algo que ya te salga bien."});
    return{style:ds,blocks};
  },
  weeksLeft(){const rem=Math.max(LEVELS[S.level].hours-hoursInLevel(),0);return Math.ceil(rem/(S.minutes*5/60))}
};

/* ===== Audio ===== */
let AC=null,voices=[];
function actx(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}if(AC&&AC.state==="suspended")AC.resume();return AC}
function pluck(midi,when,dur,vol){const a=actx();if(!a)return;const f=440*Math.pow(2,(midi-69)/12),t=a.currentTime+when,g=a.createGain(),lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(6000,f*8),t);lp.frequency.exponentialRampToValueAtTime(Math.max(400,f*1.5),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+dur);[["sawtooth",1,.6],["triangle",2,.25]].forEach(([ty,m,v])=>{const o=a.createOscillator(),og=a.createGain();o.type=ty;o.frequency.value=f*m;og.gain.value=v;o.connect(og);og.connect(lp);o.start(t);o.stop(t+dur+.05);voices.push(o)});lp.connect(g);g.connect(a.destination)}
const OPEN=[40,45,50,55,59,64];
function strum(frets,sec=1.8){voices.forEach(o=>{try{o.stop()}catch(e){}});voices=[];frets.forEach((f,i)=>{if(f!==null&&f!==undefined)pluck(OPEN[i]+f,i*.045,sec,.2)})}
function click(accent){const a=actx();if(!a)return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.frequency.value=accent?1500:1000;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.07)}

/* ===== Acordes ===== */
const NAMES_PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const OPEN_V={"0-0":[null,3,2,0,1,0],"2-0":[null,null,0,2,3,2],"7-0":[3,2,0,0,0,3],"2-1":[null,null,0,2,3,1]};
function voicing(pc,q){pc=mod(pc);const o=OPEN_V[pc+"-"+q];if(o)return o;const e=mod(pc-4),a=mod(pc-9);
  if(q===0)return e<=a?[e,e+2,e+2,e+1,e,e]:[null,a,a+2,a+2,a+2,a];return e<=a?[e,e+2,e+2,e,e,e]:[null,a,a+2,a+2,a+1,a]}
function chordByName(n){
  const c=CHORDS.find(x=>x.name===n);if(c)return c;
  const m=n.match(/^([A-G])([#b]?)(m?)$/);if(!m)return null;
  const pc=mod(NAMES_PC[m[1]]+(m[2]==="#"?1:m[2]==="b"?-1:0)),fr=voicing(pc,m[3]?1:0),pos=fr.filter(x=>x>0),mx=pos.length?Math.max(...pos):0;
  return{name:n,subtitle:"",frets:fr,baseFret:mx>4?Math.min(...pos):1,tip:""};
}
function neckSVG(chord,color="#c86428"){
  const fr=chord.frets,start=Math.max(1,chord.baseFret),W=120,H=150,left=start>1?24:12,right=12,top=22,gw=W-left-right,gh=H-top-4,cs=gw/5,rh=gh/4;
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect x="${left}" y="${top}" width="${gw}" height="${gh}" rx="4" fill="#a5682a" fill-opacity=".09"/>`;
  for(let i=0;i<=4;i++){const nut=i===0&&start===1;s+=`<line x1="${left}" x2="${left+gw}" y1="${top+i*rh}" y2="${top+i*rh}" stroke="#000" stroke-opacity="${nut?.75:.25}" stroke-width="${nut?4:1.5}"/>`}
  for(let k=0;k<6;k++)s+=`<line x1="${left+k*cs}" x2="${left+k*cs}" y1="${top}" y2="${top+gh}" stroke="#000" stroke-opacity=".38" stroke-width="${(6-k)*.32+.7}"/>`;
  if(start>1)s+=`<text x="${left-6}" y="${top+rh/2+3}" font-size="10" font-weight="700" text-anchor="end" fill="#5d6472">${start}ª</text>`;
  fr.forEach((f,k)=>{const x=left+k*cs;if(f===0)s+=`<circle cx="${x}" cy="${top-9}" r="5" fill="none" stroke="#34c759" stroke-width="1.6"/>`;else if(f===null)s+=`<text x="${x}" y="${top-5}" font-size="13" font-weight="700" text-anchor="middle" fill="#5d6472">×</text>`;else{const r=f-start+1;if(r>=1&&r<=4)s+=`<circle cx="${x}" cy="${top+(r-.5)*rh}" r="9" fill="${color}"/><text x="${x}" y="${top+(r-.5)*rh+3.5}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${f}</text>`}});
  return s+"</svg>";
}

/* ===== Rutas ===== */
const TABS=[["hoy","Hoy","☀️"],["curso","Curso","🎸"],["acordes","Acordes","▦"],["progreso","Progreso","📊"],["ayuda","Ayuda","❔"]];
let route=["hoy"];
function parse(){const h=location.hash.replace(/^#\/?/,"");route=h?h.split("/"):["hoy"]}
function renderNav(){
  const cur=route[0]==="leccion"||route[0]==="estilo"||route[0]==="herramienta"||route[0]==="laminas"?"curso":route[0];
  const mk=cls=>TABS.map(([id,n,ic])=>`<a href="#/${id}" class="${id===cur?"on":""}">${cls?`<span class="ic">${ic}</span>`:""}${n}</a>`).join("")+`<a href="circulo.html">${cls?'<span class="ic">◎</span>':""}Círculo</a>`;
  $("navTop").innerHTML=mk(false);$("navBottom").innerHTML=mk(true);
}
function render(){
  parse();stopTimer();renderNav();stopTuner();
  const m=$("view");m.className=route[0]==="acordes"?"wide":"";
  const r=route[0];
  m.innerHTML=r==="curso"?vCourse():r==="estilo"?vStyle(route[1]):r==="leccion"?vLesson(route[1]):r==="acordes"?vChords():r==="progreso"?vProgress():r==="ayuda"?vHelp():r==="herramienta"?vTool(route[1]):r==="laminas"?vSheets():vToday();
  window.scrollTo(0,0);
  if(r==="herramienta"&&route[1]==="diapason")newFret();
}
window.addEventListener("hashchange",render);

/* ===== Hoy ===== */
function vToday(){
  const p=Planner.plan(),st=STYLES[p.style],lv=LEVELS[S.level];
  const tile=(ic,col,val,lab)=>`<div class="tile" style="background:${rgba(col,.12)}"><div style="font-size:1.4rem">${ic}</div><b>${val}</b><span class="small muted">${lab}</span></div>`;
  return `<div class="col">
  <div class="hero" style="background:${grad(p.style)}"><div class="row between"><div><h1>¡A tocar!</h1><div style="font-weight:600;opacity:.92">Estilo del día: ${st.name}</div></div><div class="brand-icon" style="width:64px;height:64px;font-size:2rem;border-radius:16px">G</div></div>
   <div class="row" style="align-items:baseline;margin-top:.8rem"><span class="big" id="minv">${S.minutes}</span><b>minutos hoy</b></div>
   <input type="range" id="minutes" min="15" max="60" step="5" value="${S.minutes}"><div class="row between small"><span>15</span><span>60</span></div>
   <p class="small" style="opacity:.92;margin-top:.4rem">A este ritmo (5 días por semana) terminas ${lv.name} en unas <span id="weeks">${Planner.weeksLeft()}</span> semanas.</p></div>
  <div class="row between"><h2>Plan de hoy</h2><span class="small muted">${p.blocks.length} bloques</span></div>
  ${p.blocks.map(b=>{const col=b.kind==="repertorio"?st.color:BLOCKS[b.kind].color,dn=b.lesson&&S.done[b.lesson.id];
   return `<div class="tint" style="background:${rgba(col,.12)};border-color:${rgba(col,.3)}"><div class="row" style="flex-wrap:nowrap;align-items:flex-start;gap:.9rem"><div class="badge" style="background:${col}">${BLOCKS[b.kind].ic}</div><div style="flex:1;min-width:0"><div class="row" style="gap:.5rem"><b>${BLOCKS[b.kind].name}</b><span class="pill" style="background:${rgba(col,.2)};color:${col}">${b.minutes} min</span>${dn?"✅":""}</div>${b.lesson?`<a href="#/leccion/${b.lesson.id}" style="color:${col};font-weight:600;font-size:.92rem;text-decoration:none">${esc(b.lesson.title)} ›</a>`:""}<div class="small muted">${esc(b.note)}</div></div><button class="play" style="background:${col}" data-act="practice" data-lesson="${b.lesson?b.lesson.id:""}" data-min="${b.minutes}" data-title="${esc(BLOCKS[b.kind].name)}" aria-label="Practicar">▶</button></div></div>`}).join("")}
  <h2>Tu racha</h2>
  <div class="tiles">${tile("🔥","#ff9500",streak(),"días seguidos")}${tile("🕑","#007aff",minutesThisWeek(),"min semana")}${tile("📈","#34c759",hoursInLevel().toFixed(1),"h en "+lv.name)}</div>
  <div class="tint" style="background:rgba(120,120,128,.12);border-color:rgba(120,120,128,.3)"><b>🎓 Tu nivel</b>
   <div class="seg" style="margin:.6rem 0" id="levelSeg">${LEVELS.map(l=>`<button class="${l.id===S.level?"on":""}" data-act="level" data-v="${l.id}">${l.name}</button>`).join("")}</div>
   <div class="row between" style="margin:.4rem 0"><span>Tu guitarra</span><select id="guitar">${Object.entries(GUITARS).map(([k,n])=>`<option value="${k}" ${k===S.guitar?"selected":""}>${n}</option>`).join("")}</select></div>
   <div class="row between"><span>Estilo favorito (fines de semana)</span><select id="fav">${STYLE_ORDER.filter(s=>s!=="fundamentos").map(k=>`<option value="${k}" ${k===S.favorite?"selected":""}>${STYLES[k].name}</option>`).join("")}</select></div>
   ${S.level===0?`<p class="small muted" style="margin-top:.6rem">Estás en la Fase 0: unas 12 horas para conocer tu guitarra, afinar, leer tablatura y tocar tus primeros acordes. Los estilos empiezan en el Nivel 1.</p>`:""}</div></div>`;
}

/* ===== Curso ===== */
function vCourse(){
  const tools=[["afinador","Afinador","Micrófono en tiempo real","🎚","#30b0c7","#007aff"],["diapason","Diapasón","Notas del mástil y juego","🎸","#5856d6","#af52de"]];
  return `<h1 class="title">Curso</h1><div class="col">
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${tools.map(t=>`<a class="tool" href="#/herramienta/${t[0]}" style="background:linear-gradient(135deg,${t[4]},${t[5]})"><span style="font-size:1.6rem">${t[3]}</span><span>${t[1]}<small>${t[2]}</small></span></a>`).join("")}
   <a class="tool" href="#/laminas" style="background:linear-gradient(135deg,#ff2d55,#ff9500)"><span style="font-size:1.6rem">🖨</span><span>Láminas A3<small>Notas del diapasón y póster</small></span></a></div>
  <a class="banner" href="circulo.html" style="background:linear-gradient(90deg,#2e2b40,#6e6e6e)"><span style="font-size:2rem">◎</span><span><b>Círculo de quintas</b><small>Gira el agrupador, mira los acordes en el mástil y practica progresiones.</small></span></a>
  <div class="grid">${STYLE_ORDER.map(s=>{const ls=lessonsOf(s,null,null,S.guitar),n=ls.filter(l=>S.done[l.id]).length,rec=s!=="fundamentos"&&STYLES[s].guitars.includes(S.guitar);
   return `<a class="stile" href="#/estilo/${s}" style="background:${grad(s)}"><div class="row between"><span class="ic">${STYLES[s].ic}</span>${rec?'<span title="Recomendado para tu guitarra">★</span>':""}</div><div><h3>${STYLES[s].name}</h3><div class="small" style="opacity:.9">${n} de ${ls.length} lecciones</div><div class="bar"><i style="width:${ls.length?n/ls.length*100:0}%"></i></div></div></a>`}).join("")}</div></div>`;
}
function vStyle(id){
  const st=STYLES[id];if(!st)return"";const all=lessonsOf(id,null,null,S.guitar),next=all.find(l=>!S.done[l.id]),dc=all.filter(l=>S.done[l.id]).length;
  let h=`<a class="back" href="#/curso">‹ Curso</a><div class="hero" style="background:${grad(id)};margin-bottom:1.2rem"><div class="row between"><span style="font-size:2.4rem">${st.ic}</span><b style="font-size:1.8rem">${dc}/${all.length}</b></div><p style="margin:.4rem 0">${st.summary}</p>${id!=="fundamentos"?`<div class="small" style="font-weight:700">🎸 Guitarra recomendada: ${st.guitars.map(g=>GUITARS[g]).join(", ")}</div>`:""}<div class="bar"><i style="width:${all.length?dc/all.length*100:0}%"></i></div></div>`;
  LEVELS.forEach(lv=>{const ls=lessonsOf(id,lv.id,null,S.guitar);if(!ls.length)return;const d=ls.filter(l=>S.done[l.id]).length;
   h+=`<div class="milestone"><div class="n" style="background:${grad(id)}">${lv.id}</div><div style="flex:1"><div class="row between"><b style="font-size:1.1rem">${lv.name}</b>${d===ls.length?'<span class="small" style="color:#ff9500;font-weight:700">🏆 Completado</span>':`<b class="small" style="color:${st.color}">${d}/${ls.length}</b>`}</div><div class="small muted">Unas ${lv.hours} horas de práctica</div><div class="bar dark"><i style="width:${d/ls.length*100}%;background:${st.color}"></i></div></div></div>`;
   ls.forEach(l=>{const state=S.done[l.id]?"done":l.id===(next&&next.id)?"next":"pending",k=KINDS[l.kind];
    h+=`<a class="road" href="#/leccion/${l.id}"><div class="rail"><div class="stop" style="background:${state==="done"?"#34c759":state==="next"?st.color:rgba(k.color,.18)};${state==="pending"?`color:${k.color};border:2px solid ${rgba(k.color,.6)}`:""}">${state==="done"?"✓":state==="next"?"▶":k.ic}</div><div class="line" style="background:${state==="done"?"rgba(52,199,89,.5)":rgba(st.color,.25)}"></div></div>
     <div class="box" style="background:${state==="next"?rgba(st.color,.15):"rgba(120,120,128,.08)"};border-color:${state==="next"?st.color:"transparent"};opacity:${state==="done"?.75:1}"><div class="row between"><b class="small" style="color:${k.color}">${k.ic} ${k.name}</b>${state==="next"?`<span class="pill" style="background:${st.color};color:#fff">SIGUIENTE</span>`:""}</div><b style="display:block">${esc(l.title)}</b><div class="small muted">${esc(l.goal)}</div><div class="tiny muted" style="margin-top:.3rem">🕑 ${l.minutes} min · ${l.steps.length} pasos${l.exercise?" · ♪ Ejercicio":""}${l.scores.length?" · 📄 "+l.scores.length:""}</div></div></a>`});
  });
  return h;
}
function vLesson(id){
  const l=lessonById(id);if(!l)return"<p>Lección no encontrada.</p>";const st=STYLES[l.style],ck=S.steps[id]||[],all=ck.length===l.steps.length,done=!!S.done[id];
  const chords=l.chords.map(chordByName).filter(Boolean);
  return `<a class="back" href="#/estilo/${l.style}">‹ ${st.name}</a><div class="col">
  <div class="hero" style="background:${grad(l.style)}"><div class="small" style="font-weight:700">${KINDS[l.kind].ic} ${st.name} · ${LEVELS[l.level].name} · ${KINDS[l.kind].name}</div><h2 style="margin:.4rem 0">${esc(l.goal)}</h2><div class="small">🕑 Unos ${l.minutes} minutos</div></div>
  <div class="card"><div class="row between"><b>Pasos</b><span class="muted small">${ck.length} de ${l.steps.length}</span></div><div class="bar dark" style="margin-bottom:.4rem"><i style="width:${ck.length/l.steps.length*100}%;background:${all?"#34c759":st.color}"></i></div>
   ${l.steps.map((s,i)=>{const c=ck.includes(i);return `<button class="step ${c?"done":""}" data-act="step" data-lesson="${id}" data-i="${i}"><div class="c" style="background:${c?"#34c759":st.color}">${c?"✓":i+1}</div><span>${esc(s)}</span></button>`}).join("")}
   <p class="small ${all?"":"muted"}" style="${all?"color:#34c759;":""}margin-top:.4rem">${all?"🎉 ¡Todos los pasos hechos! Márcala como completada abajo.":"Toca cada paso cuando lo hayas hecho."}</p></div>
  ${chords.length?`<div class="card"><b>Acordes de esta lección</b><div class="chords" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr));margin-top:.6rem">${chords.map(c=>`<button class="chordcard" data-act="hear" data-frets='${JSON.stringify(c.frets)}' style="padding:.6rem"><b>${esc(c.name)}</b>${neckSVG(c,st.color)}</button>`).join("")}</div><p class="small muted">Las líneas verticales son las cuerdas (la 6.ª a la izquierda) y las horizontales, los trastes. Los números son los trastes. Toca cada diagrama para oírlo.</p></div>`:""}
  ${l.exercise?`<div class="card"><b>Ejercicio de la app</b><p class="small muted">Esta lección tiene un ejercicio con tablatura y sonido en la app (${esc(l.exercise)}). Está disponible en iPhone, iPad y Mac.</p></div>`:""}
  ${l.scores.length?`<div class="card"><b>Partituras gratuitas</b>${l.scores.map(s=>{const q=encodeURIComponent(s.search);return `<div style="padding:.5rem 0"><b>${esc(s.title)}</b><div class="small muted">${esc(s.composer)} · ${esc(s.year)}</div><div class="small">${esc(s.tip)}</div><a class="link" target="_blank" rel="noopener" href="https://imslp.org/index.php?search=${q}&title=Special:Search">IMSLP</a><a class="link" target="_blank" rel="noopener" href="https://musescore.com/sheetmusic?text=${q}&instrument=guitar">MuseScore</a><a class="link" target="_blank" rel="noopener" href="https://www.mutopiaproject.org/cgibin/make-table.cgi?searchingfor=${q}">Mutopia</a></div>`}).join("")}<p class="small muted">IMSLP: PDF para leer o imprimir. MuseScore.com: partituras y tablaturas (filtra por licencia «dominio público»). Mutopia: PDF, MIDI y LilyPond.</p></div>`:""}
  <div class="row"><button class="btn pri" data-act="practice" data-lesson="${id}" data-min="${l.minutes}" data-title="${esc(l.title)}">⏱ Practicar con cronómetro y metrónomo</button><button class="btn" data-act="done" data-lesson="${id}">${done?"↩ Marcar como pendiente":"✔ Marcar como completada"}</button></div></div>`;
}

/* ===== Acordes ===== */
const CF={style:"Todos",cat:"Todos",q:""};
const STYLE_OPTS=["Todos","Pop","Rock","Blues","Jazz","Clásica","Flamenco","Heavy Metal"],CATS=["Todos","Mayores","Menores","Séptimas","Maj7 / Jazz"];
function chordsFiltered(){const q=CF.q.trim().toLowerCase();return CHORDS.filter(c=>(CF.style==="Todos"||c.styles.some(s=>s.toLowerCase()===CF.style.toLowerCase()))&&(CF.cat==="Todos"||c.category===CF.cat)&&(!q||c.name.toLowerCase().includes(q)||c.subtitle.toLowerCase().includes(q)||c.styles.join(" ").toLowerCase().includes(q)))}
function vChords(){
  return `<h1 class="title">Acordes</h1><div class="col"><a class="banner" href="circulo.html" style="background:linear-gradient(90deg,#2e2b40,#6e6e6e)"><span style="font-size:2rem">◎</span><span><b>Círculo de quintas</b><small>Gira el agrupador, mira los acordes en el mástil y practica progresiones.</small></span></a>
  <input type="search" id="cq" placeholder="Buscar acorde (C, Am7, E7, Jazz...)" value="${esc(CF.q)}">
  <div class="scroll">${STYLE_OPTS.map(s=>`<button class="chip ${s===CF.style?"on":""}" data-act="cstyle" data-v="${s}">${s}</button>`).join("")}</div>
  <div class="scroll">${CATS.map(s=>`<button class="chip2 ${s===CF.cat?"on":""}" data-act="ccat" data-v="${s}">${s}</button>`).join("")}</div>
  <div id="clist">${chordList()}</div></div>`;
}
function chordList(){
  const f=chordsFiltered();
  const head=`<div class="row between" style="margin-bottom:.8rem"><b class="muted small">${f.length} acordes</b>${CF.style!=="Todos"||CF.cat!=="Todos"||CF.q?'<button class="chip2" data-act="cclear" style="color:#007aff">Limpiar filtros</button>':""}</div>`;
  if(!f.length)return head+`<p class="muted" style="text-align:center;padding:2rem">Sin acordes con ese filtro. Prueba cambiando el estilo, el tipo o la búsqueda.</p>`;
  return head+`<div class="chords">${f.map(c=>`<button class="chordcard" data-act="chord" data-id="${c.id}"><div class="row between" style="align-items:flex-start;flex-wrap:nowrap"><div><b style="font-size:1.3rem">${esc(c.name)}</b><div class="small muted">${esc(c.subtitle)}</div></div><span class="pill" style="background:var(--accent-soft);color:var(--accent)">${esc(c.styles[0]||"")}</span></div>${neckSVG(c)}<div class="row" style="gap:.3rem">${c.styles.map(s=>`<span class="tag">${s}</span>`).join("")}</div></button>`).join("")}</div>`;
}
function chordSheet(c){
  return `<div class="row between"><div><h2 style="font-size:1.8rem">${esc(c.name)}</h2><div class="muted">${esc(c.subtitle)}</div></div><span class="pill" style="background:var(--accent-soft);color:var(--accent);font-size:.85rem">${c.category}</span></div>
  <div class="card" style="margin:1rem 0"><div style="max-width:220px;margin:auto">${neckSVG(c)}</div></div>
  <button class="btn pri" data-act="hear" data-frets='${JSON.stringify(c.frets)}'>🔊 Escuchar</button>
  <p style="margin-top:1rem"><b>🎸 Estilos</b><br><span class="muted">${c.styles.join(" · ")}</span></p><p style="margin-top:.6rem"><b>💡 Consejo de ejecución</b><br><span class="muted">${esc(c.tip)}</span></p>
  <div style="text-align:right;margin-top:1rem"><button class="btn" data-act="close">Listo</button></div>`;
}

/* ===== Progreso ===== */
function vProgress(){
  const dn=Object.keys(S.done).length,hrs=(totalMinutes()/60).toFixed(1);
  const tile=(ic,col,v,l)=>`<div class="tile" style="background:${rgba(col,.12)}"><div style="font-size:1.4rem">${ic}</div><b>${v}</b><span class="small muted">${l}</span></div>`;
  const recent=[...S.sessions].sort((a,b)=>b.date-a.date).slice(0,10);
  return `<h1 class="title">Progreso</h1><div class="col"><div class="tiles">${tile("🔥","#ff9500",streak(),"días seguidos")}${tile("🕑","#007aff",minutesThisWeek(),"min semana")}${tile("✅","#34c759",dn+"/"+LESSONS.length,"lecciones")}</div>
  <div class="card"><b>Horas totales:</b> ${hrs} h · <b>${LEVELS[S.level].name}:</b> ${hoursInLevel().toFixed(1)} de ${LEVELS[S.level].hours} h<div class="bar dark"><i style="width:${Math.min(100,hoursInLevel()/LEVELS[S.level].hours*100)}%;background:var(--accent)"></i></div></div>
  <div class="card"><b>Por ruta</b>${STYLE_ORDER.map(s=>{const ls=lessonsOf(s),n=ls.filter(l=>S.done[l.id]).length;return `<div style="margin:.7rem 0"><div class="row between"><span>${STYLES[s].ic} ${STYLES[s].name}</span><span class="small muted">${n}/${ls.length}</span></div><div class="bar dark"><i style="width:${n/ls.length*100}%;background:${STYLES[s].color}"></i></div></div>`}).join("")}</div>
  <div class="card"><b>Últimas sesiones</b>${recent.length?recent.map(x=>`<div class="row between" style="padding:.35rem 0;border-bottom:1px solid var(--border)"><span>${esc(x.note||"Práctica")}</span><span class="small muted">${new Date(x.date).toLocaleDateString("es-ES")} · ${x.minutes} min</span></div>`).join(""):'<p class="muted small">Aún no has guardado ninguna práctica. Pulsa ▶ en el plan de hoy.</p>'}</div>
  <p class="small muted">Tu progreso se guarda solo en este navegador.</p></div>`;
}

/* ===== Ayuda ===== */
function vHelp(){
  const row=(ic,col,t,d)=>`<div class="row" style="flex-wrap:nowrap;align-items:flex-start;padding:.6rem 0"><div class="badge" style="background:${col};width:34px;height:34px;font-size:.95rem">${ic}</div><div><b>${t}</b><div class="small muted">${d}</div></div></div>`;
  return `<h1 class="title">Ayuda</h1><div class="col">
  <div class="card">${row("☀️","#ff9500","Hoy","Elige cuántos minutos tienes. El plan reparte lectura y teoría (20 %), técnica (30 %), repertorio (38 %) y toque libre (12 %), y cambia de estilo según el día y tu guitarra.")}
  ${row("🎸","#34c759","Curso","Seis rutas: Fundamentos, Clásica, Flamenco, Pop, Blues y Rock, con la Fase 0 desde cero y tres niveles. Toca cada paso al hacerlo y marca la lección como completada.")}
  ${row("▦","#007aff","Acordes","Biblioteca de acordes por estilo y tipo, con diagrama de mástil y consejo de ejecución. Toca un acorde para oírlo.")}
  ${row("◎","#6e6e6e","Círculo de quintas","Gira el agrupador para ver los siete acordes de cada tonalidad, sus escalas, progresiones y emociones.")}
  ${row("⏱","#af52de","Cronómetro y metrónomo","Al pulsar ▶ se abre el cronómetro con metrónomo. Al guardar, los minutos cuentan para tu nivel y tu racha.")}</div>
  <div class="tint" style="background:rgba(255,149,0,.12);border-color:rgba(255,149,0,.3)"><b>👑 Guitarra Curso Premium</b><p class="small" style="margin:.4rem 0">En la app, un solo pago de 2,99 € desbloquea los niveles 2 y 3, los juegos avanzados y las láminas A3 en PDF. En esta web está todo abierto.</p><p class="small muted">Siempre gratis en la app: Fase 0 y Nivel 1, plan diario, cronómetro, metrónomo, afinador, diagramas de acordes y partituras de IMSLP, MuseScore y Mutopia.</p></div>
  <div class="card"><a class="link" href="privacy.html">Política de privacidad</a><p class="small muted" style="margin-top:.5rem">Sin cuentas ni seguimiento. Todo se guarda en tu navegador. Desarrollado por Rubén Morales.</p></div></div>`;
}

/* ===== Láminas ===== */
function vSheets(){
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Láminas A3</h1><div class="col"><p class="muted">Para imprimir o colgar junto a tu espacio de estudio. Pulsa sobre una imagen para abrirla.</p>
  <div class="card"><b>Notas del diapasón</b><p style="margin-top:.6rem"><a href="assets/notas-del-diapason.jpg" target="_blank"><img class="sheet" src="assets/notas-del-diapason.jpg" alt="Notas del diapasón"></a></p></div>
  <div class="card"><b>Póster educativo</b><p style="margin-top:.6rem"><a href="assets/poster-educativo.jpg" target="_blank"><img class="sheet" src="assets/poster-educativo.jpg" alt="Póster educativo"></a></p></div></div>`;
}

/* ===== Herramientas ===== */
function vTool(t){return t==="afinador"?vTuner():t==="diapason"?vFret():""}
const STR=[["E",82.41],["A",110],["D",146.83],["G",196],["B",246.94],["E",329.63]];
let tun=null;
function vTuner(){
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Afinador</h1><div class="card" style="text-align:center"><div style="font-size:4rem;font-weight:800" id="tNote">—</div><div class="muted" id="tCents">Pulsa «Empezar» y toca una cuerda al aire</div>
  <div style="position:relative;height:16px;border-radius:8px;background:linear-gradient(90deg,#ff3b30,#34c759 45%,#34c759 55%,#ff3b30);margin:1rem 0"><i id="tNeedle" style="position:absolute;left:50%;top:-4px;width:4px;height:24px;background:#18191c;border-radius:2px;transition:left .1s"></i></div>
  <div class="row" style="justify-content:center;margin-bottom:1rem">${STR.map((s,i)=>`<button class="btn" data-act="refstr" data-i="${i}">${6-i}ª ${s[0]}</button>`).join("")}</div>
  <button class="btn pri" id="tBtn" data-act="tuner">🎤 Empezar</button><p class="small muted" style="margin-top:.6rem">Usa el micrófono del dispositivo; el audio no sale del navegador. Los botones suenan la nota de referencia.</p></div>`;
}
function stopTuner(){if(tun){tun.stop=true;try{tun.stream.getTracks().forEach(t=>t.stop())}catch(e){}tun=null}}
async function startTuner(){
  if(tun){stopTuner();$("tBtn").textContent="🎤 Empezar";return}
  try{const a=actx(),stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false}}),src=a.createMediaStreamSource(stream),an=a.createAnalyser();an.fftSize=4096;src.connect(an);tun={stream,stop:false};$("tBtn").textContent="■ Parar";
   const buf=new Float32Array(an.fftSize);
   const loop=()=>{if(!tun||tun.stop)return;an.getFloatTimeDomainData(buf);const f=detect(buf,a.sampleRate);if(f>60&&f<1200){const m=69+12*Math.log2(f/440),n=Math.round(m),c=Math.round((m-n)*100),names=["Do","Do♯","Re","Re♯","Mi","Fa","Fa♯","Sol","Sol♯","La","La♯","Si"];$("tNote").textContent=names[mod(n)]+" "+(Math.floor(n/12)-1);$("tCents").textContent=(c>0?"+":"")+c+" cents · "+f.toFixed(1)+" Hz"+(Math.abs(c)<=5?" ✓ afinada":c<0?" · aprieta la clavija":" · afloja la clavija");$("tNeedle").style.left=(50+Math.max(-50,Math.min(50,c))*.9)+"%"}requestAnimationFrame(loop)};loop();
  }catch(e){$("tCents").textContent="No se pudo usar el micrófono. Revisa los permisos del navegador."}
}
function detect(b,sr){let rms=0;for(const v of b)rms+=v*v;rms=Math.sqrt(rms/b.length);if(rms<.01)return-1;const N=b.length,minLag=Math.floor(sr/1200),maxLag=Math.floor(sr/60);let best=-1,bv=0;const c=new Float32Array(maxLag+1);for(let l=minLag;l<=maxLag;l++){let s=0;for(let i=0;i<N-l;i+=2)s+=b[i]*b[i+l];c[l]=s}
  let l=minLag;while(l<maxLag&&c[l]>c[l+1])l++;for(;l<maxLag;l++){if(c[l]>bv){bv=c[l];best=l}}if(best<0)return-1;const a=c[best-1]||0,b2=c[best],d=c[best+1]||0,den=a-2*b2+d;return sr/(best+(den?.5*(a-d)/den:0))}
/* Diapasón: juego de notas */
let FG={s:0,f:0,ok:0,total:0,done:false};
const NOTE_N=["Do","Do♯","Re","Re♯","Mi","Fa","Fa♯","Sol","Sol♯","La","La♯","Si"];
function vFret(){
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Diapasón</h1><div class="card"><p class="muted small">¿Qué nota es la que está marcada? Cuerdas al aire y trastes del 0 al 12.</p><div class="scrollx" id="fboard"></div>
  <div class="opts" style="margin:.8rem 0">${NOTE_N.map(n=>`<button class="opt" data-act="fans" data-v="${n}">${n}</button>`).join("")}</div><div class="row between"><b id="fmsg">&nbsp;</b><span class="muted small" id="fscore"></span></div><button class="btn pri" data-act="fnext" style="margin-top:.6rem">Siguiente</button></div>
  <div class="card" style="margin-top:1rem"><b>Notas del mástil (cuerdas 6 y 5)</b><p class="small muted">Cuerda 6: Mi (0), Fa (1), Sol (3), La (5), Si (7), Do (8), Re (10), Mi (12). Cuerda 5: La (0), Si (2), Do (3), Re (5), Mi (7), Fa (8), Sol (10), La (12). Los puntos del mástil (3, 5, 7, 9 y 12) son tus señales.</p></div>`;
}
function newFret(){FG.s=Math.floor(Math.random()*6);FG.f=Math.floor(Math.random()*13);FG.done=false;drawFret();document.querySelectorAll(".opt").forEach(b=>b.className="opt");const m=$("fmsg");if(m)m.innerHTML="&nbsp;";const sc=$("fscore");if(sc)sc.textContent=`Aciertos ${FG.ok}/${FG.total}`}
function drawFret(){
  const W=640,H=150,left=20,top=12,fw=(W-left-6)/13,nutX=left+fw,rh=(H-top-22)/5,X=f=>f===0?left+fw/2:nutX+(f-.5)*fw,Y=s=>top+(5-s)*rh,bh=rh*5;let s=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="min-width:560px;width:100%">`;
  s+=`<rect x="${nutX}" y="${top}" width="${fw*12}" height="${bh}" fill="#a5682a" fill-opacity=".1"/>`;for(let f=0;f<=12;f++)s+=`<line x1="${nutX+f*fw}" x2="${nutX+f*fw}" y1="${top}" y2="${top+bh}" stroke="#000" stroke-opacity="${f?.3:.85}" stroke-width="${f?1:4}"/>`;
  for(let k=0;k<6;k++)s+=`<line x1="${left}" x2="${nutX+12*fw}" y1="${Y(k)}" y2="${Y(k)}" stroke="#000" stroke-opacity=".45" stroke-width="${.7+(5-k)*.3}"/>`;
  [3,5,7,9,12].forEach(f=>s+=`<text x="${X(f)}" y="${H-5}" font-size="10" font-weight="700" text-anchor="middle" fill="#5d6472">${f}</text>`);
  ["E","A","D","G","B","E"].forEach((n,k)=>s+=`<text x="8" y="${Y(k)+3}" font-size="10" font-weight="700" text-anchor="middle" fill="#5d6472">${n}</text>`);
  const cx=X(FG.f),cy=Y(FG.s);s+=`<circle cx="${cx}" cy="${cy}" r="10" fill="#c86428"/><text x="${cx}" y="${cy+4}" font-size="11" font-weight="800" text-anchor="middle" fill="#fff">?</text>`;$("fboard").innerHTML=s+"</svg>";
}

/* ===== Cronómetro y metrónomo ===== */
let T=null;
function stopTimer(){if(T){clearInterval(T.iv);clearTimeout(T.mt);T=null}}
function openPractice(lessonId,minutes,title){
  stopTimer();T={lesson:lessonId||null,target:minutes,title,elapsed:0,running:false,met:false,bpm:60,beat:0,iv:null,mt:null};
  const m=$("modal");m.classList.add("open");drawTimer();
}
function drawTimer(){
  if(!T)return;const C=2*Math.PI*104,p=Math.min(T.elapsed/Math.max(T.target*60,1),1);
  $("sheet").innerHTML=`<div class="row between"><h3>Práctica</h3><button class="btn" data-act="close" style="padding:.3rem .8rem">Cerrar</button></div><p style="text-align:center;font-weight:700;margin-top:.5rem">${esc(T.title)}</p>
  <div class="timer"><svg viewBox="0 0 220 220" width="220" height="220"><circle cx="110" cy="110" r="104" fill="none" stroke="rgba(0,0,0,.1)" stroke-width="12"/><circle id="tring" cx="110" cy="110" r="104" fill="none" stroke="#c86428" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-p)}" transform="rotate(-90 110 110)"/></svg><div class="t"><div><span id="tclock">${fmt(T.elapsed)}</span><div class="small muted" style="font-weight:400">objetivo ${T.target} min</div></div></div></div>
  <div style="text-align:center"><button class="btn pri" data-act="trun">${T.running?"⏸ Pausa":"▶ Empezar"}</button></div>
  <div class="card" style="margin-top:1rem"><b>Metrónomo</b><label class="row" style="margin:.5rem 0"><input type="checkbox" id="met" ${T.met?"checked":""}> Activado</label><div class="row" style="flex-wrap:nowrap"><b id="bpmv" style="width:80px">${T.bpm} bpm</b><input type="range" id="bpm" min="40" max="200" value="${T.bpm}"></div><div class="dots" id="dots">${[0,1,2,3].map(i=>`<i class="${T.met&&T.beat===i?"on":""}"></i>`).join("")}</div></div>
  <div style="text-align:center;margin-top:1rem"><button class="btn pri" data-act="tsave" ${T.elapsed<30?"disabled":""} id="tsave">Guardar práctica</button></div>`;
}
const fmt=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
function tick(){if(!T)return;T.elapsed++;const c=$("tclock");if(c)c.textContent=fmt(T.elapsed);const r=$("tring");if(r){const C=2*Math.PI*104;r.setAttribute("stroke-dashoffset",C*(1-Math.min(T.elapsed/Math.max(T.target*60,1),1)))}const b=$("tsave");if(b&&T.elapsed>=30)b.disabled=false}
function metLoop(){if(!T)return;clearTimeout(T.mt);if(!T.met){T.beat=0;dots();return}click(T.beat===0);dots();T.mt=setTimeout(()=>{if(!T)return;T.beat=(T.beat+1)%4;metLoop()},60000/T.bpm)}
function dots(){const d=$("dots");if(d&&T)d.querySelectorAll("i").forEach((e,i)=>e.className=T.met&&T.beat===i?"on":"")}
function closeModal(){stopTimer();$("modal").classList.remove("open")}

/* ===== Eventos ===== */
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-act]");if(!b){if(e.target.id==="modal")closeModal();return}
  const a=b.dataset.act;actx();
  if(a==="level"){S.level=+b.dataset.v;S.levelStart=totalMinutes();save();render()}
  else if(a==="practice")openPractice(b.dataset.lesson,+b.dataset.min,b.dataset.title);
  else if(a==="step"){const id=b.dataset.lesson,i=+b.dataset.i,c=S.steps[id]||(S.steps[id]=[]);const k=c.indexOf(i);k>=0?c.splice(k,1):c.push(i);save();render()}
  else if(a==="done"){const id=b.dataset.lesson;S.done[id]?delete S.done[id]:S.done[id]=Date.now();save();render()}
  else if(a==="hear")strum(JSON.parse(b.dataset.frets));
  else if(a==="cstyle"){CF.style=b.dataset.v;$("view").innerHTML=vChords()}
  else if(a==="ccat"){CF.cat=b.dataset.v;$("view").innerHTML=vChords()}
  else if(a==="cclear"){CF.style="Todos";CF.cat="Todos";CF.q="";$("view").innerHTML=vChords()}
  else if(a==="chord"){const c=CHORDS.find(x=>x.id===b.dataset.id);$("sheet").innerHTML=chordSheet(c);$("modal").classList.add("open");strum(c.frets)}
  else if(a==="close")closeModal();
  else if(a==="trun"){T.running=!T.running;clearInterval(T.iv);if(T.running)T.iv=setInterval(tick,1000);b.textContent=T.running?"⏸ Pausa":"▶ Empezar"}
  else if(a==="tsave"){const mins=Math.max(1,Math.round(T.elapsed/60));S.sessions.push({date:Date.now(),minutes:mins,lessonID:T.lesson,note:T.title});save();closeModal();render()}
  else if(a==="tuner")startTuner();
  else if(a==="refstr"){const f=STR[+b.dataset.i][1];pluck(Math.round(69+12*Math.log2(f/440)),0,1.5,.3)}
  else if(a==="fans"){if(FG.done)return;FG.done=true;FG.total++;const right=NOTE_N[(OPEN[FG.s]+FG.f)%12];if(b.dataset.v===right){FG.ok++;b.classList.add("ok");$("fmsg").textContent="✓ ¡Correcto!"}else{b.classList.add("bad");document.querySelectorAll(".opt").forEach(o=>{if(o.dataset.v===right)o.classList.add("ok")});$("fmsg").textContent="✗ Era "+right}pluck(OPEN[FG.s]+FG.f,0,1,.3);$("fscore").textContent=`Aciertos ${FG.ok}/${FG.total}`}
  else if(a==="fnext")newFret();
});
document.addEventListener("input",e=>{
  const t=e.target;
  if(t.id==="minutes"){S.minutes=+t.value;save();$("minv").textContent=S.minutes;$("weeks").textContent=Planner.weeksLeft()}
  else if(t.id==="cq"){CF.q=t.value;$("clist").innerHTML=chordList()}
  else if(t.id==="bpm"&&T){T.bpm=+t.value;$("bpmv").textContent=T.bpm+" bpm"}
  else if(t.id==="met"&&T){T.met=t.checked;T.beat=0;metLoop()}
});
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.id==="minutes")render();
  else if(t.id==="guitar"){S.guitar=t.value;save();render()}
  else if(t.id==="fav"){S.favorite=t.value;save();render()}
});
render();
