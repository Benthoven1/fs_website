// warm-up.js — gets a 3D scene ready behind the loading screen (js/ls.js), so
// that nothing is left to do for the first time once the window opens on it:
//  - its shaders compile, off the main thread where the browser allows;
//  - everything in it, hidden or not, is drawn once, which puts every
//    geometry, texture and shadow on the GPU;
//  - it then draws as it will when seen, still covered, until its frames
//    come steadily. On a device that can't keep up at full sharpness it is
//    drawn with fewer pixels, settled here rather than in view.
// Then it tells the loading screen it is ready.

const frame = () => new Promise((r) => requestAnimationFrame(r));
const within = (promise, ms) => Promise.race([promise, new Promise((r) => setTimeout(r, ms))]);
const LS = window.mulviumLS || { step() {}, ready() {} };

// The median time between n frames, after letting a few go by
async function pace(n, skip) {
  for (let i = 0; i < skip; i++) await frame();
  const gaps = [];
  let last = await frame();
  for (let i = 0; i < n; i++) { const now = await frame(); gaps.push(now - last); last = now; }
  return gaps.sort((a, b) => a - b)[n >> 1];
}

// Draws everything once, whatever is hidden or out of view
export function drawAll(renderer, scene, camera) {
  const was = [];
  scene.traverse((o) => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  renderer.render(scene, camera);
  was.forEach(([o, visible, culled]) => { o.visible = visible; o.frustumCulled = culled; });
}

// start(): from here on the page's own loop draws the scene each frame.
// after: anything the scene is still waiting for (pictures, typefaces).
// once(): draws everything once, where drawAll won't do.
export async function warmUp({ renderer, scene, camera, start, after, once }) {
  LS.step("scene");
  try {
    if (after) await within(after, 8000);
    await within(renderer.compileAsync(scene, camera), 8000);
    (once || (() => drawAll(renderer, scene, camera)))();
    LS.step("gpu");
    // The display's own pace, with the loading screen moving but no scene
    const rest = await pace(8, 1);
    start();
    const enough = Math.max(18.5, rest * 1.2); // 60 a second, or the display's best
    const full = renderer.getPixelRatio();
    const took = await pace(13, 3);
    if (took > enough && full > 1) {
      // Time follows the number of pixels: go to the sharpness that should
      // keep pace, and to the least if it doesn't
      renderer.setPixelRatio(Math.max(1, Math.floor(full * Math.sqrt(enough / took) * 8) / 8));
      if (renderer.getPixelRatio() > 1 && await pace(9, 3) > enough) renderer.setPixelRatio(1);
    }
  } catch (err) {
    console.error("Scene warm-up:", err);
    start();
  }
  LS.ready();
}
