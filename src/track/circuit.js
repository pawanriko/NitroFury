import {Vector3} from 'three';
import {active} from './catalog.js';

const curve=active.path;
export const drsZones=active.zones;
export const SAMPLE_STEP_M = 5;
export const trackLength = curve.getLength();
export const sectorBoundaries=[trackLength*.34,trackLength*.67,trackLength];
export const deltaS=(a,b)=>((a-b+1.5*trackLength)%trackLength)-trackLength/2;
export const sampleCount = Math.ceil(trackLength/SAMPLE_STEP_M);
const step = trackLength/sampleCount;
const wrap = i => (i%sampleCount+sampleCount)%sampleCount;
const points = curve.getSpacedPoints(sampleCount);
const tangents = points.map((p,i) => new Vector3().subVectors(points[wrap(i+1)],points[wrap(i-1)]).normalize());
function sample(data,s,out) {
  const i = wrap(s/step), j = Math.floor(i);
  return out.copy(data[j]).lerp(data[j+1],i-j);
}
export function getCentre(s,out) {
  sample(points,s,out);
  out.y=getCentreY(s);
  return out;
}
export const getTangent = (s,out) => sample(tangents,s,out).normalize();
export function getCentreY(s) {
  const u=2*Math.PI*s/trackLength;
  return active.elevation*(1-Math.cos(u))*(1+.7*Math.sin(3*u));
}
export const getHalfWidth = () => 7.5;
export const barrierD = () => 11.9;
export const surfaceAt = () => 'asphalt';
const tmp = new Vector3();
export function getNormalLeft(s,out) {
  getTangent(s,out);
  return out.set(out.z,0,-out.x);
}
export function headingAt(s) {
  getTangent(s,tmp);
  return Math.atan2(tmp.x,tmp.z);
}
export function getCurvature(s) {
  const angle = headingAt(s+step)-headingAt(s-step);
  return Math.sin(angle)/(2*step);
}
export function project(pos,hintS,out) {
  const first = hintS == null ? 0 : Math.floor(hintS/step)-4;
  const end = hintS == null ? sampleCount : first+9;
  let best = Infinity, closestX=0, closestZ=0;
  for (let i=first; i<end; i++) {
    const j=wrap(i), a=points[j], b=points[j+1];
    const x=b.x-a.x, z=b.z-a.z;
    const u=Math.max(0,Math.min(1,((pos.x-a.x)*x+(pos.z-a.z)*z)/(x*x+z*z)));
    const dx=pos.x-a.x-u*x, dz=pos.z-a.z-u*z;
    const dist=dx*dx+dz*dz;
    if (dist<best) {
      best=dist;
      out.s=((j+u)*step)%trackLength;
      closestX=dx; closestZ=dz;
    }
  }
  getNormalLeft(out.s,tmp);
  out.d=closestX*tmp.x+closestZ*tmp.z;
  return out;
}
