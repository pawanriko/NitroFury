import {Vector3} from 'three';
import * as track from '../track/circuit.js';
import {spawn,stepVehicle} from '../physics/vehicle.js';
import {createRng} from '../core/rng.js';
import {drive} from '../ai/opponents.js';
import {advance,initTiming} from './timing.js';

const L=track.trackLength, normal=new Vector3();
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
  car.gear=1;car.manual=false;car.ghost=3;
  car.strikes=3;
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
      passUntil:-Infinity,input:{},stuck:0,top:0,stops:0,zone:0});
    place(car,progress,car.startD);
    car.aim=car.d;
    cars.push(car);
  }
  return {cars,player:cars[0],order:[...cars].sort(rank),time:0,laps,pace,auto,
    state:auto || count===1 ? 'RACING' : 'LIGHTS',countdown:0,go:5+rng.range(.2,1.5),passes:0};
}

function contact(a,b) {
  if(a.ghost || b.ghost || a.pitting || b.pitting) return;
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
    if(controls.throttle) race.jump=true;
    if(race.countdown>=race.go) race.state='RACING';
    return;
  }
  if(race.state!=='RACING') return;
  const {cars,player}=race;
  race.time+=dt;
  for(const car of cars) {
    car.prev=car.s;
    if(car!==player || race.auto) drive(car,cars,race.time,race.pace);
  }
  for(const car of cars) {
    const ai=car!==player || race.auto;
    const input=ai ? car.input : controls;
    stepVehicle(car,input,track,dt);
    car.top=Math.max(car.top,car.speed);
    if(ai) {
      car.stuck=car.speed<2 && input.throttle>.5 && !car.pitting ? car.stuck+dt : 0;
      if(car.stuck>3) resetCar(car);
    }
  }
  for(let i=0;i<cars.length;i++) for(let j=i+1;j<cars.length;j++) contact(cars[i],cars[j]);
  for(const car of cars) {
    advance(car,car.prev,race.time,dt,race.laps);
    const zone=car.s>10 && car.s<350 ? 1 : car.s>1770 && car.s<2380 ? 2 : 0;
    if(zone!==car.zone) {
      car.drsAvailable=false;
      car.zone=zone;
      if(zone) {
        for(const rival of cars) {
          const gap=track.deltaS(rival.s,car.s);
          if(gap>0 && gap<=Math.max(1,rival.speed) && !rival.pitting) car.drsAvailable=true;
        }
      } else car.drsOpen=false;
    }
  }
  race.order.sort(rank);
  for(let i=0;i<race.order.length;i++) {
    const car=race.order[i], ahead=race.order[i-1];
    if(car.rank>i+1 && race.time>3) race.passes++;
    car.rank=i+1;
    car.gap=ahead ? (ahead.progress-car.progress)/Math.max(12,car.speed) : 0;
  }
  if(player.finished) race.state='FINISHED';
}
