import {active,circuits,projection} from '../track/catalog.js';

export function showCircuits() {
  document.title=`NitroFury — ${active.name}`;
  document.body.dataset.track=active.id;
  document.getElementById('name').textContent=active.name.replace(' ','\n');
  document.getElementById('km').textContent=`${(active.length/1000).toFixed(2)} KM`;
  const selects=document.querySelectorAll('#setup select');
  // Track links reinitialize the WebGL scene. Carry the chosen race setup across.
  for(const el of selects) {
    try {
      const saved=sessionStorage.getItem(`race.${el.id}`);
      if([...el.options].some(option=>option.value===saved)) el.value=saved;
      el.onchange=()=>sessionStorage.setItem(`race.${el.id}`,el.value);
    } catch { /* Defaults when storage is disabled. */ }
  }
  for(const circuit of circuits) {
    const {x,y}=projection(circuit,66,72,5);
    const points=circuit.path.getSpacedPoints(120).map(p=>`${x(p).toFixed(1)},${y(p).toFixed(1)}`).join(' ');
    const link=document.createElement('a');
    link.href=`?track=${circuit.id}`;
    link.style.setProperty('--accent',circuit.accent);
    if(circuit===active) link.setAttribute('aria-current','page');
    link.innerHTML=`<svg viewBox="0 0 66 72" aria-hidden="true"><polygon points="${points}"/></svg>
      <span>${circuit.name}<small>${circuit.setting}</small></span>`;
    document.getElementById('tracks').append(link);
  }
}
