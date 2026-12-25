// Nightshift · Afterimage. An original 64-bar score in F# minor.
// Everything (including the percussion and ambience) is synthesized locally.
const beat = 60 / 106, step = beat / 4;
const chords = {
  f: [30, 54, 57, 61, 68], d: [38, 54, 57, 61, 64], a: [33, 52, 57, 61, 71],
  e: [40, 52, 56, 59, 66], b: [35, 54, 57, 62, 66], c: [37, 52, 56, 59, 64]
};
const score = [
  'fdaefdae', 'fdaefdae', 'fdaefdbc', 'dbfeadbc',
  'fdaefdae', 'fdaefdbc', 'dbfeadbc', 'fdaefdae'
];
// Notes are [sixteenth, MIDI pitch, length]. Leave space for the echo to answer.
const themes = [
  [[2,73,4],[8,69,2],[11,68,2],[14,64,3]],
  [[4,66,5],[10,69,2],[13,73,2]],
  [[0,76,6],[8,73,2],[11,71,2],[14,69,4]],
  [[5,68,4],[11,66,2],[14,64,1]],
  [[2,73,3],[6,76,2],[9,78,5]],
  [[1,76,2],[4,73,5],[12,69,2]],
  [[0,71,4],[6,73,3],[10,69,2],[14,66,3]],
  [[4,68,5],[12,64,1],[14,68,1]]
];
const hz = n => 440 * 2 ** ((n - 69) / 12);
const unit = n => Math.max(0, Math.min(1, n || 0));

