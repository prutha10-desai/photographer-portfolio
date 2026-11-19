/**
 * Intro timeline: the T constants and the per-frame logic, ported from
 * frame() in docs/intro-reference.html. Times are seconds since the first
 * WebGL frame. The fake hero reveal is gone: the caller cuts the hole.
 */
import * as THREE from "three";
import type { Dslr } from "./buildDslr";
import type { Jainam } from "./buildJainam";
import { placeArm, poseA, poseB, updateStrap, worldOf, type Pose } from "./pose";
import { clamp01, eio, eout, lerp, V } from "./util";

export const T = {
  lightsUp: 0.5, // spotlight fades up
  lookUp: [0.3, 0.8] as const, // head lifts from the camera screen to the viewer
  raise: [0.7, 0.6] as const, // [start, duration] camera to eye
  minClick: 1.6, // earliest possible click, even on instant loads
  lock: 0.22, // AF lock (green) before the click
  press: 0.12, // finger press
  dollyDelay: 0.12, // after the flash peak
  dolly: 0.85, // push into the lens
  irisAt: 0.62, // iris starts at this fraction of the dolly
  iris: 0.7, // iris open duration
};
const RAISE_END = T.raise[0] + T.raise[1];

export interface Rig {
  cam: THREE.PerspectiveCamera;
  camHome: THREE.Vector3;
  lookHome: THREE.Vector3;
  hemi: THREE.HemisphereLight;
  key: THREE.SpotLight;
  rim: THREE.DirectionalLight;
  fill: THREE.DirectionalLight;
  flashLight: THREE.PointLight;
  dslr: Dslr;
  J: Jainam;
}

export interface HudEls {
  phase: HTMLElement;
  lt: HTMLElement;
  brk: HTMLElement;
  af: HTMLElement;
  flash: HTMLElement;
  blk: HTMLElement;
}

export interface Run {
  t: number;
  lockAt: number | null;
  clickAt: number | null;
  irisT: number | null;
  skipped: boolean;
  phaseTxt: string;
  phaseTimer: number;
  strapTick: number;
  camFrom: THREE.Vector3;
  lookFrom: THREE.Vector3;
}

export const newRun = (): Run => ({
  t: 0,
  lockAt: null,
  clickAt: null,
  irisT: null,
  skipped: false,
  phaseTxt: "",
  phaseTimer: 0,
  strapTick: 0,
  camFrom: V(),
  lookFrom: V(),
});

/** Skip / Escape: jump to the camera at the eye; the click follows as soon as loading is done. */
export function skip(run: Run) {
  if (run.clickAt !== null || run.skipped) return;
  run.skipped = true;
  run.t = Math.max(run.t, RAISE_END);
}

function setPhase(run: Run, hud: HudEls, txt: string) {
  if (run.phaseTxt === txt) return;
  run.phaseTxt = txt;
  hud.phase.style.opacity = "0";
  window.clearTimeout(run.phaseTimer);
  run.phaseTimer = window.setTimeout(() => {
    hud.phase.textContent = txt;
    hud.phase.style.opacity = "1";
  }, 180);
}

export interface FrameOut {
  /** Iris progress 0..1 once it has started, else null. */
  k: number | null;
  /** The lens front on screen, in px. */
  cx: number;
  cy: number;
}

const wA: Pose = { p: V(), q: new THREE.Quaternion() };
const wB: Pose = { p: V(), q: new THREE.Quaternion() };
const proj = V(),
  lensFront = V(),
  lensFwd = V(),
  lookNow = V();

