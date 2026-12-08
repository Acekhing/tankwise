const M=7.5; // metres per map pixel
const hhmm=m=>{m=Math.round(m)+360;return String(Math.floor(m/60)%24).padStart(2,"0")+":"+String(m%60).padStart(2,"0")};
const dur=m=>m>=60?Math.floor(m/60)+"h "+(m%60)+"m":m+" min";
const ll=(x,y)=>(5.640-y*0.0000675).toFixed(5)+", "+(-0.260+x*0.0000675).toFixed(5);
// vertices: x,y,t(min from 06:00),fuel L
const V=[[110,420,0,46],[110,420,6,46],[200,380,14,45.6],[300,340,22,45.2],[360,260,30,45],[360,260,42,44.9],[450,230,52,44.5],
[562,214,60,44.2],[562,214,79,82.2],[640,260,92,80.9],[690,340,100,79.8],[690,340,141,65.6],[600,400,152,64.7],[470,440,165,63.2],[470,440,177,63.1],[330,450,190,61.9],[150,430,210,59.6]];
const S=[
{n:1,k:"start",name:"Depot, Achimota Rd",a:0,d:6,x:110,y:420,note:"Trip start. Engine on, vehicle idling before departure."},
{n:2,k:"idle",name:"Achimota Mall, customer drop",a:30,d:42,x:360,y:260,note:"Offload. Engine left running."},
{n:3,k:"fuel",name:"GOIL Circle Rd, refuel",a:60,d:79,x:562,y:214,note:"Refuel: +38.0 L diesel at the pump on site. Matches a card receipt of GHS 592."},
{n:4,k:"bad",name:"Spintex Rd yard, parked",a:100,d:141,x:690,y:340,note:"Parked 41 min. Tank fell 14.2 L with the vehicle stationary."},
{n:5,k:"idle",name:"Baatsona, customer drop",a:165,d:177,x:470,y:440,note:"Offload. Engine left running."},
{n:6,k:"end",name:"Depot, Achimota Rd",a:210,d:210,x:150,y:430,note:"Trip end."}];
const P=[ // fuel stations
{id:"A",n:"Shell Achimota",x:330,y:285,p:15.49,o:true},{id:"B",n:"Total Mall Junction",x:405,y:198,p:15.62,o:true},
{id:"C",n:"GOIL Circle Rd",x:562,y:214,p:15.58,o:true},{id:"D",n:"Star Oil Spintex",x:668,y:322,p:15.35,o:true},
{id:"E",n:"Allied Spintex",x:728,y:296,p:15.41,o:false},{id:"F",n:"Frimps Baatsona",x:612,y:416,p:15.30,o:true},
{id:"G",n:"GOIL Tse Addo",x:505,y:472,p:15.52,o:true},{id:"H",n:"Shell Dansoman",x:192,y:344,p:15.56,o:true},{id:"I",n:"Total Lapaz",x:70,y:300,p:15.60,o:true}];
// derived
const segs=[];let tot=0;for(let i=1;i<V.length;i++){const l=Math.hypot(V[i][0]-V[i-1][0],V[i][1]-V[i-1][1])*M;segs.push(l);tot+=l}
const cum=[0];segs.forEach((l,i)=>cum.push(cum[i]+l));
function at(t){t=Math.max(0,Math.min(210,t));let i=1;while(i<V.length-1&&V[i][2]<t)i++;const a=V[i-1],b=V[i],dt=b[2]-a[2]||1,f=Math.max(0,Math.min(1,(t-a[2])/dt));
 return{x:a[0]+(b[0]-a[0])*f,y:a[1]+(b[1]-a[1])*f,fuel:a[3]+(b[3]-a[3])*f,dist:cum[i-1]+segs[i-1]*f,spd:segs[i-1]/1000/(dt/60),i,f}}
const idleAt=t=>S.reduce((s,k)=>s+Math.max(0,Math.min(t,k.d)-k.a),0);
const near=s=>P.map(p=>({...p,m:Math.round(Math.hypot(p.x-s.x,p.y-s.y)*M/10)*10})).filter(p=>p.m<=800).sort((a,b)=>a.m-b.m);
const col=k=>({start:"var(--accent)",end:"var(--accent)",idle:"var(--idle)",fuel:"var(--ok)",bad:"var(--bad)"})[k];
const NS="http://www.w3.org/2000/svg";let sel=null,playing=false,t=0,speed=15,last=0,tab="stops";
const $=id=>document.getElementById(id);
// ---- map
const map=$("map");
map.innerHTML=`
<rect width="800" height="520" fill="var(--land)"/>
<path d="M0 90 C120 120 160 60 300 90 S520 40 800 70 V0 H0Z" fill="var(--park)"/>
<ellipse cx="420" cy="360" rx="70" ry="38" fill="var(--park)"/>
<path d="M0 500 C150 440 260 520 380 480 S620 500 800 450 V520 H0Z" fill="var(--water)" opacity=".8"/>
<g stroke="var(--roadl)" stroke-width="1" fill="none" opacity=".8">${Array.from({length:14},(_,i)=>`<path d="M${i*60} 0 L${i*60+40} 520"/>`).join("")}${Array.from({length:10},(_,i)=>`<path d="M0 ${i*55} L800 ${i*55+25}"/>`).join("")}</g>
<g stroke="var(--roadl)" stroke-width="9" fill="none" stroke-linecap="round"><path d="M40 440 L200 380 L360 260 L562 214 L690 340 L760 400"/><path d="M110 420 L330 450 L600 400"/><path d="M360 260 L450 230 L562 214"/><path d="M0 330 L330 285 L405 198 L520 120"/></g>
<g stroke="var(--road)" stroke-width="6" fill="none" stroke-linecap="round"><path d="M40 440 L200 380 L360 260 L562 214 L690 340 L760 400"/><path d="M110 420 L330 450 L600 400"/><path d="M360 260 L450 230 L562 214"/><path d="M0 330 L330 285 L405 198 L520 120"/></g>
<g fill="var(--mute)" font-size="11" opacity=".75"><text x="205" y="365" transform="rotate(-22 205 365)">N1 Highway</text><text x="590" y="236">Circle Rd</text><text x="700" y="372">Spintex Rd</text><text x="40" y="70" font-size="13">Achimota Forest</text><text x="360" y="500">Korle Lagoon</text></g>
<g id="radius"></g><g id="links"></g><g id="pumps"></g><g id="routeG"></g><g id="stopsG"></g><g id="veh"></g>`;
const q=(id)=>map.querySelector("#"+id);
function mk(tag,at,parent,html){const e=document.createElementNS(NS,tag);for(const k in at)e.setAttribute(k,at[k]);if(html)e.innerHTML=html;parent.appendChild(e);return e}
// Top-down car marker (nose = up). Rotate the wrapper to point along the route.
function carIcon(fill,opts={}){const sw=opts.sw??2,id=opts.id?` id="${opts.id}"`:"";
 return `<g${id}><rect class="car-body" x="-6" y="-12" width="12" height="22" rx="3.5" fill="${fill}" stroke="var(--card)" stroke-width="${sw}"/><rect x="-4.2" y="-9" width="8.4" height="5.5" rx="1.4" fill="#fff" opacity=".92"/><rect x="-4.2" y="2.5" width="8.4" height="4" rx="1.1" fill="#fff" opacity=".5"/><circle cx="-5.2" cy="-6" r="1.7" fill="${fill}" stroke="var(--card)" stroke-width="1"/><circle cx="5.2" cy="-6" r="1.7" fill="${fill}" stroke="var(--card)" stroke-width="1"/><circle cx="-5.2" cy="5.5" r="1.7" fill="${fill}" stroke="var(--card)" stroke-width="1"/><circle cx="5.2" cy="5.5" r="1.7" fill="${fill}" stroke="var(--card)" stroke-width="1"/><path d="M-3.2-12.2h6.4l.8 1.6h-8z" fill="#fff" opacity=".35"/></g>`}
