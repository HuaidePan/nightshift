import * as T from 'three';

// NX-07. All positions are in local metres, nose toward -Z.
// Bake the mirrored coachwork, optics and trim into a handful of draw calls.
export function createVehicle() {
  const group = new T.Group();
  group.name = 'NX-07';
  const batch = () => ({pos:[], rgb:[]});
  const body = batch(), lamp = batch(), tail = batch(), lens = batch();
  const tint = new T.Color();
  const graphite = 0x202439, black = 0x090c1b, gun = 0x49506b, edge = 0x8793bb;
  const silver = 0xe9f3ff, white = 0xffffff, pearl = 0xc9d3ec, shade = 0x8c9bbd;
  const pink = 0xff0b43, ice = 0x2fefff;
  let side = 1;
  function face(dst, col, ...p) {
    for (let i = 2; i < p.length; i++) {
      for (const j of [0,i-1,i]) {
        const [x,y,z] = p[j];
        dst.pos.push(side*x,y,z);
        tint.set(Array.isArray(col) ? col[j] : col);
        dst.rgb.push(tint.r,tint.g,tint.b);
      }
    }
  }
  function bridge(dst, cols, a,b, close = false) {
    for(let i=0;i<a.length - (close ? 0 : 1);i++){
      const j=(i+1)%a.length;
      face(dst,Array.isArray(cols)?cols[i]:cols,a[i],b[i],b[j],a[j]);
    }
  }
  // Extrude narrow details along any 3D direction.
  function rail(dst, col, a,b, width=.024, height=width) {
    const dir = new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).normalize();
    const u = new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.97?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize();
    const v = new T.Vector3().crossVectors(u,dir).multiplyScalar(height*.5);
    u.multiplyScalar(width*.5);
    function ring(p) {
      return [[1,1],[1,-1],[-1,-1],[-1,1]].map(([j,k])=>new T.Vector3(...p).addScaledVector(u,j).addScaledVector(v,k).toArray());
    }
    const r = ring(a), s = ring(b);
    bridge(dst,col,r,s,true);
    face(dst,col,...r); face(dst,col,...s);
  }
  const poly = (dst, col, z, ...pairs)=>face(dst,col,...pairs.map(([x,y])=>[x,y,z]));

  // Sections from the front splitter to the trailing edge of the deck.
  // z, half-beam, bonnet height, fender crest, shoulder, sill
  const hull = [
    [-3.48,1.41,-.12,-.12,-.20,-.48],
    [-3.28,1.77,-.057,-.012,-.148,-.55],
    [-2.66,2.00,.081,.180,-.06,-.59],
    [-2.08,2.03,.166,.243,-.035,-.62],
    [-1.34,1.96,.216,.242,-.052,-.61],
    [ .13,1.865,.210,.211,-.060,-.61],
    [1.11,2.02,.214,.318,-.028,-.65],
    [1.95,2.17,.222,.392,.039,-.69],
    [2.58,2.20,.235,.409,.061,-.715],
    [3.18,2.07,.282,.388,.114,-.68],
    [3.32,1.965,.32,.36,.151,-.613],
  ];
  const section=([z,w,a,b,c,d])=>[
    [0,a,z],[w*.546,a,z],[w*.656,a+.021,z],[w*.826,b,z],[w*.951,b-.059,z],
    [w,c,z],[w*.973,c-.16,z],[w*.91,d+.105,z],[w*.875,d,z],[0,d,z]
  ];
  // Widely separated A pillars and a shallow fastback.
  const cabin = [
    [-2.12,1.18,.213,.12],
    [-1.54,1.265,.538,.155],
    [-.65,1.277,.884,.162],
    [-.22,1.25,.939,.148],
    [ .48,1.265,.932,.14],
    [ .95,1.29,.805,.145],
    [1.61,1.36,.553,.17],
    [2.34,1.40,.331,.178],
    [2.76,1.41,.242,.19],
  ];
  const glass=([z,w,t,b])=>[
    [0,t,z],[w*.566,b+.983*(t-b),z],[w*.76,b+.906*(t-b),z],
    [w*.824,b+.813*(t-b),z],[w*.988,b+.19*(t-b),z],[w,b,z]
  ];
  for(side of [-1,1]){
    hull.slice(1).forEach((s,i)=>{
      const finish = i>4 ? [graphite,gun,silver,white,pearl,shade,graphite,gun,black] :
          [pearl,pearl,silver,white,pearl,shade,graphite,gun,black];
      bridge(body,finish,section(hull[i]),section(s));
      if (i>0 && i<9) {
        const a=section(hull[i]), b=section(s);
        rail(body,black,a[5],b[5],.031,.037);
        rail(body,gun,a[7],b[7],.038,.04);
      }
    });
    face(body,black,...section(hull[0]));
    face(body,graphite,...section(hull.at(-1)));
    cabin.slice(1).forEach((s,i)=>{
      const a=glass(cabin[i]), b=glass(s);
      const top=i===2||i===3 ? 0x1e2845 : i>3 ? 0x1a1632 : 0x232a4d;
      bridge(body,[top,top,0x333455,0x111833,black],a,b);
      rail(body,i===0?gun:silver,a[3],b[3],.071,.045);
      rail(body,gun,a[4],b[4],.037);
      if(i===3||i===4||i===5) rail(body,pearl,a[2],b[2],.055,.032);
      if(i===3) rail(body,black,b[3],b[4],.073,.052);
    });
    // Shoulder panels wrapping around the engine bay.
    const buttresses=[
      [[.994,.761,.94],[1.117,.734,.96],[1.471,.307,1.02],[1.342,.238,1.01]],
      [[1.042,.52,1.68],[1.188,.549,1.72],[1.581,.385,1.76],[1.369,.242,1.7]],
      [[1.12,.356,2.42],[1.26,.412,2.45],[1.66,.421,2.47],[1.46,.27,2.43]],
      [[1.089,.323,3.13],[1.232,.357,3.14],[1.54,.396,3.14],[1.494,.309,3.12]]
    ];
    for(let i=0;i<3;i++){
      const a=buttresses[i], b=buttresses[i+1];
      bridge(body,[shade,silver,pearl,graphite],a,b,true);
      rail(body,black,a[1],b[1],.023,.014);
    }
    face(body,gun,...buttresses[3]);
    // Blade intakes and dark undercut above the running boards.
    const sideDuct=[
      [[1.977,-.139,-1.50],[1.832,-.47,-1.48],[1.815,-.49,-1.49],[1.854,-.135,-1.47]],
      [[1.968,.008,.63],[1.874,-.414,.88],[1.801,-.45,.89],[1.862,.02,.63]],
      [[2.186,.173,1.92],[2.056,-.37,1.86],[1.97,-.4,1.81],[2.041,.194,1.91]]
    ];
    for(let i=0;i<2;i++){
      bridge(body,[i?black:gun,graphite,black,pearl],sideDuct[i],sideDuct[i+1],true);
      rail(lamp,ice,sideDuct[i][0],sideDuct[i+1][0],.018,.019);
    }
    for(let j=0;j<4;j++){
      const z=1.26+.155*j,x=2.084+.025*j;
      rail(body,shade,[x,.052+j*.016,z],[x-.081,-.352,z+.15],.058,.04);
    }
    rail(body,graphite,[1.931,-.512,-2.61],[2.043,-.555,2.70],.19,.113);
    rail(body,gun,[1.93,-.555,2.422],[1.827,-.542,3.278],.197,.135);
    rail(body,silver,[1.99,-.471,-2.24],[2.085,-.494,2.53],.081,.083);
    rail(lamp,ice,[1.983,-.568,-2.37],[2.099,-.613,2.40],.049,.021);
    // Front daytime running lights, marker lights and splitter.
    for(let i=0;i<3;i++){
      const x=1.25+i*.208;
      rail(body,black,[x,-.022,-3.243],[x+.115,.099,-2.851],.117,.048);
    }
    rail(body,black,[.635,-.095,-3.49],[1.441,-.095,-3.477],.112,.163);
    rail(body,black,[1.424,-.095,-3.477],[1.824,-.101,-3.251],.112,.163);
    rail(lamp,ice,[.664,-.095,-3.555],[1.446,-.095,-3.546],.035,.079);
    rail(lamp,ice,[1.437,-.095,-3.546],[1.835,-.103,-3.318],.035,.079);
    rail(lamp,0xe9ffff,[.735,-.069,-3.579],[1.445,-.069,-3.569],.025,.029);
    rail(lamp,0xe9ffff,[1.438,-.069,-3.569],[1.838,-.076,-3.341],.025,.029);
    rail(lamp,ice,[1.831,-.099,-3.321],[2.014,-.008,-2.65],.045,.052);
    for(let i=0;i<3;i++) rail(body,gun,[.31,-.216-.068*i,-3.487],[1.284,-.216-.068*i,-3.487],.033,.022);
    rail(lamp,0x086afb,[.22,-.397,-3.491],[1.226,-.397,-3.491],.022,.021);
    rail(body,gun,[.0,-.473,-3.515],[1.89,-.505,-3.35],.214,.093);
    rail(body,graphite,[1.843,-.508,-3.343],[2.004,-.557,-2.158],.144,.119);
    const seam=[[.41,-.117,-3.485],[.477,-.052,-3.28],[.681,.086,-2.66],[.875,.171,-2.08]];
    for(let j=0;j<3;j++) rail(body,black,seam[j],seam[j+1],.032,.017);
    rail(body,graphite,[.0,.182,-2.025],[.91,.175,-2.02],.047,.048);

    // Small raised, outward canted tail fins along both rear wheel arches.
    const blade = [[1.657,.377,1.413],[1.926,.891,3.069],[1.99,.898,3.335],[1.91,.296,3.168]];
    const inner = blade.map(([x,y,z],i)=>[x-(i===0||i===3?.102:.05),y-.006,z]);
    bridge(body,[silver,white,gun,shade],blade,inner,true);
    face(body,pearl,...blade); face(body,shade,...inner);
    rail(body,black,blade[0],blade[1],.028,.033);
    rail(tail,pink,[1.976,.854,3.329],[1.928,.488,3.225],.035,.041);
    // Canted gills on the rear fenders.
    for(let j=0;j<4;j++){
      const z=2.16+j*.185;
      rail(body,graphite,[1.418,.43,z],[1.719,.436,z+.124],.089,.025);
    }
    // Floating lip and the dark fascia behind the diffused LEDs.
    const lip=[
      [[0,.326,3.11],[0,.402,3.415],[0,.322,3.43],[0,.267,3.13]],
      [[1.126,.319,3.11],[1.104,.428,3.421],[1.103,.352,3.43],[1.12,.261,3.1]],
      [[1.748,.393,3.053],[1.775,.483,3.361],[1.788,.382,3.391],[1.744,.284,3.096]],
      [[2.06,.220,3.03],[2.014,.342,3.304],[2.009,.232,3.309],[2.052,.183,3.034]]
    ];
    for(let i=0;i<3;i++){
      bridge(body,[i===0?gun:pearl,i===0?graphite:silver,black,graphite],lip[i],lip[i+1],true);
      rail(body,i===0?edge:white,lip[i][1],lip[i+1][1],.027,.019);
    }
    face(body,shade,...lip[3]);
    poly(body,black,3.358,[0,.315],[1.838,.338],[2.064,.214],[1.928,-.115],[0,-.104]);
    poly(body,gun,3.365,[0,-.087],[1.879,-.103],[1.988,-.17],[1.865,-.318],[.41,-.315],[0,-.225]);
    // A continuous tail bar with bright shoulders, blade tips and dark breaks.
    poly(tail,0xb6043b,3.377,[0,.174],[1.817,.281],[1.997,.213],[1.87,-.051],[.803,-.038],[.636,.07],[0,.069]);
    poly(tail,pink,3.382,[0,.174],[1.796,.270],[1.937,.213],[1.863,.098],[0,.084]);
    poly(tail,0xff7082,3.387,[0,.161],[1.82,.240],[1.892,.206],[1.845,.177],[0,.120]);
    poly(tail,pink,3.387,[1.865,.185],[1.967,.212],[1.862,-.036],[.847,-.022],[.765,.036],[1.791,.037]);
    poly(body,black,3.39,[.679,.238],[.729,.241],[.894,-.049],[.841,-.048]);
    for(let j=0;j<3;j++){
      const x=1.28+j*.157;
      poly(tail,0xff486e,3.39,[x,.131],[x+.086,.139],[x+.034,.018],[x-.048,.018]);
    }
    rail(tail,pink,[1.961,.194,3.351],[2.198,.142,2.58],.047,.059);
    rail(body,shade,[.44,-.102,3.407],[1.992,-.121,3.386],.086,.042);
    // Deep perimeter chamfer of the jet nacelles.
    const nozzle=(w,h,z)=>[[.72,.99],[1,.27],[.832,-.81],[.539,-1],[-.766,-1],[-1,-.348],[-.907,.666],[-.617,1]]
      .map(([x,y])=>[1.285+x*w,-.422+y*h,z]);
    const rings=[nozzle(.789,.355,3.083),nozzle(.73,.324,3.369),nozzle(.654,.276,3.53),nozzle(.564,.223,3.535),nozzle(.526,.175,3.467),nozzle(.456,.126,3.454)];
    bridge(body,[shade,pearl,shade,graphite,gun,graphite,black,black],rings[0],rings[1],true);
    bridge(body,[pearl,shade,gun,shade,graphite,gun,gun,gun],rings[1],rings[2],true);
    bridge(body,[gun,shade,edge,shade,gun,gun,gun,gun],rings[2],rings[3],true);
    bridge(body,black,rings[3],rings[4],true);
    bridge(lamp,ice,rings[4],rings[5],true);
    face(lamp,0x1262bc,...rings[5]);
    const core=nozzle(.391,.074,3.46);
    face(lamp,0xc8ffff,...core);
    for(let j=0;j<6;j++){
      let x=.937+j*.142;
      rail(body,black,[x,-.31,3.471],[x-.046,-.531,3.471],.019,.017);
    }
    // Diffuser blades and bumper cheeks.
    for(let j=0;j<3;j++){
      let x=.093+j*.178;
      rail(body,gun,[x,-.544,3.439],[x+.08,-.748,3.187],.062,.067);
    }
    rail(body,graphite,[.0,-.502,3.363],[.695,-.588,3.344],.141,.067);
    rail(lamp,0x086afb,[.767,-.701,3.306],[1.738,-.729,3.293],.038,.029);
    rail(body,graphite,[2.128,.045,2.683],[2.06,-.41,3.253],.161,.172);
  }
  side=1;

  // Rear deck louvers lie just clear of the fastback.
  const slats=[[.642,.908,.946],[.875,.843,.98],[1.11,.763,1.013],[1.40,.66,1.033],[1.697,.546,1.046],[2.027,.446,1.068],[2.359,.357,1.082],[2.675,.316,1.093],[2.94,.322,1.1]];
  slats.forEach(([z,y,x],i)=>{
    const t = i>6?.03:.095;
    face(body,graphite,[-x,y,z-.102],[x,y,z-.102],[x,y+.057,z+.063],[-x,y+.057,z+.063]);
    face(body,black,[-x,y+.056,z+.063],[x,y+.056,z+.063],[x,y-t,z+.059],[-x,y-t,z+.059]);
    rail(body,gun,[-x,y+.054,z+.063],[x,y+.054,z+.063],.023,.022);
  });
  rail(tail,pink,[-.548,.954,.734],[.548,.954,.734],.042,.044);
  rail(body,graphite,[-.81,-.287,3.336],[.81,-.287,3.336],.144,.519);
  rail(body,black,[-.479,-.259,3.432],[.479,-.259,3.432],.112,.387);
  rail(lamp,0xceebff,[-.342,-.054,3.484],[.342,-.054,3.484],.012,.018);
  // Nose mark.
  poly(lamp,ice,-3.489,[-.133,-.186],[.133,-.186],[0,-.301]);
  poly(body,black,-3.49,[-.06,-.207],[.06,-.207],[0,-.254]);

  function bake(src, material, name) {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(src.pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(src.rgb,3));
    g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.name=name;group.add(mesh);return mesh;
  }
  const metal = new T.MeshPhongMaterial({vertexColors:true, side:T.DoubleSide, specular:0x555883,shininess:65});
  metal.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r = reflect(-normalize(vViewPosition), normal);
      vec3 wr = inverseTransformDirection(r,viewMatrix);
      float f = 1.0 - clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float sky = smoothstep(-0.12,0.36,wr.y);
      vec3 skyColor = mix(vec3(0.30,0.04,0.16),vec3(0.035,0.19,0.46),0.5+0.5*wr.x);
      vec3 horizon = skyColor*exp2(-20.*abs(wr.y-.17));
      outgoingLight += horizon*.9 + skyColor*(sky*.18+f*f*.85) + diffuseColor.rgb*.13;
      #include <opaque_fragment>
    `);
  };
  bake(body,metal,'Alloy');
  const brakeMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  bake(tail,brakeMat,'Brake lights');
  bake(lamp,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),'Optics');
  const label = document.createElement('canvas'); label.width=512;label.height=184;
  const c=label.getContext('2d'); c.fillStyle='#0a1027';c.fillRect(0,0,512,184);
  c.strokeStyle='#9db5d4';c.lineWidth=5;c.strokeRect(4,4,504,176);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f0feff';c.font='bold 144px monospace'; c.fillText('NX-07',256,101,425);
  const tex=new T.CanvasTexture(label);tex.colorSpace=T.SRGBColorSpace;
  const plate=new T.Mesh(new T.PlaneGeometry(.83,.298),new T.MeshBasicMaterial({map:tex}));
  plate.name='Registration'; plate.position.set(0,-.26,3.491);group.add(plate);

  const uniforms={power:{value:0},clock:{value:0},brake:{value:0},steer:{value:0}};
  // Rectangular additive glow patches, batched and depth-tested.
  const uv=[],kind=[];
  function flare(x,y,z,w,h,col,k) {
    face(lens,col,[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]);
    uv.push(-1,-1, 1,-1, 1,1, -1,-1, 1,1, -1,1);
    for(let i=0;i<6;i++)kind.push(k);
  }
  for(side of [-1,1]){
    flare(1.253,.14,3.56,1.291,.437,0xff1038,0);
    flare(1.341,.14,3.577,1.72,.081,0xff1841,0);
    flare(1.286,-.42,3.59,1.26,.624,0x0199ff,1);
    flare(1.28,-.417,3.587,1.542,.085,0x24faff,1);
  }
  side=1;
  flare(0,.127,3.553,1.19,.234,0xff1843,0);
  const additive={uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,side:T.DoubleSide,forceSinglePass:true};
  const glow=bake(lens,new T.ShaderMaterial({...additive,
    vertexShader:`attribute float kind; varying vec2 q; varying vec3 tint; varying float k;
      void main(){q=uv;tint=color;k=kind;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q; varying vec3 tint; varying float k; uniform float brake;uniform float power;
      void main(){
        float falloff=pow(max(0.,1.-dot(q,q)),3.);
        gl_FragColor=vec4(tint*falloff*mix(.61+brake*.85,.52+power*.53,k),1.);
      }`
  }),'Light spill');
  glow.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  glow.geometry.setAttribute('kind',new T.Float32BufferAttribute(kind,1));

  // The exhaust changes length and colour continuously from idle to overdrive.
  const p=[],attrs=[];
  for(side of [-1,1]){
    for(let j=0;j<12;j++){
      for(const [i,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
        const a=(i+j)*Math.PI/6;
        p.push(1.285*side+Math.cos(a)*.42*(1-.82*v),-.416+Math.sin(a)*.125*(1-.84*v),3.537+v);
        attrs.push((i+j)/12,v);
      }
    }
  }
  const jets=new T.BufferGeometry();
  jets.setAttribute('position',new T.Float32BufferAttribute(p,3));
  jets.setAttribute('uv',new T.Float32BufferAttribute(attrs,2));
  const exhaust=new T.Mesh(jets,new T.ShaderMaterial({...additive,vertexColors:false,
    vertexShader:`varying vec2 q;uniform float clock;uniform float power;uniform float steer;
    void main(){
      q=uv;vec3 p=position;
      float sideJet=sign(p.x);
      float len=power*(2.45+.15*sin(clock*49.+sideJet))+power*power*1.88;
      p.z+=q.y*(-.91+len*(1.-sideJet*steer*.16));
      p.x+=q.y*len*steer*.12;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec2 q; uniform float power;uniform float clock;
    void main(){
      float k=pow(1.-q.y,1.8)*(.55+.22*sin(37.699*q.x+q.y*2.)+.095*sin(clock*29.-q.y*24.));
      vec3 tint=mix(vec3(.45,1.,1.),vec3(.005,.32,1.),smoothstep(0.,.53,q.y));
      gl_FragColor=vec4(tint*k*(.22+.83*power),1.);
    }`
  }));
  exhaust.name='Ion jets';exhaust.frustumCulled=false;group.add(exhaust);
  function update(timeSeconds,signedSpeedFraction=0,boostFraction=0,turnSigned=0,brakeBool=false) {
    uniforms.clock.value=timeSeconds;
    uniforms.power.value=Math.min(1,Math.abs(signedSpeedFraction)*.27+boostFraction*.83);
    uniforms.brake.value=brakeBool?1:0;
    uniforms.steer.value=Math.max(-1,Math.min(1,turnSigned));
    brakeMat.color.setScalar(brakeBool?2.35:1.1);
  }
  update(0);
  return {group,update};
}
