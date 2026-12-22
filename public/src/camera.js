const lens=new T.PerspectiveCamera(39.43,1,.01,50);
lens.position.z=-6;lens.lookAt(0,0,0);
const cosmos=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{sec:time,ratio:{value:1},realm:{value:1}},
 depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,.999,1.);}`,
 fragmentShader:`varying vec2 uv0;uniform float ratio,sec,realm;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){float r=0.,w=.51;for(int i=0;i<6;i++){r+=w*n(p);p=mat2(1.64,1.29,-1.29,1.64)*p+13.12;w*=.51;}return r;}
 vec3 starsAt(vec2 p,float freq,float rate,float rad){
 vec2 q=p*freq,i=floor(q);float h=hash(i);
 vec2 d=fract(q)-.14-.72*vec2(hash(i+12.),hash(i-45.));float r=dot(d,d);
 float a=rad*(.4+.58*hash(i+5.));
 return step(1.-rate,h)*mix(vec3(.48,.67,1.),vec3(1.,.89,.72),hash(i+21.))*(.7+.24*sin(90.*h+sec*(.53+hash(i+3.)*1.4)))*(exp(-r/(a*a))+.086*exp(-.066*r/(a*a)));
 }
 void main(){
 vec2 p=(uv0-.5)*vec2(ratio,1.),q=p+vec2(.0013*sec,.00033*sec);
 vec3 c=vec3(.006,.007,.011);
 if(realm<1.5){
 vec2 v=mat2(.89,-.456,.456,.89)*q+vec2(sec*.003,.012*sin(.08*sec+.86*p.x));
 float m=fb(v*4.+vec2(0.,13.)),f=fb(v*19.+2.7*m),grain=fb(v*83.+f);
 float y=v.y+.105*(m-.48)+.034*sin(v.x*5.)+.04;
 float band=exp(-abs(y)*7./(.55+m))*smoothstep(.16,.77,.52*f+.48*m);
 float dust=exp(-48.*abs(y+.057*(f-.5)+.032*sin(v.x*10.)))*smoothstep(.16,.66,grain);
 c+=vec3(.31,.335,.38)*band*(.26+.94*grain)*(.36+.95*f)*(1.-.88*dust);
 c+=starsAt(q,31.,.092,.036)+starsAt(q+.74,96.,.19,.085)*.73+starsAt(q,258.,.09+band*.78,.17)*(.29+band)*(1.-.86*dust);
 c+=starsAt(q*1.11,490.,.67,.24)*band*.52;
 }else{
 float t=sec*.007;
 vec2 z=p+vec2(t,.25*t);
 float broad=fb(z*2.6+5.),f=fb(4.7*z+vec2(broad,fb(z*3.7)) *1.63);
 c=vec3(.018,.032,.095)+vec3(.085,.09,.23)*broad+starsAt(q,56.,.075,.056)*.49;
 vec2 d=(p-vec2(.43*ratio,.31))/.421;float r=length(d);
 vec3 light=normalize(vec3(-.83,.52,.18));
 vec3 N=vec3(d,sqrt(max(0.,1.-r*r)));float sun=dot(N,light);
 float air=exp(-abs(r-1.)*32.)*max(.0,sun+.21);
 if(r<1.){
 vec2 a=vec2(atan(N.x,N.z)+t*.55,asin(N.y));
 float g=fb(a*vec2(3.,9.)+2.8*fb(a*3.));
 float haze=fb(a*vec2(9.,34.)+g*2.3);
 c=vec3(.03,.043,.117)+vec3(.26,.34,.6)*smoothstep(-.26,.87,sun)*(.36+.56*g+.37*haze);
 c+=vec3(.18,.25,.41)*pow(r,6.)*max(.0,sun);
 }
 c+=vec3(.36,.54,.84)*air;
 float border=smoothstep(.10,.58,length(p*vec2(.76,1.)));
 for(int i=0;i<4;i++){
 float j=float(i);vec2 h=p*(2.55+j*.94)+vec2(.88*f-t*(.85+j*.25),broad+.39*j);
 float gas=fb(h+f*1.98+.094*fb(21.*h));
 float density=smoothstep(.33,.85,.63*gas+.37*f)*(.15+.85*border);
 c=mix(c,mix(vec3(.086,.092,.24),vec3(.56,.56,.93),smoothstep(.27,.89,gas))*mix(vec3(1.,.71,1.),vec3(.52,.92,1.),broad),density*.63);
 }
 }
 gl_FragColor=vec4(c,1.);
 }`
}))
cosmos.frustumCulled=false;cosmos.renderOrder=-999;cosmos.visible=false;scene.add(cosmos)

const stars=document.createElement('canvas')
stars.style.cssText='position:fixed;inset:0;pointer-events:none'
canvas.before(stars)
const dusts=Array.from({length:460},()=>[random(),random(),random()])
function habitat(){
 lens.aspect=camera.right/camera.top;cosmos.material.uniforms.ratio.value=lens.aspect;lens.updateProjectionMatrix();lens.updateMatrixWorld()
 if(stars.hidden||Math.floor(time.value*25)===stars.last)return
 stars.last=Math.floor(time.value*25)
 const ctx=stars.getContext('2d'),w=innerWidth,h=innerHeight,t=time.value
 if(stars.width!==w||stars.height!==h){stars.width=w;stars.height=h}
 ctx.clearRect(0,0,w,h)
 dusts.forEach(([u,v,z],i)=>{
  const belt=i>136;if(belt&&mode!=='tank')return
  let x=(u+t*.0008*(1+z))%1,y=belt?.69-.46*x+.12*x*x+.067*(v-.5):v
  ctx.fillStyle='rgba(193,219,255,'+(belt?.16:.68)*z+')'
  ctx.save();ctx.translate(x*w,y*h);ctx.rotate(v*12+t*.06);ctx.fillRect(0,0,belt?z*3:1.2,.4+z);ctx.restore()
 })
}
