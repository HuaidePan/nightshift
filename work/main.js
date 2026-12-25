import * as T from 'three'
import {city} from './city.js'
import {road} from './road.js'
import {sky,setSky} from './sky.js'
import {post} from './post.js'
import {createVehicle} from './vehicle.js'
import {createTraffic} from './traffic.js'
const renderer=new T.WebGLRenderer({canvas:document.querySelector('#world'),antialias:false,powerPreference:'high-performance'})
const scene=new T.Scene(),cam=new T.PerspectiveCamera(63,innerWidth/innerHeight,.13,5000)
scene.fog=new T.FogExp2(0x182046,.002)
const hemi=new T.HemisphereLight(0xc5d6ff,0x8860bf,1.65),light=new T.DirectionalLight(0xffd9c5,2)
scene.add(hemi,light)
const ground=road(scene), cull=city(scene),fx=post(renderer,scene,cam,ground)
sky(scene)
const car=createVehicle(), traffic=createTraffic(scene)
scene.add(car.group)
import {createAudio} from './audio.js'
import {vehicle,clamp,damp,delta,heading,v,routes,crystals,occluded} from './flight.js'
import {common} from './sky.js'
import {zone} from './city.js'
import {effects} from './effects.js'
import {ghostCar} from './ghost.js'
import {tourRoute} from './tour.js'
import {drawMap} from './map.js'
import {icon} from './icons.js'
const $=id=>document.getElementById(id)
const audio=createAudio(), visual=effects(scene,cam), f=vehicle(),p=f.p
let saved={}
try{saved=JSON.parse(localStorage.getItem('nightshift.v1'))||{}}catch{}
const best=saved.best||{},found=saved.found||[],tracks=saved.tracks||{},ghost=ghostCar(scene,car.group)
let showGhost=true
const state={flight:f,found,route:null,index:1,pin:null}
let race=-1,selected=0,started=false,elapsed=0,score=0,chain=0,nearTime=-10
let mode='',look=0,pitch=0,view=0,drag=null,yaw=0,t=0,hr=18.33,live=true,rain=0,wet=false,lastFrame=0,quality=0,assist=true,scale=1,paused=false,hud=true,sound=0,paint=saved.paint||0,noticeEnd=0
let result=null, moved=0, hadInput=false, frame=0
const controls={},keys=new Set(),palettes=['#ffffff','#ff327b','#00ecff','#ffb732']
const alloy=car.group.getObjectByName('Alloy').material
const paintCar=()=>alloy.color.set(palettes[paint]).multiplyScalar(paint===0?.73:.83)
paintCar()
function save(){
 try{localStorage.setItem('nightshift.v1',JSON.stringify({best,found,paint,tracks}))}catch{notice('浏览器未允许保存记录，本次游戏内仍有效')}
}
const num=n=>String(Math.floor(n)).padStart(2,'0')
const format=n=>num(n/60)+':'+num(n%60)+'.'+num(n*100%100)
function notice(s,d=2.3){$('notice').textContent=s;$('notice').style.opacity=1;noticeEnd=t+d}
function resize(){
 const w=innerWidth,h=innerHeight,ratio=quality===1?Math.min(2,devicePixelRatio):quality===2?.73:Math.min(devicePixelRatio,1.25)*scale
 const k=Math.min(ratio,Math.sqrt((quality===1?5.5e6:2.65e6)/(w*h)))
 fx.resize(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)));cam.aspect=w/h;cam.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
