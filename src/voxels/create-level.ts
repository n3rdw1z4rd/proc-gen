import {
    GenerateDoors,
    GenerateRooms,
    GenerateWalls,
    Map2D,
    rng,
    TILE_EMPTY,
    TILE_FLOOR,
    TILE_PATH,
    type Rectangle,
    type XY,
} from '@n3rdw1z4rd/core';
import { applyFbmToMap, seededNoise3D } from '../common/noise';

const TILE_WALL = 3;
const TILE_BEDROCK = 8;

export interface LevelParams {
    plotWalls?: boolean,
    roomPadding?: number,
}

export function CreateLevel(mapSize: number = 32, params: LevelParams = {}): { map: Map2D, rooms: Rectangle[], paths: XY[][], doors: XY[] } {
    const map = new Map2D(TILE_EMPTY);

    // random bedrock
    for (let y = 0; y < mapSize; y++) {
        for (let x = 0; x < mapSize; x++) {
            if (rng.nextFloat() < 0.1) map.set(x, y, TILE_BEDROCK);
        }
    }

    // rooms and corridors (bedrock is not walkable, so corridors go around it):
    const { rooms, paths } = GenerateRooms({
        map,
        rooms: { size: mapSize, padding: params.roomPadding ?? 2 },
    });

    const doors = GenerateDoors(map, paths, { chanceExists: 1 });

    if (params.plotWalls === true) {
        // walls around rooms and corridors only, not around bedrock:
        const floors = new Map2D(TILE_EMPTY);
        map.forEach((x: number, y: number, v: number) => {
            if (v === TILE_FLOOR || v === TILE_PATH) floors.set(x, y, v);
        });

        GenerateWalls(floors).forEach(({ x, y }: XY) => {
            if (map.get(x, y) === TILE_EMPTY) map.set(x, y, TILE_WALL);
        });
    }

    // ground density map
    applyFbmToMap(map, mapSize, seededNoise3D(), { values: [4, 5, 6, 7], mask: TILE_EMPTY });

    // random ore
    // map.forEach((x: number, y: number, v: number) => {
    //     if (rng.nextFloat() < 0.01 && v > 3 && v < 8) map.set(x, y, v + 6);
    // });

    return { map, doors, rooms, paths };
}
