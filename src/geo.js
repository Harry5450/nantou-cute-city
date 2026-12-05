// Shared geo helpers: real-world projection, terrain height sampling, RNG.
import osm from './data/osm.json';
import elev from './data/elev.json';
import bld from './data/buildings.json';

export { osm, elev, bld };

export const [S, W, N, E] = osm.bbox;
export const [LAT0, LON0] = osm.origin;
export const [KX, KY] = osm.k;
export const X0 = (W - LON0) * KX, X1 = (E - LON0) * KX;
export const Z0 = -(N - LAT0) * KY, Z1 = -(S - LAT0) * KY; // Z0 = north edge
export const WIDTH = X1 - X0, DEPTH = Z1 - Z0;

export function ll2xz(lat, lon) {
  return [(lon - LON0) * KX, -(lat - LAT0) * KY];
}

export function xz2ll(x, z) {
  return [LAT0 - z / KY, LON0 + x / KX];
}

const HMIN = Math.min(...elev.h);
export const VEX = 1.15; // gentle vertical exaggeration so the Bagua hills read well
export function H(x, z) {
  const u = Math.min(Math.max((x - X0) / WIDTH, 0), 1) * (elev.nx - 1);
  const v = Math.min(Math.max((z - Z0) / DEPTH, 0), 1) * (elev.ny - 1);
  const i = Math.min(Math.floor(u), elev.nx - 2), j = Math.min(Math.floor(v), elev.ny - 2);
  const a = u - i, b = v - j, n = elev.nx, h = elev.h;
  const v00 = h[j * n + i], v10 = h[j * n + i + 1], v01 = h[(j + 1) * n + i], v11 = h[(j + 1) * n + i + 1];
  return ((v00 * (1 - a) + v10 * a) * (1 - b) + (v01 * (1 - a) + v11 * a) * b - HMIN) * VEX;
}

export function rng(seed = 1) {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function pointInPoly(x, z, flat) {
  let inside = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    const xi = flat[i], zi = flat[i + 1], xj = flat[j], zj = flat[j + 1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export function polyArea(flat) {
  let a = 0;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) a += flat[j] * flat[i + 1] - flat[i] * flat[j + 1];
  return a / 2;
}

export function centroid(flat) {
  let x = 0, z = 0;
  const n = flat.length / 2;
  for (let i = 0; i < flat.length; i += 2) { x += flat[i]; z += flat[i + 1]; }
  return [x / n, z / n];
}

// Occupancy grid (4 m cells) used to keep trees off buildings and roads.
export const OCC_CELL = 4;
export const OCC_W = Math.ceil(WIDTH / OCC_CELL), OCC_H = Math.ceil(DEPTH / OCC_CELL);
export const occ = new Uint8Array(OCC_W * OCC_H);
export function occMark(x, z, r = 0) {
  const ci = Math.floor((x - X0) / OCC_CELL), cj = Math.floor((z - Z0) / OCC_CELL);
  const rr = Math.ceil(r / OCC_CELL);
  for (let j = cj - rr; j <= cj + rr; j++)
    for (let i = ci - rr; i <= ci + rr; i++)
      if (i >= 0 && j >= 0 && i < OCC_W && j < OCC_H) occ[j * OCC_W + i] = 1;
}
export function occGet(x, z) {
  const i = Math.floor((x - X0) / OCC_CELL), j = Math.floor((z - Z0) / OCC_CELL);
  if (i < 0 || j < 0 || i >= OCC_W || j >= OCC_H) return 1;
  return occ[j * OCC_W + i];
}