// pumps
P.forEach(p=>{const g=mk("g",{transform:`translate(${p.x},${p.y})`,class:"pump-g"},q("pumps"));g.innerHTML=`<title>${p.n} · GHS ${p.p}/L · ${p.o?"open":"closed"}</title><rect x="-8" y="-8" width="16" height="16" rx="4" fill="var(--blue)" stroke="var(--card)" stroke-width="2"/><path d="M0 -4 C3 0 3.6 2 0 4.4 C-3.6 2 -3 0 0 -4Z" fill="#fff"/>`});
// route (faint full + progress)
mk("path",{d:"M"+V.map(v=>v[0]+" "+v[1]).join("L"),fill:"none",stroke:"var(--route)","stroke-width":4,opacity:.22,"stroke-linejoin":"round"},q("routeG"));
const prog=mk("path",{fill:"none",stroke:"var(--route)","stroke-width":4,"stroke-linejoin":"round","stroke-linecap":"round"},q("routeG"));
// stops
const halos=[];
S.forEach(s=>{const g=mk("g",{style:"cursor:pointer",tabindex:0,role:"button","aria-label":"Stop "+s.n+" "+s.name},q("stopsG"));
 const dm=s.d-s.a;
 if(dm>0){halos.push(mk("circle",{cx:s.x,cy:s.y,r:11+dm*.55,fill:col(s.k),opacity:.2,class:"halo"},g));}
 if(s.k==="bad")mk("circle",{cx:s.x,cy:s.y,r:14,fill:"none",stroke:"var(--bad)","stroke-width":2,class:"pulse"},g);
 mk("circle",{cx:s.x,cy:s.y,r:12,fill:col(s.k),stroke:"var(--card)","stroke-width":2.5},g);
 mk("text",{x:s.x,y:s.y+4,"text-anchor":"middle",fill:"#fff","font-size":12,"font-weight":700},g,s.n);
 if(dm>0){const lab=mk("g",{transform:`translate(${s.x+16},${s.y-18})`},g);lab.innerHTML=`<rect width="${String(dur(dm)).length*6.4+12}" height="18" rx="9" fill="var(--card)" stroke="var(--line)"/><text x="7" y="12.5" font-size="11" fill="var(--ink)" font-weight="600">${dur(dm)} idle</text>`}
 g.onclick=()=>select(s.n);g.onkeydown=e=>{if(e.key==="Enter")select(s.n)}});
// vehicle
const veh=mk("g",{},q("veh"));veh.innerHTML=`<circle r="14" fill="var(--ink)" opacity=".16"/>`+carIcon("var(--ink)",{id:"arrow",sw:2.5});
// spark: fuel curve
const sp=$("spark");
function drawSpark(){const pts=[];for(let m=0;m<=210;m+=2){pts.push((m/210*780+10)+","+(60-at(m).fuel/90*50))}
 sp.innerHTML=`<text x="10" y="10" font-size="11" fill="var(--mute)">Fuel level (L)</text><polyline points="${pts.join(" ")}" fill="none" stroke="var(--accent)" stroke-width="2"/>`+
 S.filter(s=>s.k==="fuel"||s.k==="bad").map(s=>`<circle cx="${s.a/210*780+10}" cy="${60-at(s.a).fuel/90*50}" r="5" fill="${col(s.k)}"/>`).join("")+`<line id="sl" y1="12" y2="65" stroke="var(--ink)" stroke-dasharray="3 3"/>`}
// selection
function select(n){sel=sel===n?null:n;render();if(mob()&&location.hash==="#replay"&&sel)rSheet(true)}
function renderMapSel(){const r=q("radius"),l=q("links");r.innerHTML="";l.innerHTML="";if(!sel)return;const s=S[sel-1];
 if($("lRadius").checked)mk("circle",{cx:s.x,cy:s.y,r:600/M,fill:"var(--blue)","fill-opacity":.07,stroke:"var(--blue)","stroke-dasharray":"5 4"},r);
 near(s).slice(0,3).forEach(p=>mk("line",{x1:s.x,y1:s.y,x2:p.x,y2:p.y,stroke:"var(--blue)","stroke-width":1.5,"stroke-dasharray":"4 3"},l))}
function render(){renderMapSel();
 const d=$("detail");if(!sel){d.innerHTML="";}else{const s=S[sel-1],dm=s.d-s.a,np=near(s);
  const drop=s.k==="bad"?14.2:0;
  d.innerHTML=`<div class="detail"><h3>Stop ${s.n} · ${s.name}</h3><small style="color:var(--mute)">${hhmm(s.a)}${dm?" to "+hhmm(s.d):""}</small>
  <div class="kv"><span>Idle time</span><b>${dm?dur(dm):"none"}</b><span>Parked at</span><b class="mono">${ll(s.x,s.y)} <button style="padding:0 6px;font-size:11px" onclick="navigator.clipboard&&navigator.clipboard.writeText('${ll(s.x,s.y)}')">copy</button></b><span>Engine</span><b>${s.k==="bad"?"Off, then on":dm?"On while idle":"n/a"}</b></div>
  <p style="margin:6px 0;font-size:13px">${s.note}</p>
  ${drop?`<div class="alert"><b>Possible fuel loss.</b> 79.8 L to 65.6 L while parked with the engine off. At 20 km/h average, the route needs about 4 L for this idle period. Check for siphoning or a leak.</div>`:""}
  <b style="font-size:13px">Fuel stations within 800 m</b>${np.length?np.slice(0,4).map(p=>`<div class="pump"><div>${p.n}<small>${p.o?"Open":"Closed"} · ${p.m<=100&&s.k==="fuel"?"vehicle fuelled here":"GHS "+p.p.toFixed(2)+"/L"}</small></div><b class="mono">${p.m} m</b></div>`).join(""):`<div class="pump"><span>None nearby. Parked outside any known station zone.</span></div>`}</div>`}
 // tabs
 const pane=$("pane");
 if(tab==="stops")pane.innerHTML=S.map(s=>`<div class="ev ${sel===s.n?"sel":""}" data-n="${s.n}"><div class="dot" style="--c:${col(s.k)}">${s.n}</div><div><h4>${s.name}<span class="tag ${s.k==="bad"?"bad":s.k==="fuel"?"ok":s.k==="idle"?"idle":""}">${s.d>s.a?dur(s.d-s.a):s.k==="end"?"end":"—"}</span></h4><p class="mono">${hhmm(s.a)}${s.d>s.a?" – "+hhmm(s.d):""} · ${ll(s.x,s.y)}</p></div></div>`).join("");
 else if(tab==="fuel")pane.innerHTML=`<div class="ev" data-n="3"><div class="dot" style="--c:var(--ok)">+</div><div><h4>Refuel +38.0 L<span class="tag ok">verified</span></h4><p>${hhmm(60)}, GOIL Circle Rd. Sensor rise 44.2 to 82.2 L. Card receipt: 38.0 L, GHS 592.</p></div></div>
 <div class="ev" data-n="4"><div class="dot" style="--c:var(--bad)">−</div><div><h4>Drop −14.2 L<span class="tag bad">investigate</span></h4><p>${hhmm(100)} to ${hhmm(141)}, Spintex Rd yard. Vehicle stationary. No receipt, no pump within 200 m. Star Oil is 240 m away.</p></div></div>
 <div class="ev"><div class="dot" style="--c:var(--idle)">≈</div><div><h4>Idle burn ~3.1 L<span class="tag idle">estimate</span></h4><p>49 min of engine-on idle at ~3.8 L/h, across stops 1, 2, 3 and 5.</p></div></div>`;
 else pane.innerHTML=`<div class="sum"><div><span>Distance</span><b>${(tot/1000).toFixed(1)} km</b></div><div><span>Duration</span><b>3h 30m</b></div><div><span>Stopped time</span><b>${dur(S.reduce((a,s)=>a+s.d-s.a,0))} (43%)</b></div><div><span>Fuel used</span><b>24.4 L</b></div><div><span>Refuelled</span><b>38.0 L</b></div><div><span>Unexplained loss</span><b style="color:var(--bad)">14.2 L</b></div><div><span>Fuel cost</span><b>GHS 592</b></div><div><span>Cost of idling</span><b>GHS ~47</b></div></div>`;
 pane.querySelectorAll(".ev[data-n]").forEach(e=>e.onclick=()=>select(+e.dataset.n));
}
// frame
function frame(){const c=at(t);
 const pts=[];for(let i=0;i<c.i;i++)pts.push(V[i][0]+" "+V[i][1]);pts.push(c.x+" "+c.y);prog.setAttribute("d","M"+pts.join("L"));
 const prev=V[Math.max(0,c.i-1)],nx=V[c.i],ang=Math.atan2(nx[1]-prev[1],nx[0]-prev[0])*180/Math.PI+90;
 veh.setAttribute("transform",`translate(${c.x},${c.y})`);$("arrow").setAttribute("transform",`rotate(${ang})`);
 const cs=S.find(s=>t>=s.a&&t<=s.d&&s.d>s.a);
 $("sClock").textContent=hhmm(t);$("sSpeed").textContent=(cs?0:Math.round(c.spd))+" km/h";$("sDist").textContent=(c.dist/1000).toFixed(1)+" km";
 $("sFuel").textContent=c.fuel.toFixed(1)+" L";$("sIdle").textContent=Math.round(idleAt(t))+" min";
 $("sState").textContent=!cs?"Moving":cs.k==="fuel"?"Refuelling":cs.k==="bad"?"Parked, engine off":"Idling";
 $("sState").style.color=!cs?"var(--ink)":cs.k==="bad"?"var(--bad)":cs.k==="fuel"?"var(--ok)":"var(--idle)";
 $("scrub").value=t;$("tlab").textContent=String(Math.floor(t/60)).padStart(2,"0")+":"+String(Math.floor(t%60)).padStart(2,"0")+" / 03:30";
 const sl=$("sl");if(sl){sl.setAttribute("x1",t/210*780+10);sl.setAttribute("x2",t/210*780+10)}
 if(playing&&PZ[0])PZ[0].follow(c.x,c.y)}
