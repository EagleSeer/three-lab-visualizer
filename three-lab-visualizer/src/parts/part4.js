import * as THREE from 'three';
import { createBase } from '../utils/threeBase.js';
import { $, clamp } from '../utils/dom.js';
import { srgbToLab, deltaE76, labToVector3 } from '../utils/color.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export function runPart4() {
  const { renderer, scene, camera, controls } = createBase({ background: 0x060812 });

  scene.fog = new THREE.Fog(0x060812, 30, 180);

  scene.add(new THREE.AmbientLight(0xffffff, 0.7));
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(10, 18, 8);
  scene.add(dir);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.position = 'fixed';
  labelRenderer.domElement.style.top = '0';
  labelRenderer.domElement.style.left = '0';
  labelRenderer.domElement.style.pointerEvents = 'none';
  document.body.appendChild(labelRenderer.domElement);

  window.addEventListener('resize', () => labelRenderer.setSize(window.innerWidth, window.innerHeight));

  camera.position.set(120, 90, 120);
  controls.target.set(0, 50, 0);
  controls.update();

  scene.add(new THREE.AxesHelper(120));

  function makeLabel(text) {
    const div = document.createElement('div');
    div.className = 'label';
    div.textContent = text;
    return new CSS2DObject(div);
  }
  const labelL = makeLabel('L'); labelL.position.set(0, 110, 0); scene.add(labelL);
  const labelA = makeLabel('a'); labelA.position.set(110, 0, 0); scene.add(labelA);
  const labelB = makeLabel('b'); labelB.position.set(0, 0, 110); scene.add(labelB);

  // sRGB boundary points (step 5) in Lab
  const step = 5;
  const pts = []
  for (let r = 0; r <= 255; r += step) {
    for (let g = 0; g <= 255; g += step) {
      for (let b = 0; b <= 255; b += step) {
        const isBoundary = (r === 0 || r === 255 || g === 0 || g === 255 || b === 0 || b === 255);
        if (!isBoundary) continue;
        const lab = srgbToLab(r, g, b);
        pts.push(lab.a, lab.L, lab.b);
      }
    }
  }
  const boundaryGeom = new THREE.BufferGeometry();
  boundaryGeom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const boundaryMat = new THREE.PointsMaterial({ size: 0.8, transparent: true, opacity: 0.55 });
  scene.add(new THREE.Points(boundaryGeom, boundaryMat));

  // User points
  const sr = $('#sr'), sg = $('#sg'), sb = $('#sb');
  const addPointBtn = $('#addPoint');
  const deltaEEl = $('#deltaE');

  const userPoints = [];
  const lines = [];

  const tControls = new TransformControls(camera, renderer.domElement);
  tControls.setMode('translate');
  tControls.addEventListener('dragging-changed', (e) => { controls.enabled = !e.value; });
  tControls.addEventListener('objectChange', () => {
    const obj = tControls.object;
    const entry = userPoints.find(p => p.mesh === obj);
    if (entry) {
      entry.lab = { a: obj.position.x, L: obj.position.y, b: obj.position.z };
      updateLinesAndTable();
    }
  });
  scene.add(tControls);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(userPoints.map(p => p.mesh), false);
    if (hits.length) tControls.attach(hits[0].object);
  });

  function makeUserPoint(r, g, b) {
    const lab = srgbToLab(r, g, b);
    const geo = new THREE.SphereGeometry(2.2, 24, 16);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(`rgb(${r},${g},${b})`), roughness: 0.35 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(labToVector3(THREE, lab));

    const label = makeLabel(`(${r},${g},${b})`);
    label.position.set(0, 4.2, 0);
    mesh.add(label);

    scene.add(mesh);
    userPoints.push({ mesh, lab, rgb: { r, g, b } });
    tControls.attach(mesh);
  }

  function clearLines() {
    for (const ln of lines) scene.remove(ln);
    lines.length = 0;
  }

  function updateLinesAndTable() {
    clearLines();
    if (userPoints.length < 2) {
      deltaEEl.innerHTML = '<p class="hint">Add at least 2 points to see ΔE76.</p>';
      return;
    }

    const rows = [];
    for (let i = 0; i < userPoints.length; i++) {
      for (let j = i + 1; j < userPoints.length; j++) {
        const pi = userPoints[i], pj = userPoints[j];
        const dE = deltaE76(pi.lab, pj.lab);

        const geom = new THREE.BufferGeometry().setFromPoints([pi.mesh.position, pj.mesh.position]);
        const mat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.85 });
        const line = new THREE.Line(geom, mat);
        scene.add(line);
        lines.push(line);

        rows.push({
          pair: `${i + 1} ↔ ${j + 1}`,
          a: `(${pi.rgb.r},${pi.rgb.g},${pi.rgb.b})`,
          b: `(${pj.rgb.r},${pj.rgb.g},${pj.rgb.b})`,
          de: dE.toFixed(3),
        });
      }
    }

    let html = '<table class="table"><thead><tr><th>Pair</th><th>sRGB A</th><th>sRGB B</th><th>ΔE76</th></tr></thead><tbody>';
    for (const r of rows) html += `<tr><td>${r.pair}</td><td>${r.a}</td><td>${r.b}</td><td>${r.de}</td></tr>`;
    html += '</tbody></table>';
    deltaEEl.innerHTML = html;
  }

  addPointBtn.addEventListener('click', () => {
    if (userPoints.length >= 4) return alert('Maximum 4 points allowed.');
    const r = clamp(Number(sr.value), 0, 255);
    const g = clamp(Number(sg.value), 0, 255);
    const b = clamp(Number(sb.value), 0, 255);
    makeUserPoint(r, g, b);
    updateLinesAndTable();
  });

  // Default points to make the effect visible immediately
  makeUserPoint(255, 0, 0);
  makeUserPoint(0, 255, 0);
  updateLinesAndTable();

  function animate() {
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
