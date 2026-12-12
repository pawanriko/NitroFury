import {cars} from './cars.js';
export const events=Array.from({length:12},(_,i)=>({
  id:i,track:['mesa','pine','bay'][i%3],tier:'DCBA'[Math.floor(i/3)],
  laps:[1,1,1,2,2,2,3,3,3,4,4,5][i],pace:.68+i*.025,speed:150+i*8,
  stars:i*2
}));
export const total=p=>events.reduce((n,e)=>n+(p.careerStars[e.id]||0),0);
export function eligible(p,e) {
  return total(p)>=e.stars && 'DCBA'.indexOf(cars[p.selected].tier)>='DCBA'.indexOf(e.tier);
}
export function grade(p,e,car) {
  const stars=Number(car.rank<=3)+Number(car.top*3.6>=e.speed)+Number(!car.usedReset);
  p.careerStars[e.id]=Math.max(stars,p.careerStars[e.id]||0);
  return stars;
}