function loop(ts){if(!playing)return;const dt=(ts-last)/1000;last=ts;t+=dt*speed/ (speed>0?1:1)*0.4;if(t>=210){t=210;playing=false;$("play").textContent="↺ Replay";if(PZ[0])PZ[0].stopFollow()}frame();if(playing)requestAnimationFrame(loop)}
$("play").onclick=()=>{if(t>=210)t=0;playing=!playing;$("play").textContent=playing?"❚❚ Pause":"▶ Play";if(playing){const c=at(t);if(PZ[0])PZ[0].follow(c.x,c.y,{glide:true});last=performance.now();requestAnimationFrame(loop)}else if(PZ[0])PZ[0].stopFollow()};
$("scrub").oninput=e=>{t=+e.target.value;frame();if(playing&&PZ[0]){const c=at(t);PZ[0].follow(c.x,c.y)}};
$("sp").onclick=e=>{const b=e.target.closest("button");if(!b)return;speed=+b.dataset.s;[...$("sp").children].forEach(x=>x.classList.toggle("on",x===b))};
document.querySelector(".tabs").onclick=e=>{const b=e.target.closest("button");if(!b)return;tab=b.dataset.t;[...document.querySelectorAll(".tabs button")].forEach(x=>x.classList.toggle("on",x===b));render()};
$("lPumps").onchange=e=>q("pumps").style.display=e.target.checked?"":"none";
$("lIdle").onchange=e=>halos.forEach(h=>h.style.display=e.target.checked?"":"none");
$("lRadius").onchange=renderMapSel;
drawSpark();render();frame();
const AL=[
{t:"drop",v:"GR 2194-23",d:"Kwame Boateng",w:"Fuel fell 14.2 L while parked, engine off",l:"Spintex Rd yard · no pump within 200 m",when:"07 Dec 08:20",f:14.2,stop:4},
{t:"off",v:"GT 5530-22",d:"Esi Mensah",w:"Refuelled 41 L at Allied Spintex, 3.1 km off planned route",l:"Cheaper pump 600 m from the route was skipped",when:"07 Dec 09:05",f:41,stop:3},
{t:"idle",v:"GN 8812-21",d:"Yaw Darko",w:"Idled 58 min with engine on",l:"Tema Port gate · queue for container pickup",when:"07 Dec 07:40",m:58,stop:2},
{t:"drop",v:"GE 4410-24",d:"Samuel Quaye",w:"Fuel fell 9.6 L during a 35 min stop",l:"Kasoa market · no receipt",when:"07 Dec 06:55",f:9.6,stop:4},
{t:"idle",v:"GR 1076-22",d:"Ama Serwaa",w:"Idled 47 min with engine on",l:"Madina customer site",when:"07 Dec 09:30",m:47,stop:2},
{t:"off",v:"GW 903-23",d:"Isaac Lartey",w:"Refuelled 32 L, 6.4 km off planned route",l:"Amasaman · no delivery nearby",when:"06 Dec 17:15",f:32,stop:3},
{t:"drop",v:"GT 7745-20",d:"Unassigned",w:"Fuel fell 22.0 L overnight",l:"Achimota depot · engine off 11 h",when:"07 Dec 02:10",f:22,stop:4}];
let flt="all",pend=null;const TL={drop:["Fuel drop","bad"],off:["Off-route refuel","idle"],idle:["Long idle",""]};
function rows(){$("arows").innerHTML='<div class="arow h"><span>Type</span><span>Vehicle</span><span>What happened</span><span>When</span><span>Amount</span><span></span></div>'+AL.map((a,i)=>({a,i})).filter(o=>flt==="all"||o.a.t===flt).map(({a,i})=>`<div class="arow" tabindex="0" data-i="${i}"><span><span class="tag ${TL[a.t][1]}">${TL[a.t][0]}</span></span><span><b>${a.v}</b><br><small style="color:var(--mute)">${a.d}</small></span><span>${a.w}<br><small style="color:var(--mute)">${a.l}</small></span><span class="mono">${a.when}</span><span class="mono">${a.f?a.f+" L":a.m+" min"}</span><span style="color:var(--accent);font-weight:600">View replay ›</span></div>`).join("");
 $("arows").querySelectorAll(".arow[data-i]").forEach(e=>{const go=()=>{pend=AL[+e.dataset.i].stop;location.hash="#replay"};e.onclick=go;e.onkeydown=k=>{if(k.key==="Enter")go()}})}
$("chips").onclick=e=>{const b=e.target.closest("button");if(!b)return;flt=b.dataset.f;[...$("chips").children].forEach(x=>x.classList.toggle("on",x===b));rows()};
document.querySelectorAll("#why .wi").forEach(e=>e.onclick=()=>{sel=+e.dataset.n;t=S[sel-1].a;frame();render()});
$("back").onclick=()=>{location.hash=lastH};
function route(){if(location.hash!=="#replay"){lastH=location.hash||"#live";tripCtx=null}const r=location.hash==="#replay",l=location.hash==="#live";liveOn(l);$("lv").style.display=l?"":"none";$("nvL").classList.toggle("on",l);$("av").style.display=(r||l)?"none":"";const f=location.hash==="#fleet",s=location.hash==="#stations",u=location.hash==="#fills",tr=location.hash==="#trips";$("tv").style.display=tr?"":"none";if(tr)trender();$("uv").style.display=u?"":"none";$("nvU").classList.toggle("on",u);if(u)urender();$("fv").style.display=f?"":"none";$("sv").style.display=s?"":"none";$("nvF").classList.toggle("on",f);$("nvS").classList.toggle("on",s);if(f)frender();if(s)srender();$("av").style.display=(r||l||f||s||u||tr)?"none":"";$("rv1").style.display=r?"":"none";$("rv2").style.display=r?"":"none";$("nvA").classList.toggle("on",!r&&!l&&!f&&!s&&!u&&!tr);$("nvT").classList.toggle("on",r||tr);
 if(!r){rSheet(false);playing=false;$("play").textContent="▶ Play";if(PZ[0]){PZ[0].stopFollow();if(mob())PZ[0].init();else map.setAttribute("viewBox","0 0 800 520")}}
 $("rFab").classList.toggle("rfab-on",r&&mob());document.body.classList.toggle("replay-lock",r&&mob());
 if(r&&pend){sel=pend;t=S[sel-1].a;pend=null;playing=false;$("play").textContent="▶ Play";render();frame()}if(r)hdr();tabSync();if(r&&mob()){scrollTo(0,0);PZ[0]&&PZ[0].init()}else scrollTo(0,0)}
