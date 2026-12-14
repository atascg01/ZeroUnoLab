import { Group, Mesh, PerspectiveCamera, Scene, TorusKnotGeometry, WebGLRenderer } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { chrome } from './chrome';

function createModel(name: string) {
  const group = new Group();
  const material = chrome();
  if (name === 'signal') {
    // Radial spokes with broad rounded edges catching the studio lights.
    const bar = new RoundedBoxGeometry(.49, 3.8, .77, 9, .18);
    for (let i = 0; i < 5; i++) {
      const spoke = new Mesh(bar, material);
      spoke.rotation.z = Math.PI * i / 5;
      group.add(spoke);
    }
  } else if (name === 'stack') {
    const layer = new RoundedBoxGeometry(2.55, .4, 2.55, 10, .18);
    for (let i = -1; i <= 1; i++) {
      const plate = new Mesh(layer, material);
      plate.position.y = i * .81;
      group.add(plate);
    }
  } else {
    group.add(new Mesh(new TorusKnotGeometry(.97, .35, 300, 56, 2, 3), material));
  }
  return group;
}

export function animateSculptures(motion: MediaQueryList) {
  // Share one context between panels, including during transitions.
  const buffer = document.createElement('canvas');
  const context = buffer.getContext('webgl2', { alpha:true, antialias:true });
  if (!context) return;
  const renderer = new WebGLRenderer({canvas:buffer, context, alpha:true});
  const camera = new PerspectiveCamera(35, 1, .1, 50);
  camera.position.z = 7.3;
  const scene = new Scene();
  const panels = Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-sculpture]'), canvas => ({
    canvas, ctx:canvas.getContext('2d'), model:createModel(canvas.dataset.sculpture!),
    section:canvas.closest('article, section')!, visible:false
  }));

  let frame = 0, last = 0, pointer = 0, tilt = 0;
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') pointer = e.clientX / innerWidth - .5;
  });
  function render(now:number) {
    if (now - last < 33) { frame = requestAnimationFrame(render); return; }
    last = now;
    const time = now * .001;
    tilt += (pointer - tilt) * .12;
    for (const {canvas, ctx, model, section, visible} of panels) {
      if (!visible || !ctx) continue;
      const rect = section.getBoundingClientRect();
      const progress = (innerHeight - rect.top) / (innerHeight + rect.height) - .5;
      const sway = .12 * Math.sin(time * .82) + tilt * .38;
      if (canvas.dataset.sculpture === 'signal') {
        model.rotation.set(-.3 + sway, -.48 + progress, time * .12 + progress * 2);
      } else if (canvas.dataset.sculpture === 'stack') {
        model.rotation.set(.46 + sway, -.6 + progress, -.15);
        model.children.forEach((plate,i) => {
          plate.rotation.y = (i - 1) * (.24 + .22 * Math.sin(time) + progress);
        });
      } else {
        model.rotation.set(time * .1, progress * 5 + sway, -.3 + progress * 2);
      }
      scene.add(model);
      renderer.render(scene,camera);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(buffer,0,0,canvas.width,canvas.height);
      scene.remove(model);
      canvas.classList.add('painted');
    }
    frame = requestAnimationFrame(render);
  }
  function update() {
    cancelAnimationFrame(frame);
    if (!motion.matches && panels.some(p=>p.visible)) frame=requestAnimationFrame(render);
  }
  function resize() {
    const size = Math.min(1050, Math.ceil(Math.max(...panels.map(p=>p.canvas.clientWidth)) * devicePixelRatio));
    if (buffer.width === size && buffer.height === size) return;
    renderer.setSize(size,size,false);
    for (const {canvas} of panels) {
      canvas.width = canvas.height = size;
      canvas.classList.remove('painted');
    }
    update();
  }
  resize();
  window.addEventListener('resize',resize);
  motion.addEventListener('change',update);
  const observer = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      const panel = panels.find(p=>p.canvas===entry.target)!;
      panel.visible = entry.isIntersecting;
    }
    update();
  });
  panels.forEach(({canvas})=>observer.observe(canvas));
}
