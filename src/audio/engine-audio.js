import {createRng} from '../core/rng.js';
import {trackLength} from '../track/circuit.js';

// A single graph lives across restarts. Only a keyboard or pointer gesture boots it.
export function createAudio() {
  let ctx, master, engine, sub, filter, motor, wind, slide, crowd, impact, rival, rivalGain;
  let previousLight=0, hit=false,lastPass;
  function connect(node,parent) {
    node.connect(parent);
    return node;
  }
  function gain(parent) {
    const g=connect(ctx.createGain(),parent);
    g.gain.value=0;
    return g;
  }
  function oscillator(type,parent) {
    const osc=connect(ctx.createOscillator(),parent);
    osc.type=type;
    osc.start();
    return osc;
  }
  function unlock() {
    if(!window.AudioContext) return;
    if(ctx) {
      if(ctx.state==='suspended') ctx.resume();
      return;
    }
    ctx=new AudioContext();
    master=gain(ctx.destination);
    motor=gain(master);
    filter=connect(ctx.createBiquadFilter(),motor);
    filter.type='lowpass';
    const drive=connect(ctx.createWaveShaper(),filter);
    drive.curve=Float32Array.from({length:256},(_,i)=>Math.tanh(2*(i/127.5-1)));
    engine=oscillator('sawtooth',drive);
    const lower=gain(drive);
    lower.gain.value=.32;
    sub=oscillator('square',lower);
    rivalGain=gain(master);
    rival=oscillator('triangle',rivalGain);
    const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const samples=buffer.getChannelData(0), rng=createRng(909);
    for(let i=0;i<samples.length;i++) samples[i]=rng.range(-1,1);
    const source=ctx.createBufferSource();
    source.buffer=buffer;source.loop=true;source.start();
    function noise(type,freq) {
      const level=gain(master);
      const band=connect(ctx.createBiquadFilter(),level);
      band.type=type;band.frequency.value=freq;
      source.connect(band);
      return level;
    }
    wind=noise('lowpass',570);
    slide=noise('bandpass',2350);
    crowd=noise('bandpass',1150);
    impact=noise('lowpass',900);
  }
  function update(race,input,volume) {
    if(!ctx) return;
    const t=ctx.currentTime;
    master.gain.setTargetAtTime(volume,t,.022);
    // Keep light/impact state current while muted; the zero master gain silences output.
    const p=race.player;
    const load=input.throttle && !input.brake;
    const speed=Math.abs(p.speed);
    const hz=p.rpm/60*3;
    engine.frequency.setTargetAtTime(hz,t,.03);
    sub.frequency.setTargetAtTime(hz*.5,t,.03);
    motor.gain.setTargetAtTime(load?.22:.102,t,.055);
    filter.frequency.setTargetAtTime(load?3400:640,t,.065);
    wind.gain.setTargetAtTime(.000028*speed*speed,t,.14);
    if(race.whoosh!==lastPass && race.whoosh) wind.gain.setValueAtTime(.82,t);
    lastPass=race.whoosh;
    slide.gain.setTargetAtTime(Math.min(1,p.slip)*Math.min(.27,speed*.012),t,.048);
    crowd.gain.setTargetAtTime(.12*Math.max(0,1-Math.min(p.s,trackLength-p.s)/230),t,.18);
    let nearest=45,other=0;
    for(const c of race.cars) if(c!==p) {
      const distance=p.pos.distanceTo(c.pos);
      if(distance<nearest) {nearest=distance;other=c.rpm;}
    }
    rival.frequency.setTargetAtTime(other/23,t,.09);
    rivalGain.gain.setTargetAtTime(.089*(1-nearest/45),t,.06);
    if(p.impact>0&&!hit) {
      impact.gain.setValueAtTime(.83,t);
      impact.gain.setTargetAtTime(0,t,.083);
    }
    hit=p.impact>0;
    const light=race.state==='LIGHTS' ? Math.min(5,Math.floor(race.countdown)) : 0;
    if(light!==previousLight && (light || previousLight===5)) {
      const level=gain(master), beep=oscillator('sine',level);
      beep.frequency.value=light ? 440 : 880;
      level.gain.setValueAtTime(.4,t);
      level.gain.exponentialRampToValueAtTime(.001,t+(light?.32:.75));
      beep.stop(t+.8);
      beep.onended=()=>{beep.disconnect();level.disconnect();};
    }
    previousLight=light;
  }
  return {unlock,update};
}
