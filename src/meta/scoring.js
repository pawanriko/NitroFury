import {closePass,driftPay} from './economy.js';
import {deltaS} from '../track/circuit.js';

function award(r,label,coins,charge) {
  r.style+=coins;
  r.player.ers=Math.min(100,r.player.ers+charge);
  r.popup=label+(coins?` +${coins}`:'');
  r.until=r.time+1.25;
}
export function score(r,input,dt) {
  const p=r.player;
  if(!r.launched && input.throttle) {
    r.launched=true;
    if(r.time<=.3 && !r.prevThrottle) {
      p.launch=.85;
      award(r,'PERFECT START',0,30);
    }
  }
  if(p.pitting||p.impact||p.ghost||p.speed<12) {r.chain=0;return;}
  if(!p.boost && p.speed>55) p.ers=Math.min(100,p.ers+dt*2);
  if(p.slip>.1 && input.drift) {
    r.chain+=dt;
    if(!p.boost) p.ers=Math.min(100,p.ers+dt*12);
  } else if(r.chain) {
    if(r.chain>.4) award(r,'DRIFT',driftPay(r.chain),5);
    r.chain=0;
  }
  for(const c of r.cars) {
    if(c===p||c.pitting||c.ghost||c.finished||p.speed-c.speed<=15) continue;
    const gap=Math.abs(c.d-p.d)-2.06;
    if(gap>0 && gap<1.2 && deltaS(p.prev,c.prev)<0 && deltaS(p.s,c.s)>=0) {
      r.whoosh=r.time;
      award(r,'CLOSE PASS',closePass,12);
    }
  }
}
