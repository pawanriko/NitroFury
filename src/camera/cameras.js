import {Vector3} from 'three';

const eye=new Vector3(), target=new Vector3(), previous=new Vector3();
export function updateCamera(camera,car,mode,dt) {
  if(mode==='menu') {
    const portrait=camera.aspect<1;
    const dist=Math.max(1,2.05/camera.aspect);
    const x=Math.sin(car.yaw+.82),z=Math.cos(car.yaw+.82);
    eye.set(x*6.7*dist,1.68,z*6.7*dist).add(car.pos);
    target.copy(car.pos);target.y+=.56;
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.fov=44;
    camera.setViewOffset(camera.aspect,1,portrait?0:-camera.aspect*.175,portrait?-.14:-.045,camera.aspect,1);
    return;
  }
  if(camera.view?.enabled) camera.clearViewOffset();
  const fraction=Math.min(1,Math.abs(car.speed)/70);
  const x=Math.sin(car.yaw), z=Math.cos(car.yaw);
  const cockpit=mode==='cockpit', wide=mode==='wide'||mode==='grid';
  const rear=mode==='rear';
  const pod=mode==='tvpod';
  const back=rear ? 2.5 : pod ? .9 : cockpit ? -.17 : wide ? 16 : 6.25+fraction*.75;
  const side=wide ? 9 : 0;
  eye.set(side*z-back*x,cockpit ? 1.01 : pod ? 1.51 : wide ? 12 : 2.23,-side*x-back*z).add(car.pos);
  // Follow forward motion directly so damping only smooths changes in direction.
  if(dt) camera.position.sub(previous).add(car.pos);
  previous.copy(car.pos);
  camera.position.lerp(eye,dt && !cockpit && !pod ? 1-Math.exp(-dt*18) : 1);
  target.set(11*x,cockpit ? .36 : wide ? -4 : -.35,11*z);
  if(rear) target.set(-18*x,.5,-18*z);
  target.add(car.pos);
  camera.lookAt(target);
  camera.userData.kick=dt?(camera.userData.kick||0)+((car.boost?6:0)-(camera.userData.kick||0))*(1-Math.exp(-dt*10)):0;
  const fov=(wide ? 52 : 62)+fraction*8+camera.userData.kick;
  if(camera.fov!==fov) {
    camera.fov=fov;
    camera.updateProjectionMatrix();
  }
}
