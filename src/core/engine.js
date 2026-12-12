import * as T from 'three';

export function createRenderer(quality) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {antialias:quality==='high', alpha:false});
  if (!context) throw new Error('WebGL2 unavailable');
  const renderer = new T.WebGLRenderer({canvas,context});
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  document.body.prepend(canvas);
  return renderer;
}

export function configureGraphics(renderer,scene,quality) {
  const high=quality==='high', enabled=high || quality==='med';
  renderer.setPixelRatio(high ? Math.min(devicePixelRatio,1.5) : 1);
  renderer.shadowMap.enabled=enabled;
  renderer.shadowMap.type=T.PCFShadowMap;
  const sun=scene.children.find(o=>o.isDirectionalLight);
  sun.castShadow=enabled;
  scene.add(sun.target);
  const shadow=sun.shadow;
  Object.assign(shadow.camera,{left:-56,right:56,top:56,bottom:-56,near:1,far:230});
  shadow.camera.updateProjectionMatrix();
  shadow.mapSize.setScalar(high?2048:1024);
  shadow.normalBias=.035;
  shadow.bias=-.0003;
  shadow.map?.dispose();
  shadow.map=null;
  scene.traverse(o=>{
    const surface=o.userData.surface;
    if(surface) o.material=enabled?surface.lit:surface.baked;
    if(o.isInstancedMesh && o.material.isMeshLambertMaterial) o.castShadow=high;
    if(o.isInstancedMesh) o.renderOrder=o.material.alphaTest?2:1;
    if(o.material) o.material.needsUpdate=true;
  });
  return sun;
}

// Keep the HUD at native resolution, even on the integrated-GPU presets.
export function sizeRenderer(renderer,quality,tier=0) {
  const cap=(quality==='fast'?720:quality==='low'?900:Infinity)*[1,.8,.64][tier];
  const scale=Math.min(1,cap/innerHeight,cap*16/9/innerWidth);
  renderer.setSize(Math.round(innerWidth*scale),Math.round(innerHeight*scale),false);
}

export function captureParams() {
  const p = new URLSearchParams(location.search);
  return {
    shot:p.get('shot') || 'chase', at:Number(p.get('at')) || 0,
    paused:p.get('paused') === '1', seed:p.has('seed') ? Number(p.get('seed')) >>> 0 : 7,
    quality:['fast','low','med','high'].includes(p.get('quality')) ? p.get('quality') : null,
  };
}