function rSheet(on){const open=!!on&&mob();$("rv2").classList.toggle("sheet-open",open);$("rScrim").classList.toggle("rscrim-on",open);$("rScrim").hidden=!open;$("rFab").setAttribute("aria-expanded",open?"true":"false");if(open)$("rpanel").scrollTop=0}
$("rFab").onclick=()=>rSheet(!$("rv2").classList.contains("sheet-open"));
$("rClose").onclick=()=>rSheet(false);
$("rScrim").onclick=()=>rSheet(false);
const bg=map.innerHTML.split('<g id="radius">')[0];const LM=$('lmap');LM.innerHTML=bg+'<g id="lr"></g><g id="ll"></g><g id="lpumps"></g><g id="lveh"></g>';
const lg=id=>LM.querySelector('#'+id);
P.forEach(p=>{const g=mk('g',{transform:`translate(${p.x},${p.y})`},lg('lpumps'));g.innerHTML=`<title>${p.n} · GHS ${p.p}/L · ${p.o?'open':'closed'}</title><rect x='-8' y='-8' width='16' height='16' rx='4' fill='var(--blue)' stroke='var(--card)' stroke-width='2'/><path d='M0 -4 C3 0 3.6 2 0 4.4 C-3.6 2 -3 0 0 -4Z' fill='#fff'/>`});
const sc={move:['Moving','var(--accent)'],idle:['Idling','var(--idle)'],park:['Parked','#8a948f'],fill:['Refuelling','#7a4fb0']};
const LV=[
{p:'GR 2194-23',d:'Kwame Boateng',st:'park',f:73,spd:0,w:[[690,340]],al:'Fuel fell 14.2 L while parked, engine off',stop:4,e:0,im:190,sms:{to:'+233 24 •• 8192',ago:'2 min ago',body:'TankWise alert: 14.2 L fuel drop while parked. Engine off. Open app to review.'}},
{p:'GT 5530-22',d:'Esi Mensah',st:'move',f:52,spd:38,w:[[110,420],[200,380],[360,260],[450,230]],stop:2,e:1,im:0},
{p:'GN 8812-21',d:'Yaw Darko',st:'idle',f:44,spd:0,w:[[480,440]],al:'Idling 58 min with engine on',stop:2,e:1,im:58,sms:{to:'+233 20 •• 4410',ago:'6 min ago',body:'Idle alert: GN 8812-21 engine on 58 min at Tema Port gate.'}},
{p:'GE 4410-24',d:'Samuel Quaye',st:'move',f:22,spd:52,w:[[562,214],[690,340],[760,400]],stop:2,e:1,im:0,sms:{to:'+233 27 •• 1033',ago:'11 min ago',body:'Low fuel: GE 4410-24 at 22%. Nearest open pump ~1.2 km.'}},
{p:'GR 1076-22',d:'Ama Serwaa',st:'idle',f:61,spd:0,w:[[330,450]],al:'Idling 47 min with engine on',stop:2,e:1,im:47},
{p:'GW 903-23',d:'Isaac Lartey',st:'fill',f:38,spd:0,w:[[612,416]],stop:3,e:0,im:6},
{p:'GT 7745-20',d:'Unassigned',st:'park',f:18,spd:0,w:[[110,420]],al:'Fuel fell 22.0 L overnight',stop:4,e:0,im:660,sms:{to:'Fleet ops',ago:'18 min ago',body:'Overnight drop: GT 7745-20 lost 22.0 L at Achimota depot.'}},
{p:'GX 220-25',d:'Abena Owusu',st:'move',f:66,spd:41,w:[[600,400],[470,440],[330,450],[150,430]],stop:2,e:1,im:0},
{p:'GB 6041-24',d:'Joseph Tetteh',st:'move',f:80,spd:47,w:[[40,440],[200,380],[330,285],[405,198]],stop:2,e:1,im:0},
{p:'GS 318-23',d:'Kofi Asare',st:'park',f:58,spd:0,w:[[420,205]],stop:2,e:0,im:12}];
let selV=null,lon=false,llast=0,lf='all',ring=null,selLines=[];
const nearAll=v=>P.map(p=>({...p,m:Math.round(Math.hypot(p.x-v.x,p.y-v.y)*M/10)*10})).sort((a,b)=>a.m-b.m);
const sx=(id,t)=>{const e=$(id);if(e)e.textContent=t};
function pos(v){if(!v.seg.length)return;let s=v.s,i=0;while(i<v.seg.length-1&&s>v.seg[i]){s-=v.seg[i];i++}const a=v.w[i],b=v.w[i+1],f=s/v.seg[i];v.x=a[0]+(b[0]-a[0])*f;v.y=a[1]+(b[1]-a[1])*f;v.ang=Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI+90+(v.dir<0?180:0)}
function smsBubble(v){
 const s=v.sms,short=s.body.length>42?s.body.slice(0,40).replace(/\s+\S*$/,'')+'…':s.body;
 return `<div xmlns="http://www.w3.org/1999/xhtml" class="sms-bubble"><b><i></i>SMS · ${s.ago.replace(' min ago','m')}</b><span>${short}</span></div>`}
LV.forEach((v,i)=>{v.x=v.w[0][0];v.y=v.w[0][1];v.s=0;v.dir=1;v.ang=0;v.sp=v.spd;v.seg=[];v.tot=0;for(let k=1;k<v.w.length;k++){const l=Math.hypot(v.w[k][0]-v.w[k-1][0],v.w[k][1]-v.w[k-1][1]);v.seg.push(l);v.tot+=l}if(v.st==='move')v.s=v.tot*(.2+Math.random()*.5);pos(v);
 const g=mk('g',{style:'cursor:pointer',tabindex:0,role:'button','aria-label':v.p+(v.sms?' · SMS sent':'')},lg('lveh'));v.g=g;
 mk('circle',{r:16,fill:sc[v.st][1],opacity:.2},g);
 if(v.al)mk('circle',{r:15,fill:'none',stroke:'var(--bad)','stroke-width':2,class:'pulse'},g);
 v.a=mk('g',{},g);v.a.innerHTML=carIcon(sc[v.st][1],{sw:2.2});
 v.b=v.a.querySelector('.car-body');
 if(v.f<25){const b=mk('g',{transform:'translate(10,-10)'},g);b.innerHTML="<circle r='6' fill='var(--bad)' stroke='var(--card)' stroke-width='1.5'/><text y='3.5' text-anchor='middle' font-size='9' font-weight='700' fill='#fff'>!</text>"}
 if(v.sms){const badge=mk('g',{transform:'translate(-11,-11)'},g);badge.innerHTML="<circle r='5.5' fill='#0b1a2f' stroke='var(--card)' stroke-width='1.2'/><path d='M-2.4-1.6h4.8v2.4c0 .5-.4.9-.9.9H.4L-.9 3.2v-1.5H-1.5c-.5 0-.9-.4-.9-.9z' fill='#5ddecf'/>";
  v.tip=mk('g',{class:'sms-tip',transform:`translate(0,${-28-(i%3)*3})`},g);
  const fo=document.createElementNS(NS,'foreignObject');fo.setAttribute('x','-54');fo.setAttribute('y','-52');fo.setAttribute('width','108');fo.setAttribute('height','52');fo.style.overflow='visible';fo.innerHTML=smsBubble(v);v.tip.appendChild(fo)}
 v.t=mk('text',{x:14,y:-12,'font-size':10,'font-weight':600,fill:'var(--ink)',class:'lmk'},g,v.p);
 g.onclick=()=>lsel(i);g.onkeydown=e=>{if(e.key==='Enter')lsel(i)};
 g.setAttribute('transform',`translate(${v.x},${v.y})`);v.a.setAttribute('transform',`rotate(${v.ang})`)});
function lsel(i){selV=selV===LV[i]?null:LV[i];const lr=lg('lr'),ll=lg('ll');lr.innerHTML='';ll.innerHTML='';selLines=[];ring=null;
 if(selV){ring=mk('circle',{r:600/M,fill:'var(--blue)','fill-opacity':.07,stroke:'var(--blue)','stroke-dasharray':'5 4'},lr);selLines=nearAll(selV).filter(p=>p.o).slice(0,3).map(p=>({p,el:mk('line',{stroke:'var(--blue)','stroke-width':1.5,'stroke-dasharray':'4 3'},ll)}))}
 LV.forEach(v=>{if(v.b){v.b.setAttribute('stroke',v===selV?'var(--ink)':'var(--card)');v.b.setAttribute('stroke-width',v===selV?'3':'2.2')}if(v.tip)v.tip.classList.toggle('on',v===selV)});ldet();llist();ltick()}
function ldet(){const d=$('ldetail'),v=selV;if(!v){d.innerHTML='';return}
 d.innerHTML=`<div class='detail'><h3>${v.p} <span class='tag ${v.al?'bad':''}' style='vertical-align:middle'>${sc[v.st][0]}</span>${v.sms?" <span class='tag ok'>SMS sent</span>":''}</h3><small style='color:var(--mute)'>${v.d}</small><div class='fbar'><i id='dBar'></i></div>
 <div class='kv'><span>Fuel</span><b id='dFuel'></b><span>Range left</span><b id='dRange'></b><span>Speed</span><b id='dSpd'></b><span>Engine</span><b>${v.e?'On':'Off'}</b>${v.st==='move'?'':"<span>Stopped for</span><b id='dIdle'></b>"}<span>Position</span><b class='mono' id='dLoc'></b><span>Nearest open pump</span><b id='dPump'></b><span>Last ping</span><b>2 s ago</b>${v.sms?"<span>SMS</span><b>"+v.sms.ago+" · "+v.sms.to+"</b>":''}</div>
 ${v.sms?`<div class='alert' style='border-color:var(--accent);background:color-mix(in srgb,var(--accent) 10%,transparent)'><b>SMS delivered.</b> “${v.sms.body}”</div>`:''}
 ${v.al?`<div class='alert'><b>${v.al}.</b> Review the trip to see where and when.</div>`:''}${v.f<25?`<div class='alert'><b>Low fuel.</b> Route this vehicle to the nearest open pump before its next job.</div>`:''}
 <button id='lGo' style='width:100%'>Open trip replay ›</button></div>`;$('lGo').onclick=()=>{pend=v.stop;location.hash='#replay'}}
function llist(){const qv=$('lq').value.toLowerCase();
 $('llist').innerHTML=LV.map((v,i)=>({v,i})).filter(({v})=>lmatch(v)&&(v.p+v.d).toLowerCase().includes(qv)).map(({v,i})=>`<div class='ev ${v===selV?'sel':''}' data-i='${i}'><div class='dot' style='--c:${sc[v.st][1]}'></div><div><h4>${v.p}<span class='tag ${v.al?'bad':v.f<25?'idle':''}'>${v.al?'Alert':v.f<25?'Low fuel':sc[v.st][0]}</span>${v.sms?" <span class='tag ok'>SMS</span>":''}</h4><p><span data-m='${i}'></span> · ${v.d}${v.sms?' · SMS '+v.sms.ago:''}</p><div class='fbar' style='height:4px;margin:6px 0 0'><i data-b='${i}'></i></div></div></div>`).join('')||"<p style='color:var(--mute)'>No vehicles match.</p>";
 $('llist').querySelectorAll('.ev[data-i]').forEach(e=>e.onclick=()=>lsel(+e.dataset.i));ltick()}