export function step(
  rig: Rig,
  run: Run,
  hud: HudEls,
  dt: number,
  w: number,
  h: number,
  pointer: { x: number; y: number },
  loaded: boolean,
): FrameOut {
  const { cam, dslr, J } = rig;
  run.t += dt;
  const t = run.t;
  const out: FrameOut = { k: null, cx: w / 2, cy: h / 2 };

  // ---- lights up ----
  const lu = eout(clamp01(t / T.lightsUp));
  rig.key.intensity = 3.1 * lu;
  rig.rim.intensity = 1.5 * lu;
  rig.fill.intensity = 0.35 * lu;
  rig.hemi.intensity = 0.08 + 0.25 * lu;

  // ---- decide lock / click: never before loading is done ----
  if (loaded && run.lockAt === null) {
    if (run.skipped) run.lockAt = t - T.lock + 0.05;
    else if (t >= T.minClick - T.lock) run.lockAt = Math.max(t, RAISE_END);
  }
  if (run.lockAt !== null && run.clickAt === null && t >= run.lockAt + T.lock) run.clickAt = t;

  // ---- body pose ----
  const breath = Math.sin(t * 2.1);
  const raise = eio(clamp01((t - T.raise[0]) / T.raise[1]));
  const lookUp = eio(clamp01((t - T.lookUp[0]) / (T.lookUp[1] - T.lookUp[0])));
  const focusing = t > T.raise[0] + T.raise[1] * 0.8 && run.clickAt === null;
  J.hips.position.x = Math.sin(t * 0.9) * 0.006;
  J.spine.rotation.x = lerp(0.02, 0.07, raise) + breath * 0.006;
  J.spine.rotation.z = Math.sin(t * 0.9) * 0.01;
  J.chest.scale.setScalar(1 + breath * 0.006);
  const headX = lerp(lerp(0.5, 0.02, lookUp), 0.1, raise),
    headZ = lerp(0, -0.07, raise);
  J.neck.rotation.x = headX * 0.35;
  J.head.rotation.x = headX * 0.65;
  J.head.rotation.z = headZ;
  J.head.rotation.y = lerp(Math.sin(t * 0.7) * 0.08 * (1 - lookUp), 0, raise);
  // left eye closes at the viewfinder; blink otherwise
  const blink = t % 3.4 > 3.25 ? 0.15 : 1;
  J.eyes[1].scale.y = lerp(blink, 0.12, raise);
  J.eyes[0].scale.y = raise > 0.5 ? 1 : blink;

  // ---- focus hunting ----
  let hunt = 0;
  if (focusing) {
    hunt = Math.sin(t * 3.1) * 0.5 + Math.sin(t * 7.3) * 0.2;
    dslr.focusRing.rotation.z += dt * (1.4 + Math.sin(t * 1.7) * 1.2);
  }
  dslr.handPivotL.rotation.z = focusing ? Math.sin(t * 3.1) * 0.22 : dslr.handPivotL.rotation.z * 0.9;
  dslr.front.position.z = 0.072 + (focusing ? (Math.sin(t * 1.3) * 0.5 + 0.5) * 0.012 : 0);

  // ---- camera transform: chest pose → eye pose ----
  worldOf(J.chest, poseA, wA);
  worldOf(J.head, poseB, wB);
  dslr.group.position.lerpVectors(wA.p, wB.p, raise);
  dslr.group.quaternion.slerpQuaternions(wA.q, wB.q, raise);
  if (focusing) {
    dslr.group.rotateY(hunt * 0.012);
    dslr.group.rotateX(Math.sin(t * 2.3) * 0.006);
  }
  dslr.group.updateMatrixWorld(true);

  // ---- click ----
  let flashK = 0;
  if (run.clickAt !== null) {
    const c = t - run.clickAt;
    const press = c < T.press ? Math.sin((c / T.press) * Math.PI) : 0;
    dslr.finger.position.y = 0.068 - press * 0.007;
    flashK = c >= T.press * 0.5 ? Math.exp(-(c - T.press * 0.5) * 9) : 0;
    hud.blk.style.opacity = c > T.press * 0.5 && c < T.press * 0.5 + 0.07 ? "0.55" : "0";
  }
  dslr.flashMat.emissiveIntensity = flashK * 12;
  rig.flashLight.intensity = flashK * 9;
  rig.flashLight.position.copy(dslr.group.localToWorld(V().set(0, 0.09, 0.08)));
  hud.flash.style.opacity = String(flashK * 0.92);

  // ---- arms + strap ----
  J.root.updateMatrixWorld(true);
  const sR = J.shR.getWorldPosition(V()),
    sL = J.shL.getWorldPosition(V());
  const wristR = dslr.group.localToWorld(V().set(-0.105, -0.05, -0.01));
  const wristL = dslr.handPivotL.localToWorld(V().set(0.03, -0.062, -0.04));
  const poleR = sR.clone().add(V().set(-0.6, -1, -0.2)),
    poleL = sL.clone().add(V().set(0.25, -1, 0.15));
  placeArm(J, J.armR, sR, wristR, poleR);
  placeArm(J, J.armL, sL, wristL, poleL);
  if ((run.strapTick++ & 1) === 0) updateStrap(dslr, J);

  // ---- viewer camera ----
  const px = pointer.x * 0.12,
    py = pointer.y * 0.06;
  let fov = 30;
  if (run.clickAt === null || t - run.clickAt < T.dollyDelay) {
    cam.position.set(rig.camHome.x + px, rig.camHome.y + py, rig.camHome.z);
    lookNow.copy(rig.lookHome).lerp(dslr.group.position, raise * 0.2);
    cam.lookAt(lookNow);
    run.camFrom.copy(cam.position);
    run.lookFrom.copy(lookNow);
  } else {
    const d = clamp01((t - run.clickAt - T.dollyDelay) / T.dolly),
      e = eio(d);
    lensFront.copy(dslr.front.localToWorld(V().set(0, 0, 0.035)));
    lensFwd.copy(dslr.front.localToWorld(V().set(0, 0, 1))).sub(dslr.front.localToWorld(V())).normalize();
    const target = lensFront.clone().addScaledVector(lensFwd, 0.055);
    cam.position.lerpVectors(run.camFrom, target, e);
    lookNow.lerpVectors(run.lookFrom, lensFront, Math.min(1, e * 1.6));
    cam.lookAt(lookNow);
    fov = lerp(30, 24, e);
    if (d >= T.irisAt && run.irisT === null) run.irisT = t;
  }
  if (cam.fov !== fov) {
    cam.fov = fov;
    cam.updateProjectionMatrix();
  }
  if (run.irisT !== null) {
    cam.updateMatrixWorld();
    proj.copy(lensFront).project(cam);
    out.k = clamp01((t - run.irisT) / T.iris);
    out.cx = (proj.x * 0.5 + 0.5) * w;
    out.cy = (-proj.y * 0.5 + 0.5) * h;
  }

  // ---- HUD: phase text + focus brackets ----
  if (run.clickAt !== null) setPhase(run, hud, "Click.");
  else if (run.lockAt !== null) setPhase(run, hud, "Hold still");
  else if (t >= RAISE_END) setPhase(run, hud, t > 5 ? "Waiting for the light" : "Finding focus");
  else if (t >= T.raise[0]) setPhase(run, hud, "Raising the camera");
  else setPhase(run, hud, "Setting up the shot");
  hud.lt.textContent = loaded ? "Loaded" : "Loading";

  cam.updateMatrixWorld();
  const aim = raise > 0.2 ? dslr.lens.localToWorld(V().set(0, 0, 0.09)) : J.head.localToWorld(V());
  proj.copy(aim).project(cam);
  const bx = (proj.x * 0.5 + 0.5) * w,
    by = (-proj.y * 0.5 + 0.5) * h;
  const locked = run.lockAt !== null;
  const sz = (locked ? 96 : 120 + hunt * 14) * Math.min(1, Math.max(0.7, h / 900));
  hud.brk.style.width = hud.brk.style.height = `${sz}px`;
  hud.brk.style.transform = `translate(${bx}px, ${by}px) translate(-50%, -50%)`;
  hud.brk.style.opacity = t > T.lightsUp * 0.8 && run.clickAt === null ? "1" : "0";
  hud.brk.classList.toggle("lock", locked);
  hud.af.textContent = locked ? "AF · locked" : "AF · searching";

  return out;
}
