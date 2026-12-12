import * as T from 'three';

export function createRenderer(quality) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', {antialias:quality !== 'low', alpha:false});
  if (!context) throw new Error('WebGL2 unavailable');
  const renderer = new T.WebGLRenderer({canvas,context});
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.setPixelRatio(quality === 'high' ? Math.min(devicePixelRatio,2) : quality === 'med' ? 1.5 : 1);
  document.body.prepend(canvas);
  return renderer;
}

export function captureParams() {
  const p = new URLSearchParams(location.search);
  return {
    shot:p.get('shot') || 'chase', at:Number(p.get('at')) || 0,
    paused:p.get('paused') === '1', seed:p.has('seed') ? Number(p.get('seed')) >>> 0 : 7,
    quality:['med','high'].includes(p.get('quality')) ? p.get('quality') : 'low',
  };
}
