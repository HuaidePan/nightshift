import * as T from 'three';

// Distances in metres.  Each approach ends at a stop line, then crosses a
// short straight link or a radius-6 right turn, then joins the next queue.
const pitch=96, period=25*pitch, edge=period/2;
const fx=[0,1,0,-1], fz=[-1,0,1,0], quarters=Math.PI/2;
const minGap=7.35, crossTime=9, halfCycle=12;
const wrap=x=> x>edge ? x-period : x<-edge ? x+period : x;
const address=(i,j)=>((i+37)%25)+25*((j+37)%25);

function network(random,makeCar) {
  const junctions=[], links=[], cars=[];
  for(let j=-12;j<=12;j++) for(let i=-12;i<=12;i++){
    const index=address(i,j);
    const joint={x:i*pitch,z:j*pitch,phase:(120+4*i+5*j)%24,remaining:[0,0],active:[0,0]};
    junctions.push(joint);
    for(let d=0;d<4;d++) for(let k=0;k<2;k++){
      const offset=k?10:4.2;
      links[index*8+2*d+k]={
        road:true,d,k,tail:null,joint,forward:null,bend:null,length:64,
        x:joint.x-80*fx[d]-offset*fz[d],
        z:joint.z-80*fz[d]+offset*fx[d]
      };
    }
  }
  function choose(c,l){return l.bend && random()<0.31 ? l.bend : l.forward;}
  function append(c,l){
    c.front=l.tail;
    if(c.front)c.front.back=c;
    c.back=null;
    c.link=l;
    l.tail=c;
    c.next=choose(c,l);
  }
  for(const l of links){
    const {d,k,joint}=l;
    const cross=(turn)=>{
      const out=(d+turn)%4;
      return {road:false,d,k,tail:null,joint,turn,
        x:l.x+64*fx[d],z:l.z+64*fz[d],
        length:turn?6*quarters:32,
        forward:links[8*address(joint.x/pitch+fx[out],joint.z/pitch+fz[out])+2*out+k]};
    };
    l.forward=cross(0);
    if(k)l.bend=cross(1);
    const r=random(), n=r<.17?0:r<.85?1:2;
    for(let a=0;a<n;a++){
      const c=makeCar(false);
      c.p=n===2 ? (a?3:33)+random()*19 : 3+random()*48;
      c.v=7+random()*5;
      c.cruise=(k?13:17)+random()*3;
      append(c,l);
      cars.push(c);
    }
  }
  function move(c,l) {
    const axis=l.d%2;
    l.joint.active[axis]+=l.road?1:-1;
    if(l.tail===c)l.tail=c.front;
    if(c.back)c.back.front=c.front;
    if(c.front)c.front.back=c.back;
    c.p-=l.length;
    append(c,c.next);
  }
  function step(dt,now){
    for(const j of junctions){
      const t=(now+j.phase)%24;
      j.remaining[0]=t<crossTime&&!j.active[1]?crossTime-t:0;
      j.remaining[1]=t>=halfCycle&&!j.active[0]?halfCycle+crossTime-t:0;
    }
    for(const c of cars){
      const l=c.link, next=c.next, remaining=l.length-c.p;
      let limit=l.turn?7:c.cruise, space=1e5, follow=0;
      if(c.front){
        space=c.front.p-c.p-minGap;
        follow=c.front.v;
      }else if(l.road){
        const green=l.joint.remaining[l.d%2];
        const exit=next.forward.tail;
        // Don't enter a blocked intersection. Vehicles already crossing retain
        // right of way even if their light changes before they clear the box.
        if(!green || (green<2.4 && remaining>green*c.v) || (exit && exit.p<minGap)){
          space=remaining;
        }
        // Even after the signal changes, leave room for the last entrant's tail.
        const ahead=l.forward.tail;
        if(ahead && remaining+ahead.p-minGap<space){
          space=remaining+ahead.p-minGap; follow=ahead.v;
        }
        if(l.bend && l.bend.tail && (next.turn || l.bend.tail.p<minGap)){
          const turning=l.bend.tail;
          const s=remaining+turning.p-minGap;
          if(s<space){space=s;follow=turning.v;}
        }
        if(next.turn)limit=Math.min(limit,Math.sqrt(49+15*remaining));
      }else if(next.tail){
        space=remaining+next.tail.p-minGap;
        follow=next.tail.v;
      }
      const goal=Math.min(limit,Math.sqrt(Math.max(0,follow*follow+15*space)));
      c.brake=goal<c.v-0.1 || c.v<.5;
      c.v+=Math.max(-8*dt,Math.min(5*dt,goal-c.v));
      if(c.v*dt>space)c.v=Math.max(0,space/dt);
      c.p+=c.v*dt;
      if(c.p>=l.length && c.v>0 && space>c.v*dt+1e-6)move(c,l);
      else if(c.p>=l.length)c.p=l.length;
    }
  }
  return {step,cars,green(i,j,axis){return junctions[address(i,j)].remaining[axis==='x'?1:0]>0;}};
}

