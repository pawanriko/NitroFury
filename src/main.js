import * as T from 'three';
import {createRenderer,captureParams,configureGraphics,sizeRenderer} from './core/engine.js';
import {preferences,save} from './core/settings.js';
import {createGuide} from './track/guide.js';
import {bindInput} from './core/input.js';
import * as track from './track/circuit.js';
import {addRoad,addSky} from './track/environment.js';
import {addScenery} from './track/scenery.js';
import {createCar,paints} from './car/chassis.js';
import {createRace,stepRace,resetCar} from './game/race.js';
import {updateCamera} from './camera/cameras.js';
import {updateHud,debug,results} from './hud/hud.js';
import {showCircuits} from './hud/tracks.js';
import {createSparks} from './fx/particles.js';
import {createAudio} from './audio/engine-audio.js';
import {createTouch} from './hud/touch.js';
import {sampleAt} from './meta/trial.js';
import {clock} from './game/timing.js';
import {active,circuits} from './track/catalog.js';
import {events,eligible,grade,total} from './meta/career.js';
import {garage} from './hud/garage.js';
import {tune} from './meta/cars.js';
import {profile,reward,saveProfile,xpStep} from './meta/economy.js';

const $=id=>document.getElementById(id);
const options=captureParams();
const prefs=preferences();
options.quality??=prefs.quality;
if(location.search.includes('quality=')) prefs.quality=options.quality;
let renderer;
try {renderer=createRenderer(options.quality);}
catch {$('webgl-error').hidden=false;}
if(renderer) run();

