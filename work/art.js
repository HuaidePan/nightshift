import * as T from 'three'
export function random(seed=725){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function texture(c,repeat=false){
 const t=new T.CanvasTexture(c);if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 t.anisotropy=4;return t
}
export function facades(){
 const c=document.createElement('canvas');c.width=c.height=1024
 const a=c.getContext('2d'),r=random()
 a.fillStyle='#02040c';a.fillRect(0,0,1024,1024)
 for(let j=0;j<32;j++){
 let f=r()*.67+.05,room=0
 for(let i=0;i<64;i++){
 let x=i*16,y=j*32
 if(r()<.47)room=r()<f?r()*.77+.19:r()*.032
 let k=room*(.77+r()*.23)
 a.globalAlpha=.77+r()*.22;a.fillStyle='#0b0e22';a.fillRect(x,y,15,31)
 a.globalAlpha=1
 let b=a.createLinearGradient(x,y+5,x,y+25);b.addColorStop(0,'rgb('+[k*240,k*250,Math.max(20,k*255)]+')');b.addColorStop(1,'rgb('+[k*120,k*142,k*210+17]+')')
 a.fillStyle=b;a.fillRect(x+1,y+5,14,18)
 a.fillStyle='#06071880';a.fillRect(x+2,y+7,12,Math.floor(r()*8))
 if(r()<.4)a.fillRect(x+6,y+5,1,19)
 if(r()<.6)a.fillRect(x+3+r()*6,y+15,3+r()*3,8)
 a.fillStyle='#13142a';a.fillRect(x,y+30,16,1)
 }
 }
 return texture(c,true)
}
export function poster(){
 const c=document.createElement('canvas'); c.width=c.height=2048;const a=c.getContext('2d')
 const ink='#090d29', rose='#ff2759', cyan='#20faff', ivory='#fff1df', purple='#7b31ff'
 function rect(x,y,w,h,col){a.fillStyle=col;a.fillRect(x,y,w,h)}
 function disc(x,y,r,col){a.beginPath();a.arc(x,y,r,0,Math.PI*2);a.fillStyle=col;a.fill()}
 function path(pts,col){a.fillStyle=col;a.beginPath();pts.forEach(([x,y])=>a.lineTo(x,y));a.closePath();a.fill()}
 function label(s,x,y,n,color,w=490,bold=900){a.font=bold+' '+n+'px "Helvetica Neue",Arial,"PingFang SC",sans-serif';a.textAlign='center';a.fillStyle=color;a.fillText(s,x,y,w)}
 for(let i=0;i<16;i++){
 a.save();a.translate(i%4*512,Math.floor(i/4)*512);a.beginPath();a.rect(0,0,512,512);a.clip()
 let col=[rose,cyan,'#ff7030','#cf54ff'][i%4]
 rect(0,0,512,512,ink)
 if(i<8){
 let chars=['夜航','星港','電玩','光年','夢境','極速','珈琲','銀河'][i],eng=['NIGHT / RUN','ASTRAL','ARCADE','PHOTON','DREAMS','APEX','KISSATEN','GALAXY'][i]
 a.scale(1,.5)
 if(i===2||i===7)rect(0,0,512,1024,col)
 let fg=i===2||i===7?ink:col
 a.strokeStyle=fg;a.lineWidth=9;a.strokeRect(17,14,478,996)
 label('✦',256,135,117,fg)
 a.shadowBlur=24;a.shadowColor=fg
 label(chars[0],256,500,360,fg);label(chars[1],256,855,360,fg)
 a.shadowBlur=0;label(eng,256,976,78,fg,421)
 }else if(i===8||i===9){
 // Silhouette of a courier in profile with a luminous visor.
 let cold=i===9, hot=cold?cyan:'#fc3069'
 rect(0,0,512,512,cold?'#114cc8':'#b10652');disc(232,220,203,hot);disc(232,220,169,cold?'#82fdff':'#ff9561')
 for(let k=0;k<9;k++)rect(0,135+k*28,512,k+1,cold?'#114cc8':'#b10652')
 path([[70,512],[198,380],[256,270],[326,301],[313,398],[480,512]],ink)
 path([[330,96],[375,171],[368,196],[396,238],[375,244],[368,267],[376,271],[363,279],[357,312],[330,314],[277,300],[228,256],[222,125]],ivory)
 path([[18,377],[103,232],[138,130],[202,72],[300,53],[353,84],[401,165],[285,137],[312,152],[271,163],[253,285],[232,215],[207,320],[106,407],[140,269]],ink)
 path([[139,166],[382,171],[399,185],[369,220],[173,206]],ink)
 rect(250,183,145,9,cold?rose:cyan)
 disc(206,204,58,hot);disc(206,204,48,ink);disc(206,204,26,hot);disc(206,204,16,ink)
 path([[66,512],[170,336],[367,388],[355,415],[469,440],[523,512]],ink)
 label(cold?'V O I D':'N E X U S',256,477,77,ivory,462)
 label('新 世 紀   //   2 0 8 8',258,41,25,ink)
 }else if(i===10||i===11){
 disc(256,228,191,col);disc(256,228,179,ink)
 path([[110,90],[201,153],[312,153],[402,90],[394,251],[360,315],[256,363],[151,315],[118,257]],col)
 for(let x of [186,326]){disc(x,229,32,ink);disc(x+4,223,11,ivory)}
 label('ω',256,303,68,ink);label('N E K O',256,473,70,col)
 }else{
 rect(0,0,512,512,col);let phrase=['RUSH','NOVA','K-09','VOID'][i-12]
 for(let k=0;k<3;k++)path([[69+k*125,302],[184+k*125,91],[262+k*125,91],[148+k*125,302]],ink)
 label(phrase,256,439,136,ink,454)
 }
 a.restore()
 }
 return texture(c)
}
