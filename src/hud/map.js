import {Vector3} from 'three';
import * as track from '../track/circuit.js';
import {active,projection} from '../track/catalog.js';

export function makeMap(canvas) {
  const c=canvas.getContext('2d'), line=new Path2D(), p=new Vector3();
  canvas.width=250;canvas.height=336;
  const {x,y}=projection(active,canvas.width,canvas.height,16);
  for(let i=0;i<track.sampleCount;i++) {
    track.getCentre(i*track.trackLength/track.sampleCount,p);
    line.lineTo(x(p),y(p));
  }
  line.closePath();
  return function draw(cars,player,ghost) {
    c.clearRect(0,0,250,336);
    c.lineWidth=13;c.strokeStyle='#191d27af';c.stroke(line);
    c.lineWidth=5;c.strokeStyle='#ffffffca';c.stroke(line);
    function marker(car,r,fill) {
      c.beginPath();c.arc(x(car.pos),y(car.pos),r,0,2*Math.PI);
      c.fillStyle=fill;c.fill();c.strokeStyle='#151622';c.lineWidth=2;c.stroke();
    }
    for(const car of cars) if(car!==player) marker(car,6,car.color);
    if(ghost) marker({pos:ghost},7,'#8ef6ff');
    marker(player,11,'#ff4725');
  };
}
