import * as T from 'three';
import {createRng} from '../core/rng.js';
import * as track from './circuit.js';

// Bake the skyline once. One unlit cylinder replaces distant terrain and volumetric sky.
export function addSky(scene,seed) {
  const {range}=createRng(seed);
  const canvas=document.createElement('canvas');
  canvas.width=4096; canvas.height=1024;
  const c=canvas.getContext('2d');
  const gradient=c.createLinearGradient(0,0,0,740);
  for (const [t,color] of [[0,'#214880'],[.49,'#648aba'],[.72,'#edaa8b'],[1,'#ffdfad']])
    gradient.addColorStop(t,color);
  c.fillStyle=gradient;
  c.fillRect(0,0,4096,1024);
  const halo=c.createRadialGradient(2180,610,25,2180,610,290);
  halo.addColorStop(0,'#ffef94');
  halo.addColorStop(1,'#ffad4500');
  c.fillStyle=halo;
  c.fillRect(0,0,4096,1024);
  for(let i=0;i<70;i++) {
    const x=range(0,4096), y=range(330,640), w=range(12,105);
    for(let j=0;j<55;j++) {
      const t=range(-1,1);
      c.fillStyle=j<35?'#ffe3c21a':'#ffcf9626';
      c.beginPath();
      c.ellipse(x+t*w,y-(1-t*t)*w*range(0,.115),range(.09,.5)*w,range(.007,.044)*w,0,0,Math.PI*2);
      c.fill();
    }
  }
  c.fillStyle='#fffbd6';
  c.beginPath();c.arc(2180,610,39,0,Math.PI*2);c.fill();
  for (const [layer,color] of ['#d98a73','#a9635b','#734657','#45354d'].entries()) {
    c.fillStyle=color;
    c.beginPath();c.moveTo(0,1024);
    for(let x=0;x<=4096;x++) {
      const t=x*Math.PI/2048;
      const peaks=Math.sin(t*9+layer*9)*26+Math.cos(t*21+layer)*11+Math.sin(t*53)*4;
      const mesa=Math.min(1,Math.max(0,(Math.sin(t*13+layer*5)-.52)*7))*30;
      c.lineTo(x,644+layer*22+peaks-mesa+range(-2,2)+Math.sin(t*121)*4+Math.sin(t*351)*1.6);
    }
    c.lineTo(4096,1024);c.fill();
  }
  const haze=c.createLinearGradient(0,640,0,720);
  haze.addColorStop(0,'#ffac7800');
  haze.addColorStop(1,'#ffac78');
  c.fillStyle=haze;
  c.fillRect(0,640,4096,384);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const sky=new T.Mesh(new T.CylinderGeometry(600,600,942,128,1,true),
    new T.MeshBasicMaterial({map,side:T.BackSide,fog:false,toneMapped:false,depthWrite:false}));
  sky.rotation.y=Math.PI;
  sky.renderOrder=10; // Early depth rejection behind the track and opaque scenery.
  scene.add(sky);
  scene.fog=new T.FogExp2(0xffbf92,.00445);
  scene.add(new T.HemisphereLight(0xe4eeff,0xc78067,1.88));
  const sun=new T.DirectionalLight(0xffe2ba,3.1);
  sun.position.set(2,4,10);
  scene.add(sun);
  return sky;
}

