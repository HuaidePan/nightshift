import * as T from 'three'
import {v,delta,heading,clamp,damp} from './flight.js'
export function tourRoute(){
 const route=new T.CatmullRomCurve3([
 v(0,7,410),v(0,7,270),v(0,12,128),v(0,65,10),v(0,149,-134),v(0,219,-242),
 v(-108,252,-394),v(-350,247,-431),v(-472,240,-365),v(-455,245,-199),v(-275,256,-62),
 v(28,232,-119),v(440,248,-190),v(719,265,-43),v(815,249,188),v(736,231,348),
 v(455,257,379),v(68,245,261),v(-344,269,295),v(-634,255,474),v(-803,233,685),
 v(-660,234,886),v(-292,261,999),v(-56,226,992),v(0,153,893),v(0,83,766),v(0,21,630),v(0,7,520)
 ],true)
 route.arcLengthDivisions=3500
 const length=route.getLength()
 let u=0
 return (dt,f)=>{
 u=(u+dt*52/length)%1
 const past=f.yaw,point=route.getPointAt(u),future=route.getPointAt((u+.003)%1)
 f.yaw=heading(point,future)
 f.turn=damp(f.turn,clamp(delta(f.yaw-past)/dt,-1,1),5,dt)
 f.vel.copy(future).sub(point).normalize().multiplyScalar(52)
 f.p.copy(point);f.speed=52
 return u
 }
}
