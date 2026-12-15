// footer.js - the footer's wordmark (every page's .sf-mark, css/style.css).
// MULVIUM, as wide as the page. As it comes into view each letter runs
// through many faces, faster and faster and then slowing, and settles on its
// own with a small pop: the close of the launch film (brand/film/film.js,
// Act VI), in a footer's time. Pointing at a letter turns it over again.
// The faces are fetched only as the footer nears, each cut down to the
// letters of MULVIUM; a face that fails to load is simply left out.
(function () {
  "use strict";

  var mark = document.querySelector(".sf-mark");
  if (!mark) return;
  var word = mark.querySelector(".sf-mark-word");
  if (!word) return;

  var FINAL = "MULVIUM";
  var REST = "Lora"; // its own face, as the hero's wordmark and the film's last frame
  var TRACK = 0.035; // em between letters
  // The film's faces, the navbar's among them: [family, weight, style]
  var FACES = [
    ["Abril Fatface", 400], ["Bodoni Moda", 700], ["DM Serif Display", 400], ["DM Serif Display", 400, "italic"],
    ["Fraunces", 300], ["Fraunces", 900], ["Space Mono", 700], ["Syne", 800], ["Unbounded", 700], ["Bebas Neue", 400],
    ["Monoton", 400], ["Rubik Mono One", 400], ["Josefin Sans", 100], ["UnifrakturMaguntia", 400], ["Orbitron", 900],
    ["Archivo Black", 400], ["Caveat", 700], ["Poiret One", 400], ["Limelight", 400], ["Yeseva One", 400],
    ["Zilla Slab", 700], ["Righteous", 400], ["Lobster", 400], ["Shrikhand", 400], ["Rye", 400], ["Syncopate", 700],
    ["Cormorant Garamond", 300, "italic"], ["IBM Plex Mono", 300], ["Bungee", 400], ["Pirata One", 400], ["Gloock", 400],
    ["Playfair Display", 900], ["Playfair Display", 400, "italic"], ["Cinzel", 400], ["Italiana", 400], ["Inter", 900],
    ["Cormorant SC", 500], ["Major Mono Display", 400]
  ];
  var FACES_CSS = "https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500&family=Playfair+Display:ital,wght@0,500;0,900;1,400&family=Italiana&family=Inter:wght@900&family=Cormorant+SC:wght@500&family=Abril+Fatface&family=Bodoni+Moda:wght@700&family=DM+Serif+Display:ital@0;1&family=Fraunces:wght@300;900&family=Space+Mono:wght@700&family=Syne:wght@800&family=Unbounded:wght@700&family=Bebas+Neue&family=Monoton&family=Rubik+Mono+One&family=Josefin+Sans:wght@100&family=UnifrakturMaguntia&family=Orbitron:wght@900&family=Archivo+Black&family=Caveat:wght@700&family=Poiret+One&family=Limelight&family=Yeseva+One&family=Zilla+Slab:wght@700&family=Righteous&family=Lobster&family=Shrikhand&family=Rye&family=Syncopate:wght@700&family=Cormorant+Garamond:ital,wght@1,300&family=IBM+Plex+Mono:wght@300&family=Bungee&family=Pirata+One&family=Gloock&family=Major+Mono+Display&text=MULVIUMmulvium&display=block";

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // As the film draws its cycle (a hash, so a play is the same at any speed)
  function hash(n) {
    var x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  }
  function expoOut(x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }

  // One cell a letter, as wide as the letter in its own face, so every face
  // before it is centred where it will land and nothing around it moves
  word.textContent = "";
  var cells = FINAL.split("").map(function (ch, j) {
    var el = document.createElement("span");
    el.className = "sf-l";
    el.textContent = ch;
    word.appendChild(el);
    return { el: el, j: j, key: "rest", anim: null };
  });

  function fit() {
    var c = document.createElement("canvas").getContext("2d");
    c.font = '400 100px "' + REST + '"';
    var widths = cells.map(function (cell) { return c.measureText(FINAL[cell.j]).width / 100 + TRACK; });
    var total = widths.reduce(function (a, b) { return a + b; }, 0);
    var cs = getComputedStyle(mark);
    var avail = mark.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (avail <= 0 || !total) return;
    word.style.fontSize = (avail / total).toFixed(2) + "px";
    cells.forEach(function (cell, i) { cell.el.style.width = widths[i].toFixed(4) + "em"; });
  }
  var restReady = document.fonts && document.fonts.load ? document.fonts.load('400 100px "' + REST + '"', FINAL) : Promise.resolve();
  restReady.then(fit, fit);
  window.addEventListener("resize", fit);
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(mark);

  function setFace(cell, key, ch, family, weight, style) {
    if (cell.key === key) return;
    cell.key = key;
    cell.el.textContent = ch;
    cell.el.style.fontFamily = family ? '"' + family + '"' : "";
    cell.el.style.fontWeight = weight ? String(weight) : "";
    cell.el.style.fontStyle = style || "";
  }

  // ── The faces, fetched as the footer nears ──
  var faces = null;   // the faces that loaded
  var fetching = null;
  function fetchFaces() {
    if (fetching) return fetching;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = FACES_CSS;
    var linked = new Promise(function (res) { link.onload = res; link.onerror = res; });
    document.head.appendChild(link);
    fetching = linked.then(function () {
      return Promise.all(FACES.map(function (f) {
        var desc = (f[2] || "normal") + " " + f[1] + ' 100px "' + f[0] + '"';
        return document.fonts.load(desc, "MULVIUMmulvium").then(function (got) { return got.length ? f : null; }, function () { return null; });
      }));
    }).then(function (got) {
      faces = got.filter(Boolean);
      return faces;
    });
    // never wait on a slow network for more than a few seconds
    return Promise.race([fetching, new Promise(function (res) { setTimeout(res, 4000); })]);
  }

  // ── The cycle ──
  // A letter starts `delay` seconds in, runs for `dur`, and lands at `land`
  var raf = 0;
  function start(cell, delay, dur, land) {
    if (!faces || !faces.length) return;
    cell.anim = { t0: performance.now(), start: delay, dur: dur, land: land, seed: (Math.random() * 1e6) | 0 };
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0;
    var busy = false;
    cells.forEach(function (cell) {
      var a = cell.anim;
      if (!a) return;
      var t = (now - a.t0) / 1000, pop = 1;
      if (t < a.start) { busy = true; return; }
      if (t < a.land) {
        // Faster and faster through the faces, then slowing as it nears its own
        var u = Math.min(1, (t - a.start) / a.dur);
        var step = Math.floor(3 * (t - a.start) + (9 * a.dur / Math.PI) * (1 - Math.cos(Math.PI * u)));
        var f = faces[Math.floor(hash(cell.j * 977 + step * 31 + a.seed) * faces.length)];
        var ch = hash(cell.j * 131 + step * 7 + a.seed) < 0.3 ? FINAL[cell.j].toLowerCase() : FINAL[cell.j];
        setFace(cell, "c" + step, ch, f[0], f[1], f[2]);
        busy = true;
      } else {
        setFace(cell, "rest", FINAL[cell.j]);
        var k = (t - a.land) / 0.45;
        if (k < 1) { pop = 1 + 0.1 * (1 - expoOut(k)); busy = true; } else cell.anim = null;
      }
      cell.el.style.transform = pop === 1 ? "" : "scale(" + pop.toFixed(3) + ")";
    });
    if (busy) raf = requestAnimationFrame(frame);
  }

  // The whole word: each letter a beat after the last, landing in turn
  function playAll() {
    var DUR = 2.4;
    cells.forEach(function (cell, i) { start(cell, i * 0.05, DUR, DUR + 0.1 + i * 0.12); });
  }

  if (still) return; // with reduced motion, the wordmark simply rests

  // Play as it comes into view, and again each time it returns after leaving
  var armed = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) fetchFaces();
    }, { rootMargin: "900px 0px" }).observe(mark);
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && e.intersectionRatio >= 0.5 && armed) {
          armed = false;
          fetchFaces().then(playAll);
        } else if (!e.isIntersecting) armed = true;
      });
    }, { threshold: [0, 0.5] }).observe(mark);
  }

  // Pointing at a letter turns it over again, briefly
  if (hover) {
    cells.forEach(function (cell) {
      cell.el.addEventListener("mouseenter", function () {
        if (cell.anim) return;
        fetchFaces().then(function () { start(cell, 0, 0.7, 0.75); });
      });
    });
  }
})();
