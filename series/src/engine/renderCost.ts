// Cost knobs that adapt to the machine doing the drawing. A software GL driver (SwiftShader on a
// CPU-only VM, llvmpipe, WARP) shades every pixel on the CPU, so the 4096 shadow map that looks
// right on a GPU costs minutes per frame there. Quality drops only where the driver is already software.
let software = false;

export const setSoftwareMode = (v: boolean) => { software = v; };

export const isSoftwareMode = () => software;

export const isSoftware = () => software;

/** one throwaway context, just to read the driver string before the real renderer picks antialias */
export const probeSoftwareRenderer = () => {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software|basic render|microsoft basic|mesa offscreen/i.test(name);
  } catch {
    return false;
  }
};

export const shadowMapSize = () => (software ? 1024 : 4096);

export const shadowType = () => (software ? "pcf" : "pcfsoft");