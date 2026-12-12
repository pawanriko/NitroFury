import {trackLength as L,sectorBoundaries,deltaS} from '../track/circuit.js';

export function initTiming(car,progress=0) {
  const sector=progress<sectorBoundaries[0]?0:progress<sectorBoundaries[1]?1:2;
  Object.assign(car,{progress,lap:1,sector,sectorStart:0,lapStart:0,best:Infinity,
    split:0,splitAt:-10,sectorBests:[Infinity,Infinity,Infinity],resetThisLap:false,partial:progress>0,finished:0});
}

export function advance(car,previous,time,dt,laps) {
  const distance=deltaS(car.s,previous);
  car.progress+=distance;
  const line=(car.lap-1)*L+sectorBoundaries[car.sector];
  if(car.finished || distance<=0 || car.progress<line) return;
  const crossing=time-dt*(car.progress-line)/distance;
  const partial=car.partial;
  car.partial=false;
  car.split=partial?0:crossing-car.sectorStart;
  car.splitAt=car.sectorStart=crossing;
  if(partial) car.splitAt=-10;
  else {
    car.personal=car.split<car.sectorBests[car.sector];
    if(car.personal) car.sectorBests[car.sector]=car.split;
  }
  if(++car.sector===3) {
    car.lastLap=crossing-car.lapStart;
    if(!car.resetThisLap && !partial) car.best=Math.min(car.best,car.lastLap);
    car.lapStart=crossing;
    car.sector=0;
    car.resetThisLap=false;
    if(car.lap===laps) car.finished=crossing;
    else car.lap++;
  }
}

export function clock(seconds) {
  if(!Number.isFinite(seconds)) return '—';
  const ms=Math.round(seconds*1000);
  return `${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}.${String(ms%1000).padStart(3,'0')}`;
}
