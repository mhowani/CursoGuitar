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
const GT={
 espanola:{name:"Española",color:"#a0522d",detail:"Cuerdas de nailon y mástil ancho. Se toca con los dedos: clásica y flamenco.",styles:["clasica","flamenco","pop"]},
 acustica:{name:"Acústica",color:"#ff9500",detail:"Cuerdas de acero y caja grande. Con púa o con dedos: pop, cantautor, folk y blues.",styles:["pop","blues","clasica","rock"]},
 electrica:{name:"Eléctrica",color:"#ff3b30",detail:"Cuerdas de acero finas y amplificador. Con púa: rock, blues y pop.",styles:["rock","blues","pop"]}};
const GUITARS=Object.fromEntries(Object.entries(GT).map(([k,v])=>[k,v.name]));
const guitarStyles=g=>GT[g].styles;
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
const SFN={espanola:"acoustic_guitar_nylon",acustica:"acoustic_guitar_steel",electrica:"electric_guitar_clean"};
const SF={name:null,bufs:null,loading:null};
const NMAP={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function sfLoad(){
  const name=SFN[S.guitar]||SFN.espanola;if(SF.name===name)return;SF.name=name;SF.bufs=null;const mine=name;
  const a=actx();if(!a)return;
  fetch("https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM/"+name+"-mp3.js").then(r=>r.text()).then(t=>{
    const m=t.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/);if(!m)throw 0;const o=JSON.parse(m[1]),out={};
    return Promise.all(Object.keys(o).map(k=>{const mm=k.match(/^([A-G])([b#]?)(\d)$/);if(!mm)return;const midi=12*(+mm[3]+1)+NMAP[mm[1]]+(mm[2]==="#"?1:mm[2]==="b"?-1:0);
      const bin=atob(o[k].split(",")[1]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
      return a.decodeAudioData(u.buffer).then(b=>{out[midi]=b}).catch(()=>{})})).then(()=>{if(SF.name===mine&&Object.keys(out).length)SF.bufs=out})
  }).catch(()=>{SF.bufs=null});
}
function sfPlay(midi,when,dur,vol){
  const a=actx(),ks=Object.keys(SF.bufs).map(Number);let n=ks[0];ks.forEach(k=>{if(Math.abs(k-midi)<Math.abs(n-midi))n=k});
  const src=a.createBufferSource(),g=a.createGain(),t=a.currentTime+when;src.buffer=SF.bufs[n];src.playbackRate.value=Math.pow(2,(midi-n)/12);
  g.gain.setValueAtTime(vol*3,t);g.gain.setValueAtTime(vol*3,t+Math.max(dur-.15,.05));g.gain.linearRampToValueAtTime(0,t+dur);src.connect(g);g.connect(a.destination);src.start(t);src.stop(t+dur+.05);voices.push(src);
}
function pluck(midi,when,dur,vol){const a=actx();if(!a)return;sfLoad();if(SF.bufs){sfPlay(midi,when,dur,vol);return}const f=440*Math.pow(2,(midi-69)/12),t=a.currentTime+when,g=a.createGain(),lp=a.createBiquadFilter();lp.type="lowpass";lp.frequency.setValueAtTime(Math.min(6000,f*8),t);lp.frequency.exponentialRampToValueAtTime(Math.max(400,f*1.5),t+dur);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+dur);[["sawtooth",1,.6],["triangle",2,.25]].forEach(([ty,m,v])=>{const o=a.createOscillator(),og=a.createGain();o.type=ty;o.frequency.value=f*m;og.gain.value=v;o.connect(og);og.connect(lp);o.start(t);o.stop(t+dur+.05);voices.push(o)});lp.connect(g);g.connect(a.destination)}
const OPEN=[40,45,50,55,59,64];
function strum(frets,sec=1.8){voices.forEach(o=>{try{o.stop()}catch(e){}});voices=[];frets.forEach((f,i)=>{if(f!==null&&f!==undefined)pluck(OPEN[i]+f,i*.028,sec,.2)})}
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

/* ===== Diagramas de ChordLibrary (con dedos y cejilla) ===== */
function shapeSVG(sh,color="#c86428"){
  const fr=sh.frets,pos=fr.filter(x=>x>0),mx=pos.length?Math.max(...pos):0,start=mx>4?Math.min(...pos):1;
  const W=120,H=160,left=start>1?24:12,right=12,top=24,gw=W-left-right,gh=H-top-4,cs=gw/5,rh=gh/5;
  let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect x="${left}" y="${top}" width="${gw}" height="${gh}" rx="4" fill="#a5682a" fill-opacity=".09"/>`;
  for(let i=0;i<=5;i++){const nut=i===0&&start===1;s+=`<line x1="${left}" x2="${left+gw}" y1="${top+i*rh}" y2="${top+i*rh}" stroke="#000" stroke-opacity="${nut?.75:.25}" stroke-width="${nut?4:1.5}"/>`}
  for(let k=0;k<6;k++)s+=`<line x1="${left+k*cs}" x2="${left+k*cs}" y1="${top}" y2="${top+gh}" stroke="#000" stroke-opacity=".38" stroke-width="${(6-k)*.32+.7}"/>`;
  if(start>1)s+=`<text x="${left-6}" y="${top+rh/2+3}" font-size="10" font-weight="700" text-anchor="end" fill="#5d6472">${start}</text>`;
  if(sh.barre){const idx=fr.map((f,k)=>f===sh.barre?k:-1).filter(k=>k>=0),r=sh.barre-start+1;if(idx.length&&r>=1&&r<=5){const x1=left+Math.min(...idx)*cs,x2=left+Math.max(...idx)*cs;s+=`<rect x="${x1-8}" y="${top+(r-.5)*rh-8}" width="${x2-x1+16}" height="16" rx="8" fill="${color}" fill-opacity=".85"/>`}}
  fr.forEach((f,k)=>{const x=left+k*cs;if(f===0)s+=`<circle cx="${x}" cy="${top-10}" r="5" fill="none" stroke="#34c759" stroke-width="1.6"/>`;else if(f===null)s+=`<text x="${x}" y="${top-6}" font-size="13" font-weight="700" text-anchor="middle" fill="#5d6472">×</text>`;else{const r=f-start+1;if(r>=1&&r<=5){const y=top+(r-.5)*rh;s+=`<circle cx="${x}" cy="${y}" r="9" fill="${color}"/>`+(sh.fingers[k]?`<text x="${x}" y="${y+3.5}" font-size="10" font-weight="700" text-anchor="middle" fill="#fff">${sh.fingers[k]}</text>`:"")}}});
  return s+"</svg>";
}
function chordFig(name,color){
  const sh=SHAPES[name];
  if(sh)return `<button class="chordcard" data-act="hear" data-frets='${JSON.stringify(sh.frets)}' style="padding:.6rem"><b>${esc(sh.name)}</b><span class="tiny muted" style="display:block">${esc(sh.spanish)}</span>${shapeSVG(sh,color)}${sh.barre?`<span class="tiny muted">Cejilla en el traste ${sh.barre}</span>`:""}</button>`;
  const c=chordByName(name);if(!c)return"";
  return `<button class="chordcard" data-act="hear" data-frets='${JSON.stringify(c.frets)}' style="padding:.6rem"><b>${esc(c.name)}</b>${neckSVG(c,color)}</button>`;
}

/* ===== Ejercicios (Exercise.swift): tablatura y reproducción ===== */
const EXS={};
const exById=id=>EXERCISES.find(e=>e.id===id);
function exBars(ex){return ex.notation.split("|").map(b=>b.trim().split(/\s+/).filter(Boolean).map(t=>{const[n,d]=t.split(":");return{d:+d,notes:n==="R"?[]:n.split("+").map(x=>{const[a,b]=x.split(".");return{s:+a,f:+b}})}}))}
function exTab(ex){
  const bars=exBars(ex),L="e B G D A E".split(" ");const lines=[0,1,2,3,4,5].map(i=>L[i]+"|");
  bars.forEach(b=>{b.forEach(ev=>{const w=Math.max(2,Math.min(ev.d,4)+1);for(let i=0;i<6;i++){const n=ev.notes.find(x=>x.s===i+1);let t=n?String(n.f):"";lines[i]+=t+"-".repeat(Math.max(w-t.length,0))}});for(let i=0;i<6;i++)lines[i]+="|"});
  return lines.join("\n");
}
function exCard(id){
  const ex=exById(id);if(!ex)return"";const st=EXS[id]||(EXS[id]={tempo:ex.tempo,play:false}),n=exBars(ex).length;
  return `<div class="card" id="ex-${id}"><b>♪ ${esc(ex.title)}</b><p class="small muted">${esc(ex.detail)}</p><div class="tiny muted">${n} compases · tablatura</div>
  <pre class="tab">${exTab(ex)}</pre>
  <div class="row" style="gap:.6rem;margin-top:.5rem"><span class="small">Tempo</span><button class="btn" data-act="extempo" data-id="${id}" data-d="-5">−</button><b>${st.tempo} bpm</b><button class="btn" data-act="extempo" data-id="${id}" data-d="5">+</button>
  <button class="btn pri" data-act="explay" data-id="${id}">${st.play?"■ Parar":"▶ Escuchar"}</button></div></div>`;
}
function exStop(id){const st=EXS[id];if(!st)return;clearTimeout(st.to);st.play=false;voices.forEach(o=>{try{o.stop()}catch(e){}});voices=[]}
function exRefresh(id){const el=$("ex-"+id);if(el)el.outerHTML=exCard(id)}
function exPlay(id){
  const ex=exById(id),st=EXS[id];exStop(id);st.play=true;actx();
  const u=60/st.tempo/4;let t=0;
  exBars(ex).forEach(b=>b.forEach(ev=>{ev.notes.forEach((n,i)=>pluck(OPEN[6-n.s]+n.f,t*u+(ev.notes.length>2?i*.018:0),Math.max(ev.d*u,.15),.2));t+=ev.d}));
  st.to=setTimeout(()=>{st.play=false;exRefresh(id)},t*u*1000+300);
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
  parse();stopTimer();renderNav();stopTuner();stopTools();Object.keys(EXS).forEach(exStop);
  const m=$("view");m.className=route[0]==="acordes"?"wide":"";
  const r=route[0];
  m.innerHTML=r==="curso"?vCourse():r==="estilo"?vStyle(route[1]):r==="leccion"?vLesson(route[1]):r==="acordes"?vChords():r==="progreso"?vProgress():r==="ayuda"?vHelp():r==="herramienta"?vTool(route[1]):r==="laminas"?vSheets():vToday();
  window.scrollTo(0,0);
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
   <p class="small muted" style="margin:0 0 .4rem">${GT[S.guitar].detail}</p>
   <div class="row between"><span>Estilo favorito (fines de semana)</span><select id="fav">${STYLE_ORDER.filter(s=>s!=="fundamentos").map(k=>`<option value="${k}" ${k===S.favorite?"selected":""}>${STYLES[k].name}</option>`).join("")}</select></div>
   ${S.level===0?`<p class="small muted" style="margin-top:.6rem">Estás en la Fase 0: unas 12 horas para conocer tu guitarra, afinar, leer tablatura y tocar tus primeros acordes. Los estilos empiezan en el Nivel 1.</p>`:""}</div></div>`;
}

/* ===== Curso ===== */
function vCourse(){
  const tools=[["afinador","Afinador","Micrófono en tiempo real","🎚","#30b0c7","#007aff"],["diapason","Diapasón","Notas del mástil y juego","🎸","#5856d6","#af52de"],["rasgueo","Rasgueo","Patrones rítmicos y BPM","🥁","#ff9500","#ff2d55"],["oido","Oído y ritmo","Entrenamiento interactivo","👂","#34c759","#00c7be"]];
  return `<h1 class="title">Curso</h1><div class="col">
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">${tools.map(t=>`<a class="tool" href="#/herramienta/${t[0]}" style="background:linear-gradient(135deg,${t[4]},${t[5]})"><span style="font-size:1.6rem">${t[3]}</span><span>${t[1]}<small>${t[2]}</small></span></a>`).join("")}
   <a class="tool" href="#/laminas" style="background:linear-gradient(135deg,#ff2d55,#ff9500)"><span style="font-size:1.6rem">🖨</span><span>Láminas A3<small>Notas del diapasón y póster</small></span></a></div>
  <a class="banner" href="circulo.html" style="background:linear-gradient(90deg,#2e2b40,#6e6e6e)"><span style="font-size:2rem">◎</span><span><b>Círculo de quintas</b><small>Gira el agrupador, mira los acordes en el mástil y practica progresiones.</small></span></a>
  <div class="grid">${STYLE_ORDER.map(s=>{const ls=lessonsOf(s,null,null,S.guitar),n=ls.filter(l=>S.done[l.id]).length,rec=s!=="fundamentos"&&GT[S.guitar].styles.includes(s);
   return `<a class="stile" href="#/estilo/${s}" style="background:${grad(s)}"><div class="row between"><span class="ic">${STYLES[s].ic}</span>${rec?'<span title="Recomendado para tu guitarra">★</span>':""}</div><div><h3>${STYLES[s].name}</h3><div class="small" style="opacity:.9">${n} de ${ls.length} lecciones</div><div class="bar"><i style="width:${ls.length?n/ls.length*100:0}%"></i></div></div></a>`}).join("")}</div></div>`;
}
function vStyle(id){
  const st=STYLES[id];if(!st)return"";const all=lessonsOf(id,null,null,S.guitar),next=all.find(l=>!S.done[l.id]),dc=all.filter(l=>S.done[l.id]).length;
  let h=`<a class="back" href="#/curso">‹ Curso</a><div class="hero" style="background:${grad(id)};margin-bottom:1.2rem"><div class="row between"><span style="font-size:2.4rem">${st.ic}</span><b style="font-size:1.8rem">${dc}/${all.length}</b></div><p style="margin:.4rem 0">${st.summary}</p>${id!=="fundamentos"?`<div class="small" style="font-weight:700">🎸 Guitarra recomendada: ${Object.keys(GT).filter(g=>GT[g].styles.includes(id)).map(g=>GUITARS[g]).join(", ")}</div>`:""}<div class="bar"><i style="width:${all.length?dc/all.length*100:0}%"></i></div></div>`;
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
  const chords=l.chords;
  return `<a class="back" href="#/estilo/${l.style}">‹ ${st.name}</a><div class="col">
  <div class="hero" style="background:${grad(l.style)}"><div class="small" style="font-weight:700">${KINDS[l.kind].ic} ${st.name} · ${LEVELS[l.level].name} · ${KINDS[l.kind].name}</div><h2 style="margin:.4rem 0">${esc(l.goal)}</h2><div class="small">🕑 Unos ${l.minutes} minutos</div></div>
  <div class="card"><div class="row between"><b>Pasos</b><span class="muted small">${ck.length} de ${l.steps.length}</span></div><div class="bar dark" style="margin-bottom:.4rem"><i style="width:${ck.length/l.steps.length*100}%;background:${all?"#34c759":st.color}"></i></div>
   ${l.steps.map((s,i)=>{const c=ck.includes(i);return `<button class="step ${c?"done":""}" data-act="step" data-lesson="${id}" data-i="${i}"><div class="c" style="background:${c?"#34c759":st.color}">${c?"✓":i+1}</div><span>${esc(s)}</span></button>`}).join("")}
   <p class="small ${all?"":"muted"}" style="${all?"color:#34c759;":""}margin-top:.4rem">${all?"🎉 ¡Todos los pasos hechos! Márcala como completada abajo.":"Toca cada paso cuando lo hayas hecho."}</p></div>
  ${chords.length?`<div class="card"><b>Acordes de esta lección</b><div class="chords" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr));margin-top:.6rem">${chords.map(c=>chordFig(c,st.color)).join("")}</div><p class="small muted">Las líneas verticales son las cuerdas (la 6.ª a la izquierda) y las horizontales, los trastes. Los números dentro de los puntos son los dedos (1 índice … 4 meñique). Toca cada diagrama para oírlo.</p></div>`:""}
  ${l.exercise?exCard(l.exercise):""}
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
  const gl=LESSONS.filter(l=>fits(l,S.guitar)),dn=gl.filter(l=>S.done[l.id]).length,lv=LEVELS[S.level],hl=hoursInLevel();
  const tile=(ic,col,v,l)=>`<div class="tile" style="background:${rgba(col,.12)}"><div style="font-size:1.4rem">${ic}</div><b>${v}</b><span class="small muted">${l}</span></div>`;
  const recent=S.sessions.map((x,i)=>({x,i})).sort((a,b)=>b.x.date-a.x.date).slice(0,30);
  const fd=d=>{d=new Date(d);return d.toLocaleDateString("es-ES",{day:"numeric",month:"short"})+", "+d.toLocaleTimeString("es-ES",{hour:"2-digit",minute:"2-digit"})};
  return `<h1 class="title">Progreso</h1><div class="col"><div class="tiles">${tile("🔥","#ff9500",streak(),"días seguidos")}${tile("🕑","#007aff",(totalMinutes()/60).toFixed(1),"horas totales")}${tile("✅","#34c759",dn+"/"+gl.length,"lecciones")}</div>
  <div class="card"><b>Nivel: ${lv.name} de ~${lv.hours} h</b><div class="small muted" style="margin:.3rem 0">${hl.toFixed(1)} h en este nivel</div><div class="bar dark"><i style="width:${Math.min(100,hl/lv.hours*100)}%;background:var(--accent)"></i></div>${hl>=lv.hours?`<p class="small" style="color:#34c759;margin-top:.5rem">🎉 Ya has practicado las horas previstas para este nivel. Si te sientes preparado, sube al siguiente en la pestaña Hoy.</p>`:""}</div>
  <div class="card"><b>Por ruta</b>${STYLE_ORDER.map(s=>{const ls=lessonsOf(s,null,null,S.guitar),n=ls.filter(l=>S.done[l.id]).length;return `<div style="margin:.7rem 0"><div class="row between"><span>${STYLES[s].ic} ${STYLES[s].name}</span><span class="small muted">${n}/${ls.length}</span></div><div class="bar dark"><i style="width:${ls.length?n/ls.length*100:0}%;background:${STYLES[s].color}"></i></div></div>`}).join("")}</div>
  <div class="card"><b>Últimas sesiones</b>${recent.length?recent.map(({x,i})=>`<div class="row between" style="padding:.35rem 0;border-bottom:1px solid var(--border)"><span>${esc(x.note||"Práctica")}<span class="small muted"> · ${x.minutes} min</span><div class="tiny muted">${fd(x.date)}</div></span><button class="btn" data-act="delsess" data-i="${i}" aria-label="Borrar">🗑</button></div>`).join(""):'<p class="muted small">Todavía no hay sesiones. Empieza desde la pestaña Hoy.</p>'}</div>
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
const A3={tab:"fret"};
const A3ROWS=[["1ª","E4","329.6 Hz",["F4","F#4","G4","G#4","A4"],"#ff2d55"],["2ª","B3","246.9 Hz",["C4","C#4","D4","D#4","E4"],"#ff9500"],["3ª","G3","196.0 Hz",["G#3","A3","A#3","B3","C4"],"#34c759"],["4ª","D3","146.8 Hz",["D#3","E3","F3","F#3","G3"],"#30b0c7"],["5ª","A2","110.0 Hz",["A#2","B2","C3","C#3","D3"],"#007aff"],["6ª","E2","82.4 Hz",["F2","F#2","G2","G#2","A2"],"#5856d6"]];
function vSheets(){
  const fret=A3.tab==="fret";
  const guide=(sy,t,d,c)=>`<div style="padding:14px;border-radius:14px;background:${rgba(c,.08)}"><div style="font-size:1.8rem;font-weight:800;color:${c}">${sy}</div><b class="small">${t}</b><div class="small muted">${d}</div></div>`;
  const body=fret?`<div class="card a3" style="border:1.5px solid rgba(88,86,214,.25)"><div class="tiny" style="font-family:monospace;font-weight:700;color:#5856d6">LÁMINA A3 · AFINACIÓN ESTÁNDAR Y PRIMEROS TRASTES</div><h2 style="margin:.2rem 0">Mapa de referencia del diapasón (Trastes 0 a 5)</h2><p class="small muted">Cuerdas ordenadas de 1ª (aguda, arriba en tablatura) a 6ª (grave, abajo).</p>
   <div class="a3row muted tiny" style="font-weight:700;margin-top:1rem"><span>Cuerda</span><span style="text-align:center">Aire</span>${[1,2,3,4,5].map(f=>`<span style="text-align:center;font-family:monospace">T${f}</span>`).join("")}</div>
   ${A3ROWS.map(r=>`<div class="a3row" style="margin:.5rem 0"><span class="tiny" style="font-variant-numeric:tabular-nums">${r[0]} · ${r[2]}</span><b style="background:${r[4]};color:#fff;border-radius:8px;height:36px;display:flex;align-items:center;justify-content:center;font-family:monospace">${r[1]}</b>${r[3].map(n=>`<span style="background:rgba(120,120,128,.08);border-radius:8px;height:36px;display:flex;align-items:center;justify-content:center;font-family:monospace;font-weight:500">${n}</span>`).join("")}</div>`).join("")}
   <hr style="border:0;border-top:1px solid var(--border);margin:1rem 0"><p class="small muted">Consejo de estudio: toca cada cuerda al aire comprobando en el afinador y localiza octavas y notas naturales antes de memorizar acordes complejos.</p></div>`
  :`<div class="card a3" style="border:1.5px solid rgba(255,149,0,.25)"><div class="tiny" style="font-family:monospace;font-weight:700;color:#ff9500">LÁMINA A3 · GUÍA VISUAL DE RASGUEO Y PULSO</div><h2 style="margin:.2rem 0">Signos de mano derecha y compás</h2><p class="small muted">Mantén el movimiento pendular continuo de la muñeca aunque no golpees en todos los tiempos.</p>
   <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;margin:1rem 0">${guide("↓","Golpe hacia abajo","Con yema/uña del índice o pulgar de grave a agudo.","#007aff")}${guide("↑","Golpe hacia arriba","Ligero, de agudo a grave, sin forzar las cuerdas.","#30b0c7")}${guide("✕","Apagado percutido","Silencio seco justo al golpear con palma o mano izquierda.","#ff9500")}${guide("·","Silencio / aire","El brazo sigue el pulso pero no toca las cuerdas.","#af52de")}</div>
   <b>Patrón base 4/4 (en corcheas)</b><div class="row" style="flex-wrap:nowrap;gap:8px;margin-top:.5rem">${[["1","↓"],["y","↓"],["2","↑"],["y","↑"],["3","↓"],["y","↑"],["4","↓"],["y","↑"]].map(p=>`<div style="flex:1;min-width:0;text-align:center;padding:10px 0;border-radius:10px;background:rgba(255,149,0,.12)"><div class="tiny muted" style="font-family:monospace">${p[0]}</div><b style="font-size:1.2rem">${p[1]}</b></div>`).join("")}</div></div>`;
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Láminas A3</h1><div class="col"><div class="seg"><button class="${fret?"on":""}" data-act="a3tab" data-v="fret">Mástil y afinación</button><button class="${fret?"":"on"}" data-act="a3tab" data-v="strum">Rasgueo y ritmo</button></div>
  <div class="row between noprint"><span class="small muted">📄 Formato de referencia A3 (297 × 420 mm)</span><button class="btn pri" data-act="a3print">🖨 Imprimir / PDF</button></div>${body}
  <p class="small muted noprint">También tienes las láminas ilustradas: <a class="link" href="assets/notas-del-diapason.jpg" target="_blank">Notas del diapasón</a> · <a class="link" href="assets/poster-educativo.jpg" target="_blank">Póster educativo</a></p></div>`;
}

/* ===== Herramientas ===== */
function vTool(t){return t==="afinador"?vTuner():t==="diapason"?vFret():t==="rasgueo"?vStrum():t==="oido"?vEar():""}

/* ===== Afinador (TunerView.swift + PitchDetector.swift) ===== */
const GST=[{id:6,name:"6.ª Mi",sci:"E2",f:82.41},{id:5,name:"5.ª La",sci:"A2",f:110},{id:4,name:"4.ª Re",sci:"D3",f:146.83},{id:3,name:"3.ª Sol",sci:"G3",f:196},{id:2,name:"2.ª Si",sci:"B3",f:246.94},{id:1,name:"1.ª Mi",sci:"E4",f:329.63}];
const TU={on:false,sel:null,reading:null,err:null,recent:[],ctx:null,stream:null,iv:null,an:null};
const cents=(f,r)=>f>0&&r>0?1200*Math.log2(f/r):0;
function vTuner(){return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Afinador</h1><div class="col" id="tuner">${tunerBody()}</div>`}
function tunerBody(){
  const r=TU.reading,on=TU.on;
  let head;
  if(r&&on)head=`<div class="row" style="justify-content:center;align-items:baseline;gap:.6rem"><b style="font-size:1.8rem">${r.t.name}</b><span class="muted" style="font-family:monospace">(${r.t.sci})</span></div><div style="font-family:monospace;color:${r.ok?"#34c759":"var(--muted,#8a8f98)"}">${r.f.toFixed(1)} Hz · ${(r.c>=0?"+":"")+Math.round(r.c)} cents</div>`;
  else head=`<b style="font-size:1.4rem">${TU.sel?TU.sel.name:"Modo automático"}</b><p class="muted small" style="margin:.3rem 0 0">${on?"Toca una cuerda al aire cerca del micrófono…":"Pulsa «Activar micrófono» para empezar a afinar."}</p>`;
  const cl=Math.max(-50,Math.min(50,on?(r?r.c:0):0)),pos=(cl+50)/100,ok=on&&r&&r.ok,col=!on?"#8e8e93":ok?"#34c759":"#ff9500";
  const st=!on?"Afinador en espera":!r?"Escuchando…":ok?"Afinada":cl<0?"Un poco baja — sube tensión":"Un poco alta — baja tensión";
  return `<div class="card" style="text-align:center"><div class="small muted">Afinación estándar</div>${head}</div>
  <div class="card" style="text-align:center"><b style="color:${col}">${st}</b>
   <div style="position:relative;height:28px;margin:1rem 0"><div style="position:absolute;left:0;right:0;top:9px;height:10px;border-radius:5px;background:rgba(120,120,128,.16)"></div><div style="position:absolute;left:44%;width:12%;min-width:18px;top:7px;height:14px;border-radius:7px;background:rgba(52,199,89,.28);transform:translateX(0)"></div><div style="position:absolute;top:2px;width:24px;height:24px;border-radius:50%;background:${col};box-shadow:0 1px 3px rgba(0,0,0,.35);left:calc(${pos*100}% - ${pos*24}px)"></div></div>
   <div class="row between tiny muted" style="font-family:monospace"><span>♭ Grave (-50¢)</span><b>En punto (0¢)</b><span>♯ Agudo (+50¢)</span></div></div>
  <div class="card"><div class="row between"><b>Cuerda objetivo</b>${TU.sel?'<button class="btn" data-act="tsel" data-i="-1">Auto</button>':""}</div>
   <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(95px,1fr));gap:.6rem;margin-top:.7rem">
   <button class="opt ${TU.sel?"":"sel"}" data-act="tsel" data-i="-1"><b>Auto</b><br><span class="tiny">Detectar</span></button>${GST.map((g,i)=>`<button class="opt ${TU.sel===g?"sel":""}" data-act="tsel" data-i="${i}"><b>${g.name}</b><br><span class="tiny">${g.f.toFixed(1)} Hz</span></button>`).join("")}</div></div>
  <button class="btn pri" style="${on?"background:#ff3b30":""}" data-act="tuner">${on?"🎙 Detener afinador":"🎤 Activar micrófono"}</button>
  ${TU.err?`<div class="tint" style="background:rgba(255,149,0,.12);border-color:rgba(255,149,0,.3)">⚠️ ${TU.err}</div>`:""}`;
}
function tunerDraw(){const e=$("tuner");if(e)e.innerHTML=tunerBody()}
function stopTuner(){if(TU.iv){clearInterval(TU.iv);TU.iv=null}if(TU.stream){try{TU.stream.getTracks().forEach(t=>t.stop())}catch(e){}TU.stream=null}if(TU.src){try{TU.src.disconnect()}catch(e){}TU.src=null}TU.on=false;TU.reading=null;TU.recent=[]}
async function startTuner(){
  TU.err=null;
  try{
    const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const a=actx();TU.stream=st;TU.src=a.createMediaStreamSource(st);const an=a.createAnalyser();an.fftSize=4096;TU.src.connect(an);TU.on=true;const buf=new Float32Array(an.fftSize);
    TU.iv=setInterval(()=>{an.getFloatTimeDomainData(buf);const f=yin(buf.subarray(buf.length-2048),a.sampleRate);if(f)tunerFeed(f)},50);
  }catch(e){TU.on=false;TU.err=e&&e.name==="NotAllowedError"?"Permiso de micrófono denegado. Actívalo en los ajustes del navegador para usar el afinador.":"No se pudo iniciar el micrófono: "+(e&&e.message||e)}
  tunerDraw();
}
function tunerFeed(f){
  TU.recent.push(f);if(TU.recent.length>5)TU.recent.shift();const sm=[...TU.recent].sort((a,b)=>a-b)[TU.recent.length>>1];
  const t=TU.sel||GST.reduce((m,g)=>Math.abs(cents(sm,g.f))<Math.abs(cents(sm,m.f))?g:m,GST[0]),c=cents(sm,t.f);
  TU.reading={f:sm,t,c,ok:Math.abs(c)<=6};tunerDraw();
}
function yin(b,sr){
  const N=b.length;let ss=0;for(let i=0;i<N;i++)ss+=b[i]*b[i];if(Math.sqrt(ss/N)<.012)return null;
  const minLag=Math.max(1,Math.floor(sr/420)),maxLag=Math.min(N-1,Math.floor(sr/65));if(maxLag<=minLag)return null;
  const d=new Float64Array(maxLag+1);for(let l=minLag;l<=maxLag;l++){let s=0;for(let i=0;i<N-l;i++){const x=b[i]-b[i+l];s+=x*x}d[l]=s}
  const c=new Float64Array(maxLag+1).fill(1);let run=0;for(let l=1;l<=maxLag;l++){run+=d[l];if(run>0)c[l]=d[l]*l/run}
  let best=-1,l=minLag;while(l<maxLag){if(c[l]<.15){while(l+1<maxLag&&c[l+1]<c[l])l++;best=l;break}l++}
  if(best<0){let mv=Infinity;for(let k=minLag;k<=maxLag;k++)if(c[k]<mv){mv=c[k];best=k}}
  if(best<=0)return null;let r=best;if(best>minLag&&best<maxLag){const y0=c[best-1],y1=c[best],y2=c[best+1],den=2*(y0-2*y1+y2),dl=Math.abs(den)>1e-9?(y0-y2)/den:0;r=best+Math.max(-.5,Math.min(.5,dl))}
  const f=sr/r;return f>=65&&f<=420?f:null;
}

/* ===== Diapasón (FretboardGameView.swift) ===== */
const NOTE_N=["Do","Do#","Re","Re#","Mi","Fa","Fa#","Sol","Sol#","La","La#","Si"],OPEN_MIDI={1:64,2:59,3:55,4:50,5:45,6:40},MARK=[3,5,7,9,12];
const FG={mode:"explore",sel:null,hl:true,target:null,score:0,streak:0,fb:null,wrong:null};
const fnote=(s,f)=>{const m=OPEN_MIDI[s]+f;return{id:`s${s}-f${f}`,s,f,name:NOTE_N[m%12],midi:m,label:f===0?`${NOTE_N[m%12]} (aire)`:`${NOTE_N[m%12]} · T${f}`}};
function fPick(){const pool=[];for(let s=6;s>=1;s--)for(let f=0;f<=12;f++)pool.push(fnote(s,f));const c=pool.filter(n=>!FG.target||n.name!==FG.target.name);const a=c.length?c:pool;FG.target=a[Math.floor(Math.random()*a.length)]}
function vFret(){
  if(!FG.target)fPick();
  const ex=FG.mode==="explore",seg=`<div class="seg" style="margin-bottom:1rem"><button class="${ex?"on":""}" data-act="fmode" data-v="explore">Explorar</button><button class="${ex?"":"on"}" data-act="fmode" data-v="quiz">Juego de notas</button></div>`;
  const head=ex?`<div class="card row between"><div><b>Diapasón interactivo (Trastes 0–12)</b><div class="small muted">Toca cualquier cuerda al aire o traste para ver su nota.</div></div><label class="row small muted" style="gap:.4rem"><input type="checkbox" id="fhl" ${FG.hl?"checked":""}> Resaltar iguales</label></div>`
   :`<div class="card"><div class="row between"><b style="color:#34c759">✅ Aciertos: ${FG.score}</b><b style="color:#ff9500">🔥 Racha: ${FG.streak}</b><button class="btn" data-act="fnext">Nueva nota</button></div><div style="text-align:center;margin:.6rem 0"><div class="small muted">Encuentra en el mástil:</div><b style="font-size:2.4rem">${FG.target.name}</b></div>${FG.fb?`<p style="text-align:center;font-weight:600;color:${FG.fb.startsWith("¡Bien")?"#34c759":"#ff9500"}">${esc(FG.fb)}</p>`:""}</div>`;
  const cell=n=>{const isSel=FG.sel&&FG.sel.id===n.id,same=ex&&FG.hl&&FG.sel&&FG.sel.name===n.name,wr=FG.wrong===n.id,open=n.f===0;
   const bg=wr?"rgba(255,59,48,.25)":isSel?"var(--accent)":same?"var(--accent-soft)":open?"rgba(120,120,128,.1)":"rgba(120,120,128,.03)";
   let lab="";if(ex&&(isSel||same||open))lab=`<span class="flab" style="background:${isSel?"var(--accent)":"rgba(120,120,128,.18)"};color:${isSel?"#fff":"inherit"}">${n.name}</span>`;else if(!ex&&wr)lab=`<span style="color:#ff3b30;font-size:.7rem;font-weight:700">${n.name}</span>`;
   return `<button class="fcell" data-act="ftap" data-s="${n.s}" data-f="${n.f}" style="background:${bg};border:${open?2:.8}px solid rgba(120,120,128,.25)"><i style="height:${n.s*.45+.8}px"></i>${lab}</button>`};
  let rows=`<div class="frow"><span class="fh">Aire</span>${[1,2,3,4,5,6,7,8,9,10,11,12].map(f=>`<span class="fh" style="${MARK.includes(f)?"font-weight:800;color:inherit":""}">${f}</span>`).join("")}</div>`;
  for(let st=1;st<=6;st++)rows+=`<div class="frow">${[0,1,2,3,4,5,6,7,8,9,10,11,12].map(f=>cell(fnote(st,f))).join("")}</div>`;
  const card=ex&&FG.sel?`<div class="tint" style="background:var(--accent-soft)"><b>${FG.sel.name} (MIDI ${FG.sel.midi})</b><div class="small muted">Cuerda ${FG.sel.s} · ${FG.sel.f===0?"Al aire":"Traste "+FG.sel.f}</div></div>`:"";
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Diapasón</h1><div class="col">${seg}${head}<div class="fboard">${rows}</div>${card}</div>`;
}
function fTap(s,f){const n=fnote(s,f);
  if(FG.mode==="explore"){FG.sel=n;return}
  if(n.name===FG.target.name){FG.wrong=null;FG.score++;FG.streak++;FG.fb=`¡Bien! ${n.label} es ${FG.target.name}.`;fPick()}
  else{FG.wrong=n.id;FG.streak=0;FG.fb=`Ahí hay ${n.name} (${n.label}). Busca ${FG.target.name}.`}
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

/* ===== Rasgueo (StrummingPatternsView.swift) ===== */
const SP=[
 {id:"pop-4-4-basico",title:"Pop / Folk esencial",tag:"Pop · Acústica",bpm:80,tip:"Mantén la muñeca relajada: el brazo sube y baja constante aunque en algún paso no golpees las cuerdas.",st:"DDUUDUDU",ac:[1,0,0,0,1,0,0,0]},
 {id:"balada-suave",title:"Balada con respiro",tag:"Pop · Canción",bpm:72,tip:"Deja sonar el golpe inicial del tiempo 1 y entra suave en el «y» del 2.",st:"D.DUDDUU",ac:[1,0,0,0,1,0,0,0]},
 {id:"percusivo-rock",title:"Rasgueo percutido",tag:"Rock · Pop",bpm:92,tip:"Apaga las cuerdas con el canto de la palma o con los dedos de la mano izquierda justo al bajar.",st:"DUXUDUXU",ac:[1,0,1,0,1,0,1,0]},
 {id:"rumba-impulso",title:"Impulso rumbero",tag:"Flamenco · Pop",bpm:96,tip:"Combina el golpe hacia abajo y el apagado seco para dar empuje rítmico sin acelerar.",st:"DXUDUDUU",ac:[1,1,0,0,0,1,0,0]}];
const SL=["1","y","2","y","3","y","4","y"],SG={D:["↓","Abajo"],U:["↑","Arriba"],X:["✕","Apagado"],".":["·","Silencio"]};
let SPS={i:0,bpm:80,play:false,step:-1,iv:null};
function stopTools(){if(SPS.iv){clearInterval(SPS.iv);SPS.iv=null}SPS.play=false;SPS.step=-1;if(ER.iv){clearInterval(ER.iv);ER.iv=null}ER.run=false}
function vStrum(){
  const p=SP[SPS.i];
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Patrones de rasgueo</h1><div class="col">
  <div class="row" style="overflow-x:auto;flex-wrap:nowrap">${SP.map((x,i)=>`<button class="chip ${i===SPS.i?"on":""}" data-act="spsel" data-i="${i}">${x.title}</button>`).join("")}</div>
  <div class="card"><div class="row between"><div><b style="font-size:1.2rem">${p.title}</b><div class="small muted">Compás 4/4 · ${p.tag}</div></div><button class="btn pri" data-act="spplay" id="spbtn">${SPS.play?"⏸ Pausar":"▶ Practicar"}</button></div>
   <div class="strum">${[...p.st].map((c,i)=>`<div class="sstep" id="ss${i}"><span class="small muted" style="display:flex;align-items:center;gap:.25rem">${SL[i]}${p.ac[i]?'<i class="dot on"></i>':""}</span><b style="font-size:1.6rem">${SG[c][0]}</b><span class="tiny muted">${SG[c][1]}</span></div>`).join("")}</div>
   <p class="small muted">${p.tip}</p></div>
  <div class="card"><div class="row between"><b>Velocidad</b><b id="spbpm">${SPS.bpm} BPM</b></div><input type="range" id="spslider" min="40" max="160" step="2" value="${SPS.bpm}" style="width:100%"></div>
  <div class="row small muted" style="gap:1rem"><span>↓ Abajo</span><span>↑ Arriba</span><span>✕ Apagado</span></div></div>`;
}
function spTick(){SPS.step=(SPS.step+1)%8;document.querySelectorAll(".sstep").forEach((e,i)=>e.classList.toggle("act",i===SPS.step))}
function spStart(){clearInterval(SPS.iv);SPS.play=true;SPS.step=7;spTick();SPS.iv=setInterval(spTick,60000/Math.max(40,SPS.bpm)/2)}
function spStop(){clearInterval(SPS.iv);SPS.iv=null;SPS.play=false;SPS.step=-1;document.querySelectorAll(".sstep").forEach(e=>e.classList.remove("act"))}

/* ===== Oído y ritmo (EarAndRhythmGamesView.swift) ===== */
const EN=[["Do (C4)",261.63],["Re (D4)",293.66],["Mi (E4)",329.63],["Sol (G4)",392],["La (A4)",440]];
const ER={tab:"ear",score:0,streak:0,fb:"Escucha la nota y elige cuál es.",target:null,rs:0,rst:0,rfb:"Pulsa «Golpear» solo en los pulsos marcados.",pat:null,beat:0,run:false,iv:null};
function newPat(){let p=[0,1,2,3].map(()=>Math.random()<.5);if(!p.some(x=>x))p[0]=true;ER.pat=p;ER.beat=0}
function tone(f){const a=actx();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.3,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.55);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.6)}
function vEar(){
  if(!ER.pat)newPat();
  const seg=`<div class="seg" style="margin-bottom:1rem"><button class="${ER.tab==="ear"?"on":""}" data-act="ertab" data-v="ear">Oído</button><button class="${ER.tab==="rhythm"?"on":""}" data-act="ertab" data-v="rhythm">Ritmo</button></div>`;
  const body=ER.tab==="ear"?`<div class="row" style="gap:1.2rem"><b>✅ Aciertos: ${ER.score}</b><b>🔥 Racha: ${ER.streak}</b></div><div class="card"><b>Reconocimiento de nota</b><div style="margin:.7rem 0"><button class="btn pri" data-act="erplay">🔊 Escuchar nota</button></div><p>${ER.fb}</p><div class="row">${EN.map((n,i)=>`<button class="btn" data-act="eranswer" data-i="${i}">${n[0]}</button>`).join("")}</div></div>`
  :`<div class="row" style="gap:1.2rem"><b>🎵 Puntos: ${ER.rs}</b><b>🔥 Racha: ${ER.rst}</b><button class="btn" data-act="ernew">Nuevo compás</button></div><div class="card"><div class="row" style="justify-content:space-around">${ER.pat.map((h,i)=>`<div class="rbeat ${i===ER.beat&&ER.run?"act":""}" id="rb${i}"><span class="small">Pulso ${i+1}</span><div style="font-size:1.6rem">${h?"👆":"◌"}</div></div>`).join("")}</div><p id="rfb">${ER.rfb}</p>
   <div class="row"><button class="btn pri" data-act="erstart">${ER.run?"■ Detener pulso":"▶ Iniciar pulso (75 BPM)"}</button><button class="btn" data-act="ertap" ${ER.run?"":"disabled"}>👆 Golpear</button></div></div>`;
  return `<a class="back" href="#/curso">‹ Curso</a><h1 class="title">Oído y ritmo</h1><div class="col">${seg}${body}</div>`;
}
function erRedraw(){const v=$("view");if(v)v.innerHTML=vEar()}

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
  else if(a==="tuner"){if(TU.on){stopTuner();tunerDraw()}else startTuner()}
  else if(a==="tsel"){const i=+b.dataset.i;TU.sel=i<0?null:GST[i];TU.recent=[];TU.reading=null;tunerDraw()}
  else if(a==="fmode"){FG.mode=b.dataset.v;FG.fb=null;FG.wrong=null;if(FG.mode==="quiz"&&!FG.target)fPick();$("view").innerHTML=vFret()}
  else if(a==="ftap"){fTap(+b.dataset.s,+b.dataset.f);$("view").innerHTML=vFret()}
  else if(a==="fnext"){fPick();$("view").innerHTML=vFret()}
  else if(a==="a3tab"){A3.tab=b.dataset.v;$("view").innerHTML=vSheets()}
  else if(a==="a3print")window.print();
  else if(a==="delsess"){S.sessions.splice(+b.dataset.i,1);save();render()}
  else if(a==="extempo"){const st=EXS[b.dataset.id];st.tempo=Math.min(160,Math.max(40,st.tempo+ +b.dataset.d));const w=st.play;exStop(b.dataset.id);exRefresh(b.dataset.id);if(w){exPlay(b.dataset.id);exRefresh(b.dataset.id)}}
  else if(a==="explay"){const id=b.dataset.id,st=EXS[id];if(st.play){exStop(id)}else exPlay(id);exRefresh(id)}
  else if(a==="spsel"){const w=SPS.play;spStop();SPS.i=+b.dataset.i;SPS.bpm=SP[SPS.i].bpm;$("view").innerHTML=vStrum();if(w)spStart(),$("spbtn").textContent="⏸ Pausar"}
  else if(a==="spplay"){if(SPS.play){spStop();b.textContent="▶ Practicar"}else{spStart();b.textContent="⏸ Pausar"}}
  else if(a==="ertab"){stopTools();ER.tab=b.dataset.v;erRedraw()}
  else if(a==="erplay"){ER.target=Math.floor(Math.random()*EN.length);tone(EN[ER.target][1])}
  else if(a==="eranswer"){if(ER.target===null){ER.fb="Primero pulsa «Escuchar nota».";erRedraw();return}const i=+b.dataset.i;if(i===ER.target){ER.score++;ER.streak++;ER.fb="¡Correcto! Era "+EN[i][0]+"."}else{ER.streak=0;ER.fb="Esa era "+EN[ER.target][0]+". Vuelve a escuchar y prueba otra."}ER.target=null;erRedraw()}
  else if(a==="ernew"){newPat();erRedraw()}
  else if(a==="erstart"){if(ER.run){stopTools();ER.beat=0}else{ER.run=true;ER.beat=0;click(true);ER.iv=setInterval(()=>{ER.beat=(ER.beat+1)%4;click(ER.beat===0);document.querySelectorAll(".rbeat").forEach((e,i)=>e.classList.toggle("act",i===ER.beat))},800)}erRedraw()}
  else if(a==="ertap"){if(!ER.run)return;if(ER.pat[ER.beat]){ER.rs++;ER.rst++;ER.rfb="¡Bien! Golpeaste en el pulso "+(ER.beat+1)+"."}else{ER.rst=0;ER.rfb="El pulso "+(ER.beat+1)+" era de espera."}erRedraw()}
});
document.addEventListener("input",e=>{
  const t=e.target;
  if(t.id==="minutes"){S.minutes=+t.value;save();$("minv").textContent=S.minutes;$("weeks").textContent=Planner.weeksLeft()}
  else if(t.id==="spslider"){SPS.bpm=+t.value;$("spbpm").textContent=SPS.bpm+" BPM";}
  else if(t.id==="fhl"){FG.hl=t.checked;$("view").innerHTML=vFret()}
  else if(t.id==="cq"){CF.q=t.value;$("clist").innerHTML=chordList()}
  else if(t.id==="bpm"&&T){T.bpm=+t.value;$("bpmv").textContent=T.bpm+" bpm"}
  else if(t.id==="met"&&T){T.met=t.checked;T.beat=0;metLoop()}
});
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.id==="minutes")render();
  else if(t.id==="spslider"&&SPS.play)spStart();
  else if(t.id==="guitar"){S.guitar=t.value;save();render()}
  else if(t.id==="fav"){S.favorite=t.value;save();render()}
});
render();
