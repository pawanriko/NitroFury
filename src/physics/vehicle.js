import {Vector3} from 'three';

const normal = new Vector3();
export function spawn(track,s) {
  s = (s%track.trackLength+track.trackLength)%track.trackLength;
  return {s,d:0,pos:track.getCentre(s,new Vector3()),vel:new Vector3(),
    speed:0,yaw:track.headingAt(s),steerVisual:0,surface:'asphalt'};
}

export function stepVehicle(car,input,track,dt) {
  let v=car.speed;
  const drag=car.surface==='offtrack' ? 1.55 : .035;
  const drive=input.brake ? (v>0 ? -23 : -4) : input.throttle*13;
  v += (drive - v*(drag+.0022*Math.abs(v)))*dt;
  if (!drive || drive*v<0) v=Math.sign(v)*Math.max(0,Math.abs(v)-1.8*dt);
  v=Math.max(-8,v);
  const lock=.26/(1+v*v/370);
  car.steerVisual += (input.steer*lock-car.steerVisual)*(input.steer ? 7 : 13)*dt;
  car.yaw -= v/3.6*Math.tan(car.steerVisual)*dt;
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
  }
  car.pos.y=track.getCentreY(car.s);
  car.surface=track.surfaceAt(car.s,car.d);
  car.speed=v;
}
