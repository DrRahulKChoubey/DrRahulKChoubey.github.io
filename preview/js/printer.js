// Hero print bay: a lattice printed layer by layer with three.js.
// If WebGL or the library is missing, the page keeps the hero photo instead.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const box = document.getElementById('forge');
if (box) {
  document.title += ' [3D loaded]'; try { start(box); document.title += ' [3D ok]'; } catch (e) { document.title += ' [3D err: ' + e.message + ']'; }
}

function start(box) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
  renderer.localClippingEnabled = true;
  box.prepend(renderer.domElement);
  document.documentElement.classList.add('has3d');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(6.2, 5.2, 7.4);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false; controls.enablePan = false;
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.autoRotate = !reduce; controls.autoRotateSpeed = 1.1;
  controls.target.set(0, 1.6, 0);
  controls.minPolarAngle = 0.35; controls.maxPolarAngle = 1.45;

  scene.add(new THREE.HemisphereLight(0x9fefff, 0x1a0a04, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.2); key.position.set(4, 8, 5); scene.add(key);
  const nozzleLight = new THREE.PointLight(0xff7a2f, 6, 4, 2); scene.add(nozzleLight);

  // build plate
  const plate = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 4.6),
    new THREE.MeshStandardMaterial({ color: 0x0a1824, metalness: 0.6, roughness: 0.5 }));
  plate.position.y = -0.06; scene.add(plate);
  const grid = new THREE.GridHelper(4.6, 23, 0x3fe6ff, 0x12405a);
  grid.position.y = 0.002; grid.material.transparent = true; grid.material.opacity = 0.55; scene.add(grid);

  // print head
  const head = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 20),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c7, metalness: 0.9, roughness: 0.25 }));
  cone.rotation.x = Math.PI; cone.position.y = 0.16;
  const block = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.42),
    new THREE.MeshStandardMaterial({ color: 0x1c2b38, metalness: 0.4, roughness: 0.5, emissive: 0x062030 }));
  block.position.y = 0.45;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffd08a }));
  head.add(cone, block, tip); scene.add(head);

  // melt layer glow
  const layerGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3),
    new THREE.MeshBasicMaterial({ color: 0xff7a2f, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  layerGlow.rotation.x = -Math.PI / 2; scene.add(layerGlow);

  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const strutMat = new THREE.MeshStandardMaterial({ color: 0xff8a3d, emissive: 0xff4a08, emissiveIntensity: 0.28, metalness: 0.35, roughness: 0.38, clippingPlanes: [clip] });
  const nodeMat = new THREE.MeshStandardMaterial({ color: 0xffc07a, emissive: 0xff6a1a, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.35, clippingPlanes: [clip] });

  const N = 3, L = 4, C = 1;              // 3 x 3 cells, 4 cells high, unit cell 1
  const ox = -N * C / 2, oz = -N * C / 2;
  const unit = {
    'BCC': [[[0,0,0],[.5,.5,.5]],[[1,0,0],[.5,.5,.5]],[[0,1,0],[.5,.5,.5]],[[0,0,1],[.5,.5,.5]],[[1,1,0],[.5,.5,.5]],[[1,0,1],[.5,.5,.5]],[[0,1,1],[.5,.5,.5]],[[1,1,1],[.5,.5,.5]]],
    'Octet': (() => {
      const f = [[.5,.5,0],[.5,.5,1],[.5,0,.5],[.5,1,.5],[0,.5,.5],[1,.5,.5]], s = [];
      const corners = [[0,0,0],[1,0,0],[0,1,0],[0,0,1],[1,1,0],[1,0,1],[0,1,1],[1,1,1]];
      f.forEach(p => corners.forEach(c => { const d = Math.abs(p[0]-c[0])+Math.abs(p[1]-c[1])+Math.abs(p[2]-c[2]); if (Math.abs(d-1) < 1e-6) s.push([p, c]); }));
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = f[i], b = f[j]; const d = Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]); if (Math.abs(d - Math.SQRT1_2) < 1e-6) s.push([a, b]); }
      return s;
    })(),
    'Cubic': [[[0,0,0],[1,0,0]],[[0,0,0],[0,1,0]],[[0,0,0],[0,0,1]],[[1,1,1],[0,1,1]],[[1,1,1],[1,0,1]],[[1,1,1],[1,1,0]],[[1,0,0],[1,1,0]],[[1,0,0],[1,0,1]],[[0,1,0],[1,1,0]],[[0,1,0],[0,1,1]],[[0,0,1],[1,0,1]],[[0,0,1],[0,1,1]],[[0,0,0],[1,1,1]],[[1,0,0],[0,1,1]],[[0,1,0],[1,0,1]],[[0,0,1],[1,1,0]]]
  };
  const names = Object.keys(unit);
  let current = null, shapeIdx = 0;

  function build(name) {
    if (current) { scene.remove(current); current.traverse(o => o.geometry && o.geometry.dispose()); }
    const seen = new Set(), struts = [], nodes = new Map();
    const k = v => v.map(n => n.toFixed(3)).join(',');
    for (let i = 0; i < N; i++) for (let j = 0; j < L; j++) for (let m = 0; m < N; m++) {
      unit[name].forEach(([a, b]) => {
        const A = [ox + (i + a[0]) * C, (j + a[1]) * C, oz + (m + a[2]) * C];
        const B = [ox + (i + b[0]) * C, (j + b[1]) * C, oz + (m + b[2]) * C];
        const key = [k(A), k(B)].sort().join('|');
        if (seen.has(key)) return; seen.add(key); struts.push([A, B]);
        nodes.set(k(A), A); nodes.set(k(B), B);
      });
    }
    const g = new THREE.Group();
    const cyl = new THREE.CylinderGeometry(0.045, 0.045, 1, 8, 1);
    const im = new THREE.InstancedMesh(cyl, strutMat, struts.length);
    const up = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), D = new THREE.Vector3();
    struts.forEach(([A, B], idx) => {
      D.set(B[0]-A[0], B[1]-A[1], B[2]-A[2]); const len = D.length(); D.normalize();
      Q.setFromUnitVectors(up, D); P.set((A[0]+B[0])/2, (A[1]+B[1])/2, (A[2]+B[2])/2); S.set(1, len, 1);
      im.setMatrixAt(idx, M.compose(P, Q, S));
    });
    const sph = new THREE.SphereGeometry(0.075, 10, 10);
    const nm = new THREE.InstancedMesh(sph, nodeMat, nodes.size); let n = 0;
    nodes.forEach(p => { nm.setMatrixAt(n++, M.compose(P.set(p[0], p[1], p[2]), Q.identity(), S.set(1, 1, 1))); });
    g.add(im, nm); scene.add(g); current = g;
    box.querySelectorAll('.shapes button').forEach(b => b.classList.toggle('on', b.dataset.s === name));
    lat.textContent = name;
  }

  const H = L * C, total = Math.round(H * 10 / 0.2); // 1 unit = 10 mm, 0.2 mm layers
  const zEl = box.querySelector('[data-z]'), lyEl = box.querySelector('[data-layer]'), tEl = box.querySelector('[data-temp]'), lat = box.querySelector('[data-lat]');
  box.querySelector('[data-total]').textContent = total;
  box.querySelectorAll('.shapes button').forEach(b => b.addEventListener('click', () => { shapeIdx = names.indexOf(b.dataset.s); build(b.dataset.s); t0 = performance.now(); }));

  const PRINT = 9000, HOLD = 2600;
  let t0 = performance.now(), visible = true, last = 0;
  build(names[0]);

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    if (now - last < 15) return; last = now;
    let el = now - t0;
    if (el > PRINT + HOLD) { shapeIdx = (shapeIdx + 1) % names.length; build(names[shapeIdx]); t0 = now; el = 0; }
    const k = reduce ? 1 : Math.min(1, el / PRINT);
    const h = k * (H + 0.02);
    clip.constant = h;
    layerGlow.position.y = Math.min(h, H);
    layerGlow.material.opacity = k < 1 ? 0.14 : 0.04;
    // raster the head across the current layer
    const s = now / 380, half = N * C / 2 - 0.1;
    const x = Math.sin(s) * half, zz = ((now / 2300) % 2 < 1 ? 1 : -1) * (((now / 2300) % 1) * 2 - 1) * half;
    head.position.set(k < 1 ? x : 0, Math.min(h, H) + (k < 1 ? 0.04 : 0.9), k < 1 ? zz : 0);
    nozzleLight.position.copy(head.position); nozzleLight.intensity = k < 1 ? 6 : 1.5;
    const layer = Math.round(k * total);
    zEl.textContent = (layer * 0.2).toFixed(1).padStart(5, '0');
    lyEl.textContent = String(layer).padStart(3, '0');
    tEl.textContent = (k < 1 ? 218 + Math.round(Math.sin(now / 700) * 2) : 205);
    controls.update();
    renderer.render(scene, camera);
  }

  function size() {
    const w = box.clientWidth, h = box.clientHeight || w;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.setLength(w < 420 ? 11.2 : 10.2);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(box); size();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
  requestAnimationFrame(frame);
}
