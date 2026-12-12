import * as T from 'three';
import {createRenderer,captureParams} from './core/engine.js';
import {bindInput} from './core/input.js';
import * as track from './track/circuit.js';
import {addRoad,addSky} from './track/environment.js';
import {createCar,paints} from './car/chassis.js';
import {createRace,stepRace,resetCar} from './game/race.js';
import {updateCamera} from './camera/cameras.js';
import {updateHud} from './hud/hud.js';
import {makeMap} from './hud/map.js';
import {clock} from './game/timing.js';

const options=captureParams();
let renderer;
try {
  renderer=createRenderer(options.quality);
} catch {
  document.querySelector('#webgl-error').hidden=false;
}
if(renderer) run();

function run() {
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.1,1200);
  const sky=addSky(scene,options.seed);
  addRoad(scene);
  const race=createRace({auto:true,count:20});
  const models=race.cars.map(c=>{
    c.color=paints[c.id%10];
    const model=createCar(c.id);
    scene.add(model);
    return model;
  });
  const car=race.player;
  let mode=options.shot;
  const map=makeMap(document.querySelector('#map'));
  window.addEventListener('keydown',()=>race.auto=false);
  let last=0, accumulator=0, snap=true;
  const dt=1/120;
  const input=bindInput(()=>{
    mode=mode==='cockpit' ? 'chase' : 'cockpit';
    snap=true;
  },()=>{
    resetCar(car);
    snap=true;
  });
  function resize() {
    renderer.setSize(innerWidth,innerHeight,false);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{last=0;});
  document.querySelector('main').hidden=false;
  function frame(now) {
    const elapsed=last ? (now-last)/1000 : 0;
    last=now;
    const start=performance.now();
    if(!options.paused) accumulator+=Math.min(.1,elapsed);
    while(accumulator>=dt) {
      stepRace(race,input,dt);
      accumulator-=dt;
    }
    const simMs=performance.now()-start;
    for(const c of race.cars) {
      const model=models[c.id];
      model.visible=c.pos.distanceToSquared(car.pos)<360*360;
      if(model.visible) model.sync(c,(track.getCentreY(c.s+2)-track.getCentreY(c.s-2))/4);
    }
    updateCamera(camera,car,mode,snap ? 0 : elapsed);
    snap=false;
    sky.position.copy(camera.position);
    sky.position.y+=191;
    renderer.render(scene,camera);
    map(race.cars,car);
    document.querySelector('small').textContent=`P${car.rank} LAP ${car.lap}   ${clock(race.time-car.lapStart)}`;
    updateHud(car.speed,elapsed,simMs,renderer.info.render);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
