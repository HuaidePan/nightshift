import * as T from 'three'
import {common,atmos} from './sky.js'
export function road(scene){
const plane=new T.Mesh(new T.PlaneGeometry(12000,12000),new T.ShaderMaterial({uniforms:{...common,reflection:{value:null},player:{value:new T.Vector3()}},
 vertexShader:`varying vec3 w;varying vec4 clip;
 void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=clip=projectionMatrix*viewMatrix*vec4(w,1.);}`,
 fragmentShader:atmos+`
 varying vec3 w;varying vec4 clip;
 uniform sampler2D reflection;
 uniform vec3 player;
 float line(float x,float center,float width){
 float f=min(.45,fwidth(x)*.55+.005);
 return 1.-smoothstep(width-f,width+f,abs(x-center));
 }
 void main(){
 vec2 p=w.xz;
 vec2 q=abs(mod(p+48.,96.)-48.);
 float x=min(q.x,q.y),z=max(q.x,q.y),s=q.x<q.y?p.y:p.x;
 vec2 uv=clip.xy/clip.w*.5+.5; uv.y=1.-uv.y;
 float grain=hash(floor(w.xz*53.));
 float puddles=noise(p*.59)+noise(p*2.)*.24;
 float wet=.51+uRain*.46;
 float bump=(noise(p*vec2(8.,20.))-.5)*.009+(puddles-.62)*.014+(grain-.5)*.014;
 vec3 ref=texture2D(reflection,clamp(uv+vec2(bump,bump*1.7),.001,.999)).rgb;
 float rim=1.-normalize(cameraPosition-w).y;
 vec3 color=vec3(.055,.067,.115)+vec3(.053,.066,.085)*puddles+vec3(.12)*uDay;
 if(max(abs(p.x),abs(p.y))>1175.){
 color=vec3(.055,.12,.2)+noise(p*vec2(.7,6.))*.09;
 }else{
 color*=.89+.15*grain;
 color+=vec3(.59,.27,.055)*line(x,.27,.069)*smoothstep(11.,16.,z);
 color+=vec3(.29,.36,.43)*line(x,7.,.083)*step(3.,mod(s,8.))*smoothstep(14.,18.,z);
 color+=vec3(.16,.17,.22)*line(x,13.,.09)*smoothstep(14.,18.,z);
 color+=vec3(.23,.22,.27)*line(z,13.9,1.55)*step(.8,mod(x,1.65))*step(x,12.);
 color+=vec3(.25,.32,.36)*line(z,16.6,.19)*step(x,12.8);
 color+=vec3(.04,.64,.93)*line(x,14.21,.085)*smoothstep(14.,16.,z);
 color+=vec3(.09,.25,.32)*exp(-abs(x-14.2)*1.1)*smoothstep(14.,16.,z);
 color+=vec3(.05,.28,.5)*exp(-abs(x-14.6)*.48)*exp(-abs(z-32.)*.42);
 }
 float d=length(cameraPosition-w);
 vec2 car=w.xz-player.xz;
 color+=vec3(.0,.38,.61)*exp(-dot(car,car)*.13)*exp(-.14*player.y);
 vec3 lit=color*color+ref*(.08+rim*rim*.76)*(.56+wet*.48)*(.69+.55*puddles)*(1.-smoothstep(68.,105.,cameraPosition.y));
 vec3 outCol=haze(sqrt(lit),w);
 gl_FragColor=vec4(outCol*outCol,1.);
 }`
}))
plane.rotation.x=-Math.PI/2;scene.add(plane);return plane
}
