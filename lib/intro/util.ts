/** Small three.js helpers and easings shared by the intro modules (ported from docs/intro-reference.html). */
import * as THREE from "three";

export const V = () => new THREE.Vector3();
export const UP = new THREE.Vector3(0, 1, 0);

export const mat = (c: THREE.ColorRepresentation, r = 0.6, m = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });

export function mesh(
  geo: THREE.BufferGeometry,
  material: THREE.Material,
  parent?: THREE.Object3D | null,
  pos?: [number, number, number],
  rot?: [number, number, number],
) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  m.receiveShadow = true;
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (parent) parent.add(m);
  return m;
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const eout = (x: number) => 1 - Math.pow(1 - x, 4);
export const eoutX = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
