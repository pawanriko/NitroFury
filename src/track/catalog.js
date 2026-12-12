import {CatmullRomCurve3,Vector3} from 'three';

// Landmarks reference control points, not percentages of a different circuit.
export const circuits=[
  {
    id:'mesa', name:'Red Mesa', setting:'Desert sunset', accent:'#ff4b26', elevation:3,
    points:[
      [0,0],[0,200],[0,425],[32,510],[130,555],[225,515],[275,378],
      [375,280],[500,285],[620,410],[740,462],[862,440],[925,330],
      [925,100],[925,-230],[920,-490],[866,-550],[790,-510],[762,-356],
      [693,-280],[590,-298],[518,-440],[500,-663],[416,-755],[260,-750],
      [178,-705],[176,-620],[238,-526],[224,-439],[110,-426],[28,-370],
      [0,-288],[0,-150],
    ],
    turns:[2,6,9,11,15,18,22,25,27,29], straight:[12,15],
  },
  {
    id:'pine', name:'Pine Ridge', setting:'Alpine morning', accent:'#49e0bd', elevation:5.6,
    points:[
      [0,0],[0,175],[0,315],[-44,414],[-154,470],[-295,445],[-352,351],
      [-394,199],[-513,156],[-603,221],[-638,395],[-740,484],[-881,466],
      [-965,375],[-986,172],[-986,-155],[-972,-383],[-887,-474],[-738,-446],
      [-668,-308],[-681,-117],[-595,-47],[-472,-123],[-464,-290],
      [-528,-504],[-466,-653],[-291,-687],[-158,-605],[-121,-480],[-25,-376],
      [0,-266],[0,-130],
    ],
    turns:[2,5,7,10,13,16,20,23,25,27,29], straight:[14,16],
  },
  {
    id:'bay', name:'Neon Bay', setting:'City after dark', accent:'#56c9ff', elevation:1.1,
    points:[
      [0,0],[0,260],[0,590],[41,672],[158,685],[321,685],[405,648],
      [422,535],[422,381],[495,306],[675,299],[747,223],[749,78],
      [749,-256],[745,-659],[692,-744],[538,-749],[301,-748],[229,-671],
      [230,-565],[319,-481],[478,-471],[538,-391],[521,-275],[447,-220],
      [336,-242],[209,-368],[81,-382],[9,-315],[0,-166],
    ],
    turns:[2,5,8,10,14,17,19,21,24,27], straight:[12,14],
  },
];

for(const spec of circuits) {
  const path=new CatmullRomCurve3(spec.points.map(([x,z])=>new Vector3(x,0,z)),true);
  path.arcLengthDivisions=spec.points.length*100;
  const lengths=path.getLengths();
  spec.path=path;
  spec.length=path.getLength();
  spec.braking=spec.turns.map(i=>lengths[i*100]);
  const [begin,end]=spec.straight;
  spec.zones=[[10,spec.braking[0]-75],[lengths[begin*100]+28,lengths[end*100]-95]];
  spec.bounds=path.getPoints(240).reduce((bounds,{x,z})=>{
    bounds.minX=Math.min(bounds.minX,x);bounds.maxX=Math.max(bounds.maxX,x);
    bounds.minZ=Math.min(bounds.minZ,z);bounds.maxZ=Math.max(bounds.maxZ,z);
    return bounds;
  },{minX:0,maxX:0,minZ:0,maxZ:0});
}
const id=new URLSearchParams(globalThis.location?.search).get('track');
export const active=circuits.find(c=>c.id===id) ?? circuits[0];

export function projection(spec,width,height,margin) {
  const {minX,maxX,minZ,maxZ}=spec.bounds;
  const scale=Math.min((width-margin*2)/(maxX-minX),(height-margin*2)/(maxZ-minZ));
  const x=v=>width/2+((minX+maxX)/2-v.x)*scale;
  const y=v=>height/2+((minZ+maxZ)/2-v.z)*scale;
  return {x,y};
}
