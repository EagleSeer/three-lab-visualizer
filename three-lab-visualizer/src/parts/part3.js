import * as THREE from 'three';
import { createBase } from '../utils/threeBase.js';
import { $ } from '../utils/dom.js';

export function runPart3() {
  const { renderer, scene, camera, controls } = createBase({ background: 0x050814 });

  const dirIntensity = $('#dirIntensity');
  const pointColor = $('#pointColor');
  const objColor = $('#objColor');

  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  const dir = new THREE.DirectionalLight(0xffffff, Number(dirIntensity.value));
  dir.position.set(6, 10, 3);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  scene.add(dir);

  const point = new THREE.PointLight(pointColor.value, 1.0, 60);
  point.position.set(-4, 3, -2);
  point.castShadow = true;
  scene.add(point);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.MeshStandardMaterial({ color: 0x0e1a2a, roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const shaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uTint: { value: new THREE.Color(objColor.value) }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uTint;
      varying vec2 vUv;

      float hash(vec2 p){
        p = fract(p*vec2(123.34, 345.45));
        p += dot(p, p + 34.345);
        return fract(p.x*p.y);
      }

      void main() {
        float stripes = 0.5 + 0.5*sin((vUv.x*10.0 + vUv.y*6.0) + uTime*1.5);
        float n = hash(vUv*50.0 + uTime*0.02);
        float glow = smoothstep(0.55, 0.95, stripes) * 0.8 + n*0.2;
        vec3 base = mix(vec3(0.08,0.25,0.55), uTint, glow);
        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });

  const shaderMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 4), shaderMat);
  shaderMesh.position.set(0, 1.6, 0);
  shaderMesh.castShadow = true;
  scene.add(shaderMesh);

  const tex = new THREE.TextureLoader().load('/textures/checker.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.2, 1.2),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 })
  );
  box.position.set(3, 0.6, 0);
  box.castShadow = true;
  scene.add(box);

  dirIntensity.addEventListener('input', () => { dir.intensity = Number(dirIntensity.value); });
  pointColor.addEventListener('input', () => { point.color.set(pointColor.value); });
  objColor.addEventListener('input', () => { shaderMat.uniforms.uTint.value.set(objColor.value); });

  function animate(t) {
    const time = t * 0.001;
    shaderMat.uniforms.uTime.value = time;
    shaderMesh.rotation.y = time * 0.6;
    shaderMesh.rotation.x = time * 0.25;
    box.rotation.y = time * 0.5;
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
}
