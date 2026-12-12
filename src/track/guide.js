import * as T from 'three';
import * as track from './circuit.js';
import {targetSpeed} from '../ai/opponents.js';

export function createGuide(scene) {
  const marker=new T.BufferGeometry();
  marker.setAttribute('position',new T.Float32BufferAttribute([
    -.6,0,-.8, 0,0,.5, .6,0,-.8, 0,0,-.22
  ],3));
  marker.setIndex([0,1,3,1,2,3]);
  const arrows=new T.InstancedMesh(marker,new T.MeshBasicMaterial({
    transparent:true,opacity:.67,side:T.DoubleSide,depthWrite:false,toneMapped:false
  }),28);
  arrows.frustumCulled=false;
  scene.add(arrows);
  const obj=new T.Object3D(),left=new T.Vector3(),color=new T.Color();
  let last=-Infinity;
  return (p,enabled)=>{
    arrows.visible=enabled && !p.pitting;
    if(!arrows.visible) return;
    const origin=Math.floor(p.s/6)*6;
    if(origin!==last) {
      last=origin;
      for(let i=0;i<arrows.count;i++) {
        const s=origin+12+i*6;
        track.getCentre(s,obj.position).addScaledVector(track.getNormalLeft(s,left),Math.max(-1.7,Math.min(1.7,track.getCurvature(s)*145)));
        obj.position.y+=.035;
        obj.rotation.set(-(track.getCentreY(s+1)-track.getCentreY(s-1))/2,track.headingAt(s),0,'YXZ');
        obj.updateMatrix();
        arrows.setMatrixAt(i,obj.matrix);
      }
      arrows.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<arrows.count;i++) {
      const excess=p.speed-targetSpeed(origin+12+i*6);
      arrows.setColorAt(i,color.set(excess>1?0xff290e:excess>-7?0xffc52b:0x48eabe));
    }
    arrows.instanceColor.needsUpdate=true;
  };
}