function run() {
  showCircuits();
  const player=profile();
  function wallet(write=false) {
    const failed=write && !saveProfile(player);
    $('cash').textContent=`◉ ${player.coins}`;
    $('wallet').textContent=`LV ${player.level} · ${player.xp%xpStep}/${xpStep} XP　◉ ${player.coins}${failed?' · UNSAVED':''}`;
    if(write) {const w=$('wallet');w.classList.remove('bump');void w.offsetWidth;w.classList.add('bump');}
  }
  wallet();
  const audio=createAudio();
  addEventListener('keydown',audio.unlock);
  addEventListener('pointerdown',audio.unlock);
  $('volume').value=prefs.volume*100;
  $('camera').value=prefs.defaultCamera;
  $('quality').value=options.quality;
  $('assist').checked=prefs.racingLineAssist;
  $('sensitivity').value=prefs.sensitivity*100;
  $('sensval').textContent=prefs.sensitivity.toFixed(2)+'×';
  $('autoaccel').checked=prefs.autoAccel;
  $('touchbtn').checked=prefs.touch;
  $('sound').classList.toggle('muted',prefs.muted);
  const mute=()=>{
    prefs.muted=$('sound').classList.toggle('muted');
    save(prefs);
  };
  $('sound').onclick=mute;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(62,1,.07,1200);
  const sky=addSky(scene,options.seed);
  addRoad(scene);
  addScenery(scene,options.quality);
  const chunks=scene.children.filter(obj=>obj.isInstancedMesh || obj.receiveShadow);
  for(const obj of chunks) {
    if(obj.isInstancedMesh) obj.computeBoundingSphere();
    else obj.geometry.computeBoundingSphere();
    const bounds=obj.isInstancedMesh?obj.boundingSphere:obj.geometry.boundingSphere;
    obj.userData.bounds=bounds;
  }
  const sparks=createSparks(scene);
  const guide=createGuide(scene);
  const models=Array.from({length:20},(_,i)=>{
    const m=createCar(i,i%9);
    scene.add(m);
    return m;
  });
  const ghost=new T.Group();
  ghost.add(createCar(1,player.selected,player.paint[player.selected]??0));
  ghost.children[0].traverse(o=>{
    if(o.isMesh) {o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.32;o.material.depthWrite=false;}
  });
  ghost.visible=false;
  scene.add(ghost);
  const ghostPos=new T.Vector3(),ghostLeft=new T.Vector3();
  let race, mode=options.shot, view, last=0,accumulator=0,snap=true,hold=0;
  let trial=false,samples=[],sampleT=0,prevLap,bestGhost;
  let govTier=0,govEma=0,govHot=0,govClean=0;
  let vehicleKey='0:0';
  const selected=garage(player,wallet,(id,paint)=>{
    const key=`${id}:${paint}`;
    if(key===vehicleKey) return;
    const old=models[0];
    scene.remove(old);
    const wing=old.children[5].material;
    wing.map.dispose();wing.dispose();
    scene.add(models[0]=createCar(0,id,paint));
    vehicleKey=key;
  });
  selected();
  const sun=configureGraphics(renderer,scene,options.quality);
  $('volume').oninput=()=>{prefs.volume=+$('volume').value/100;save(prefs);};
  $('camera').onchange=()=>{mode=prefs.defaultCamera=$('camera').value;save(prefs);snap=true;};
  $('assist').onchange=()=>{prefs.racingLineAssist=$('assist').checked;save(prefs);};
  $('sensitivity').oninput=()=>{prefs.sensitivity=+$('sensitivity').value/100;$('sensval').textContent=prefs.sensitivity.toFixed(2)+'×';save(prefs);};
  $('autoaccel').onchange=()=>{prefs.autoAccel=$('autoaccel').checked;save(prefs);};
  $('touchbtn').onchange=()=>{prefs.touch=$('touchbtn').checked;save(prefs);touch.refresh();};
  $('quality').onchange=()=>{
    prefs.quality=$('quality').value;
    save(prefs);
    // MSAA is fixed when the WebGL context is created; crossing the High tier needs a reload.
    if((options.quality==='high')!==($('quality').value==='high')) {
      const url=new URLSearchParams(location.search);
      url.set('quality',prefs.quality);
      location.search='?'+url;
      return;
    }
    configureGraphics(renderer,scene,prefs.quality);
    govTier=0;
    resize();
  };
  const dt=1/120;
  let event;
  function career() {
    $('season').textContent=`Career · ${total(player)}/36 ★`;
    $('events').replaceChildren();
    for(const e of events) {
      const b=document.createElement('button');
      const name=circuits.find(c=>c.id===e.track).name;
      b.disabled=!eligible(player,e);
      const stars=player.careerStars[e.id]||0;
      b.textContent=`${e.id+1}. ${name} · ${e.tier} · ${e.laps}L · ${e.speed} km/h | ${b.disabled?e.stars+' ★ required':'★'.repeat(stars)+'☆'.repeat(3-stars)}`;
      b.onclick=()=>{
        if(e.track===active.id) {event=e;start();}
        else location.search=`?track=${e.track}&event=${e.id}`;
      };
      $('events').append(b);
    }
  }
  function panel(name) {
    if(name==='career') career();
    if(name==='garage'||view==='garage') selected();
    view=name;
    $('overlay').hidden=!name;
    $('race').hidden=!!name;
    for(const el of document.querySelectorAll('#home,article')) el.hidden=el.id!==name;
    input.shift=0;input.drs=false;hold=0;
    document.activeElement.blur();
    $('length').textContent=`${$('laps').value} LAPS`;
    snap=true;
  }
  function load(config) {
    trial=false;samples=[];sampleT=0;prevLap=undefined;bestGhost=null;
    race=createRace({...config,seed:options.seed});
    for(const c of race.cars) c.color=paints[c.id%10];
    for(const c of race.cars) c.tune=c.id?tune(c.id%9):tune(player.selected,player.carLevels[player.selected]);
    hold=accumulator=0;
    snap=true;
  }
  function home() {
    event=null;
    load({auto:true,count:1,at:track.trackLength-120});
    panel('home');
  }
  function startTrial() {
    event=null;
    load({count:1,laps:24,at:0});
    trial=true;
    bestGhost=player.bestByTrack?.[active.id];
    mode=$('camera').value;
    race.prevThrottle=!!input.throttle;
    panel(null);
  }
  $('trial').onclick=startTrial;
  function start() {
    load({laps:event?.laps??+$('laps').value,pace:event?.pace??+$('pace').value,position:event?10:+$('position').value,
      compound:$('compound').value,next:$('next').value});
    mode=$('camera').value;
    race.prevThrottle=!!input.throttle;
    panel(null);
  }
  function back() {
    if(view==='pause') panel(null);
    else if(view==='results') home();
    else if(view!=='home') panel(race.auto?'home':race.state==='FINISHED'?'results':'pause');
  }
  for(const el of document.querySelectorAll('[data-view]')) el.onclick=()=>panel(el.dataset.view);
  for(const el of document.querySelectorAll('[data-back]')) el.onclick=back;
  $('start').onclick=$('again').onclick=$('restart').onclick=start;
  $('resume').onclick=back;
  $('quit').onclick=$('exit').onclick=home;
  const input=bindInput(code=>{
    if(code==='KeyM') mute();
    if(code==='KeyP'||code==='Escape') {if(view) back();else panel('pause');return;}
    if(view==='home' && (code==='Enter'&&!document.activeElement.closest('a')||code==='KeyW'||code==='ArrowUp')) start();
    if(view) return;
    if(code==='KeyL') {
      $('assist').checked=!prefs.racingLineAssist;
      $('assist').onchange();
    }
    if(code==='KeyC') {
      mode=mode==='chase'?'cockpit':mode==='cockpit'?'tvpod':'chase';
      snap=true;
    }
    if(code==='KeyB'&&!race.player.pitting&&race.player.lap<race.laps) race.player.request=!race.player.request;
    if(code==='BracketLeft'||code==='BracketRight') {
      prefs.sensitivity=Math.round(Math.max(.5,Math.min(1.5,prefs.sensitivity+(code==='BracketRight'?.05:-.05)))*100)/100;
      $('sensitivity').value=prefs.sensitivity*100;
      $('sensval').textContent=prefs.sensitivity.toFixed(2)+'×';
      save(prefs);
    }
  });
  input.sensitivity=prefs.sensitivity;
  const touch=createTouch(()=>prefs.touch);
  if(location.search.includes('shot=')) {
    load(options.shot==='grid' ? {} : {count:1,at:options.at});
    panel(null);
  } else {
    const url=new URL(location.href);
    const requested=events[url.searchParams.get('event')];
    if(requested?.track===active.id && eligible(player,requested)) {
      event=requested;
      url.searchParams.delete('event');history.replaceState(null,'',url);
      start();
    } else home();
  }
  function resize() {
    sizeRenderer(renderer,$('quality').value,govTier);
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{
    last=0;
    if(document.hidden) {input.clear();audio.update(race,input,0);}
    if(document.hidden&&!view) panel('pause');
  });
  document.querySelector('main').hidden=false;
  function frame(now) {
    const elapsed=last?(now-last)/1000:0;
    last=now;
    const car=race.player;
    const startTime=performance.now();
    input.sensitivity=prefs.sensitivity;
    input.steer=Math.max(-1,Math.min(1,(input.kbSteer||0)+touch.state.steer));
    input.ersDeploy=!!input.kbErs||touch.state.nitro;
    input.throttle=Math.max(input.throttle||0,touch.state.gas?1:0,(prefs.autoAccel&&!input.brake&&!view)?1:0);
    input.brake=Math.max(input.brake||0,touch.state.brake?1:0);
    if(!options.paused && (!view || race.auto)) accumulator+=Math.min(.1,elapsed);
    while(accumulator>=dt) {
      if(input.reset && !view && race.state==='RACING') {
        if(hold<.5 && hold+dt>=.5) {resetCar(car);snap=true;}
        hold+=dt;
      } else hold=0;
      stepRace(race,input,dt);
      accumulator-=dt;
    }
    if(race.state==='FINISHED' && race.auto) home();
    else if(race.state==='FINISHED'&&!view) {
      const pay=options.shot?null:reward(player,race,event?`event${event.id}`:active.id);
      $('payout').textContent=pay?`+${pay.coins} coins · +${pay.xp} XP | Finish ${pay.finish} · Style ${race.style} · First clear ${pay.first} · Level bonus ${pay.bonus}`:'';
      if(pay && event) $('payout').textContent+=` · Event ${event.id+1}: ${grade(player,event,car)}/3 ★`;
      if(pay) wallet(true);
      results(race);panel('results');
    }
    govEma=govEma?govEma*.95+elapsed*1000*.05:elapsed*1000;
    if(!view&&race.state==='RACING'&&$('quality').value==='low') {
      if(govEma>22) {govHot+=elapsed;govClean=0;}
      else {govHot=0;govClean=govEma<17&&govTier>0?govClean+elapsed:0;}
      if(govHot>4&&govTier<2) {
        govTier++;govHot=0;resize();
        race.popup='PERFORMANCE MODE';race.until=race.time+3;
      } else if(govClean>20) {govTier--;govClean=0;resize();}
    }
    const simMs=performance.now()-startTime;
    audio.update(race,input,view||$('sound').classList.contains('muted')?0:+$('volume').value/100);
    for(let i=0;i<models.length;i++) {
      const c=race.cars[i], model=models[i];
      model.visible=!!c && c.pos.distanceToSquared(car.pos)<360*360;
      if(model.visible) {
        const distance=c.pos.distanceToSquared(car.pos);
        model.sync(c,(track.getCentreY(c.s+2)-track.getCentreY(c.s-2))/4,distance);
        if(sun.castShadow) for(const part of model.children) part.castShadow=!part.material.transparent && c.pos.distanceToSquared(car.pos)<10000;
      }
    }
    if(trial && race.state==='RACING') {
      if(race.time-sampleT>=.2) {sampleT=race.time;samples.push([race.time-car.lapStart,car.s,car.d]);}
      if(car.lastLap && car.lastLap!==prevLap) {
        prevLap=car.lastLap;
        const prevBest=bestGhost?.time;
        race.popup=prevBest&&car.lastLap>=prevBest?`LAP ${clock(car.lastLap)} +${(car.lastLap-prevBest).toFixed(2)}`:`BEST LAP ${clock(car.lastLap)}`;
        race.until=race.time+2.5;
        if(!prevBest||car.lastLap<prevBest) {
          samples.push([car.lastLap,car.s,car.d]);
          bestGhost={time:car.lastLap,samples};
          (player.bestByTrack??={})[active.id]=bestGhost;
          saveProfile(player);
        }
        samples=[];sampleT=race.time;
      }
      const at=bestGhost&&sampleAt(bestGhost.samples,race.time-car.lapStart);
      ghost.visible=!!at;
      race.ghostPos=at?ghostPos:null;
      if(at) {
        track.getCentre(at[0],ghostPos).addScaledVector(track.getNormalLeft(at[0],ghostLeft),at[1]);
        ghostPos.y=track.getCentreY(at[0]);
        ghost.position.copy(ghostPos);
        ghost.rotation.set(0,track.headingAt(at[0]),0);
      }
    } else ghost.visible=false;
    updateCamera(camera,car,race.auto?'menu':input.lookBack?'rear':mode,snap?0:elapsed);
    for(const obj of chunks) {
      const {center,radius}=obj.userData.bounds;
      obj.visible=camera.position.distanceToSquared(center)<(radius+410)**2;
    }
    snap=false;
    sky.position.copy(camera.position);
    sky.position.y+=191;
    if(sun.castShadow) {
      sun.target.position.copy(car.pos);
      sun.position.set(20,40,100).add(car.pos);
    }
    guide(car,!view && prefs.racingLineAssist && race.state==='RACING');
    if(scene.userData.crowdMap) scene.userData.crowdMap.offset.y=Math.sin(now*.0022)*.015;
    $('race').classList.toggle('boost',!!car.boost);
    $('race').classList.toggle('flame',!!car.boost && mode==='chase'&&!input.lookBack);
    sparks(car,view?0:elapsed);
    renderer.render(scene,camera);
    if(!view) updateHud(race,elapsed);
    debug(elapsed,simMs,renderer.info.render);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
