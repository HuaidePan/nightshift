import * as T from 'three'
import {delta} from './flight.js'
// 10 Hz keyframes, timestamp in centiseconds. A respawn creates a time gap.
export function ghostCar(scene,vehicle){
 const ghost=new T.Group()
 const mat=new T.MeshBasicMaterial({color:0x40fff4,transparent:true,opacity:.29,depthWrite:false,blending:T.AdditiveBlending})
 const shell=new T.Mesh(vehicle.getObjectByName('Alloy').geometry,mat)
 const outline=new T.LineSegments(new T.EdgesGeometry(shell.geometry,24),new T.LineBasicMaterial({color:0x6bffff,transparent:true,opacity:.53,blending:T.AdditiveBlending,depthWrite:false}))
 ghost.add(shell,outline);ghost.visible=false;scene.add(ghost)
 let track=[],last=-1,ref=null,idx=0
 function reset(best){track=[];last=-1;ref=best;idx=0;ghost.visible=false}
 function update(time,f,show){
 ghost.visible=false
 if(time-last>=.099&&time<600){
 const p=f.p
 track.push([Math.round(time*100),Math.round(p.x*10),Math.round(p.y*10),Math.round(p.z*10),Math.round(f.yaw*1000),Math.round(f.turn*100)])
 last=time
 }
 if(!show||!ref||idx>=ref.length-1)return
 while(idx+1<ref.length&&ref[idx+1][0]<time*100)idx++
 const a=ref[idx],b=ref[idx+1]
 if(!b||b[0]-a[0]>50)return
 const u=Math.max(0,(time*100-a[0])/(b[0]-a[0]))
 const val=i=>a[i]+u*(b[i]-a[i])
 ghost.position.set(val(1)/10,val(2)/10,val(3)/10)
 ghost.rotation.set(0,-a[4]/1000-u*delta((b[4]-a[4])/1000),-val(5)*.002,'YXZ')
 let d=ghost.position.distanceTo(f.p)
 ghost.visible=d>5&&d<360
 mat.opacity=.24*T.MathUtils.smoothstep(d,5,13);outline.material.opacity=mat.opacity*2.1
 }
 return {reset,update,track:()=>track}
}