// Shared hull meshes. Profile sections run across the width of the vehicle.
function hull(detailed){
  const xyz=[], rgb=[];
  function quad(a,b,c,d,shade){
    xyz.push(...a,...b,...c,...a,...c,...d);
    for(let i=0;i<6;i++)rgb.push(shade,shade,shade);
  }
  function ring(w,y,front,back,cut) {
    return [[-w+cut,y,front],[w-cut,y,front],[w,y,front+cut],[w,y,back-cut],
      [w-cut,y,back],[-w+cut,y,back],[-w,y,back-cut],[-w,y,front+cut]];
  }
  function band(a,b,shade){
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      quad(a[i],b[i],b[j],a[j],shade);
    }
  }
  function cover(a,shade){
    quad(a[0],a[1],a[4],a[5],shade);
    quad(a[1],a[2],a[3],a[4],shade);
    quad(a[5],a[6],a[7],a[0],shade);
  }
  const base=ring(.94,-.53,-2.27,2.18,.27), waist=ring(1.07,.13,-2.45,2.34,.28);
  const roof=ring(.76,.79,-.54,1.18,.22);
  if(detailed){
    const sill=ring(1.075,-.23,-2.42,2.32,.27);
    const deck=ring(.97,.24,-2.25,2.21,.28);
    const canopy=ring(.95,.245,-1.49,1.87,.17);
    band(base,sill,.07);
    band(sill,waist,.7);
    band(waist,deck,1);
    cover(deck,.78);
    band(canopy,roof,.065);
    cover(roof,.86);
    for(let s of [-1,1]){
      quad([s*.96,.25,.36],[s*.78,.79,.36],[s*.78,.79,.52],[s*.96,.25,.52],.65);
      quad([s*1.08,-.19,-1.74],[s*1.08,-.05,-1.57],[s*1.08,-.05,1.88],[s*1.08,-.19,1.6],.045);
    }
    for(let i=0;i<3;i++){
      const y=.34+i*.14,z=1.78-i*.174;
      quad([-.73,y,z],[.73,y,z],[.73,y+.05,z-.06],[-.73,y+.05,z-.06],.62);
    }
    quad([-.86,-.32,2.35],[.86,-.32,2.35],[.86,-.09,2.35],[-.86,-.09,2.35],.05);
  }else{
    band(base,waist,.59);
    band(waist,roof,.2);
    cover(roof,.78);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();
  return g;
}

function lampMesh(){
  const g=new T.BufferGeometry(), coords=[], uv=[];
  for(const sign of [-1,1])for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
    coords.push(x*1.95,y*1.0,sign>0?2.39:-2.5);
    uv.push(x,y);
  }
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return g;
}

