import * as THREE from 'three';
import { createBase } from '../utils/threeBase.js';
import { $, clamp } from '../utils/dom.js';
import { loadModelFromFile } from '../utils/modelLoaders.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export function runPart2() {
  const { canvas, renderer, scene, camera, controls } = createBase({ background: 0x070a14 });

  scene.add(new THREE.AmbientLight(0xffffff, 0.3));

  const dir = new THREE.DirectionalLight(0xffffff, 1.2);
  dir.position.set(6, 12, 3);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  scene.add(dir);

  const spot = new THREE.SpotLight(0x88ccff, 0.9, 80, Math.PI / 7, 0.25, 1);
  spot.position.set(-6, 10, -4);
  spot.castShadow = true;
  scene.add(spot);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 30),
    new THREE.MeshStandardMaterial({ color: 0x0f1a2a, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  scene.add(new THREE.GridHelper(30, 30, 0x224466, 0x112233));

  const selectables = [];
  const named = [];
  let selected = null;

  const tControls = new TransformControls(camera, renderer.domElement);
  tControls.setMode('translate');
  tControls.addEventListener('dragging-changed', (e) => { controls.enabled = !e.value; });
  tControls.addEventListener('objectChange', () => syncFieldsFromSelected());
  scene.add(tControls);

  const fileInput = $('#fileInput');
  const objectList = $('#objectList');

  const posX = $('#posX'), posY = $('#posY'), posZ = $('#posZ');
  const rotX = $('#rotX'), rotY = $('#rotY'), rotZ = $('#rotZ');
  const scl  = $('#scl');

  $('#modeTranslate').addEventListener('click', () => tControls.setMode('translate'));
  $('#modeRotate').addEventListener('click', () => tControls.setMode('rotate'));
  $('#modeScale').addEventListener('click', () => tControls.setMode('scale'));

  async function addModelFile(file) {
    try {
      const obj = await loadModelFromFile(file);
      obj.name = file.name;
      normalizeAndPlace(obj);
      scene.add(obj);

      obj.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
          selectables.push(c);
        }
      });

      named.push({ name: file.name, object: obj });
      refreshObjectList();
      setSelected(obj);
    } catch (err) {
      alert(String(err?.message || err));
    }
  }

  function normalizeAndPlace(root) {
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxSide = Math.max(size.x, size.y, size.z) || 1;
    root.scale.setScalar(2.0 / maxSide);

    const box2 = new THREE.Box3().setFromObject(root);
    const center = new THREE.Vector3();
    box2.getCenter(center);
    root.position.sub(center);

    const box3 = new THREE.Box3().setFromObject(root);
    root.position.y -= box3.min.y;

    root.position.x = (Math.random() - 0.5) * 4;
    root.position.z = (Math.random() - 0.5) * 4;
  }

  function refreshObjectList() {
    objectList.innerHTML = '';
    for (let i = 0; i < named.length; i++) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = named[i].name;
      objectList.appendChild(opt);
    }
  }

  function setSelected(obj) {
    selected = obj;
    if (selected) {
      tControls.attach(selected);
      const idx = named.findIndex(n => n.object === selected);
      if (idx >= 0) objectList.value = String(idx);
      syncFieldsFromSelected();
    } else {
      tControls.detach();
    }
  }

  function syncFieldsFromSelected() {
    if (!selected) return;
    posX.value = selected.position.x.toFixed(3);
    posY.value = selected.position.y.toFixed(3);
    posZ.value = selected.position.z.toFixed(3);
    rotX.value = (selected.rotation.x * RAD2DEG).toFixed(1);
    rotY.value = (selected.rotation.y * RAD2DEG).toFixed(1);
    rotZ.value = (selected.rotation.z * RAD2DEG).toFixed(1);
    scl.value = selected.scale.x.toFixed(3);
  }

  function applyFieldsToSelected() {
    if (!selected) return;
    selected.position.set(Number(posX.value), Number(posY.value), Number(posZ.value));
    selected.rotation.set(Number(rotX.value) * DEG2RAD, Number(rotY.value) * DEG2RAD, Number(rotZ.value) * DEG2RAD);
    selected.scale.setScalar(clamp(Number(scl.value), 0.0001, 1000));
  }

  for (const el of [posX, posY, posZ, rotX, rotY, rotZ, scl]) el.addEventListener('input', applyFieldsToSelected);

  objectList.addEventListener('change', () => {
    const idx = Number(objectList.value);
    const entry = named[idx];
    if (entry) setSelected(entry.object);
  });

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (file) await addModelFile(file);
    fileInput.value = '';
  });

  canvas.addEventListener('dragover', (e) => e.preventDefault());
  canvas.addEventListener('drop', async (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) await addModelFile(file);
  });

  // click select
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function findRootLoaded(obj) {
    let cur = obj;
    while (cur && cur.parent && cur.parent !== scene) cur = cur.parent;
    return cur;
  }
  canvas.addEventListener('pointerdown', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(selectables, true);
    if (hits.length) {
      const rootObj = findRootLoaded(hits[0].object);
      if (rootObj) setSelected(rootObj);
    }
  });

  // default object
  const demo = new THREE.Mesh(
    new THREE.TorusKnotGeometry(0.9, 0.25, 120, 16),
    new THREE.MeshStandardMaterial({ color: 0x44aa88, roughness: 0.35, metalness: 0.1 })
  );
  demo.name = 'demo-torusKnot';
  demo.position.set(0, 1, 0);
  demo.castShadow = true;
  scene.add(demo);
  named.push({ name: demo.name, object: demo });
  selectables.push(demo);
  refreshObjectList();
  setSelected(demo);

  function animate() {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
