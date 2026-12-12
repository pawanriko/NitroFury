import * as T from 'three';
import {createRenderer,captureParams} from './core/engine.js';
import {bindInput} from './core/input.js';
import * as track from './track/circuit.js';
import {addRoad,addSky} from './track/environment.js';
import {addScenery} from './track/scenery.js';
import {createCar,paints} from './car/chassis.js';
import {createRace,stepRace,resetCar} from './game/race.js';
import {updateCamera} from './camera/cameras.js';
import {updateHud,debug,results} from './hud/hud.js';
import {createSparks} from './fx/particles.js';
import {createAudio} from './audio/engine-audio.js';

const $=id=>document.getElementById(id);
const options=captureParams();
let renderer;
try {renderer=createRenderer(options.quality);}
catch {$('webgl-error').hidden=false;}
if(renderer) run();

function run() {
  const audio=createAudio();
  addEventListener('keydown',audio.unlock);
  addEventListener('pointerdown',audio.unlock);
  $('volume').value=55;
  const mute=()=>$('sound').classList.toggle('muted');
  $('sound').onclick=mute;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.07,1200);
  const sky=addSky(scene,options.seed);
  addRoad(scene);
  addScenery(scene,options.quality);
  const sparks=createSparks(scene);
  const models=Array.from({length:20},(_,i)=>{
    const m=createCar(i);
    scene.add(m);
    return m;
  });
  let race, mode=options.shot, view, last=0,accumulator=0,snap=true,hold=0;
  const dt=1/120;
  function panel(name) {
    view=name;
    $('overlay').hidden=!name;
    $('race').hidden=!!name;
    for(const el of document.querySelectorAll('#home,article')) el.hidden=el.id!==name;
    document.activeElement.blur();
    $('length').textContent=`${$('laps').value} LAPS`;
    snap=true;
  }
  function load(config) {
    race=createRace({...config,seed:options.seed});
    for(const c of race.cars) c.color=paints[c.id%10];
    hold=accumulator=0;
    snap=true;
  }
  function home() {
    load({auto:true,count:1,at:track.trackLength-120});
    panel('home');
  }
  function start() {
    load({laps:+$('laps').value,pace:+$('pace').value,position:+$('position').value,
      compound:$('compound').value,next:$('next').value});
    mode=$('camera').value;
    input.shift=0;input.drs=false;
    panel(null);
  }
  function back() {
    if(view==='pause') panel(null);
    else if(view==='results') home();
    else if(view!=='home') panel(race.auto?'home':'pause');
  }
  for(const el of document.querySelectorAll('[data-view]')) el.onclick=()=>panel(el.dataset.view);
  for(const el of document.querySelectorAll('[data-back]')) el.onclick=back;
  $('start').onclick=$('again').onclick=$('restart').onclick=start;
  $('resume').onclick=back;
  $('quit').onclick=$('exit').onclick=home;
  const input=bindInput(code=>{
    if(code==='KeyM') mute();
    if(code==='KeyP'||code==='Escape') {if(view) back();else panel('pause');return;}
    if(view==='home' && (code==='Enter'||code==='KeyW'||code==='ArrowUp')) start();
    if(view) return;
    if(code==='KeyC') {
      mode=mode==='chase'?'cockpit':mode==='cockpit'?'tvpod':'chase';
      snap=true;
    }
    if(code==='KeyB'&&!race.player.pitting) race.player.request=!race.player.request;
  });
  if(location.search.includes('shot=')) {
    load(options.shot==='grid' ? {} : {count:1,at:options.at});
    panel(null);
  } else home();
  function resize() {
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if(document.hidden&&!view) panel('pause');
  });
  document.querySelector('main').hidden=false;
  function frame(now) {
    const elapsed=last?(now-last)/1000:0;
    last=now;
    const car=race.player;
    const startTime=performance.now();
    if(!options.paused && (!view || race.auto)) accumulator+=Math.min(.1,elapsed);
    while(accumulator>=dt) {
      if(input.reset && !view && race.state==='RACING') {
        if(hold<.5 && hold+dt>=.5) {resetCar(car);snap=true;}
        hold+=dt;
      } else hold=0;
      stepRace(race,input,dt);
      accumulator-=dt;
    }
    if(race.state==='FINISHED'&&!view) {results(race);panel('results');}
    const simMs=performance.now()-startTime;
    audio.update(race,input,view||$('sound').classList.contains('muted')?0:+$('volume').value/100);
    for(let i=0;i<models.length;i++) {
      const c=race.cars[i], model=models[i];
      model.visible=!!c && c.pos.distanceToSquared(car.pos)<360*360;
      if(model.visible) model.sync(c,(track.getCentreY(c.s+2)-track.getCentreY(c.s-2))/4);
    }
    updateCamera(camera,car,race.auto?'menu':input.lookBack?'rear':mode,snap?0:elapsed);
    snap=false;
    sky.position.copy(camera.position);
    sky.position.y+=191;
    sparks(car,view?0:elapsed);
    renderer.render(scene,camera);
    if(!view) updateHud(race,elapsed);
    debug(elapsed,simMs,renderer.info.render);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
