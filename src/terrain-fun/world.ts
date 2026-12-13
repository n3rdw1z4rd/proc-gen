import { Group, Material, Vector3 } from 'three';
import { TerrainMesh } from './terrain-mesh';
import { log, rng } from '@n3rdw1z4rd/core';
import type { TextureAtlas } from '@n3rdw1z4rd/core/three';
import type { NoiseFunction2D } from 'simplex-noise';
import { fbm2d, seededNoise2D, type FractalParams } from '../common/noise';

export class World extends Group {
    public readonly chunkSize: number;
    public readonly chunkResolution: number;

    public material: Material;
    public atlas?: TextureAtlas;
    public viewDistance: number;
    public fractalParams: FractalParams;

    public generateStepAmount: number;

    // private _viewDistanceMesh: Mesh;
    private _chunks = new Map<string, TerrainMesh>();
    private _noise: NoiseFunction2D = seededNoise2D();

    constructor(
        chunkSize: number,
        chunkResolution: number,
        material: Material,
        fractalParams?: FractalParams,
        atlas?: TextureAtlas,
    ) {
        super();

        this.chunkSize = Math.abs(Math.floor(chunkSize));
        this.chunkResolution = Math.abs(Math.floor(chunkResolution));

        this.material = material;
        this.atlas = atlas;

        this.fractalParams = fractalParams ?? {
            octaves: 1,
            frequency: 0,
            persistence: 0,
            amplitude: 0,
            lacunarity: 0,
        }

        this.generateStepAmount = Math.floor(this.chunkSize / 4); // TODO: why do we need this?

        this.viewDistance = Math.floor(this.chunkSize * 2);

        // this._viewDistanceMesh = new Mesh(
        //     new CircleGeometry(this.viewDistance, 12, 0, Math.PI * 2),
        //     new MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 }),
        // );

        // this._viewDistanceMesh.rotateX(Math.PI * -0.5);
        // this.add(this._viewDistanceMesh);

        this._generateChunksForPosition();
    }

    // private _createChunkGeometry(x: number, z: number): PlaneGeometry {
    //     const geometry = new PlaneGeometry(
    //         this.chunkSize,
    //         this.chunkSize,
    //         this.chunkResolution,
    //         this.chunkResolution,
    //     );

    //     geometry.rotateX(Math.PI * -0.5);

    //     if (this.chunkResolution > 1) {
    //         const vertices = geometry.getAttribute('position');

    //         if (vertices) {
    //             for (let c = 0; c < vertices.count; c++) {
    //                 const xi = c * 3;
    //                 const yi = xi + 1
    //                 const zi = yi + 1;

    //                 vertices.array[yi] = noise(
    //                     vertices.array[xi] + x,
    //                     vertices.array[zi] + z, {
    //                     octaves: this._noise.octaves,
    //                     frequency: this._noise.frequency,
    //                     persistence: this._noise.persistence,
    //                     amplitude: this._noise.amplitude,
    //                 });
    //             }

    //             geometry.attributes.position.needsUpdate = true;
    //             geometry.computeVertexNormals();
    //         }
    //     }

    //     return geometry;
    // }

    private _generateChunksForPosition(position?: Vector3) {
        position = position ?? new Vector3();

        const distance = this.viewDistance;

        for (let px = position.x - distance; px < position.x + distance; px += this.generateStepAmount) {
            for (let pz = position.z - distance; pz < position.z + distance; pz += this.generateStepAmount) {
                const testPoint = new Vector3(px, 0, pz).floor();
                const distance = testPoint.distanceTo(position);

                if (distance < this.viewDistance) {
                    const cx = Math.floor(px / this.chunkSize);
                    const cz = Math.floor(pz / this.chunkSize);
                    const chunkName = `${cx},${cz}`;

                    if (!this._chunks.get(chunkName)) {
                        const chunk = new TerrainMesh(
                            this.chunkSize,
                            this.chunkResolution,
                            this.material,
                            this.atlas,
                        );

                        chunk.name = chunkName;

                        chunk.position.set(
                            (cx * this.chunkSize) + (this.chunkSize / 2),
                            0,
                            (cz * this.chunkSize) + (this.chunkSize / 2)
                        );

                        chunk.createGeometry(
                            (_x: number, _y: number, _z: number) => 0,
                            // fbm2d(this._noise, x + chunk.position.x, z + chunk.position.z, this.fractalParams),
                            // (x: number, _y: number, z: number) =>
                            //     fbm2d(this._noise, x + chunk.position.x, z + chunk.position.z, this.fractalParams) * 0.1,
                            (xSeg: number, zSeg: number) => {
                                log({ xSeg, zSeg });
                                return rng.nextFloat() < 0.5 ? 0 : 1;//rng.range(10);
                            },
                        );

                        this.add(chunk);
                        this._chunks.set(chunkName, chunk);
                    }
                }
            }
        }
    }

    public updateNoise(fractalParams: FractalParams) {
        this.fractalParams = fractalParams;

        this._chunks.forEach((chunk: TerrainMesh, pos: string) => {
            log('updating chunk:', pos);

            chunk.forEachVertex((x: number, _y: number, z: number) => fbm2d(
                this._noise,
                chunk.position.x + x,
                chunk.position.z + z,
                this.fractalParams,
            ));
        });
    }

    public update(_deltaTime: number, viewPosition: Vector3 = this.position) {
        // this._viewDistanceMesh.position.set(...viewPosition.toArray());
        this._generateChunksForPosition(viewPosition);
    }
}
