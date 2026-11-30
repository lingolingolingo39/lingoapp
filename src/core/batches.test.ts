import { BATCHES, getBatch } from './batches';
import { MAP } from '../ui/worldMapData';
import { project } from './mapProjection';

test('7 sets of 4 languages, numbered 1–7', () => {
  expect(BATCHES.map((b) => b.id)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  for (const b of BATCHES) expect(b.languages).toHaveLength(4);
});

test('language codes are unique across all sets', () => {
  const codes = BATCHES.flatMap((b) => b.languages.map((l) => l.code));
  expect(new Set(codes).size).toBe(codes.length);
});

test('only set 1 (the one with legacy data) is available, with the right languages', () => {
  expect(BATCHES.filter((b) => b.available).map((b) => b.id)).toEqual([1]);
  expect(
    getBatch(1)
      ?.languages.map((l) => l.code)
      .sort(),
  ).toEqual(['kz', 'mn', 'tr', 'uz']);
});

test('every pin projects inside the map', () => {
  for (const b of BATCHES) {
    const { x, y } = project(MAP, b.pin.lon, b.pin.lat);
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(MAP.width);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(MAP.height);
  }
});

test('projection: left edge and top edge are the map corners', () => {
  const map = { width: 1000, height: 500, lonMin: -25, lonMax: 150, latMax: 74 };
  expect(project(map, -25, 74)).toEqual({ x: 0, y: 0 });
  expect(project(map, 150, 74).x).toBeCloseTo(1000);
});
