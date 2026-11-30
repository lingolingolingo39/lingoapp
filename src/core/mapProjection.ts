export interface MapBounds {
  width: number;
  height: number;
  lonMin: number;
  lonMax: number;
  latMax: number;
}

/** Equirectangular projection matching scripts/build-map.ts. Returns map units (not pixels). */
export function project(map: MapBounds, lon: number, lat: number): { x: number; y: number } {
  const k = map.width / (map.lonMax - map.lonMin);
  return { x: (lon - map.lonMin) * k, y: (map.latMax - lat) * k };
}
