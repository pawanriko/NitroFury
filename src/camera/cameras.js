import {Vector3} from 'three';

const eye=new Vector3(), target=new Vector3();
export function updateCamera(camera,car,mode,dt) {
  const fraction=Math.min(1,Math.abs(car.speed)/70);
  const x=Math.sin(car.yaw), z=Math.cos(car.yaw);
  const cockpit=mode==='cockpit', wide=mode==='wide'||mode==='grid';
  const back=cockpit ? -.35 : wide ? 14 : 5.35+fraction*.8;
  const side=wide ? 13 : 0;
  eye.set(side*z-back*x,cockpit ? 1.03 : wide ? 9 : 2.3,-side*x-back*z).add(car.pos);
  camera.position.lerp(eye,dt && !cockpit ? 1-Math.exp(-dt*14) : 1);
  target.set(11*x,cockpit ? .36 : wide ? -4 : -.35,11*z).add(car.pos);
  camera.lookAt(target);
  const fov=(wide ? 52 : 62)+fraction*8;
  if(camera.fov!==fov) {
    camera.fov=fov;
    camera.updateProjectionMatrix();
  }
}
