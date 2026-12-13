import { rng } from '@n3rdw1z4rd/core';
import { CubeSphereGeometry } from '@n3rdw1z4rd/core/three';
import { Signal } from '@n3rdw1z4rd/smoke-ui';
import { Panel } from '@n3rdw1z4rd/smoke-ui-components';
import { createNoise3D } from 'simplex-noise';
import { Mesh, MeshLambertMaterial } from 'three';
import { createBasicScene } from '../common/scene';
import { Slider, Toggle } from '../ui';

const { camera, scene, start } = createBasicScene();
camera.position.set(5, 5, 5);

const noise3d = createNoise3D(() => rng.nextFloat());

const cubeSphereGeometry = new CubeSphereGeometry(4, 16);
const cubeSphereMaterial = new MeshLambertMaterial({
    color: 0x00ff00,
    flatShading: true,
});
const cubeSphereMesh = new Mesh(cubeSphereGeometry, cubeSphereMaterial);
scene.add(cubeSphereMesh);

const wireframe = new Signal(cubeSphereMaterial.wireframe);
wireframe.subscribe((value: boolean) => { cubeSphereMaterial.wireframe = value; });

const octaves = new Signal(4);
const persistence = new Signal(0.3);
const scale = new Signal(0.5);
const amplitude = new Signal(0.4);

const updateGeometry = () => cubeSphereGeometry.applyFractalBrownianMotion(
    noise3d,
    octaves.get(),
    persistence.get(),
    scale.get(),
    amplitude.get(),
);

[octaves, persistence, scale, amplitude].forEach((signal: Signal<number>) => signal.subscribe(updateGeometry));

updateGeometry();

const twoPlaces = (value: number) => value.toFixed(2);

document.body.appendChild(
    <div style={{ position: 'absolute', top: '8px', right: '8px', width: '280px' }}>
        <Panel title="cube sphere">
            <Toggle label="wireframe" signal={wireframe} />
            <Slider label="octaves" signal={octaves} min={1} max={6} />
            <Slider label="persistence" signal={persistence} min={0} max={1} step={0.01} format={twoPlaces} />
            <Slider label="scale" signal={scale} min={0} max={1} step={0.01} format={twoPlaces} />
            <Slider label="amplitude" signal={amplitude} min={0} max={1} step={0.01} format={twoPlaces} />
        </Panel>
    </div>,
);

start();
