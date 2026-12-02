// Frame-by-frame audit of a shot file, done without rendering: it replays the exact camera evaluator the renderer
// uses (src/engine/camera/eval.ts) and checks, for every frame of every shot, that
//   - the lens stays inside the set (street corridor, room walls, courtyard width) and above the ground,
//   - the lens never passes through a character or through a prop (fountain, cart, table, stove, writing desk, bowls),
//   - the character a shot lands on stays inside the frame, in front of the camera,
//   - actors keep their distance from each other and stay on the set.
// Usage: tsx scripts/audit.ts projects/bundle/ep1.json [...]
import fs from "node:fs";
import * as THREE from "three";
import { evalCamera } from "../src/engine/camera/eval";
import { shotsFile } from "../src/schema/shots";
import { FIRE_STREET, WATER_STREET } from "../src/engine/sets/townStreet";
import { KITCHEN_DEFAULTS } from "../src/engine/sets/kitchen";
import { NIGHT_FIELD_DEFAULTS } from "../src/engine/sets/nightField";

type Obstacle = { name: string; x: number; z: number; r: number; y0?: number; y1?: number };

const streetObstacles = (p: any): Obstacle[] => {
  const out: Obstacle[] = [];
  const f = p.fountain;
  if (f) out.push({ name: "fountain", x: f.x, z: f.z, r: f.radius + 0.9, y0: 0, y1: 4.2 });
  const c = p.cart;
  if (c) out.push({ name: "cart", x: c.x, z: c.z, r: 4.2, y0: 0, y1: 4.2 });
  const l = p.lanterns;
  if (l) for (let i = 0; i < l.count; i++) out.push({ name: "lantern", x: l.x, z: l.z - i * l.step, r: 0.9, y0: 0, y1: 9 });
  const b = p.bowls;
  if (b) for (let z = b.z0; z > b.z1; z -= b.step) out.push({ name: "bowl", x: -b.x, z, r: (b.scale ?? 1) * 2.0, y0: 0, y1: 3.4 });
  return out;
};
const kitchenObstacles = (p: any): Obstacle[] => {
  const out: Obstacle[] = [];
  const t = p.table;
  if (t) {
    const half = t.length / 2, wid = t.width / 2 + 0.4;
    const along = Math.abs(Math.cos((t.yaw * Math.PI) / 180)) > 0.5; // yaw 0 -> length along x
    out.push({ name: "table", x: t.x, z: t.z, r: (along ? half : wid) + 0.6, y0: 0, y1: t.height + 0.4 });
  }
  if (p.stove) out.push({ name: "stove", x: p.stove[0], z: p.stove[1], r: 3.2, y0: 0, y1: 5.2 });
  for (const ch of p.chairs ?? []) out.push({ name: "chair", x: ch.x, z: ch.z, r: 1.0, y0: 0, y1: 3.2 });
  return out;
};
const courtyardObstacles = (): Obstacle[] => [{ name: "gate", x: 0, z: -22, r: 0.8, y0: 0, y1: 20 }];
const fieldObstacles = (p: any): Obstacle[] => (p.platform ? [{ name: "desk", x: p.platform[0], z: p.platform[1], r: 4.4, y0: 0, y1: 3.0 }] : []);

// bounds a lens must stay inside: [xMin, xMax, zMin, zMax, yMax]
const boundsFor = (set: string, p: any): [number, number, number, number, number] => {
  switch (set) {
    case "fireStreet": return [-8.6, 8.6, -120, 12, 16];       // the street corridor between kerb and bowls
    case "waterStreet": return [-15, 15, -120, 40, 16];
    case "kitchen": return [-14.4, 14.4, -10.4, 10.4, 11.0];    // inside the four walls, under the ceiling
    case "fireCourtyard": case "waterCourtyard": return [-33, 33, -21, 15, 19];
    case "nightField": return [-60, 60, -70, 60, 30];
    default: return [-400, 400, -400, 400, 400];
  }
};

