import * as THREE from "three";

// Pastel porcelain colors
const PASTEL_STAR    = 0xF0D5BB;
const PASTEL_IFO     = 0xC4DDB8;
const PASTEL_CASTLES = 0xB8CAE0;
const PASTEL_EDU     = 0xE0B8C8;
const PASTEL_ZONES   = 0xB8DDD8;
const CREAM_DEEP     = 0xcdbe96;
const PAPER          = 0xeceae5;

const STAR_RADIUS = 1.25;

// ringTube is set per-orbit so that after 2D pivot scaling all rings appear the same
// line weight from the overhead camera (tube_initial × scale_2D ≈ 0.04 for every ring).
// ellipseX is the X-axis stretch applied only in 2D; each orbit traces a distinct
// ellipse while remaining properly nested (no overlaps).
//
// 2D semi-axes in world space (pivot rotation.x = π/2):
//   X semi-axis = radius2D × ellipseX
//   Z semi-axis = radius2D
// Nesting check (must both grow outward): IFO(3.125,2.5) < Castles(3.375,4.5)
//   < Education(7.15,6.5) < Zones(7.65,8.5) — verified non-overlapping.
// The star is Mulvium; each planet is one of its companies. `status` is the
// italic line under the name on hover; planets with an `href` open their
// company's page.
const ORBITS = [
  {
    id: "ifo",
    name: "MulviumSOS",
    status: "Explore",
    href: "pages/offerings/msos.html",
    radius: 3.0,  radius2D: 2.5,  ellipseX: 1,  ringTube: 0.045,
    planetSize: 0.42, planetColor: PASTEL_IFO,
    tilt: [0, 0, 0],
    speed: 0.36,  phase: 0.0,
  },
  {
    id: "castles",
    name: "Fiscal Sponsorship",
    status: "Explore",
    href: "pages/offerings/fiscal-sponsorship.html",
    radius: 3.8,  radius2D: 4.5,  ellipseX: 1,  ringTube: 0.045,
    planetSize: 0.42,  planetColor: PASTEL_CASTLES,
    tilt: [Math.PI / 2, 0, 0],
    speed: 0.26,  phase: 1.1,
  },
  {
    // Oak's sphere: unlisted while it is being built (its page stays at
    // pages/offerings/oak.html, reachable only by its URL). No href, so it
    // neither swells nor opens anything; hovering shows only its label.
    id: "education",
    name: "Work in Progress",
    status: "",
    radius: 4.5,  radius2D: 6.5,  ellipseX: 1,  ringTube: 0.045,
    planetSize: 0.42, planetColor: PASTEL_EDU,
    tilt: [Math.PI / 3.2, Math.PI / 5 + Math.PI / 2, 0],
    speed: 0.22,  phase: 2.4,
  },
  {
    id: "zones",
    name: "To Be Announced",
    status: "",
    radius: 5.0,  radius2D: 8.5,  ellipseX: 1,  ringTube: 0.045,
    planetSize: 0.42, planetColor: PASTEL_ZONES,
    tilt: [Math.PI / 3.2, Math.PI / 5, 0],
    speed: 0.18,  phase: 3.8,
  },
];

const canvas            = document.getElementById("cosmos");
const navbar            = document.getElementById("navbar");
const navCap            = document.getElementById("nav-cap");
const brandLink         = document.getElementById("brand-link");
const body              = document.body;
const expansionWrapper  = document.getElementById("expansion-wrapper");
const canvasWrap        = document.getElementById("canvas-wrap");
window.scrollTo(0, 0);
body.classList.add("cosmos-only");

const scene = new THREE.Scene();

const PAPER_COLOR       = new THREE.Color(PAPER);
const PASTEL_STAR_COLOR = new THREE.Color(PASTEL_STAR);
const WHITE_COLOR       = new THREE.Color(0xffffff);
const BLACK_COLOR       = new THREE.Color(0x000000);
const NIGHT_COLOR       = new THREE.Color(0x060412);

const bgColor    = new THREE.Color(PAPER);
scene.background = bgColor;

// Star-field — scattered on the y≈0 plane, visible from the overhead 2D camera.
// Uses a ShaderMaterial for per-star size variation, subtle colour tint, and twinkle.
// Original positions are also the geometry's "position" attribute so Three.js frustum
// culling still works.
const SKY_COUNT     = 4500;
const skyPosArr     = new Float32Array(SKY_COUNT * 3);
const skySizeArr    = new Float32Array(SKY_COUNT);
const skyTwinkleArr = new Float32Array(SKY_COUNT);
const skyColorArr   = new Float32Array(SKY_COUNT * 3);

for (let i = 0; i < SKY_COUNT; i++) {
  // 60% in visible area (±16), 25% near-outer (±45), 15% far scattered (±110)
  const sr0 = Math.random();
  const spread = sr0 < 0.60 ? 16 : (sr0 < 0.85 ? 45 : 110);
  skyPosArr[i * 3]     = (Math.random() - 0.5) * spread * 2;
  skyPosArr[i * 3 + 1] = Math.random() * 2;
  skyPosArr[i * 3 + 2] = (Math.random() - 0.5) * spread * 2;

  // 50% small (1.0–2.0 px), 35% medium (2.0–3.5 px), 15% bright (3.5–6 px)
  const sr = Math.random();
  skySizeArr[i] = sr < 0.50 ? 1.0 + Math.random()
               : sr < 0.85 ? 2.0 + Math.random() * 1.5
               :              3.5 + Math.random() * 2.5;

  skyTwinkleArr[i] = Math.random() * Math.PI * 2;

  // Subtle warm, cool, or neutral white
  const ct = Math.random();
  if (ct < 0.15) {
    skyColorArr[i*3]=1.0; skyColorArr[i*3+1]=0.92+Math.random()*0.08; skyColorArr[i*3+2]=0.76+Math.random()*0.14;
  } else if (ct < 0.28) {
    skyColorArr[i*3]=0.80+Math.random()*0.15; skyColorArr[i*3+1]=0.88+Math.random()*0.12; skyColorArr[i*3+2]=1.0;
  } else {
    const v = 0.88 + Math.random() * 0.12;
    skyColorArr[i*3]=v; skyColorArr[i*3+1]=v; skyColorArr[i*3+2]=v;
  }
}

const skyStarGeo = new THREE.BufferGeometry();
skyStarGeo.setAttribute("position",   new THREE.BufferAttribute(skyPosArr,     3));
skyStarGeo.setAttribute("aSize",      new THREE.BufferAttribute(skySizeArr,    1));
skyStarGeo.setAttribute("aTwinkle",   new THREE.BufferAttribute(skyTwinkleArr, 1));
skyStarGeo.setAttribute("aColor",     new THREE.BufferAttribute(skyColorArr,   3));

const skyStarMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime:    { value: 0.0 },
    uOpacity: { value: 0.0 },
  },
  vertexShader: `
    attribute float aSize;
    attribute float aTwinkle;
    attribute vec3  aColor;
    uniform float uTime;
    uniform float uOpacity;
    varying float vAlpha;
    varying vec3  vColor;
    void main() {
      vec3 pos = position;
      float twinkle = 0.72 + 0.28 * sin(uTime * 1.7 + aTwinkle);
      vAlpha = uOpacity * twinkle;
      vColor = aColor;
      gl_PointSize = aSize * (0.88 + 0.12 * sin(uTime * 1.1 + aTwinkle * 1.4));
      gl_Position  = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `,
  fragmentShader: `
    varying float vAlpha;
    varying vec3  vColor;
    void main() {
      vec2  uv = gl_PointCoord - vec2(0.5);
      float r  = length(uv);
      float a  = (1.0 - smoothstep(0.25, 0.5, r)) * vAlpha;
      gl_FragColor = vec4(vColor, a);
    }
  `,
  transparent: true,
  depthTest:   false,
  depthWrite:  false,
});
const skyStars = new THREE.Points(skyStarGeo, skyStarMat);

// ── Sky group — everything in here rotates together as the user scrolls ───────
scene.add(skyStars);

// ── Shooting stars — brief streaks across the night sky (expansion view) ──────
// Thin additive-blended planes lying on the XZ plane so the overhead 2D camera
// sees them as meteors crossing the star-field.
const meteorTex = (() => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 16;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0,  "rgba(255,255,255,0)");
  grad.addColorStop(0.72, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.96, "rgba(255,255,255,0.95)");
  grad.addColorStop(1.0,  "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 16);
  return new THREE.CanvasTexture(c);
})();

const meteors = [];
for (let i = 0; i < 3; i++) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.07),
    new THREE.MeshBasicMaterial({
      map: meteorTex, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    })
  );
  mesh.visible = false;
  scene.add(mesh);
  meteors.push({ mesh, t: 1, dur: 1, dirX: 0, dirZ: 0, speed: 0 });
}
let meteorTimer = 2.0;

function spawnMeteor() {
  const m = meteors.find((mm) => mm.t >= 1);
  if (!m) return;
  const phi = Math.random() * Math.PI * 2;
  // Plane rotated flat (x: -π/2) with roll phi travels along (cosφ, 0, -sinφ)
  m.dirX  = Math.cos(phi);
  m.dirZ  = -Math.sin(phi);
  m.dur   = 0.8 + Math.random() * 0.7;
  m.speed = 9 + Math.random() * 6;
  m.t     = 0;
  // Start half a flight back so the streak crosses a random visible point
  const px = (Math.random() - 0.5) * 13;
  const pz = (Math.random() - 0.5) * 13;
  const back = m.speed * m.dur * 0.5;
  m.mesh.position.set(px - m.dirX * back, 0.6, pz - m.dirZ * back);
  m.mesh.rotation.set(-Math.PI / 2, 0, phi);
  m.mesh.visible = true;
}

