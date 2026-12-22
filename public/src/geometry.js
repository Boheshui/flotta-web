function floris(kind,inks,paired,brushes,low,shape){
const vertexShader=`
uniform float t; uniform vec2 cycle;
varying vec2 st;
varying vec3 pos;
void main(){
 st=uv;
 vec3 p=position;
 float r=length(p.xy);
 if(cycle.y==0.){
 float b=sin(t*1.42-1.4*r)-sin(-1.4*r);
 p.xy*=1.+.068*b;
 p.z+=.11*b+.032*r*sin(t*1.42+p.y*5.);
 }else{
 // The rim closes on the thrust phase, with the distal tissue following.
 float lag=clamp(-p.z,0.,1.8);
 float edge=smoothstep(.72,1.32,r);
 float beat=fract(cycle.x+.022*(1.-edge)-.105*lag+.008*sin(p.x*4.+p.y*2.));
 float k=.13*(1.-smoothstep(0.,.30,beat))+smoothstep(.30,.48,beat)-.48*smoothstep(.48,.73,beat)-.39*smoothstep(.73,1.,beat);
 float roll=edge*(.48+.52*smoothstep(.0,.18,lag));
 p.xy*=1.-k*(cycle.y*(.57+.43*min(1.,r))+.17*roll)+.015*sin(3.*p.x+t-2.*r);
 p.z+=k*(.31*max(0.,p.z)-.14*edge+.22*roll*roll)+.047*r*sin(1.6*t+p.y*5.-lag*4.);
 }
 pos=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*vec4(pos,1.);
}`;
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
  // One UV island per petal. Both layers share root, midline and tip.
  float rows=2.+floor(4.99*density);
  float sectors=1.;
  float radial=(r-.23)/.69;
  float phase=st.x+offset;
  if(layoutMode==1)phase+=.14*cos(3.14159265*floor(radial*rows));
  if(layoutMode==2)phase+=.18*sin(radial*6.2831853);
  if(layoutMode==3)phase+=.5*(radial-.5);
  if(layoutMode==4)radial=pow(max(radial,0.),1.6);
  if(layoutMode==5){radial=(r-.62)/.32;rows=1.+floor(2.99*density);}
  float v=fract(radial*rows)*2.-1.;
  float u=fract(phase*sectors)*2.-1.;
  float parity=mod(floor(phase*sectors)+floor(radial*rows),2.);
  float size=mix(1.,mix(.38,1.12,parity),control.w);
  float x=u+.31*(bend-.5)*(1.-v*v)*(1.-u*u);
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
  float p=6.2831853*(st.x-.5+offset);
  float h=radial*6.2831853;
  float twist=layoutMode==3?h*.43:layoutMode==2?.16*sin(h):layoutMode==1?.09*cos(h*rows):0.;
  float width=1.+control.w*.48*cos(3.*p+2.*h);
  if(motif==3){
    float q=(p+twist)*(1.+floor(3.*density))*.5+bend*1.5*sin(h*1.5+p*2.)+e*.47*cos(h*5.+p*4.);
    field=abs(sin(q))*2.2/width;
  }
  if(motif==4){
    float q=h*rows*.5+(.22+bend)*sin(4.*p+h)+e*.48*sin(11.*p+h*3.)+twist;
    field=abs(sin(q))*1.65/width;
  }
  if(motif==5){
    float q=(p+twist)*(1.+floor(3.*density))*.25+bend*.86*sin(h+p*3.)+e*.32*sin(3.*h+5.*p);
    field=min(abs(sin(q))*1.53,abs(cos(q))*4.6)/width;
  }
  if(motif==6){
   vec2 q=vec2(x,y)/(size*scallop);
   field=texture2D(brush,clamp(.5+.5*q,0.,1.)).r*2.;
   field+=max(0.,max(abs(q.x),abs(q.y))-1.);
  }
  float limit=control.x*1.22;
  // Extend only the outer contour towards both ends of the petal axis.
  if(motif==0){
   float transverse=abs(x*(1.+.48*bend));
   float axial=1.-transverse/max(length(vec2(transverse,y)),.00001);
   float taper=axial*axial*(.26*(1.-smoothstep(.78,1.08,limit)));
   field=d/(1.+taper);
  }
  float borderDistance=1.-max(abs(u),abs(v));
  float gap=(motif>=3&&motif<=5)?1.:smoothstep(.025,.082,borderDistance);
  float mask=smoothstep(0.,.025,radial)*(1.-smoothstep(.975,1.,radial));
  float fill=smoothstep(.88,1.,control.x);
  float area=layoutMode==5?smoothstep(.665,.68,r):1.;
  float aa=clamp(fwidth(field)*.48,.009,.065);
  spot=mix((1.-smoothstep(limit-aa,limit+aa,field))*gap*mask,area,fill);
  if(motif==0){
   float z=d/max(limit,.001);
   float iris=.09+.57*smoothstep(.32,.57,z)+.52*stripe(z-.48,.062)+.53*stripe(field/max(limit,.001)-.87,.057);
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
void main(){
 float a=(st.x-.5)*.41887902,r=st.y;
 vec3 n=normalize(cross(dFdx(pos),dFdy(pos)));
 float rim=pow(1.-abs(n.z),2.);
 float w=a+.085*sin(4.*a+5.*r)+.03*cos(13.*a-7.*r);
 float fold=sin(8.*w+r*3.);
 float canal=stripe(sin(12.*w+sin(r*9.)),.095);
 float thread=stripe(sin(72.*w+sin(r*17.+a*4.)),.16);
 float petal=stripe(r-.34-.13*cos(4.*a+.45),.073);
 float light=.12+.3*sq(fold)+.39*petal+.25*canal+.13*thread*r;
 float border=stripe(1.-r,.009)+.31*stripe(1.-r,.065);
 
 vec3 c=mix(vec3(.06,.23,.78),vec3(.24,.58,1.),.5+.5*fold);
 if(form<.5)c=vec3(.45,.68,.89);
 if(form>1.5)c=form>2.5?vec3(.68,.83,.84):vec3(.23,.58,.79);
 c*=light;
 float path=4.*a+.42*sin(6.*r+2.*a);
 float rib=sin(path);
 float comb=stripe(rib,.16)*stripe(sin(120.*r),.51)+stripe(rib,.039)*.53;
 float wave=17.*r-t*2.3+.8*cos(3.*a);
 vec3 pearl=form>2.5?vec3(1.,.84,.53):vec3(.49,.87,1.);
 c+=smoothstep(.08,.32,r)*comb*pearl*(.33+1.05*pow(.5+.5*cos(wave),4.));
 if(form>1.5)c*=.44;
 else c+=vec3(.55,.81,1.)*stripe(r,.12)*.72;
 if(layer>.9){
  c+=inkColor(firstInk,drawingA,a,r,rim);
  if(paired){
   vec3 second=inkColor(secondInk,drawingB,a,r,rim);
   c+=second*(.75+.38*rim);
  }
 }
 c+=vec3(.34,.63,1.)*(rim+.7*border+.3*petal);
 c+=vec3(.23,.66,.83)*pow(abs(n.y),5.)*.32;
 float vein=sin((form==2.?90.:64.)*a+3.*sin(9.*r+6.*a+t*.63)+1.2*sin(31.*r+9.*a-t)+2.*fold);
 float film=.5+.5*sin(17.*r+3.*fold+.8*sin(8.*a+t)+n.y*3.-t);
 c+=mix(vec3(.04,.18,.46),vec3(.43,.78,.97),film)*(.18+.46*stripe(vein,.22)*smoothstep(.24,.8,r))*(.4+rim+film);
 c+=vec3(.43,.76,1.)*exp(-r*r*65.);
 float alpha=.34+.38*rim+.22*light+.21*border;
 if(form>1.5)alpha=.115+.47*rim+.36*border+.18*max(c.r,c.g);
 if(form==2. && layer>.9)alpha+=.15*smoothstep(.22,.42,r)*(1.-smoothstep(.86,1.,r));
 gl_FragColor=vec4(c*(layer>.9?1.24:1.),min(.94,(alpha+float(form<1.5)*.29*(1.-smoothstep(.54,1.,r)))*layer));
}`;
const time={value:0},cycle={value:new T.Vector2()};
const group=new T.Group();group.userData.clock=time;
group.userData.cycle=cycle;
group.userData.cloud={value:shape.cloud/100};
// Shared centerline, curved lamina and midrib for all fifteen lobes.
function tongue(j,u,x,y,lower=false){
 const a=tau*j/16+.022*sin(PI*u),r=.014+(lower?1.29:1.46)*u
 const env=Math.pow(Math.max(0,sin(PI*u)),lower?.39:.52)*(lower?1:Math.pow(1-u,.48)*1.53)
 const w=Math.min(.18*r,env*(.049+.134*u))*x
 const h=.31+.092*sin(PI*u*2.32)-.42*u**2.25+.135*sin(4*a+.7)*u**1.6
 const curl=.067*sin(10*u+.4)*u+.066*x*x*env+.042*x*sin(7*u+2*a)*env
 return [r*cos(a)-w*sin(a),r*sin(a)+w*cos(a),h+curl+y*env-(lower?.23*u*u*(3-2*u)+.054*u+.086*env:0)]
}
function membrane(r,a){
 const j=Math.round(a*16/tau),x=(a*16/tau-j)*2
 const u=r
 return tongue(j,u,x,.048*(1-x*x))
}
function surface(uCount,vCount,fn,material){
 if(low){uCount=Math.ceil(uCount*.42);vCount=Math.ceil(vCount*.45)}
 if(kind===2&&material.uniforms.form)uCount=16*(low?12:30);
 const geo=new T.PlaneGeometry(1,1,uCount,vCount),{position,uv}=geo.attributes;
 for(let i=0;i<position.count;i++)position.setXYZ(i,...fn(uv.getX(i),uv.getY(i)));
 if(material.vertexShader.includes("attribute float trail"))geo.setAttribute("trail",new T.Float32BufferAttribute(Array.from({length:uv.count},(_,i)=>uv.getX(i)),1));
 const mesh=new T.Mesh(geo,material);group.add(mesh);return mesh;
}
for(const layer of [.51,1]){
 const mat=new T.ShaderMaterial({uniforms:{form:{value:kind},firstInk:{value:inks[0]},secondInk:{value:inks[1]},paired,drawingA:brushes[0],drawingB:brushes[1],cycle,t:time,layer:{value:layer}},vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const nx=low?16:48,ny=low?42:100,lower=layer<1
 const verts=[],coords=[],faces=[]
 for(let j=0;j<16;j++){
  const base=verts.length/3
  for(let i=0;i<=ny;i++)for(let k=0;k<=nx;k++){
   const u=i/ny,x=k/nx*2-1
   verts.push(...tongue(j,u,x,.044*Math.sqrt(Math.max(0,1-x*x)),lower))
   coords.push(k/nx,u)
   if(i && k){
    const d=base+i*(nx+1)+k
    faces.push(d-nx-2,d-1,d,d-nx-2,d,d-nx-1)
   }
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geom.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 geom.setIndex(faces)
 const shell=new T.Mesh(geom,mat);group.add(shell)
 if(layer===1){
  shell.renderOrder=2;
  mat.blending=T.NormalBlending;
  mat.forceSinglePass=true;
 }
}
function lineMaterial(color,opacity){
 return new T.ShaderMaterial({forceSinglePass:true,vertexShader,fragmentShader:'void main(){gl_FragColor=vec4('+color+','+opacity+');}',uniforms:{cycle,t:time},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
}
function strands(count,steps,fn,mat,stride=low&&count>60?3:1,track){
 const points=[];
 steps=Math.ceil(steps*(low?.31:steps>300?.88:.67));
 for(let j=0;j<count;j+=stride){
 let prev=fn(j,0);
 for(let i=1;i<=steps;i++){const p=fn(j,i/steps);points.push(...prev,...p);prev=p}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 if(mat.vertexShader.includes('attribute float trail')){
  const arr=new Float32Array(points.length/3);
  for(let i=0;i<arr.length;i++)arr[i]=track?track(Math.floor(i/(2*steps)),((i>>1)%steps+i%2)/steps):((i>>1)%steps+i%2)/steps;
  geo.setAttribute('trail',new T.BufferAttribute(arr,1))
 }
 group.add(new T.LineSegments(geo,mat))
}
if(kind>=2){
 const organ=new T.Color().setStyle(kind===2?shape.core:'#ffda81').convertLinearToSRGB();
 function sac(x,y,z,r,h,phase,opacity){
 const material=lineMaterial('.9,.9,.9',opacity);
 material.uniforms.tint={value:organ};
 material.fragmentShader='uniform vec3 tint; varying vec2 st; void main(){float l=.5+.5*sin(st.x*31.+st.y*6.);gl_FragColor=vec4(tint*(.7+.5*l),'+opacity+');}';
 surface(36,22,(u,v)=>{
 const a=u*tau,q=v*PI,w=r*sin(q)*(1+.135*cos(5*a+phase+q));
 return [x+w*cos(a),y+w*sin(a),z+h*cos(q)]
 },material)
 }
 if(kind===2){
 sac(0,0,.31,.052,.065,0,.88);
 const N=Math.round(6+(shape.count-24)/16);
 function ribbon(j,u,v){
 const a=tau*j/(3*N),main=j%3===0,l=u*(tau-.52+.22*sin(j)),w=(main?.026:.009)*(.4+shape.width*.023)*sin(PI*u)**.65;
 const twist=u*(2+shape.twist*.081)+j,rad=.21+(.31+.002*shape.length)*(1-cos(l))*(.91+.13*cos(j))+v*w*cos(twist);
 const q=a+(.16+.003*shape.spread)*sin(l)+.32*u+.047*sin(l*3+j);
 return [rad*cos(q),rad*sin(q),.23-(.18+shape.length*.004)*(1-cos(l))+.23*sin(l*2+j)*u+v*w*sin(twist)]
 }
 const gauze=filament('.41,.79,1.',.16);
 gauze.vertexShader=gauze.vertexShader.replace('.026-.083',''+(.01+shape.flex*.0007)+'-.083');
 for(let j=0;j<N*3;j++)surface(94,4,(u,v)=>ribbon(j,u,2*v-1),gauze);
 strands(N*6,120,(j,u)=>ribbon(j>>1,u,j%2?1:-1),filament('.64,.9,1.',.21+shape.tip*.003));
 const perPetal=Math.round((800+16*shape.density)/(low?45:16));
 strands(perPetal*16,47,(j,u)=>{
 const a=tau*Math.floor(j/perPetal)/16,i=j%perPetal;
 const q=a+.037*sin(i*73.1)+.008*sin(11*u+i);
 const p=membrane(u,q),h=u**4,bend=a+.12*u*u;
 const dx=0,dy=.006*sin(7*u+i)*sin(PI*u);
 return [p[0]+dx*cos(bend)-dy*sin(bend),p[1]+dx*sin(bend)+dy*cos(bend),p[2]+u*.018*sin(9*u+i)]
 },lineMaterial('.45,.76,1.',low?.051:.016),1);
 strands(240,86,(j,u)=>ribbon(j%(3*N),u,2*sin(j+u*9)),filament('.48,.78,1.',.074));
 }}
function filament(rgb,opacity){
 const m=lineMaterial(rgb,opacity);
 m.vertexShader=vertexShader.replace('void main()', 'attribute float trail; varying float fade; void main()').replace('pos=(model',`
 float u=trail;
 fade=1.-.89*u*u;
 float phase=atan(position.y,position.x)*3.+t*1.32-u*6.;
 p.xy+=u*u*(.026-.083*min(p.z,0.))*vec2(sin(phase),cos(t*1.13-u*5.+position.x));
 pos=(model`);
 m.fragmentShader='varying float fade; void main(){gl_FragColor=vec4('+rgb+',fade*'+opacity+');}';
 return m
}
// Continuous elliptical sections taper to closed poles at both ends.
function lobes(count,rows,cols,fn,mat){
 const xyz=[],uv=[],idx=[]
 if(low){rows=Math.ceil(rows*.5);cols=Math.ceil(cols*.5)}
 for(let j=0;j<count;j++){
  const start=xyz.length/3
  for(let i=0;i<=rows;i++){
   const end=i===0||i===rows
   for(let n=0;n<(end?1:cols);n++){
    xyz.push(...fn(j,i/rows,n*tau/cols));uv.push(i/rows,n/cols)
   }
  }
  for(let i=0;i<rows;i++)for(let n=0;n<cols;n++){
   const at=(r,k)=>r===0?start:start+1+(r-1)*cols+(r===rows?0:k%cols)
   if(i)idx.push(at(i,n),at(i,n+1),at(i+1,n))
   if(i<rows-1)idx.push(at(i,n+1),at(i+1,n+1),at(i+1,n))
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 if(mat.vertexShader.includes('attribute float trail'))geo.setAttribute('trail',new T.Float32BufferAttribute(uv.filter((_,i)=>!(i%2)),1))
 group.add(new T.Mesh(geo,mat))
}
const flesh=lineMaterial('.3,.65,1.',.4)
flesh.blending=T.NormalBlending;flesh.side=T.FrontSide
flesh.vertexShader='varying vec3 norm;'+vertexShader.replace('st=uv;', 'st=uv;norm=normalMatrix*normal;')
flesh.fragmentShader=`varying vec3 norm;varying vec2 st;uniform float t;
 void main(){
 vec3 n=normalize(norm);
 float rim=pow(1.-abs(n.z),2.);
 float l=abs(dot(n,normalize(vec3(.5,.7,.35))));
 float f=pow(.5+.5*cos(6.28318*st.y*13.+2.*sin(st.x*11.+t)),5.);
 vec3 c=mix(vec3(.045,.13,.34),vec3(.31,.81,.96),l*l)+rim*vec3(.47,.55,.78)+.16*f+.14*sin(9.*st.x-t);
 gl_FragColor=vec4(c,.58+.24*rim);}`
function lobe(j,u,v,rib){
 return tongue(j,u,(rib?.105:1)*cos(v),rib?.036+.016*sin(v):.049*sin(v))
}
lobes(16,100,60,(j,u,v)=>lobe(j,u,v,false),flesh)
const lining=flesh.clone()
lining.uniforms.t=time
lining.fragmentShader=flesh.fragmentShader.replace('.58+.24*rim','.34+.19*rim').replace('.31,.81,.96','.24,.52,.94')
lobes(16,92,44,(j,u,v)=>tongue(j,u,cos(v),.039*sin(v),true),lining)
lobes(16,100,14,(j,u,v)=>lobe(j,u,v,true),lineMaterial('.5,.87,1.',.21))
const lengths=[
 [1.86,2.14,1.98,2.23],
 [2.36,1.96,2.54,2.15],
 [2.62,2.18,2.43,1.99,2.73,2.34],
 [2.08,1.83,2.31,1.94,2.18]
][kind];
const breadth=[.14,.124,.055,.116][kind];
const rootZ=[.41,.36,.27,.44][kind];
function armMaterial(rgb,alpha){
 const m=filament(rgb,alpha);
 m.vertexShader=m.vertexShader.replace('fade=1.-.89*u*u;', 'fade=1.-.48*u*u;')
 .replace('float phase=atan(position.y,position.x)*3.+t*1.32-u*6.;',
 'float phase=t*1.38-5.2*u+.62*position.z;')
 .replace('cos(t*1.13-u*5.+position.x)','cos(phase*.81+position.x)');
 return m
}
const tissue=armMaterial('.36,.64,.98',.24),veins=armMaterial('.54,.77,1.',.088),hem=armMaterial('.67,.91,1.',.48);
lengths.forEach((L,k)=>{
 const phase=k*2.39+.7*kind;
 function arm(u,v){
  const a=k*tau/lengths.length+.5+u*(.74+.08*sin(phase));
  const f=u*L*(6.6+.74*kind)+phase;
  const width=breadth*(.38+.78*sin(PI*u)**.7)*(1-u**5)**.58;
  const w=v*width*(1+.21*v*v*sin(2*f+v));
  const r=.092+.53*u+.068*u*sin(f)+w*cos(f*.66);
  const sway=(.007+.038*u)*sin(f*.75)+w*sin(f*.66);
  return [r*cos(a)-sway*sin(a),r*sin(a)+sway*cos(a),rootZ-L*u+.37*w*sin(2*f+v)+.11*u**6*cos(f)]
 }
 const quill=armMaterial('.43,.82,1.',.21)
 lobes(1,124,12,(j,u,b)=>{
  const p=arm(u,0),r=.013*Math.sqrt(sin(PI*u))
  return [p[0]+r*cos(b),p[1]+r*sin(b),p[2]]
 },quill)
 const layers=low?38:104
 strands(layers*2,22,(j,v)=>{
  const h=Math.floor(j/2)/layers, u=.37+.54*h+.084*v
  const width=.106*sin(PI*h)**.67*(j%2?1:-1)*v*(1+.056*sin(12*j))
  const a=phase+.86*sin(u*6+phase)
  const p=arm(u,0)
  return [p[0]+width*cos(a),p[1]+width*sin(a),p[2]+.047*v*v]
 },armMaterial('.53,.86,1.',.31),1,(j,v)=>.37+.54*Math.floor(j/2)/layers+.084*v)
 surface(168,12,(u,v)=>arm(u,v*2-1),tissue);
 strands(kind===2?10:18,175,(j,u)=>arm(u,2*j/(kind===2?9:17)-1),veins);
 strands(2,190,(j,u)=>arm(u,2*j-1),hem)
});
function plankton(inner,count){
 const pts=[];
 for(let i=0;i<count;i++){
  const a=random()*tau,r=inner?.91*Math.sqrt(random()):1.09+1.12*random()**1.7;
  const p=membrane(inner?r:1,a);
  if(inner)p[2]-=(.12+.55*(1-r*r))*random()+.04;
  else {
   const b=i%7,h=random(),l=a,w=(random()+random()-1)*(.12+.45*h);
   const d=.98+.84*h+w+.14*sin(b*3+h*9);
   p[0]=d*cos(l);p[1]=d*sin(l);p[2]=.64*sin(h*6+b)+w-.45*h+.48*(random()-random())
  }
  pts.push(...p)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const mat=new T.ShaderMaterial({uniforms:{cycle,t:time,cursor,cloud:group.userData.cloud},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:vertexShader.replace('void main()', 'uniform vec2 cursor;uniform float cloud;varying float lum; void main()').replace('pos=(model',`
 float id=fract(position.z*413.7+position.x*293.);
 float phase=id*62.+t*(.38+id*.42);
 p.z-=0.;
 p+=${inner?'.016':'.038'}*vec3(cos(phase),sin(.77*phase),sin(phase));
 lum=(.57+.22*sin(phase*1.8))*(.48+.52*id);
 float rot=.024*sin(t+r);
 p.xy=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*p.xy;
 vec4 clip=projectionMatrix*modelViewMatrix*vec4(p,1.);
 vec2 diff=clip.xy/clip.w-cursor;

 p+=transpose(mat3(modelViewMatrix))*vec3(diff*exp(-48.*dot(diff,diff))*2.,0.);
 lum*=cloud*${inner?'1.':'1.18'};
 gl_PointSize=1.+${inner?'5.':'5.'}*pow(id,6.);
 pos=(model`),
 fragmentShader:`varying float lum;void main(){
 vec2 q=gl_PointCoord-.5;float d=dot(q,q);
 gl_FragColor=vec4(mix(vec3(.31,.69,1.),vec3(.94,.97,1.),smoothstep(.2,.62,lum)),lum*(exp(-75.*d)+.34*exp(-14.*d)));}`});
 group.add(new T.Points(g,mat))
}
plankton(true,low?1300:8900);plankton(false,low?7400:33100);
group.scale.set(1,1,-1);
return group
}
