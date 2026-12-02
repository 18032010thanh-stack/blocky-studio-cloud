import hashlib, json, os, pathlib, shutil, zipfile
repo = pathlib.Path(os.environ["GITHUB_WORKSPACE"])
root = pathlib.Path(os.environ["RUNNER_TEMP"]) / "jax20s"
root.mkdir(exist_ok=True)
files = """data/cast.json
package-lock.json
package.json
params/aerial_defaults.json
params/plaza_defaults.json
public/audio/.gitkeep
public/fonts/OFL-Poppins.txt
public/fonts/Poppins-Bold.ttf
src/Root.tsx
src/engine/Engine.ts
src/engine/anim/clips.ts
src/engine/avatar/build.ts
src/engine/avatar/crowd.ts
src/engine/avatar/faces.ts
src/engine/avatar/hair.ts
src/engine/avatar/outfits.ts
src/engine/camera/eval.ts
src/engine/core/ease.ts
src/engine/core/registry.ts
src/engine/core/rng.ts
src/engine/looks/index.ts
src/engine/looks/sky.ts
src/engine/post/pipeline.ts
src/engine/programs/index.ts
src/engine/programs/reel.ts
src/engine/programs/sheets.ts
src/engine/renderCost.ts
src/engine/sets/aerialKingdoms.ts
src/engine/sets/courtyard.ts
src/engine/sets/index.ts
src/engine/sets/kitchen.ts
src/engine/sets/nightField.ts
src/engine/sets/tabletPlaza.ts
src/engine/sets/townStreet.ts
src/engine/sets/volcano.ts
src/engine/tex/pocRng.ts
src/engine/tex/relief.ts
src/engine/tex/textures.ts
src/engine/vfx/index.ts
src/index.ts
src/remotion/CanvasHost.tsx
src/remotion/Captions.tsx
src/remotion/Final.tsx
src/schema/cast.ts
src/schema/shots.ts
tsconfig.json""".splitlines()
manifest = []
with zipfile.ZipFile(repo/"bat10s_cloud_ready.zip") as archive:
    names = {n.removeprefix("./"): n for n in archive.namelist()}
    for name in sorted(files):
        source = name
        if name.startswith("params/") and source not in names:
            source = "skill/blocky-3d-story-video/template/" + name
        data = archive.read(names[source])
        dest = root/name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
        manifest.append(name + "\t" + hashlib.sha256(data).hexdigest() + "\n")
digest = hashlib.sha256("".join(manifest).encode()).hexdigest()
assert len(files) == 46 and digest == "c10b534c145047fad3608ae6e2d07d238a1aa69bf0b49a2739e71f18798eb5f1", ("Engine checksum mismatch", digest)
project = repo/"projects/jax20s"
for name in ["remotion.config.ts", "validate.ts"]:
    dest = root / ("scripts/validate.ts" if name == "validate.ts" else name)
    dest.parent.mkdir(exist_ok=True)
    shutil.copyfile(project/name, dest)
p = json.loads((project/"final.json").read_text(encoding="utf-8"))
canonical = json.dumps(p, separators=(",",":")).encode()
assert hashlib.sha256(canonical).hexdigest() == "5889c49c8e20b0479264c165cce2b5fd48ac0216eb9ee2d143849b19ea3c2297", "Project differs from uploaded JAX handoff"
s = p["shots"]
assert [x["frames"] for x in s["shots"]] == [45,105,180,120,90,60]
assert (s["width"],s["height"],s["fps"]) == (720,1280,30) and p["audio"] is None and p["captions"] == []
(root/"final.json").write_bytes(canonical)
if os.environ.get("STAGE") == "preview":
    s["width"],s["height"] = 360,640
(root/"render-props.json").write_text(json.dumps(p),encoding="utf-8")
print("Verified all 46 shared engine files against the uploaded JAX20S package; 600 frames.")
