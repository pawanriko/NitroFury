import {Vector3} from 'three';
import * as track from '../track/circuit.js';
import {spawn,stepVehicle} from '../physics/vehicle.js';
import {createRng} from '../core/rng.js';
import {drive} from '../ai/opponents.js';
import {score} from '../meta/scoring.js';
import {advance,initTiming} from './timing.js';

const L=track.trackLength, normal=new Vector3();
const [[firstStart,firstEnd],[secondStart,secondEnd]]=track.drsZones;
const codes=['YOU','RAI','SOL','KAI','NIX','VES','ASH','JIN','LOU','RIO','SUN','IVO','PAZ','LEX','VAL','ORI','ZEN','BEA','MAX','REN'];
const rank=(a,b)=>a.finished && b.finished ? a.finished-b.finished :
  a.finished ? -1 : b.finished ? 1 : b.progress-a.progress;
function place(car,s,d) {
  car.s=(s%L+L)%L;
  car.d=d;
  track.getCentre(s,car.pos).addScaledVector(track.getNormalLeft(s,normal),d);
  car.pos.y=track.getCentreY(s);
}
export function resetCar(car) {
  if(car.pitting) return;
  place(car,car.s,0);
  car.speed=car.steerVisual=car.stuck=0;
  car.yaw=track.headingAt(car.s);
  car.aim=0;
  car.vel.set(0,0,0);
  car.drsOpen=car.drsAvailable=false;
  car.gear=1;car.manual=false;car.ghost=3;
  car.resetThisLap=true;
  car.usedReset=true;
  car.zone=car.s>firstStart && car.s<firstEnd ? 1 : car.s>secondStart && car.s<secondEnd ? 2 : 0;
  car.detection.fill(-99);
}
export function createRace({count=20,position=10,seed=7,laps=5,pace=.9,auto=false,at=0,compound='M',next='S'}={}) {
  const rng=createRng(seed), cars=[];
  for(let id=0;id<count;id++) {
    const slot=id===0 ? position-1 : id<position ? id-1 : id;
    const progress=count===1 ? at : -5-slot*8;
    const car=spawn(track,progress);
    initTiming(car,progress);
    Object.assign(car,{id,code:codes[id],startD:count===1 ? 0 : slot%2 ? -3 : 3,
      skill:rng.range(.96,1.035),delay:rng.range(.11,.56),bias:rng.range(-.6,.6),
      compound:id ? ['S','M','H'][id%3] : compound,next:id ? (id%3===1?'S':'M') : next,
      passUntil:-Infinity,input:{},stuck:0,top:0,stops:0,zone:0,detection:[-99,-99,-99],tyres:new Float32Array(4)});
    place(car,progress,car.startD);
    car.aim=car.d;
    car.rank=count===1?1:slot+1;
    if(!id&&!auto) car.ers=70;
    car.gap=0;
    car.pitLap=Math.max(1,Math.floor(laps/2)+id%2);
    cars.push(car);
  }
  return {cars,player:cars[0],order:[...cars].sort(rank),time:0,laps,pace,auto,style:0,chain:0,
    state:auto || count===1 ? 'RACING' : 'LIGHTS',countdown:0,go:5+rng.range(.2,1.5),passes:0};
}

function pitStep(car,dt) {
  const s=track.deltaS(car.s,0);
  const remaining=-55-s;
  const speed=remaining>0 ? Math.min(60/3.6,Math.sqrt(24*remaining)) : 60/3.6;
  car.speed=speed;
  if(!car.serviced && remaining<.08) {
    car.speed=0;
    car.stopTime+=dt;
    if(car.stopTime>=2.5) {
      car.wear=0;
      car.tyres.fill(0);
      car.compound=car.next;
      car.serviced=true;
      car.stops++;
    }
  }
  const next=s+car.speed*dt;
  const offset=next< -148 ? car.entryD+(10-car.entryD)*(next+220)/72 :
    next>60 ? 10-(next-60)*.1 : 10;
  place(car,next,offset);
  car.yaw=track.headingAt(next)+(next< -148 ? Math.atan((10-car.entryD)/72) : next>60?-.1:0);
  car.gear=1;car.rpm=3500+car.speed*280;
  car.wheelAngle+=car.speed*dt/.36;
  if(next>=130) {
    car.pitting=false;car.ghost=2;car.aim=car.d;
    car.yaw=track.headingAt(next);
  }
}