function lmatch(v){return lf==='all'||(lf==='al'?(v.al||v.f<25):lf==='stop'?(v.st==='park'||v.st==='fill'):v.st===lf)}
function ltick(){if(!lon)return;const c=k=>LV.filter(v=>v.st===k).length;const atn=LV.filter(v=>v.al||v.f<25).length;
 const pills=[['all',LV.length,'Online',''],['move',c('move'),'Moving','ok'],['idle',c('idle'),'Idling',''],['stop',c('park')+c('fill'),'Stopped',''],['al',atn,'Attention',atn?'warn':'']];
 const host=$('ltiles');
 if(!host.querySelector('.mpill'))host.innerHTML=pills.map(([f,n,lab,cls])=>`<button type='button' class='mpill ${cls}' data-f='${f}'><b>${n}</b><span>${lab}</span></button>`).join('');
 pills.forEach(([f,n,,cls])=>{const el=host.querySelector(`[data-f='${f}']`);if(!el)return;el.querySelector('b').textContent=n;el.className=`mpill ${cls} ${lf===f?'on':''}`});
 sx('lClock','Updated '+new Date().toLocaleTimeString([],{hour12:false}));
 LV.forEach((v,i)=>{const m=document.querySelector(`[data-m='${i}']`),b=document.querySelector(`[data-b='${i}']`);if(m)m.textContent=v.st==='move'?v.sp+' km/h':v.st==='fill'?'Refuelling · '+Math.round(v.f)+'%':(v.st==='idle'?'Idling ':'Parked ')+dur(Math.floor(v.im));if(b){b.style.width=v.f+'%';b.style.background=v.f<25?'var(--bad)':''}});
 if(selV){const v=selV,np=nearAll(v).find(p=>p.o),L=v.f*.9,bar=$('dBar');sx('dFuel',L.toFixed(1)+' L · '+Math.round(v.f)+'%');sx('dRange','~'+Math.round(L/.27)+' km');sx('dSpd',v.st==='move'?v.sp+' km/h':'0 km/h');sx('dIdle',dur(Math.floor(v.im)));sx('dLoc',ll(v.x,v.y));sx('dPump',np.n+', '+np.m+' m');if(bar){bar.style.width=v.f+'%';bar.style.background=v.f<25?'var(--bad)':''}}}
function lstep(ts){if(!lon)return;const dt=Math.min(.1,(ts-llast)/1000);llast=ts;
 LV.forEach(v=>{if(v.st==='move'){v.s+=v.dir*v.spd/3.6/M*dt*12;if(v.s>v.tot){v.s=v.tot;v.dir=-1}if(v.s<0){v.s=0;v.dir=1}pos(v);v.sp=Math.max(5,Math.round(v.spd+Math.sin(ts/1200+v.s/30)*4));v.f=Math.max(1,v.f-dt*.012)}else{v.im+=dt*12/60;if(v.st==='fill')v.f=Math.min(95,v.f+dt*.4)}
  v.g.setAttribute('transform',`translate(${v.x},${v.y})`);v.a.setAttribute('transform',`rotate(${v.ang})`)});
 if(selV&&ring){ring.setAttribute('cx',selV.x);ring.setAttribute('cy',selV.y);selLines.forEach(o=>{o.el.setAttribute('x1',selV.x);o.el.setAttribute('y1',selV.y);o.el.setAttribute('x2',o.p.x);o.el.setAttribute('y2',o.p.y)})}
 requestAnimationFrame(lstep)}
function liveOn(on){if(on&&!lon){lon=true;llast=performance.now();requestAnimationFrame(lstep);llist();if(pl!==null){if(LV[pl]!==selV)lsel(pl);pl=null}}else if(!on)lon=false}
setInterval(ltick,1000);
$('lq').oninput=llist;
function lfilter(f){lf=f;[...$('lchips').children].forEach(x=>x.classList.toggle('on',x.dataset.f===f||(f==='stop'&&x.dataset.f==='park')));llist()}
$('lchips').onclick=e=>{const b=e.target.closest('button');if(!b)return;lfilter(b.dataset.f)};
$('ltiles').onclick=e=>{const b=e.target.closest('.mpill');if(!b)return;lfilter(b.dataset.f)};
$('lP').onchange=e=>lg('lpumps').style.display=e.target.checked?'':'none';$('lL').onchange=e=>LV.forEach(v=>v.t.style.display=e.target.checked?'':'none');
$('lS').onchange=e=>LV.forEach(v=>{if(v.tip)v.tip.style.display=e.target.checked?'':'none'});
let pl=null,fk='cons',sk='price',ss=null;
const money=n=>'GHS '+Math.round(n).toLocaleString('en-US');
const fcls=(v,a,b)=>v>b?'var(--bad)':v>a?'var(--idle)':'var(--ink)';
const FL=[['GR 2194-23','Isuzu NPR','Kwame Boateng',27.8,31,2140,1],['GT 5530-22','Isuzu NPR','Esi Mensah',26.1,18,2380,1],['GN 8812-21','Hino 500','Yaw Darko',31.4,36,3010,1],['GE 4410-24','Mitsubishi Canter','Samuel Quaye',24.2,12,1960,1],['GR 1076-22','Isuzu NPR','Ama Serwaa',27.0,29,2210,1],['GW 903-23','Mitsubishi Canter','Isaac Lartey',25.6,15,1890,1],['GT 7745-20','Toyota Dyna','Unassigned',28.9,4,410,1],['GX 220-25','Isuzu NPR','Abena Owusu',23.8,9,1720,0],['GB 6041-24','Hino 300','Joseph Tetteh',22.9,8,1650,0],['GS 318-23','Toyota Dyna','Kofi Asare',24.7,14,1580,0],['GA 1182-22','Isuzu NPR','Nana Yaa Boakye',25.4,0,1240,0,40],['GK 905-21','Hino 500','Daniel Ofori',26.7,0,0,0,55]];
const tiles=(el,a)=>$(el).innerHTML=a.map(x=>`<div class='tile'><span>${x[0]}</span><b>${x[1]}</b> <small>${x[2]||''}</small></div>`).join('');
function frender(){const FC='--c:1.2fr 1fr 110px 1.1fr 90px 70px 100px 70px';
 const arr=FL.map(r=>({r,li:LV.findIndex(v=>v.p===r[0])}));
 const key={cons:o=>-o.r[3],idle:o=>-o.r[4],spend:o=>-o.r[5],al:o=>-(o.r[6]*100+o.r[3])}[fk];arr.sort((a,b)=>key(a)-key(b));
 const onl=FL.filter(r=>LV.some(v=>v.p===r[0])),cr=FL.filter(r=>r[3]>0);
 tiles('ftiles',[['Vehicles',FL.length,onl.length+' online'],['Avg consumption',(cr.reduce((a,r)=>a+r[3],0)/cr.length).toFixed(1),'L/100 km'],['Idle share',Math.round(onl.reduce((a,r)=>a+r[4],0)/onl.length)+'%','of engine hours'],['Fuel spend, 7 days',money(FL.reduce((a,r)=>a+r[5],0)),''],['Unaccounted fuel','45.8 L','≈ GHS 714']]);
 $('frows').innerHTML=`<div class='frow h' style='${FC}'><span>Vehicle</span><span>Driver</span><span>Status</span><span>Fuel</span><span>L/100 km</span><span>Idle</span><span>Spend 7d</span><span>Alerts</span></div>`+arr.map(({r,li})=>{const v=LV[li],f=v?v.f:r[7];return `<div class='frow' tabindex='0' data-i='${li}' style='${FC}'><span><b>${r[0]}</b><br><small style='color:var(--mute)'>${r[1]}</small></span><span>${r[2]}</span><span><span class='tag'>${v?sc[v.st][0]:'Offline'}</span></span><span><span class='mono'>${Math.round(f*.9)} L</span><div class='fbar' style='height:5px;margin:4px 0 0'><i style='width:${f}%;background:${f<25?'var(--bad)':''}'></i></div></span><span class='mono' style='color:${fcls(r[3],26,28)}'>${r[3].toFixed(1)}</span><span class='mono' style='color:${fcls(r[4],20,25)}'>${r[4]}%</span><span class='mono'>${money(r[5])}</span><span>${r[6]?`<span class='tag bad'>${r[6]}</span>`:'—'}</span></div>`}).join('');
 $('frows').querySelectorAll('.frow[data-i]').forEach(e=>{const go=()=>{if(+e.dataset.i>=0){pl=+e.dataset.i;location.hash='#live'}};e.onclick=go;e.onkeydown=k=>{if(k.key==='Enter')go()}})}