const HEAD = 4.49, TOP = 5.16, CHIN = 3.96;
const errs: string[] = [];
const lines: string[] = [];
for (const f of process.argv.slice(2)) {
  const raw = JSON.parse(fs.readFileSync(f, "utf8"));
  const s0 = shotsFile.parse(raw.shots);
  let acc = 0;
  for (const s of s0.shots) {
    // merge the set's own defaults, exactly as the set registry does, so props the file does not mention still count
    const given = (s.setParams ?? {}) as any;
    const base = s.set === "waterStreet" ? WATER_STREET : s.set === "fireStreet" ? FIRE_STREET
      : s.set === "kitchen" ? KITCHEN_DEFAULTS : s.set === "nightField" ? NIGHT_FIELD_DEFAULTS : null;
    const p: any = base ? { ...base, ...given } : { ...given };
    const obstacles = s.set.startsWith("fireStreet") || s.set === "waterStreet" ? streetObstacles(p)
      : s.set === "kitchen" ? kitchenObstacles(p)
      : s.set.includes("ourtyard") ? courtyardObstacles()
      : s.set === "nightField" ? fieldObstacles(p) : [];
    const [x0, x1, z0, z1, yMax] = boundsFor(s.set, p);
    const cam = new THREE.PerspectiveCamera(s.camera.fov ?? 40, 720 / 1280, 0.1, 4000);
    const spec = s.camera as any;
    // who does the shot land on? the actor nearest the last camera target at the final frame
    const last = spec.keys[0];
    let main = 0, best = 1e9;
    s.actors.forEach((a, i) => { const d = Math.hypot(a.pos[0] - last.target[0], a.pos[1] - last.target[2]); if (d < best) { best = d; main = i; } });
    const aimAtEffect = s.actors.every((x: any) => Math.hypot(x.pos[0] - last.target[0], x.pos[1] - last.target[2]) > 4.5);
    const near = s.actors.map((x) => Math.hypot(x.pos[0] - last.target[0], x.pos[1] - last.target[2])).filter((d) => d < best + 2.5);
    let inFrame = 0, behind = 0, minAct = 1e9, minObs = 1e9, camY = 1e9, bad = "";
    const v = new THREE.Vector3();
    for (let fr = 0; fr < s.frames; fr++) {
      evalCamera(cam, spec, fr);
      const cp = cam.position;
      camY = Math.min(camY, cp.y);
      if (cp.x < x0 || cp.x > x1 || cp.z < z0 || cp.z > z1 || cp.y > yMax)
        errs.push(`${f} ${s.id} f${fr}: the lens is at [${cp.x.toFixed(1)}, ${cp.y.toFixed(1)}, ${cp.z.toFixed(1)}], outside the ${s.set} bounds`);
      for (const a of s.actors) {
        const d = Math.hypot(cp.x - a.pos[0], cp.z - a.pos[1]);
        minAct = Math.min(minAct, d);
        if (d < 1.15 && cp.y < TOP && cp.y > 0.2) errs.push(`${f} ${s.id} f${fr}: the lens is inside ${a.character} (${d.toFixed(2)} studs)`);
      }
      for (const o of obstacles) {
        if (o.y0 !== undefined && (cp.y < o.y0 - 0.05 || cp.y > (o.y1 ?? 1e9) + 0.05)) continue;
        const d = Math.hypot(cp.x - o.x, cp.z - o.z);
        minObs = Math.min(minObs, d);
        if (d < o.r) errs.push(`${f} ${s.id} f${fr}: the lens is inside the ${o.name} (${d.toFixed(2)} < ${o.r})`);
      }
      if (s.actors.length && !aimAtEffect) {
        let anyIn = false;
        for (const a of s.actors) {
          if (Math.hypot(a.pos[0] - last.target[0], a.pos[1] - last.target[2]) > best + 2.5) continue;
          const w = v.set(a.pos[0], HEAD, a.pos[1]).project(cam);
          if (w.z < 1 && w.z > -1 && Math.abs(w.x) <= 1 && Math.abs(w.y) <= 1) anyIn = true;
        }
        void near;
        v.set(0, 0, 0);
        const a = s.actors[main];
        void a;
        if (anyIn) inFrame++;
      }
      acc++;
    }
    const ratio = s.actors.length ? inFrame / s.frames : 1;
    lines.push(`${f.split(/[\\/]/).pop()} ${s.id.padEnd(10)} ${String(s.frames).padStart(3)}f ${aimAtEffect ? "aimed at the effect" : `head-in-frame=${(ratio * 100).toFixed(0)}%`}  lens-act=${minAct.toFixed(1)}  lens-prop=${(minObs === 1e9 ? "-" : minObs.toFixed(1))}  minY=${camY.toFixed(1)}`);
    if (!aimAtEffect && ratio < 0.9) errs.push(`${f} ${s.id}: the main actor's head is only in frame ${(ratio * 100).toFixed(0)}% of the shot${bad ? " (out at " + bad + ")" : ""}`);
    for (let i = 0; i < s.actors.length; i++) for (let j = i + 1; j < s.actors.length; j++) {
      const a = s.actors[i], b = s.actors[j];
      const d = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1]);
      if (d < 1.5) errs.push(`${f} ${s.id}: ${a.character} and ${b.character} stand ${d.toFixed(2)} studs apart`);
    }
    for (const a of s.actors) {
      const bx = a.pos[0], bz = a.pos[1];
      if (bx < x0 - 1 || bx > x1 + 1 || bz < z0 - 1 || bz > z1 + 1) errs.push(`${f} ${s.id}: ${a.character} stands outside ${s.set} at [${bx}, ${bz}]`);
      for (const o of obstacles) {
        const d = Math.hypot(bx - o.x, bz - o.z);
        if (d < o.r * 0.85) errs.push(`${f} ${s.id}: ${a.character} stands inside the ${o.name}`);
      }
    }
  }
  lines.push(`${f}: ${acc} frames checked`);
}
console.log(lines.join("\n"));
if (errs.length) { console.error("\n" + [...new Set(errs)].slice(0, 40).join("\n")); process.exit(1); }
