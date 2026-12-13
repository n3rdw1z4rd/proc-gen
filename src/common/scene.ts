import { Clock, rng } from '@n3rdw1z4rd/core';
import { Renderer } from '@n3rdw1z4rd/core/three';
import { AmbientLight, DirectionalLight, GridHelper, PerspectiveCamera, Scene } from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';
import { createStats, type StatValues } from './stats';

export interface BasicSceneOptions {
    /** seeds the shared rng before anything else runs */
    seed?: number,
    /** where the canvas goes, default document.body */
    parent?: HTMLElement,
    /** camera distance along +z, default 5 */
    cameraDistance?: number,
    /** ambient and directional light, default true */
    lights?: boolean,
    /** 100 x 100 grid helper, default true */
    grid?: boolean,
    /** fps readout in the bottom-right corner, default true */
    stats?: boolean,
}

/**
 * Called every frame with the delta and elapsed time in seconds. Return values to show them in the
 * stats readout under the fps.
 */
export type FrameCallback = (deltaTime: number, elapsedTime: number) => StatValues | void;

/**
 * Renderer, camera with orbit controls, scene, lights and clock: what ThreeJsBoilerPlate set up in
 * the old core.
 */
export function createBasicScene(options: BasicSceneOptions = {}) {
    if (options.seed !== undefined) rng.seed = options.seed;

    const parent = options.parent ?? document.body;

    const renderer = new Renderer({ antialias: true });
    parent.appendChild(renderer.domElement);

    const camera = new PerspectiveCamera(75, 1, 0.1, 1000);
    camera.position.z = options.cameraDistance ?? 5;

    const controls = new OrbitControls(camera, renderer.domElement);

    const scene = new Scene();

    if (options.lights !== false) {
        scene.add(new AmbientLight());
        scene.add(new DirectionalLight());
    }

    if (options.grid !== false) scene.add(new GridHelper(100, 100, 0xff0000));

    const clock = new Clock();
    const stats = options.stats !== false ? createStats(parent) : undefined;

    const resize = () => {
        if (renderer.resize()) {
            camera.aspect = renderer.aspectRatio;
            camera.updateProjectionMatrix();
        }
    };

    resize();

    /** Starts the frame loop: resize, controls, `update`, render, stats. */
    const start = (update?: FrameCallback) => clock.start((deltaTime: number, elapsedTime: number) => {
        resize();
        controls.update(deltaTime);
        const values = update?.(deltaTime, elapsedTime);
        renderer.render(scene, camera);
        stats?.update({ fps: clock.fps, ...values });
    });

    return { renderer, camera, controls, scene, clock, stats, start };
}