$('fchips').onclick=e=>{const b=e.target.closest('button');if(!b)return;fk=b.dataset.k;[...$('fchips').children].forEach(x=>x.classList.toggle('on',x===b));frender()};
const SD={A:{a:'Achimota',h:'24 h',n:14,l:810,pd:15.50,pref:1},B:{a:'Achimota Mall',h:'06:00–22:00',n:6,l:330,pd:15.62},C:{a:'Circle Rd',h:'24 h',n:21,l:1150,pd:15.58,pref:1},D:{a:'Spintex Rd',h:'24 h',n:9,l:470,pd:15.36},E:{a:'Spintex Rd',h:'06:00–22:00',n:3,l:120,pd:15.98},F:{a:'Baatsona',h:'24 h',n:11,l:560,pd:15.31,pref:1},G:{a:'Tse Addo',h:'24 h',n:5,l:240,pd:15.52},H:{a:'Dansoman',h:'24 h',n:4,l:190,pd:15.56},I:{a:'Lapaz',h:'06:00–22:00',n:2,l:90,pd:15.61}};
const SM=$('smap');SM.innerHTML=bg+`<g id='sr'></g><g id='sp'></g>`;
const mm=o=>o.d.pd-o.p.p;
function srender(){const arr=P.map(p=>({p,d:SD[p.id]}));
 const key={price:o=>o.p.p,used:o=>-o.d.l,mis:o=>-mm(o)}[sk];arr.sort((a,b)=>key(a)-key(b));
 const ch=P.reduce((a,p)=>p.p<a.p?p:a,P[0]),bad=arr.filter(o=>mm(o)>.1),SC='--c:1.4fr 90px 80px 60px 80px 1.1fr 30px';
 tiles('stiles',[['Stations tracked',P.length,P.filter(p=>SD[p.id].pref).length+' preferred'],['Cheapest diesel','GHS '+ch.p.toFixed(2),ch.n],['Fleet fills, 7 days',arr.reduce((a,o)=>a+o.d.n,0),arr.reduce((a,o)=>a+o.d.l,0).toLocaleString('en-US')+' L'],['Price mismatches',bad.length,'≈ '+money(bad.reduce((a,o)=>a+mm(o)*o.d.l,0))+' over']]);
 $('srows').innerHTML=`<div class='frow h' style='${SC}'><span>Station</span><span>Diesel</span><span>Status</span><span>Fills</span><span>Litres</span><span>Paid vs listed</span><span></span></div>`+arr.map(o=>`<div class='frow' tabindex='0' data-id='${o.p.id}' style='${SC};${ss===o.p.id?'background:var(--soft)':''}'><span><b>${o.p.n}</b><br><small style='color:var(--mute)'>${o.d.a}</small></span><span class='mono' style='color:${o.p===ch?'var(--ok)':'var(--ink)'};font-weight:${o.p===ch?700:400}'>${o.p.p.toFixed(2)}</span><span><span class='tag ${o.p.o?'ok':''}'>${o.p.o?'Open':'Closed'}</span></span><span class='mono'>${o.d.n}</span><span class='mono'>${o.d.l} L</span><span>${mm(o)>.1?`<span class='tag bad'>+${mm(o).toFixed(2)} /L</span>`:'<small style="color:var(--mute)">matches</small>'}</span><span>${o.d.pref?'★':'☆'}</span></div>`).join('');
 $('srows').querySelectorAll('.frow[data-id]').forEach(e=>{const go=()=>{ss=ss===e.dataset.id?null:e.dataset.id;srender()};e.onclick=go;e.onkeydown=k=>{if(k.key==='Enter')go()}});
 sdraw();sdet()}
function sdraw(){const r=SM.querySelector('#sr'),g=SM.querySelector('#sp');r.innerHTML='';g.innerHTML='';
 P.forEach(p=>{if(p.id===ss)mk('circle',{cx:p.x,cy:p.y,r:1000/M,fill:'var(--blue)','fill-opacity':.07,stroke:'var(--blue)','stroke-dasharray':'5 4'},r)});
 P.forEach(p=>{const d=SD[p.id],s=p.id===ss,e=mk('g',{transform:`translate(${p.x},${p.y})`,style:'cursor:pointer'},g);
 e.innerHTML=`<rect x='-11' y='-11' width='22' height='22' rx='6' fill='${p.o?(d.pref?'var(--accent)':'var(--blue)'):'#8a948f'}' stroke='${s?'var(--ink)':'var(--card)'}' stroke-width='${s?3:2}'/><path d='M0 -5 C4 0 4.8 3 0 6 C-4.8 3 -4 0 0 -5Z' fill='#fff'/><text y='25' text-anchor='middle' font-size='12' font-weight='700' fill='var(--ink)' class='lmk'>${p.p.toFixed(2)}</text>`;
 e.onclick=()=>{ss=ss===p.id?null:p.id;srender()}})}
function sdet(){const el=$('sdet');if(!ss){el.innerHTML="<div style='padding:16px;color:var(--mute)'>Select a station to see fleet usage and the vehicles near it.</div>";return}
 const p=P.find(x=>x.id===ss),d=SD[ss],o={p,d},nv=LV.map(v=>({v,m:Math.round(Math.hypot(v.x-p.x,v.y-p.y)*M/10)*10})).filter(x=>x.m<=1000).sort((a,b)=>a.m-b.m);
 el.innerHTML=`<div class='detail'><h3>${p.n} <span class='tag ${p.o?'ok':''}'>${p.o?'Open':'Closed'}</span></h3><small style='color:var(--mute)'>${d.a} · ${d.h}</small>
 <div class='kv'><span>Diesel</span><b>GHS ${p.p.toFixed(2)}/L</b><span>Fleet paid avg</span><b>GHS ${d.pd.toFixed(2)}/L</b><span>Fills, 7 days</span><b>${d.n} · ${d.l} L</b><span>Spend, 7 days</span><b>${money(d.l*d.pd)}</b><span>Position</span><b class='mono'>${ll(p.x,p.y)}</b></div>
 ${mm(o)>.1?`<div class='alert'><b>Price mismatch.</b> The fleet card paid GHS ${mm(o).toFixed(2)}/L above the pump price on ${d.l} L, about ${money(mm(o)*d.l)} over. Check the receipts.</div>`:''}
 <b style='font-size:13px'>Vehicles within 1 km now</b>${nv.length?nv.map(x=>`<div class='pump'><div>${x.v.p}<small>${x.v.d} · ${sc[x.v.st][0]}</small></div><b class='mono'>${x.m} m</b></div>`).join(''):"<div class='pump'><span>None right now.</span></div>"}
 <button id='sPref' style='width:100%;margin-top:10px'>${d.pref?'Preferred ★ · remove':'Mark as preferred'}</button></div>`;
 $('sPref').onclick=()=>{d.pref=d.pref?0:1;srender()}}
$('schips').onclick=e=>{const b=e.target.closest('button');if(!b)return;sk=b.dataset.k;[...$('schips').children].forEach(x=>x.classList.toggle('on',x===b));srender()};
let uk='all',sf='F-1049';
const FD=[
{id:'F-1051',day:7,t:'09:05',v:'GT 5530-22',dr:'Esi Mensah',st:'E',c:41,s:40.6,d:35,off:1},
{id:'F-1050',day:7,t:'07:00',v:'GR 2194-23',dr:'Kwame Boateng',st:'C',c:38,s:38.0,d:12,stop:3},
{id:'F-1049',day:7,t:'06:40',v:'GE 4410-24',dr:'Samuel Quaye',st:'B',c:45,s:35.4,d:20},
{id:'F-1048',day:6,t:'17:15',v:'GW 903-23',dr:'Isaac Lartey',st:'I',c:32,s:31.5,d:40,off:1},
{id:'F-1047',day:6,t:'16:30',v:'GX 220-25',dr:'Abena Owusu',st:'C',c:52,s:51.6,d:25},
{id:'F-1046',day:6,t:'14:05',v:'GB 6041-24',dr:'Joseph Tetteh',st:'A',c:60,s:59.4,d:18},
{id:'F-1045',day:6,t:'11:20',v:'GN 8812-21',dr:'Yaw Darko',st:'F',c:70,s:69.5,d:30},
{id:'F-1044',day:6,t:'08:45',v:'GR 1076-22',dr:'Ama Serwaa',st:'D',c:44,s:null,d:22},
{id:'F-1043',day:5,t:'18:10',v:'GT 7745-20',dr:'Unassigned',st:'C',c:22,s:0,d:3200},
{id:'F-1042',day:5,t:'12:30',v:'GS 318-23',dr:'Kofi Asare',st:'H',c:38,s:37.7,d:15},
{id:'F-1041',day:5,t:'09:10',v:'GR 2194-23',dr:'Kwame Boateng',st:'D',c:55,s:54.8,d:20},
{id:'F-1040',day:4,t:'16:50',v:'GT 5530-22',dr:'Esi Mensah',st:'F',c:48,s:47.5,d:28},
{id:'F-1039',day:4,t:'10:05',v:'GE 4410-24',dr:'Samuel Quaye',st:'G',c:40,s:39.4,d:33},
{id:'F-1038',day:4,t:'07:35',v:'GX 220-25',dr:'Abena Owusu',st:'A',c:58,s:57.9,d:14},
{id:'F-1037',day:3,t:'15:20',v:'GB 6041-24',dr:'Joseph Tetteh',st:'A',c:62,s:61.7,d:19},
{id:'F-1036',day:2,t:'09:40',v:'GN 8812-21',dr:'Yaw Darko',st:'F',c:66,s:65.8,d:24},
{id:'F-1035',day:1,t:'13:00',v:'GR 1076-22',dr:'Ama Serwaa',st:'D',c:50,s:49.6,d:21}];
function fstat(f){const p=P.find(x=>x.id===f.st),pp=SD[f.st].pd,gap=f.s==null?null:f.c-f.s,fl=[];
 if(f.d>1000)fl.push(['Vehicle not at station','bad']);if(gap!==null&&gap>3)fl.push(['Litres not in tank','bad']);if(f.s==null)fl.push(['No sensor data','idle']);if(pp-p.p>.1)fl.push(['Price above pump','bad']);if(f.off)fl.push(['Off route','idle']);
 let ex=0;if(f.d>1000)ex=f.c*pp;else if(gap>3)ex=gap*pp;if(pp-p.p>.1)ex+=(pp-p.p)*f.c;
 return{p,pp,gap,fl,ok:!fl.length,ex,amt:f.c*pp}}
