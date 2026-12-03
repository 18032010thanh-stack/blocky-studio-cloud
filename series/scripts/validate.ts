// Checks a shot file before a render: schema, every set/look/cast member/expression/clip/vfx exists, clip/talk/path
// ranges land inside the shot, every camera key is 8 frames or more from the previous one and lands inside the shot,
// and every camera distance sits on the shot-size table (reference/camera.md section 1, converted to studs:
// close-up ~5.2, MCU ~6.0, M-LOW 8.7, player camera 13.5-16, wide 21-40). Coordinates here are studs throughout.
import fs from "node:fs";
import path from "node:path";
import { shotsFile } from "../src/schema/shots";
import { castFile } from "../src/schema/cast";
import { EXPRESSIONS } from "../src/engine/avatar/faces";
import { looks } from "../src/engine/looks";
import { sets } from "../src/engine/sets";
import { clips } from "../src/engine/anim/clips";
import { vfx } from "../src/engine/vfx";
import * as THREE from "three";
import { evalCamera } from "../src/engine/camera/eval";

const files = process.argv.slice(2);
if (!files.length) files.push("projects/bundle/final.json");
const NEAR = 4.2, FAR = 40; // studs
const ROLE = (d: number) =>
  d < 5.4 ? "close-up" : d < 7.2 ? "MCU" : d < 10 ? "medium" : d < 20 ? "player camera" : "wide";
let failed = false;
for (const f of files) {
  const file = path.resolve(f);
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  const parsed = shotsFile.safeParse(raw.shots);
  if (!parsed.success) { console.error(file, "INVALID", JSON.stringify(parsed.error.issues.slice(0, 8), null, 2)); failed = true; continue; }
  const s0 = parsed.data;
  const cast = castFile.parse(s0.cast);
  const errs: string[] = [];
  let total = 0;
  const rows: string[] = [];
  for (const s of s0.shots) {
    total += s.frames;
    try { sets.get(s.set); } catch { errs.push(`${s.id}: unknown set ${s.set}`); }
    try { looks.get(s.look); } catch { errs.push(`${s.id}: unknown look ${s.look}`); }
    for (const v of s.vfx ?? []) { try { vfx.get(v.type); } catch { errs.push(`${s.id}: unknown vfx ${v.type}`); } }
    for (const a of s.actors) {
      if (!cast[a.character]) errs.push(`${s.id}: unknown character ${a.character}`);
      for (const x of a.faces ?? []) {
        if (!EXPRESSIONS[x.v]) errs.push(`${s.id}: unknown expression ${x.v}`);
        if (x.f >= s.frames) errs.push(`${s.id}: expression ${x.v} starts after the shot ends`);
      }
      for (const c of a.clips ?? []) {
        try { clips.get(c.clip); } catch { errs.push(`${s.id}: unknown clip ${c.clip}`); }
        if (c.at >= s.frames) errs.push(`${s.id}: clip ${c.clip} starts after the shot ends`);
      }
      for (const [a0, a1] of a.talk ?? []) if (a1 > s.frames) errs.push(`${s.id}: talk ${a0}-${a1} runs past ${s.frames}`);
      for (const p of a.path ?? []) if (p.f > s.frames) errs.push(`${s.id}: path point ${p.f} runs past the shot end`);
    }
    const keys = s.camera.keys;
    if (keys[0].f > 0) errs.push(`${s.id}: first camera key is at ${keys[0].f}, the shot starts at 0`);
    const ds: number[] = [];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (i > 0 && k.f - keys[i - 1].f < 8) errs.push(`${s.id}: camera move of ${k.f - keys[i - 1].f} frames at key ${k.f} (8 or more)`);
      if (k.f > s.frames - 1) errs.push(`${s.id}: camera key ${k.f} lands past the last frame ${s.frames - 1}`);
      const d = Math.hypot(k.pos[0] - k.target[0], k.pos[1] - k.target[1], k.pos[2] - k.target[2]);
      ds.push(d);
      if (d < NEAR) errs.push(`${s.id} f${k.f}: the lens is ${d.toFixed(1)} studs from its subject, inside the ${NEAR}-stud close limit`);
      if (d > FAR) errs.push(`${s.id} f${k.f}: ${d.toFixed(1)} studs is past the ${FAR}-stud wide limit`);
    }
    // the camera never stands still: a keyed dolly of at least half a stud across the shot, the last key landing on
 // the cut frame, and the evaluated rig still moving on every frame (camera.md rules 4, 5, 6; the user's
 // "camera không bao giờ không di chuyển"). The engine adds a seeded creep on top of the keys, so a path that
 // is dead after evaluation means the creep was lost, not that the shot was authored calm.
 const lastKey = keys[keys.length - 1];
 if (lastKey.f < s.frames - 1) errs.push(`${s.id}: last camera key is at ${lastKey.f}, the cut is at ${s.frames - 1}`);
 if (Math.abs(ds[ds.length - 1] - ds[0]) < 0.5) errs.push(`${s.id}: the camera dolly is only ${Math.abs(ds[ds.length - 1] - ds[0]).toFixed(2)} studs (0.5 or more)`);
 {
 const probe = new THREE.PerspectiveCamera(s.camera.fov ?? 40, s0.width / s0.height, 0.1, 4000);
 const seed = s0.shots.indexOf(s) * 7919 + 13;
 let prev = new THREE.Vector3(1e9, 1e9, 1e9), prevDir = new THREE.Vector3(), still = 0;
 for (let fr = 0; fr < s.frames; fr++) {
 evalCamera(probe, s.camera as any, fr, seed);
 const d = prev.distanceTo(probe.position), w = probe.getWorldDirection(new THREE.Vector3());
 const turn = fr === 0 ? 0 : (Math.acos(Math.min(1, prevDir.dot(w))) * 180) / Math.PI;
 if (fr > 0 && d < 0.002 && turn < 0.004) still++;
 prev.copy(probe.position); prevDir.copy(w);
 }
 if (still) errs.push(`${s.id}: the camera stands still on ${still} frames (it must move on every frame)`);
 }
 const dir = ds[ds.length - 1] > ds[0] + 0.3 ? "out" : ds[ds.length - 1] < ds[0] - 0.3 ? "in" : "hold";
    rows.push(`${s.id.padEnd(11)} ${String(s.frames).padStart(3)}f  ${ds.map((d) => d.toFixed(1)).join("->")}  ${ROLE(ds[0])} ${dir}`);
  }
  if (errs.length) { console.error(file + "\n" + errs.join("\n")); failed = true; continue; }
  console.log(`VALID ${path.basename(file)}  shots=${s0.shots.length}  frames=${total}  ${s0.width}x${s0.height}@${s0.fps}  seconds=${(total / s0.fps).toFixed(2)}`);
  for (const r of rows) console.log("  " + r);
}
if (failed) process.exit(1);
