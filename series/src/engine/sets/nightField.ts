// SET S — night battlefield: bare straw-littered soil, a row of dark houses with a few lit windows on the horizon,
// an optional canal strip. Dimensions and colours are parameters so the comparison loop can tune them.
import * as THREE from "three";
import { rng } from "../core/rng";
import { makeRng } from "../tex/pocRng";
import { noiseCanvas, scatterStrokes, toTexture } from "../tex/textures";
import { groundRelief } from "../tex/relief";

export type NightFieldParams = {
  ground: { dark: string; light: string; straw: string; strawCount: number; repeat: number };
  houses: { z: number; count: number; spanX: number; wall: string; roof: string; window: string; windowGain: number; lit: number; seed: number; height: [number, number] };
  canal?: { x: number; width: number };
  /** a low writing desk of dark boards on two trestles, with a papyrus roll and a brush on it: [x, z] */
  platform?: [number, number] | null;
};
export const NIGHT_FIELD_DEFAULTS: NightFieldParams = {
  ground: { dark: "#1c0c08", light: "#5a3020", straw: "#8a5a3a", strawCount: 900, repeat: 40 },
  platform: [0, -2],
  houses: { z: -150, count: 22, spanX: 320, wall: "#3a2a24", roof: "#24382c", window: "#ffd9a0", windowGain: 2.2, lit: 0.35, seed: 5, height: [9, 16] },
};

export const buildNightField = (scene: THREE.Scene, p: NightFieldParams) => {
  const c = noiseCanvas({ size: 1024, seed: 21, dark: p.ground.dark, light: p.ground.light, baseCells: 24, octaves: 5, contrast: 1.5, grain: 0.35 });
  scatterStrokes(c, makeRng(9), p.ground.strawCount, p.ground.straw, [30, 110], [1, 2.4], [0.3, 0.8]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundRelief(c, 22, { repeat: [p.ground.repeat, p.ground.repeat], strength: 2.2, roughness: 0.95, cells: 64 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const h = p.houses, r = rng(h.seed);
  const wall = new THREE.MeshStandardMaterial({ color: h.wall, roughness: 0.95 }), roof = new THREE.MeshStandardMaterial({ color: h.roof, roughness: 0.85 });
  const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(h.window).multiplyScalar(h.windowGain) }), dark = new THREE.MeshStandardMaterial({ color: "#120a08" });
  const pyramid = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
  for (let i = 0; i < h.count; i++) {
    const w = 10 + r() * 8, d = 9 + r() * 5, hh = h.height[0] + r() * (h.height[1] - h.height[0]);
    const x = ((i + 0.5) / h.count - 0.5) * h.spanX + (r() - 0.5) * 6, z = h.z + (r() - 0.5) * 30;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wall);
    body.position.set(x, hh / 2, z);
    const rf = new THREE.Mesh(pyramid, roof);
    rf.rotation.y = Math.PI / 4;
    const holder = new THREE.Group();
    holder.add(rf);
    holder.scale.set(w * 1.08, hh * 0.45, d * 1.08);
    holder.position.set(x, hh + hh * 0.225, z);
    scene.add(body, holder);
    const cols = Math.max(2, Math.round(w / 4)), rows = Math.max(1, Math.round(hh / 5));
    for (let a = 0; a < cols; a++)
      for (let b = 0; b < rows; b++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.9), r() < h.lit ? lit : dark);
        win.position.set(x + ((a + 0.5) / cols - 0.5) * w * 0.8, ((b + 0.6) / rows) * hh * 0.85, z + d / 2 + 0.05);
        scene.add(win);
      }
  }
  // the writing desk: two trestles, a plank top, a papyrus roll and a brush; the boy writes a name on it
  if (p.platform) {
    const [px, pz] = p.platform;
    const dark = new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 0.85 });
    const plank = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 3.4), new THREE.MeshStandardMaterial({ color: "#4a3626", roughness: 0.8 }));
    plank.position.set(px, 2.6, pz);
    const legs: THREE.Mesh[] = [];
    for (const sx of [-2.4, 2.4]) {
      const t1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.22), dark);
      t1.position.set(px + sx, 1.3, pz - 1.1); t1.rotation.x = 0.28;
      const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.6, 0.22), dark);
      t2.position.set(px + sx, 1.3, pz + 1.1); t2.rotation.x = -0.28;
      legs.push(t1, t2);
    }
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3.2, 10), new THREE.MeshStandardMaterial({ color: "#d8c9a8", roughness: 0.9 }));
    roll.position.set(px - 1.2, 2.95, pz); roll.rotation.z = Math.PI / 2;
    const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 6), new THREE.MeshStandardMaterial({ color: "#1a1410", roughness: 0.6 }));
    brush.position.set(px + 1.9, 2.8, pz + 0.5); brush.rotation.z = Math.PI / 2; brush.rotation.y = 0.3;
    const ink = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.4, 10), new THREE.MeshStandardMaterial({ color: "#0e0c0a", roughness: 0.35, metalness: 0.1 }));
    ink.position.set(px + 1.4, 2.85, pz - 0.9);
    for (const m of [plank, ...legs, roll, brush, ink]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  }

// the near village: a second, closer row of houses and a broken dry-stone wall between the field and the horizon,
// so a wide shot reads as a place with depth instead of a flat backdrop (the reference always has a second layer)
const nv = rng(h.seed + 91);
for (let i = 0; i < 9; i++) {
const w = 8 + nv() * 7, d = 7 + nv() * 5, hh = 7 + nv() * 6;
const x = ((i + 0.5) / 9 - 0.5) * 150 + (nv() - 0.5) * 14, z = -34 - nv() * 26;
const body = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wall);
body.position.set(x, hh / 2, z);
const rf = new THREE.Mesh(pyramid, roof);
rf.rotation.y = Math.PI / 4;
const holder = new THREE.Group();
holder.add(rf);
holder.scale.set(w * 1.1, hh * 0.5, d * 1.1);
holder.position.set(x, hh + hh * 0.25, z);
scene.add(body, holder);
body.castShadow = true; body.receiveShadow = true;
const cols = Math.max(2, Math.round(w / 4)), rows = Math.max(1, Math.round(hh / 5));
for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.7), nv() < 0.22 ? lit : dark);
win.position.set(x + ((a + 0.5) / cols - 0.5) * w * 0.78, ((b + 0.6) / rows) * hh * 0.8, z + d / 2 + 0.06);
scene.add(win);
}
}
// a low wall with a gap where the path runs, and a handful of fence posts
const wallMat = new THREE.MeshStandardMaterial({ color: p.ground.straw, roughness: 0.95 });
for (const [xa, xb] of [[-62, -5], [5, 62]]) {
const seg = new THREE.Mesh(new THREE.BoxGeometry(xb - xa, 1.8, 1.2), wallMat);
seg.position.set((xa + xb) / 2, 0.9, -27);
seg.castShadow = true; seg.receiveShadow = true;
scene.add(seg);
}
const post = new THREE.MeshStandardMaterial({ color: "#2a1c14", roughness: 0.9 });
for (let i = -6; i <= 6; i++) {
if (Math.abs(i) < 2) continue;
const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), post);
b.position.set(i * 4.2, 1.6, -24);
scene.add(b);
}
};
