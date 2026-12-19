// cta.js - the landing's waitlist buttons (the hero's, and on narrow
// screens the one under the cosmos), made more than pills. Each carries a
// planet of the cosmos on a gold ring, tilted as the cosmos's rings are. The
// ring's far half passes behind the button and its near half in front; the
// planet grows as it comes near, turns faster while the button is pointed at
// or focused, and takes the next planet's colour each lap (main.js's
// pastels). With reduced motion the planet rests.
(function () {
  "use strict";

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";

  // ── The orbit ──────────────────────────────────────────────────────────
  var PLANETS = ["#C4DDB8", "#B8CAE0", "#E0B8C8", "#B8DDD8", "#F0D5BB"];
  var TILT = -6 * Math.PI / 180;
  var IDLE = 2 * Math.PI / 12;  // a lap in 12 s
  var FAST = 2 * Math.PI / 2.4; // and in 2.4 s while pointed at
  var orbits = [];

  function point(o, th) {
    var x = o.rx * Math.cos(th), y = o.ry * Math.sin(th);
    return [x * Math.cos(TILT) - y * Math.sin(TILT), x * Math.sin(TILT) + y * Math.cos(TILT)];
  }
  function arc(o, from, to) {
    var d = "";
    for (var i = 0; i <= 48; i++) {
      var p = point(o, from + (to - from) * i / 48);
      d += (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
    }
    return d;
  }

  function shape(o) {
    var w = o.btn.offsetWidth, h = o.btn.offsetHeight;
    if (!w || !h || (w === o.w && h === o.h)) return;
    o.w = w; o.h = h;
    o.rx = w / 2 + Math.max(16, h * 0.45);
    o.ry = h / 2 + Math.max(7, h * 0.15);
    // The far half runs over the top (behind), the near half under (in front)
    o.back.setAttribute("d", arc(o, Math.PI, 2 * Math.PI));
    o.front.setAttribute("d", arc(o, 0, Math.PI));
    o.planet.style.setProperty("--pr", Math.round(Math.max(11, h * 0.26)) + "px");
    place(o);
  }

  function place(o) {
    var p = point(o, o.th), depth = Math.sin(o.th);
    o.planet.style.transform = "translate(" + p[0].toFixed(2) + "px," + p[1].toFixed(2) + "px) scale(" + (0.84 + 0.16 * depth).toFixed(3) + ")";
    o.planet.classList.toggle("is-far", depth < 0);
  }

  function orbit(btn) {
    btn.classList.add("cta-orbit");
    function ring(cls) {
      var svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("class", "orb " + cls);
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("focusable", "false");
      var path = document.createElementNS(SVGNS, "path");
      svg.appendChild(path);
      btn.appendChild(svg);
      return path;
    }
    var o = { btn: btn, back: ring("orb-far"), front: ring("orb-near"), th: 0.3 * Math.PI, speed: IDLE, want: IDLE, lap: 0, seen: true };
    o.planet = document.createElement("span");
    o.planet.className = "orb-planet";
    o.planet.setAttribute("aria-hidden", "true");
    o.planet.style.color = PLANETS[0];
    btn.appendChild(o.planet);
    shape(o);
    if ("ResizeObserver" in window) new ResizeObserver(function () { shape(o); }).observe(btn);
    else window.addEventListener("resize", function () { shape(o); });
    if (still) return;
    function quick() { o.want = FAST; }
    function slow() { o.want = IDLE; }
    btn.addEventListener("pointerenter", quick);
    btn.addEventListener("pointerleave", slow);
    btn.addEventListener("focus", quick);
    btn.addEventListener("blur", slow);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        o.seen = entries[entries.length - 1].isIntersecting;
        if (o.seen) run();
      }).observe(btn);
    }
    orbits.push(o);
  }

  var raf = 0, last = 0;
  function run() {
    if (!raf && !still && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    var any = false;
    orbits.forEach(function (o) {
      if (!o.seen || !o.w) return;
      any = true;
      o.speed += (o.want - o.speed) * (1 - Math.exp(-dt * 3.5));
      o.th += o.speed * dt;
      if (o.th >= 2 * Math.PI) {
        o.th -= 2 * Math.PI;
        o.lap++;
        o.planet.style.color = PLANETS[o.lap % PLANETS.length];
      }
      place(o);
    });
    if (any) raf = requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", run);

  // ── Wiring ─────────────────────────────────────────────────────────────
  function init() {
    document.querySelectorAll(".hero-cta, .hint-join").forEach(orbit);
    run();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