export function addRoad(scene) {
  const positions=[], colors=[], indices=[],uv=[];
  const {range}=createRng(925);
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const data=ctx.createImageData(512,1024);
  for(let i=0;i<data.data.length;i+=4) {
    const g=range(169,255);
    data.data[i]=data.data[i+1]=data.data[i+2]=g;
    data.data[i+3]=255;
  }
  ctx.putImageData(data,0,0);
  for(let i=0;i<1500;i++) {
    const x=range(0,512);
    ctx.fillStyle='#14142109';
    ctx.fillRect(x,range(-100,1024),range(.2,2.3),range(8,162));
  }
  for(const x of [110,157,244,295,372,418]) {
    const shade=ctx.createLinearGradient(x-22,0,x+22,0);
    shade.addColorStop(0,'#14132900');shade.addColorStop(.5,'#14132939');shade.addColorStop(1,'#14132900');
    ctx.fillStyle=shade;ctx.fillRect(x-22,0,44,1024);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const centre=new T.Vector3(), left=new T.Vector3(), color=new T.Color();
  function strip(s,t,a,b,y,paint) {
    const i=positions.length/3;
    color.set(paint);
    for (const distance of [s,t]) {
      track.getCentre(distance,centre);
      track.getNormalLeft(distance,left);
      for(const d of [a,b]) {
        positions.push(centre.x+left.x*d,y+centre.y,centre.z+left.z*d);
        uv.push(.5+d/15,distance/30);
        colors.push(color.r,color.g,color.b);
      }
    }
    indices.push(i,i+2,i+1,i+1,i+2,i+3);
  }
  const n=track.sampleCount*2, step=track.trackLength/n;
  const roadMaterial=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map});
  function flush() {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices.slice());
    geo.computeVertexNormals();
    const road=new T.Mesh(geo,roadMaterial);
    road.receiveShadow=true;
    scene.add(road);
    positions.length=colors.length=indices.length=uv.length=0;
  }
  for(let i=0;i<n;i++) {
    if(i && i%96===0) flush();
    const s=i*step,t=s+step;
    strip(s,t,-7.25,7.25,0,0x67636a);
    for(const side of [-1,1]) {
      const line=track.deltaS(s,0);
      if(side>0 && line>=-220 && line<130) {
        strip(s,t,7.25,13,0,0x655d62);
        strip(s,t,7.27,7.5,.012,0xfff4d9);
        strip(s,t,12,12.2,.012,0xffffda);
        if(i%3===0) strip(s,t,9.9,10.1,.014,0xffcb26);
        continue;
      }
      strip(s,t,side*7.5,side*7.25,0,0xffedce);
      strip(s,t,side*7.5,side*8.45,0,i%2 ? 0xff562a : 0xffe7c6);
      strip(s,t,side*8.45,side*12,0,0x897574);
      strip(s,t,side*12,side*16,0,0xb68a69);
      if(i%6===0) strip(s,t,side*6.85,side*6.7,.008,0xe1b388);
    }
  }
  for(let i=0;i<30;i++)
    for(let j=0;j<2;j++) strip(j*.5,.5+j*.5,i*.5-7.5,i*.5-7,.018,(i+j)%2 ? 0xfff6e5 : 0x221f29);
  for(let i=0;i<20;i++) {
    const d=i%2 ? -3 : 3, s=-5-i*8;
    strip(s+2.8,s+3,d-1.4,d+1.4,.017,0xf8ece0);
    for(const side of [-1,1]) strip(s-1,s+3,d+side*1.25,d+side*1.4,.017,0xf8ece0);
  }
  flush();
  const ground=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.MeshBasicMaterial({color:0xbc805c,toneMapped:false}));
  ground.rotation.x=-Math.PI/2; ground.position.y=-.04;
  scene.add(ground);
  const postGeo=new T.BoxGeometry(.4,1.15,5.3),postMaterial=new T.MeshLambertMaterial();
  const matrix=new T.Matrix4();
  let posts;
  for(let i=0;i<n;i+=2) {
    if(i%96===0) {
      posts=new T.InstancedMesh(postGeo,postMaterial,Math.min(n-i,96));
      scene.add(posts);
    }
    let index=i%96;
    for(const side of [-1,1]) {
      track.getCentre(i*step,centre).addScaledVector(track.getNormalLeft(i*step,left),side*13.3);
      posts.setMatrixAt(index,matrix.makeRotationY(track.headingAt(i*step)).setPosition(centre.x,centre.y+.48,centre.z));
      posts.setColorAt(index++,color.set(i%16<8 ? 0xe8dad0 : 0x3c3742));
    }
  }
}
