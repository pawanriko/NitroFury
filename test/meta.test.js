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
import {createRace} from '../src/game/race.js';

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
