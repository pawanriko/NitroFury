import test from 'node:test';
import assert from 'node:assert/strict';
import * as track from '../src/track/circuit.js';
import {spawn,stepVehicle} from '../src/physics/vehicle.js';

test('complete one lap using only throttle and digital steering',()=>{
  const car=spawn(track,0), target=car.pos.clone();
  let last=0;
  for(let tick=0;tick<120*240;tick++) {
    track.getCentre(car.s+15,target).sub(car.pos);
    const error=Math.sin(Math.atan2(target.x,target.z)-car.yaw);
    const steer=Math.abs(error)>.035 ? -Math.sign(error) : 0;
    stepVehicle(car,{throttle:Number(car.speed<27),brake:0,steer},track,1/120);
    assert.ok(Math.abs(car.d)<track.getHalfWidth(car.s));
    if(last>track.trackLength-1 && car.s<1) return;
    last=car.s;
  }
  assert.fail('No forward lap crossing within four minutes');
});

test('runoff has the same acceleration as the racing surface',()=>{
  const centre=spawn(track,0),edge=spawn(track,0);
  edge.pos.x+=10;
  for(let i=0;i<120;i++) for(const car of [centre,edge])
    stepVehicle(car,{throttle:1,brake:0,steer:0},track,1/120);
  assert.ok(edge.d>8.45);
  assert.equal(edge.speed,centre.speed);
});

import {advance,initTiming} from '../src/game/timing.js';
import {createRace,stepRace} from '../src/game/race.js';
test('only forward sector sequences count, with interpolated finish times',()=>{
  const car={s:0};
  initTiming(car);
  const travel=track.trackLength/100.25;
  for(let i=1;i<=301;i++) {
    const last=car.s;
    car.s=i*travel%track.trackLength;
    advance(car,last,i,1,3);
  }
  assert.ok(Math.abs(car.finished-300.75)<1e-6);
  assert.ok(Math.abs(car.best-100.25)<1e-6);
});

test('a car spawned mid-lap records no bogus split or best lap',()=>{
  const L=track.trackLength, car={s:L-10};
  initTiming(car,L-10);
  car.s=5;
  advance(car,L-10,100,1,3);
  assert.equal(car.lap,2);
  assert.equal(car.best,Infinity);
  assert.ok(car.sectorBests.every(v=>!Number.isFinite(v)));
  car.s=track.sectorBoundaries[0]-5;
  advance(car,5,150,1,3);
  car.s=track.sectorBoundaries[0]+5;
  advance(car,track.sectorBoundaries[0]-5,151,1,3);
  assert.ok(Number.isFinite(car.sectorBests[0]));
});

test('twenty cars race five laps, use DRS and service once',()=>{
  const race=createRace({auto:true});
  let opened=false, passed=false;
  for(let i=0;i<120*750 && !race.player.finished;i++) {
    const rank=race.player.rank;
    stepRace(race,{},1/120);
    if(race.player.drsOpen) {
      opened=true;
      if(race.player.rank<rank) passed=true;
    }
  }
  assert.equal(race.state,'FINISHED');
  assert.ok(opened && passed);
  for(const c of race.cars) {
    assert.equal(c.stops,1);
    assert.ok(Number.isFinite(c.best));
  }
});