// ── Sphere annotation sprite — lives IN the 3D scene with depth testing, so
// rings and other spheres in front of it genuinely occlude the label, exactly
// like any other object. Drawn to a canvas texture: name in small caps, an
// italic status line, and a hairline leader with a dot pointing at the sphere.
const labelTexCache = new Map();
// flip=true draws the leader on top (label hangs BELOW the sphere — used for
// the star so the label clears the hero halo at the top of the screen)
function labelTexture(name, status, night, flip) {
  const key = name + "|" + (status || "") + "|" + (night ? 1 : 0) + "|" + (flip ? 1 : 0);
  if (labelTexCache.has(key)) return labelTexCache.get(key);
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 512;
  const g = c.getContext("2d");
  const ink  = night ? "rgba(255,255,255,0.95)" : "#1b1613";
  const soft = night ? "rgba(255,255,255,0.65)" : "rgba(59,51,47,0.85)";
  g.textAlign = "center";

  function drawText(nameY, statusY) {
    g.fillStyle = ink;
    g.font = "58px 'Major Mono Display', monospace";
    if ("letterSpacing" in g) g.letterSpacing = "2px";
    // Major Mono Display is set lowercase only. Long names (e.g. "Fiscal
    // Sponsorship") shrink to fit the texture
    const label = name.toLowerCase();
    const nameW = g.measureText(label).width;
    if (nameW > 960) g.font = `${Math.floor(58 * 960 / nameW)}px 'Major Mono Display', monospace`;
    g.fillText(label, 512, nameY);
    if (status) {
      g.font = "italic 44px 'Newsreader', serif";
      if ("letterSpacing" in g) g.letterSpacing = "3px";
      g.fillStyle = soft;
      g.fillText(status, 512, statusY);
    }
  }
  function drawLeader(dotY, lineFrom, lineTo) {
    g.strokeStyle = ink;
    g.globalAlpha = 0.5;
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(512, lineFrom); g.lineTo(512, lineTo); g.stroke();
    g.fillStyle = ink;
    g.globalAlpha = 0.6;
    g.beginPath(); g.arc(512, dotY, 8, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }

  if (flip) {
    drawLeader(118, 140, 226);
    drawText(330, status ? 404 : 0);
  } else {
    drawText(170, 246);
    const y = status ? 282 : 246;
    drawLeader(y + 112, y + 14, y + 92);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  labelTexCache.set(key, tex);
  return tex;
}

const labelSprite = new THREE.Sprite(new THREE.SpriteMaterial({
  transparent: true, opacity: 0, depthTest: true, depthWrite: false,
}));
labelSprite.scale.set(3.1, 1.55, 1);
labelSprite.visible = false;
scene.add(labelSprite);
let labelVisTarget = 0;
let labelFlip = false;

function setLabel(name, status, flip, front) {
  labelFlip = !!flip;
  // front=true (the star's call-to-action) renders over the rings; sphere
  // annotations keep depth testing so the scene occludes them naturally.
  labelSprite.material.depthTest = !front;
  labelSprite.renderOrder = front ? 10 : 0;
  labelSprite.material.map = labelTexture(name, status, body.classList.contains("night-mode"), labelFlip);
  labelSprite.material.needsUpdate = true;
}

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

// Soft sculptural lighting
scene.add(new THREE.AmbientLight(0xfff7e8, 0.35));
const hemi = new THREE.HemisphereLight(0xffffff, 0xd9cfb0, 0.75);
scene.add(hemi);
const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
keyLight.position.set(6, 10, 8);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xfff1d8, 0.5);
fillLight.position.set(-8, 3, -4);
scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0xf1e4bf, 0.55);
rimLight.position.set(-2, -6, -8);
scene.add(rimLight);

function porcelainMat(color, roughness = 0.38) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, flatShading: false });
}

// Central star — emissive support needed for the radiant white transition
const star = new THREE.Mesh(
  new THREE.SphereGeometry(STAR_RADIUS, 96, 96),
  new THREE.MeshStandardMaterial({
    color: PASTEL_STAR, roughness: 0.38, metalness: 0, flatShading: false,
    emissive: 0x000000, emissiveIntensity: 0,
  })
);
star.userData = { type: "star" };
scene.add(star);

// Orbit rings + planets (no spokes)
const orbits = [];

ORBITS.forEach((def) => {
  const pivot = new THREE.Group();
  pivot.rotation.set(def.tilt[0], def.tilt[1], def.tilt[2]);
  pivot.userData.baseTilt = [...def.tilt];
  scene.add(pivot);

  // Ring: tube radius compensated per orbit so all appear equal weight in 2D overhead view
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(def.radius, def.ringTube, 24, 256),
    porcelainMat(CREAM_DEEP, 0.35)
  );
  pivot.add(ring);

  // Rotator carries the planet around the ring axis (local Z)
  const rotator = new THREE.Group();
  rotator.rotation.z = def.phase;
  pivot.add(rotator);

  // Planet — no spoke
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(def.planetSize, 64, 64),
    porcelainMat(def.planetColor)
  );
  planet.position.x = def.radius;
  planet.userData = { type: "planet", def };
  rotator.add(planet);

  // The ring's pieces, for the hold's blast: hidden arcs that together are
  // the ring, each centred on itself so it can tumble where it flies
  const segs = [];
  const SEGS = 12, arcLen = (Math.PI * 2) / SEGS;
  for (let i = 0; i < SEGS; i++) {
    const geo = new THREE.TorusGeometry(def.radius, def.ringTube, 12, 24, arcLen);
    geo.translate(-def.radius * Math.cos(arcLen / 2), -def.radius * Math.sin(arcLen / 2), 0);
    const seg = new THREE.Mesh(geo, ring.material);
    const mid = i * arcLen + arcLen / 2;
    seg.visible = false;
    seg.userData.blast = {
      home: new THREE.Vector3(def.radius * Math.cos(mid), def.radius * Math.sin(mid), 0),
      base: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), i * arcLen),
      dir: new THREE.Vector3(Math.cos(mid), Math.sin(mid), (Math.random() - 0.5) * 1.4).normalize(),
      dist: 1.4 + Math.random() * 3.4,
      axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
      turn: (0.5 + Math.random()) * (Math.random() < 0.5 ? -1 : 1),
    };
    seg.position.copy(seg.userData.blast.home);
    seg.quaternion.copy(seg.userData.blast.base);
    pivot.add(seg);
    segs.push(seg);
  }

  orbits.push({ def, pivot, rotator, ring, planet, segs, angle: def.phase, fling: 8 + Math.random() * 5, lift: (Math.random() - 0.5) * 6 });
});

// Camera — 2D is overhead; Y=24 gives visible radius ≈9.2 which frames max Z semi-axis (8.5)
const CAM_3D  = new THREE.Vector3(0, 2.6, 14.5);
const CAM_2D  = new THREE.Vector3(0, 24, 0.001);
const LOOK_AT = new THREE.Vector3(0, 0, 0);

camera.position.copy(CAM_3D);
camera.lookAt(LOOK_AT);

// Zoom — FOV-based; 42 is the default. Only active in 3D mode.
const FOV_DEFAULT = 42;
const FOV_MIN     = 30;   // zooming in further crops the solar system
const FOV_MAX     = 75;
let targetFov     = FOV_DEFAULT;

const state = {
  mode: "3d",
  t: 0,
  target: 0,
  hoverStar: false,
  hoverPlanet: null,
  navSphere: null, // the sphere the landing's navigation is pointing at
  labelPlanet: null,
  labelStar: false,
  clock: new THREE.Clock(),
  expansionP1: 0,
  lsRevealP: 1,
};

let lsVW = window.innerWidth;
let lsVH = window.innerHeight;
let cachedCanvasRect = canvas.getBoundingClientRect();
let cachedScrollTotal = 0;

// Reduced-motion preference — gates camera parallax and shooting stars
const motionOK = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Hover-capable fine pointer (mouse/trackpad) — gates the cinematic wheel
// system; touch devices scroll natively
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

// Pointer-driven camera parallax — normalized viewport coords, lerped each frame
const camDrift = { x: 0, y: 0, tx: 0, ty: 0 };
window.addEventListener("pointermove", (e) => {
  camDrift.tx = (e.clientX / lsVW) * 2 - 1;
  camDrift.ty = (e.clientY / lsVH) * 2 - 1;
}, { passive: true });

// ── Hero — the brand dissolves on entry and the statements fade with it
const heroBrand      = document.getElementById("hero-brand");
const heroHalo       = document.getElementById("hero-halo");
const heroStatements = document.getElementById("hero-statements");

// Gooey visibility at fraction f (0 hidden → 1 settled); blur only when motion allowed
function applyGoo(el, f) {
  if (f <= 0.001) { el.style.opacity = "0"; el.style.filter = ""; return; }
  if (f >= 0.999) { el.style.opacity = "1"; el.style.filter = ""; return; }
  el.style.opacity = String(Math.pow(f, 0.4));
  el.style.filter  = motionOK ? `blur(${Math.min(6 / f - 6, 60)}px)` : "";
}

