import { Clock, rng } from '@n3rdw1z4rd/core';
import { CubeSphereGeometry, Renderer } from '@n3rdw1z4rd/core/three';
import { createNoise3D } from 'simplex-noise';
import { AmbientLight, DirectionalLight, GridHelper, Mesh, MeshLambertMaterial, PerspectiveCamera, Scene } from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import GUI from 'three/examples/jsm/libs/lil-gui.module.min.js';

// const eng = new ThreeJsBoilerPlate({ seed: 42 });

const clock = new Clock();
const noise3d = createNoise3D(() => rng.nextFloat());

const renderer = new Renderer({ antialias: true });
document.body.appendChild(renderer.domElement);
renderer.resize();

const camera = new PerspectiveCamera(75, renderer.aspectRatio, 0.1, 1000);
camera.position.set(5, 5, 5);

const orbitControls = new OrbitControls(camera, renderer.domElement);

const scene = new Scene();

// eng.setupBasicScene({ gridHelper: false });

scene.add(new AmbientLight());
scene.add(new DirectionalLight());
scene.add(new GridHelper(100, 100, 0xff0000));

const cubeSphereGeometry = new CubeSphereGeometry(4, 16);
const cubeSphereMaterial = new MeshLambertMaterial({
    color: 0x00ff00,
    flatShading: true,
});
const cubeSphereMesh = new Mesh(cubeSphereGeometry, cubeSphereMaterial);
scene.add(cubeSphereMesh);

const noiseParams = {
    octaves: 4,
    persistence: 0.3,
    scale: 0.5,
    amplitude: 0.4,
};

const updateGeometry = () => cubeSphereGeometry.applyFractalBrownianMotion(
    noise3d,
    noiseParams.octaves,
    noiseParams.persistence,
    noiseParams.scale,
    noiseParams.amplitude,
);

updateGeometry();

const gui = new GUI();
gui.add(cubeSphereMaterial, 'wireframe');
gui.add(noiseParams, 'octaves', 1, 6, 1).onChange(updateGeometry);
gui.add(noiseParams, 'persistence', 0, 1, 0.01).onChange(updateGeometry);
gui.add(noiseParams, 'scale', 0, 1, 0.01).onChange(updateGeometry);
gui.add(noiseParams, 'amplitude', 0, 1, 0.01).onChange(updateGeometry);

clock.start((deltaTime: number) => {
    // renderer.resize();
    orbitControls.update(deltaTime);
    renderer.render(scene, camera);
});
