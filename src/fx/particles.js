import * as T from 'three';
import {createRng} from '../core/rng.js';

export function createSparks(scene) {
  const {range}=createRng(112);
  const geo=new T.BufferGeometry();
  const count=80;
  const points=new T.BufferAttribute(new Float32Array(count*6),3);
  const speed=new Float32Array(count*3);
  const life=new Float32Array(count);
  geo.setAttribute('position',points);
  const sparks=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffcd57,toneMapped:false}));
  sparks.frustumCulled=false;
  scene.add(sparks);
  return (car,dt)=>{
    if(dt<=0) {life.fill(0);sparks.visible=false;return;}
    let emit=car.impact>0 ? 4 : 0;
    let active=false;
    for(let i=0;i<count;i++) {
      const k=i*3, j=i*2;
      if(life[i]<=0 && emit>0) {
        emit--;
        life[i]=range(.1,.36);
        points.setXYZ(j,car.pos.x+range(-.8,.8),car.pos.y+.2,car.pos.z);
        speed[k]=range(-5,5);speed[k+1]=range(1,5);speed[k+2]=range(-5,5);
      }
      if(life[i]<=0) continue;
      active=true;
      life[i]-=dt;
      points.copyAt(j+1,points,j);
      if(life[i]>0) {
        speed[k+1]-=dt*19;
        for(let a=0;a<3;a++) points.array[j*3+a]+=speed[k+a]*dt;
      }
    }
    sparks.visible=active;
    if(active) points.needsUpdate=true;
  };
}
