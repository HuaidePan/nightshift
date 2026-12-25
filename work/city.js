import * as T from 'three'
import {common,atmos} from './sky.js'
import {random,facades,poster} from './art.js'
export const blocks=[],grid=new Map()
export const zone=(x,z)=>z<-420?(x<0?'远星港':'曙光工业区'):z>540?'南湾':x<-420?'紫电街':x>420?'九曜城':'星环中心'
const vs=`
attribute vec3 offset,extent,tint;
attribute vec2 kind;
varying vec3 wp,shade;
varying vec2 coord,mode;
varying float top;
void main(){
 wp=offset+position*extent;
 top=normal.y;
 coord=uv;mode=kind;
 shade=tint;
 if(kind.x<.5){
  coord=(wp.zy*abs(normal.x)+wp.xy*abs(normal.z)+wp.xz*abs(normal.y))*
  vec2(.0088,.0095)*kind.y;
  shade*=.65+.24*abs(normal.z)+.12*normal.x+.47*normal.y;
 }
 if(kind.x>1.5&&kind.x<2.5&&abs(normal.y)<.01){
   if(extent.z<extent.x&&abs(normal.x)>.1||extent.x<extent.z&&abs(normal.z)>.1)top=1.;
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const fs=atmos+`
varying vec3 wp,shade;
varying vec2 coord,mode;
varying float top;
uniform sampler2D wall,ads;
void main(){
 vec3 c=shade;
 float power=1.-.52*uDay;
 if(mode.x<.5){
  vec3 win=texture2D(wall,coord).rgb;
  float a=exp(-wp.y*.046);
  vec3 base=vec3(.041,.046,.102)+shade*.046+vec3(.035,.032,.052)*sin(wp.y*.019)+vec3(.023,.055,.102)*a;
  c=base+vec3(.12,.14,.215)*uDay+shade*win*power*1.24;
  if(abs(top)>.5)c=base+vec3(.039,.042,.06)+uDay*.25;
 }else if(mode.x<1.5){
  c*=1.+uDay*.82;
 }else if(mode.x<2.5){
  vec2 uv=vec2(mod(mode.y,4.),3.-floor(mode.y/4.))*.25+clamp(coord,.006,.994)*.25;
  c=texture2D(ads,uv).rgb*(1.12-.22*uDay)*(.97+.045*sin(wp.y*19.+uTime*3.));
  if(abs(top)>.1)c=vec3(.045,.053,.087);
 }else{
  c*=1.28-.35*uDay; if(abs(top)>.5)c=vec3(.11,.115,.18);
  if(mode.x>3.5)c*=.6+.4*sin(uTime*3.+mode.y);
 }
 c=haze(c,wp);
 gl_FragColor=vec4(c*c,1.);
}`
export function city(scene){
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:{...common,wall:{value:facades()},ads:{value:poster()}}})
 const groups=[],r=random(), sample=a=>a[Math.floor(r()*a.length)]
 const cool=[.06,.89,1], pink=[1,.065,.37],gold=[1,.48,.13],mint=[.02,1,.76],lilac=[.63,.25,1],blue=[.16,.41,1],beacon=[1,.05,.13]
 const metal=[.073,.082,.144],edge=[.135,.148,.2],ice=[.66,.89,1]
 let near=[],far=[]
 function box(x,y,z,w,h,d,tint=metal,k=1,v=0,detail=false){
 const out=detail?near:far;out.push(x,y,z,w,h,d,...tint,k,v)
 }
 function solid(x,z,w,d,y,height){
 let b={x,z,w:w*.5,d:d*.5,lo:y,hi:y+height}
 blocks.push(b)
 for(let i=Math.floor((x-w/2-4)/96);i<=Math.floor((x+w/2+4)/96);i++)
 for(let j=Math.floor((z-d/2-4)/96);j<=Math.floor((z+d/2+4)/96);j++){
 let key=i*100+j;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(b)
 }
 }
 function tower(x,z,w,d,h,accent,major=false){
 const tint=sample([[.22,.52,.98],[.37,.77,1],[.87,.48,.36],[.45,.55,.95],[.645,.427,.806],[.32,.79,.81]])
 box(x,h*.5,z,w,h,d,tint,0,.83+r()*.48);solid(x,z,w,d,0,h)
 box(x,h-.98,z,w+.64,2.1,d+.64)
 box(x,h+.23,z,w+.4,.43,d+.4,r()<.55?accent:edge,3)
 let roof=h
 if(h>48&&r()<.82){
 let th=3+r()*h*.2
 box(x,h+th*.5,z,w*.72,th,d*.73,tint,0,1.16);solid(x,z,w*.72,d*.73,h,th)
 roof+=th;box(x,roof,z,w*.754,1,d*.757)
 if(r()<.76)box(x,roof+.64,z,w*.74,.29,d*.75,accent,3)
 }
 if(h>100||r()<.36){
 let ah=r()*20+7
 box(x,roof+ah*.5,z,.47,ah,.47,edge)
 box(x,roof+ah,z,.74,.92,.74,beacon,4,r()*5)
 box(x+1.6,roof+ah*.255,z,.32,ah*.51,.32)
 }
 if(r()<.54||major){
 const sx=r()<.5?-1:1
 for(let j=0;j<2;j++){
 let xx=x+sx*(w*.5-.91-j*.98)
 box(xx,h*.61,z,1.1,h*.72,d+.73)
 box(xx,h*.63,z,.33,h*.68,d+.84,accent,3)
 }
 }else{
 for(let j=0;j<3;j++)box(x,h-4-j*2,z,w+.27,.45,d+.27,j===2?accent:edge,j===2?3:1)
 }
 for(let j=0;j<4;j++){
 let sx=j<2?-1:1,sz=j%2?-1:1
 box(x+sx*w*.48,h*.5,z+sz*d*.485,1.42,h,1.45,metal,1,0,true)
 }
 if(major){
 for(let j=0;j<6;j++)box(x,roof-3-j*6,z,w+.65,1.45,d+.65,edge)
 }
 }
 function sign(x,y,z,w,h,alongZ,id){
 if(id<0)return
 if(z>300&&z<485&&Math.abs(x)<80&&Number.isInteger(y)===false)return
 if(z>300&&z<485&&Math.abs(x)<80&&w===5)return
 if(w>10&&id>9&&id<16&&Math.sin(x*z)>-.13)return
 box(x,y*.48,z,.52,y,.52,metal,1,0,true)
 const a=alongZ?.47:w,b=alongZ?w:.47
 box(x,y,z,a,h,b,metal,2,id,true)
 for(let s of [-1,1]){
 box(x+s*(alongZ?0:w/2),y,z+s*(alongZ?w/2:0),.69,h+.8,.69,metal,1,0,true)
 box(x,y+s*(h/2+.17),z,a+.34,.36,b+.34,edge,1,0,true)
 }
 }
 function bake(list,detail){
 if(!list.length)return
 const geom=new T.InstancedBufferGeometry().copy(new T.BoxGeometry())
 const data=new T.InstancedInterleavedBuffer(new Float32Array(list),11)
 for(let [name,n,i] of [['offset',3,0],['extent',3,3],['tint',3,6],['kind',2,9]])geom.setAttribute(name,new T.InterleavedBufferAttribute(data,n,i))
 geom.instanceCount=data.count
 let m=new T.Mesh(geom,mat);m.frustumCulled=false;scene.add(m);return m
 }
 for(let gx=-12;gx<12;gx+=4)for(let gz=-12;gz<12;gz+=4){
 near=[];far=[]
 for(let i=gx;i<gx+4;i++)for(let j=gz;j<gz+4;j++){
 let x=i*96+48,z=j*96+48,accent=sample([pink,blue,gold,cool,lilac,mint]),isCenter=Math.hypot(x,z)<700
 let base=7+Math.floor(r()*5),plaza=r()<.115&&Math.abs(x)>50
 if(plaza)base=1
 box(x,.26,z,65,.52,65,edge);box(x,base*.5,z,62,base,62,[.64,.67,.92],0,1.23);solid(x,z,62,62,0,base)
 if(!plaza){
 box(x,base,z,63,.65,63);box(x,base-.45,z,63,.23,63,accent,3)
 for(let l of [-1,1]){
 for(let n=-2;n<=2;n++){
 let tc=[accent,ice,gold,pink,blue][n+2]
 box(x+n*12,3.58,z+31.1*l,8,.63,.18,tc,3,0,true)
 box(x+31.1*l,3.58,z+n*12,.18,.63,8,tc,3,0,true)
 }
 }
 box(x,4.86,z,63,.75,63);box(x,4.33,z,63,.28,63,accent,3)
 for(let k=-2;k<=2;k++){
 box(x+k*12,2.1,z,1.3,4.2,63.35,metal,1,0,true);box(x,2.1,z+k*12,63.35,4.2,1.3,metal,1,0,true)
 }
 }
 if(plaza){
 tower(x,z,24,24,30,accent)
 }else if(r()<.19&&Math.abs(x)>50){
 tower(x,z,48,51,98+r()*100,accent,true)
 }else{
 for(let sx of [-1,1])for(let sz of [-1,1]){
 let h=18+Math.pow(r(),2.4)*(isCenter?133:99)
 if(Math.abs(x)<50&&sx*x<0)h=18+r()*24
 if(Math.abs(x)<50&&j===3)h=sx*x<0?(sz===1?44:26):68
 let w=22+r()*7,d=23+r()*6
 tower(x+sx*15,z+sz*15,w,d,h,sample([accent,accent,blue,cool,pink,lilac]))
 }
 }
 for(let s of [-1,1]){
 for(let k of [-1,1]){
 let px=x+s*32, pz=z+s*32,off=k*16
 if(!plaza){
 if(r()<.78)sign(px,16+r()*6,z+off,10,19,true,Math.floor(r()*8))
 if(r()<.78)sign(x+off,16+r()*6,pz,14,16,false,8+Math.floor(r()*8))
 }
 // pavement light pylons
 let lx=x+s*33.4,lz=z+off
 for(let a=0;a<2;a++){
 let X=a?x+off:lx,Z=a?z+s*33.4:lz
 if(Math.abs(X)<23&&Z>352&&Z<425)continue
 box(X,3,Z,.24,6,.24,edge,1,0,true)
 box(X,4.1,Z,.31,2.45,.31,a?accent:ice,3,0,true)
 box(X,6,Z,a?.53:2,.21,a?2:.53,ice,3,0,true)
 }
 }
 // projecting lightboxes
 if(!plaza){
 sign(x+s*31.9,13,z+24,5,10,false,Math.floor(r()*8))
 sign(x+24,14,z+s*31.9,5,10,true,Math.floor(r()*8))
 }
 }
 }
 if(gx===-4&&gz===0){
 sign(-22,23,372,10,22,false,0)
 sign(-21,19,338,12,22,false,5)
 sign(-23,26,286,18,26,false,9)
 }
 if(gx===0&&gz===0){
 sign(23,22,371,16,19,false,8)
 sign(19,17,329,9,19,false,1)
 sign(25,29,283,14,30,false,4)
 }
 // elevated transit spans
 for(let i=gx;i<gx+4;i++)for(let j=gz;j<gz+4;j++){
 if((i*13+j*7)%11!==0||Math.abs(i)<2&&j>=0)continue
 let x=i*96,z=j*96+48,y=35+Math.abs(i%3)*12
 box(x,y,z,47,3.4,7);solid(x,z,47,7,y-1.7,3.4)
 box(x,y-.94,z,47,.38,7.3,cool,3);box(x,y+1,z,47,.34,7.3,pink,3)
 }
 groups.push({x:(gx+2)*96,z:(gz+2)*96,a:bake(far),b:bake(near,true)})
 }
 const sphere=new T.Sphere(new T.Vector3(),307),frustum=new T.Frustum(),mat4=new T.Matrix4()
 return function cull(cam){
 cam.updateMatrixWorld();frustum.setFromProjectionMatrix(mat4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 for(let g of groups){
 sphere.center.set(g.x,107,g.z)
 let d=Math.hypot(cam.position.x-g.x,cam.position.z-g.z)
 g.a.visible=d<1190&&frustum.intersectsSphere(sphere);g.b.visible=g.a.visible&&d<645
 }
 }
}