function contact(a,b) {
  if(a.finished || b.finished || a.ghost || b.ghost || a.pitting || b.pitting) return;
  const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z;
  if(dx*dx+dz*dz>36) return;
  const yaw=(a.yaw+b.yaw)*.5;
  const along=dx*Math.sin(yaw)+dz*Math.cos(yaw);
  const across=dx*Math.cos(yaw)-dz*Math.sin(yaw);
  if(Math.abs(along)>=5 || Math.abs(across)>=2.06) return;
  const ds=track.deltaS(a.s,b.s);
  if(Math.abs(ds)>3.7 && 5-Math.abs(ds)<2.06-Math.abs(across)) {
    const front=ds>0?a:b, rear=ds>0?b:a;
    const impact=Math.max(0,rear.speed-front.speed);
    rear.speed-=impact*.8;front.speed+=impact*.2;
    place(rear,rear.s-(5-Math.abs(ds)),rear.d);
    if(impact>3) rear.impact=front.impact=.18;
  } else {
    const push=Math.sign(a.d-b.d||1)*Math.max(.01,(2.1-Math.abs(a.d-b.d))*.5);
    place(a,a.s,Math.max(-11.8,Math.min(11.8,a.d+push)));
    place(b,b.s,Math.max(-11.8,Math.min(11.8,b.d-push)));
    a.speed*=.992;b.speed*=.992;
  }
}

export function stepRace(race,controls,dt) {
  if(race.state==='LIGHTS') {
    race.countdown+=dt;
    if(controls.throttle && race.prevThrottle===false) race.jump=true;
    race.prevThrottle=!!controls.throttle;
    controls.shift=0;controls.drs=false;
    if(race.countdown>=race.go) race.state='RACING';
    return;
  }
  if(race.state!=='RACING') return;
  const {cars,player}=race;
  race.time+=dt;
  for(const car of cars) {
    car.prev=car.s;
    if(car!==player || race.auto) {
      if(!car.pitting) drive(car,cars,race.time,race.pace);
      if(!car.stops && !car.pitting && car.lap===car.pitLap && car.sector===2) car.request=true;
    }
  }
  for(const car of cars) {
    const ai=car!==player || race.auto;
    const input=ai ? car.input : controls;
    if(car.pitting) pitStep(car,dt);
    else {
      stepVehicle(car,input,track,dt);
      const rate=car.compound==='S'?.27:car.compound==='M'?.17:.105;
      const wear=rate*Math.abs(car.speed)*dt/L*(1+.25*car.slip);
      const load=Math.max(-.35,Math.min(.35,car.steerVisual*car.speed));
      let sum=0;
      for(let i=0;i<4;i++) {
        const bias=(i<2 ? 1.025 : .975)+(i%2 ? load : -load);
        sum+=car.tyres[i]=Math.min(1,car.tyres[i]+wear*bias);
      }
      car.wear=sum/4;
      if(car.request && car.lap<race.laps && car.prev<L-220 && car.s>=L-220 && car.s<L-215) {
        car.pitting=true;car.request=car.serviced=car.boost=car.drsOpen=false;
        car.entryD=car.d;car.stopTime=0;
      }
    }
    car.top=Math.max(car.top,car.speed);
    if(ai) {
      car.stuck=car.speed<2 && input.throttle>.5 && !car.pitting ? car.stuck+dt : 0;
      if(car.stuck>3) resetCar(car);
    }
  }
  for(let i=0;i<cars.length;i++) for(let j=i+1;j<cars.length;j++) contact(cars[i],cars[j]);
  for(const car of cars) {
    advance(car,car.prev,race.time,dt,race.laps);
    if(car.lap>=race.laps) car.request=false;
    if(car.splitAt===car.sectorStart && car.splitAt>race.time-dt && car.split>0) {
      const i=(car.sector+2)%3;
      car.purple=cars.every(other=>car.split<=other.sectorBests[i]);
    }
    const zone=car.s>firstStart && car.s<firstEnd ? 1 : car.s>secondStart && car.s<secondEnd ? 2 : 0;
    if(zone!==car.zone) {
      car.drsAvailable=false;
      car.zone=zone;
      if(zone && !car.pitting) {
        car.detection[zone]=race.time;
        for(const rival of cars) {
          const gap=race.time-rival.detection[zone];
          if(gap<=1 && track.deltaS(rival.s,car.s)>0 && !rival.pitting) car.drsAvailable=true;
        }
      } else car.drsOpen=false;
    }
  }
  if(!race.auto) score(race,controls,dt);
  race.order.sort(rank);
  for(let i=0;i<race.order.length;i++) {
    const car=race.order[i], ahead=race.order[i-1];
    if(car.rank>i+1 && race.time>3) race.passes++;
    car.rank=i+1;
    car.gap=ahead ? (ahead.progress-car.progress)/Math.max(12,car.speed) : 0;
  }
  if(player.finished) race.state='FINISHED';
}
