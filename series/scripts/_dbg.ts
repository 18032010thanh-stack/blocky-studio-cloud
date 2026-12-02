import fs from "node:fs";
const j = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
for (const s of j.shots.shots) {
  const t = s.camera.keys[0].target;
  console.log(s.id, JSON.stringify(t), s.actors.map((a: any) => a.pos.map((v: any) => typeof v)));
}
