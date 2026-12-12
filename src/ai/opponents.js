import {Vector3} from 'three';
import * as track from '../track/circuit.js';
import {grip} from '../physics/vehicle.js';

const n=track.sampleCount, ds=track.trackLength/n;
const speeds=new Float32Array(n), line=new Float32Array(n);
const at=s=>Math.floor((s+track.trackLength)%track.trackLength/ds)%n;
const target=new Vector3(), normal=new Vector3();
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
for(let i=0;i<n;i++) {
  const k=track.getCurvature(i*ds);
  line[i]=clamp(k*145,-1.7,1.7);
  let v=98;
  while(v>15 && v*v*Math.abs(k)>Math.min(48,14+.006*v*v)) v--;
  speeds[i]=v;
}
// Two passes across the seam let braking for turn one reach the previous lap.
for(let pass=0;pass<2;pass++) {
  for(let i=n-1;i>=0;i--) speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[(i+1)%n]**2+32*ds));
  for(let i=0;i<n;i++) speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[(i+n-1)%n]**2+19*ds));
}
export function targetSpeed(s) {return speeds[at(s)];}

export function drive(car,cars,time,pace) {
  const c=car.input, v=car.speed;
  const look=clamp(v*.68,14,57), future=car.s+look;
  let desired=targetSpeed(car.s+v*.18)*car.skill*pace*Math.sqrt(grip(car));
  let offset=line[at(future)]+car.bias;
  let leader=null, gap=34;
  for(const other of cars) {
    if(other===car || other.ghost || other.pitting) continue;
    const delta=track.deltaS(other.s,car.s);
    if(delta>0 && delta<gap && Math.abs(other.d-car.d)<2.8) {
      leader=other;gap=delta;
    }
  }
  if(time<3) offset=car.startD;
  else if(leader && desired>59 && car.passUntil<car.progress && v>leader.speed-1) {
    car.passD=leader.d+(leader.d>0?-3.4:3.4);
    car.passUntil=car.progress+75;
  }
  if(car.passUntil>car.progress) offset=car.passD;
  if(leader && gap<12) desired=Math.min(desired,Math.max(2,leader.speed+(gap-8)*2));
  for(const other of cars) {
    if(other===car || other.ghost || other.pitting) continue;
    if(Math.abs(track.deltaS(other.s,car.s))<6 && Math.abs(other.d-car.d)<3.2)
      offset=other.d+(other.d>car.d?-3.1:3.1);
  }
  car.aim+=clamp(offset-car.aim,-.023,.023);
  track.getCentre(future,target).addScaledVector(track.getNormalLeft(future,normal),clamp(car.aim,-4.3,4.3));
  target.sub(car.pos);
  const sin=Math.sin(Math.atan2(target.x,target.z)-car.yaw);
  const lock=.26/(1+v*v/370);
  c.steer=clamp(-Math.atan(7.2*sin/look)/lock,-1,1);
  c.throttle=time<car.delay ? 0 : clamp((desired-v)*.4,0,1);
  c.brake=v>desired+1 ? 1 : 0;
  c.drs=car.drsAvailable && !car.drsOpen;
  c.ersDeploy=desired>v+6 && v>42 && desired>68;
}
