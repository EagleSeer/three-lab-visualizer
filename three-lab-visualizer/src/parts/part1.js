import * as THREE from 'three';
import { createBase } from '../utils/threeBase.js';
import { $ } from '../utils/dom.js';

export function runPart1() {
  const { renderer, scene, camera, controls } = createBase({ background: 0x0b1020 });

  const ambient = new THREE.AmbientLight(0xffffff, 0.25);
  scene.add(ambient);

  const dir = new THREE.DirectionalLight(0xffffff, 1.2);
  dir.position.set(6, 10, 3);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  scene.add(dir);

  const point = new THREE.PointLight(0xffcc88, 1.0, 60);
  point.position.set(-4, 3, -2);
  point.castShadow = true;
  scene.add(point);

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x1b2a3a, roughness: 1 })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.receiveShadow = true;
  scene.add(plane);

  const pyramidGeo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    -1, 0, -1,  1, 0, -1,  1, 0,  1,  -1, 0,  1,
     0, 2,  0
  ]);
  const idx = [0,1,4, 1,2,4, 2,3,4, 3,0,4, 0,2,1, 0,3,2];
  pyramidGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  pyramidGeo.setIndex(idx);
  pyramidGeo.computeVertexNormals();

  const pyramidMat = new THREE.MeshStandardMaterial({ color: 0x44aa88, roughness: 0.4, metalness: 0.1 });
  const pyramid = new THREE.Mesh(pyramidGeo, pyramidMat);
  pyramid.castShadow = true;
  scene.add(pyramid);

  const tex = new THREE.TextureLoader().load('/textures/checker.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 1.5, 1.5),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 })
  );
  box.position.set(3, 0.75, 0);
  box.castShadow = true;
  scene.add(box);

  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 32, 16),
    new THREE.MeshStandardMaterial({ color: 0xaa8844, roughness: 0.3 })
  );
  sphere.position.set(-3, 0.8, 0);
  sphere.castShadow = true;
  scene.add(sphere);

  const dirIntensity = $('#dirIntensity');
  const pointColor = $('#pointColor');
  const objColor = $('#objColor');

  dirIntensity.addEventListener('input', () => { dir.intensity = Number(dirIntensity.value); });
  pointColor.addEventListener('input', () => { point.color.set(pointColor.value); });
  objColor.addEventListener('input', () => { pyramidMat.color.set(objColor.value); });

  function animate(t) {
    const time = t * 0.001;
    controls.update();
    box.rotation.y = time * 0.6;
    sphere.rotation.y = time * 0.4;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
