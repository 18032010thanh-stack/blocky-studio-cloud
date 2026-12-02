import fs from "node:fs";
import path from "node:path";
import { shotsFile } from "../src/schema/shots";
import { castFile } from "../src/schema/cast";
import { EXPRESSIONS } from "../src/engine/avatar/faces";
import { looks } from "../src/engine/looks";
import { sets } from "../src/engine/sets";
import { clips } from "../src/engine/anim/clips";

const file = path.resolve(process.argv[2] ?? "projects/bundle/final.json");
const raw = JSON.parse(fs.readFileSync(file, "utf8"));
const parsed = shotsFile.safeParse(raw.shots);
if (!parsed.success) { console.error("INVALID", JSON.stringify(parsed.error.issues.slice(0, 8), null, 2)); process.exit(1); }
const f = parsed.data;
const cast = castFile.parse(f.cast);
const errs: string[] = [];
let total = 0;
for (const s of f.shots) {
  total += s.frames;
  try { sets.get(s.set); } catch { errs.push(`${s.id}: unknown set ${s.set}`); }
  try { looks.get(s.look); } catch { errs.push(`${s.id}: unknown look ${s.look}`); }
  for (const a of s.actors) {
    if (!cast[a.character]) errs.push(`${s.id}: unknown character ${a.character}`);
    for (const x of a.faces ?? []) if (!EXPRESSIONS[x.v]) errs.push(`${s.id}: unknown expression ${x.v}`);
    for (const c of a.clips ?? []) try { clips.get(c.clip); } catch { errs.push(`${s.id}: unknown clip ${c.clip}`); }
  }
  for (let i = 1; i < s.camera.keys.length; i++) if (s.camera.keys[i].f - s.camera.keys[i - 1].f < 8) errs.push(`${s.id}: move shorter than 8 frames at ${s.camera.keys[i].f}`);
}
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
console.log(`VALID shots=${f.shots.length} frames=${total} ${f.width}x${f.height}@${f.fps} seconds=${(total / f.fps).toFixed(2)}`);
