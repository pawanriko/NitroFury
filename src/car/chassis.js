import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const paints=['#ff2816','#14d3ce','#273eeb','#ffc01f','#f1f3ff','#6c45ed','#fc5994','#2db366','#ff6605','#60bcff'];
const carbon=0x242632, graphite=0x454754, white=0xfff7e8;
const up=new T.Vector3(0,1,0);
const rubber=new T.MeshPhongMaterial({vertexColors:true,specular:0x252531,shininess:13});
const gloss=new T.MeshPhongMaterial({vertexColors:true,specular:0x91929f,shininess:32,side:T.DoubleSide});

function texture(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
const shade=new T.MeshBasicMaterial({map:texture(128,256,c=>{
  c.scale(1,2);
  const g=c.createRadialGradient(64,64,29,64,64,64);
  g.addColorStop(0,'#070612');g.addColorStop(.62,'#070612ba');g.addColorStop(1,'#07061200');
  c.fillStyle=g;c.fillRect(0,0,128,128);
}),transparent:true,depthWrite:false});
const shadowGeo=new T.PlaneGeometry(3.7,7.4).rotateX(-Math.PI/2);
const wingGeo=new T.BoxGeometry(1.45,.215,.2);
// Restrict the wordmark to the back face of the flap.
for(let i=0;i<20;i++) wingGeo.attributes.uv.setXY(i,.01,.25);
const parts=[];
function paint(geo,color) {
  const rgb=new T.Color(color), data=new Float32Array(geo.attributes.position.count*3);
  for(let i=0;i<data.length;i+=3) rgb.toArray(data,i);
  geo.setAttribute('color',new T.BufferAttribute(data,3));
  parts.push(geo.index ? geo.toNonIndexed() : geo);
}
function merge() {
  const geometry=mergeGeometries(parts);
  parts.length=0;
  return geometry;
}
function box(x,y,z,w,h,l,color,angle=0) {
  paint(new T.BoxGeometry(w,h,l).rotateX(angle).translate(x,y,z),color);
}
function rod(a,b,r,color=carbon) {
  const start=new T.Vector3(...a), end=new T.Vector3(...b);
  const dir=end.clone().sub(start);
  const geo=new T.CylinderGeometry(r,r,dir.length(),7);
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
  paint(geo.translate(...start.lerp(end,.5).toArray()),color);
}
// Cross-sections: longitudinal position, centre height, half width, half height.
function shell(x,sections,color) {
  const geo=new T.PlaneGeometry(1,1,16,sections.length-1);
  sections.forEach(([z,y,w,h],row)=>{
    for(let i=0;i<=16;i++) {
      const a=i*Math.PI/8;
      geo.attributes.position.setXYZ(row*17+i,x+w*Math.cos(a),y+h*Math.sin(a),z);
    }
  });
  geo.computeVertexNormals();
  paint(geo,color);
}
function chassis(color,index,variant) {
  const stripe=index%3===0 ? graphite : index%3===1 ? carbon : white;
  if(variant) {
    const width=.59+variant*.03;
    shell(0,[[-2.15,.48,.61,.15],[-1.18,.51,width,.29],[.2,.48,width,.26],[1.45,.44,width,.22],[2.28,.31,.65,.12]],color);
    for(const side of [-1,1]) {
      for(const z of [-1.71,1.65]) {
        box(side*.86,.758,z,.47,.075,.87,color);
        box(side*.86,.66,z+.46,.47,.19,.13,color,.35);
      }
      box(side*.63,.47,2.24,.35,.065,.1,0xc6faff);
      box(side*.48,.52,-2.16,.4,.064,.08,0xff1810);
      if(variant%2) box(side*.64,.79,-1.25,.055,.47,1.15,stripe,-.32);
    }
    if(variant>2) shell(0,[[-1.4,.74,.45,.05],[-.36,.77,.57,.45],[.08,.77,.51,.41]],0x182534);
  }
  box(0,.105,-.35,1.75,.068,3.13,carbon);
  shell(0,[[-2,.3,.12,.14],[-1.35,.45,.31,.33],[-.53,.5,.39,.42],
    [.5,.49,.37,.29],[1.44,.52,.22,.17],[2.47,.31,.105,.08],[2.5,.3,0,0]],color);
  shell(0,[[-1.94,.54,.035,.02],[-1.34,.68,.16,.2],[-.55,.84,.22,.4],[-.42,.84,.19,.38]],color);
  shell(0,[[-.44,1.07,.15,.145],[-.396,1.07,.125,.12],[-.39,1.07,0,0]],carbon);
  shell(0,[[-.51,.77,.19,.08],[-.24,.76,.314,.107],[.38,.76,.29,.087],[.51,.74,.06,.035]],carbon);
  paint(new T.SphereGeometry(.177,18,12).translate(0,.92,-.075),0xffbd13);
  paint(new T.SphereGeometry(.18,18,5,0,Math.PI*2,1.12,.69).translate(0,.92,-.061),0x152342);
  paint(new T.TorusGeometry(.34,.026,6,22,Math.PI).rotateX(Math.PI/2).scale(1,1,1.45).translate(0,1.13,.015),carbon);
  rod([0,1.13,.51],[0,.72,.63],.014);
  rod([0,.64,-1.96],[0,1,-1.96],.037);
  box(0,.78,-2.08,1.52,.064,.37,carbon,.18);
  box(0,.49,-2,1.37,.04,.28,graphite,.23);
  box(0,.335,-2.04,.15,.19,.075,0xff1000);
  box(0,.23,-2,1.23,.06,.43,carbon,.25);
  for(let i=0;i<3;i++) box(0,.12+i*.065,2.49-i*.135,1.98,.038,.19,i===1?color:carbon,.25);
  for(const side of [-1,1]) {
    const x=side*.525;
    shell(x,[[-1.55,.25,.045,.06],[-.98,.32,.2,.16],[-.77,.4,.265,.23],[-.32,.415,.322,.25],
      [.34,.48,.315,.23],[.49,.49,.24,.155],[.505,.49,0,0]],color);
    box(x,.498,.49,.4,.197,.055,carbon);
    rod([side*.34,1.13,.015],[side*.295,.75,-.44],.032);
    rod([side*.34,.67,.35],[side*.72,.8,.32],.016);
    box(side*.71,.804,.32,.198,.086,.11,color);
    box(side*.71,.804,.26,.172,.063,.012,0x798597);
    box(side*.755,.796,-2.06,.049,.59,.47,color);
    for(let i=0;i<3;i++) box(side*.782,.68+i*.057,-2.09,.009,.023,.34,carbon,-.1);
    box(side*.98,.23,2.36,.046,.28,.54,color);
    box(side*.86,.167,-.39,.041,.095,2.41,graphite);
    rod([side*.82,.385,.24],[side*.689,.29,-1.17],.056,stripe);
    rod([side*.811,.367,.24],[side*.689,.268,-1.17],.018,white);
    rod([side*.25,.66,1.1],[side*.104,.366,2.4],.022,stripe);
    rod([side*.33,.682,.77],[side*.205,.656,1.54],.013,white);
    for(let i=0;i<7;i++) box(side*.567,.65-i*.012,-.19-i*.077,.24,.016,.033,carbon,-.15);
    for(let i=0;i<4;i++) box(side*(.19+i*.15),.156,-1.99,.026,.19,.52,carbon);
    for(const z of [1.65,-1.71]) {
      for(const h of [.22,.48]) for(const dz of [-.49,.49])
        rod([side*.17,h,z+dz],[side*.86,h*.8+.09,z],.024);
      rod([side*.14,.66,z],[side*.86,.22,z],.022,graphite);
    }
  }
  const geo=merge();
  // Decals share the body draw using a small atlas projected onto the sidepods.
  const {position,uv}=geo.attributes;
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    if(Math.abs(x)>.46 && y>.18 && z> -1.5 && z<.5) {
      uv.setXY(i,.5-Math.sign(x)*(z+.24)*.59,.5+(y-.503)*2.42);
    } else uv.setXY(i,.02,.02);
  }
  return geo;
}

