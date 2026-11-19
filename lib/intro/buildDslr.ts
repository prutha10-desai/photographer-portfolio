/** The DSLR, plus the pivots the hands hang from (ported from docs/intro-reference.html). */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mat, mesh } from "./util";

export interface Dslr {
  group: THREE.Group;
  /** Lens, its axis along +z. */
  lens: THREE.Group;
  focusRing: THREE.Group;
  /** The zooming front of the lens. */
  front: THREE.Group;
  /** The left hand twists the focus ring from here. */
  handPivotL: THREE.Group;
  /** The right index finger, which presses the shutter. */
  finger: THREE.Group;
  /** Pop-up flash material (its emissive glows on the click). */
  flashMat: THREE.MeshStandardMaterial;
}

export function buildDslr(scene: THREE.Scene): Dslr {
  const dslr = new THREE.Group();
  scene.add(dslr);
  const M = {
    body: mat(0x171717, 0.42, 0.08),
    rubber: mat(0x0c0c0c, 0.95),
    metal: mat(0x9a9a9a, 0.3, 0.9),
    red: mat(0xff4d3d, 0.4, 0, { emissive: 0x3a0905 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x05070b, roughness: 0.04, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.02 }),
    coat: mat(0x0b1222, 0.15, 0.4, { emissive: 0x0d1635, emissiveIntensity: 0.6 }),
    flash: mat(0xdedad2, 0.25, 0, { emissive: 0xffffff, emissiveIntensity: 0 }),
  };

  mesh(new RoundedBoxGeometry(0.15, 0.1, 0.075, 4, 0.013), M.body, dslr, [-0.01, 0, 0]);
  mesh(new RoundedBoxGeometry(0.056, 0.036, 0.062, 3, 0.009), M.body, dslr, [0, 0.063, -0.004]);
  mesh(new RoundedBoxGeometry(0.044, 0.016, 0.03, 3, 0.006), M.body, dslr, [0, 0.086, 0.006]);
  mesh(new THREE.PlaneGeometry(0.036, 0.009), M.flash, dslr, [0, 0.086, 0.0215]);
  mesh(new RoundedBoxGeometry(0.036, 0.029, 0.022, 3, 0.008), M.rubber, dslr, [0, 0.06, -0.046]);
  mesh(new RoundedBoxGeometry(0.038, 0.102, 0.088, 4, 0.015), M.rubber, dslr, [-0.074, -0.002, 0.012]);
  mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 20), M.metal, dslr, [-0.074, 0.053, 0.028]); // shutter button
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.011, 28), M.metal, dslr, [0.042, 0.056, -0.012]);
  mesh(new THREE.PlaneGeometry(0.1, 0.068), mat(0x060708, 0.2, 0.2), dslr, [-0.006, -0.006, -0.0381], [0, Math.PI, 0]);
  [-1, 1].forEach((s) => mesh(new THREE.TorusGeometry(0.006, 0.0016, 6, 12), M.metal, dslr, [s * 0.081, 0.04, -0.005], [0, Math.PI / 2, 0]));

  // lens (axis +z)
  const lens = new THREE.Group();
  lens.position.set(0, -0.004, 0.0375);
  dslr.add(lens);
  const cyl = (r: number, l: number, mm: THREE.Material, z: number, seg = 40) =>
    mesh(new THREE.CylinderGeometry(r, r, l, seg), mm, lens, [0, 0, z], [Math.PI / 2, 0, 0]);
  cyl(0.036, 0.008, M.metal, 0.004);
  cyl(0.034, 0.05, M.body, 0.033);

  const focusRing = new THREE.Group();
  focusRing.position.z = 0.058;
  lens.add(focusRing);
  mesh(new THREE.CylinderGeometry(0.0375, 0.0375, 0.028, 48), M.rubber, focusRing, [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    mesh(new THREE.BoxGeometry(0.003, 0.0018, 0.026), M.rubber, focusRing, [Math.cos(a) * 0.0382, Math.sin(a) * 0.0382, 0], [0, 0, a + Math.PI / 2]);
  }

  const front = new THREE.Group();
  front.position.z = 0.072;
  lens.add(front);
  mesh(new THREE.CylinderGeometry(0.0355, 0.034, 0.024, 40), M.body, front, [0, 0, 0.012], [Math.PI / 2, 0, 0]);
  mesh(new THREE.TorusGeometry(0.0352, 0.0016, 8, 48), M.red, front, [0, 0, 0.006]);
  mesh(new THREE.CylinderGeometry(0.038, 0.0355, 0.01, 40), M.body, front, [0, 0, 0.029], [Math.PI / 2, 0, 0]);
  mesh(new THREE.CircleGeometry(0.029, 40), M.coat, front, [0, 0, 0.0335]);
  const glass = mesh(new THREE.SphereGeometry(0.05, 40, 16, 0, Math.PI * 2, 0, 0.62), M.glass, front, [0, 0, -0.006], [Math.PI / 2, 0, 0]);
  glass.scale.set(1, 0.42, 1);
  glass.castShadow = false;

  // hands live on the camera
  const handPivotL = new THREE.Group();
  handPivotL.position.set(0, -0.004, 0.095);
  dslr.add(handPivotL);
  const finger = new THREE.Group();
  finger.position.set(-0.074, 0.068, 0.04);
  dslr.add(finger);

  return { group: dslr, lens, focusRing, front, handPivotL, finger, flashMat: M.flash };
}
