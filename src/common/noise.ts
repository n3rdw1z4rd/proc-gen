import { clamp, rng, type Map2D, type NoiseFunction3D } from '@n3rdw1z4rd/core';
import { createNoise2D, createNoise3D, type NoiseFunction2D } from 'simplex-noise';

/** What the old core's Noise.fractal2d / fractal3d took. */
export interface FractalParams {
    octaves: number,
    frequency: number,
    /** how much each octave's amplitude shrinks, e.g. 0.5 */
    persistence: number,
    amplitude: number,
    /** how much each octave's frequency grows, e.g. 2 */
    lacunarity: number,
}

/** Simplex noise seeded from the shared rng: set rng.seed first for a repeatable result. */
export const seededNoise2D = (): NoiseFunction2D => createNoise2D(() => rng.nextFloat());

/** Simplex noise seeded from the shared rng: set rng.seed first for a repeatable result. */
export const seededNoise3D = (): NoiseFunction3D => createNoise3D(() => rng.nextFloat());

/** Fractal Brownian motion: `octaves` layers of `noise`. */
export function fbm2d(noise: NoiseFunction2D, x: number, y: number, params: FractalParams): number {
    let amplitude = params.amplitude;
    let frequency = params.frequency;
    let value = 0;

    for (let i = 0; i < params.octaves; i++) {
        value += amplitude * noise(frequency * x, frequency * y);
        frequency *= params.lacunarity;
        amplitude *= params.persistence;
    }

    return value;
}

/** Fractal Brownian motion: `octaves` layers of `noise`. */
export function fbm3d(noise: NoiseFunction3D, x: number, y: number, z: number, params: FractalParams): number {
    let amplitude = params.amplitude;
    let frequency = params.frequency;
    let value = 0;

    for (let i = 0; i < params.octaves; i++) {
        value += amplitude * noise(frequency * x, frequency * y, frequency * z);
        frequency *= params.lacunarity;
        amplitude *= params.persistence;
    }

    return value;
}

export interface ApplyFbmToMapParams extends Partial<FractalParams> {
    /** depth of the noise slice, default 0 */
    z?: number,
    /** tile values to pick from, low noise to high, default [0, 1, 2, 3] */
    values?: number[],
    /** only replace cells holding this value; leave out to replace every cell */
    mask?: number,
}

/**
 * Fills the `size` x `size` area of `map` from the origin with tile values picked by fbm noise:
 * the old core's Map2D.applyFractalBrownianMotion(), for the new sparse Map2D.
 */
export function applyFbmToMap(map: Map2D, size: number, noise: NoiseFunction3D, params: ApplyFbmToMapParams = {}) {
    const values = params.values ?? [0, 1, 2, 3];
    if (!values.length) return;

    const fractal: FractalParams = {
        amplitude: params.amplitude ?? 1.0,
        frequency: params.frequency ?? 0.01,
        octaves: params.octaves ?? 1,
        persistence: params.persistence ?? 0.5,
        lacunarity: params.lacunarity ?? 2.0,
    };

    const z = params.z ?? 0;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (params.mask !== undefined && map.get(x, y) !== params.mask) continue;

            const h = (1.0 + fbm3d(noise, x, y, z, fractal)) * 0.5;
            const tile = clamp(Math.floor(h * values.length), 0, values.length - 1);

            map.set(x, y, values[tile]);
        }
    }
}
