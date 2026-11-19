/**
 * Stylized vinyl figure of Jainam, ported from docs/intro-reference.html with
 * the look frozen to his photos (no look switching). No logos anywhere.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Dslr } from "./buildDslr";
import { mat, mesh, V } from "./util";
import { segment } from "./pose";

export const LOOK = {
  skin: "#b47c55", // warm medium brown
  hair: "#110c0a", // thick curls with volume on top, short sides
  beardOpacity: 0.2, // light stubble
  top: "#2b2b2e", // charcoal T-shirt, short sleeves
  shorts: "#1d1e21", // black, above the knee
  socks: "#f6f4ef", // white crew socks
  // high-top sneakers: red patent overlays on off-white leather
  kicks: { base: "#f4ecea", over: "#c40f2b", collar: "#f4ecea", flap: "#c40f2b", mid: "#f1ebe3", sole: "#b80e28", lace: "#f7f3ef" },
} as const;

export interface Arm {
  sl: THREE.Mesh;
  up: THREE.Mesh;
  fo: THREE.Mesh;
  el: THREE.Mesh;
}

export interface Jainam {
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  shL: THREE.Group;
  shR: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Group[];
  /** Upper and lower arm lengths. */
  A: number;
  B: number;
  armL: Arm;
  armR: Arm;
  strap: THREE.Mesh;
}

