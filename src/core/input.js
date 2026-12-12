export function bindInput(changeCamera,recenter) {
  const held=new Set();
  const control={steer:0,throttle:0,brake:0};
  const debug=document.querySelector('#debug');
  function key(event) {
    if(event.ctrlKey || event.altKey || event.metaKey) return;
    const code=event.code;
    if(code==='Tab' || code.startsWith('Arrow')) event.preventDefault();
    if(event.type==='keydown') {
      if(event.repeat) return;
      held.add(code);
      if(code==='KeyC') changeCamera();
      if(code==='KeyX') recenter();
    } else held.delete(code);
    debug.hidden=!held.has('Tab');
    control.steer=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
    control.throttle=Number(held.has('KeyW')||held.has('ArrowUp'));
    control.brake=Number(held.has('KeyS')||held.has('ArrowDown'));
  }
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',()=>{
    held.clear();
    control.throttle=control.brake=control.steer=0;
    debug.hidden=true;
  });
  return control;
}
