import * as T from 'three'
import {grid} from './city.js'
export const v=(x,y,z)=>new T.Vector3(x,y,z)
export const {clamp,damp,lerp}=T.MathUtils
export const delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const heading=(p,q)=>Math.atan2(q.x-p.x,p.z-q.z)
export const pos=(x,z,h=8)=>v(x*96,h,z*96)
export const routes=[
 {name:'霓虹直线',tag:'01  /  SPRINT',desc:'穿越主街的 8 道光环。保持直线，抓准时机会连续加速。',target:19,
 points:[pos(0,8),pos(0,6),pos(0,4),pos(0,2),pos(0,0),pos(0,-2),pos(0,-4),pos(0,-6),pos(0,-8)]},
 {name:'九曜街赛',tag:'02  /  CIRCUIT',desc:'四个直角弯。入弯前松油门，穿环时打方向，出弯再加速。',target:53,
 points:[[0,4],[0,2],[0,0],[2,0],[4,0],[6,0],[6,2],[6,4],[6,6],[4,6],[2,6],[0,6],[0,4]].map(([x,z])=>pos(x,z))},
 {name:'云端跃迁',tag:'03  /  SKYLINE',desc:'从街面爬升至 230 米，再俯冲入城。用 E 上升、Q 下降，对齐光环高度。',target:62,
 points:[[0,8,9],[0,6,46],[0,4,108],[0,2,165],[0,0,230],[-2,-2,230],[-5,-3,230],[-8,-3,230],[-8,-1,160],[-8,1,105],[-8,3,52],[-8,5,12]].map(p=>pos(...p))},
 {name:'擦肩狂飙',tag:'04  /  RUSH',desc:'60 秒内尽量多地擦过车流。保持 3 米高度，时速超过 100 公里，在 4.8 米内掠过车辆。连续擦肩可叠加分数。',target:18000,points:[pos(0,7,3)]}
]
export const crystals=[[0,2,8],[2,0,16],[-3,3,32],[-5,2,76],[-9,5,18],[5,6,105],[8,1,36],[9,-3,8],[6,-8,92],[1,-6,155],[0,-10,38],[-4,-5,11],[-7,-8,60],[-10,-2,210],[-2,10,20],[1,8,65],[9,10,31],[-8,9,58]].map(p=>pos(...p))
export function nearby(p){return grid.get(Math.floor(p.x/96)*100+Math.floor(p.z/96))||[]}
function inside(p,b,pad){
 return Math.abs(p.x-b.x)<b.w+pad&&Math.abs(p.z-b.z)<b.d+pad&&p.y>b.lo-.97&&p.y<b.hi+1.18
}
export function occluded(p,pad=.45){return nearby(p).some(b=>inside(p,b,pad))}
export function vehicle(){
 let p=v(0,7,410),vel=v(),old=v()
 const f={p,vel,reset,move}
 function reset(q=v(0,7,410),yaw=0){
 p.copy(q);vel.setScalar(0)
 Object.assign(f,{yaw,speed:0,turn:0,energy:100,boost:0,hit:0,brake:false,locked:false})
 }
 reset()
 function move(dt,controls,route,index,assist){
 const {accel,turn,height,brake,turbo}=controls
 f.brake=brake||accel<0&&f.speed>0
 const powered=turbo&&!f.locked&&!f.brake&&f.speed>=0
 f.energy=clamp(f.energy+dt*(powered?-28:11),0,100)
 if(f.energy<=0)f.locked=true
 if(f.energy>24)f.locked=false
 f.boost=damp(f.boost,+powered,9,dt);f.hit=Math.max(0,f.hit-dt*2.4)
 let speed=brake?0:powered?108:accel>0?64:accel<0?-24:0
 let dest=route?.[index]
 let gap=dest?p.distanceTo(dest):1e3,sharp=false
 if(dest&&route[index+1])sharp=Math.abs(delta(heading(route[index-1],dest)-heading(dest,route[index+1])))>.7
 if(assist&&sharp&&gap<65&&speed>0&&!powered)speed=Math.min(speed,21+Math.max(0,gap-20)*.86)
 let diff=speed-f.speed
 f.speed+=clamp(diff,-dt*(f.brake?95:accel===0?24:64),dt*(powered?66:brake?66:32))
 let rate=clamp(2.54-Math.abs(f.speed)*.014,1.1,2.54)
 f.turn=damp(f.turn,turn,14,dt)
 f.yaw+=f.turn*rate*dt
 if(!turn&&assist&&Math.abs(f.turn)<.3&&Math.abs(f.speed)>1){
 let desired=Math.round(f.yaw*2/Math.PI)*Math.PI/2
 let error=delta(desired-f.yaw)
 if(dest&&Math.abs(delta(heading(p,dest)-f.yaw))<.39)error=delta(heading(p,dest)-f.yaw)
 if(Math.abs(error)<.39)f.yaw+=error*(1-Math.exp(-6*dt))
 }
 vel.x=Math.sin(f.yaw)*f.speed;vel.z=-Math.cos(f.yaw)*f.speed
 vel.y=damp(vel.y,height*(powered?52:36),height?6:11,dt)
 old.copy(p);p.addScaledVector(vel,dt)
 let impact=0
 for(const b of nearby(p)){
 if(!inside(p,b,2.55))continue
 if(old.y>=b.hi+1.18||old.y<=b.lo-.97){
 p.y=old.y>=b.hi+1.18?b.hi+1.19:b.lo-.98;vel.y=0
 }else{
 let x=Math.abs(old.x-b.x)>=b.w+2.55
 const k=x?'x':'z',s=Math.sign(old[k]-b[k])||1
 p[k]=b[k]+s*((x?b.w:b.d)+2.56)
 impact=Math.max(impact,Math.abs(vel[k]));vel[k]=0
 }
 }
 if(impact>3){
 f.speed*=Math.max(.08,1-impact/(Math.abs(f.speed)+.01)*.48)
 if(impact>13&&f.hit<.15)f.hit=1
 }
 if(p.y<2.96||p.y>395)vel.y=0
 p.y=clamp(p.y,2.96,395)
 for(const axis of ['x','z'])if(Math.abs(p[axis])>1190){
 p[axis]=Math.sign(p[axis])*1190;f.speed=0
 }
 return impact
 }
 return f
}
