import {clock} from '../game/timing.js';
import {makeMap} from './map.js';
import {targetSpeed} from '../ai/opponents.js';

const $=id=>document.getElementById(id);
const map=makeMap($('map'));
const rows=Array.from({length:7},()=>{
  const row=document.createElement('div');
  row.innerHTML='<em></em><b></b><span></span><em></em>';
  $('ranks').append(row);
  return row;
});
const rings={S:'#ff604d',M:'#ffe067',H:'#fff'};
function text(id,value) {
  const el=$(id);
  if(el.textContent!==String(value)) el.textContent=value;
}
let frames=0,elapsed=0,cpu=0,refresh=0,mapTimer=0;
export function debug(dt,sim,stats) {
  frames++;elapsed+=dt;cpu+=sim;
  if(elapsed<.5) return;
  text('debug',`${(frames/elapsed).toFixed(1)} FPS   ${(elapsed*1000/frames).toFixed(1)} ms\n${stats.calls} calls   ${stats.triangles} tris\nsim ${(cpu/frames).toFixed(2)} ms`);
  elapsed=frames=cpu=0;
}
export function updateHud(r,dt) {
  const p=r.player;
  mapTimer-=dt;
  if(mapTimer<=0) {map(r.cars,p,r.ghostPos);mapTimer=1/20;}
  const lights=r.state==='LIGHTS';
  $('lights').hidden=!lights;
  if(lights) for(let i=0;i<5;i++) $('lights').children[i].classList.toggle('on',r.countdown>=i+1);
  text('speed',Math.round(Math.abs(p.speed)*3.6));
  text('gear',p.gear||'R');
  text('time',clock(r.time-p.lapStart));
  const rpm=document.querySelector('#meter i');
  rpm.style.transform=`scaleX(${p.rpm/13500})`;
  rpm.style.background=p.rpm>12400?'#b686ff':'';
  refresh-=dt;
  if(refresh>0 && (lights || r.time>dt)) return;
  refresh=.2;
  text('lap',`P${p.rank} / ${r.cars.length}　 LAP ${p.lap}/${r.laps}`);
  text('best',`BEST   ${clock(p.best)}`);
  const start=Math.max(0,Math.min(p.rank-4,r.cars.length-7));
  rows.forEach((row,i)=>{
    const c=r.order[start+i];
    row.hidden=!c;
    if(!c) return;
    row.className=c===p?'you':'';
    const [rank,name,gap,tyre]=row.children;
    rank.textContent=c.rank;
    name.textContent=c.code;
    name.style.borderColor=c.color;
    gap.textContent=c.pitting?'PIT':c.rank===1?'LEAD':`+${c.gap.toFixed(2)}`;
    tyre.textContent=c.compound;
    tyre.style.color=rings[c.compound];
  });
  text('drs',p.drsOpen?'DRS OPEN':p.drsAvailable?'F · DRS':'DRS');
  $('drs').style.color=p.drsOpen?'#4edaff':p.drsAvailable?'#88ff94':'#9295a3';
  text('ers',`NITRO ${Math.round(p.ers)}%`);
  document.querySelector('.energy i').style.transform=`scaleX(${p.ers/100})`;
  const compound=document.querySelector('#tyres b');
  compound.style.color=rings[p.compound];
  compound.textContent=`${p.compound}  ·  ${Math.round(100-p.wear*100)}% LIFE`;
  for(let i=0;i<4;i++) {
    const tyre=$('life').children[i], life=1-p.tyres[i];
    tyre.textContent=`${Math.round(life*100)}%`;
    tyre.style.borderColor=life>.4?'#50d9ac':life>.2?'#ffb10f':'#ee3912';
  }
  text('box',p.pitting?'PIT LIMITER':p.lap===r.laps?'FINAL LAP':p.request?'B · CANCEL PIT':'B · PIT STOP');
  let msg='',color='';
  if(lights) msg=r.jump?'WAIT FOR LIGHTS OUT':'W / ↑  ·  ACCELERATE AT LIGHTS OUT';
  else if(r.time<r.until) {msg=r.popup;color='#62ffed';}
  else if(r.chain>.2) msg=`DRIFT · ${r.chain.toFixed(1)} s`;
  else if(r.time<1 && !r.auto) {msg='GO!';color='#79ffa0';}
  else if(p.pitting) msg=p.stopTime && !p.serviced ? `CHANGING TYRES  ${(2.5-p.stopTime).toFixed(1)} s`:'PIT LANE  ·  60 KM/H';
  else if(p.ghost>0) msg='REJOINING  ·  GHOST';
  else if(p.speed>targetSpeed(p.s+25)+4) {msg='BRAKE';color='#ff613a';}
  else if(r.time-p.splitAt<2.4) {
    msg=`S${p.sector||3}   ${clock(p.split)}`;
    color=p.purple?'#dc93ff':p.personal?'#85ff9c':'white';
  } else if(p.request) msg=`BOX THIS LAP  ·  ${p.next} TYRES`;
  else if(Math.abs(p.speed)<1 && !r.auto) msg='W / ↑  ·  DRIVE';
  text('notice',msg);
  $('notice').style.color=color;
}
export function results(r) {
  text('finish',`Finished P${r.player.rank}`);
  $('standings').innerHTML='<div><b>POS</b><b>CAR</b><b>GAP</b><b>BEST</b><b>KM/H</b></div>'+r.order.map(c=>
    `<div class="${c.id===0?'you':''}"><b>${c.rank}</b><b>${c.code}</b><b>${c.rank===1?clock(c.finished):c.finished?`+${(c.finished-r.order[0].finished).toFixed(2)}`:`L${c.lap}`}</b><b>${clock(c.best)}</b><b>${Math.round(c.top*3.6)}</b></div>`).join('');
}
