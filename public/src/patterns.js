// UV space follows the living membrane. Branches and pigment never slide.
const vascular=(()=>{
 const c=document.createElement('canvas');c.width=c.height=1024
 const ctx=c.getContext('2d')
 function vein(x,y,a,l,w,n){
  ctx.beginPath();ctx.moveTo(x,y)
  for(let i=0;i<14;i++){
   a+=(random()-.5)*.26;x+=sin(a)*l/14;y+=cos(a)*l/14;ctx.lineTo(x,y)
   if(i%4===1&&n)vein(x,y,a+(random()>.5?1:-1)*(.28+.65*random()),l*.45,w*.56,n-1)
  }
  ctx.lineWidth=w*1.32;ctx.strokeStyle=n>2?'#acdfff':'#8c9fff';ctx.stroke()
 }
 for(let i=0;i<14;i++)vein(i*79,0,(6.5-i)*.042,1220,3,4)
 for(let i=0;i<24000;i++){
  let x=random(),y=random(),s=random()**6*2+.5
  ctx.fillStyle='rgba(208,245,255,'+(.1+.84*Math.exp(-(((y-.73-.07*cos(x*18))*25)**2)))+')'
  ctx.fillRect(x*1024,y*1024,s,s)
 }
 const tex=new T.CanvasTexture(c);tex.flipY=false;return tex
})()
const skin=fragmentShader+`
uniform sampler2D veins;
uniform vec3 pigment;
uniform float part,tip;
void main(){
 float u=st.x,v=st.y;
 vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
 float rim=pow(max(0.,1.-abs(N.z)),2.);
 float b=min(u,1.-u),e=min(v,1.-v);
 float border=exp(-b*100.)+exp(-e*110.);
 float axis=exp(-abs(u-.5)*100.);
 float vein=texture2D(veins,st).a;
 float wave=sin(17.*u+v*6.+t)+.55*sin(33.*u-7.*v+t*.63);
 float thread=pow(.5+.5*sin(u*367.+wave*2.+sin(v*15.)),10.);
 float shine=pow(abs(dot(N,normalize(vec3(-.32,.51,.8)))),14.);
 float flow=.5+.5*cos(t*2.4-13.*v+wave);
 vec3 hue=mix(pigment,vec3(.68,.57,1.),.16+.15*sin(5.*N.y+v*8.+t*.53));
 float light=.29+.09*wave+.13*thread+.55*rim+.54*border+.21*axis;
 float rib=stripe(sin((u+.037*sin(7.*v+u*5.))*18.85),.065);vec3 c=(hue+.095)*light+(.16+.36*flow)*rib*hue+vec3(.54,.92,1.)*vein*(.34+.64*flow)+vec3(.6,.8,1.)*shine*.44;
 if(part==1.&&form==2.)c+=hue*tip*v*v; if(part==0.||part==6.){
  float a=6.2831853*(form==3.?u:.34*u);
  float r=.37+.59*v;
  if(form==2.){a=6.2831853*u/15.;r=.29+.67*v;}
  vec3 ink=inkColor(firstInk,drawingA,a,r,1.-rim);
  if(paired)ink+=inkColor(secondInk,drawingB,a,r,1.-rim);
  c+=ink*.94;
  if(form==1.){
   vec2 p=(st-vec2(.48,.32))*vec2(1.,1.55);
   c+=vec3(.76,.62,1.)*(stripe(length(p)-.117,.023)+stripe(length(p)-.079,.012))*.64;
  }
 }else if(part==7.){c=vec3(.65,.84,1.)*(.75+.48*pulse+.2*band);alpha=(.42+.3*r)*(1.-smoothstep(.78,1.,v));}
 else if(part==2.){
  c=hue*(.28+.32*thread+.55*axis+.35*border+.5*rim)+shine*.52;
 }else if(part==3.){
  float barbs=pow(.5+.5*cos(260.*v-19.*abs(u-.5)),4.);
  c=hue*(.08+.7*axis+.6*barbs+.18*thread);
 }else if(part==4.) c=pigment*(.7+shine+axis+.2*flow);
 gl_FragColor=vec4(c,part==1.?.52:part==4.?.32:.64);
}`
function metricInk(src){
 return src.replace('vec3 inkColor(', 'vec2 cell;vec3 inkColor(')
 .replace('float parity=', 'if(form!=9.){u=cell.x;v=cell.y;}float parity=')
 .replace('float size=mix(1.,mix(.38,1.12,parity),control.w);','float size=.69+.25*control.w;')
 .replace('float sx=2.*fract(phase*sectors+.5*floor(radial*rows))-1.;','float sx=u;')
 .replace('float limit=control.x*1.22;', 'float limit=control.x*.97;')
 .replace('float mask=smoothstep(.0', 'float mask=smoothstep(.0')
 .replace('float fill=smoothstep(.88,1.,control.x);','float fill=0.;')
 .replace('float area=layoutMode', 'if(motif<3||motif==6) mask=1.;float area=layoutMode')
}
function makeBody(k,inks,paired,brushes,low=false,h={}){
 if(k===2)return floris(k,inks,paired,brushes,low,h)
 const g=new T.Group(),clock={value:0},cloud={value:h.cloud/100}
 const cycle={value:new T.Vector2()},uniforms={cycle,t:clock,form:{value:k},layer:{value:1},cloud,firstInk:{value:inks[0]},secondInk:{value:inks[1]},paired,drawingA:brushes[0],drawingB:brushes[1]}
 const bend=`
 ${k===1?'attribute float span;':''}
 uniform vec2 cycle;
 vec3 drift(vec3 p){
 ${k===1?`
 if(cycle.y>0.){
   if(span<=0.)return p;
   // Each wing retains its own hinge and flex, with a shared propulsion beat.
   float sx=sign(p.x),sy=sign(p.y);
   float id=(sx+1.)+.5*(sy+1.);
   float delay=.048+.012*sin(2.27*id+.83*t);
   float a=6.2831853*(cycle.x-delay*span)+.115*sin(1.92*id+.67*t);
   float reach=cos(a-1.508),pull=sin(a-1.508);
   float arc=span*(1.4-.4*span);
   float load=sin(3.141593*span);
   float flex=1.+.085*sin(id*1.76+.91*t);
   float sweep=arc*flex*(.48*reach-.12*pull);
   // The root remains fixed. The trailing edge stays on its side of the axis.
   float clearance=.115+.23*span+.14*load;
   float gap=abs(p.y)+.22*load+sy*sweep;
   float soft=.045*load;
   p.y=sy*.5*(gap+clearance+sqrt((gap-clearance)*(gap-clearance)+soft*soft));
   p.x*=1.+arc*flex*(.19*reach+.04*pull);
   p.z+=arc*flex*(.22*pull+.065*load*reach);
   p.z*=1.+.14*load*reach;
   return p;
 }
 float spread=smoothstep(.34,1.68,abs(p.x));
 float phase=fract(cycle.x-.074*spread);
 float stroke=smoothstep(.26,.49,phase)*(1.-smoothstep(.49,.99,phase));
 float breath=cycle.y>0.?(.075-.26*stroke):.061*sin(t*1.49-1.7*spread);
 p.x*=1.+breath*(.55+.45*spread);
 p.y*=1.-.62*breath;
 p.z+=p.y*spread*.075*sin((cycle.y>0.?phase*6.283:1.4*t)-spread);
 return p;`:''}
 if(cycle.y>0.){
 float lag=clamp((.35-p.y)*.4,0.,1.);
 float a=fract(cycle.x-.13*lag-.04*length(p.xz));
 float k=smoothstep(.26,.49,a)*(1.-smoothstep(.49,.99,a));
 float wave=sin(6.283*a);
 p.xz*=1.+(.118-.445*k)*(.57+.43*smoothstep(.0,.8,length(p.xz)));
 p.y*=.91+.265*k;
 p.z+=${k===1?'(.09*wave*p.x*p.x)':'.045*p.x*wave'};
 p.x+=lag*.22*wave;p.z+=lag*.15*cos(6.283*a);
 return p;
 }
 float a=1.32*t-1.72*length(p.xz)+.66*p.y;
 float tail=max(.0,.45-p.y);
 float pump=.056*sin(a)+.016*sin(2.*a);
 p.xz*=1.+pump;
 p.y+=.054*sin(a)+.023*sin(2.*a+.8*p.x);
 p.x+=.051*tail*tail*sin(t*1.11-tail*2.4+p.z*.8);
 p.z+=.038*tail*tail*cos(t*1.24-tail*2.9)+${k===1?'.055*p.x*p.x*sin(a)':'.052*p.x*sin(a)'};
 return p;
 }`
 const vertexShader='uniform float t;varying vec3 rest;varying vec2 st;varying vec3 pos;'+bend+`
 void main(){rest=position;st=uv;vec3 p=drift(position);pos=(modelViewMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*vec4(pos,1.);}`
 const frag=metricInk(fragmentShader)+`
 varying vec3 rest; uniform float part;
 vec3 tintLayer(Ink ink,sampler2D tex,float side){
 float d=ink.settings.y;
 float rows=form==1.?6.+floor(d*9.):4.+floor(d*6.99);
 float v=st.y,u=st.x;
 float f=v;
 float row=min(rows-1.,floor(f*rows)),m=(row+.5)/rows;
 float count=form==0.?floor((2.5+19.*pow(m,1.07))*rows/6.+.5):form==1.?floor(3.+d*5.):floor((3.5+10.*pow(sin(3.14159*m),.66))*rows/6.+.5);
 count=max(3.,count);
 if(form==0.)u+=.39*v;
 float phase=u*count+ink.offset;
 if(ink.layoutMode==1)phase+=.5*mod(row,2.);
 if(ink.layoutMode==2)phase+=.5;
 if(ink.layoutMode==3)phase+=.32*row;
 if(ink.layoutMode==4)phase+=.09*sin(6.283*m);
 float col=floor(phase);
 cell=vec2(fract(phase),fract(f*rows))*2.-1.;
 if(form==0.){
  float shear=.12*count/rows;
  cell.x+=shear*cell.y;
  cell.x*=1.0+.42*m;
 }
 if(form==3.){
 float panel=fract(u*10.);
 cell.x=(panel-.5)*2.65+.18*sin(phase*.0+ink.offset*6.283+row*float(ink.layoutMode));
 }
 float vis=1.; if(form==3.)vis=smoothstep(.10,.21,min(fract(u*10.),1.-fract(u*10.)))*smoothstep(.03,.15,v);
 if(form==0.&&row==0.)vis=smoothstep(.002,.055,v);
 if(form==1.)cell.x*=1.1;
 if(ink.layoutMode==5&&row<rows-2.)vis=0.;
 if(form==1.)vis*=smoothstep(.05,.135,u)*(1.-smoothstep(.865,.95,u));
 if(paired){cell.x=cell.x*2.+(side<.5?1.:-1.);vis*=1.-smoothstep(.86,1.,abs(cell.x));}
 return inkColor(ink,tex,6.2831853*u,.37+.59*clamp(f,0.,1.),.88)*vis;
 }
 void main(){
 vec3 norm=normalize(cross(dFdx(pos),dFdy(pos)));
 float r=pow(1.-abs(norm.z),1.7);
 float v=st.y,u=st.x;
 float a=6.283185*u;
 float pulse=.5+.5*cos(13.*v-2.6*t+1.7*sin(3.*a));
 float g=pow(max(0.,dot(norm,normalize(vec3(-.35,.62,.71)))),13.);
 float filament=pow(.5+.5*cos(137.*a+2.8*sin(11.*a+7.*v)),9.);
 float band=pow(.5+.5*cos(34.*a+8.*v+3.*sin(7.*a+12.*v)-t),3.);
 vec3 blue=form==3.?vec3(.62,.76,.91):vec3(.22,.55,.91);
 vec3 base=mix(blue,vec3(.96,.986,1.),.23+.46*pulse+.27*g);
 float light=.27+.19*band+.24*filament+.55*r+.38*g+.21*pulse;
 vec3 c=base*light;
 float alpha=.17+.28*r+.22*g+.12*band+.11*filament;
 if(part==0.||part==6.){
  if(form==1.){
   float stream=pow(.5+.5*cos(9.*abs(u-.5)+2.6*v-1.35*t+.8*sin(5.*v+t)),3.);
   float rim=pow(abs(v*2.-1.),7.);
   c=mix(vec3(.94,.965,1.),vec3(.79,.74,.97),.27+.69*stream)*(.67+.31*r+.27*g+.18*pulse)+vec3(.29,.28,.23)*rim;
   alpha=.29+.29*r+.17*stream+.17*g+.1*rim;
  }
  if(form==0.){alpha+=.31*exp(-pow(abs(v-.22)*8.,2.));c+=vec3(.52,.49,.4)*exp(-pow(abs(v-.22)*9.,2.));}
  if(form==3.)alpha*=.63;
  vec3 ink=tintLayer(firstInk,drawingA,0.);
  if(paired)ink+=tintLayer(secondInk,drawingB,1.);
  float mask=form==1.?.41:(gl_FrontFacing?0.:1.);
  c+=ink*mask;alpha+=.60*length(ink)*mask;
 }else if(part==1.){alpha*=.69;c+=.1*base;}
 else if(part==7.){c=vec3(.65,.84,1.)*(.75+.48*pulse+.2*band);alpha=(.42+.3*r)*(1.-smoothstep(.78,1.,v));}
 else if(part==2.){alpha=(.29+.3*r+.15*band)*(1.-smoothstep(.79,1.,v));c+=.26*base;}
 else {alpha=.26+.28*r;c+=.18*base;}
 if(part==5.){alpha*=.39;c*=.85;if(form==1.){c=vec3(.82,.78,.98)*(.58+.37*r+.17*pulse);alpha=.16+.12*r;}}
 if(form==1.){
  if(part==1.){
   float lace=pow(abs(2.*u-1.),5.)*(.64+.36*pulse);
   c=mix(vec3(.74,.71,.93),vec3(.98,.96,1.),.35+.54*lace)*(.64+.36*pulse+.23*r);alpha=.22+.29*lace+.23*r;
  }else if(part==4.){
   float fire=pow(.5+.5*cos(14.*v-4.*t),5.);
   c=vec3(.94,.97,1.)*(.81+.73*fire);alpha=.52+.4*fire;
  }else if(part==2.||part==3.){
   c=mix(vec3(.95,.95,1.),vec3(.77,.72,.94),.38*pulse)*(.74+.34*r+.21*filament);
   alpha=.29+.28*r+.15*pulse+.12*filament;
  }
 }else if(form==3.){
 float mint=(.23+.62*pow(.5+.5*cos(10.*a+3.14159),3.))*(.52+.48*pulse);
 c=mix(c,vec3(.85,.97,.99)*light,.82)+max(c-base*light,vec3(0.))*.76;
 c+=mint*vec3(-.21,.24,.09);alpha+=.085*mint;
 }
 gl_FragColor=vec4(c,min(.94,alpha));}`
 const sets=[],lines=[],powers=[],dots=[],weights=[],lineSpan=[],dotSpan=[]
 function grid(id,n,m,fn,flip=false){
  if(low){n=Math.ceil(n*.52);m=Math.max(6,Math.ceil(m*.56))}
  let d=sets[id]??={p:[],uv:[],idx:[]},b=d.p.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const point=fn(i/n,j/m);d.p.push(...point);d.uv.push(j/m,i/n);if(B)(d.span??=[]).push(point.span??0)
   if(i&&j){let z=b+i*(m+1)+j,l=z-m-1;if(A&&id===0&&i===1){d.idx.push(b,z-1,z);continue}d.idx.push(...(flip?[l-1,z-1,z,l-1,z,l]:[l-1,l,z,l-1,z,z-1]))}
  }
  if(id===0&&A){
   const arc=[0],dist=(a,c)=>Math.hypot(...[0,1,2].map(k=>d.p[a*3+k]-d.p[c*3+k]))
   for(let i=0;i<=n;i++){
    let off=b+i*(m+1),circ=[0],dr=0
    for(let j=1;j<=m;j++){
     circ.push(circ[j-1]+dist(off+j,off+j-1))
     if(i)dr+=dist(off+j,off+j-m-1)
    }
    if(i)arc.push(arc[i-1]+dr/m)
    if(circ[m]>1e-6)for(let j=0;j<=m;j++)d.uv[(off+j)*2]=circ[j]/circ[m]
   }
   for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)d.uv[(b+i*(m+1)+j)*2+1]=.63*i/n+.37*arc[i]/arc[n]
  }
 }
 function line(fn,n,p){
  if(low)n=Math.max(3,Math.ceil(n*.55))
  let a=fn(0)
  for(let i=1;i<=n;i++){let b=fn(i/n);lines.push(...a,...b);powers.push(p,p);if(B)lineSpan.push(a.span??0,b.span??0);a=b}
 }
 function dot(p,w=1){dots.push(...p);weights.push(w);if(B)dotSpan.push(p.span??0)}
 const env=t=>Math.max(0,sin(PI*t)),A=k===0,B=k===1
 function veil(t,u){
  const a=tau*u, q=a+3.54*t+.095*sin(4*a-3*t)
  const r=1.42*t**1.15*(.95+.10*cos(5*a+3*t)+.035*sin(11*a-4*t))
  return [.26*(1-t)**1.6*cos(5.9*t)+r*cos(q),1.96-1.78*t+t*t*(.157*sin(a+1)+.081*cos(5*a+2*t)+.026*sin(15*a)),.17*(1-t)*sin(5.9*t)+r*sin(q)*.94]
 }
 if(B){
 // A suspended spindle, open crown and paired combs
 function body(t,u){
  let a=tau*u,r=.115*env(t)**.78*(1.2-.58*t)*(.96+.04*cos(8*a))
  return [r*cos(a),.024-.38*t,.82*r*sin(a)]
 }
 grid(3,74,64,body,true)
 for(let i=0;i<12;i++){
  line(t=>body(t,i/12),65,.55)
  for(let j=1;j<14;j++)dot(body(j/14,i/12),.57)
 }
 for(let sx of [-1,1]){
  for(let i=0;i<6;i++){
   const f=i/5
   function plume(t,u){
    let a=tau*u,r=.011*(1-t**2)*(.74+.26*sin(PI*t))
    return [sx*(.035*t+(.12+.23*f)*t*t+r*cos(a)),.67*t-.28*f*t*t,.11*sin(PI*t)*cos(i*1.67)+r*sin(a)]
   }
   grid(4,58,8,plume)
   line(t=>plume(t,0),72,i%2?.53:.94)
  }
  for(let i=0;i<10;i++){
   let f=i/9
   line(t=>[sx*(.25*env(t)**.77+.14*t),-.02-.37*t+.12*env(t)-.107*f*t,.082*env(t)*f],60,i?.16:.72)
  }
 }
 for(let sx of [-1,1])for(let sy of [-1,1]){
  function wing(t,u,inner=0){
   let w=2*u-1,h=env(t),ripple=.042*h*w**4*sin(27*t+2*w)
   let x=.055+1.08*t+1.07*h+.29*w*h-.15*inner*h+ripple
   let y=.115+1.94*t**1.46-.21*h*w+.048*h*sin(5*t+3*w)-.12*inner*t
   let z=(.048*(1-t)+.32*h)*w-.46*h-.42*t+.135*inner*h+.7*ripple
   const point=[sx*x,sy*y,sy*z];point.span=t;return point
  }
  grid(0,150,60,wing,sx<0)
  grid(5,116,44,(t,u)=>wing(t,u,1),sx<0)
  for(let layer of [0,1])for(let edge of [0,1])
   line(t=>wing(t,edge,layer),152,layer?.38:.78)
  for(let j=-2;j<=2;j++){
   const f=j/2
   function vein(t){
    let u=.5+.42*f*(.21+.79*t)+.06*env(t)*sin(t*5+j)
    return wing(t,u)
   }
   line(vein,136,j===0?.72:.25)
   line(t=>{let p=vein(0);return [p[0]*t*t,p[1]*t,p[2]*t]},24,.61)
   for(let i=1;i<6;i++){
    let a=.08+.127*i
    line(t=>wing(a+.14*t,.5+.42*f*(.21+.79*a)+.06*env(a)*sin(a*5+j)+.076*t*t),25,.17)
   }
  }
 }
 // Three flared lobes below the wing roots; the two lateral lobes mirror each other.
 for(let j of [-1,0,1]){
  function petal(t,u){
   let w=2*u-1,h=env(t),a=(j*2+w)*PI/3
   let p=body(.75,.25-a/tau)
   let width=(.176+.04*cos(30*t)*w*w)*h*w, s=Math.abs(j)
   return [p[0]*(1-t)+j*(.73*t+.13*h)+width,
    p[1]-t*(1.21-.23*s)+.08*h*cos(w*PI)+.04*h*cos(24*t)*w*w,
    p[2]*(1-t)+(1-1.5*s)*(.87*t+.21*h)+.09*h*cos(4*w)]
  }
  grid(1,126,44,petal)
  for(let i=0;i<=22;i++)line(t=>petal(t,i/22),118,i%22?.113:.85)
  for(let k=-6;k<=6;k++){
   let u=.5+k/13,phase=2.39*Math.abs(k)+Math.abs(j)
   line(t=>{let p=petal(t,u)
    return [p[0]+t*(j*.14+k*.048)*sin(6*t+phase),p[1]-(.62+.39*cos(phase)**2)*t*t,p[2]+.26*t*t*sin(6*t+phase)]},128,.46)
  }
 }
 }else{
 function bulb(t,u){
  const b=tau*u,r=.139+.079*t+.724*env(t)**.62
  return [r*cos(b),2.08-1.74*t,r*sin(b)]
 }
 let shell=A?veil:B?fin:bulb
 grid(0,160,288,shell,!B)
 const ribs=A?164:B?72:10
 for(let j=0;j<ribs;j++){
  let u=j/ribs
  line(t=>shell(t,u),112,A?(j%7?.143:.55):B?(j%8?.15:.51):.91)
  if(!A&&(!B||j%8===0)){
   for(let z=0;z<76;z++){
    let v=.07+.84*z/76
    line(t=>shell(v+.002*sin(PI*t),Math.max(0,u+(t-.5)*(B?.008:.015))),4,.67)
    dot(shell(v,u),.72)
   }
  }
 }
 for(let t of [0,1,.986])line(u=>shell(t,u),320,1.1)
 if(A){
  for(let j=1;j<=2;j++){
   function inner(t,u){
    let v=.28*t+(j===1?.12:.24)+.304*t,p=veil(v,u),q=.93-.17*t-.20*(j-1)
    let dx=.26*(1-v)**1.6*cos(5.9*v),dz=.17*(1-v)*sin(5.9*v)
    return [dx+(p[0]-dx)*q,p[1],dz+(p[2]-dz)*q]
   }
   grid(5,84,144,inner,true)
   line(u=>inner(1,u),240,.38)
   for(let i=0;i<46;i++)line(t=>inner(t,i/46),74,.15)
  }
  for(let j=1;j<=32;j++)line(u=>veil(j/33,u),198,j%4?.085:.19)
  for(let j=0;j<3;j++)line(u=>veil(.865+j*.043+.019*sin(6*tau*u),u),260,.54)
  for(let j=0;j<1280;j++)dot(veil(.03+.96*random(),random()),random()**3*1.75+.26)
 }else{
  function skirt(t,u){
   let b=tau*u,p=bulb(1,u),r=.26*t*t+.045*t*cos(10*b)
   return [p[0]+r*cos(b),p[1]-.27*t+.055*t*t*cos(10*b),p[2]+r*sin(b)]
  }
  grid(1,52,276,skirt,!B)
  for(let t of [.79,.93,1])line(u=>skirt(t,u),340,.8)
  for(let i=0;i<120;i++)line(t=>skirt(t,i/120),38,.25)
  {
   const bell=(t,u)=>{let r=.09+.33*env(t)**.64+.085*cos(t*9)*env(t);return [r*cos(tau*u),2.08-1.14*t,r*sin(tau*u)]}
   grid(3,90,100,bell,true)
   for(let t of [.23,.4,.46,.84,.96,1])line(u=>bell(t,u),116,.99)
   for(let j=0;j<42;j++){
    let u=j/42
    line(t=>bell(t,u),80,.35)
    for(let h=0;h<26;h++)dot(bell(h/26,u),.83)
    const pendant=t=>{let r=.09+.14*t*env(t);return [r*cos(tau*u),.94-t*(.47+.076*cos(8*tau*u)),r*sin(tau*u)]}
    line(pendant,36,.46);dot(pendant(1),1.22)
   }
   let N=low?96:162
   for(let j=0;j<N;j++){
    let u=j/N,a=tau*u,p=skirt(1,u),ph=j*2.39996,spread=.5+.5*sin(ph),L=(2.52-1.4*spread)*(.8+.2*cos(3*ph))
    const strand=t=>{
     let r=(.14+1.72*spread)*t+.29*env(t)+.14*t*sin(5*t+ph),b=a+.32*sin(4*t+ph)
     return [p[0]+r*cos(b),p[1]-L*t+.57*spread*env(t)+.09*t*sin(8*t+ph),p[2]+r*sin(b)]
    }
    line(strand,84,.29+.25*cos(ph)**2);dot(strand(1),2.12)
   }
   let crown=(t,u)=>{
    let b=tau*u,r=.139+.032*sin(PI*t*4)+.073*t*t
    return [r*cos(b),2.08+.22*t+.056*t*t*cos(6*b),r*sin(b)]
   }
   grid(3,50,138,crown,true)
   for(let t of [.12,.56,1])line(u=>crown(t,u),136,.88)
   for(let i=0;i<6;i++)line(t=>crown(t,i/6),40,.76)
   for(let i=0;i<10;i++)for(let j=1;j<=6;j++)line(t=>bulb(t,i/10+.008*sin(j*2)*env(t)),95,.22)
  }
 }
 const count=A?10:B?8:4,thin=A?62:B?30:16
 function limb(i,strand){
  const n=strand?thin:count,u=(!strand&&!A&&!B?i:i+.5)/n,b=tau*u,ph=i*2.399
  let origin=B?deck(.5,.5+(u-.5)*.355,true):A?shell(1,u):skirt(0,u)
  let L=A?1.29+.76*(.5+.5*cos(ph)):B?1.47+.58*(.5+.5*cos(ph)):strand?(i%8===0?2.46:1.38+.77*(.5+.5*cos(ph))):(i%2===0?2.82:1.84)+.1*sin(ph)
  if(A)L+=origin[1]-.28
  let axis=t=>{
   let r=(A?-.31:B?.31:!strand&&i%2===0?.51:.255)*t+.052*t*sin(6*t+ph)
   return [origin[0]+(B?.54*(u-.5)*t:r*cos(b))+.096*t*sin(6*t+b),origin[1]-t*L,origin[2]+(B?.065*sin(ph)*t+.15*t*cos(ph):r*sin(b))+.067*t*sin(4*t+b)]
  }
  if(strand){
   line(axis,92,.28+.23*cos(ph)**2)
   for(let j=0;j<39;j++)dot(axis((j+random())/39),A?.83:.42)
   return
  }
  function ribbon(t,w){
   const q=axis(t),a=!A&&!B&&i%2===0?.54*sin(7*t+ph):(B?0:b+PI*.5)+.72*sin(5*t+ph)+t*1.5,
   width=(A?.052:B?.062:(i%2===0?.101:.044))*(.17+.83*env(.15+.85*t)**.65)*(1-t**6)*(w*2-1)
   return [q[0]+width*cos(a),q[1],q[2]+width*sin(a)]
  }
  grid(!A&&!B&&i%2===0?7:2,106,12,ribbon)
  for(let j=0;j<=6;j++)line(t=>ribbon(t,j/6),96,!A&&!B&&i%2===0?(j%6?.42:1.1):(j%6?.14:.71))
  if(A&&i%2===0)for(let j=0;j<97;j++)for(let s of [-1,1]){
   let h=j/97,t=.45+.45*h
   line(v=>{let q=axis(t+.082*v),d=.092*env(h)*s*v;return [q[0]-d*sin(b),q[1],q[2]+d*cos(b)]},8,.45)
  }
 }
 if(A){for(let j=0;j<count;j++)limb(j,false)
 for(let j=0;j<thin;j++)limb(j,true)}
 }
 sets.forEach(({p,uv,idx,span},id)=>{
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
  if(B)geo.setAttribute('span',new T.Float32BufferAttribute(span,1))
  let m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...uniforms,part:{value:id}},vertexShader,fragmentShader:frag,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true}));m.renderOrder=id===0?3:1;g.add(m)
 })
 for(let points of [false,true]){
  let geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(points?dots:lines,3))
  geom.setAttribute('light',new T.Float32BufferAttribute(points?weights:powers,1))
  if(B)geom.setAttribute('span',new T.Float32BufferAttribute(points?dotSpan:lineSpan,1))
  let mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'uniform float t;uniform float cloud;attribute float light;varying float lum;varying float f;'+bend+`
  void main(){vec3 p=drift(position);f=.5+.5*sin(8.*p.y+2.6*t+2.*abs(p.x));
  lum=light>2.?2.55:light*${low?'.52':'1.'}*(.42+.58*f)*${points?'cloud':'1.'};gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=light>2.?4.5:2.2+light*3.1;}`,
  fragmentShader:`varying float lum;varying float f;void main(){
  vec3 c=${B?'mix(vec3(.78,.76,.96),vec3(1.,1.,1.),f)':!A?'mix(vec3(.47,.87,.78),vec3(.96,1.,.98),f)':'mix(vec3(.43,.73,1.),vec3(1.,.99,.94),f)'};
  ${points?'float d=length(gl_PointCoord-.5);gl_FragColor=vec4('+(A?'vec3(1.,.81,.45)':'(lum>2.5?vec3(.5,.96,.76):c)')+',lum*(exp(-18.*d*d)+.18*exp(-5.*d*d)));':'gl_FragColor=vec4(c,lum);'}
  }`})
  let m=points?new T.Points(geom,mat):new T.LineSegments(geom,mat);m.renderOrder=5;g.add(m)
 }
 sparks(g,k,clock,cloud,low)
 g.userData={clock,cloud,cycle,fit:()=>1}
 return g
}
function sparks(g,k,t,cloud,low){
 const geo=new T.BufferGeometry()
 const count=low?[3700,1500,0,2100][k]:[22800,9400,0,11200][k]
 geo.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:count*3},random),3))
 const m=new T.ShaderMaterial({uniforms:{t,cloud,cursor,k:{value:k}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float t,k,cloud;uniform vec2 cursor;varying float power,shade;
 void main(){
 float a=position.x*6.2831853,u=position.y,z=position.z;
 float b=.5+.5*cos(t*1.13+sin(a*3.)+u*1.8);
 float r=.12+u*(.98+.72*b)+.18*sin(4.*a+t);
 a+=(k==0.?.025*sin(t):t*.25)+u+.19*sin(8.*u+t);
 vec3 p=vec3(cos(a),sin(a),.38*sin(4.*a+t)+z-.5)*r;
 if(k<1.5)p.y=p.y*.63-.28*u;
 float seed=fract(position.x*139.4+z*47.);
 if(k==3.){
  float ring=.18+.84*pow(max(0.,sin(3.14159*u)),.62)+.86*seed*seed+.063*sin(a*6.+t);
  p=vec3(ring*cos(a),2.34-2.72*u+.24*sin(t*.55+5.*a),ring*sin(a));
  if(seed<.19)p=vec3(cos(a)*(1.+u),.1-2.2*u,sin(a)*(1.+u));
 }else{
  p=vec3(cos(a),sin(a),z-.5)*(.9+1.19*u+.12*sin(t+a*3.));
  if(k==1.)p.x*=.93;
 }
 shade=seed;
 vec4 q=projectionMatrix*modelViewMatrix*vec4(p,1.);
 vec2 d=q.xy/q.w-cursor;float touch=exp(-48.*dot(d,d));q.xy+=q.w*.81*d*touch;
 power=cloud*1.56*(.25+.71*z*z)*(.68+.32*cos(t+a*13.))*(1.3-b*.65)*(1.+2.*touch);
 gl_Position=q;gl_PointSize=(2.0+4.3*pow(z,7.)+touch*2.)*${low?'.68':'1.'};
 }`,
 fragmentShader:`varying float power,shade;uniform float k;void main(){
 vec2 p=gl_PointCoord-.5;float r=dot(p,p);
 vec3 c=k==3.?mix(vec3(.21,.94,.72),vec3(.72,1.,.93),shade):k==1.?mix(vec3(.81,.77,.98),vec3(1.),shade):shade<.22?vec3(1.,.77,.39):mix(vec3(.27,.65,1.),vec3(1.),shade);
 gl_FragColor=vec4(c,power*(1.65*exp(-57.*r)+.25*exp(-12.*r)));}`})
 const points=new T.Points(geo,m);points.frustumCulled=false;g.add(points)
}
