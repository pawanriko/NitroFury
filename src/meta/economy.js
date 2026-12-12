export const profileKey='apex-gp.profile.v1';
export const xpStep=300;
export const closePass=5;
export const driftPay=seconds=>Math.min(60,Math.floor(seconds*10));
export const upgradeCost=level=>level>=10?Infinity:100+level*45;
export function upgrade(p,id) {
  const level=p.carLevels[id]??1,cost=upgradeCost(level);
  if(!p.ownedCars.includes(id)||p.coins<cost) return false;
  p.coins-=cost;p.carLevels[id]=level+1;
  return true;
}
export const prices=[0,400,650,900,1200,1500,1900,2300,2900];
export function purchase(p,id) {
  if(!Number.isInteger(id)||!Number.isFinite(prices[id])||p.coins<prices[id]||p.ownedCars.includes(id)) return false;
  p.coins-=prices[id];
  p.ownedCars.push(id);
  return true;
}
export function profile(storage) {
  const p={coins:0,xp:0,level:1,ownedCars:[0],selected:0,carLevels:{},paint:{},
    careerStars:{},bestByTrack:{},claimedLevelRewards:[],wins:{}};
  try {
    const data=JSON.parse((storage??localStorage).getItem(profileKey));
    if(data && Number.isSafeInteger(data.coins) && data.coins>=0 &&
       Number.isSafeInteger(data.xp) && data.xp>=0 && Array.isArray(data.ownedCars) &&
       data.ownedCars.includes(0) && Array.isArray(data.claimedLevelRewards)) {
      Object.assign(p,data);
      p.level=1+Math.floor(p.xp/xpStep);
    }
  } catch { /* No usable save. */ }
  return p;
}
export function saveProfile(p) {
  try {localStorage.setItem(profileKey,JSON.stringify(p));return true;}
  catch {return false;}
}
export function reward(p,race,id) {
  if(race.paid || race.state!=='FINISHED' || race.auto || race.cars.length<2) return;
  race.paid=true;
  const points=21-race.player.rank;
  const xp=30+points*4;
  const first=p.wins[id]?0:250;
  p.wins[id]=true;
  p.xp+=xp;
  let bonus=0;
  while(p.level<1+Math.floor(p.xp/xpStep)) {
    p.level++;
    if(!p.claimedLevelRewards.includes(p.level)) {
      bonus+=200;
      p.claimedLevelRewards.push(p.level);
    }
  }
  const finish=100+points*25;
  const coins=finish+first+bonus+race.style;
  p.coins+=coins;
  return {coins,xp,finish,first,bonus};
}