const tyres=new Map(), bodies=new Map();
function distanceBody(color) {
  box(0,.16,0,1.74,.12,3.8,carbon);
  box(0,.405,-.15,1.49,.42,1.95,color);
  box(0,.49,.99,.42,.28,2.75,color);
  box(0,.72,-.86,.36,.54,1.23,color);
  box(0,.89,0,.32,.33,.35,0xf6af13);
  box(0,.21,2.42,1.99,.14,.41,carbon);
  box(0,.61,-2.03,.13,.68,.16,graphite);
  box(0,.91,-2.08,1.55,.32,.26,carbon);
  for(const side of [-1,1]) {
    box(.765*side,.87,-2.08,.04,.48,.42,color);
    for(const z of [-1.71,1.65]) paint(new T.CylinderGeometry(.36,.36,.4,10).rotateZ(Math.PI/2).translate(side*.86,.36,z),carbon);
  }
  return merge();
}
const distantTyres=[.34,.428].map(width=>new T.CylinderGeometry(.36,.36,width,12).rotateZ(Math.PI/2));
const distantRubber=new T.MeshLambertMaterial({color:0x272632});
function wheel(compound,rear) {
  const key=compound+rear;
  if(!tyres.has(key)) {
    const w=rear?.214:.17;
    const profile=[[.25,-w],[.332,-w],[.354,-w+.016],[.36,-w+.045],[.361,0],[.36,w-.045],[.354,w-.016],[.332,w],[.25,w]];
    paint(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),28).rotateZ(Math.PI/2),0x33313a);
    paint(new T.CylinderGeometry(.258,.258,w*2,28).rotateZ(Math.PI/2),carbon);
    for(const s of [-1,1]) {
      for(const r of [.268,.314]) paint(new T.TorusGeometry(r,.006,4,28).rotateY(Math.PI/2)
        .translate(s*w,0,0),{S:0xff3121,M:0xffbe17,H:white}[compound]);
      paint(new T.TorusGeometry(.217,.012,4,28).rotateY(Math.PI/2).translate(s*w,0,0),graphite);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        rod([s*w,0,0],[s*w,.207*Math.sin(a),.207*Math.cos(a)],.012,graphite);
      }
    }
    paint(new T.CylinderGeometry(.067,.067,2*w+.04,10).rotateZ(Math.PI/2),0x989799);
    tyres.set(key,merge());
  }
  return tyres.get(key);
}