// ── Framing — the cosmos's starting zoom, and the statements around it ──────
// Phones in portrait start fully zoomed out; phones in landscape start with
// the solar system exactly as wide as the MULVIUM wordmark, first M to last.
// The statement and mission are then placed around the cosmos's measured
// bounds: beside it when there is room, above and below it otherwise.
const heroStatement = heroStatements.querySelector(".hero-statement");
const heroMission   = heroStatements.querySelector(".hero-mission");
const cosmosHint    = document.getElementById("cosmos-hint");
const fitCam = new THREE.PerspectiveCamera(FOV_DEFAULT, 1, 0.1, 200);
const fitPts = [];
ORBITS.forEach((def) => {
  const tilt = new THREE.Euler(...def.tilt);
  const r = def.radius;
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    fitPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0).applyEuler(tilt));
  }
});

// The cosmos's extent in normalized device coordinates at the default zoom.
// Every point scales about the centre by tan(fov/2), so one pass serves all.
function cosmosNdc(aspect) {
  fitCam.aspect = aspect;
  fitCam.updateProjectionMatrix();
  fitCam.position.copy(CAM_3D);
  fitCam.lookAt(LOOK_AT);
  fitCam.updateMatrixWorld();
  const b = { l: Infinity, r: -Infinity, t: -Infinity, b: Infinity }, v = new THREE.Vector3();
  for (const p of fitPts) {
    v.copy(p).project(fitCam);
    b.l = Math.min(b.l, v.x); b.r = Math.max(b.r, v.x);
    b.t = Math.max(b.t, v.y); b.b = Math.min(b.b, v.y);
  }
  return b;
}
const tanHalf = (fov) => Math.tan((fov * Math.PI) / 360);

// The wordmark's width from the left edge of its first M to the right edge
// of its last (letter-spacing trails each glyph, so the last one's is removed)
function brandWidth() {
  const node = heroBrand.firstChild;
  if (!node || !node.length) return 0;
  const range = document.createRange();
  range.setStart(node, 0); range.setEnd(node, 1);
  const first = range.getBoundingClientRect();
  range.setStart(node, node.length - 1); range.setEnd(node, node.length);
  const last = range.getBoundingClientRect();
  const spacing = parseFloat(getComputedStyle(heroBrand).letterSpacing) || 0;
  return last.right - spacing - first.left;
}

// The zoom each layout opens at (the wheel and pinch zoom from there)
function baseFov(w, h) {
  if (finePointer) return FOV_DEFAULT;
  if (h > w) return FOV_MAX;                                // phone, portrait
  const width = brandWidth();                               // phone, landscape
  if (!width) return FOV_DEFAULT;
  const b = cosmosNdc(w / h);
  const wDefault = ((b.r - b.l) / 2) * w;
  const fov = (360 / Math.PI) * Math.atan(tanHalf(FOV_DEFAULT) * wDefault / width);
  return Math.max(FOV_MIN, Math.min(FOV_MAX, fov));
}

let heroFramed = false;
function layoutHero() {
  const w = lastW || window.innerWidth, h = lastH || window.innerHeight;
  const fov = baseFov(w, h);
  if (state.mode === "3d") {
    targetFov = fov;
    if (!heroFramed) { camera.fov = fov; camera.updateProjectionMatrix(); } // open already framed
  }
  heroFramed = true;

  // The cosmos's bounds on screen at that zoom
  const b = cosmosNdc(w / h), k = tanHalf(FOV_DEFAULT) / tanHalf(fov);
  const L = ((1 + b.l * k) / 2) * w, T = ((1 - b.t * k) / 2) * h, B = ((1 - b.b * k) / 2) * h;
  const edge = Math.max(20, Math.min(88, w * 0.045));
  const gap  = Math.max(12, Math.min(28, w * 0.012));
  const col  = Math.min(360, L - edge - gap);
  const side = w >= h && col >= 150;
  const root = document.documentElement;
  root.dataset.heroLayout = side ? "side" : "stack";

  if (side) {
    root.style.setProperty("--hero-edge", `${edge}px`);
    root.style.setProperty("--hero-col", `${col}px`);
    root.style.setProperty("--hero-mid", `${(T + B) / 2}px`);
  } else {
    // Statement under the wordmark; mission under the cosmos, clear of the
    // hint. Measured from the cosmos's own top, so a resize while it is
    // lifted (the waitlist open, a phone's toolbar coming and going) still
    // places them for the cosmos at rest.
    const vgap = Math.max(12, Math.min(22, h * 0.02));
    const lift = canvasWrap.getBoundingClientRect().top;
    root.style.setProperty("--st-top", `${heroBrand.getBoundingClientRect().bottom - lift + vgap}px`);
    const hintTop = (cosmosHint.firstElementChild.getBoundingClientRect().top - lift) || h;
    const mh = heroMission.offsetHeight;
    root.style.setProperty("--mi-top", `${Math.max(0, Math.min(B + vgap, hintTop - mh - vgap))}px`);
  }
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutHero);

// The statement's words rise into place at their own speeds on the intro
{
  const text = heroStatement.textContent.trim();
  heroStatement.textContent = "";
  const spoken = document.createElement("span"); // read once, whole
  spoken.className = "hidden-text";
  spoken.textContent = text;
  heroStatement.append(spoken);
  const DUR = [1.05, 1.3, 0.95, 1.4, 1.15, 0.9, 1.35, 1.0, 1.25];
  text.split(/\s+/).forEach((word, i) => {
    const mask = document.createElement("span");
    mask.className = "hw";
    mask.setAttribute("aria-hidden", "true");
    const inner = document.createElement("span");
    inner.textContent = word;
    inner.style.setProperty("--d",   `${(0.08 * i + 0.05 * ((i * 7) % 3)).toFixed(2)}s`);
    inner.style.setProperty("--dur", `${DUR[i % DUR.length]}s`);
    mask.appendChild(inner);
    heroStatement.append(mask, " ");
  });
}

let lastW = 0, lastH = 0;
function resize() {
  lsVW = window.innerWidth;
  lsVH = window.innerHeight;
  cachedScrollTotal = expansionWrapper.offsetHeight - lsVH;
  cachedCanvasRect = canvas.getBoundingClientRect();
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (w === lastW && h === lastH) return;
  lastW = w; lastH = h;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  layoutHero();
}
resize();
window.addEventListener("resize", resize);
// A phone reports its new size late after turning: once it settles, every
// resize listener measures again (the scene, the hero, the drawer, the nav)
{
  const settle = () => [250, 700].forEach((ms) => setTimeout(() => window.dispatchEvent(new Event("resize")), ms));
  window.addEventListener("orientationchange", settle);
  if (screen.orientation) screen.orientation.addEventListener("change", settle);
}
// Layout is read only when it can have changed (the window, the canvas or the
// scroll wrapper resizing), never once a frame
if ("ResizeObserver" in window) {
  const layoutWatch = new ResizeObserver(() => resize());
  layoutWatch.observe(canvas);
  layoutWatch.observe(expansionWrapper);
}

let canvasOnScreen = true;
new IntersectionObserver(([e]) => { canvasOnScreen = e.isIntersecting; }).observe(canvas);

const raycaster = new THREE.Raycaster();
const pointer   = new THREE.Vector2();
let pointerInside = false;

canvas.addEventListener("pointermove", (e) => {
  cachedCanvasRect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - cachedCanvasRect.left) / cachedCanvasRect.width)  * 2 - 1;
  pointer.y = -((e.clientY - cachedCanvasRect.top)  / cachedCanvasRect.height) * 2 + 1;
  pointerInside = true;
});

canvas.addEventListener("pointerleave", (e) => {
  if (e.pointerType === "touch") return; // touch: let the click handler fire first
  pointerInside = false;
  state.hoverStar = false;
  state.hoverPlanet = null;
  canvas.style.cursor = "default";
  // Label persists — only cleared when another sphere is hovered or 2D mode starts
});

// Touch: update pointer on tap so the click handler finds the right object via raycasting
canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  cachedCanvasRect = canvas.getBoundingClientRect();
  pointer.x = ((e.clientX - cachedCanvasRect.left) / cachedCanvasRect.width)  * 2 - 1;
  pointer.y = -((e.clientY - cachedCanvasRect.top)  / cachedCanvasRect.height) * 2 + 1;
  pointerInside = true;
  updateHover();
});

canvas.addEventListener("click", () => {
  if (hold.swallow) { hold.swallow = false; return; } // the end of a hold, not a click
  if (footerOpen) { closeFooter(); return; }
  if (state.mode === "3d") {
    if (state.hoverPlanet) coverAndNavigate(state.hoverPlanet.def.href);
    else if (state.hoverStar) goTo2D();
  } else if (state.mode === "2d") {
    if (state.hoverStar) fadeInLoadingScreen(() => snapTo3D());
    else if (state.hoverPlanet) coverAndNavigate(state.hoverPlanet.def.href);
  }
});