function resetView(){look=pitch=0;yaw=f.yaw;drag=null}
let tour=null,tourU=0
function leaveTour(){
 tour=null;$('tour').innerHTML=icon('play');$('tour').title='自动巡游 · P'
}
function toggleTour(){
 if(tour){leaveTour();notice('手动驾驶');return}
 if(race>=0){notice('请先退出挑战再开启巡游');return}
 reset();tour=tourRoute();$('tour').innerHTML=icon('stop');$('tour').title='结束巡游 · P'
 notice('自动巡游  ·  方向键接管  /  U 隐藏界面',4)
}
function reset(pos,angle){
 leaveTour()
 f.reset(pos,angle);resetView();nearTime=-10;chain=0;started=false;score=elapsed=0;state.index=1;state.pin=null;hadInput=false;view=0
}
function free(home=false){
 leaveTour()
 race=-1;state.route=null;result=null;ghost.reset(null)
 if(home)reset()
 else{chain=score=0;f.speed=0;f.vel.setScalar(0);f.boost=0;started=false;elapsed=0}
 close();notice('自由巡航  ·  '+found.length+' / '+crystals.length+' 枚晶体')
}
function start(i){
 selected=race=i;result=null;const q=state.route=routes[i].points
 reset(q[0],q[1]?heading(q[0],q[1]):0);ghost.reset(tracks[i]);showHUD(true);close()
 notice('按 W 出发  ·  起步开始计时',30)
}
function finish(){
 const rush=race===3,s=rush?score:elapsed,prev=best[race],record=prev==null||(rush?s>prev:s<prev)
 const gold=rush?s>=routes[race].target:s<=routes[race].target
 if(record){best[race]=s;if(!rush)tracks[race]=s<600?ghost.track():null;save()}
 result={gold,record,text:rush?s+' 分':format(s)}
 audio.cue('finish');panel('result')
}
function recovery(){
 if(race>=0&&race<3){
 const q=state.route,i=state.index
 f.reset(q[i-1],heading(q[i-1],q[i]));resetView();if(started)elapsed+=2
 notice(started?'回到上个检查点  +2 秒':'回到起点')
 }else if(race===3){f.reset(routes[3].points[0]);resetView();chain=0}
 else{reset();notice('已回到星环中心')}
}
function input(){
 const key=(...ks)=>Number(ks.some(k=>keys.has(k)))
 controls.accel=key('KeyW','ArrowUp')-key('KeyS','ArrowDown')
 controls.turn=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft')
 controls.height=key('KeyE')-key('KeyQ')
 controls.brake=key('Space');controls.turbo=key('ShiftLeft','ShiftRight')
 if(controls.accel||controls.turbo||controls.height||controls.turn||controls.brake){
 if(tour)toggleTour()
 if(race>=0&&!started){started=true;noticeEnd=0;audio.cue('start')}
 hadInput=true;moved=t
 }
}
function step(dt){
 if(started){elapsed+=dt;if(race>=0&&race<3)ghost.update(elapsed,f,showGhost)}
 const impact=f.move(dt,controls,state.route,state.index,assist)
 if(impact>13&&f.hit===1){audio.cue('crash');chain=0;notice('碰撞减速  ·  X 复位',1.25)}
 if(Math.max(Math.abs(p.x),Math.abs(p.z))>1160)notice('城市边界  ·  请转向或按 X 回到起点',1)
 if(race>=0&&race<3){
 let q=state.route,i=state.index
 if(q[i].distanceTo(p)<11.5){
 f.energy=Math.min(100,f.energy+16);f.locked=false
 if(++state.index>=q.length){finish();return}
 audio.cue('gate')
 let d=delta(heading(q[i],q[i+1])-heading(q[i-1],q[i]))
 if(Math.abs(d)>.7)notice(d>0?'向右转  →':'←  向左转',1.45)
 }
 }else if(race===3){
 if(elapsed>=60)finish()
 }else{
 for(let i=0;i<crystals.length;i++)if(!found.includes(i)&&crystals[i].distanceToSquared(p)<49){
 found.push(i);f.energy=100;f.locked=false;audio.cue('pickup')
 let unlock=found.length===3||found.length===9||found.length===18
 notice('晶体  '+found.length+' / 18'+(unlock?'  ·  已解锁新车漆':'  ·  加速充满'),3)
 save()
 if(state.pin?.distanceTo(crystals[i])<1)state.pin=null
 }
 if(state.pin&&p.distanceTo(state.pin)<10){state.pin=null;notice('已到达目的地');audio.cue('gate')}
 }
}
function simulate(dt){
 input()
 if(tour)tourU=tour(dt,f)
 else for(let s=dt;s>0&&!paused;s-=1/90)step(Math.min(1/90,s))
 let miss=traffic.update(dt,p,1-common.uDay.value,f.vel)
 if(!tour&&!paused&&(race===3||race<0)&&miss<4.8&&Math.abs(f.speed)>27.77&&t-nearTime>.5){
 chain=t-nearTime<3.3?Math.min(8,chain+1):1;nearTime=t;score+=100*chain;f.energy=Math.min(100,f.energy+7)
 audio.cue('near');notice('擦肩  ×'+chain+'   +'+100*chain,1.1)
 }
}
const eye=v(),temp=v()
function camera(dt){
 if(!drag){look=damp(look,0,5,dt);pitch=damp(pitch,0,5,dt)}
 const speed=Math.abs(f.speed)/108
 yaw+=delta(f.yaw-yaw)*(1-Math.exp(-11*dt))
 const high=view===2,fp=view===1
 const scenic=tour&&!high&&!fp?T.MathUtils.smoothstep(p.y,80,215):0
 const angle=yaw+look+scenic*(.48*Math.sin(tourU*25.13274))
 cam.fov=(innerWidth<innerHeight?78:63)+speed*7+f.boost*8
 let dist=high?36:fp?0:13.5+speed*1.1+scenic*4
 const angleY=clamp((high?.97:fp?.055:.087+scenic*.206)+pitch,-.79,1.49)
 const dy=high?72:fp?1.35:5.1+speed*.9+scenic*5
 if(!high&&!fp){dist*=Math.cos(pitch);eye.y=dy+Math.sin(pitch)*13}
 else eye.y=dy
 eye.x=-Math.sin(angle)*dist;eye.z=Math.cos(angle)*dist
 let k=1
 for(let j=1;j<=Math.ceil(eye.length()/1.15);j++){
 const test=Math.min(1,1.15*j/eye.length());temp.copy(p).addScaledVector(eye,test)
 if(occluded(temp,.75)||temp.y<.65){k=Math.max(.03,test-1.45/eye.length());break}
 }
 cam.position.copy(p).addScaledVector(eye,k);cam.position.y+=Math.sin(t*1.9)*.075
 cam.rotation.set(-angleY,-angle,-f.turn*speed*.033,'YXZ')
 if(f.hit>.55){cam.position.x+=Math.sin(t*85)*f.hit*.16;cam.position.y+=Math.cos(t*65)*f.hit*.13}
 cam.updateProjectionMatrix()
 car.group.visible=!fp&&(dist*k>5||high&&k>.09)
 car.group.position.copy(p);car.group.position.y+=Math.sin(t*1.9)*.117
 car.group.rotation.set(f.vel.y*.004-speed*.026,-f.yaw,-f.turn*(.09+speed*.27),'YXZ')
 car.update(t,f.speed/108,f.boost,f.turn,f.brake)
 ground.material.uniforms.player.value.copy(p)
}
function showHUD(on){hud=on;$('ui').hidden=!on}
function updateHUD(){
 if(!hud)return
 $('zone').textContent=zone(p.x,p.z)
 $('modeLabel').textContent=tour?'自动巡游':race<0?'自由巡航':routes[race].name
 $('height').textContent=Math.round(p.y)
 $('speed').textContent=String(Math.round(Math.abs(f.speed)*3.6)).padStart(3,'0')
 $('energy').textContent=Math.ceil(f.energy)+'%'
 $('power').style.width=f.energy+'%'
 $('power').style.background=f.locked?'#ff4388':''
 $('clock').textContent=num(hr)+':'+num(hr*60%60)
 let k=wet?'rain':hr>19.5||hr<5?'moon':'sun'
 if($('weatherIcon').dataset.i!==k){$('weatherIcon').dataset.i=k;$('weatherIcon').innerHTML=icon(k)}
 $('hints').classList.toggle('fade',!!tour||hadInput&&(t-moved<4||race>=0))
 if(t>noticeEnd)$('notice').style.opacity=0
 const m=$('mission');m.hidden=race<0
 if(race>=0){
 let i=state.index,q=state.route,rush=race===3
 let detail='光环  '+Math.min(i,q.length-1)+' / '+(q.length-1)
 if(q[i+1]&&p.distanceTo(q[i])<120){
 let bend=delta(heading(q[i],q[i+1])-heading(q[i-1],q[i]))
 if(Math.abs(bend)>.7)detail+=bend>0?'　右弯 ↱':'　左弯 ↰'
 }
 m.innerHTML=rush?'剩余时间<strong>'+Math.max(0,60-elapsed).toFixed(1)+' s</strong><small>'+score+' 分　×'+(t-nearTime>3.3?1:chain)+'</small>':detail+'<strong>'+format(elapsed)+'</strong><small>金牌　'+format(routes[race].target)+'</small>'
 }
 let goal=state.route?.[state.index]||state.pin,target=$('target')
 target.hidden=!goal
 if(goal){
 temp.copy(goal).project(cam)
 let x=clamp((temp.x+1)*.5,.12,.88),y=clamp((1-temp.y)*.5,.2,.75)
 let dir=delta(heading(p,goal)-yaw-look),dh=goal.y-p.y,dist=p.distanceTo(goal)
 if(temp.z>1){x=dir<0?.12:.88;y=.47}
 target.style.left=x*100+'%';target.style.top=Math.max(17,y*100-Math.min(24,6+630/dist))+'%'
 target.textContent=(Math.abs(dir)>.6?(dir<0?'◀  ':'▶  '):'')+Math.round(dist)+' m'+(Math.abs(dh)>5?'　'+(dh>0?'↑ ':'↓ ')+Math.round(Math.abs(dh))+' m':'')
 }
 if(frame%2===0||frame<3)drawMap($('mini'),state)
}
const views=['追尾视角','第一人称','高空俯视'],soundNames=['静音','环境音效','音效与音乐']
function clearKeys(){keys.clear();drag=null;document.querySelectorAll('.on[data-key]').forEach(b=>b.classList.remove('on'))}
function changeSound(){
 sound=(sound+1)%3;audio.setMode(['off','sfx','music'][sound])
 $('sound').innerHTML=icon(['mute','sfx','music'][sound]);$('sound').classList.toggle('on',!!sound)
 $('sound').title=soundNames[sound]+' · B';notice(soundNames[sound])
}
function toggleRain(){wet=!wet;notice(wet?'降雨开启':'降雨停止')}
const times=[6.25,12,18.33,23],timesText=['晨曦','正午','日落','深夜']
function setTime(i){hr=times[i];notice(timesText[i])}
function changeTime(){const dif=times.map(q=>Math.abs(hr-q));setTime((dif.indexOf(Math.min(...dif))+1)%4)}
function changeView(){view=(view+1)%3;resetView();notice(views[view])}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notice('请使用浏览器的全屏功能')}
}
function close(){
 if(result&&mode==='result'){result=null;free();return}
 $('panel').hidden=true;paused=false;mode='';clearKeys();lastFrame=performance.now();audio.update(0,0,rain,false)
}
const button=(id,text,type='')=>'<button id="'+id+'" class="'+type+'">'+text+'</button>'
const row=(label,b)=>'<div class="row"><span>'+label+'</span>'+b+'</div>'
const actions=(...bs)=>'<div class="actions">'+bs.join('')+'</div>'
const bind=(id,fn)=>{$(id).onclick=fn}
function panel(page){
 paused=true;mode=page;clearKeys();audio.update(0,0,rain,true)
 $('panel').hidden=false;let main=$('panel').firstElementChild,body=$('content')
 main.classList.toggle('wide',page==='map');main.scrollTop=0
 if(page==='map'){
 body.innerHTML='<h1>城市地图与任务</h1><div class="split"><div><canvas width="960" height="960" id="map"></canvas><div class="legend"><span style="color:#ffbd46">◆ 晶体　'+found.length+' / 18</span><span>点击地图设置导航</span></div></div><section><div class="list">'+routes.map((r,i)=>button('r'+i,r.name+'<small>'+r.tag+'</small>',selected===i?'selected':'')).join('')+'</div><p>'+routes[selected].desc+(showGhost&&tracks[selected]?' 再次挑战时，青色幻影会重现你的最佳路线。':'')+'</p><div class="row"><span>个人最佳</span><b>'+(best[selected]==null?'暂无':selected===3?best[selected]+' 分':format(best[selected]))+'</b></div>'+actions(button('goFree',race>=0?'退出挑战':state.pin?'清除导航':'自由巡航'),button('start','开始挑战 →','primary'))+'</section></div>'
 drawMap($('map'),state,true,routes[selected].points)
 routes.forEach((r,i)=>bind('r'+i,()=>{selected=i;panel('map')}))
 bind('goFree',()=>{state.pin=null;free()});bind('start',()=>start(selected))
 bind('map',e=>{
 const rect=$('map').getBoundingClientRect(),x=clamp(((e.clientX-rect.left)/rect.width-.5)*2500,-1152,1152),z=clamp(((e.clientY-rect.top)/rect.height-.5)*2500,-1152,1152)
 let q=v(x,8,z),gem=crystals.find((a,i)=>!found.includes(i)&&Math.hypot(a.x-x,a.z-z)<54)
 if(!gem){
 const k=Math.abs(x-Math.round(x/96)*96)<Math.abs(z-Math.round(z/96)*96)?'x':'z';q[k]=Math.round(q[k]/96)*96
 }
 if(race>=0||tour)free();state.pin=gem||q;showHUD(true);close();notice(gem?'已导航至晶体  ·  高度 '+gem.y+' 米':'导航已设置  ·  自由巡航')
 })
 }else if(page==='help'){
 const lines=[['W S','前进 / 制动，按住 S 倒车'],['A D','左右转向，松开可辅助回正'],['E Q','上升 / 下降，最高 395 米'],['Shift Space','加速 / 急刹，松开加速可充能'],['C 拖动','切换视角 / 鼠标环顾'],['M X','地图与挑战 / 复位，计时赛加 2 秒'],['T R','切换时间 / 切换降雨'],['B F','切换声音 / 全屏'],['P U Esc','自动巡游 / 隐藏界面 / 暂停设置']]
 body.innerHTML='<h1>驾驶指南</h1><div class="helpgrid">'+lines.map(([k,s])=>'<span>'+k.split(' ').map(b=>'<kbd>'+b+'</kbd>').join('')+'</span>'+s).join('')+'</div><hr><p>自由巡航中靠近金色晶体即可收集。点击地图上的晶体可追踪高度和方位。集齐 3、9、18 枚分别解锁新车漆。</p>'+actions(button('back','设置'),button('resume','继续飞行','primary'))
 bind('resume',close);bind('back',()=>panel('menu'))
 }else if(page==='result'){
 body.innerHTML='<h1>'+routes[race].name+' · 挑战完成</h1><div style="font-size:50px;font-weight:900;font-style:italic;color:var(--cyan)">'+result.text+'</div><p>'+(result.gold?'金牌达成':'金牌目标　'+(race===3?routes[race].target+' 分':format(routes[race].target)))+'　'+(result.record?'新个人最佳':'个人最佳　'+(race===3?best[race]+' 分':format(best[race])))+'</p>'+actions(button('exit','自由巡航'),button('again','再试一次'),button('next','下个挑战','primary'))
 bind('exit',()=>free());bind('again',()=>start(race));bind('next',()=>start((race+1)%routes.length))
 }else{
 let env=page==='env'
 body.innerHTML='<h1>'+(env?'时间与天气':'暂停飞行')+'</h1>'+
 (env?'<div class="actions">'+timesText.map((a,i)=>button('hour'+i,a,Math.abs(hr-times[i])<.7?'selected':'')).join('')+'</div><hr>'+row('昼夜循环',button('live',live?'开启':'关闭'))+row('天气',button('rain',wet?'雨夜 / 降雨':'晴朗'))+'<p>昼夜循环约 12 分钟一轮。关闭循环可以固定当前光线。</p>':
 actions(button('missionMap','地图与任务','primary'),button('doc','驾驶指南'),button('env','时间与天气'))+'<hr>'+
 row('视角',button('cam',views[view]))+row('声音',button('volume',soundNames[sound]))+row('画质',button('quality',['自适应','精细','流畅'][quality]))+row('个人最佳重影',button('ghost',showGhost?'开启':'关闭'))+row('辅助回正与入弯减速',button('assist',assist?'开启':'关闭'))+row('车漆　◆ '+found.length+' / 18',button('paint',['月光银','樱桃红','极光蓝','琥珀金'][paint]+'　›'))+'<p id="tip"></p>')+
 actions(button('home',env?'返回设置':race>=0?'重新挑战':'回到起点'),button('resume','继续飞行','primary'))
 bind('resume',close)
 if(env){
 bind('home',()=>panel('menu'));times.forEach((a,i)=>bind('hour'+i,()=>{setTime(i);panel('env')}))
 bind('live',()=>{live=!live;panel('env')});bind('rain',()=>{toggleRain();panel('env')})
 }else{
 bind('home',()=>race>=0?start(race):free(true))
 bind('missionMap',()=>panel('map'));bind('doc',()=>panel('help'));bind('env',()=>panel('env'))
 for(let [id,fn] of Object.entries({ghost:()=>showGhost=!showGhost,cam:changeView,volume:changeSound,assist:()=>assist=!assist,quality:()=>{quality=(quality+1)%3;resize()}}))bind(id,()=>{fn();panel('menu')})
 bind('paint',()=>{
 let total=[0,3,9,18].filter(n=>found.length>=n).length
 paint=(paint+1)%total;paintCar();save();panel('menu')
 if(total<4)$('tip').textContent='收集 '+[0,3,9,18][total]+' 枚晶体可解锁下一款车漆'
 })
 }
 }
}
bind('close',close);bind('menu',()=>panel('menu'));bind('climate',()=>panel('env'));bind('help',()=>panel('help'));bind('radar',()=>panel('map'));bind('sound',changeSound);bind('full',fullscreen)
$('panel').onclick=e=>{if(e.target===$('panel'))close()}
bind('tour',toggleTour)
const commands={KeyP:toggleTour,KeyR:toggleRain,KeyT:changeTime,KeyX:recovery,KeyC:changeView,KeyM:()=>panel('map'),KeyH:()=>panel('help'),KeyF:fullscreen,KeyB:changeSound,KeyU:()=>showHUD(!hud)}
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey)return
 const k=e.code
 if(e.isComposing)return
 if(!paused&&(k==='Space'||k.startsWith('Arrow')))e.preventDefault()
 if(e.repeat)return
 if(k==='Escape'){if(paused)close();else if(!hud)showHUD(true);else panel('menu');return}
 if(paused){if(k==='KeyM'&&mode==='map'||k==='KeyH'&&mode==='help')close();return}
 if(commands[k])commands[k]();else keys.add(k)
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',clearKeys)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)panel('menu')})
$('world').onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,look,pitch};e.target.setPointerCapture(e.pointerId)}
$('world').onpointermove=e=>{if(drag){look=drag.look+(e.clientX-drag.x)*.006;pitch=clamp(drag.pitch+(e.clientY-drag.y)*.004,-.28,.82)}}
$('world').onlostpointercapture=()=>drag=null
for(let b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);b.classList.add('on')}
 b.onlostpointercapture=()=>{keys.delete(b.dataset.key);b.classList.remove('on')}
}
let avg=.016
function tick(clock){
 const real=(clock-lastFrame)/1000;lastFrame=clock
 let dt=Math.max(.001,Math.min(real,.08))
 if(paused){requestAnimationFrame(tick);return}
 t+=dt;frame++
 if(live)hr=(hr+dt/30)%24
 rain=damp(rain,wet?1:0,1.2,dt)
 if(frame>10&&real>0&&real<.2)avg=avg*.95+real*.05
 if(!quality&&frame%135===0){
 let prev=scale;scale=clamp(scale+(avg>.026?-.12:avg<.0177?.055:0),.61,1)
 if(Math.abs(prev-scale)>.01)resize()
 }
 simulate(dt);camera(dt);setSky(t,hr,rain,scene,light,hemi)
 visual(t,state);cull(cam);updateHUD();audio.update(Math.abs(f.speed)/108,f.boost,rain,paused)
 fx.draw(f.boost,f.hit,quality===2||!quality&&scale<.81)
 if(frame===1)$('boot').remove()
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
