// Hero print bay: a lattice printed layer by layer with three.js.
// If WebGL or the library is missing, the page keeps the hero photo instead.
// Falls back to a 2D canvas drawing of the same print where WebGL is missing.
let THREE, OrbitControls;
const box = document.getElementById('forge');
if (box) boot();

async function boot() {
  try {
    THREE = await import('three');
    ({ OrbitControls } = await import('./vendor/OrbitControls.js'));
    start(box);
  } catch (e) {
    try { start2D(box); } catch (e2) { console.warn('print bay off', e, e2); }
  }
}

// lattice data shared by both views
const N = 3, L = 4, C = 1, H = L * C, TOTAL = Math.round(H * 10 / 0.2);
const UNIT = {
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
const NAMES = Object.keys(UNIT);
function lattice(name) {
  const ox = -N * C / 2, oz = -N * C / 2, seen = new Set(), struts = [], nodes = new Map();
  const k = v => v.map(n => n.toFixed(3)).join(',');
  for (let i = 0; i < N; i++) for (let j = 0; j < L; j++) for (let m = 0; m < N; m++) {
    UNIT[name].forEach(([a, b]) => {
      const A = [ox + (i + a[0]) * C, (j + a[1]) * C, oz + (m + a[2]) * C];
      const B = [ox + (i + b[0]) * C, (j + b[1]) * C, oz + (m + b[2]) * C];
      const key = [k(A), k(B)].sort().join('|');
      if (seen.has(key)) return; seen.add(key); struts.push([A, B]);
      nodes.set(k(A), A); nodes.set(k(B), B);
    });
  }
  return { struts, nodes: [...nodes.values()] };
}
function readouts(box) {
  return { z: box.querySelector('[data-z]'), ly: box.querySelector('[data-layer]'), t: box.querySelector('[data-temp]'), lat: box.querySelector('[data-lat]') };
}
function show(r, k, now) {
  const layer = Math.round(k * TOTAL);
  r.z.textContent = (layer * 0.2).toFixed(1).padStart(5, '0');
  r.ly.textContent = String(layer).padStart(3, '0');
  r.t.textContent = (k < 1 ? 218 + Math.round(Math.sin(now / 700) * 2) : 205);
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

  const names = NAMES;
  let current = null, shapeIdx = 0;

  function build(name) {
    if (current) { scene.remove(current); current.traverse(o => o.geometry && o.geometry.dispose()); }
    const { struts, nodes } = lattice(name);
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
    const nm = new THREE.InstancedMesh(sph, nodeMat, nodes.length); let n = 0;
    nodes.forEach(p => { nm.setMatrixAt(n++, M.compose(P.set(p[0], p[1], p[2]), Q.identity(), S.set(1, 1, 1))); });
    g.add(im, nm); scene.add(g); current = g;
    box.querySelectorAll('.shapes button').forEach(b => b.classList.toggle('on', b.dataset.s === name));
    lat.textContent = name;
  }

  const total = TOTAL, R = readouts(box), lat = R.lat;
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
    const k = reduce ? 1 : Math.max(0, Math.min(1, el / PRINT));
    const h = k * (H + 0.02);
    clip.constant = h;
    layerGlow.position.y = Math.min(h, H);
    layerGlow.material.opacity = k < 1 ? 0.14 : 0.04;
    // raster the head across the current layer
    const s = now / 380, half = N * C / 2 - 0.1;
    const x = Math.sin(s) * half, zz = ((now / 2300) % 2 < 1 ? 1 : -1) * (((now / 2300) % 1) * 2 - 1) * half;
    head.position.set(k < 1 ? x : 0, Math.min(h, H) + (k < 1 ? 0.04 : 0.9), k < 1 ? zz : 0);
    nozzleLight.position.copy(head.position); nozzleLight.intensity = k < 1 ? 6 : 1.5;
    show(R, k, now);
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

// 2D canvas version of the same print, for devices without WebGL
function start2D(box) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  if (!ctx) throw new Error('no canvas');
  box.prepend(cv); document.documentElement.classList.add('has3d');
  const R = readouts(box); box.querySelector('[data-total]').textContent = TOTAL;
  let idx = 0, data = lattice(NAMES[0]), t0 = performance.now(), ang = 0.6, drag = null, visible = true, W = 0, Hh = 0, dpr = 1;
  function pick(i) { idx = i; data = lattice(NAMES[i]); t0 = performance.now(); R.lat.textContent = NAMES[i]; box.querySelectorAll('.shapes button').forEach(b => b.classList.toggle('on', b.dataset.s === NAMES[i])); }
  box.querySelectorAll('.shapes button').forEach(b => b.addEventListener('click', () => pick(NAMES.indexOf(b.dataset.s))));
  pick(0);
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, a: ang }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag) ang = drag.a + (e.clientX - drag.x) * 0.01; });
  cv.addEventListener('pointerup', () => { drag = null; });
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; Hh = box.clientHeight || W; cv.width = W * dpr; cv.height = Hh * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  new ResizeObserver(size).observe(box); size();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
  const PRINT = 9000, HOLD = 2600;
  function P(p, s, cx, cy) {
    const c = Math.cos(ang), sn = Math.sin(ang);
    const x = p[0] * c - p[2] * sn, z = p[0] * sn + p[2] * c;
    return [cx + x * s, cy - p[1] * s * 0.92 + z * s * 0.38];
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    let el = now - t0;
    if (el > PRINT + HOLD) { pick((idx + 1) % NAMES.length); el = 0; }
    if (!drag && !reduce) ang += 0.0035;
    const k = reduce ? 1 : Math.max(0, Math.min(1, el / PRINT)), h = k * (H + 0.01);
    const s = Math.min(W, Hh) / 7, cx = W / 2, cy = Hh * 0.78;
    ctx.clearRect(0, 0, W, Hh);
    // build plate grid
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(63,230,255,.22)';
    for (let g = -2.3; g <= 2.31; g += 0.46) {
      let a = P([g, 0, -2.3], s, cx, cy), b = P([g, 0, 2.3], s, cx, cy); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      a = P([-2.3, 0, g], s, cx, cy); b = P([2.3, 0, g], s, cx, cy); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    // printed struts, clipped at the current layer
    ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(255,122,47,.8)'; ctx.shadowBlur = 8;
    data.struts.forEach(([A, B]) => {
      let a = A, b = B; if (a[1] > b[1]) { const t = a; a = b; b = t; }
      if (a[1] > h) return;
      let e = b;
      if (b[1] > h) { const t = (h - a[1]) / (b[1] - a[1]); e = [a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t]; }
      const p = P(a, s, cx, cy), q = P(e, s, cx, cy);
      const hot = k < 1 && e[1] > h - 0.35;
      ctx.strokeStyle = hot ? '#ffd08a' : '#ff7a2f'; ctx.lineWidth = hot ? 3 : 2.4;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    });
    ctx.shadowBlur = 0; ctx.fillStyle = '#ffc07a';
    data.nodes.forEach(n => { if (n[1] <= h) { const p = P(n, s, cx, cy); ctx.beginPath(); ctx.arc(p[0], p[1], 2.6, 0, 7); ctx.fill(); } });
    // layer glow and nozzle
    if (k < 1) {
      const y = Math.min(h, H), corners = [[-1.5, y, -1.5], [1.5, y, -1.5], [1.5, y, 1.5], [-1.5, y, 1.5]].map(c => P(c, s, cx, cy));
      ctx.fillStyle = 'rgba(255,122,47,.10)'; ctx.beginPath(); corners.forEach((c, i) => i ? ctx.lineTo(c[0], c[1]) : ctx.moveTo(c[0], c[1])); ctx.closePath(); ctx.fill();
      const nx = Math.sin(now / 380) * 1.4, nz = Math.cos(now / 900) * 1.4, tip = P([nx, y, nz], s, cx, cy);
      ctx.fillStyle = '#d9d2c7'; ctx.beginPath(); ctx.moveTo(tip[0], tip[1]); ctx.lineTo(tip[0] - 9, tip[1] - 16); ctx.lineTo(tip[0] + 9, tip[1] - 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c2b38'; ctx.fillRect(tip[0] - 14, tip[1] - 30, 28, 14);
      ctx.shadowColor = '#ff7a2f'; ctx.shadowBlur = 18; ctx.fillStyle = '#ffd08a'; ctx.beginPath(); ctx.arc(tip[0], tip[1], 3.2, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    }
    show(R, k, now);
  }
  requestAnimationFrame(frame);
}