// ── The waitlist — on the 3D landing the page is one ordinary scroll. The
// cosmos stays fixed and drifts up at a little over half the scroll's pace,
// and the waitlist's pitch (#waitlist), in the page's flow one screen down,
// slides up over it. The browser does all the scrolling (wheel, trackpad,
// touch, keys): it is linear, with its own momentum, and nothing snaps or
// eases. The pitch ends with the site's footer, which lives in it in the 3D
// view and returns under the letter in the orbit view. Once the pitch is
// halfway up it counts as open: the navbar replaces the landing's
// navigation and the cosmos stops answering the pointer.
const drawer     = document.getElementById("waitlist");
const siteFooter = document.getElementById("site-footer");
const footerHome = siteFooter ? siteFooter.parentNode : null;
function footerTo(inDrawer) {
  if (!drawer || !siteFooter) return;
  const place = inDrawer ? drawer : footerHome;
  if (siteFooter.parentNode !== place) place.appendChild(siteFooter);
}
footerTo(true);
let footerOpen = false;
let cosmosCovered = false; // the pitch fills the screen: the cosmos need not be drawn
// The waitlist, arriving under the loading screen, grows with its window
// (js/ls.js), with the navbar that comes with it
const waitlistZoom = () => [drawer, navbar];
const pitchTop = () => (drawer ? drawer.offsetTop : window.innerHeight);
const jump = { behavior: "instant" in window ? "instant" : "auto" };

// Open or closed, as the pitch crosses halfway up
function setOpen(open) {
  if (open === footerOpen) return;
  footerOpen = open;
  body.classList.toggle("footer-open", open);
  if (open) {
    // The landing's line of words gives way to the classic navbar
    navbar.classList.add("visible");
    navbar.setAttribute("aria-hidden", "false");
    labelVisTarget = 0;
  } else if (state.mode === "3d") {
    navbar.classList.remove("visible", "menu-open");
    navbar.setAttribute("aria-hidden", "true");
  }
}

// The cosmos's drift, from where the page is scrolled. Where the browser
// can tie an animation to the scroll, css/style.css (cosmos-drift) moves it
// on the compositor, in step with the page; here only as a fallback.
const cssDrift = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"));
function paintLift() {
  if (!drawer) return;
  if (!body.classList.contains("cosmos-only")) {
    canvasWrap.style.transform = "";
    cosmosCovered = false;
    setOpen(false);
    return;
  }
  const top = pitchTop(), y = Math.max(0, Math.min(window.scrollY, top));
  if (!cssDrift) canvasWrap.style.transform = y > 0 ? `translate3d(0, ${(-y * 0.55).toFixed(1)}px, 0)` : "";
  cosmosCovered = window.scrollY >= top;
  setOpen(window.scrollY >= top * 0.5);
}
window.addEventListener("scroll", paintLift, { passive: true });
window.addEventListener("resize", paintLift);

// To the pitch's start (force: at once, under cover of the loading screen,
// for index.html#waitlist)
// Once the questionnaire is under way, to it instead (js/waitlist.js puts
// it, or the card asking for the emailed code, in its form's place)
function openFooter(force) {
  if (!drawer || state.mode !== "3d" || (lsActive && !force) || !body.classList.contains("cosmos-only")) return;
  const now = force || !motionOK;
  const card = drawer.querySelector(".wl-panel, .wl-verify");
  if (card) card.scrollIntoView({ block: "start", behavior: now ? jump.behavior : "smooth" });
  else window.scrollTo(now ? { top: pitchTop(), ...jump } : { top: pitchTop(), behavior: "smooth" });
  paintLift();
}
// Back up to the cosmos (now: at once, for mode changes made under cover)
function closeFooter(now) {
  if (!drawer) return;
  window.scrollTo(now || !motionOK ? { top: 0, ...jump } : { top: 0, behavior: "smooth" });
  paintLift();
}

{
  // Escape, from anywhere in the pitch, goes back up to the cosmos
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && footerOpen && body.classList.contains("cosmos-only")) { e.preventDefault(); closeFooter(); }
  });
}

// ── Hold to begin ─────────────────────────────────────────────────────────
// The landing has no waitlist button. Press and hold anywhere on the cosmos
// and it gathers itself: the planets quicken, the rings draw in toward the
// star, the star warms, the page trembles, and a gold ring fills around the
// pointer. Let go early and it all settles back. Hold to the end and it
// breaks: the rings fly apart in arcs, the planets are flung out, porcelain
// and gold shards scatter, a pale wave leaves the star, and the page falls
// into the waitlist. Coming back up to the cosmos, it reassembles.
// A short click still opens what it is on (a sphere, the orbit view); a hold
// is a hold only once it has lasted HOLD_WAIT without the pointer moving.
// The hint (.hold-hint) says so; from the keyboard or a screen reader it,
// and every link to #waitlist from the landing, charges and breaks the
// cosmos by itself. With reduced motion the ring still fills, and the page
// simply goes to the waitlist.
const HOLD_WAIT = 0.16, HOLD_FULL = 1.3, HOLD_AUTO = 0.55; // seconds
const hold = {
  on: false, auto: false, t: 0, c: 0, k: 0, x: 0, y: 0, id: null, swallow: false,
  phase: "rest", b: 0, bt: 0, seenOpen: false, wave: 0, kick: 0,
};
const holdRing = document.createElement("div");
holdRing.className = "hold-ring";
holdRing.setAttribute("aria-hidden", "true");
holdRing.innerHTML = '<svg viewBox="0 0 100 100"><circle class="hold-ring-track" cx="50" cy="50" r="46" /><circle class="hold-ring-fill" cx="50" cy="50" r="46" pathLength="1" /></svg>';
document.body.appendChild(holdRing);
const trembling = [heroStatements, heroBrand.parentNode, cosmosHint, document.getElementById("lnav")].filter(Boolean);

// The cosmos can be charged only as the landing shows it at rest
function holdable() {
  return state.mode === "3d" && !footerOpen && !lsActive && hold.phase === "rest" &&
    body.classList.contains("cosmos-only") && body.classList.contains("cosmos-intro") &&
    window.scrollY < pitchTop() * 0.2;
}
function holdStart(x, y, id) {
  hold.on = true; hold.auto = false; hold.t = 0; hold.x = x; hold.y = y; hold.id = id;
}
function holdEnd() {
  if (!hold.on) return;
  if (hold.t >= HOLD_WAIT) hold.swallow = true;
  hold.on = false;
  // a quick press on the hint itself: say what it wants
  if (hold.t < HOLD_WAIT && hold.fromHint) nudge();
  hold.fromHint = false;
}
function nudge() {
  document.querySelectorAll(".hold-hint").forEach((h) => {
    h.classList.remove("is-nudged");
    void h.offsetWidth;
    h.classList.add("is-nudged");
  });
}
// Down to the waitlist; from the keyboard, the email field then takes the focus
function goWaitlist() {
  const fromKey = hold.fromKey; hold.fromKey = false;
  openFooter();
  if (fromKey) setTimeout(() => {
    const f = document.querySelector("#waitlist .wl-input");
    if (f && f.offsetParent !== null) f.focus({ preventScroll: true });
  }, 900);
}
// Charge and break by itself: the keyboard's way in, and every link here
function holdAuto() {
  if (!holdable() || !motionOK) { goWaitlist(); return; }
  hold.on = false; hold.auto = true;
  const r = document.querySelector('html[data-hero-layout="side"] .hero-actions .hold-hint, html:not([data-hero-layout="side"]) .cosmos-hint .hold-hint');
  const box = r ? r.getBoundingClientRect() : { left: lsVW / 2, top: lsVH / 2, width: 0, height: 0 };
  hold.x = box.left + box.width / 2; hold.y = box.top + box.height / 2;
}

window.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || !holdable()) return;
  const t = e.target;
  if (!t.closest || !t.closest("#canvas-wrap")) return;
  const onHint = t.closest(".hold-hint");
  if (!onHint && t.closest("a, button, input, textarea, select, label, summary")) return;
  hold.fromHint = !!onHint;
  holdStart(e.clientX, e.clientY, e.pointerId);
});
window.addEventListener("pointermove", (e) => {
  if (!hold.on || e.pointerId !== hold.id) return;
  if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 14) { hold.on = false; hold.fromHint = false; }
});
window.addEventListener("pointerup", holdEnd);
window.addEventListener("pointercancel", () => { hold.on = false; hold.fromHint = false; });
window.addEventListener("blur", () => { hold.on = false; });
// a long press must not open the system's menu or select the words
window.addEventListener("contextmenu", (e) => { if (hold.on || hold.c > 0) e.preventDefault(); });
document.querySelectorAll(".hold-hint").forEach((h) => {
  h.addEventListener("click", (e) => {
    e.stopPropagation();
    if (e.detail === 0) { hold.fromKey = true; holdAuto(); } // Enter, Space or a screen reader
  });
});