export function buildJainam(scene: THREE.Scene, dslr: Dslr): Jainam {
  const K = LOOK.kicks;
  const patent = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.05 });
  const skin = mat(LOOK.skin, 0.55),
    hair = mat(LOOK.hair, 0.85),
    top = mat(LOOK.top, 0.88),
    shorts = mat(LOOK.shorts, 0.85),
    sock = mat(LOOK.socks, 0.95),
    kb = mat(K.base, 0.55),
    kc = mat(K.collar, 0.55),
    ks = mat(K.sole, 0.7),
    kmid = mat(K.mid, 0.6),
    kl = mat(K.lace, 0.7),
    foam = mat(0xf0cf72, 0.8),
    ko = patent(K.over),
    kf = patent(K.flap),
    dark = mat(0x0a0808, 0.25),
    lip = mat(0x6b3b32, 0.6),
    white = mat(0xffffff, 0.2, 0, { emissive: 0xffffff, emissiveIntensity: 0.6 });

  const root = new THREE.Group();
  root.rotation.y = 0.09;
  scene.add(root);
  const hips = new THREE.Group();
  hips.position.set(0, 0.92, 0);
  root.add(hips);
  mesh(new THREE.CapsuleGeometry(0.15, 0.06, 8, 20), shorts, hips, [0, 0, 0]).scale.set(1.08, 1, 0.78);

  // legs (static stance, slight weight on the right leg)
  const leg = (s: number, kneeZ: number) => {
    const H = V().set(s * 0.088, 0.9, 0),
      K2 = V().set(s * 0.1, 0.5, kneeZ),
      A = V().set(s * 0.105, 0.13, 0);
    const th = mesh(new THREE.CapsuleGeometry(0.064, H.distanceTo(K2), 8, 18), skin, root);
    segment(th, H, K2);
    const sEnd = H.clone().lerp(K2, 0.6);
    const sh = mesh(new THREE.CapsuleGeometry(0.083, H.distanceTo(sEnd), 8, 18), shorts, root);
    segment(sh, H, sEnd);
    const cf = mesh(new THREE.CylinderGeometry(0.086, 0.088, 0.03, 22), shorts, root);
    cf.position.copy(sEnd);
    cf.quaternion.copy(sh.quaternion);
    const sn = mesh(new THREE.CapsuleGeometry(0.054, K2.distanceTo(A), 8, 18), skin, root);
    segment(sn, K2, A);
    const sTop = A.clone().lerp(K2, 0.3),
      sBot = A.clone().setY(0.15);
    const so = mesh(new THREE.CapsuleGeometry(0.059, sTop.distanceTo(sBot), 6, 16), sock, root);
    segment(so, sBot, sTop);

    // high-top sneaker, panels from the reference photo (no logos)
    const f = new THREE.Group();
    f.position.set(s * 0.108, 0, 0.035);
    f.rotation.y = -s * 0.12;
    root.add(f);
    const rb = (w: number, h: number, d: number, m: THREE.Material, p: [number, number, number], r: [number, number, number] = [0, 0, 0], rad = 0.012) =>
      mesh(new RoundedBoxGeometry(w, h, d, 3, rad), m, f, p, r);
    rb(0.122, 0.014, 0.29, ks, [0, 0.008, 0], [0, 0, 0], 0.006); // red outsole
    rb(0.118, 0.027, 0.282, kmid, [0, 0.028, 0], [0, 0, 0], 0.01); // off-white midsole
    rb(0.11, 0.086, 0.27, kb, [0, 0.08, 0], [0, 0, 0], 0.035); // off-white leather base
    rb(0.114, 0.048, 0.085, ko, [0, 0.064, 0.095], [0, 0, 0], 0.022); // toe cap
    rb(0.116, 0.036, 0.2, ko, [0, 0.06, 0.03], [0, 0, 0], 0.014); // side band
    rb(0.118, 0.105, 0.088, ko, [0, 0.093, -0.093], [0, 0, 0], 0.026); // heel
    [-1, 1].forEach((q) => rb(0.016, 0.03, 0.15, ko, [q * 0.031, 0.118, 0.033], [-0.38, 0, 0], 0.007)); // eyestays
    mesh(new THREE.CylinderGeometry(0.064, 0.066, 0.09, 28), kc, f, [0, 0.155, -0.045]); // ankle collar
    mesh(new THREE.CylinderGeometry(0.0675, 0.0675, 0.055, 28, 1, true, Math.PI * 0.15, Math.PI * 1.7), kf, f, [0, 0.17, -0.045]); // ankle flap
    mesh(new THREE.TorusGeometry(0.062, 0.011, 8, 28), kc, f, [0, 0.2, -0.045], [Math.PI / 2, 0, 0]);
    rb(0.046, 0.026, 0.15, kb, [0, 0.122, 0.035], [-0.38, 0, 0], 0.011); // tongue
    rb(0.03, 0.012, 0.02, foam, [0, 0.2, 0.0], [-0.2, 0, 0], 0.005); // tongue foam
    for (let k = 0; k < 5; k++) mesh(new THREE.BoxGeometry(0.05, 0.006, 0.009), kl, f, [0, 0.106 + k * 0.017, 0.088 - k * 0.031], [-0.38, 0, 0]);
  };
  leg(-1, 0.0);
  leg(1, 0.035);

  const spine = new THREE.Group();
  spine.position.y = 0.08;
  hips.add(spine);
  const torso = mesh(new THREE.CapsuleGeometry(0.17, 0.25, 8, 24), top, spine, [0, 0.2, 0]);
  torso.scale.set(1.02, 1, 0.7);
  const chest = new THREE.Group();
  chest.position.y = 0.22;
  spine.add(chest);
  const shL = new THREE.Group();
  shL.position.set(0.19, 0.12, 0);
  chest.add(shL);
  const shR = new THREE.Group();
  shR.position.set(-0.19, 0.12, 0);
  chest.add(shR);
  mesh(new THREE.SphereGeometry(0.074, 20, 14), top, shL);
  mesh(new THREE.SphereGeometry(0.074, 20, 14), top, shR);
  const neck = new THREE.Group();
  neck.position.set(0, 0.19, 0.0);
  chest.add(neck);
  mesh(new THREE.CapsuleGeometry(0.05, 0.06, 6, 16), skin, neck, [0, 0.03, 0]);
  mesh(new THREE.TorusGeometry(0.062, 0.014, 8, 24), top, neck, [0, -0.005, 0], [Math.PI / 2, 0, 0]);

  const head = new THREE.Group();
  head.position.set(0, 0.15, 0.01);
  neck.add(head);
  mesh(new THREE.SphereGeometry(0.125, 40, 28), skin, head).scale.set(0.92, 1.08, 0.98);
  mesh(new THREE.SphereGeometry(0.07, 24, 16), skin, head, [0, -0.06, 0.03]).scale.set(1.15, 0.8, 1); // jaw
  [-1, 1].forEach((s) => mesh(new THREE.SphereGeometry(0.03, 14, 12), skin, head, [s * 0.116, 0, 0]).scale.set(0.5, 1, 0.8));
  const eyes: THREE.Group[] = [];
  [-1, 1].forEach((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.042, 0.012, 0.112);
    head.add(e);
    mesh(new THREE.SphereGeometry(0.0145, 16, 12), dark, e).castShadow = false;
    mesh(new THREE.SphereGeometry(0.0042, 8, 8), white, e, [0.004, 0.005, 0.012]).castShadow = false;
    eyes.push(e);
    mesh(new THREE.CapsuleGeometry(0.0085, 0.032, 4, 8), hair, head, [s * 0.046, 0.049, 0.114], [0, 0, Math.PI / 2 - s * 0.1]); // brow
  });
  mesh(new THREE.SphereGeometry(0.019, 16, 12), skin, head, [0, -0.018, 0.123]).scale.set(0.85, 1, 1); // nose
  mesh(new THREE.TorusGeometry(0.026, 0.0036, 8, 24, Math.PI), lip, head, [0, -0.046, 0.115], [0, 0, Math.PI]);
  const teeth = mesh(new THREE.CircleGeometry(0.024, 24, Math.PI, Math.PI), mat(0xf7f3ea, 0.3), head, [0, -0.047, 0.1175]);
  teeth.castShadow = false;

  // hair: a cap plus seeded curls, volume on top and short sides
  const cap = mesh(new THREE.SphereGeometry(0.132, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, head, [0, 0.012, -0.006], [-0.28, 0, 0]);
  cap.scale.set(0.95, 1.08, 1.02);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 46; k++) {
    const th = rnd() * Math.PI * 2,
      ph = Math.acos(1 - rnd() * 0.95);
    const x = Math.sin(ph) * Math.cos(th),
      y = Math.cos(ph),
      z = Math.sin(ph) * Math.sin(th);
    if (y < 0.35 && z < 0.2 && Math.abs(x) > 0.6) continue; // keep the sides short
    const r = 0.128 + (y > 0.6 ? 0.03 : 0.015) + rnd() * 0.012;
    mesh(new THREE.SphereGeometry(0.03 + rnd() * 0.012, 12, 10), hair, head, [x * r * 0.95, 0.02 + y * r * 1.12 + (z > 0 ? 0.008 : 0), z * r + 0.008]);
  }
  mesh(new THREE.SphereGeometry(0.03, 12, 10), hair, head, [-0.03, 0.11, 0.1]);
  mesh(new THREE.SphereGeometry(0.027, 12, 10), hair, head, [0.025, 0.112, 0.102]);

  // light stubble
  const bm = new THREE.MeshStandardMaterial({ color: LOOK.hair, roughness: 0.9, transparent: true, opacity: LOOK.beardOpacity });
  const b = mesh(new THREE.SphereGeometry(0.1265, 36, 20, 0.37, 2.4, Math.PI * 0.52, Math.PI * 0.42), bm, head, [0, -0.004, 0.004]);
  b.scale.set(0.93, 1.08, 0.99);
  b.castShadow = false;
  const j = mesh(new THREE.SphereGeometry(0.0712, 24, 16, 0.37, 2.4, Math.PI * 0.3, Math.PI * 0.7), bm, head, [0, -0.06, 0.03]);
  j.scale.set(1.15, 0.8, 1);
  mesh(new THREE.CapsuleGeometry(0.006, 0.034, 4, 8), bm, head, [0, -0.038, 0.122], [0, 0, Math.PI / 2]);

  // arms (placed in world space by IK every frame); the sleeve covers 42% of the upper arm
  const A = 0.29,
    B = 0.27;
  const arm = (): Arm => ({
    sl: mesh(new THREE.CapsuleGeometry(0.068, 0.1, 8, 18), top, scene),
    up: mesh(new THREE.CapsuleGeometry(0.05, A, 8, 18), skin, scene),
    fo: mesh(new THREE.CapsuleGeometry(0.045, B, 8, 18), skin, scene),
    el: mesh(new THREE.SphereGeometry(0.05, 14, 10), skin, scene),
  });
  const armL = arm(),
    armR = arm();

  // hands (children of the DSLR)
  mesh(new RoundedBoxGeometry(0.04, 0.095, 0.075, 4, 0.018), skin, dslr.group, [-0.098, -0.006, 0.014]);
  mesh(new THREE.CapsuleGeometry(0.011, 0.03, 4, 8), skin, dslr.group, [-0.07, 0.03, -0.045], [0.3, 0, -0.4]);
  mesh(new RoundedBoxGeometry(0.078, 0.03, 0.09, 4, 0.014), skin, dslr.handPivotL, [0.008, -0.05, 0]);
  mesh(new THREE.CapsuleGeometry(0.01, 0.03, 4, 8), skin, dslr.handPivotL, [0.042, -0.026, 0.01], [0.2, 0, 0.9]);
  mesh(new THREE.CapsuleGeometry(0.0095, 0.034, 4, 8), skin, dslr.finger, [0, 0, 0], [Math.PI / 2, 0, 0]);

  const strap = new THREE.Mesh(new THREE.BufferGeometry(), mat(0x141414, 0.9));
  strap.castShadow = true;
  scene.add(strap);

  return { root, hips, spine, chest, shL, shR, neck, head, eyes, A, B, armL, armR, strap };
}
