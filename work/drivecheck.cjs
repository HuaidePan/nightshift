const es=require('esbuild')
const script=`
import {vehicle,delta,heading,routes,crystals,occluded,pos} from './flight.js'
import {tourRoute} from './tour.js'
import {city,blocks} from './city.js'
import * as T from 'three'
global.document={createElement(){return {getContext(){return new Proxy({},{get:()=>()=>({addColorStop(){}})})}}}}
city(new T.Scene())
for(let i=0;i<3;i++){
const route=routes[i].points
for(let j=1;j<route.length;j++)for(let k=0;k<=100;k++){
const pt=route[j-1].clone().lerp(route[j],k*.01);if(occluded(pt,3)){throw Error("blocked route "+i+" point "+j)}
}
for(const fps of [30,60,120]){
let f=vehicle();f.reset(route[0])
let j=1,collisions=0
for(let frame=0;frame<=90*fps;frame++){
const p=f.p,goal=route[j],error=delta(heading(p,goal)-f.yaw),h=goal.y-p.y-f.vel.y*.091
let turn=Math.abs(error)>.255?Math.sign(error):0
const controls={accel:1,turn,height:Math.abs(h)>1.3?Math.sign(h):0,turbo:i===0,brake:false}
for(let s=1/fps;s>0;s-=1/90){
let impact=f.move(Math.min(s,1/90),controls,route,j,true)
if(impact>10)collisions++
if(goal.distanceTo(p)<11.5){j++;f.energy=Math.min(100,f.energy+16);f.locked=false;break}
}
if(j>=route.length){console.log('PASS',i,fps,'time',frame/fps,'collisions',collisions);break}
if(frame==90*fps)throw Error('did not finish route '+i)
}
}
}
for(let q of crystals)if(occluded(q,3))throw Error('gem blocked')
console.log('blocks',blocks.length)
const tour=tourRoute(),f=vehicle()
let hits=0
for(let i=0;i<9000;i++){
 const phase=tour(1/60,f)
 if(occluded(f.p,3)){if(!hits++)console.log('tour blocked',f.p)}
}
if(hits)throw Error("blocked tour")
console.log("Tour and pickups clear")
`
new Function(es.buildSync({stdin:{contents:script,resolveDir:process.cwd()},platform:'node',bundle:true,write:false}).outputFiles[0].text)()
