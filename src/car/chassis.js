import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function createCar() {
  const car=new T.Group(), parts=[];
  const red=0xff3014, black=0x191621, white=0xfff7eb;
  function box(x,y,z,w,h,l,paint) {
    const geo=new T.BoxGeometry(w,h,l).translate(x,y,z);
    const rgb=new T.Color(paint);
    const colors=[];
    for(let i=0;i<geo.attributes.position.count;i++) colors.push(rgb.r,rgb.g,rgb.b);
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    parts.push(geo);
  }
  box(0,.18,0,1.65,.16,3.55,black);
  box(0,.4,0,1.32,.42,2.85,red);
  box(0,.61,-.86,.54,.47,1.34,red);
  box(0,.861,-.86,.13,.04,1.34,white);
  box(0,.61,.24,.64,.18,.79,black);
  box(0,.78,.06,.37,.34,.37,0xffbd16);
  box(0,.45,1.5,.42,.32,1.4,red);
  box(0,.62,1.5,.12,.03,1.4,white);
  box(0,.21,2.13,1.98,.13,.4,black);
  box(0,.87,-1.82,1.57,.17,.36,black);
  box(0,.973,-1.82,1.57,.04,.36,red);
  box(0,.43,-1.82,.2,.12,.1,0xff1300);
  for (const side of [-1,1]) {
    box(.78*side,.84,-1.82,.055,.4,.46,red);
    box(.25*side,.57,-1.78,.064,.64,.18,black);
    box(.49*side,.616,-.24,.1,.022,2.1,white);
    box(.7*side,.7,.7,.22,.1,.1,red);
    box(.5*side,.33,1.55,.62,.07,.15,black);
  }
  car.add(new T.Mesh(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true})));
  const tyre=new T.CylinderGeometry(.37,.37,.42,18).rotateZ(Math.PI/2);
  const rubber=new T.MeshLambertMaterial({color:0x24212b,flatShading:true});
  for(const z of [1.55,-1.39]) for(const side of [-1,1]) {
    const wheel=new T.Mesh(tyre,rubber);
    wheel.position.set(side*.87,.37,z);
    car.add(wheel);
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(2.22,4.1),new T.MeshBasicMaterial({color:0x160f1a,transparent:true,opacity:.55}));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.set(.11,.03,-.17);
  car.add(shadow);
  return car;
}
