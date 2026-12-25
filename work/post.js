import * as T from 'three'
import {atmos,common} from './sky.js'
export function post(renderer,scene,cam,ground){
 const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer})
 const base=target(true),mirror=target(true), levels=Array.from({length:4},()=>[target(),target()])
 base.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2)),camera=new T.Camera(),ref=cam.clone()
 quad.frustumCulled=false
 const shader=(frag,params)=>new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}])),vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v; uniform sampler2D tex;'+frag})
 const blur=shader(`uniform vec2 stepUV;uniform float cut;
 void main(){
 vec3 s=texture2D(tex,v).rgb*.227027;
 s+=(texture2D(tex,v+stepUV*1.384615).rgb+texture2D(tex,v-stepUV*1.384615).rgb)*.316216;
 s+=(texture2D(tex,v+stepUV*3.230769).rgb+texture2D(tex,v-stepUV*3.230769).rgb)*.070270;
 gl_FragColor=vec4(min(vec3(4.),max(vec3(0.),s-cut)),1.);
 }`,{tex:null,stepUV:new T.Vector2(),cut:0})
 const final=shader(atmos+`uniform sampler2D b1,b2,b3,b4,zMap;uniform float boost,hit;
 uniform mat4 fromClip,worldFrame;
 // Integrate drifting layers of low mist through the visible part of each ray.
 vec3 mist(vec3 color){
 vec4 local=fromClip*vec4(2.*v-1.,2.*texture2D(zMap,v).x-1.,1.);
 vec3 ray=mat3(worldFrame)*(local.xyz/local.w);
 float len=min(480.,length(ray));
 vec3 stepRay=normalize(ray)*len/8.;
 vec3 p=worldFrame[3].xyz+stepRay*hash(gl_FragCoord.xy);
 float density=0.;
 for(int i=0;i<8;i++){
 vec2 uv=p.xz*.018+vec2(uTime*.028,p.y*.006);
 float n=noise(uv);
 float height=p.y-17.-n*37.;
 density+=smoothstep(.3,.88,n)*exp(-.00074*height*height);
 p+=stepRay;
 }
 float scatter=1.-exp(-len*density*(.000105+.00022*uRain));
 vec3 colorFog=vec3(.052,.09,.238)+vec3(.39,.46,.49)*uDay+vec3(.18,.025,.05)*uDusk;
 return mix(color,colorFog,scatter);
 }
 void main(){
 vec2 q=v-.5;float l=dot(q,q);
 vec2 off=q*l*(.002+.025*boost);
 vec3 raw=texture2D(tex,v).rgb;
 vec3 c=vec3(texture2D(tex,v+off).r,raw.g,texture2D(tex,v-off).b);
 vec3 light=texture2D(b1,v).rgb*.22+texture2D(b2,v).rgb*.28+texture2D(b3,v).rgb*.33+texture2D(b4,v).rgb*.4;
 c=mist(c)+light; c*=1.06-l*.85;
 c=sqrt(max(vec3(0.),c));
 c=mix(c,vec3(1.,.14,.17),l*hit);
 c+=.015*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))))-.5);
 gl_FragColor=vec4(c,1.);
 }`,{tex:base.texture,b1:levels[0][1].texture,b2:levels[1][1].texture,b3:levels[2][1].texture,b4:levels[3][1].texture,boost:0,hit:0,zMap:base.depthTexture,fromClip:cam.projectionMatrixInverse,worldFrame:cam.matrixWorld})
 Object.assign(final.uniforms,common)
 ground.material.uniforms.reflection.value=mirror.texture
 function resize(w,h){
 renderer.setSize(w,h,false);base.setSize(w,h);mirror.setSize(w>>1,h>>1)
 levels.forEach((a,i)=>a.forEach(t=>t.setSize(Math.max(2,w>>(i+1)),Math.max(2,h>>(i+1)))))
 }
 function pass(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(quad,camera)}
 let n=0
 function draw(boost,hit,low){
 if(cam.position.y<105&&(!low||n++%2===0)){
 ref.copy(cam);ref.position.y*=-1;ref.quaternion.x*=-1;ref.quaternion.z*=-1
 ground.visible=false;renderer.setRenderTarget(mirror);renderer.render(scene,ref);ground.visible=true
 }
 renderer.setRenderTarget(base);renderer.render(scene,cam)
 let input=base
 for(const [a,b] of levels){
 let u=blur.uniforms
 u.tex.value=input.texture;u.cut.value=input===base?.26:0;u.stepUV.value.set(1/a.width,0);pass(blur,a)
 u.tex.value=a.texture;u.cut.value=0;u.stepUV.value.set(0,1/a.height);pass(blur,b);input=b
 }
 final.uniforms.boost.value=boost;final.uniforms.hit.value=hit;pass(final,null)
 }
 return {resize,draw}
}
