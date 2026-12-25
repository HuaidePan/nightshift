import {crystals} from './flight.js'
export function drawMap(canvas,state,big=false,preview=null){
 const c=canvas.getContext('2d'),size=canvas.width,r=size/2,f=state.flight,points=preview??state.route
 const scale=big?r/1250:r/286
 c.save();c.clearRect(0,0,size,size);c.translate(r,r)
 function circle(x,y,a,fill,stroke,width=1){
 c.beginPath();c.arc(x,y,a,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function path(p,stroke,width,fill){
 c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}if(fill){c.fillStyle=fill;c.fill()}
 }
 if(!big){
 circle(0,0,r-3,'#071028c9','#bad8ff61',2)
 for(let i=0;i<60;i++){path([[0,-r+7],[0,-r+(i%5?12:19)]],i%5?'#7797b1':'#c8efff',i%5?1.7:3);c.rotate(Math.PI/30)}
 circle(0,0,r-24,'#09142dd1','#709ace90',2);c.save();c.clip()
 c.rotate(-f.yaw);c.translate(-f.p.x*scale,-f.p.z*scale)
 }else{c.fillStyle='#080f26';c.fillRect(-r,-r,size,size)}
 const s=96*scale
 for(let i=-12;i<=12;i++){
 let z=i*s
 for(let k=0;k<2;k++){
 let line=[[-s*12,z],[s*12,z]]
 path(line,'#37466c',s*.255);path(line,'#1f3156',s*.21);path(line,'#596888',1.4);c.rotate(Math.PI/2)
 }
 c.rotate(Math.PI)
 }
 if(big){
 c.font='600 25px sans-serif';c.textAlign='center'
 for(let [x,z,label] of [[-6,-6.35,'远 星 港'],[6,-6.5,'曙 光 工 业 区'],[-7,1.7,'紫 电 街'],[1.5,2.1,'星 环 中 心'],[7.5,2.8,'九 曜 城'],[-3,8.4,'南 湾']]){
 c.fillStyle='#080c21cd';c.fillRect(x*s-91,z*s-27,182,45);c.fillStyle='#9cadd5';c.fillText(label,x*s,z*s+4)
 }
 }
 if(points?.length>1){
 let line=points.slice(big?0:state.index-1).map(q=>[q.x*scale,q.z*scale])
 path(line,'#43fff9',big?7:4)
 line.forEach(([x,z],i)=>circle(x,z,i===1?11:7,'#061935',i===0?'#ff5186':'#66f6ff',4))
 }
 const diamond=(x,y,n,col)=>path([[x,y-n],[x+n,y],[x,y+n],[x-n,y],[x,y-n]],'#201c32',4,col)
 if(big||!state.route)crystals.forEach((q,i)=>{if(!state.found.includes(i))diamond(q.x*scale,q.z*scale,big?10:9,'#ffbd46')})
 if(state.pin){let x=state.pin.x*scale,z=state.pin.z*scale;circle(x,z,14,'#ffd95b','#fff',3);circle(x,z,6,'#142035')}
 if(!big)c.restore()
 else{c.save();c.translate(f.p.x*scale,f.p.z*scale);c.rotate(f.yaw)}
 path([[-16,16],[0,-26],[16,16],[0,9],[-16,16]],'#05203a',6,'#55ffff')
 if(big)c.restore()
 else{
 c.rotate(-f.yaw);c.translate(0,-r+26);c.rotate(f.yaw)
 circle(0,0,17,'#0a1329');c.fillStyle='#fff';c.font='bold 21px Arial';c.textAlign='center';c.fillText('N',0,7)
 }
 c.restore()
}