// Shards: made at the first break, thrown from points on the rings
const shards = [];
function makeShards() {
  if (shards.length) return;
  const gold = porcelainMat(CREAM_DEEP, 0.3);
  const pastels = [PASTEL_STAR, PASTEL_IFO, PASTEL_CASTLES, PASTEL_EDU, PASTEL_ZONES].map((c) => porcelainMat(c, 0.4));
  for (let i = 0; i < 64; i++) {
    const sliver = i % 3 === 0;
    const geo = sliver
      ? new THREE.BoxGeometry(0.025, 0.025, 0.25 + Math.random() * 0.45)
      : new THREE.TetrahedronGeometry(0.06 + Math.random() * 0.11);
    const m = new THREE.Mesh(geo, sliver ? gold : pastels[i % pastels.length]);
    m.visible = false;
    m.userData = {
      from: new THREE.Vector3(), dir: new THREE.Vector3(), dist: 0,
      axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
      turn: (1 + Math.random() * 2) * (Math.random() < 0.5 ? -1 : 1),
    };
    scene.add(m);
    shards.push(m);
  }
}
function aimShards() {
  shards.forEach((m) => {
    const o = orbits[Math.floor(Math.random() * orbits.length)];
    const a = Math.random() * Math.PI * 2;
    o.pivot.updateMatrixWorld();
    m.userData.from.set(o.def.radius * Math.cos(a), o.def.radius * Math.sin(a), 0).applyMatrix4(o.pivot.matrixWorld);
    m.userData.dir.copy(m.userData.from).normalize()
      .add(tmpVec.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.2))
      .normalize();
    if (m.userData.dir.z < 0) m.userData.dir.z *= -0.6; // more of them toward the viewer
    m.userData.dist = 2.5 + Math.random() * 7;
  });
}

// The pale wave that leaves the star as it breaks
const wave = new THREE.Mesh(
  new THREE.RingGeometry(0.96, 1, 128),
  new THREE.MeshBasicMaterial({ color: 0xfffaf1, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
);
wave.visible = false;
scene.add(wave);

function blast() {
  hold.on = false; hold.auto = false; hold.swallow = true;
  if (!motionOK) { hold.c = 0; goWaitlist(); return; }
  makeShards();
  aimShards();
  hold.phase = "out"; hold.bt = 0; hold.seenOpen = false; hold.wave = 0.001; hold.kick = 1;
  orbits.forEach((o) => { o.ring.visible = false; o.segs.forEach((g) => { g.visible = true; }); });
  shards.forEach((m) => { m.visible = true; });
  body.classList.add("hold-broken");
  if (navigator.vibrate) { try { navigator.vibrate(35); } catch (err) { /* not offered */ } }
  // Let the break be seen before the page goes down to the waitlist; from
  // the keyboard, the email field then takes the focus
  // the break is seen before the page goes down
  setTimeout(goWaitlist, 820);
}
function reassemble() {
  hold.phase = "back"; hold.bt = 0;
  body.classList.remove("hold-broken");
}

const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const holdSpin = new THREE.Quaternion();

// Each frame, before the scene's own motion: the charge, and the break
function holdFrame(dt) {
  // Charge: rises while held (after the wait) or by itself, falls back when let go
  if (hold.on) {
    hold.t += dt;
    if (hold.t >= HOLD_WAIT) hold.c = Math.min(1, hold.c + dt / HOLD_FULL);
    if (!holdable()) hold.on = false;
  } else if (hold.auto) {
    hold.c = Math.min(1, hold.c + dt / HOLD_AUTO);
  } else {
    hold.c = Math.max(0, hold.c - dt * 1.6);
  }
  if (hold.c >= 1 && hold.phase === "rest" && (hold.on || hold.auto)) blast();
  const c = hold.phase === "rest" ? hold.c : 0;
  hold.k = c * c * (3 - 2 * c);
  if (hold.phase !== "rest") hold.c = 0;

  // The ring round the pointer, and the hint's line
  document.documentElement.style.setProperty("--hold", hold.c.toFixed(3));
  holdRing.style.opacity = hold.c > 0.001 ? "1" : "0";
  if (hold.c > 0.001) holdRing.style.transform = `translate3d(${hold.x}px, ${hold.y}px, 0)`;

  // The page trembles with the charge
  const amp = motionOK ? 2.4 * hold.k : 0;
  const now = performance.now() * 0.001;
  trembling.forEach((el, i) => {
    el.style.translate = amp > 0.02
      ? `${(Math.sin(now * 61 + i * 1.7) * amp).toFixed(2)}px ${(Math.cos(now * 47 + i * 2.3) * amp * 0.7).toFixed(2)}px`
      : "";
  });

  // The break: out fast, then drifting; back together when the visitor returns
  if (hold.phase === "out") {
    hold.bt += dt;
    hold.b = easeOutExpo(Math.min(1, hold.bt / 1.8));
    if (footerOpen) hold.seenOpen = true;
    if (hold.seenOpen && !footerOpen && window.scrollY < pitchTop() * 0.12) reassemble();
  } else if (hold.phase === "back") {
    hold.bt += dt;
    hold.b = 1 - easeInOutCubic(Math.min(1, hold.bt / 1.4));
    if (hold.b <= 0) {
      hold.b = 0; hold.phase = "rest";
      orbits.forEach((o) => { o.ring.visible = true; o.segs.forEach((g) => { g.visible = false; }); });
      shards.forEach((m) => { m.visible = false; });
    }
  }
  if (hold.phase !== "rest") {
    const b = hold.b, tumble = b * Math.PI + (hold.phase === "out" ? hold.bt * 0.25 * b : 0);
    orbits.forEach((o) => {
      o.segs.forEach((g) => {
        const u = g.userData.blast;
        g.position.copy(u.home).addScaledVector(u.dir, u.dist * b);
        g.quaternion.copy(u.base).multiply(holdSpin.setFromAxisAngle(u.axis, u.turn * tumble));
      });
      o.planet.position.set(o.def.radius + o.fling * b, 0, o.lift * b);
    });
    shards.forEach((m) => {
      const u = m.userData;
      m.position.copy(u.from).addScaledVector(u.dir, u.dist * b);
      m.quaternion.setFromAxisAngle(u.axis, u.turn * tumble * 1.6);
      const s = Math.min(1, b * 5);
      m.scale.set(s, s, s);
    });
  } else {
    orbits.forEach((o) => { if (o.planet.position.x !== o.def.radius) o.planet.position.set(o.def.radius, 0, 0); });
  }

  // The wave, and the camera's kick
  if (hold.wave > 0) {
    hold.wave += dt / 0.9;
    const w = Math.min(1, hold.wave);
    wave.visible = w < 1;
    wave.scale.setScalar(STAR_RADIUS * (1.05 + 9 * easeOutExpo(w)));
    wave.material.opacity = 0.75 * (1 - w);
    wave.lookAt(camera.position);
    if (w >= 1) hold.wave = 0;
  }
  hold.kick = Math.max(0, hold.kick - dt * 1.8);
}

// ── Loading screen ────────────────────────────────────────────────────────────
// The nested-frame reveal: Musical → Pictorial → Luxor → Batad open
// as slits, a window opens inside them onto the live canvas, and the window
// expands to fill the viewport. js/ls.js plays it (shared with the sub-pages,
// loaded here with data-manual); this page adds the cosmos's own reveal.
const loadingScreen = document.getElementById("loading-screen");
let lsPlay        = null;
let lsActive      = false;
let lsHoleVisible = false; // true once the canvas window first opens

function showLoadingScreen(onReady, duration, zoom) {
  if (lsActive) return;
  lsActive = true;
  lsHoleVisible = false;
  if (lsPlay) lsPlay.cancel();

  let readyCalled = false;
  function eCubicInOut(t) { return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2; }

  function lsCleanup() {
    lsPlay = null;
    state.lsRevealP = 1;
    // First reveal complete — play the hero title entrance over the cosmos
    body.classList.add("cosmos-intro");
    layoutHero();
    lsActive = false;
    lsHoleVisible = false;
  }

  lsPlay = window.mulviumLS.play({
    duration: duration || 4000,
    zoom,
    onFrame(t) {
      // The overlay starts opaque, so the mode change happens under cover
      if (!readyCalled) {
        readyCalled = true;
        try { if (onReady) onReady(); } catch (err) { console.error(err); }
      }
      state.lsRevealP = eCubicInOut(Math.max(0, Math.min(1, (t - 0.10) / 0.90)));
    },
    onHole() { lsHoleVisible = true; },
    onDone: lsCleanup,
  });
}

canvas.setAttribute("tabindex", "0");
canvas.setAttribute("role", "application");
canvas.setAttribute("aria-label", "Mulvium cosmos. Click or tap a planet to explore. Click or tap the center to enter.");
if (('ontouchstart' in window) || navigator.maxTouchPoints > 0) {
  const hint = document.querySelector("#cosmos-hint .hint-tap");
  if (hint) hint.textContent = "Tap a sphere to explore";
}
canvas.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && state.mode === "3d") { goTo2D(); e.preventDefault(); }
});

// Zoom (3D mode only) answers zoom gestures, never plain scrolling: a trackpad
// pinch (and ctrl/⌘ + wheel) arrives as a wheel event with ctrlKey set; Safari
// sends gesture events instead. Plain scrolling reveals the footer below.
const zoomBy = (deg) => { targetFov = Math.max(FOV_MIN, Math.min(FOV_MAX, targetFov + deg)); };
canvas.addEventListener("wheel", (e) => {
  if (state.mode !== "3d" || !e.ctrlKey) return;
  e.preventDefault();
  zoomBy(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 10) * 0.35);
}, { passive: false });
{
  let gestureFov = null;
  canvas.addEventListener("gesturestart", (e) => { if (state.mode === "3d") { e.preventDefault(); gestureFov = targetFov; } });
  canvas.addEventListener("gesturechange", (e) => {
    if (gestureFov === null) return;
    e.preventDefault();
    targetFov = Math.max(FOV_MIN, Math.min(FOV_MAX, gestureFov / e.scale));
  });
  canvas.addEventListener("gestureend", () => { gestureFov = null; });
}

