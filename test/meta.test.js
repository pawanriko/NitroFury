import test from 'node:test';
import assert from 'node:assert/strict';
import {profile,reward,purchase} from '../src/meta/economy.js';
test('garage rejects invalid, unaffordable and duplicate purchases',()=>{
  const p={coins:400,ownedCars:[0]};
  for(const id of [-1,9,8,0]) assert.equal(purchase(p,id),false);
  assert.ok(purchase(p,1));
  assert.equal(p.coins,0);
  assert.equal(purchase(p,1),false);
});
import {createRace,stepRace} from '../src/game/race.js';
test('perfect launch fills nitro, boost consumes it, clean drift earns style',()=>{
  const r=createRace({count:1}),input={steer:0,throttle:1};
  stepRace(r,input,1/120);
  assert.equal(r.player.ers,100);
  input.ersDeploy=true;
  for(let i=0;i<220;i++) stepRace(r,input,1/120);
  const low=r.player.ers;
  assert.ok(low<100);
  input.ersDeploy=false; input.drift=true;input.steer=1;
  for(let i=0;i<85;i++) stepRace(r,input,1/120);
  input.drift=false;stepRace(r,input,1/120);
  assert.ok(r.style>0 && r.player.ers>low);
});
import {upgrade} from '../src/meta/economy.js';
import {tune} from '../src/meta/cars.js';
import {events,eligible,grade,total} from '../src/meta/career.js';
test('career can be completed from a fresh save, repeat clears do not stack stars',()=>{
  const p=profile({getItem:()=>null});
  assert.ok(!eligible(p,events[1]));
  for(const e of events) {
    if(e.id && e.id%3===0) {
      assert.ok(!eligible(p,e));
      p.selected=Math.min(e.id,8);
      assert.ok(purchase(p,p.selected));
    }
    assert.ok(eligible(p,e));
    const r=createRace({position:1});
    r.state='FINISHED';r.player.top=80;
    reward(p,r,`event${e.id}`);
    assert.equal(grade(p,e,r.player),3);
    grade(p,e,{rank:20,top:0,usedReset:true});
  }
  assert.equal(total(profile({getItem:()=>JSON.stringify(p)})),36);
});
import {spawn,stepVehicle} from '../src/physics/vehicle.js';
import * as track from '../src/track/circuit.js';
test('paid upgrades reduce 0–200 time and stop at level ten',()=>{
  const p={coins:5000,ownedCars:[0],carLevels:{}};
  function sprint(){
    const car=spawn(track,0);
    car.tune=tune(0,p.carLevels[0]);
    for(let i=0;i<1200;i++){
      stepVehicle(car,{steer:0,throttle:1},track,1/120);
      if(car.speed>=200/3.6) return i;
    }
    assert.fail('200 km/h not reached');
  }
  const stock=sprint();
  assert.equal(upgrade(p,2),false);
  for(let i=0;i<9;i++) assert.ok(upgrade(p,0));
  assert.ok(sprint()<stock);
  assert.equal(upgrade(p,0),false);
  assert.equal(p.coins,2075);
});

test('steering sensitivity scales turn rate and unset equals 1.0',()=>{
  const measure=s=>{
    const car=spawn(track,0);
    car.speed=40;
    for(let i=0;i<72;i++) stepVehicle(car,{throttle:1,steer:1,sensitivity:s},track,1/120);
    return Math.abs(car.d);
  };
  const lo=measure(.5),mid=measure(1),hi=measure(1.5);
  assert.equal(measure(undefined),mid);
  assert.ok(hi>mid&&mid>lo);
});

test('ghost samples interpolate across the start-line wrap',async ()=>{
  const {sampleAt}=await import('../src/meta/trial.js');
  const L=track.trackLength,samples=[[0,L-10,1],[1,5,-2],[2,115,0]];
  assert.equal(sampleAt(samples,-1),null);
  assert.equal(sampleAt(samples,3),null);
  const mid=sampleAt(samples,.5);
  assert.ok(Math.abs(mid[0]-(L-2.5))<1e-9);
  assert.equal(mid[1],-.5);
  assert.deepEqual(sampleAt(samples,2),[115,0]);
});

test('finish pays by rank once, first clear and level rewards persist',()=>{
  const amounts=[1,10,20].map(rank=>{
    const p=profile({getItem:()=>null}),r=createRace({position:rank});
    assert.equal(reward(p,r,'mesa'),undefined);
    r.state='FINISHED';
    p.xp=299;
    const pay=reward(p,r,'mesa');
    assert.equal(reward(p,r,'mesa'),undefined);
    assert.equal(p.coins,pay.coins);
    const saved=profile({getItem:()=>JSON.stringify(p)});
    assert.equal(saved.level,2);
    assert.equal(reward(saved,{...r,paid:false},'mesa').coins,pay.finish);
    return pay.coins;
  });
  assert.ok(amounts[0]>amounts[1] && amounts[1]>amounts[2]);
});
