import * as T from 'three';
import {createRng} from '../core/rng.js';
import * as track from './circuit.js';
import {active} from './catalog.js';

function surface(width,height,draw,cutout=false) {
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=cutout?1:2;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:cutout?.32:0,toneMapped:false});
}
function label(text,background='#181925',ink='#fff') {
  return surface(512,88,c=>{
    c.fillStyle=background;c.fillRect(0,0,512,88);
    c.fillStyle=ink;c.textAlign='center';c.font='italic 1000 60px Arial';
    c.fillText(text,256,66,470);
  });
}
const signs=[label('NITRO / FURY'),label('VELOCITY','#fa3a1d'),label('ORBIT','#003e50','#66ffed')];
const boards=['150','100','50','DRS'].map(text=>surface(128,96,c=>{
  c.fillStyle='#f8f6ec';c.fillRect(0,0,128,96);
  c.fillStyle='#12131d';c.textAlign='center';c.font='900 58px Arial';c.fillText(text,64,69,113);
}));

export function addScenery(scene,quality) {
  const {range,int}=createRng(765);
  const night=active.id==='bay',pine=active.id==='pine';
  const facade=night && surface(256,512,c=>{
    c.fillStyle='#0d1027';c.fillRect(0,0,256,512);
    for(let y=8;y<512;y+=12) for(let x=6;x<254;x+=10) {
      c.fillStyle=['#263d63','#192442','#172043','#ffc486','#83cafc','#213055'][int(0,6)];
      c.fillRect(x,y,7,6);
    }
    c.fillStyle='#5ddfff';c.fillRect(0,0,256,4);
    for(let x=0;x<256;x+=64) c.fillRect(x,0,1,512);
  });
  const crowd=surface(1024,256,c=>{
    c.fillStyle='#393744';c.fillRect(0,0,1024,256);
    for(let y=0;y<256;y+=22) for(let x=0;x<1024;x+=13) {
      c.fillStyle=['#f6d0ae','#ff6831','#4a5777','#bbb5b0','#c82e16','#f7bc2b','#222133'][int(0,7)];
      c.fillRect(x,y+7,11,14);
      c.fillStyle='#2a2531';c.fillRect(x+2,y+3,7,6);
    }
  });
  crowd.map.wrapS=crowd.map.wrapT=T.RepeatWrapping;
  const net=surface(256,128,c=>{
    c.strokeStyle='#2c2933';c.lineWidth=1.8;
    for(let x=-128;x<400;x+=12) {
      c.moveTo(x,0);c.lineTo(x+128,128);c.moveTo(x,0);c.lineTo(x-128,128);
    }
    c.stroke();
  },true);
  const tree=surface(256,384,c=>{
    c.fillStyle='#463932';
    c.fillRect(123,130,11,254);
    if(pine) {
      for(let i=0;i<190;i++) {
        const w=(7+i*.51)*range(.35,1.05)*(i%2?1:-1), y=7+i*1.64;
        c.fillStyle=['#163d39','#26554a','#1d473c','#103632','#346451'][int(0,5)];
        for(let j=0;j<70;j++) {
          const t=j/70,x=128+t*w,b=y+t*(8+Math.abs(w)*.33);
          c.fillRect(x+range(-4,3),b+range(-5,4),range(2,6),range(4,15));
          if(j%3===0) {
            c.fillStyle=t>.75?'#3c6c55':'#204d42';
            c.fillRect(x,b-4,3,7);
          }
        }
      }
      return;
    }
    for(let i=0;i<130;i++) {
      const y=range(21,268),x=128+range(-1,1)*Math.pow(y,.78);
      c.fillStyle=y>190?'#2e3528':'#444d2b';
      c.beginPath();c.ellipse(x,y,range(12,33),range(18,34),0,0,Math.PI*2);c.fill();
      for(let j=0;j<100;j++) {
        c.fillStyle=['#495331','#363d2a','#4b5027','#716737','#77763c'][int(0,5)];
        c.fillRect(x+range(-33,33),y+range(-30,24),range(2,8),range(2,8));
      }
    }
  },true);
  const box=new T.BoxGeometry(),plane=new T.PlaneGeometry();
  const rock=new T.DodecahedronGeometry(.5);
  const matte=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial({color:night?0xe6fbff:0xffedb9});
  const neon=new T.MeshBasicMaterial({toneMapped:false});
  const batches=new Map(), dummy=new T.Object3D(), left=new T.Vector3();
  function add(s,d,height,w,h,l,color,shape=box,mat=matte,yaw=0,tilt=0) {
    track.getCentre(s,dummy.position).addScaledVector(track.getNormalLeft(s,left),d);
    dummy.position.y+=height;
    dummy.rotation.set(tilt,track.headingAt(s)+yaw,0,'YXZ');
    dummy.scale.set(w,h,l);
    dummy.updateMatrix();
    const sector=Math.floor((s+track.trackLength)%track.trackLength/275);
    const key=`${shape.id}:${mat.id}:${sector}`;
    if(!batches.has(key)) batches.set(key,{shape,mat,items:[]});
    batches.get(key).items.push([dummy.matrix.clone(),color]);
  }
  const steel=0x565363, ivory=0xc8c1b4, dark=0x30303c,glass=0x35475b;
  const [backStart,backEnd]=active.zones[1];
  const stands=[[-205,186,-1],...[active.braking[0],backEnd+95].map(s=>[s+30,s+117,track.getCurvature(s+50)>0?-1:1])];
  for(let s=0;s<track.trackLength;s+=12) {
    const grid=Math.abs(track.deltaS(s,0))<260;
    for(const side of [-1,1]) {
      if(night) {
        const accent=side<0?0x42e3ff:0xff4eac;
        add(s,side*13.25,1.1,.58,.13,12.4,accent,box,neon);
        if(s%48===0) {
          add(s,side*14,5,.22,10,.22,steel);
          add(s,side*11,10,6.3,.19,.35,steel);
          add(s,side*9,9.82,2.5,.22,.64,0xffffff,box,lit);
        }
        if(s%36===0) {
          const h=range(29,107),w=range(16,29),d=side*range(55,73);
          add(s,d,h/2,w,h,w,0xffffff,box,facade);
          add(s,d,h,w+.15,.6,w+.15,accent,box,neon);
        }
      }
      if(grid||Math.abs(track.getCurvature(s))>.006 || (s>backStart&&s<backEnd)) {
        for(let i=0;i<2;i++) {
          const t=s+6*i;
          add(t,side*13.6,2.15,.115,3.05,.12,steel);
          add(t,side*13.6,3.54,.09,.08,6.3,dark);
          add(t,side*13.6,2.24,6,2.65,1,0xffffff,plane,net,side*Math.PI/2);
        }
      }
      if(s%24===0) add(s,side*12.95,.55,7.8,.9,1,0xffffff,plane,signs[Math.floor(s/144)%3],-side*Math.PI/2);
      if(grid || stands.some(([a,b,d])=>side===d && s>a-20 && s<b+24)) continue;
      // Low retaining embankments hide the underside of the raised ribbon.
      add(s,side*17,-9,10,18,16,pine?0x56734a:night?dark:0xb98058);
      if(night) continue;
      if(s%48===0) {
        const offset=side*range(42,64);
        add(s,offset,-3,range(21,48),range(16,40),range(27,58),pine?0x53645e:0xa46a50,rock);
        if(!pine && s%144===0) {
          const h=range(19,39);
          for(let j=0;j<5;j++) add(s,offset,h*(j+.5)/5,33-j*3,h/5+.2,39-j*3,j%2?0xbc7350:0xa2573e);
        }
      }
      for(let j=0;j<3;j++) {
        const distance=side*range(19,47), h=pine?range(9,24):range(3,13);
        const tint=[0x3d4737,0x586037,0x353f31,0x6f693b][int(0,4)];
        for(const angle of [.6,2.17]) add(s+j*3,distance,h*.42,h*.78,h*1.35,1,0xffffff,plane,tree,angle);
        add(s+j*3,side*range(15,19),0,range(1,4),range(.8,2.6),3,tint,rock);
      }
    }
  }
  // Pit garages, ribbon windows and cantilevered timing boxes.
  for(let s=-192;s<=156;s+=12) {
    add(s,22,4.4,14,8.8,12.05,ivory);
    add(s,14.92,2.5,.18,4.8,10.5,dark);
    add(s,14.66,5.35,.8,.46,12.1,s%24?0xfd421b:dark);
    add(s,14.7,7,.7,2.55,11.8,glass);
    add(s,20,9,17,.44,12.1,ivory);
    for(let i=0;i<5;i++) add(s+i*2.4-4.8,14.2,7,.21,2.6,.12,steel);
    if(s%36===0) {
      add(s,16,11,.09,4,.09,steel);
      add(s+1.24,16,12.2,.065,1.35,2.45,s%72?0xff431b:0xf3ede0);
    }
  }
  for(const [begin,end,side] of stands) {
    for(let s=begin;s<end;s+=18) {
      const facing=-side*Math.PI/2;
      add(s,side*27,1,15,3,18.1,steel);
      add(s,side*20,5,18,10.4,1,0xffffff,plane,crowd,facing,-.76);
      add(s,side*30,6,.45,13,.45,steel);
      add(s,side*24,12,18,.38,18.4,ivory);
      add(s,side*15,11.95,.4,.76,18.2,dark);
      add(s,side*22,11.5,14,.5,.25,steel);
    }
  }
  for(const s of [-175,-80,25,116,210,...active.braking]) {
    const d=s<230?-17:15;
    add(s,d,9,.25,18,.25,steel);
    add(s,d,18,5,1.9,.3,dark);
    for(let i=-3;i<=3;i++) for(const y of [17.6,18.4]) add(s,d+i*.66,y,.51,.54,.34,0xffffff,box,lit);
  }
  for(const s of [15,active.braking[2],backStart+8,backEnd+25,active.braking.at(-2)]) {
    for(const side of [-1,1]) add(s,side*12.8,3.5,.46,7,.64,dark);
    add(s,0,7.5,26,2.5,1,dark);
    for(const face of [0,Math.PI]) for(let i=-1;i<=1;i++)
      add(s+(face?-.53:.53),i*8.6,7.5,8.6,2.4,1,0xffffff,plane,signs[Math.abs(i)],face);
    if(s===15) for(let i=-2;i<=2;i++) add(s,i*.69,5.65,.6,1.3,.5,dark);
  }
  for(const turn of active.braking) {
    const side=track.getCurvature(turn+60)>0?-1:1;
    boards.slice(0,3).forEach((mat,i)=>add(turn-150+i*50,side*11.5,1.45,2,1.52,1,0xffffff,plane,mat,Math.PI));
  }
  for(const [s] of active.zones) add(s,-11.3,1.5,2,1.5,1,0xffffff,plane,boards[3],Math.PI);
  const tint=new T.Color();
  for(const {shape,mat,items} of batches.values()) {
    const mesh=new T.InstancedMesh(shape,mat,items.length);
    items.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix);
      if(mat===matte || mat===neon) mesh.setColorAt(i,tint.set(color));
    });
    mesh.computeBoundingSphere();
    mesh.castShadow=quality!=='low' && mat===matte;
    scene.add(mesh);
  }
  scene.userData.crowdMap=crowd.map;
}