// Pinch-to-zoom (3D mode only)
{
  let pinchDist = null;
  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchDist = Math.hypot(dx, dy);
    }
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (state.mode !== "3d" || e.touches.length !== 2 || pinchDist === null) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const newDist = Math.hypot(dx, dy);
    const delta   = pinchDist - newDist;
    targetFov     = Math.max(FOV_MIN, Math.min(FOV_MAX, targetFov + delta * 0.08));
    pinchDist     = newDist;
  }, { passive: true });
  canvas.addEventListener("touchend", () => { pinchDist = null; }, { passive: true });
}

function goTo2D() {
  if (state.mode !== "3d") return;
  closeFooter();
  targetFov = FOV_DEFAULT;
  state.mode = "transitioning";
  state.target = 1;
  navbar.classList.add("visible");
  navbar.setAttribute("aria-hidden", "false");
  body.classList.remove("cosmos-only");
  body.classList.add("mode-2d");
  labelVisTarget = 0;
  state.labelPlanet = null;
  state.labelStar = false;
}

function goTo3D() {
  if (state.mode !== "2d") return;
  targetFov = baseFov(lastW, lastH);
  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  state.mode = "transitioning";
  state.target = 0;
  footerTo(true);
  body.classList.add("cosmos-only");
  body.classList.remove("mode-2d", "expansion-active", "night-mode");
  document.querySelectorAll(".nav-item.open").forEach((el) => el.classList.remove("open"));
  state.expansionP1 = 0;
  state.lsRevealP    = 1;
  bgColor.copy(PAPER_COLOR);
}

// Instantly snaps all state to the 3D opening view from any mode.
// Called under cover of the loading screen so the snap is never visible.
function snapTo3D() {
  targetFov = camera.fov = baseFov(lastW, lastH); // under cover: no visible zoom
  camera.updateProjectionMatrix();
  // Rewind the hero (wordmark, statement, mission) so its entrance plays
  // again when the loading screen lifts, instead of simply being there
  body.classList.add("hero-reset");
  body.classList.remove("cosmos-intro");
  void body.offsetWidth;
  body.classList.remove("hero-reset");
  state.t         = 0;
  state.target    = 0;
  state.mode      = "3d";

  window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  footerTo(true);
  body.classList.add("cosmos-only");
  body.classList.remove("mode-2d", "expansion-active", "night-mode");
  document.querySelectorAll(".nav-item.open").forEach((el) => el.classList.remove("open"));
  navbar.classList.remove("visible");
  navbar.setAttribute("aria-hidden", "true");
  labelVisTarget = 0;
  state.labelPlanet  = null;
  state.labelStar    = false;
  state.expansionP1  = 0;
  state.lsRevealP    = 1;
  bgColor.copy(PAPER_COLOR);
}

// Instantly sets the overhead orbit view (the 2D state), skipping the 3D
// landing. Used under cover of the loading screen when arriving at
// index.html#orbit, i.e. from "Dear Leader" on another page.
function jumpTo2D() {
  closeFooter(true);
  targetFov = camera.fov = FOV_DEFAULT;
  camera.updateProjectionMatrix();
  state.t      = 1;
  state.target = 1;
  state.mode   = "2d";
  footerTo(false);
  navbar.classList.add("visible");
  navbar.setAttribute("aria-hidden", "false");
  body.classList.remove("cosmos-only");
  body.classList.add("mode-2d", "expansion-active");
  labelVisTarget = 0;
  state.labelPlanet = null;
  state.labelStar   = false;
  window.scrollTo(0, 0);
}

// "Dear Leader": the overhead orbit view, wherever the visitor is on the page
function goToOrbit() {
  if (state.mode === "3d") { goTo2D(); return; }
  document.querySelectorAll(".nav-item.open").forEach((el) => el.classList.remove("open"));
  window.scrollTo({ top: 0, behavior: motionOK ? "smooth" : "auto" });
}

// Fade the current page content out to white, then start the loading animation.
// This is the "fade-out before the loading screen" — the overlay fades IN
// (covering the page) which from the viewer's perspective is a fade-out of
// whatever was visible (the night sky, the letter, etc.).
function fadeInLoadingScreen(onReady, zoom) {
  if (lsActive) return;
  lsActive = true;
  window.mulviumLS.reset();
  loadingScreen.style.transition    = "";
  loadingScreen.style.opacity       = "0";
  loadingScreen.style.display       = "block";
  loadingScreen.style.pointerEvents = "all";
  loadingScreen.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      loadingScreen.style.transition = "opacity 0.25s ease";
      loadingScreen.style.opacity    = "1";
      setTimeout(() => {
        loadingScreen.style.transition = "";
        lsActive = false;
        showLoadingScreen(onReady, 5000, zoom);
      }, 250);
    });
  });
}

brandLink.addEventListener("click", (e) => {
  e.preventDefault();
  window.location.reload();
});

// "Dear Leader" links (navbar and footer) and the waitlist's thought bubbles
// open the overhead orbit view, from the start of its animation
document.querySelectorAll("#home-link, [data-orbit-link]").forEach((el) => {
  el.addEventListener("click", (e) => {
    e.preventDefault();
    navbar.classList.remove("menu-open");
    goToOrbit();
  });
});

// The founder's letter: the orbit view, scrolled on under cover to the
// letter's start (index.html#letter).
// The jump is made again as the layout settles (a phone's toolbar resizes
// the screen as the page moves), unless the reader has started scrolling.
function toLetter() {
  jumpTo2D();
  let moved = false;
  const mark = () => { moved = true; };
  window.addEventListener("touchstart", mark, { passive: true });
  window.addEventListener("wheel", mark, { passive: true });
  const place = () => {
    const letter = document.getElementById("letter-section");
    if (moved || !letter) return;
    window.scrollTo(0, letter.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.1);
  };
  requestAnimationFrame(place);
  setTimeout(place, 250);
  setTimeout(place, 700);
  setTimeout(() => {
    place();
    window.removeEventListener("touchstart", mark);
    window.removeEventListener("wheel", mark);
  }, 1500);
}

// Links within the page: to the letter, under the loading screen; to the waitlist (the footer's "Join the waitlist"), by
// its drawer, from the orbit view by way of the 3D view
document.addEventListener("click", (ev) => {
  const link = ev.target.closest('a[href="#letter"], a[href="#waitlist"]');
  if (!link) return;
  ev.preventDefault();
  navbar.classList.remove("menu-open");
  if (link.getAttribute("href") === "#letter") fadeInLoadingScreen(() => toLetter());
  else if (state.mode === "3d") holdAuto();
  else fadeInLoadingScreen(() => { snapTo3D(); openFooter(true); }, waitlistZoom);
});

// Fade to white before navigating to any sub-page from index.html.
// Uses the existing #loading-screen overlay so the WebGL canvas is covered
// cleanly (avoids GPU-compositing issues with body opacity on canvas elements).
function coverAndNavigate(href) {
  if (lsActive) { window.location.href = href; return; }
  // Only the plain paper fades in: frames, outline and window all at rest
  window.mulviumLS.reset();
  loadingScreen.style.transition = ""; // clear any leftover transition
  loadingScreen.style.opacity = "0";
  loadingScreen.style.display = "block";
  loadingScreen.style.pointerEvents = "all";
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      loadingScreen.style.transition = "opacity 0.35s ease";
      loadingScreen.style.opacity = "1";
      setTimeout(function () {
        loadingScreen.style.transition = "";
        window.location.href = href;
      }, 350);
    });
  });
}

document.addEventListener("click", (ev) => {
  const link = ev.target.closest("a[href]");
  if (!link || link.target === "_blank") return;
  const href = link.getAttribute("href");
  if (!href) return;
  try {
    const url = new URL(href, location.href);
    if (url.origin !== location.origin) return;       // external
    if (url.pathname === location.pathname) return;   // same page (brand handled elsewhere)
    ev.preventDefault();
    coverAndNavigate(href);
  } catch (e) {}
});

document.querySelectorAll(".nav-item.has-dropdown").forEach((item) => {
  const trigger = item.querySelector(".nav-trigger");
  let leaveTimer = null;
  trigger.addEventListener("click", (e) => {
    e.stopPropagation();
    clearTimeout(leaveTimer);
    const wasOpen = item.classList.contains("open");
    document.querySelectorAll(".nav-item.open").forEach((el) => el.classList.remove("open"));
    if (!wasOpen) { item.classList.add("open"); trigger.setAttribute("aria-expanded", "true"); }
    else           { trigger.setAttribute("aria-expanded", "false"); }
  });
  item.addEventListener("mouseenter", () => {
    clearTimeout(leaveTimer);
    if (window.matchMedia("(hover: hover)").matches) {
      document.querySelectorAll(".nav-item.open").forEach((el) => el.classList.remove("open"));
      item.classList.add("open");
    }
  });
  item.addEventListener("mouseleave", () => {
    leaveTimer = setTimeout(() => {
      item.classList.remove("open");
      trigger.setAttribute("aria-expanded", "false");
    }, 150);
  });
});

