/**
 * The intro's WebGL scene. This module (and three.js with it) is only ever
 * loaded with a dynamic import from components/intro/ShutterIntro.tsx, so it
 * stays out of the site's main bundle. createIntroScene throws when WebGL is
 * unavailable; the caller then falls back to the plain counter + fade.
 */
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildDslr } from "./buildDslr";
import { buildJainam } from "./buildJainam";
import { newRun, skip, step, type FrameOut, type HudEls, type Rig } from "./timeline";

export interface IntroScene {
  /** Advance and render one frame. */
  frame(dt: number, pointer: { x: number; y: number }, loaded: boolean): FrameOut;
  skip(): void;
  /** Dispose every geometry, material and texture, and release the WebGL context. */
  dispose(): void;
}

const MAX_DPR = 1.75;

export function createIntroScene(canvas: HTMLCanvasElement, hud: HudEls): IntroScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); // throws without WebGL
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_DPR));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  // three r0.187 removed PCFSoftShadowMap (it falls back to PCF with a warning)
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0b0b);
  scene.fog = new THREE.Fog(0x0b0b0b, 6, 12);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.22;
  room.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) => x.dispose());
  });
  pmrem.dispose();

  const cam = new THREE.PerspectiveCamera(30, 1, 0.005, 40);
  const camHome = new THREE.Vector3(0.36, 1.25, 4.5);
  const lookHome = new THREE.Vector3(0, 0.92, 0);

  const hemi = new THREE.HemisphereLight(0xfff1e2, 0x0b0b0b, 0.3);
  scene.add(hemi);
  const key = new THREE.SpotLight(0xffe2b8, 0, 0, 0.5, 0.65, 0);
  key.position.set(-2.1, 4.2, 3.0);
  key.target.position.set(0, 0.8, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xa9c2ff, 0);
  rim.position.set(2.4, 2.6, -3);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 0);
  fill.position.set(2.5, 1.5, 3);
  scene.add(fill);
  const flashLight = new THREE.PointLight(0xffffff, 0, 6, 0);
  scene.add(flashLight);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x111010, roughness: 0.92 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const dslr = buildDslr(scene);
  const J = buildJainam(scene, dslr);
  const rig: Rig = { cam, camHome, lookHome, hemi, key, rim, fill, flashLight, dslr, J };
  const run = newRun();

  // ---- size: the canvas's own box, re-read at most once per frame ----
  let dirty = true;
  const onResize = () => (dirty = true);
  window.addEventListener("resize", onResize);
  const applySize = () => {
    dirty = false;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    // Keep ~1.5 m of width in frame on any screen shape: pulls back smoothly as the screen gets
    // narrower (no jump at a breakpoint), and centres him more on portrait phones.
    const fit = 0.75 / (Math.tan(THREE.MathUtils.degToRad(15)) * cam.aspect);
    camHome.z = Math.min(7, Math.max(4.5, fit));
    camHome.x = 0.36 * Math.min(1, cam.aspect);
    cam.updateProjectionMatrix();
  };

  // ---- performance guard: if the first 30 frames average under 40 fps, go cheaper ----
  let frames = 0;
  let frameTime = 0;
  let degraded = false;
  const degrade = () => {
    degraded = true;
    renderer.shadowMap.enabled = false;
    key.castShadow = false;
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => (x.needsUpdate = true));
    });
    renderer.setPixelRatio(1);
    dirty = true;
  };

  return {
    frame(dt, pointer, loaded) {
      if (dirty) applySize();
      if (!degraded && frames < 30) {
        // the very first frame includes shader compilation; leave it out
        if (frames > 0) frameTime += dt;
        if (++frames === 30 && frameTime / 29 > 1 / 40) degrade();
      }
      const out = step(rig, run, hud, dt, canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, pointer, loaded);
      renderer.render(scene, cam);
      return out;
    },
    skip() {
      skip(run);
    },
    dispose() {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(run.phaseTimer);
      const mats = new Set<THREE.Material>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (Array.isArray(m.material) ? m.material : m.material ? [m.material] : []).forEach((x) => mats.add(x));
      });
      mats.forEach((m) => m.dispose());
      envRT.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
