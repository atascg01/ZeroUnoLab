import { chrome } from './chrome';
import { WebGLRenderer, Scene, PerspectiveCamera, Group, Shape, Path, ExtrudeGeometry, Mesh } from 'three';

export function mount(studio: HTMLElement, motion: MediaQueryList) {
  const canvas = studio.querySelector('canvas')!;
  const spin = studio.querySelector('button')!;
  const context = canvas.getContext('webgl2', { alpha:true, antialias:true });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha:true, antialias:true });
  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, .1, 50);
  camera.position.z = 8.35;
  const logo = new Group();
  scene.add(logo);

  const metal = chrome();

  function capsule(path: Path, radius: number) {
    path.absarc(0,.52,radius,0,Math.PI,false);
    path.absarc(0,-.52,radius,Math.PI,Math.PI*2,false);
    path.closePath();
  }
  const zero = new Shape(), hole = new Path();
  capsule(zero,.84);
  capsule(hole,.48);
  zero.holes.push(hole);
  const one = new Shape();
  one.moveTo(-.52,.98);
  one.lineTo(.05,1.35);
  one.lineTo(.35,1.35);
  one.lineTo(.35,-1.35);
  one.lineTo(-.08,-1.35);
  one.lineTo(-.08,.72);
  one.lineTo(-.52,.49);
  one.closePath();
  function digit(shape:Shape, x:number) {
    const geo = new ExtrudeGeometry(shape, {
      depth:.32, bevelThickness:.21, bevelSize:.16, bevelSegments:20, curveSegments:48
    });
    geo.translate(0,0,-.16);
    const points = geo.attributes.position;
    for (let i=0; i<points.count; i++) {
      const px=points.getX(i), py=points.getY(i), pz=points.getZ(i);
      points.setXYZ(i,px+.18*py,py,pz*(1-.055*py*py-.08*px*px));
    }
    // Transform normals analytically to keep the broad curved faces seamless.
    const normals=geo.attributes.normal;
    for (let i=0; i<points.count; i++) {
      const py=points.getY(i), px=points.getX(i)-.18*py;
      const scale=1-.055*py*py-.08*px*px;
      const z=points.getZ(i)/scale;
      const nz=normals.getZ(i)/scale;
      const nx=normals.getX(i)+.16*px*z*nz;
      normals.setXYZ(i,nx,normals.getY(i)+.11*py*z*nz-.18*nx,nz);
    }
    const mesh = new Mesh(geo,metal);
    mesh.position.x=x;
    logo.add(mesh);
    return mesh;
  }
  const left = digit(zero,-.73), right = digit(one,1.14);
  let frame=0, visible=false, start=0, previous=0;
  let target=0, rotation=0, x=0, y=0, drag:number|undefined;
  function draw(now:number) {
    if (!visible || motion.matches) return;
    if (!start) start=now;
    const t=(now-start)/1000;
    const dt=Math.min(.06,(now-previous)/1000);
    previous=now;
    const ease=1-Math.exp(-6*dt);
    const scroll=Math.min(1,scrollY/innerHeight);
    const entrance=Math.pow(Math.max(0,1-t/1.35),3);
    left.position.x=-.73-entrance*.8;
    right.position.x=1.14+entrance*.8;
    left.rotation.y=-entrance*1.6;
    right.rotation.y=entrance*1.6;
    rotation+=(target-rotation)*ease;
    logo.rotation.x+=(-.115+y*.28+.065*Math.sin(t*.83)-logo.rotation.x)*ease;
    logo.rotation.y=rotation-.48+x*.32+.12*Math.sin(t*.64)+scroll*1.32-entrance*.65;
    logo.rotation.z=.26+.045*Math.sin(t*.8)-scroll*.46;
    left.position.y=.045*Math.sin(t*1.6)+scroll*.45+entrance*1.25;
    right.position.y=-left.position.y;
    renderer.render(scene,camera);
    if(!studio.classList.contains('ready')) studio.classList.add('ready');
    frame=requestAnimationFrame(draw);
  }
  function update() {
    cancelAnimationFrame(frame);
    if(visible && !motion.matches) frame=requestAnimationFrame(draw);
  }
  new ResizeObserver(() => {
    const size=Math.min(1400,Math.round(canvas.clientWidth*devicePixelRatio));
    renderer.setSize(size,size,false);
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; update();}).observe(studio);
  motion.addEventListener('change',update);
  canvas.addEventListener('pointerdown',e=>{
    drag=e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=undefined;});
  window.addEventListener('pointermove',e=>{
    if(drag!==undefined){
      target+=(e.clientX-drag)*.014;
      drag=e.clientX;
    } else if(e.pointerType==='mouse'){
      x=e.clientX/innerWidth-.5;
      y=e.clientY/innerHeight-.5;
    }
  });
  spin.onclick=()=>{target+=Math.PI*2;};

  spin.hidden=false;
}
