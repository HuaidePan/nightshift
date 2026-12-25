import * as T from 'three'
export const common={
 uTime:{value:0},uDay:{value:0},uRain:{value:0},uSun:{value:new T.Vector3(0,.155,-1).normalize()}, uFog:{value:new T.Color()}, uDusk:{value:1}
}
export const atmos=`
uniform float uTime,uDay,uRain,uDusk;
uniform vec3 uSun,uFog;
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 haze(vec3 c,vec3 w){
 vec3 d=w-cameraPosition;
 float dist=length(d);
 float t=dist*(.00185+.00105*uRain)*exp(-.003*max(0.,min(w.y,cameraPosition.y)-8.));
 float g=max(0.,dot(d/dist,uSun));
 vec3 fog=uFog+uDusk*vec3(.56,.15,.075)*pow(g,18.)*(1.-.67*uRain);
 return mix(c,fog,1.-exp(-t*t-.18*t));
}
`
export function sky(scene){
 const s=new T.Mesh(new T.SphereGeometry(3400,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:common,
 vertexShader:`varying vec3 v;void main(){v=position; gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
 fragmentShader:atmos+`varying vec3 v;
 void main(){
 vec3 d=normalize(v); float h=max(.0,d.y);
 float r=length(d-uSun), g=max(0.,1.-r);
 vec3 c=mix(vec3(.022,.024,.105),vec3(.12,.42,.81),uDay);
 c+=mix(vec3(.16,.097,.33),vec3(.33,.29,.15),uDay)*exp(-h*4.);
 c+=uDusk*(vec3(.31,.063,.26)*exp(-h*3.)+vec3(.5,.13,.16)*exp(-h*5.)*g);
 c=mix(c,uFog+vec3(.56,.15,.075)*uDusk*pow(max(0.,dot(d,uSun)),18.),exp(-h*19.));
 c+=vec3(.63,.18,.095)*uDusk*pow(g,4.);
 vec2 uv=d.xz/(h+.13)*vec2(2.7,6.4)+uTime*.002;
 float f=noise(uv)*.5+noise(uv*2.3)*.26+noise(uv*4.8)*.15+noise(uv*10.)*.09;
 float clouds=smoothstep(.47,.73,f)*smoothstep(0.,.085,h);
 c=mix(c,c*.44+vec3(.04,.026,.085)+uDay*vec3(.6),clouds*.74);
 c+=vec3(1.,.32,.22)*uDusk*pow(g,2.)*smoothstep(.4,.54,f)*(1.-smoothstep(.54,.6,f))*.28;
 vec2 st=(d.xz/(h+.38))*360.;
 float star=hash(floor(st)); c+=(1.-uDay)*smoothstep(.996,1.,star)*(1.-smoothstep(.04,.29,length(fract(st)-.5)))*(1.-clouds);
 float radius=mix(.055,.112,uDusk);
 float disk=1.-smoothstep(radius-.001,radius+.001,r);
 float y=(d.y-uSun.y)/radius;
 float gaps=smoothstep(.0,.04,fract(y*6.5+.5)-clamp(-y*.45-.01,0.,.48));
 disk*=mix(1.,mix(gaps,1.,smoothstep(-.08,0.,y)),uDusk);
 vec3 tint=mix(vec3(.83,.94,1.),mix(vec3(1.,.19,.37),vec3(1.,.95,.57),smoothstep(-.87,1.,y)),uDusk);
 c=mix(c,tint*1.29,disk);
 c+=tint*.15*exp(-abs(r-radius)*21.);
 c=mix(c,c*.49+vec3(.03,.05,.115)+uDay*.2,uRain*.94);
 vec3 edge=uFog+vec3(.56,.15,.075)*uDusk*pow(max(0.,dot(d,uSun)),18.)*(1.-.67*uRain);
 c=mix(edge,c,smoothstep(-.002,.056,d.y));
 gl_FragColor=vec4(c*c,1.);
 }`
 }));s.frustumCulled=false;s.renderOrder=5;scene.add(s)
}
export function setSky(time,hour,rain,scene,light,hemi){
 const a=(hour-6)*Math.PI/12, height=Math.sin(a),day=T.MathUtils.smoothstep(height,-.12,.6),dusk=1-T.MathUtils.smoothstep(Math.abs(height),.09,.49)
 common.uSun.value.set(0,Math.max(.155,Math.abs(height)*.84),Math.cos(a)).normalize()
 common.uDay.value=day;common.uDusk.value=dusk;common.uRain.value=rain;common.uTime.value=time
 const f=common.uFog.value.setRGB(.115+.12*dusk+.52*day,.124+.035*dusk+.6*day,.29+.155*dusk+.58*day)
 f.lerp(new T.Color().setRGB(.13+day*.39,.16+day*.43,.31+day*.39),rain*.65)
 scene.fog.color.copy(f).multiply(f); scene.fog.density=.0021+.001*rain
 light.position.copy(common.uSun.value);light.position.x=.32;light.position.y+=.5;light.intensity=1.9+day*1.3;hemi.intensity=1.65+day*.7
}
