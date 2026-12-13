import { TextureAtlas } from '@n3rdw1z4rd/core/three';
// import { MeshLambertMaterial } from 'three';
import { World } from './world';
import { createBasicScene } from '../common/scene';
import type { FractalParams } from '../common/noise';

// const URL = '/minecraft-atlas.png';
const URL = '/flourish-cc-by-nc-sa.png';
const TEXTURE_WIDTH = 16;

TextureAtlas.load(URL, { tileWidth: TEXTURE_WIDTH }).then((textureAtlas: TextureAtlas) => {
    const { scene, start } = createBasicScene({ seed: 42, grid: false });

    const atlasMaterial = textureAtlas.createMaterial({
        // wireframe: true
        vertexColors: true,
    });

    // const material = new MeshLambertMaterial({
    //     // color: 0x00aa00,
    //     flatShading: true,
    //     vertexColors: true,
    //     // wireframe: true,
    // });

    const fractalParams: FractalParams = {
        octaves: 2,
        frequency: 0.2,
        persistence: 0.3,
        amplitude: 1,
        lacunarity: 2.2,
    };

    // const world = new World(4, 10, material, fractalParams);
    const world = new World(4, 1, atlasMaterial, fractalParams, textureAtlas);
    scene.add(world);

    // picking: see pickEntity() in @n3rdw1z4rd/core/three

    start((deltaTime: number) => {
        world.update(deltaTime);

        return {
            chunkSize: world.chunkSize,
            chunkResolution: world.chunkResolution,
            viewDistance: world.viewDistance,
            stepAmount: world.generateStepAmount,
        };
    });

    // const update = () => world.updateNoise(fractalParams);

    // const gui = new GUI();
    // gui.add(terrainGeometry, 'size', 1, 10, 1);
    // gui.add(terrainGeometry, 'segments', 1, 10, 1);
    // gui.add(fractalParams, 'octaves', 1, 10, 1).onChange(update);
    // gui.add(fractalParams, 'frequency', 0.01, 1.0, 0.01).onChange(update);
    // gui.add(fractalParams, 'persistence', 0.0, 10.0, 0.01).onChange(update);
    // gui.add(fractalParams, 'amplitude', 0.1, 10.0, 0.01).onChange(update);
});
