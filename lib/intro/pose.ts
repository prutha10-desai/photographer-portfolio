/** Pose solving: two-bone IK for the arms, local→world poses and the camera strap. */
import * as THREE from "three";
import type { Dslr } from "./buildDslr";
import type { Arm, Jainam } from "./buildJainam";
import { UP, V } from "./util";

/** Stretch a capsule/cylinder (axis +y) from A to B. */
export function segment(m: THREE.Object3D, A: THREE.Vector3, B: THREE.Vector3) {
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, V().subVectors(B, A).normalize());
}

const tmp = { d: V(), p: V() };

/** Two-bone IK: writes the elbow into `out`, returns the reachable wrist. */
export function ik(S: THREE.Vector3, Tg: THREE.Vector3, a: number, b: number, pole: THREE.Vector3, out: THREE.Vector3) {
  const d = tmp.d.subVectors(Tg, S);
  let L = d.length();
  d.normalize();
  L = Math.min(Math.max(L, Math.abs(a - b) + 1e-3), a + b - 1e-3);
  const cosA = (a * a + L * L - b * b) / (2 * a * L),
    sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const p = tmp.p.subVectors(pole, S);
  p.addScaledVector(d, -p.dot(d)).normalize();
  out.copy(S).addScaledVector(d, cosA * a).addScaledVector(p, sinA * a);
  return Tg.clone().sub(S).setLength(Math.min(Tg.distanceTo(S), a + b - 1e-3)).add(S);
}

export function placeArm(J: Jainam, arm: Arm, S: THREE.Vector3, Tg: THREE.Vector3, pole: THREE.Vector3) {
  const E = V();
  const W = ik(S, Tg, J.A, J.B, pole, E);
  segment(arm.up, S, E);
  segment(arm.fo, E, W);
  arm.el.position.copy(E);
  segment(arm.sl, S, S.clone().lerp(E, 0.42));
  arm.sl.position.copy(S).lerp(E, 0.2);
}

export interface Pose {
  p: THREE.Vector3;
  q: THREE.Quaternion;
}
/** DSLR held at the chest (A) and at the eye (B), relative to the chest / head. */
export const poseA: Pose = { p: new THREE.Vector3(0, -0.03, 0.24), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.0, 0, 0)) };
export const poseB: Pose = { p: new THREE.Vector3(-0.042, -0.052, 0.19), q: new THREE.Quaternion() };

const _m = new THREE.Matrix4();
const _s = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);
export function worldOf(obj: THREE.Object3D, local: Pose, out: Pose) {
  obj.updateMatrixWorld(true);
  _m.compose(local.p, local.q, ONE).premultiply(obj.matrixWorld);
  _m.decompose(out.p, out.q, _s);
  return out;
}

/** Rebuild the strap tube from the camera lugs round the back of the neck. */
export function updateStrap(dslr: Dslr, J: Jainam) {
  const g0 = dslr.group;
  const lugR = g0.localToWorld(V().set(-0.083, 0.04, -0.005)),
    lugL = g0.localToWorld(V().set(0.083, 0.04, -0.005));
  const fw = J.chest.localToWorld(V().set(0, 0, 1)).sub(J.chest.localToWorld(V()));
  const nR = J.neck.localToWorld(V().set(-0.075, 0.0, -0.01)),
    nL = J.neck.localToWorld(V().set(0.075, 0.0, -0.01)),
    bk = J.neck.localToWorld(V().set(0, 0.01, -0.07));
  const mR = lugR.clone().lerp(nR, 0.5).addScaledVector(fw, 0.07),
    mL = lugL.clone().lerp(nL, 0.5).addScaledVector(fw, 0.07);
  const curve = new THREE.CatmullRomCurve3([lugR, mR, nR, bk, nL, mL, lugL]);
  const g = new THREE.TubeGeometry(curve, 48, 0.006, 5, false);
  J.strap.geometry.dispose();
  J.strap.geometry = g;
}