function urender(){const A=FD.map(f=>({f,x:fstat(f)})),bad=A.filter(o=>!o.x.ok),ok=A.length-bad.length;
 tiles('utiles',[['Fills',A.length,'last 7 days'],['Litres paid',Math.round(A.reduce((a,o)=>a+o.f.c,0)).toLocaleString('en-US')+' L',''],['Fuel spend',money(A.reduce((a,o)=>a+o.x.amt,0)),''],['Verified',Math.round(ok/A.length*100)+'%',ok+' of '+A.length+' fills'],['Value at risk',money(bad.reduce((a,o)=>a+o.x.ex,0)),bad.length+' fills flagged']]);
 const UC='--c:110px 1.1fr 1.2fr 70px 70px 90px 1.2fr';
 $('urows').innerHTML=`<div class='frow h' style='${UC}'><span>When</span><span>Vehicle</span><span>Station</span><span>Card L</span><span>Tank L</span><span>Amount</span><span>Status</span></div>`+A.filter(o=>uk==='all'||(uk==='ok'?o.x.ok:!o.x.ok)).map(({f,x})=>`<div class='frow' tabindex='0' data-id='${f.id}' style='${UC};${sf===f.id?'background:var(--soft)':''}'><span class='mono'>${f.day} Dec ${f.t}</span><span><b>${f.v}</b><br><small style='color:var(--mute)'>${f.dr}</small></span><span>${x.p.n}</span><span class='mono'>${f.c.toFixed(1)}</span><span class='mono' style='color:${x.gap>3?'var(--bad)':'var(--ink)'}'>${f.s==null?'—':f.s.toFixed(1)}</span><span class='mono'>${money(x.amt)}</span><span>${x.ok?"<span class='tag ok'>Verified</span>":`<span class='tag ${x.fl[0][1]}'>${x.fl[0][0]}</span>${x.fl.length>1?` <small style='color:var(--mute)'>+${x.fl.length-1}</small>`:''}`}</span></div>`).join('');
 $('urows').querySelectorAll('.frow[data-id]').forEach(e=>{const go=()=>{sf=e.dataset.id;urender()};e.onclick=go;e.onkeydown=k=>{if(k.key==='Enter')go()}});
 const tot=[1,2,3,4,5,6,7].map(d=>({d,ok:0,fl:0}));A.forEach(o=>{const t=tot[o.f.day-1];if(o.x.ok)t.ok+=o.x.amt;else t.fl+=o.x.amt});const mx=Math.max(...tot.map(t=>t.ok+t.fl));
 $('uchart').innerHTML=`<svg viewBox='0 0 340 150' style='width:100%;height:auto'>`+tot.map((t,i)=>{const x=14+i*46,h1=t.ok/mx*100,h2=t.fl/mx*100;return `<rect x='${x}' y='${115-h1}' width='30' height='${h1}' rx='3' fill='var(--accent)'/><rect x='${x}' y='${115-h1-h2}' width='30' height='${h2}' rx='3' fill='var(--bad)'/><text x='${x+15}' y='132' text-anchor='middle' font-size='10' fill='var(--mute)'>${t.d} Dec</text>`}).join('')+`</svg>`;
 udet(A)}
function udet(A){const el=$('udet'),o=A.find(a=>a.f.id===sf);if(!o){el.innerHTML="<div style='padding:16px;color:var(--mute)'>Select a fill to see how it was checked.</div>";return}
 const f=o.f,x=o.x,far=f.d>1000?(f.d/1000).toFixed(1)+' km':f.d+' m';
 const ck=[[f.d<=100,'At the station',`Vehicle GPS was ${far} from ${x.p.n}`],
  [f.s==null?null:x.gap<=1.5,'Litres match',f.s==null?'Sensor offline, litres cannot be confirmed':x.gap<=1.5?`Card ${f.c.toFixed(1)} L, tank rose ${f.s.toFixed(1)} L`:`Card ${f.c.toFixed(1)} L, tank rose only ${f.s.toFixed(1)} L (${x.gap.toFixed(1)} L short)`],
  [x.pp-x.p.p<=.1,'Price matches pump',`Paid GHS ${x.pp.toFixed(2)}/L, pump lists GHS ${x.p.p.toFixed(2)}/L`],
  [!f.off,'On planned route',f.off?'Detour to reach this station':'Station is along the route']];
 el.innerHTML=`<div class='detail'><h3>${f.id} · ${money(x.amt)}</h3><small style='color:var(--mute)'>${f.day} Dec ${f.t} · ${f.v} · ${f.dr}</small>
 <div style='margin:10px 0'>${ck.map(c=>`<div class='pump'><div><b>${c[0]===null?'–':c[0]?'✓':'✕'}</b> ${c[1]}<small>${c[2]}</small></div></div>`).join('')}</div>
 ${x.ok?"<div class='alert' style='border-color:var(--ok);background:color-mix(in srgb,var(--ok) 10%,transparent)'><b>All checks passed.</b> Safe to pay.</div>":`<div class='alert'><b>${x.ex?money(x.ex)+' at risk.':'Needs a look.'}</b> Hold payment and ask the driver for the receipt.</div>`}
 <div style='display:grid;grid-template-columns:1fr 1fr;gap:8px'><button id='uRep'>Trip replay ›</button><button id='uSt'>View station ›</button></div></div>`;
 $('uRep').onclick=()=>{pend=f.stop||4;location.hash='#replay'};$('uSt').onclick=()=>{ss=f.st;location.hash='#stations'}}
$('uchips').onclick=e=>{const b=e.target.closest('button');if(!b)return;uk=b.dataset.k;[...$('uchips').children].forEach(x=>x.classList.toggle('on',x===b));urender()};
let tk='all',tripCtx=null,lastH='#live';
const TRP=[
{id:'TR-4821',d:'7 Dec',v:'GR 2194-23',tm:'06:00–09:30',km:11.3,f:24.4,s:43,fl:['fd','li']},
{id:'TR-4817',d:'7 Dec',v:'GT 5530-22',tm:'06:10–11:20',km:96.4,f:25.2,s:18,fl:['off']},
{id:'TR-4813',d:'7 Dec',v:'GN 8812-21',tm:'05:40–10:30',km:62.0,f:19.5,s:36,fl:['li']},
{id:'TR-4810',d:'7 Dec',v:'GE 4410-24',tm:'06:00–10:40',km:88.7,f:31.0,s:12,fl:['fd']},
{id:'TR-4806',d:'7 Dec',v:'GR 1076-22',tm:'06:30–10:10',km:54.1,f:15.3,s:29,fl:['li']},
{id:'TR-4802',d:'7 Dec',v:'GX 220-25',tm:'05:50–10:20',km:104.2,f:24.8,s:9,fl:[]},
{id:'TR-4799',d:'7 Dec',v:'GB 6041-24',tm:'06:20–10:50',km:117.9,f:27.0,s:8,fl:[]},
{id:'TR-4795',d:'6 Dec',v:'GW 903-23',tm:'12:00–17:30',km:78.3,f:20.0,s:15,fl:['off']},
{id:'TR-4790',d:'6 Dec',v:'GS 318-23',tm:'07:10–12:00',km:71.5,f:17.7,s:14,fl:[]},
{id:'TR-4786',d:'6 Dec',v:'GT 7745-20',tm:'14:00–18:40',km:49.0,f:14.2,s:4,fl:['fd']},
{id:'TR-4781',d:'5 Dec',v:'GX 220-25',tm:'06:00–11:00',km:99.8,f:23.8,s:10,fl:[]},
{id:'TR-4776',d:'5 Dec',v:'GB 6041-24',tm:'06:30–11:30',km:121.0,f:27.7,s:8,fl:[]}];
TRP.forEach(x=>{const r=FL.find(y=>y[0]===x.v);x.m=r[1];x.dr=r[2]});
const TF={fd:['Fuel drop','bad'],off:['Off route','idle'],li:['Long idle','idle']};
function trender(){const q=$('tq').value.toLowerCase(),TC='--c:80px 1.3fr 120px 90px 80px 70px 1.3fr 20px';
 $('trows').innerHTML=`<div class='frow h' style='${TC}'><span>Trip</span><span>Vehicle</span><span>When</span><span>Distance</span><span>Fuel used</span><span>Stopped</span><span>Flags</span><span></span></div>`+TRP.map((x,i)=>({x,i})).filter(({x})=>(tk==='all'||x.fl.length)&&(x.id+x.v+x.dr).toLowerCase().includes(q)).map(({x,i})=>`<div class='frow' tabindex='0' data-i='${i}' style='${TC}'><span class='mono'>${x.id}</span><span><b>${x.v}</b><br><small style='color:var(--mute)'>${x.m} · ${x.dr}</small></span><span class='mono'>${x.d}<br><small style='color:var(--mute)'>${x.tm}</small></span><span class='mono'>${x.km} km</span><span class='mono'>${x.f} L</span><span class='mono' style='color:${fcls(x.s,20,25)}'>${x.s}%</span><span>${x.fl.length?x.fl.map(k=>`<span class='tag ${TF[k][1]}'>${TF[k][0]}</span>`).join(' '):"<small style='color:var(--mute)'>None</small>"}</span><span style='color:var(--accent)'>›</span></div>`).join('')||"<p style='padding:16px;color:var(--mute)'>No trips match.</p>";
 $('trows').querySelectorAll('.frow[data-i]').forEach(e=>{const go=()=>{const x=TRP[+e.dataset.i];tripCtx={id:x.id,v:x.v,m:x.m,dr:x.dr,date:x.d+' 2026'};sel=null;t=0;playing=false;$('play').textContent='▶ Play';render();frame();location.hash='#replay'};e.onclick=go;e.onkeydown=k=>{if(k.key==='Enter')go()}})}