document.addEventListener("click", () => {
  document.querySelectorAll(".nav-item.open").forEach((el) => {
    el.classList.remove("open");
    el.querySelector(".nav-trigger").setAttribute("aria-expanded", "false");
  });
  // Close mobile menu when clicking outside the navbar
  if (navbar && navbar.classList.contains("menu-open")) {
    const bg = navbar.querySelector(".nav-burger");
    navbar.classList.remove("menu-open");
    if (bg) { bg.setAttribute("aria-expanded", "false"); bg.setAttribute("aria-label", "Open menu"); }
  }
});

// Mobile burger toggle
{ const burger = navbar?.querySelector(".nav-burger");
  if (burger) {
    burger.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = navbar.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }
}


function lerp(a, b, t) { return a + (b - a) * t; }
function lerpVec(a, b, t, out) {
  out.x = a.x + (b.x - a.x) * t;
  out.y = a.y + (b.y - a.y) * t;
  out.z = a.z + (b.z - a.z) * t;
  return out;
}
function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

const tmpVec   = new THREE.Vector3();
const worldPos = new THREE.Vector3();

function updateHover() {
  const in2DMode  = state.mode === "2d";
  if (!pointerInside || footerOpen || (state.mode !== "3d" && !in2DMode)) {
    state.hoverStar = false;
    state.hoverPlanet = null;
    canvas.style.cursor = "default";
    return;
  }

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects([star, ...orbits.map((o) => o.planet)], true);

  if (hits.length > 0) {
    const obj = hits[0].object;
    state.hoverStar   = obj.userData.type === "star";
    const hitPlanet   = obj.userData.type === "planet" ? orbits.find((o) => o.planet === obj) : null;
    state.hoverPlanet = hitPlanet && hitPlanet.def.href ? hitPlanet : null;
    canvas.style.cursor = (state.hoverPlanet || state.hoverStar) ? "pointer" : "default";

    if (in2DMode) {
      if (state.hoverPlanet) {
        state.labelPlanet = state.hoverPlanet;
        state.labelStar   = false;
        setLabel(state.hoverPlanet.def.name, state.hoverPlanet.def.status);
        labelVisTarget = 1;
      } else {
        labelVisTarget = 0;
      }
    } else if (hitPlanet) {
      state.labelPlanet = hitPlanet;
      state.labelStar   = false;
      // High planets get their label below them, clear of the hero halo
      hitPlanet.planet.getWorldPosition(worldPos);
      setLabel(hitPlanet.def.name, hitPlanet.def.status, worldPos.y > 0.9);
      labelVisTarget = 1;
    } else if (state.hoverStar) {
      state.labelPlanet = null;
      state.labelStar   = true;
      setLabel("Enter Mulvium", "", true, true);
      labelVisTarget = 1;
    }
  } else {
    state.hoverStar   = false;
    state.hoverPlanet = null;
    canvas.style.cursor = "default";
    // Label stays — pinned to last hovered sphere
  }
}

// The landing's navigation makes the sphere of the place it names answer
// as hovering the sphere itself would: it swells, and its label shows
// (index.html .lnav)
function pointToSphere(id) {
  if (state.mode !== "3d" || footerOpen) return;
  state.navSphere = id;
  if (id === "star") {
    state.labelPlanet = null;
    state.labelStar   = true;
    setLabel("Enter Mulvium", "", true, true);
  } else {
    const o = orbits.find((x) => x.def.id === id);
    if (!o) return;
    state.labelPlanet = o;
    state.labelStar   = false;
    o.planet.getWorldPosition(worldPos);
    setLabel(o.def.name, o.def.status, worldPos.y > 0.9);
  }
  labelVisTarget = 1;
}
{
  const lnav = document.getElementById("lnav");
  if (lnav) {
    // Phones: the hamburger sits where the navbar keeps its own, and opens
    // the navbar with its menu; when the menu closes over the cosmos, the
    // navbar goes again
    const burger = lnav.querySelector(".lnav-burger"), own = navbar.querySelector(".nav-burger");
    const placeBurger = () => {
      // On a phone on its side the navbar shows its links, not its burger:
      // the hamburger sits at the navbar's right end instead
      const shown = own.offsetParent !== null;
      burger.style.left = navbar.offsetLeft + (shown ? own.offsetLeft : navbar.offsetWidth - 44 - 22) + "px";
      burger.style.top = navbar.offsetTop + (shown ? own.offsetTop : (navbar.offsetHeight - 44) / 2) + "px";
    };
    placeBurger();
    window.addEventListener("resize", placeBurger);
    burger.addEventListener("click", (e) => {
      e.stopPropagation();
      body.classList.add("lnav-classic");
      navbar.classList.add("visible", "menu-open");
      navbar.setAttribute("aria-hidden", "false");
      own.setAttribute("aria-expanded", "true");
      own.setAttribute("aria-label", "Close menu");
      if (own.offsetParent !== null) own.focus({ preventScroll: true });
    });
    new MutationObserver(() => {
      if (!body.classList.contains("lnav-classic") || navbar.classList.contains("menu-open")) return;
      body.classList.remove("lnav-classic");
      if (state.mode === "3d" && !footerOpen) {
        navbar.classList.remove("visible");
        navbar.setAttribute("aria-hidden", "true");
      }
    }).observe(navbar, { attributes: true, attributeFilter: ["class"] });
    lnav.querySelectorAll("[data-sphere]").forEach((a) => {
      const point = () => pointToSphere(a.dataset.sphere);
      const letGo = () => { if (state.navSphere === a.dataset.sphere) state.navSphere = null; };
      a.addEventListener("mouseenter", point);
      a.addEventListener("focus", point);
      a.addEventListener("mouseleave", letGo);
      a.addEventListener("blur", letGo);
    });
  }
}

// Tracks the annotation sprite to its sphere and eases its opacity. Runs in
// animate(); the sprite's depthTest handles occlusion by rings and spheres.
function trackLabel(dt) {
  let target = labelVisTarget;
  if (lsActive) target = 0;
  const cur = labelSprite.material.opacity;
  const nxt = cur + (target - cur) * (1 - Math.pow(0.0005, dt));
  labelSprite.material.opacity = nxt;
  labelSprite.visible = nxt > 0.02;
  if (!labelSprite.visible) return;
  let anchorObj = null, r = 0.42;
  if (state.labelPlanet) {
    anchorObj = state.labelPlanet.planet;
    r = state.labelPlanet.def.planetSize;
  } else if (state.labelStar) {
    anchorObj = star;
    r = STAR_RADIUS * star.scale.x;
  }
  if (anchorObj) {
    anchorObj.getWorldPosition(worldPos);
    labelSprite.position.set(worldPos.x, worldPos.y + (labelFlip ? -(r + 1.0) : r + 1.0), worldPos.z);
  }
}

