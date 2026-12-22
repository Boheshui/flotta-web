const forms=[["Veilora","流绡","薄绡随潮翻卷，细小的金色孢子沿着光丝落向羽梢。"],["Velora","幻鳐","四翼对称舒展，银白微光沿骨脉流入三瓣裙缘，细丝在身后缓缓散开。"],["Seyari","星瞳","十六片薄翼缓缓舒展，星瞳沿羽脉亮起，银蓝色的细丝在翼下轻摆。"],["Nebula","星囊","青白囊壁中悬着一盏小灯，四散的丝梢亮起点点淡绿。"]];
let mode='intro',kind=0,focusId=-1,editing=-1,swimmers=[],records=[],progress=0,delay,transition=1;
const el=byId,phone=()=>innerWidth<=800,sky=el('sky');
history.scrollRestoration='manual';
try{records=JSON.parse(localStorage.getItem('flotta-ocean-v2')||'[]');sky.selectedIndex=Number(localStorage.getItem("flotta-light")??3)%3}catch{}
function notify(msg){el('notice').textContent=msg;clearTimeout(delay);delay=setTimeout(()=>el('notice').textContent='',2600)}
function persist(){
 try{localStorage.setItem('flotta-ocean-v2',JSON.stringify(records));localStorage.setItem('flotta-light',sky.selectedIndex)}
 catch{notify('浏览器存储不可用，本次更改仅在当前页面保留')}
}
function capture(){
 return {kind,shape:{...morph},paired:paired.value,layers:inks.map((i,n)=>{
 const {image,tint,settings,...rest}=i;
 return {...rest,settings:settings.toArray(),map:i.motif===6?btoa(Array.from(brushes[n].value.image.data,b=>String.fromCharCode(b)).join('')):null}
 })}
}
function restoreBody(rec){
 const layers=rec.layers.map(({map,settings,...v})=>({curvature:.2,...v,settings:new T.Vector4(...settings),tint:new T.Color(v.color)}));
 const maps=rec.layers.map(({map},i)=>{
 const bytes=map?Uint8Array.from(atob(map),x=>x.charCodeAt(0)):new Uint8Array([255]);
 const tex=new T.DataTexture(bytes,map?256:1,map?256:1,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 if(map){const img=new ImageData(256,256);bytes.forEach((b,j)=>{if(!b)img.data.fill(255,j*4,j*4+4)});layers[i].image=img}
 return {value:tex}
 });
 return {layers,maps}
}
function dispose(g){
 scene.remove(g);g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 g.userData.maps?.forEach(b=>b.value.dispose())
}
function select(i,rec){
 kind=(i+4)%4;spin=0;active=0;paired.value=!!rec?.paired;
 const state=rec?restoreBody(rec):null;
 for(let j=0;j<2;j++){
  inks[j]=state?state.layers[j]:makeInk(j);
  if(state){brushes[j].value.dispose();brushes[j]=state.maps[j]}
 }
 if(!rec){inks[0].motif=[1,0,3,0][kind];inks[0].color=['#acddff','#e2dcff','#e6f3ff','#b3efd9'][kind]}
 if(!rec&&kind===0){inks[0].settings.set(.32,.44,.11,.21)}
 if(!rec&&kind===1){inks[0].settings.set(.35,.42,.17,.3)}
 if(!rec&&kind===3)inks[0].settings.set(.43,.6,.09,.32);if(!rec&&kind===2){inks[0].motif=0;inks[0].settings.set(.59,.36,.5,.31)}
 morph={...silkDefaults,...rec?.shape};el('cloud').value=morph.cloud;controlsUI();refresh();dispose(group);group=makeBody(kind,inks,paired,brushes,false,morph);scene.add(group);
 const [name,cn,desc]=forms[kind];
 el('latin').textContent=document.querySelector('article h1').textContent=name;
 el('cn').textContent=document.querySelector('article h2').textContent=cn;
 el('desc').textContent=desc;
 el('index').textContent=document.querySelector('article small').textContent='0'+(kind+1)+'　/　04　 '+cn+'型';
 [...el('dots').children].forEach((b,j)=>b.classList.toggle('active',j===kind));
 view(mode==="intro"?1:kind===2?1:2);transition=0
}
function environment(){
 const i=mode==="tank"?sky.selectedIndex:mode==="edit"?0:3;renderer.setClearColor(0,mode==="edit"||i===0?1:0);cosmos.visible=mode==='tank'&&i>0;cosmos.material.uniforms.realm.value=i;stars.hidden=mode!=='intro';el("rays").style.display="none";canvas.style.background="transparent";document.body.style.background=i===3?"radial-gradient(ellipse at 32% 47%, #0a2344,#050d22 39%,#01040c 79%)":"black";
}
function page(m){
 mode=m;document.body.dataset.page=m;group.visible=m!=='tank';
 swimmers.forEach(s=>dispose(s.g));swimmers=[];focusId=-1;
 if(m==='tank')populate();
 if(m!=='intro')scrollTo(0,0);
 group.position.set(0,0,0);resize();environment();view(mode==="intro"?1:kind===2?1:2);
 el('release').textContent=editing<0?'放入异世界':'保存更改'
}
function browse(end){
 const keep=mode==='intro'&&end;editing=-1;page('intro');if(!keep)select(end?kind:1);
 scrollTo(0,end?document.documentElement.scrollHeight:0);scrollScene()
}
function scrollScene(){
 if(mode!=='intro')return;
 progress=Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight));
 el('hero').style.opacity=Math.max(0,1-progress*2.2);
 el('pick').style.opacity=Math.max(0,progress*2.2-1.2);
 el('hero').inert=progress>.5;el('pick').inert=progress<=.5;
 el('depth').lastChild.textContent=' M';
 el('depth').querySelector('span').textContent=String(Math.round(20+780*progress)).padStart(3,'0');
 window.acoustic=progress>.6?5:6
}
addEventListener('scroll',scrollScene);
el('home').onclick=()=>browse(false);
el('catalog').onclick=el('add').onclick=()=>browse(true);
el('enter').onclick=()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'smooth'});
el('prev').onclick=()=>select(kind-1);el('next').onclick=()=>select(kind+1);
forms.forEach((f,i)=>{const b=document.createElement('button');b.textContent='0'+(i+1);b.title=f[1];b.onclick=()=>select(i);el('dots').append(b)});
el('design').onclick=()=>{editing=-1;page('edit')};
el('aquarium').onclick=()=>page('tank');
el('release').onclick=()=>{
 if(editing>=0)records[editing]=capture();
 else if(records.length>=8)return notify('异世界已满，请先移除一只生物');
 else records.push(capture());
 persist();page('tank')
};
sky.onchange=()=>{environment();persist();bubble()};
function focusOn(i){
 focusId=i;el('manage').hidden=i<0;
 [...el('collection').children].forEach((b,j)=>b.classList.toggle('active',j===i))
}
function populate(){
 const list=el('collection');list.replaceChildren();
 if(!records.length){list.textContent='异世界尚空，创建一只飞行生物吧';}
 swimmers=records.map((rec,i)=>{
 const {layers,maps}=restoreBody(rec),g=makeBody(rec.kind,layers,{value:rec.paired},maps,true,{...silkDefaults,...rec.shape});
 g.userData.maps=maps;scene.add(g);
 const b=document.createElement('button');b.textContent='0'+(i+1)+' '+forms[rec.kind][1];b.onclick=()=>focusOn(i);list.append(b);
 return {g,age:i*.93,focus:0,v:0,phase:i*2.4,x:cos(i*2.4)*.6,y:sin(i*2.4)*.6}
 });focusOn(-1)
}
el('wide').onclick=()=>focusOn(-1);
el('revise').onclick=()=>{editing=focusId;const rec=records[editing];select(rec.kind,rec);page('edit')};
el('del').onclick=()=>{if(confirm('确定将这只生物移出异世界？')){records.splice(focusId,1);persist();page('tank')}};
el('full').onclick=async()=>{
 if(!document.fullscreenElement&&!document.body.classList.contains('immersive')){
  try{await document.documentElement.requestFullscreen()}catch{}
  document.body.classList.add('immersive');el('full').textContent='退出全屏'
 }else {if(document.fullscreenElement)await document.exitFullscreen();normal()}
};
function normal(){document.body.classList.remove('immersive');el('full').textContent='全屏观察'}
document.onfullscreenchange=()=>{if(!document.fullscreenElement)normal()};
canvas.onclick=e=>{
 if(mode!=='tank')return;
 const x=2*e.clientX/innerWidth-1,y=1-2*e.clientY/innerHeight
 focusOn(swimmers.findIndex(({g,pick:p})=>g.visible&&p&&Math.hypot((x-p[0])*lens.aspect,y-p[1])*2.15<p[2]))
};
const viewAxis=new T.Vector3(0,0,1),raySight=new T.Vector3(),rayFacing=new T.Quaternion()
function swim(dt){
 const H=6*Math.tan(lens.fov*Math.PI/360),R=H*lens.aspect,n=swimmers.length;
 const scale=Math.min(.76,Math.min(R,H)*.335/Math.sqrt(Math.max(1,n*.67)))
 for(const [i,s] of swimmers.entries()){
  let {g}=s,type=records[i].kind
  s.age+=dt
  let beat=s.age/[2.55,2.15,3.1,3.35][type]%1
  g.userData.cycle.value.set(beat,.43)
  g.userData.clock.value=s.age;g.userData.update?.(dt,0)
  // A through-current on a padded periodic domain. Only invisible bodies wrap.
  const vertical=i%4===1||i%4===2,dir=i%4<2?1:-1,phi=i*2.39996
  const A=vertical?H:R,B=vertical?R:H
  const reach=A+Math.min(scale,H*.106)*5.4
  s.run??=A*([-.58,-.14,.24,.55][i%4]+.04*sin(i))
  // The mid-span power stroke peaks near .51; preserve V14 mean speed.
  const stroke=type===1?1.038125+.59*cos(tau*(beat-.51)):.61+1.37*(.5+.5*cos(tau*(beat-.51)))**3
  const rate=[.248,.27,.19,.164][type]*Math.min(R*.79,H*1.16)
  function path(q){
   const a=q/Math.min(R,H),offset=.46*cos(phi)
   let drift=Math.min(B,H)*(.36*sin(1.43*a+phi)+.13*sin(.66*a-phi))
   let side=B*offset+drift,depth=1.43*sin(1.32*a+phi)+.22*cos(2.1*a)
   return vertical?[side,dir*q,depth]:[dir*q,side,depth]
  }
  const p=path(s.run),q=path(s.run+.001)
  const dx=(q[0]-p[0])*1000,dy=(q[1]-p[1])*1000,dz=(q[2]-p[2])*1000
  s.run+=dt*rate*stroke/Math.hypot(dx,dy,dz)
  let [x,y,d]=path(s.run)
  if(vertical)y=dir*(s.run-2*reach*Math.floor((s.run+reach)/(2*reach)))
  else x=dir*(s.run-2*reach*Math.floor((s.run+reach)/(2*reach)))
  let head=Math.atan2(-dx,dy)
  s.yaw??=head;s.yaw+=Math.atan2(sin(head-s.yaw),cos(head-s.yaw))*(1-Math.exp(-5*dt))
  s.pitch=T.MathUtils.damp(s.pitch??0,Math.atan2(dz,Math.hypot(dx,dy)),5,dt)
  s.focus=T.MathUtils.damp(s.focus,i===focusId?1:0,4,dt)
  g.visible=focusId<0||i===focusId||swimmers[focusId].focus<.85
  const bodyScale=Math.min(scale,H*(.091+.012*cos(i*2.4)))
  let f=s.focus,z=bodyScale*(1-f)+Math.min(.77,R*.38)*f
  let depth=d*(1-f),proj=1+depth/6
  g.position.set(x*proj*(1-f),y*proj*(1-f),depth)
  let pitch=s.pitch
  g.rotation.set((type===2?Math.PI/2:0)+pitch*(1-f)+f*(type===2?-.48:-.32),0,s.yaw,'ZXY')
  if(type===1){
   // Align the separating axes to the local sightline even at the edge of the frame.
   raySight.subVectors(g.position,lens.position).normalize()
   rayFacing.setFromUnitVectors(viewAxis,raySight)
   const bank=-.25+.15*Math.tanh(1.7*pitch)
   g.rotation.set(bank*(1-f)-.32*f,0,s.yaw,'ZXY')
   g.quaternion.premultiply(rayFacing)
  }
  s.pick=[-g.position.x/(R*proj),g.position.y/(H*proj),z*1.97/proj]
  g.scale.set(z,z,-z)
 }
}
function frame(dt){
 if(!dragging)driftPhase+=dt
 habitat(dt);
 magnify=T.MathUtils.damp(magnify,detail?1:0,6,dt);
 if(mode==='tank'){swim(dt);return}
 group.userData.clock.value+=dt;
 group.userData.cycle.value.set(0,0);
 spinRate=T.MathUtils.damp(spinRate,mode==='edit'&&el('auto').checked&&!dragging?tau*Number(el('dir').value)/+el('duration').value:0,8,dt);
 if(mode==='edit'&&!dragging&&el('auto').checked)orientation.premultiply(stepQ.setFromAxisAngle(axisQ.set(0,0,1),dt*spinRate));
 group.userData.update?.(dt,0);
 if(mode==='edit'){
 const label=el('state');
 const val=(el('auto').checked?'自转 '+el('duration').value+' 秒 / 圈':'手动旋转')+'　·　'+Math.round(zoom/.88*100)+'%';
 if(label.textContent!==val)label.textContent=val;
 return
 }
 const t=time.value;
 transition=Math.min(1,transition+dt*2.2);
 
 const r=1-(1-transition)**3;
 zoom=(kind===2?.90:kind===0?.9:kind===3?.75:.82)*(phone()?.78:Math.min(.94,camera.right*.295))*(1+.035*sin(PI*progress));
}
let startX=0;
canvas.addEventListener('pointerdown',e=>startX=e.clientX);
canvas.addEventListener('pointerup',e=>{if(e.pointerType!=="mouse"&&mode==="intro"&&progress>.6&&Math.abs(e.clientX-startX)>54)select(kind+Math.sign(startX-e.clientX))});
document.onkeydown=e=>{if(mode==='intro'&&progress>.6&&['ArrowLeft','ArrowRight'].includes(e.key))select(kind+(e.key==='ArrowLeft'?-1:1))};
['◉','◎','◡','✳','≋','∥'].forEach((icon,i)=>{
 const b=document.createElement('button');b.textContent=icon;b.title=el('pattern').options[i].text;
 b.onclick=()=>{if(kind===0&&inks[active].settings.x===0)inks[active].settings.x=.28;inks[active].motif=i;refresh()};el('samples').append(b)
});
function controlsUI(){
 el('morph').hidden=kind!==2;
 el('morph').open=kind===2;
 el('core').value=morph.core;
 el('controls').replaceChildren();
 for(const [key,label] of Object.entries({length:'环带长度',count:'环带密度',spread:'舒展程度',flex:'柔软程度',tip:'边缘微光',width:'环带宽度',twist:'环带扭转',density:'丝束密度'})){
  const l=document.createElement('label');
  l.innerHTML='<span>'+label+'<output></output></span><input type="range">';
  const input=l.lastChild;input.setAttribute('aria-label',label);
  if(key==='count'){input.min=24;input.max=120}
  input.value=morph[key];
  input.oninput=()=>{morph[key]=+input.value;l.querySelector('output').value=input.value+(key==='count'?'':'%')};
  input.oninput();el('controls').append(l)
 }
}
el('core').oninput=e=>morph.core=e.target.value;
el('gold').onclick=()=>morph.core=el('core').value='#ffd64a';
el('ice').onclick=()=>morph.core=el('core').value='#c8f7ff';
el('detail').onclick=()=>{detail=!detail;el('detail').textContent=detail?'完整构图':'纤维特写'};
const panel=document.querySelector('aside');
panel.insertAdjacentHTML('afterbegin','<details id="movement"><summary>运动与粒子</summary><div class="row"><label><input type="checkbox" id="auto"> 自动旋转</label><select id="dir" aria-label="旋转方向"><option value="1">顺时针</option><option value="-1">逆时针</option></select></div><label>旋转周期 <output id="seconds">60 秒</output><input id="duration" type="range" min="30" max="180" value="60"></label><label>粒子亮度<input type="range" id="cloud"></label></details>');
el('duration').oninput=e=>el('seconds').value=e.target.value+' 秒';
el('cloud').oninput=e=>group.userData.cloud.value=(morph.cloud=+e.target.value)/100;
let rebuildTimer;
function rebuild(){
 clearTimeout(rebuildTimer);
 const old=group;
 rebuildTimer=setTimeout(()=>{
 if(old!==group||mode!=='edit')return;
 const age=group.userData.clock.value;
 dispose(group);group=makeBody(kind,inks,paired,brushes,false,morph);
 group.userData.clock.value=age;scene.add(group)
 },85)
}
el('morph').addEventListener('input',rebuild);
for(const id of ['gold','ice'])el(id).addEventListener('click',rebuild);
function foldPanel(first,last,title,open){
 const section=document.createElement('details');
 section.open=open;section.innerHTML='<summary>'+title+'</summary>';panel.insertBefore(section,first);
 for(let x=first;x;){const next=x.nextElementSibling;section.append(x);if(x===last)break;x=next}
}
foldPanel(el('one').parentElement.previousElementSibling,el('pattern'),'纹样',true);
foldPanel(el('layout'),sliders[4].parentElement,'分布与形变',true);
foldPanel(el('draw').parentElement,el('draw').parentElement,'颜色与手绘',true);
foldPanel(el('glow'),el('rate'),'发光',true);
select(0);page('intro');scrollScene()
renderer.setAnimationLoop(animateScene);
