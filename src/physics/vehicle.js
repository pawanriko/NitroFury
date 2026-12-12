import {Vector3} from 'three';

const normal = new Vector3();
export function spawn(track,s) {
  s = (s%track.trackLength+track.trackLength)%track.trackLength;
  return {s,d:0,pos:track.getCentre(s,new Vector3()),vel:new Vector3(),
    speed:0,yaw:track.headingAt(s),steerVisual:0,surface:'asphalt',
    gear:1,rpm:3500,manual:false,wheelAngle:0,impact:0,ghost:0,slip:0,
    ers:100,wear:0,compound:'M',drsOpen:false,drsAvailable:false};
}

const ratios=[9,28,38,48,58,69,79,88,100];
export function grip(car) {
  return (car.compound==='S'?1.05:car.compound==='H'?.96:1)*(1-car.wear*.25);
}

export function stepVehicle(car,input,track,dt) {
  let v=car.speed;
  car.ghost=Math.max(0,car.ghost-dt);
  car.impact=Math.max(0,car.impact-dt);
  if(input.shift) {
    car.gear=Math.min(8,Math.max(1,car.gear+input.shift));
    car.manual=true;
    input.shift=0;
  }
  if(v<-.1) car.gear=0;
  else if(!car.gear) car.gear=1;
  if(!car.manual && car.gear>0) {
    if(car.gear<8 && v>ratios[car.gear]*.96) car.gear++;
    else if(car.gear>1 && v<ratios[car.gear-1]*.85) car.gear--;
  }
  const g=grip(car)*(car.tune?.handling??1);
  if(!car.drsAvailable || v<100/3.6 || input.brake) car.drsOpen=false;
  else if(input.drs) car.drsOpen=!car.drsOpen;
  input.drs=false;
  car.boost=!!(input.ersDeploy && input.throttle && !input.brake && car.ers>0 && !car.pitting);
  car.ers=Math.max(0,Math.min(100,car.ers+dt*(car.boost?-8:input.brake && v>0 ? v*.19 : 0)));
  const drifting=input.drift && input.steer && v>12;
  const drag=drifting?.12:.018;
  if(car.launch>0) car.launch-=dt;
  const cap=car.gear===8?(car.tune?.speed??1):1;
  const torque=(v>ratios[car.gear]*cap ? 0 : (15-car.gear*.59)*(v<25?g:1)*(v>79?cap*cap:(car.tune?.accel??1)))+(car.boost?3*(car.tune?.nitro??1):0);
  const drive=input.brake ? (v>0 ? -(14+Math.min(14,v*.21))*g : -4) : input.throttle*torque;
  v += (drive+(car.launch>0&&input.throttle&&!input.brake?6:0) - v*(drag+(car.drsOpen?.00081:.00093)*Math.abs(v)))*dt;
  if (!drive || drive*v<0) v=Math.sign(v)*Math.max(0,Math.abs(v)-1.8*dt);
  v=Math.max(-8,v);
  const lock=.26/(1+v*v/370)*(drifting?2.4:1)*(input.sensitivity??1);
  car.steerVisual += (input.steer*lock-car.steerVisual)*(input.steer ? 7 : 13)*dt;
  const lateral=v*v/3.6*Math.tan(car.steerVisual);
  const limitG=Math.min(55,16+.007*v*v)*g*(input.brake?.86:1);
  if(Math.abs(v)>.01) car.yaw-=Math.max(-limitG,Math.min(limitG,lateral))/v*dt;
  car.slip=Math.max(0,Math.abs(lateral)-limitG)/20;
  car.wheelAngle=(car.wheelAngle+v*dt/.36)%(2*Math.PI);
  car.rpm=Math.min(13500,Math.max(3500,Math.abs(v)/ratios[car.gear]*13500));
  car.vel.set(Math.sin(car.yaw)*v,0,Math.cos(car.yaw)*v);
  car.pos.addScaledVector(car.vel,dt);
  track.project(car.pos,car.s,car);
  const limit=track.barrierD(car.s);
  if (Math.abs(car.d)>limit) {
    car.d=Math.sign(car.d)*limit;
    track.getCentre(car.s,car.pos).addScaledVector(track.getNormalLeft(car.s,normal),car.d);
    car.vel.addScaledVector(normal,-normal.dot(car.vel));
    v=car.vel.dot(track.getTangent(car.s,normal))*.8;
    car.yaw=track.headingAt(car.s);
    car.vel.multiplyScalar(.8);
    car.impact=.24;
  }
  car.pos.y=track.getCentreY(car.s);
  car.surface=track.surfaceAt(car.s,car.d);
  car.speed=v;
}
