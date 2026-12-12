const debug = document.querySelector('#debug');
const speed = document.querySelector('#speed');
const bar = document.querySelector('i');
let previous, frames = 0, elapsed = 0, cpu = 0;

export function updateHud(v, dt, simMs, stats) {
  const kmh = Math.round(Math.abs(v)*3.6);
  if (kmh !== previous) {
    previous = kmh;
    speed.textContent = kmh;
    bar.style.transform = `scaleX(${Math.min(1,kmh/250)})`;
  }
  frames++;
  elapsed += dt;
  cpu += simMs;
  if (elapsed >= .5) {
    debug.textContent = `${(frames/elapsed).toFixed(1)} FPS   ${(elapsed*1000/frames).toFixed(1)} ms\n${stats.calls} calls   ${stats.triangles} tris\nsim ${(cpu/frames).toFixed(2)} ms`;
    frames = elapsed = cpu = 0;
  }
}