export function createAudio() {
  let ctx, master, fx, band, echo, noise, motor, air, showers, drops, timbre;
  let mode = 'off', paused = false, timer, sleep, next = 0, index = 0;
  let lastUpdate = -1, lastBoost = 0, lastSpeed = 0;
  const lastCue = Object.create(null);
  const connect = (node, out) => { node.connect(out); return node; };
  function gain(out, level) {
    const g = connect(ctx.createGain(),out);
    g.gain.value = level;
    return g;
  }
  function pan(out, pos) {
    if (!pos || !ctx.createStereoPanner) return out;
    const p = connect(ctx.createStereoPanner(),out);
    p.pan.value = pos;
    return p;
  }
  function filter(out, type, freq, q = 0.7) {
    const f = connect(ctx.createBiquadFilter(),out);
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }
  function osc(out, wave, freq) {
    const o = connect(ctx.createOscillator(),out);
    if (typeof wave === 'string') o.type = wave;
    else o.setPeriodicWave(wave);
    o.frequency.value = freq;
    return o;
  }
  // A soft attack and an exponential tail keep short notes click-free.
  function env(out, at, peak, attack, hold, release) {
    const v = gain(out,0);
    const a = v.gain;
    a.setValueAtTime(0,at);
    a.linearRampToValueAtTime(peak, at + attack);
    if (hold) a.linearRampToValueAtTime(peak * 0.78, at + attack + hold);
    a.exponentialRampToValueAtTime(0.00005, at + attack + hold + release);
    return v;
  }
  function note(out, at, wave, freq, peak, attack, hold, release, from = freq, slide = 0.06) {
    const o = osc(env(out,at,peak,attack,hold,release),wave,freq);
    if (from !== freq) {
      o.frequency.setValueAtTime(from, at);
      o.frequency.exponentialRampToValueAtTime(freq, at + slide);
    }
    o.start(at);
    o.stop(at + attack + hold + release + 0.002);
  }
  function hiss(out, at, level, freq, duration, type = 'bandpass', attack = 0.002) {
    const source = connect(ctx.createBufferSource(), filter(env(out,at,level,attack,0,duration),type,freq));
    source.buffer = noise;
    source.start(at, Math.random() * (noise.duration - duration - attack - 0.1),duration + attack);
  }
  function continuous(out, freq, wave, pos, type = 'lowpass') {
    const level = gain(pan(out,pos),0);
    const source = wave ? osc(level,wave,freq) : connect(ctx.createBufferSource(),filter(level,type,freq));
    if (!wave) {
      source.buffer = noise;
      source.loop = true;
      source.start(0, Math.random() * noise.duration);
    } else source.start();
    return {amp:level.gain, pitch:wave ? source.frequency : null};
  }
  // Separate stereo impacts on the canopy from the broad wash of distant rain.
  // Precompute these once to avoid dispatching hundreds of short-lived nodes.
  function canopy() {
    const level = gain(fx,0);
    const source = connect(ctx.createBufferSource(),filter(level,'lowpass',6100));
    const rate = ctx.sampleRate;
    const buffer = ctx.createBuffer(2,Math.round(6.61 * rate),rate);
    for (let channel=0;channel<2;channel++) {
      const out = buffer.getChannelData(channel);
      for (let i=0;i<295;i++) {
        const onset = Math.floor(Math.random()*out.length);
        const f = (550 + 3200*Math.random()) * 2*Math.PI/rate;
        const impact = 0.06 + 0.65*Math.random()**4;
        const decay = Math.exp(-1/(rate*(0.0011+0.0039*Math.random())));
        let level = impact;
        for (let n=0;level>0.0001;n++) {
          const sound = 0.47*Math.sin(f*n)+Math.random()-0.5;
          out[(onset+n)%out.length] += sound*level;
          level *= decay;
        }
      }
    }
    source.buffer = buffer;
    source.loop = true;
    source.start();
    return level.gain;
  }
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const comp = connect(ctx.createDynamicsCompressor(),ctx.destination);
    comp.threshold.value = -10;
    comp.ratio.value = 5;
    comp.knee.value = 8;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    master = gain(comp,0);
    fx = gain(master,1);
    band = gain(master,0);
    // The echo returns to the music bus so effects-only mode remains clean.
    echo = gain(band,1);
    for (const side of [-1,1]) {
      const delay = ctx.createDelay(1);
      delay.delayTime.value = beat * (side < 0 ? 0.75 : 1.25);
      const damped = filter(pan(band,side * 0.7),'lowpass',2950);
      delay.connect(damped);
      damped.connect(gain(delay,0.21));
      echo.connect(gain(delay,0.21));
    }
    noise = ctx.createBuffer(1,Math.floor(4.47 * ctx.sampleRate),ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i=0;i<samples.length;i++) samples[i] = Math.random() * 2 - 1;
    const wave = (...harmonics) => ctx.createPeriodicWave(new Float32Array(harmonics.length + 1), new Float32Array([0,...harmonics]));
    timbre = {
      bass:wave(1,0.45,0.32,0.20,0.15,0.08,0.09,0.05,0.04,0.03),
      pad:wave(1,0.58,0.31,0.24,0.14,0.08,0.05),
      lead:wave(1,0.39,0.2,0.10,0.08,0.03),
      motor:wave(1,0.27,0.19,0.1,0.18,0.04,0,0.03)
    };
    motor = [continuous(fx,46,timbre.motor,-0.32),continuous(fx,47,timbre.motor,0.32),continuous(fx,210,'sine',0)];
    air = [-1,1].map(side => {
      const wind = filter(fx,'lowpass',150);
      return {pitch:wind.frequency,amp:continuous(wind,1500,null,side * 0.8).amp};
    });
    showers = [-1,1].map(side => continuous(filter(fx,'highpass',1050),6700,null,side * 0.85));
    drops = canopy();
  }

  function musicTick(i,t) {
    const bar = (i >> 4) % 64, n = i % 16;
    const part = bar >> 3, phrase = bar % 8;
    const [root,...voicing] = chords[score[part][phrase]];
    const quiet = part === 3 || part === 6;
    const full = part === 4 || part === 5 || part === 7;
    const fill = phrase === 7 && n >= 12;
    if (n === 0) {
      for (const side of [-1,1]) {
        const pad = pan(band,side * 0.78);
        for (const pitch of voicing) {
          note(pad,t,timbre.pad,hz(pitch + side * 0.055),quiet ? 0.034 : 0.027,0.24,beat * 3.38,1.42);
        }
      }
      if (!phrase) hiss(band,t,0.052,5600,2.4,'highpass');
    }
    if (!fill && (quiet ? n === 0 || n === 10 : n % 4 === 0)) {
      note(band,t,'sine',49,0.34,0.002,0,0.47,158,0.052);
      hiss(band,t,0.13,1900,0.04);
    }
    if ((quiet ? n === 8 : n % 8 === 4) || (fill && n === 15)) {
      const level = n === 15 ? 0.52 : 1;
      note(band,t,'sine',163,0.113 * level,0.002,0,0.23,232,0.046);
      hiss(echo,t,0.23 * level,2150,0.41);
      hiss(band,t + 0.012,0.115 * level,4000,0.24,'highpass');
    }
    if (!quiet && (n % 2 === 0 || (full && n % 8 === 7))) {
      const open = n % 4 === 2;
      hiss(pan(band,open ? 0.36 : -0.39),t + (n%2)*0.013,open ? 0.054 : 0.029,7500,open ? 0.18 : 0.065,'highpass');
    }
    if (quiet ? n === 0 || n === 10 : n % 2 === 0 || (full && n === 11)) {
      const pitch = root + (n === 14 ? (phrase%2 ? 7 : 12) : n === 6 && full ? 12 : 0);
      note(band,t,timbre.bass,hz(pitch),n % 4 ? 0.155 : 0.114,0.012,quiet ? 0.62 : 0.115,0.18);
    }
    if ((part !== 0 || phrase >= 4) && (full ? n % 2 === 0 : n%4 === 2)) {
      const pitch = voicing[[0,2,1,3,2,0,1,2][n >> 1]] + 12;
      note(pan(echo,n%4 ? -0.5 : 0.5),t + 0.012,timbre.lead,hz(pitch),0.048,0.011,0,0.43);
    }
    if (part && !quiet) {
      const line = themes[part === 2 || part === 5 ? (phrase + 4)%8 : phrase];
      for (const [at,pitch,length] of line) if (n === at) {
        const f = hz(pitch);
        note(echo,t,timbre.lead,f,0.073,0.03,length*step*0.74,0.54,f*0.96);
        note(pan(echo,0.42),t+0.013,'triangle',f*1.005,0.036,0.044,length*step*0.74,0.51);
      }
    }
    if (phrase === 7 && n === 8) hiss(pan(band,-0.4),t,0.065,4100,0.57,'bandpass',beat*2);
  }
  function schedule() {
    const now = ctx.currentTime;
    // Skip missed ticks after a tab stall instead of replaying a burst.
    if (next < now) {
      const skip = Math.ceil((now - next)/step);
      index += skip;
      next += skip*step;
    }
    while (next < now + 0.42) {
      musicTick(index++,next);
      next += step;
    }
  }
  function sync() {
    if (!ctx) return;
    const t = ctx.currentTime, active = mode !== 'off' && !paused;
    clearTimeout(sleep);
    clearInterval(timer);
    master.gain.setTargetAtTime(active ? 0.77 : 0,t,0.035);
    band.gain.setTargetAtTime(mode === 'music' ? 1 : 0,t,0.055);
    if (!active) {
      sleep = setTimeout(() => { if (paused || mode === 'off') ctx.suspend().catch(()=>{}); },210);
      return;
    }
    ctx.resume().catch(()=>{});
    if (mode === 'music') {
      if (next + beat < t) index = Math.ceil(index/16)*16;
      if (next < t + 0.02) next = t + 0.02;
      schedule();
      timer = setInterval(schedule,95);
    }
  }
  function setMode(value) {
    mode = value;
    if (!ctx && mode !== 'off') {
      if (!(window.AudioContext || window.webkitAudioContext)) return;
      init();
    }
    sync();
  }
  function update(speed,boost,rain,isPaused) {
    if (paused !== !!isPaused) { paused = !!isPaused; sync(); }
    if (!ctx || mode === 'off' || paused) return;
    const t = ctx.currentTime;
    if (t - lastUpdate < 1/34) return;
    speed = unit(speed); boost = unit(boost); rain = unit(rain);
    const throttle = unit((speed-lastSpeed) / Math.max(t-lastUpdate,0.03));
    const pitch = 43 + 117 * Math.pow(speed,0.77) + 15*throttle + 21*boost;
    if (boost > 0.2 && lastBoost <= 0.2) {
      hiss(fx,t,0.26,860,0.74,'bandpass',0.08);
      note(fx,t,'sine',196,0.084,0.036,0,0.58,49,0.43);
    }
    for (let i=0;i<2;i++) {
      motor[i].pitch.setTargetAtTime(pitch*(1+0.013*i),t,0.12);
      motor[i].amp.setTargetAtTime(0.024+0.016*speed+0.024*boost+0.012*throttle,t,0.09);
      air[i].pitch.setTargetAtTime(370 + 1340*speed + 1400*boost,t,0.13);
      air[i].amp.setTargetAtTime(0.073+0.15*speed+0.078*boost,t,0.14);
      showers[i].amp.setTargetAtTime(0.063*rain,t,0.35);
    }
    drops.setTargetAtTime((0.36-0.12*speed)*rain,t,0.24);
    motor[2].pitch.setTargetAtTime(180+pitch*2.05,t,0.18);
    motor[2].amp.setTargetAtTime(0.009*speed+0.011*boost,t,0.1);
    lastUpdate = t;
    lastSpeed = speed;
    lastBoost = boost;
  }
  function cue(name) {
    if (!ctx || paused || mode === 'off') return;
    const t = ctx.currentTime;
    if (t - lastCue[name] < (name === 'crash' ? 0.28 : 0.07)) return;
    lastCue[name] = t;
    if (name === 'crash') {
      hiss(fx,t,0.56,650,0.65);
      hiss(fx,t,0.114,3700,0.28);
      note(fx,t,'triangle',33,0.37,0.004,0,0.53,141,0.15);
    } else if (name === 'near') {
      const dir = Math.random() < 0.5 ? 1 : -1;
      hiss(pan(fx,-dir*0.84),t,0.29,1290,0.32,'bandpass',0.069);
      hiss(pan(fx,dir*0.84),t+0.084,0.32,690,0.55);
      note(fx,t,timbre.motor,119,0.071,0.094,0,0.47,325,0.28);
    } else {
      const chime = {
        click:[83], start:[54,61,66], gate:[73,80], finish:[66,69,73,76,78,85], pickup:[78,85,90]
      }[name];
      if (!chime) return;
      const click = name === 'click', win = name === 'finish';
      chime.forEach((pitch,i)=>{
        const start = t + i*(win ? 0.11 : 0.065);
        note(fx,start,click ? 'sine' : timbre.lead,hz(pitch),click ? 0.071 : 0.126,0.006,0,click ? 0.086 : win ? 1.15 : 0.62);
      });
    }
  }
  return {setMode,update,cue};
}
