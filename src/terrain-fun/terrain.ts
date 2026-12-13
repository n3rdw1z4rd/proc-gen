import { Material, Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';

export interface TerrainChunkParams {
    octaves: number,
    frequency: number,
    persistence: number,
    amplitude: number,
    material?: Material,
}

const DEFAULT_TERRAIN_CHUNK_PARAMS: TerrainChunkParams = {
    octaves: 4,
    frequency: 0.5,
    persistence: 0.5,
    amplitude: 1.0,
}

export class TerrainChunk extends Mesh {
    public readonly size: number;
    public readonly segments: number;

    /** octaves, frequency, persistence, amplitude (see _generate) */
    public readonly params: TerrainChunkParams;
    public lacunarity: number = 2.0;

    constructor(
        size: number = 16,
        segments: number = 64,
        terrainParams?: TerrainChunkParams,
    ) {
        super();

        this.size = size;
        this.segments = segments;
        this.params = { ...DEFAULT_TERRAIN_CHUNK_PARAMS, ...terrainParams };

        this.geometry = new PlaneGeometry(size, size, segments, segments);
        this.material = this.params.material ?? new MeshLambertMaterial({ wireframe: true });

        this._generate();
    }

    private _generate() {
        const vertices = this.geometry.getAttribute('position');

        if (vertices) {
            for (let c = 0; c < vertices.count; c++) {
                // const xi = c * 3;
                // const yi = xi + 1
                // const zi = yi + 1;

                // vertices.array[yi] = fbm2d(noise2d,
                //     vertices.array[xi],
                //     vertices.array[zi], {
                //     octaves: this.params.octaves,
                //     frequency: this.params.frequency,
                //     persistence: this.params.persistence,
                //     amplitude: this.params.amplitude,
                //     lacunarity: this.lacunarity,
                // });
            }

            this.geometry.attributes.position.needsUpdate = true;
            this.geometry.computeVertexNormals();
        }
    }

    // public get amplitude(): number { return this.params.amplitude; }
    // public set amplitude(value: number) {
    //     this.params.amplitude = value;
    //     this._generate();
    // }

    // public get frequency(): number { return this.params.frequency; }
    // public set frequency(value: number) {
    //     this.params.frequency = value;
    //     this._generate();
    // }

    // public get octaves(): number { return this.params.octaves; }
    // public set octaves(value: number) {
    //     this.params.octaves = value;
    //     this._generate();
    // }

    // public get persistence(): number { return this.params.persistence; }
    // public set persistence(value: number) {
    //     this.params.persistence = value;
    //     this._generate();
    // }
}
