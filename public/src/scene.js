const T=THREE,canvas=document.querySelector('#sea'),scene=new T.Scene();
const camera=new T.OrthographicCamera(-2,2,2,-2,.01,40);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:false});
let group;camera.position.set(0,0,-9);camera.lookAt(0,0,0);
const {sin,cos,PI}=Math,tau=PI*2;
let clock=0,zoom=1,angle=0,tilt=0;
const time={value:0};
let seed=935;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const fragmentShader=`
uniform float layer,t,form;
struct Ink { float curvature; vec4 settings; vec3 tint; int motif; int layoutMode; float offset; int glow; float strength; float speed; };
uniform Ink firstInk,secondInk;
uniform sampler2D drawingA,drawingB;
uniform bool paired;
varying vec2 st;
varying vec3 pos;
float sq(float x){return x*x;}
float stripe(float x,float w){return exp(-sq(x/w));}
vec3 inkColor(Ink ink,sampler2D brush,float a,float r,float facing){
 vec4 control=ink.settings;
 int motif=ink.motif,layoutMode=ink.layoutMode;
 float offset=ink.offset;
 float spot=0.,edge=0.;
 if(layer>.9 && control.x>0.){
  float density=control.y, bend=control.z;
  float rows=2.+floor(3.99*density);
  float sectors=8.+4.*floor(density*4.99);
  float radial=form==2.?(r-.29)/.67:(r-.37)/.59;
  float phase=a/6.2831853+offset;
  if(layoutMode==1)phase+=.5*floor(radial*rows)/sectors;
  if(layoutMode==2){
   sectors=4.+2.*floor(density*4.99);
   phase+=.036*sin(radial*6.2831853);
  }
  if(layoutMode==3)phase+=.37*radial;
  if(layoutMode==4)radial=pow(max(radial,0.),1.6);
  if(layoutMode==5){radial=(r-.67)/.29;rows=1.+floor(2.99*density);}
  float v=fract(radial*rows)*2.-1.;
  float u=fract(phase*sectors)*2.-1.;
  float parity=mod(floor(phase*sectors)+floor(radial*rows),2.);
  float size=mix(1.,mix(.38,1.12,parity),control.w);
  float x=u+.31*bend*(1.-v*v)*(1.-u*u);
  float y=v*(1.+.34*bend*u);
  float d=length(vec2(x*(1.+.48*bend),y));
  float e=ink.curvature;
  float theta=atan(y,x+.00001);
  float scallop=1.+e*(.16*sin(5.*theta+offset)+.06*cos(9.*theta));
  d/=size*scallop;
  float field=d;
  if(motif==1)field=min(abs(d-.32),abs(d-.72))*3.7;
  if(motif==2){
    float sx=2.*fract(phase*sectors+.5*floor(radial*rows))-1.;
    float shell=length(vec2(sx*(.81+.21*bend),v*.76+.18+e*.1*cos(8.*sx)))/size;
    field=min(abs(shell-.77),abs(shell-.55)+.045)*5.+max(0.,-v-.28)*4.;
    u=sx;
  }
  float p=a+6.2831853*offset;
  float h=radial*6.2831853;
  float twist=layoutMode==3?h*.43:layoutMode==2?.16*sin(h):layoutMode==1?.09*cos(h*rows):0.;
  float width=1.+control.w*.48*cos(3.*p+2.*h);
  if(motif==3){
    float q=(p+twist)*sectors*.5+bend*1.5*sin(h*1.5+p*2.)+e*.47*cos(h*5.+p*4.);
    field=abs(sin(q))*2.2/width;
  }
  if(motif==4){
    float q=h*rows*.5+(.22+bend)*sin(4.*p+h)+e*.48*sin(11.*p+h*3.)+twist;
    field=abs(sin(q))*1.65/width;
  }
  if(motif==5){
    float q=(p+twist)*sectors*.25+bend*.86*sin(h+p*3.)+e*.32*sin(3.*h+5.*p);
    field=min(abs(sin(q))*1.53,abs(cos(q))*4.6)/width;
  }
  if(motif==6){
   vec2 q=vec2(x,y)/(size*scallop);
   field=texture2D(brush,clamp(.5+.5*q,0.,1.)).r*2.;
   field+=max(0.,max(abs(q.x),abs(q.y))-1.);
  }
  float limit=control.x*1.22;
  float borderDistance=1.-max(abs(u),abs(v));
  float gap=(motif>=3&&motif<=5)?1.:smoothstep(.025,.082,borderDistance);
  float mask=smoothstep(0.,.025,radial)*(1.-smoothstep(.975,1.,radial));
  float fill=smoothstep(.88,1.,control.x);
  float area=layoutMode==5?smoothstep(.665,.68,r):1.;
  float aa=clamp(fwidth(field)*.48,.009,.065);
  spot=mix((1.-smoothstep(limit-aa,limit+aa,field))*gap*mask,area,fill);
  if(motif==0){
   float z=d/max(limit,.001);
   float iris=.09+.57*smoothstep(.32,.57,z)+.52*stripe(z-.48,.062)+.53*stripe(z-.87,.057);
   spot*=mix(iris,1.,fill);
  }
  edge=stripe(field-limit,max(.045,aa))*gap*mask*(1.-fill)*smoothstep(0.,.045,control.x);
 }
 float pulse=0.;
 if(ink.glow==1)pulse=1.;
 if(ink.glow==2)pulse=.52+.48*sin(t*1.42*ink.speed);
 if(ink.glow==3)pulse=stripe(r-(fract(t*.24*ink.speed)*1.6-.3),.125);
 float base=spot*((form==2. ? .68:.48)+.24*facing)+edge*.72;
 return ink.tint*(base+(spot+.36*edge)*pulse*ink.strength);
}
`;
function makeInk(index){
 return {curvature:.2,settings:new T.Vector4(.35,.42,.58,.42),tint:new T.Color(),color:index?'#e2faff':'#64dcff',
 motif:index?5:0,layoutMode:index?5:0,offset:index?.035:0,glow:0,strength:.7,speed:1};
}
const inks=[makeInk(0),makeInk(1)];
const paired={value:false};
const brushes=inks.map(()=>({value:new T.DataTexture(new Uint8Array([255]),1,1,T.RedFormat)}));
brushes.forEach(b=>b.value.needsUpdate=true);
group=new T.Group();
canvas.style.background='radial-gradient(ellipse at 51% 48%, #082449 0%,#031124 31%,#010712 58%,#010308 90%)';
let quality=Math.min(2.5,Math.max(1.5,devicePixelRatio)),slow=0;
function resize(){
 const aspect=canvas.clientWidth/canvas.clientHeight,span=Math.max(2.15,(innerWidth<800?1.85:2.9)/aspect);
 camera.top=span;camera.bottom=-span;camera.right=aspect*span;camera.left=-camera.right;
 camera.updateProjectionMatrix();renderer.setPixelRatio(quality);renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
}
resize();window.onresize=resize;
const byId=id=>document.getElementById(id);
const sliders=[...document.querySelectorAll('aside input[type=range]')];
let active=0;
function refresh(){
 const fitGrid=typeof kind!=="undefined"&&(kind!==2);
 sliders[3].closest('label').querySelector('span').firstChild.nodeValue=fitGrid?'统一大小':'大小差异';
 const names=fitGrid?['等距排列','交错排列','半格错位','波动排列','内侧排列','外缘排列']:['中心放射','同心环列','旋转对称','螺旋排列','径向渐变','外缘聚集'];
 
 const ink=inks[active];
 byId('one').classList.toggle('active',active===0);
 byId('two').classList.toggle('active',active===1);
 byId('two').textContent=paired.value?'纹样二':'＋ 叠加';
 byId('remove').hidden=!active;
 byId('pattern').selectedIndex=ink.motif;
 byId('layout').selectedIndex=ink.layoutMode;
 byId('color').value=ink.color;
 byId('glow').selectedIndex=ink.glow;
 byId('light').hidden=!ink.glow;
 byId('rate').hidden=ink.glow<2;
 sliders.forEach((el,i)=>{
  el.value=Math.round([...ink.settings.toArray(),ink.curvature,ink.strength,ink.speed][i]*100);
  el.closest('label').querySelector('output').value=el.value+'%';
 });
 if(paired.value && inks[0].color===inks[1].color){
  ink.color=ink.color==='#e2faff'?'#64dcff':'#e2faff';
  byId('color').value=ink.color;
 }
 inks.forEach(item=>item.tint.set(item.color));
}
byId('one').onclick=()=>{active=0;refresh()};
byId('two').onclick=()=>{if(!paired.value&&(kind!==2)){inks[1].settings.copy(inks[0].settings);inks[1].layoutMode=inks[0].layoutMode;inks[1].motif=inks[0].motif===0?1:0}paired.value=true;active=1;refresh()};
byId('remove').onclick=()=>{paired.value=false;active=0;refresh()};
byId('pattern').onchange=e=>{
 if(e.target.selectedIndex===6){refresh();openPen();return}
 if(kind===0&&inks[active].settings.x===0)inks[active].settings.x=.28;inks[active].motif=e.target.selectedIndex;refresh();bubble()
};
byId('layout').onchange=e=>{inks[active].layoutMode=e.target.selectedIndex;if(kind!==2)inks[1-active].layoutMode=e.target.selectedIndex;bubble()};
byId('glow').onchange=e=>{inks[active].glow=e.target.selectedIndex;refresh();bubble()};
byId('color').oninput=e=>{inks[active].color=e.target.value;refresh()};
byId('shuffle').onclick=()=>{inks[active].offset=random();if(kind!==2)inks[1-active].offset=inks[active].offset};
sliders.forEach((el,i)=>{
 el.oninput=()=>{
  const ink=inks[active],value=el.value/100;
  if((kind!==2)&&i===1)inks[1-active].settings.y=value;
  if(i<4)ink.settings.setComponent(i,value);
  else if(i===4)ink.curvature=value;
  else ink[i===5?'strength':'speed']=value;
  refresh()
 };
 el.onchange=bubble
});
byId('reset').onclick=()=>{Object.assign(inks[active],makeInk(active));refresh()};
refresh();
const pen=byId('pen'),ctx=pen.getContext('2d',{willReadFrequently:true});
let past=[],future=[],last=null,erase=false;
const snapshot=()=>ctx.getImageData(0,0,256,256);
function openPen(){
 if(paired.value&&inks[1-active].motif===6){active=1-active;refresh()}
 past=[];future=[];last=null;erase=false;byId('erase').classList.remove('active');
 ctx.clearRect(0,0,256,256);
 if(inks[active].image)ctx.putImageData(inks[active].image,0,0);
 byId('hint').textContent='画一个单元，确认后按当前规则排列';
 byId('editor').showModal()
}
byId('draw').onclick=openPen;
byId('erase').onclick=e=>{erase=!erase;e.target.classList.toggle('active',erase)};
function stroke(e){
 const rect=pen.getBoundingClientRect(),point=[(e.clientX-rect.left)*256/rect.width,(e.clientY-rect.top)*256/rect.height];
 ctx.globalCompositeOperation=erase?'destination-out':'source-over';
 ctx.lineWidth=Number(byId('width').value);ctx.lineCap='round';ctx.strokeStyle='#94ebff';
 ctx.beginPath();ctx.moveTo(...(last||point));ctx.lineTo(point[0]+.01,point[1]);ctx.stroke();last=point
}
pen.onpointerdown=e=>{past.push(snapshot());future=[];pen.setPointerCapture(e.pointerId);stroke(e)};
pen.onpointermove=e=>{if(last)stroke(e)};
pen.onlostpointercapture=()=>last=null;
function restore(from,to){if(from.length){to.push(snapshot());ctx.putImageData(from.pop(),0,0)}}
byId('undo').onclick=()=>restore(past,future);
byId('redo').onclick=()=>restore(future,past);
byId('clear').onclick=()=>{past.push(snapshot());future=[];ctx.clearRect(0,0,256,256)};
byId('cancel').onclick=()=>byId('editor').close();
byId('apply').onclick=()=>{
 const img=snapshot(),n=256;
 let left=n,right=0,top=n,bottom=0;
 for(let i=0;i<n*n;i++)if(img.data[4*i+3]>100){
  const x=i%n,y=i>>8;
  left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 }
 if(left>right){byId('hint').textContent='请先画出纹样';return}
 const tmp=document.createElement('canvas');tmp.width=tmp.height=n;
 const g=tmp.getContext('2d'),w=right-left+1,h=bottom-top+1,k=188/Math.max(w,h);
 g.drawImage(pen,left,top,w,h,128-w*k/2,128-h*k/2,w*k,h*k);
 const mask=g.getImageData(0,0,n,n).data;
 const dist=new Float32Array(n*n);
 for(let i=0;i<dist.length;i++)dist[i]=mask[i*4+3]>100?0:400;
 for(const step of [1,-1]){
  for(let i=step===1?0:dist.length-1;i>=0&&i<dist.length;i+=step){
   for(const delta of [1,n,n-1,n+1]){
    const j=i-step*delta;
    if(j>=0&&j<dist.length&&Math.abs(j%n-i%n)<=1)
     dist[i]=Math.min(dist[i],dist[j]+(delta===1||delta===n?1:Math.SQRT2))
   }
  }
 }
 const tex=new T.DataTexture(Uint8Array.from(dist,x=>Math.min(255,x*6)),n,n,T.RedFormat);
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
 brushes[active].value.dispose();brushes[active].value=tex;
 inks[active].image=img;if(kind===0&&inks[active].settings.x===0)inks[active].settings.x=.28;inks[active].motif=6;refresh();byId('editor').close()
};
const views=[...document.querySelectorAll('nav button')];
const orientation=new T.Quaternion(), stepQ=new T.Quaternion(), axisQ=new T.Vector3()
const presets=[-Math.PI/2,-.59,0]
function viewAngles(){return kind===2?[0,1.04,Math.PI/2]:presets}
function fitView(i){return [[1.07,.93,.94],[.84,.79,.77],[1.17,1.01,.98],[.75,.75,.74]][kind][i]}
let held=null,px=0,py=0
function view(i){
 detail=false;byId('detail').textContent='纤维特写';spin=0
 tilt=viewAngles()[i];angle=0;zoom=fitView(i);
 orientation.setFromAxisAngle(axisQ.set(1,0,0),tilt)
 views.forEach((b,j)=>b.classList.toggle('active',j===i))
}
views.forEach((b,i)=>b.onclick=()=>view(i))
canvas.ondblclick=()=>mode==="edit"&&view(kind===2?1:2)
canvas.onpointerdown=e=>{
 if(held!==null||mode!=='edit')return
 held=e.pointerId;px=e.clientX;py=e.clientY;dragging=true
 canvas.setPointerCapture(held)
}
canvas.onpointermove=e=>{
 if(e.pointerId!==held)return
 const dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY
 const d=Math.hypot(dx,dy);if(!d)return
 // Camera looks toward +Z, so projected right is world -X.
 axisQ.set(-dy,dx,0).normalize()
 orientation.premultiply(stepQ.setFromAxisAngle(axisQ,d*4.8/Math.min(canvas.clientWidth,canvas.clientHeight))).normalize()
 views.forEach(b=>b.classList.remove('active'))
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(held===e.pointerId){held=null;dragging=false}
}
canvas.onwheel=e=>{if(mode!=="edit")return;e.preventDefault();zoom=Math.max(.5,Math.min(2.8,zoom*Math.exp(-.001*e.deltaY)))};
// Screen-space rocking independent of the user's saved viewing quaternion.
const driftQ=new T.Quaternion(),driftAxis=new T.Vector3(0,0,1)
let driftPhase=0
function sway(q,t){
 q.premultiply(driftQ.setFromAxisAngle(driftAxis,.079*sin(.51*t)+.018*sin(.93*t)))
}
function paint(){
 group.quaternion.copy(orientation)
 if(mode==='intro')group.quaternion.multiply(stepQ.setFromAxisAngle(axisQ.set(0,kind===2?0:1,kind===2?1:0),kind===1?.38*sin(driftPhase*.37):driftPhase*.16))
 const k=zoom*(1+1.45*magnify)*1
 if(mode!=='tank'){
 group.position.set(mode==='intro'&&!phone()?-camera.right*.35:0,mode==='intro'?camera.top*(phone()?.35:.01):0,0)
 if(kind===2){
  axisQ.set(0,0,-1).applyQuaternion(group.quaternion)
  const lift=.75*k
  group.position.x+=lift*axisQ.x;group.position.y+=lift*axisQ.y
 }
 }
 group.scale.set(k,k,-k);
 renderer.render(scene,mode==="tank"?lens:camera)
}
renderer.debug.onShaderError=(gl,p,v,f)=>{console.error(gl.getShaderInfoLog(v),gl.getShaderInfoLog(f));document.querySelector('#error').textContent='着色器加载失败，请刷新页面'};
function animateScene(ms){
 const elapsed=(ms-clock)/1000;
 if(elapsed>.1 && !document.hidden && quality>1.25 && ++slow>=5){
  quality=Math.max(1.25,quality*.87);slow=0;resize()
 }
 const dt=document.hidden?0:Math.min(.1,elapsed);clock=ms;
 time.value+=dt;
 frame(dt);paint()
}
document.querySelector('#save').onclick=()=>{
 const image=document.createElement('canvas');image.width=2700;image.height=900;
 const ctx=image.getContext('2d');ctx.fillStyle='#020916';ctx.fillRect(0,0,2700,900);
 const savedQ=orientation.clone();const old=[angle,tilt,zoom,detail,magnify,spin];spin=0;detail=false;magnify=0;renderer.setSize(1440,1440,false);camera.left=camera.bottom=-2.1;camera.right=camera.top=2.1;camera.updateProjectionMatrix();
 for(const [i,x] of viewAngles().entries()){
 orientation.setFromAxisAngle(axisQ.set(1,0,0),x);zoom=fitView(i);paint();ctx.drawImage(canvas,i*900,0,900,900)
 }
 ;[angle,tilt,zoom,detail,magnify,spin]=old;orientation.copy(savedQ);resize();paint();
 const link=document.createElement('a');link.download='FLOTTA-'+forms[kind][0]+'.png';link.href=image.toDataURL();link.click()
};
