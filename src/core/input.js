export function bindInput(action) {
  const held=new Set();
  const control={steer:0,throttle:0,brake:0};
  const debug=document.querySelector('#debug');
  function key(event) {
    // A key released while Alt/Ctrl/Meta is held must still clear the held set.
    if(event.type==='keydown' && (event.ctrlKey || event.altKey || event.metaKey)) return;
    const code=event.code;
    if(event.type==='keydown' && (event.target.tagName==='SELECT' || event.target.tagName==='INPUT') && code!=='Escape') return;
    if(event.type==='keydown' && event.target.tagName==='BUTTON' && code==='Enter') return;
    if(code==='Tab' || code.startsWith('Arrow')) event.preventDefault();
    if(event.type==='keydown') {
      if(event.repeat) return;
      held.add(code);
      action(code);
      if(code==='KeyF') control.drs=true;
      if(code==='KeyE'||code==='ShiftRight') control.shift=1;
      if(code==='KeyQ'||code==='ShiftLeft') control.shift=-1;
    } else held.delete(code);
    debug.hidden=!held.has('Tab');
    control.kbSteer=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
    control.steer=control.kbSteer;
    control.throttle=Number(held.has('KeyW')||held.has('ArrowUp'));
    control.brake=Number(held.has('KeyS')||held.has('ArrowDown'));
    control.kbErs=held.has('KeyR');
    control.ersDeploy=control.kbErs;
    control.drift=held.has('Space');
    control.lookBack=held.has('KeyV');
    control.reset=held.has('KeyX');
  }
  function clear() {
    held.clear();
    control.drift=control.reset=control.lookBack=control.ersDeploy=control.drs=false;
    control.shift=0;
    control.throttle=control.brake=control.steer=control.kbSteer=0;control.kbErs=false;
    debug.hidden=true;
  }
  control.clear=clear;
  window.addEventListener('keydown',key);
  window.addEventListener('keyup',key);
  window.addEventListener('blur',clear);
  return control;
}