function hdr(){const c=tripCtx||{id:'TR-4821',v:'GR 2194-23',m:'Isuzu NPR',dr:'Kwame Boateng',date:'7 Dec 2026'};document.querySelector('#rv1 h1 .mono').textContent=c.id;document.querySelector('#rv1 small').textContent=`${c.v} · ${c.m} · Driver ${c.dr} · ${c.date} · Demo: route and stops are the sample trip`}
$('tq').oninput=trender;$('tchips').onclick=e=>{const b=e.target.closest('button');if(!b)return;tk=b.dataset.k;[...$('tchips').children].forEach(x=>x.classList.toggle('on',x===b));trender()};
const mob=()=>matchMedia('(max-width:760px)').matches;
function panzoom(svg){const W0=800,H0=520;let cx=400,cy=260,s=1,sMin=.4,moved=false,d0=0,s0=1,sx0=0,sy0=0,following=false,glide=null;const pts=new Map();
 const dim=()=>{const r=svg.getBoundingClientRect();return[r.width||360,r.height||420]};
 const apply=()=>{const[W,H]=dim();cx=Math.max(0,Math.min(W0,cx));cy=Math.max(0,Math.min(H0,cy));s=Math.max(sMin,Math.min(5,s));svg.setAttribute('viewBox',`${cx-W/s/2} ${cy-H/s/2} ${W/s} ${H/s}`)};
 const init=()=>{const[W,H]=dim();sMin=Math.min(W/W0,H/H0)||.4;s=Math.max(W/W0,H/H0);cx=W0/2;cy=H0/2;following=false;glide=null;apply()};
 const followZoom=()=>{const[W,H]=dim();return Math.max((sMin||.4)*1.4,Math.min(4.2,Math.min(W/240,H/170)))};
 const easeOut=p=>1-Math.pow(1-p,3);
 const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const follow=(x,y,opts={})=>{
  const[W,H]=dim();if(!sMin||sMin<=0)sMin=Math.min(W/W0,H/H0)||.4;
  following=true;const targetS=opts.s??followZoom();
  if(opts.glide){
   if(reduceMotion()){s=targetS;cx=x;cy=y;glide=null;apply();return}
   glide={t0:performance.now(),dur:opts.dur??900,fromS:s,fromCx:cx,fromCy:cy,toS:targetS};
  }
  if(glide){
   const p=Math.min(1,(performance.now()-glide.t0)/glide.dur),e=easeOut(p);
   s=glide.fromS+(glide.toS-glide.fromS)*e;
   cx=glide.fromCx+(x-glide.fromCx)*e;
   cy=glide.fromCy+(y-glide.fromCy)*e;
   if(p>=1)glide=null;
  }else{
   s+=(targetS-s)*.06;
   cx+=(x-cx)*.1;
   cy+=(y-cy)*.1;
  }
  apply()};
 const stopFollow=()=>{following=false;glide=null};
 svg.addEventListener('pointerdown',e=>{if(!mob())return;following=false;glide=null;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){const[a,b]=[...pts.values()];d0=Math.hypot(a.x-b.x,a.y-b.y);s0=s}sx0=e.clientX;sy0=e.clientY;moved=false});
 svg.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;
  if(pts.size===2){const o=[...pts.entries()].find(([k])=>k!==e.pointerId)[1];p.x=e.clientX;p.y=e.clientY;s=s0*Math.hypot(p.x-o.x,p.y-o.y)/d0;moved=true;apply();return}
  if(!moved&&Math.hypot(e.clientX-sx0,e.clientY-sy0)<8)return;
  if(!moved){moved=true;try{svg.setPointerCapture(e.pointerId)}catch(_){}}
  cx-=(e.clientX-p.x)/s;cy-=(e.clientY-p.y)/s;p.x=e.clientX;p.y=e.clientY;apply()});
 const up=e=>{pts.delete(e.pointerId);if(moved)setTimeout(()=>{moved=false},60)};
 svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',up);svg.addEventListener('click',e=>{if(moved)e.stopPropagation()},true);
 const w=svg.parentElement;w.style.position='relative';const z=document.createElement('div');z.className='zm';z.innerHTML="<button aria-label='Zoom in'>+</button><button aria-label='Zoom out'>−</button>";w.appendChild(z);
 z.children[0].onclick=()=>{following=false;glide=null;s*=1.5;apply()};z.children[1].onclick=()=>{following=false;glide=null;s/=1.5;apply()};
 return{init,follow,stopFollow,isFollowing:()=>following}}
const MAPS=[map,LM,SM],PZ=MAPS.map(panzoom);
function tabSync(){const h=location.hash.slice(1)||'live',m={alerts:'alerts',live:'live',trips:'trips',replay:'trips',fills:'fills',fleet:'more',stations:'more'}[h]||'live';document.querySelectorAll('#tabbar a').forEach(a=>a.classList.toggle('on',a.dataset.h===m));$('more').style.display='none';if(mob())PZ.forEach(p=>p.init())}
$('tbMore').onclick=()=>{const m=$('more');m.style.display=m.style.display==='block'?'none':'block'};
addEventListener('orientationchange',()=>setTimeout(()=>{if(mob())PZ.forEach(p=>p.init())},300));
addEventListener('resize',()=>{const r=location.hash==='#replay';if(!mob()){MAPS.forEach(m=>m.setAttribute('viewBox','0 0 800 520'));rSheet(false);$('rFab').classList.remove('rfab-on');document.body.classList.remove('replay-lock')}else if(r){$('rFab').classList.add('rfab-on');document.body.classList.add('replay-lock');PZ[0]&&PZ[0].init()}else document.body.classList.remove('replay-lock')});
function lbl(el){const h=el.querySelector('.h');if(!h)return;const n=[...h.children].map(x=>x.textContent);el.querySelectorAll('.frow:not(.h),.arow:not(.h)').forEach(r=>[...r.children].forEach((c,i)=>c.setAttribute('data-l',n[i]||'')))}
['arows','frows','srows','urows','trows'].forEach(id=>{const el=$(id);new MutationObserver(()=>lbl(el)).observe(el,{childList:true})});
[['ldetail',()=>{if(selV)lsel(LV.indexOf(selV))}],['sdet',()=>{ss=null;srender()}],['udet',()=>{sf=null;urender()}],['detail',()=>{sel=null;render()}]].forEach(([id,fn])=>{const el=$(id);const add=()=>{if(!mob())return;const d=el.querySelector('.detail');if(d&&!d.querySelector('.x')){const b=document.createElement('button');b.className='x';b.textContent='×';b.setAttribute('aria-label','Close');b.onclick=fn;d.appendChild(b)}};new MutationObserver(add).observe(el,{childList:true});add()});
if(mob())sf=null;
if(!location.hash||location.hash==="#")location.replace("#live");
addEventListener("hashchange",route);rows();route();
