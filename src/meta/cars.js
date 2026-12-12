export const cars=[
  ['Apex Spark','D',60,60,60,60],['Vortex GT','D',68,62,59,65],['Pulse Mini','D',59,70,73,64],
  ['Nimbus S','C',71,72,70,68],['Orbit RS','C',75,69,73,75],['Zenit R','C',73,76,77,72],
  ['Vega Hyperion','B',81,81,74,83],['Ion Phantom','B',80,83,85,80],['Solar ApexOne','A',88,87,85,89]
].map(([name,tier,...stats],id)=>({id,name,tier,stats}));

export const ratings=(id,level)=>cars[id].stats.map(n=>Math.min(100,Math.round(n*(1+.015*(level-1)))));
export function tune(id,level=1) {
  const [speed,accel,handling,nitro]=ratings(id,level);
  return {speed:1+(speed-60)*.003,accel:1+(accel-60)*.005,
    handling:1+(handling-60)*.003,nitro:1+(nitro-60)*.02};
}
