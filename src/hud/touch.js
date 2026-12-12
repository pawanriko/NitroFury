// Touch buttons only on coarse-pointer devices; keyboard path untouched.
export function createTouch(enabled) {
  const state={steer:0,gas:false,brake:false,nitro:false};
  const box=document.createElement('div');
  box.id='touch';
  box.hidden=true;
  document.getElementById('race').append(box);
  function bind(el,set) {
    const on=e=>{e.preventDefault();set(true);el.classList.add('down');};
    const off=e=>{e.preventDefault();set(false);el.classList.remove('down');};
    el.addEventListener('pointerdown',on);
    el.addEventListener('pointerup',off);
    el.addEventListener('pointercancel',off);
    el.addEventListener('pointerleave',off);
    el.addEventListener('contextmenu',e=>e.preventDefault());
  }
  function button(text,cls,set) {
    const b=document.createElement('button');
    b.textContent=text;b.className=cls;
    bind(b,set);
    box.append(b);
    return b;
  }
  button('◀','tbtn left',v=>state.steer=v?-1:(state.steer>0?1:0));
  button('▶','tbtn left',v=>state.steer=v?1:(state.steer<0?-1:0));
  button('NITRO','tbtn nitro',v=>state.nitro=v);
  button('BRAKE','tbtn brake',v=>state.brake=v);
  button('GAS','tbtn gas',v=>state.gas=v);
  function refresh() {
    box.hidden=!(enabled()&&matchMedia('(pointer: coarse)').matches);
    if(box.hidden) Object.assign(state,{steer:0,gas:false,brake:false,nitro:false});
  }
  refresh();
  return {state,refresh};
}
