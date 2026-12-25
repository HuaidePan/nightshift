import * as T from 'three'
import {crystals,v,heading} from './flight.js'
import {common} from './sky.js'
import {random} from './art.js'
const TAU=Math.PI*2
export function effects(scene,cam){
 let rand=random(123)
 function neon(geometry,color,power,parent=scene){
 const mat=new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(power),side:T.DoubleSide})
 const mesh=new T.Mesh(geometry,mat);parent.add(mesh);return mesh
 }
 function ring(radius,tube,color,power,parent,arc=TAU){
 return neon(new T.TorusGeometry(radius,tube,6,72,arc),color,power,parent)
 }
 const aura=document.createElement('canvas');aura.width=aura.height=128
 let ctx=aura.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff');grad.addColorStop(.25,'#ffffff50');grad.addColorStop(1,'#ffffff00');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const glow=new T.CanvasTexture(aura)
 function halo(parent,color,w,h){
 let sp=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false,opacity:.54}))
 sp.scale.set(w,h,1);parent.add(sp);return sp
 }
 let gems=crystals.map(q=>{
 let g=new T.Group();scene.add(g);g.position.copy(q)
 neon(new T.OctahedronGeometry(1.13),0xffac23,2,g).scale.y=1.7
 ring(2.45,.09,0xffaf0a,2,g)
 halo(g,0xffb322,12,10)
 return g
 })
 function gate(color){
 let g=new T.Group();scene.add(g)
 ring(8.05,.19,color,2.1,g);ring(8.72,.062,color,2.5,g)
 for(let i=0;i<4;i++)ring(8.5,.2,0xffffff,1.7,g,TAU*.08).rotation.z=i*TAU/4-.25
 return g
 }
 let primary=gate(0x12ffec),next=gate(0x7668ff)
 const beacon=new T.Group();scene.add(beacon)
 ring(4,.13,0xffdd51,2,beacon).rotation.x=Math.PI/2
 neon(new T.OctahedronGeometry(1.6),0xffce36,2,beacon).position.y=3
 const shapes=[]
 function landmark(x,y,z,type,color){
 let g=new T.Group();scene.add(g);g.position.set(x,y,z);shapes.push(g)
 if(type===0){
 const s=neon(new T.IcosahedronGeometry(28,2),color,1.5,g);s.material.wireframe=true
 for(let i=0;i<4;i++)ring(37+2*i,i%2?.23:1.1,i===0?0xffffff:color,1.7,g).rotation.x=1.23
 g.rotation.z=.33
 }else if(type===1){
 for(let i=0;i<6;i++){
 const s=neon(new T.OctahedronGeometry(30-i*4),i===0?0xffffff:color,1.5,g)
 s.material.wireframe=true;s.scale.y=1.8;s.rotation.y=.28*i
 }
 }else{
 for(let i=0;i<5;i++)ring(42-i*6,.95,i%2?0xff3277:color,1.5,g).rotation.y=.47*i
 }
 halo(g,color,130,130)
 }
 landmark(-336,224,-336,0,0x39dfff);landmark(720,218,240,1,0xff1e74);landmark(-720,183,720,2,0xffa50f)
 const n=2200,attrs=new Float32Array(n*6)
 for(let i=0;i<n;i++){
 const j=i*6;attrs[j]=attrs[j+3]=rand()*90;attrs[j+1]=attrs[j+4]=rand()*54;attrs[j+2]=attrs[j+5]=rand()*90
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(attrs,3))
 const rainLines=new T.LineSegments(geom,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{...common,velocity:{value:v()}},
 vertexShader:`uniform float uTime;uniform vec3 velocity; varying float alpha;
 void main(){
 vec3 bound=vec3(90.,54.,90.);
 vec3 p=mod(position+vec3(uTime*3.,-uTime*41.,0.)-cameraPosition,bound)-bound*.5;
 float t=mod(float(gl_VertexID),2.);
 alpha=(.16+.72*t)*(1.-smoothstep(8.,45.,length(p)));
 p+=t*(vec3(.075,-1.12,0.)-velocity*.024);
 gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
 }`,
 fragmentShader:`uniform float uRain; varying float alpha;
 void main(){gl_FragColor=vec4(.32,.55,.97,.62*alpha*uRain);}`
 }))
 rainLines.frustumCulled=false;scene.add(rainLines)
 const streaks=new T.BufferGeometry(),arr=[]
 for(let i=0;i<85;i++){
 let a=rand()*TAU,d=5+rand()*11,z=rand()*52
 arr.push(d*Math.cos(a),d*Math.sin(a),z,d*Math.cos(a),d*Math.sin(a),z)
 }
 streaks.setAttribute('position',new T.Float32BufferAttribute(arr,3))
 let lines=new T.LineSegments(streaks,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{...common,boost:{value:0}},vertexShader:`uniform float uTime;varying float a;
 void main(){vec3 p=position;float t=mod(float(gl_VertexID),2.);
 p.z=mod(p.z+uTime*54.,52.)-52.+t*5.;a=t*(1.-smoothstep(11.,26.,-p.z));
 gl_Position=projectionMatrix*vec4(p,1.);}`,fragmentShader:`varying float a;uniform float boost;void main(){gl_FragColor=vec4(.32,.67,1.,a*boost*.47);}`}))
 lines.frustumCulled=false;scene.add(lines)
 function update(t,state){
 const {route,index,found,pin,flight:f}=state
 rainLines.visible=common.uRain.value>.015;rainLines.material.uniforms.velocity.value.copy(f.vel)
 lines.visible=f.boost>.04;lines.material.uniforms.boost.value=f.boost
 for(let i=0;i<gems.length;i++){
 let g=gems[i];g.visible=!route&&!found.includes(i)&&g.position.distanceToSquared(f.p)<330000
 g.rotation.y=t*1.2+i;g.position.y=crystals[i].y+Math.sin(t*2+i)*.36
 }
 for(let i=0;i<shapes.length;i++){
 let g=shapes[i];g.rotation.y=t*.21;g.visible=g.position.distanceToSquared(f.p)<700000
 }
 for(let [gate,i] of [[primary,index],[next,index+1]]){
 gate.visible=!!route?.[i]
 if(!gate.visible)continue
 gate.position.copy(route[i]);gate.rotation.order='YXZ';gate.rotation.y=-heading(route[i-1],route[i]);gate.rotation.z=t*.47
 }
 beacon.visible=!!pin
 if(pin){beacon.position.copy(pin);beacon.rotation.y=t}
 }
 return update
}