function lights(ground){
  return new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    blending:ground?T.NormalBlending:T.AdditiveBlending,
    uniforms:{night:{value:1}},
    vertexShader:`
      varying vec2 v;
      varying float rear;
      varying float fade;
      varying float stop;
      uniform float night;
      void main(){
        vec3 p=position;
        rear=step(0.0,p.z);
        stop=instanceColor.r;
        v=uv;
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float dist=length(center.xyz);
        ${ground?`
          vec4 worldPosition=instanceMatrix*vec4(p.x,0.,p.y-1.55,1.);
          worldPosition.y=.073;
          vec4 mv=modelViewMatrix*worldPosition;
          fade=(1.-smoothstep(115.,245.,dist))*(.45+.55*night);
        `:`
          p.xy*=1.+smoothstep(45.,570.,dist)*1.6;
          vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
          fade=(1.-smoothstep(120.,660.,dist))*(.5+.5*night);
        `}
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      varying vec2 v;
      varying float rear;
      varying float fade;
      varying float stop;
      uniform float night;
      void main(){
        vec3 red=vec3(1.,.012,.038)*(1.+.85*stop);
        vec3 ice=vec3(.42,.83,1.);
        ${ground?`
          vec2 p=vec2(abs(v.x-.5)*7., (v.y-.5)*17.-1.55);
          float bw=1.-smoothstep(.0,1.,length(p*vec2(.5,.235)));
          float f=1.-smoothstep(0.,1.,length(vec2((p.x-.7+.035*p.y)*.5,(p.y+3.1)*.14)));
          float b=1.-smoothstep(0.,1.,length(vec2((p.x-.65)*.58,(p.y-2.5)*.24)));
          vec3 color=(red*b*b*.8+ice*f*f*.65)*(.15+.85*night);
          gl_FragColor=vec4(color,fade*min(.87,bw+.63*f+.63*b));
        `:`
          vec2 p=abs(v);
          float dx=abs(p.x-.327);
          float core=(1.-smoothstep(.12,.18,dx))*(1.-smoothstep(.04,.107,p.y));
          float halo=max(0.,1.-length(vec2(dx*1.52,p.y)));
          float bar=rear*(1.-smoothstep(.004,.036,p.y))*(1.-smoothstep(.3,.46,p.x));
          vec3 c=mix(ice,red,rear);
          gl_FragColor=vec4(c*(core*2.1+bar+.59*pow(halo,4.)),fade);
        `}
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

export function createTraffic(scene,seed=42){
  let n=seed>>>0;
  function random(){n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;}
  const palette=[0x252f56,0x6a7d9b,0x323c64,0x596c86,0x1c2b43,0x9ba1b1,0x252651,0xd09050,0x89214c,0x443887,0x1d8088,0xbec0d7,0x426eb0].map(c=>new T.Color(c));
  function makeCar(high){
    const cab=random()<.19;
    return {p:0,v:0,cruise:0,brake:false,front:null,back:null,next:null,link:null,
      sx:.92+random()*.17,sy:cab?1.26:.82+random()*.23,sz:cab?1.1:.87+random()*.17,
      color:palette[Math.floor(random()*palette.length)],y:high?16:1.1};
  }
  const net=network(random,makeCar);
  const flyers=[];
  for(const [level,y] of [16,30,55,80].entries()){
    for(let street=-12;street<=12;street++)for(let k=0;k<2;k++){
      const d=2*k+level%2, speed=25+random()*8+level*5;
      const total=11-level*2, phase=random();
      for(let i=0;i<total;i++){
        const c=makeCar(true);
        c.y=y;c.v=speed;c.d=d;
        c.p=(i+phase+(random()-.5)*.57)*period/total-edge;
        c.offset=street*pitch+6;
        flyers.push(c);
      }
    }
  }
  const count=net.cars.length+flyers.length;
  const metal=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function batch(name,g,mat){
    const m=new T.InstancedMesh(g,mat,count);
    m.name=name;m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
    m.count=0;
    scene.add(m);
    return m;
  }
  const close=batch('traffic / near',hull(true),metal);
  const far=batch('traffic / far',hull(false),metal);
  const glow=batch('traffic / lamps',lampMesh(),lights(false));
  const wash=batch('traffic / pools',new T.PlaneGeometry(7,17),lights(true));
  const batches=[close,far,glow,wash];
  const matrix=new T.Matrix4(), status=new T.Color(0,0,0);
  let px=0,py=0,pz=0,nearest2=Infinity,now=0,vx=0,vz=0,interval=0;
  function put(m,c){m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,c);}
  function draw(c,x,z,dx,dz){
    const dy=c.y-py, h2=(x-px)**2+(z-pz)**2, dist2=h2+dy*dy;
    if(dist2>660*660)return;
    if(Math.abs(dy)<2.2){
      // Swept distance keeps a fast pass between two rendered frames scoreable.
      if(h2<32*32 && interval){
        const rx=c.v*dx-vx, rz=c.v*dz-vz;
        const t=Math.max(0,Math.min(interval,((x-px)*rx+(z-pz)*rz)/(rx*rx+rz*rz+1e-8)));
        nearest2=Math.min(nearest2,(x-px-t*rx)**2+(z-pz-t*rz)**2);
      }else nearest2=Math.min(nearest2,h2);
    }
    matrix.set(-dz*c.sx,0,-dx*c.sz,x, 0,c.sy,0,c.y, dx*c.sx,0,-dz*c.sz,z, 0,0,0,1);
    put(dist2<145*145?close:far,c.color);
    status.r=c.brake?1:0;
    put(glow,status);
    if(c.y===1.1 && dist2<250*250)put(wash,status);
  }
  function update(dt,player,night=1,velocity){
    px=player.x;py=player.y;pz=player.z;
    vx=velocity?.x??0;vz=velocity?.z??0;interval=Math.min(.1,dt);
    nearest2=Infinity;
    for(const m of batches)m.count=0;
    glow.material.uniforms.night.value=wash.material.uniforms.night.value=night;
    for(let left=dt;left>0;left-=1/30){
      const step=Math.min(left,1/30);
      now+=step;
      net.step(step,now);
    }
    for(const c of net.cars){
      const l=c.link, d=l.d, dx=fx[d],dz=fz[d];
      if(l.turn){
        const a=c.p/6,s=Math.sin(a),b=Math.cos(a);
        draw(c,l.x+6*(dx*s-dz*(1-b)),l.z+6*(dz*s+dx*(1-b)),dx*b-dz*s,dz*b+dx*s);
      }else draw(c,wrap(l.x+c.p*dx),wrap(l.z+c.p*dz),dx,dz);
    }
    for(const c of flyers){
      c.p=wrap(c.p+dt*c.v);
      const dx=fx[c.d],dz=fz[c.d];
      draw(c,c.p*dx-c.offset*dz,c.p*dz+c.offset*dx,dx,dz);
    }
    for(const m of batches)if(m.count){
      for(const attr of [m.instanceMatrix,m.instanceColor]){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,m.count*attr.itemSize);attr.needsUpdate=true;
      }
    }
    return Math.sqrt(nearest2);
  }
  return {count,update,green:net.green};
}