export function createCar(index=0,variant=0,paintId=index%10) {
  const color=paints[paintId],key=`${variant}:${color}`;
  if(!bodies.has(key)) {
    const material=gloss.clone();
    material.map=texture(512,256,c=>{
      c.fillStyle='white';c.fillRect(0,0,512,256);
      c.fillStyle='#171725';c.textAlign='center';c.font='italic 1000 83px Arial';
      c.fillText(['VOLT','ORBIT','ION','ZENIT','NORTH','VEGA','NOVA','KINETIC','PULSE','AIR'][index%10],256,157,288);
    });
    bodies.set(key,{geo:chassis(color,index,variant),material,far:distanceBody(color)});
  }
  const model=new T.Group();
  model.scale.z=1+(variant%3)*.025;
  const {geo,material,far}=bodies.get(key);
  const body=new T.Mesh(geo,material);
  model.add(body);
  const wheels=[];
  for(const z of [1.65,-1.71]) for(const side of [-1,1]) {
    const mesh=new T.Mesh(wheel('M',z<0),rubber);
    mesh.position.set(side*.875,.36,z);
    mesh.rotation.order='YXZ';
    wheels.push(mesh);
    model.add(mesh);
  }
  const flap=new T.Mesh(wingGeo,new T.MeshPhongMaterial({map:texture(512,80,c=>{
    c.fillStyle='#141622';c.fillRect(0,0,512,80);
    c.fillStyle=color;c.fillRect(0,0,512,8);
    c.fillStyle='white';c.font='italic 900 60px Arial';c.textAlign='center';
    c.fillText(`NITRO / FURY   ${String(index+1).padStart(2,'0')}`,256,65,480);
  })}));
  flap.position.set(0,.963,-2.16);
  flap.scale.x=1+variant*.025;
  const shadow=new T.Mesh(shadowGeo,shade);
  shadow.position.set(-.075,.032,-.1);
  model.add(flap,shadow);
  for(const part of model.children) part.castShadow=part!==shadow;
  let compound='M',simplified=false,farAway=false,distant=false;
  model.sync=(car,slope,distance)=>{
    if(distance>48*48) farAway=true; else if(distance<42*42) farAway=false;
    if(distance>14*14) distant=true; else if(distance<11*11) distant=false;
    model.position.copy(car.pos);
    model.rotation.set(-slope,car.yaw,0,'YXZ');
    if(farAway===flap.visible) {
      body.geometry=farAway?far:geo;
      body.material=farAway?gloss:material;
      flap.visible=!farAway;
      for(const w of wheels) w.visible=!farAway;
    }
    if(farAway) return;
    flap.rotation.x=car.drsOpen ? -1.38 : -.15;
    for(let i=0;i<4;i++) {
      if(compound!==car.compound || simplified!==distant) {
        wheels[i].geometry=distant?distantTyres[Number(i>=2)]:wheel(car.compound,i>=2);
        wheels[i].material=distant?distantRubber:rubber;
      }
      wheels[i].rotation.x=car.wheelAngle;
      if(i<2) wheels[i].rotation.y=-car.steerVisual;
    }
    compound=car.compound;
    simplified=distant;
  };
  return model;
}
