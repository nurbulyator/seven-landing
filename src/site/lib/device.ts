/**
 * Whether this visitor gets the heavy motion — the WebGL hero, the particle
 * and orbit loops — decided by one rule that runs twice: in the bundle, and in
 * the script that marks the document before its first paint. Free of imports,
 * so both, and the tests, use the same function.
 */

/** The media query the site reads «reduced motion» from. */
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

type DeviceNavigator = { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number; hardwareConcurrency?: number };

/**
 * Weak hardware, Data Saver and a slow connection get the lite mode, so the
 * heavy loops never stutter on slow devices and three.js is never downloaded
 * over 3G. Written without optional chaining or helpers: its source is also
 * inlined into the pre-paint script as it stands.
 *
 * `deviceMemory` and `connection` exist in Chromium only, so this misses a slow
 * Safari or Firefox; the scene measures its own frames for those and gives up
 * (see `markSlowDevice`).
 */
export function isWeakDevice(nav: DeviceNavigator = navigator as DeviceNavigator): boolean {
  const connection = nav.connection;
  return Boolean(connection && (connection.saveData || /^(slow-2g|2g|3g)$/.test(connection.effectiveType || "")))
    || (nav.deviceMemory !== undefined && nav.deviceMemory <= 4)
    || (nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2);
}

/** Session mark left by a device that could not keep the 3D hero smooth. */
export const SLOW_DEVICE_KEY = "seven-hills-slow-device";

function markedSlow(): boolean {
  try {
    return sessionStorage.getItem(SLOW_DEVICE_KEY) === "1";
  } catch {
    return false; // storage blocked: the device is judged afresh on every page
  }
}

/** Lite mode: weak by its specs, or found slow earlier in this visit. */
export function isLiteDevice(): boolean {
  return isWeakDevice() || markedSlow();
}

/**
 * The scene could not hold its frame rate even at its lowest quality: switch
 * this page to the lite mode now, and keep the rest of the visit there — the
 * next page then neither downloads three.js nor starts its CSS loops.
 */
export function markSlowDevice() {
  try {
    sessionStorage.setItem(SLOW_DEVICE_KEY, "1");
  } catch {
    // Storage blocked: only this page switches.
  }
  const root = document.documentElement;
  root.dataset.noScene = "";
  root.dataset.motion = "reduced";
}

/**
 * Renderers that draw on the CPU, and mobile GPUs too old for a dozen
 * full-screen passes per frame. A browser without a GPU (or with it
 * blocklisted) falls back to one of the first three.
 */
export const UNSUITABLE_GPU = /swiftshader|llvmpipe|softpipe|software|mali-[4t]|adreno \(tm\) [2-4]\d\d|powervr sgx/i;

let gpuVerdict: boolean | undefined;

/**
 * Whether the GPU can carry the 3D hero, asked before three.js is downloaded:
 * a throwaway WebGL2 context — refused outright where the browser would only
 * emulate the GPU — and the renderer's name. A few milliseconds once per page,
 * against 150 KB of three.js and a scene that would give up anyway.
 */
export function gpuCanCarryScene(): boolean {
  if (gpuVerdict !== undefined) return gpuVerdict;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!gl) return (gpuVerdict = false);
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return (gpuVerdict = !UNSUITABLE_GPU.test(gpu));
  } catch {
    return (gpuVerdict = false);
  }
}

/** The 3D hero runs only without reduced motion and on capable hardware. */
export function sceneAllowed(): boolean {
  return !matchMedia(REDUCED_MOTION).matches && !isLiteDevice();
}

/**
 * Marks the document before its first paint: `data-js` once scripts run;
 * `data-motion="reduced"` on a lite device, so its CSS loops never start (and
 * AmbientMotion confirms it after hydration); and `data-no-scene` when the 3D
 * hero will not run here (reduced motion or lite — the same rule as
 * `sceneAllowed`). The hero hides its static decorations only for a visitor
 * who will get the scene, so nobody else sees its dark, empty stage first.
 */
export function environmentScript(): string {
  return `(function(){var d=document.documentElement;d.dataset.js="";try{var weak=${isWeakDevice.toString()};var slow=false;try{slow=sessionStorage.getItem(${JSON.stringify(SLOW_DEVICE_KEY)})==="1";}catch(e){}var lite=weak(navigator)||slow;if(lite)d.dataset.motion="reduced";if(matchMedia(${JSON.stringify(REDUCED_MOTION)}).matches||lite)d.dataset.noScene="";}catch(e){}})();`;
}