// ---------- Animation loop ----------
function animate() {
  const dt       = Math.min(state.clock.getDelta(), 0.05);
  const eased    = easeInOut(state.t);
  const p1e      = easeInOut(state.expansionP1);

  holdFrame(dt);

  // Constant circular orbiting, quickening as the hold charges
  orbits.forEach((o) => {
    o.angle += o.def.speed * dt * (1 + 6 * hold.k);
    o.rotator.rotation.z = o.angle;
    o.planet.rotation.y += 0.08 * dt;
  });

  // 3D↔2D tilt/scale transition, then scale-out during expansion
  const revealMul = lerp(7.0, 1.0, easeInOut(state.lsRevealP));
  orbits.forEach((o) => {
    const [rx, ry, rz] = o.pivot.userData.baseTilt;
    const expF          = 1 + easeInOut(state.expansionP1) * 10;
    const expansionFade = 1 - easeInOut(state.expansionP1);
    const isExpanding   = state.expansionP1 > 0;

    o.pivot.rotation.x = lerp(rx, Math.PI / 2, eased);
    o.pivot.rotation.y = lerp(ry, 0, eased);
    o.pivot.rotation.z = lerp(rz, 0, eased);
    const s  = lerp(1, o.def.radius2D / o.def.radius, eased);
    const ex = lerp(1, o.def.ellipseX,                eased);
    const gather = 1 - 0.16 * hold.k; // drawn in toward the star as it charges
    o.pivot.scale.set(s * ex * expF * revealMul * gather, s * expF * revealMul * gather, s * expF * revealMul * gather);

    // Rings and planets stay opaque until the expansion fades them out
    for (const m of [o.ring.material, o.planet.material]) {
      m.opacity     = expansionFade;
      m.transparent = isExpanding;
    }

    // On wide viewports (mobile landscape / tablet) the camera frustum is
    // broad enough that innermost orbits remain in frame long after expansion
    // begins. Opacity alone is not enough — near-zero transparent geometry can
    // still produce rendering artefacts against the dark night sky.
    // Fully suppress draw calls once the fade is essentially complete.
    const fullyFaded = isExpanding && expansionFade < 0.02;
    o.ring.visible   = !fullyFaded;
    o.planet.visible = !fullyFaded;
  });

  // Star: shrinks as expansion progresses, then drifts to a flower centre once tiny
  const pulse      = (1 + Math.sin(performance.now() * (0.0011 + 0.012 * hold.k)) * (0.01 + 0.025 * hold.k)) * (1 + 0.1 * hold.k + 0.18 * hold.kick * hold.kick);
  const starShrink = lerp(1, 0.04, p1e);
  const navOn = state.mode === "3d" && !footerOpen; // the landing's navigation shows
  const starTarget = ((state.hoverStar && (state.mode === "3d" || state.mode === "2d")) || (navOn && state.navSphere === "star") ? 1.1 : pulse) * starShrink;
  star.scale.lerp(tmpVec.set(starTarget, starTarget, starTarget), 1 - Math.pow(0.0005, dt));

  // Center star stays at rose origin (0,0,0) — it becomes the heart of the rose
  star.position.set(0, 0, 0);

  // Color: pastel cream → plain white; keep emissive very faint so it blends with the field
  star.material.color.copy(PASTEL_STAR_COLOR).lerp(WHITE_COLOR, p1e);
  star.material.emissive.copy(BLACK_COLOR).lerp(WHITE_COLOR, p1e);
  star.material.emissiveIntensity = p1e * 0.2;
  // warming as the hold charges, and a flash as it breaks
  const glow = Math.max(hold.k * 0.5, hold.kick * hold.kick * 0.9) * (1 - p1e);
  if (glow > 0.001) {
    star.material.emissive.setRGB(1, 0.86, 0.68);
    star.material.emissiveIntensity = glow;
  }
  star.material.roughness = lerp(0.38, 0.2, p1e);

  orbits.forEach((o) => {
    const target = (state.hoverPlanet === o && (state.mode === "3d" || state.mode === "2d")) || (navOn && state.navSphere === o.def.id) ? 1.18 : 1;
    o.planet.scale.lerp(tmpVec.set(target, target, target), 1 - Math.pow(0.001, dt));
  });

  // 3D↔2D transition
  if (state.mode === "transitioning") {
    const dir = state.target > state.t ? 1 : -1;
    state.t += dir * dt * 0.85;
    if ((dir === 1 && state.t >= 1) || (dir === -1 && state.t <= 0)) {
      state.t    = state.target;
      state.mode = state.target === 1 ? "2d" : "3d";
      if (state.mode === "2d") {
        body.classList.add("expansion-active");
        footerTo(false);
      } else {
        navbar.classList.remove("visible");
        navbar.setAttribute("aria-hidden", "true");
      }
    }
  }

  // Camera: blend 3D→2D
  lerpVec(CAM_3D, CAM_2D, eased, camera.position);

  // Pointer parallax — gentle camera drift for depth in 3D, fully off in the
  // overhead 2D/expansion view so the scroll-driven framing stays exact.
  if (motionOK) {
    const k = 1 - Math.pow(0.02, dt);
    camDrift.x += (camDrift.tx - camDrift.x) * k;
    camDrift.y += (camDrift.ty - camDrift.y) * k;
    const amp = 0.5 * (1 - eased);
    camera.position.x += camDrift.x * amp;
    camera.position.y += -camDrift.y * amp * 0.55;
    // the hold's tremor, and the break's jolt
    const shake = 0.05 * hold.k + 0.35 * hold.kick * hold.kick;
    if (shake > 0.001) {
      const tt = performance.now() * 0.001;
      camera.position.x += Math.sin(tt * 53) * shake;
      camera.position.y += Math.cos(tt * 41) * shake * 0.8;
    }
  }
  camera.lookAt(LOOK_AT);
  // drawn a little closer as it charges; thrown back as it breaks
  const zoom = 1 + 0.05 * hold.k - 0.08 * hold.kick * hold.kick;
  if (Math.abs(camera.zoom - zoom) > 0.0005) { camera.zoom = zoom; camera.updateProjectionMatrix(); }

  // Zoom: smoothly lerp FOV toward target (in 3D, and while moving to or from 2D)
  if ((state.mode === "3d" || state.mode === "transitioning") && Math.abs(camera.fov - targetFov) > 0.01) {
    camera.fov = camera.fov + (targetFov - camera.fov) * 0.12;
    camera.updateProjectionMatrix();
  }

  // Expansion: background fades from paper to #060412; star-field fades in
  bgColor.copy(PAPER_COLOR).lerp(NIGHT_COLOR, p1e);
  skyStarMat.uniforms.uTime.value    = performance.now() * 0.001;
  skyStarMat.uniforms.uOpacity.value = p1e;

  // Shooting stars — spawn occasionally once the night sky is mostly in
  if (motionOK && p1e > 0.55) {
    meteorTimer -= dt;
    if (meteorTimer <= 0) {
      spawnMeteor();
      meteorTimer = 3.5 + Math.random() * 6;
    }
  }
  meteors.forEach((m) => {
    if (m.t >= 1) {
      if (m.mesh.visible) { m.mesh.visible = false; m.mesh.material.opacity = 0; }
      return;
    }
    m.t += dt / m.dur;
    m.mesh.position.x += m.dirX * m.speed * dt;
    m.mesh.position.z += m.dirZ * m.speed * dt;
    m.mesh.material.opacity = Math.sin(Math.PI * Math.min(1, m.t)) * 0.85 * p1e;
  });

  // Keep navbar and nav-cap background in exact sync with the canvas lerp
  { const _r = (a, b) => Math.round(a + (b - a) * p1e);
    if (navbar) navbar.style.backgroundColor =
      `rgba(${_r(255,6)},${_r(255,4)},${_r(255,18)},${(0.86+0.02*p1e).toFixed(3)})`;
    if (navCap) navCap.style.backgroundColor =
      `rgb(${_r(236,6)},${_r(234,4)},${_r(229,18)})`; }

  // ── Hero choreography ───────────────────────────────────────────────────────
  // MULVIUM dissolves over the first half of the 3D→2D camera transition, and
  // the statement and mission fade out with it.
  {
    const introOn  = body.classList.contains("cosmos-intro") ? 1 : 0;
    const brandVis = Math.max(0, 1 - state.t * 2) * introOn;

    applyGoo(heroBrand, brandVis);
    heroStatements.style.opacity = Math.pow(brandVis, 0.6).toFixed(3);
    heroHalo.style.opacity       = String((1 - p1e) * introOn);
  }

  updateHover();
  trackLabel(dt);

  // Skip the GPU render while the loading screen fully covers the canvas (hole
  // not open yet) or the canvas is scrolled out of view. All scene state still
  // updates, so the 3D world is in the right place when it is seen again.
  if ((!lsActive || lsHoleVisible) && canvasOnScreen && !cosmosCovered) renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// ---------- Expansion scroll sequence ----------
function updateExpansionScroll() {
  if (!body.classList.contains("expansion-active")) return;
  if (cachedScrollTotal <= 0) return;
  // Rings expand, star goes radiant, night sky fades in — completed over the
  // first ~half-viewport of scroll, just before the letter rises into view
  const ramp = Math.max(1, Math.min(cachedScrollTotal, 480));
  state.expansionP1 = Math.max(0, Math.min(1, window.scrollY / ramp));

  // Wait until background is halfway dark before flipping night-mode text colours
  if (state.expansionP1 >= 0.5) {
    body.classList.add("night-mode");
  } else {
    body.classList.remove("night-mode");
  }
}


// ── Scroll reveal — the letter and footer rise in as they enter view ──
{
  const rvSelectors = [
    "#letter-section .letter-body > *",
    "#letter-section .letter-close",
    "#site-footer .footer-copy",
  ];
  const rvEls = document.querySelectorAll(rvSelectors.join(", "));
  rvEls.forEach((el) => el.classList.add("rv"));
  const rvObserver = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      // In cosmos mode the page content sits behind the fixed canvas at the
      // top of the document — ignore those phantom intersections so reveals
      // still play when the content is genuinely scrolled into view later.
      if (en.isIntersecting && !body.classList.contains("cosmos-only")) {
        en.target.classList.add("rv-in");
        rvObserver.unobserve(en.target);
      }
    });
  }, { threshold: 0.06, rootMargin: "0px 0px -6% 0px" });
  rvEls.forEach((el) => rvObserver.observe(el));
}

window.addEventListener("scroll", () => {
  if (body.classList.contains("expansion-active")) updateExpansionScroll();
}, { passive: true });

window.addEventListener("resize", () => {
  if (body.classList.contains("expansion-active")) updateExpansionScroll();
});

animate();

// When arriving from a sub-page (sessionStorage flag set by page-transition.js),
// play the full loading screen animation so the canvas is revealed through the
// same frame-sequence the user already saw start on the previous page.
// The canvas background is white on load, so the overlay fade-in (t 0→0.10)
// is invisible — both are #ffffff until the frames appear.
{
  const _entering = sessionStorage.getItem("ls-entering");
  if (_entering) {
    sessionStorage.removeItem("ls-entering");
  }
  const _hash     = window.location.hash;
  const _orbit    = _hash === "#orbit";
  const _letter   = _hash === "#letter";
  const _waitlist = _hash === "#waitlist" || _hash === "#join";
  if (_orbit || _letter || _waitlist) history.replaceState(null, "", window.location.pathname + window.location.search);
  showLoadingScreen(() => {
    if (_orbit) jumpTo2D();
    if (_letter) toLetter();
    if (_waitlist) openFooter(true);
  }, _waitlist ? 2600 : _entering ? 5000 : 4000, _waitlist ? waitlistZoom : undefined);
}

// When the page is restored from the browser back-forward cache the WebGL
// context may have been lost. Reload to reinitialise Three.js cleanly.
window.addEventListener('pageshow', (e) => {
  if (e.persisted) window.location.reload();
});

// Discard accumulated clock time so the first frame after a tab-switch or
// page restore doesn't produce a massive dt spike.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) state.clock.getDelta();
});

