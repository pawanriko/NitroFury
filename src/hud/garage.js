import {cars,ratings} from '../meta/cars.js';
import {purchase,prices,upgrade,upgradeCost} from '../meta/economy.js';
import {paints} from '../car/chassis.js';

export function garage(p,wallet,preview) {
  const $=id=>document.getElementById(id);
  if(!p.ownedCars.includes(p.selected)||!cars[p.selected]) p.selected=0;
  const owned=id=>p.ownedCars.includes(id);
  const color=id=>paints[p.paint[id]]?p.paint[id]:id;
  let current=p.selected;
  function render(id) {
    current=id;
    const c=cars[id];
    $('ride').textContent=`Garage · ${cars[p.selected].name}`;
    $('vehicle').innerHTML=cars.map(v=>`<option value="${v.id}" ${owned(v.id)?'':'disabled'}>${v.tier} / ${v.name}</option>`).join('');
    $('vehicle').value=p.selected;
    $('fleet').innerHTML=cars.map(v=>`<button aria-pressed="${v.id===id}" data-car="${v.id}">
      <svg viewBox="0 0 100 27"><path style="fill:${owned(v.id)?paints[color(v.id)]:'#51586a'}" d="M3 20V9h14L35 ${v.id%3+1}h23l19 9 18 3 3 8H3Z"/><circle cx="21" cy="20" r="6"/><circle cx="78" cy="20" r="6"/></svg>${v.tier} · ${v.name}</button>`).join('');
    const level=p.carLevels[id]??1,cost=upgradeCost(level);
    const next=ratings(id,level+1);
    $('model').textContent=`${c.name} / ${c.tier} · LV ${level}`;
    $('stats').innerHTML=ratings(id,level).map((n,i)=>`<label>${['Speed','Acceleration','Handling','Nitro'][i]} ${n}${level<10&&owned(id)?' → '+next[i]:''}<meter max="100" value="${n}"></meter></label>`).join('');
    $('upgrade').hidden=!owned(id);
    $('upgrade').textContent=level===10?'Max level':`Upgrade · ◉ ${cost}`;
    $('upgrade').disabled=p.coins<cost;
    $('paint').innerHTML=owned(id)?paints.map((hex,i)=>`<button data-color="${i}" style="background:${hex}" aria-label="Paint ${i+1}" aria-pressed="${color(id)===i}"></button>`).join(''):'';
    $('buy').textContent=owned(id)?id===p.selected?'Selected':'Select':`Buy · ◉ ${prices[id]}`;
    $('buy').disabled=id===p.selected||(!owned(id)&&p.coins<prices[id]);
    preview(id,color(id));
  }
  function select(id) {
    if(!owned(id)&&!purchase(p,id)) return;
    p.selected=id;wallet(true);render(id);
  }
  $('vehicle').onchange=()=>select(+$('vehicle').value);
  $('buy').onclick=()=>select(current);
  $('upgrade').onclick=()=>{
    if(upgrade(p,current)) {wallet(true);render(current);}
  };
  $('fleet').onclick=e=>{
    const b=e.target.closest('button');
    if(b) render(+b.dataset.car);
  };
  $('paint').onclick=e=>{
    if(!e.target.matches('button')) return;
    p.paint[current]=+e.target.dataset.color;
    wallet(true);render(current);
  };
  return ()=>render(p.selected);
}
