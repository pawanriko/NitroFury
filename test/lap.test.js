import test from 'node:test';
import assert from 'node:assert/strict';
import * as track from '../src/track/circuit.js';
import {spawn,stepVehicle} from '../src/physics/vehicle.js';

test('complete one lap using only throttle and digital steering',()=>{
  const car=spawn(track,0), target=car.pos.clone();
  let last=0;
  for(let tick=0;tick<120*75;tick++) {
    track.getCentre(car.s+15,target).sub(car.pos);
    const error=Math.sin(Math.atan2(target.x,target.z)-car.yaw);
    const steer=Math.abs(error)>.035 ? -Math.sign(error) : 0;
    stepVehicle(car,{throttle:Number(car.speed<27),brake:0,steer},track,1/120);
    assert.equal(car.surface,'asphalt');
    if(last>track.trackLength-1 && car.s<1) return;
    last=car.s;
  }
  assert.fail('No forward lap crossing within 75 seconds');
});
