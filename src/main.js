import * as T from 'three';
import {createRenderer,captureParams} from './core/engine.js';
import {bindInput} from './core/input.js';
import * as track from './track/circuit.js';
import {addRoad,addSky} from './track/environment.js';
import {createCar} from './car/chassis.js';
import {spawn,stepVehicle} from './physics/vehicle.js';
import {updateCamera} from './camera/cameras.js';
import {updateHud} from './hud/hud.js';
import {makeMap} from './hud/map.js';
import {initTiming,advance,clock} from './game/timing.js';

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
  const model=createCar();
  scene.add(model);
  let car=spawn(track,options.at), mode=options.shot;
  const map=makeMap(document.querySelector('#map'));
  initTiming(car,car.s);
  let time=0;
  let last=0, accumulator=0, snap=true;
  const dt=1/120;
  const input=bindInput(()=>{
    mode=mode==='cockpit' ? 'chase' : 'cockpit';
    snap=true;
  },()=>{
    Object.assign(car,spawn(track,car.s));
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
      const prev=car.s;
      stepVehicle(car,input,track,dt);
      advance(car,prev,time+=dt,dt,99);
      accumulator-=dt;
    }
    const simMs=performance.now()-start;
    model.position.copy(car.pos);
    model.rotation.y=car.yaw;
    model.children[1].rotation.y=model.children[2].rotation.y=-car.steerVisual;
    updateCamera(camera,car,mode,snap ? 0 : elapsed);
    snap=false;
    sky.position.copy(camera.position);
    sky.position.y+=191;
    renderer.render(scene,camera);
    map([],car);
    document.querySelector('small').textContent=`LAP ${car.lap}   ${clock(time-car.lapStart)}`;
    updateHud(car.speed,elapsed,simMs,renderer.info.render);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
