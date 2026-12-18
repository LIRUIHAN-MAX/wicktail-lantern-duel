'use strict';

// The market's instruments are entirely synthesized. Nothing is streamed or recorded.
const audio = { on: true, ctx: null, bus: null, paper: null };

function wakeInstruments() {
  if (!audio.on || !window.AudioContext) return;
  try {
    if (!audio.ctx) {
      const ctx = new AudioContext();
      audio.ctx = ctx;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16;
      compressor.ratio.value = 3;
      compressor.connect(ctx.destination);
      const bus = ctx.createGain();
      bus.connect(compressor);
      bus.gain.value = .58;
      audio.bus = bus;
      const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * .24), ctx.sampleRate);
      const data = noise.getChannelData(0);
      const random = dealRandom(9537);
      for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
      audio.paper = noise;
    }
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(()=>{});
  } catch { audio.on = false; }
}

function muteMarket(muted) {
  audio.on = !muted;
  wakeInstruments();
  if (audio.bus) audio.bus.gain.setTargetAtTime(audio.on ? .58 : 0, audio.ctx.currentTime, .016);
  if (audio.on) chime(880, 0, .32);
}

function strike(freq, delay, duration, gain, shape='sine', bend=1) {
  if (!audio.on || !audio.bus) return;
  const ctx = audio.ctx, now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(freq * bend, now + duration * .6);
  env.gain.setValueAtTime(.0001, now);
  env.gain.exponentialRampToValueAtTime(gain, now + .009);
  env.gain.exponentialRampToValueAtTime(.0001, now + duration);
  osc.connect(env).connect(audio.bus);
  osc.start(now);
  osc.stop(now + duration + .015);
}

function chime(freq, delay=0, duration=.8) {
  strike(freq,delay,duration,.138);
  strike(freq*2.011,delay,duration*.57,.036);
  strike(freq*3.98,delay,duration*.27,.024);
}

function slidePaper(delay=0, strength=1) {
  if (!audio.on || !audio.bus) return;
  const ctx = audio.ctx, start = ctx.currentTime + delay;
  const paper = ctx.createBufferSource();
  paper.buffer = audio.paper;
  const filter = ctx.createBiquadFilter();
  filter.type='bandpass';
  filter.frequency.setValueAtTime(3400,start);
  filter.frequency.exponentialRampToValueAtTime(670,start+.13);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0,start);
  env.gain.linearRampToValueAtTime(.145*strength,start+.027);
  env.gain.exponentialRampToValueAtTime(.0001,start+.14);
  paper.connect(filter).connect(env).connect(audio.bus);
  paper.start(start);
  strike(155,start-ctx.currentTime+.073,.09,.075*strength,'triangle',.55);
}

function soundCue(cue) {
  if (!audio.on || !audio.ctx) return;
  switch (cue) {
    case 'deal':
      for (let i=0;i<5;++i) slidePaper(i*.072,.67);
      chime(587.33,.37,.47);
      break;
    case 'choose': slidePaper(0,.52); strike(523.25,0,.085,.075,'triangle',.93); break;
    case 'link': chime(659.25,0,.34); chime(987.77,.085,.44); break;
    case 'throw': slidePaper(); strike(183,.115,.28,.15,'triangle',.58); break;
    case 'light': [587.33,739.99,880].forEach((f,i)=>chime(f,i*.089,.91)); break;
    case 'miss': strike(329.63,0,.58,.12,'triangle'); chime(246.94,.112,.53); break;
    case 'victory':
      [293.66,440,587.33,659.25,880,739.99,1174.66].forEach((f,i)=>chime(f,[0,.12,.24,.34,.48,.69,.82][i],i===6?2:1));
      strike(146.83,0,1.95,.135,'triangle'); strike(220,.45,1.33,.07); break;
    case 'defeat':
      [587.33,493.88,329.63,293.66].forEach((f,i)=>chime(f,i*.27,1.48));
      strike(164.81,.24,2,.084,'triangle'); break;
    default: strike(415.3,0,.15,.075,'triangle',.98);
  }
}
