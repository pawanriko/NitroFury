import {deltaS} from '../track/circuit.js';

export function sampleAt(samples,t) {
  if(!samples?.length||t<0||t>samples.at(-1)[0]) return null;
  let i=0;
  while(i<samples.length-1&&samples[i+1][0]<t) i++;
  const a=samples[i],b=samples[i+1]||a;
  const f=b[0]>a[0]?(t-a[0])/(b[0]-a[0]):0;
  return [a[1]+deltaS(b[1],a[1])*f,a[2]+(b[2]-a[2])*f];
}
