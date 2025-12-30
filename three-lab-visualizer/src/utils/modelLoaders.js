import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

export async function loadModelFromFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  const arrayBuffer = await file.arrayBuffer();

  if (ext === 'glb' || ext === 'gltf') {
    const loader = new GLTFLoader();
    return await new Promise((resolve, reject) => {
      loader.parse(arrayBuffer, '', (gltf) => resolve(gltf.scene), reject);
    });
  }
  if (ext === 'obj') {
    const loader = new OBJLoader();
    const text = new TextDecoder().decode(arrayBuffer);
    return loader.parse(text);
  }
  if (ext === 'fbx') {
    const loader = new FBXLoader();
    return loader.parse(arrayBuffer, '');
  }
  throw new Error(`Unsupported format: .${ext}`);
}
