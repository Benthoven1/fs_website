// cta.js - the landing's waitlist buttons (the hero's, and on narrow
// screens the one under the cosmos), made more than pills, and the first
// step into the waitlist made a small event.
//
// The orbit. Each button carries a planet of the cosmos on a gold ring,
// tilted as the cosmos's rings are. The ring's far half passes behind the
// button and its near half in front; the planet grows as it comes near,
// turns faster while the button is pointed at or focused, and takes the next
// planet's colour each lap (main.js's pastels).
//
// The launch. Pressing the button sets the planet free: it leaves its ring
// along its own path, swells as it crosses toward the viewer while the page
// glides down to the waitlist, and comes to the email field, which it
// circles once, drawing a gold ring around it, before it sinks into the
// field and the field takes the focus. The idea's planet has found its new
// orbit. Once the questionnaire is under way it circles the questionnaire's
// card instead. Any wheel, touch or key along the way hands the page back to
// the visitor at once. With reduced motion the planet rests and the button
// does as it always has (main.js's openFooter).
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

  // ── The launch ─────────────────────────────────────────────────────────
  var GOLD = "174,154,99";      // the rings' gold, as .orb path
  var FLY = 1.25, WRAP = 0.85, FADE = 0.6; // seconds
  var PAD = 8; // the new orbit's distance from the field, before it settles
  var flight = null;

  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function bez(a, b, c, d, t) {
    var u = 1 - t;
    return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  }

  // Where the waitlist begins, as main.js's openFooter scrolls to it, and
  // what the planet will circle there
  function destination() {
    var drawer = document.getElementById("waitlist");
    if (!drawer) return null;
    var card = drawer.querySelector(".wl-panel, .wl-verify");
    if (card) {
      var margin = parseFloat(getComputedStyle(card).scrollMarginTop) || 0;
      return { y: card.getBoundingClientRect().top + window.scrollY - margin, el: card, focus: null };
    }
    var input = drawer.querySelector("#wl-email-hero");
    if (!input || !input.offsetParent) return null;
    return { y: drawer.offsetTop, el: input, focus: input };
  }

  // The outline of a rounded box, from the middle of its left side upward
  // and round, as points with the distance run to each
  function outline(r, rad) {
    rad = Math.min(rad, r.width / 2, r.height / 2);
    var pts = [], x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom, n = 10;
    function corner(cx, cy, a0) {
      for (var i = 0; i <= n; i++) {
        var a = a0 + (Math.PI / 2) * i / n;
        pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
      }
    }
    var ym = (y0 + y1) / 2;
    pts.push([x0, ym]);
    corner(x0 + rad, y0 + rad, Math.PI);           // top left
    corner(x1 - rad, y0 + rad, -Math.PI / 2);      // top right
    corner(x1 - rad, y1 - rad, 0);                 // bottom right
    corner(x0 + rad, y1 - rad, Math.PI / 2);       // bottom left
    pts.push([x0, ym]);
    var run = [0];
    for (var i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts: pts, run: run, len: run[run.length - 1] };
  }
  function along(o, d) {
    for (var i = 1; i < o.run.length; i++) {
      if (o.run[i] >= d) {
        var k = (d - o.run[i - 1]) / ((o.run[i] - o.run[i - 1]) || 1);
        return [o.pts[i - 1][0] + (o.pts[i][0] - o.pts[i - 1][0]) * k, o.pts[i - 1][1] + (o.pts[i][1] - o.pts[i - 1][1]) * k];
      }
    }
    return o.pts[o.pts.length - 1];
  }

  function sphere(ctx, x, y, r, color, alpha) {
    if (r <= 0.2) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = "rgba(70, 48, 30, 0.35)";
    ctx.shadowBlur = r * 0.8;
    ctx.shadowOffsetY = r * 0.25;
    var g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.4, r * 0.05, x, y, r);
    g.addColorStop(0, "#fffdf8");
    g.addColorStop(0.52, color);
    g.addColorStop(1, shade(color));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function shade(hex) {
    var n = parseInt(hex.slice(1), 16), k = 0.68;
    var r = Math.round(((n >> 16) & 255) * k + 0x4f * (1 - k)), g = Math.round(((n >> 8) & 255) * k + 0x3f * (1 - k)), b = Math.round((n & 255) * k + 0x30 * (1 - k));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function launch(o) {
    var to = destination();
    if (!to) return false;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = window.innerWidth, H = window.innerHeight;
    var canvas = document.createElement("canvas");
    canvas.className = "cta-launch";
    canvas.setAttribute("aria-hidden", "true");
    canvas.width = W * dpr; canvas.height = H * dpr;
    document.body.appendChild(canvas);
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    // From the planet where it is, along its own path round the ring
    var pr = o.planet.getBoundingClientRect();
    var p0 = [pr.left + pr.width / 2, pr.top + pr.height / 2];
    var r0 = pr.width / 2;
    var tx = -o.rx * Math.sin(o.th), ty = o.ry * Math.cos(o.th);
    var tl = Math.hypot(tx, ty) || 1;
    var tan = [(tx * Math.cos(TILT) - ty * Math.sin(TILT)) / tl, (tx * Math.sin(TILT) + ty * Math.cos(TILT)) / tl];
    var color = PLANETS[o.lap % PLANETS.length];

    // To the field, where it will be once the page has come down
    var y0 = window.scrollY, y1 = Math.max(0, Math.min(to.y, document.documentElement.scrollHeight - H));
    var er = to.el.getBoundingClientRect(), shift = y1 - y0;
    var box = { left: er.left, right: er.right, top: er.top - shift, bottom: er.bottom - shift, width: er.width, height: er.height };
    var rad = parseFloat(getComputedStyle(to.el).borderTopLeftRadius) || 10;
    function grown(p) { return { left: box.left - p, right: box.right + p, top: box.top - p, bottom: box.bottom + p, width: box.width + 2 * p, height: box.height + 2 * p }; }
    var ring = outline(grown(PAD), rad + PAD);
    var big = Math.max(r0 * 3, Math.min(64, H * 0.07)); // its size as it passes nearest
    var p3 = ring.pts[0];
    var reach = Math.max(180, Math.hypot(p3[0] - p0[0], p3[1] - p0[1]) * 0.45);
    var p1 = [p0[0] + tan[0] * reach, p0[1] + tan[1] * reach];
    var p2 = [p3[0] - reach * 0.7, p3[1] + reach * 0.45];
    // Its whole path on the screen, however narrow
    function keep(p) { p[0] = Math.max(big, Math.min(W - big, p[0])); p[1] = Math.max(big, Math.min(H - big, p[1])); }
    keep(p1); keep(p2);

    o.btn.classList.add("is-launched");
    var trail = [], t0 = performance.now(), done = false;
    flight = { stop: stop };

    function stop(focus) {
      if (done) return;
      done = true;
      flight = null;
      canvas.remove();
      ["wheel", "touchstart", "keydown"].forEach(function (k) { window.removeEventListener(k, interrupt, true); });
      if (focus && to.focus) to.focus.focus({ preventScroll: true });
    }
    function interrupt(e) {
      if (e.type === "keydown" && (e.key === "Tab" || e.key === "Shift")) return;
      stop(false);
    }
    ["wheel", "touchstart", "keydown"].forEach(function (k) { window.addEventListener(k, interrupt, { capture: true, passive: true }); });

    var focused = false;
    function tick(now) {
      if (done) return;
      var t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      if (t < FLY) {
        // The page comes down under the planet as it flies
        var u = ease(t / FLY);
        window.scrollTo(0, y0 + (y1 - y0) * u);
        var x = bez(p0[0], p1[0], p2[0], p3[0], u), y = bez(p0[1], p1[1], p2[1], p3[1], u);
        trail.push([x, y, t]);
        // Toward the viewer as it crosses, and back down to size as it nears
        var r = r0 + (big - r0) * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 1.4) - (r0 * 0.2) * u;
        while (trail.length && t - trail[0][2] > 0.45) trail.shift();
        for (var i = 1; i < trail.length; i++) {
          var k = i / trail.length;
          ctx.strokeStyle = "rgba(" + GOLD + "," + (0.85 * k).toFixed(3) + ")";
          ctx.lineWidth = 0.8 + Math.max(2, r * 0.22) * k;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(trail[i - 1][0], trail[i - 1][1]);
          ctx.lineTo(trail[i][0], trail[i][1]);
          ctx.stroke();
        }
        // Its shadow on the page, further below it the nearer it comes
        var lift = (r - r0) / (big - r0 || 1);
        ctx.save();
        ctx.fillStyle = "rgba(70, 48, 30," + (0.12 * lift).toFixed(3) + ")";
        ctx.filter = "blur(" + (4 + 10 * lift).toFixed(1) + "px)";
        ctx.beginPath();
        ctx.ellipse(x + r * 0.35, y + r * (1 + 1.2 * lift), r * 0.9, r * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        sphere(ctx, x, y, r, color, 1);
      } else {
        window.scrollTo(0, y1);
        var w = Math.min(1, (t - FLY) / WRAP), f = t - FLY - WRAP;
        var d = ring.len * (1 - Math.pow(1 - w, 3));
        // Once round, the new orbit tightens onto the field and fades into it
        if (f > 0) {
          var s = 1 - Math.pow(1 - Math.min(1, f / FADE), 3);
          ring = outline(grown(PAD * (1 - s)), rad + PAD * (1 - s));
          d = ring.len;
        }
        // The new orbit, drawn as the planet goes round
        ctx.strokeStyle = "rgba(" + GOLD + "," + (f > 0 ? Math.max(0, 1 - f / FADE) : 1).toFixed(3) + ")";
        ctx.lineWidth = 2;
        ctx.lineJoin = ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ring.pts[0][0], ring.pts[0][1]);
        for (var j = 1; j < ring.pts.length && ring.run[j] <= d; j++) ctx.lineTo(ring.pts[j][0], ring.pts[j][1]);
        var at = along(ring, d);
        ctx.lineTo(at[0], at[1]);
        ctx.stroke();
        // Then into the field, which takes the focus
        var rr = r0 * 0.75 * (f > 0 ? Math.max(0, 1 - f / (FADE * 0.6)) : 1);
        sphere(ctx, at[0], at[1], rr, color, 1);
        if (f > 0 && !focused) {
          focused = true;
          if (to.focus) to.focus.focus({ preventScroll: true });
        }
        if (f >= FADE) { stop(false); return; }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    return true;
  }

  // The planet comes back to its ring when the visitor returns to the cosmos
  window.addEventListener("scroll", function () {
    if (window.scrollY > 40 || flight) return;
    orbits.forEach(function (o) {
      if (!o.btn.classList.contains("is-launched")) return;
      o.btn.classList.remove("is-launched");
      o.th = 0.3 * Math.PI;
      o.lap++;
      o.planet.style.color = PLANETS[o.lap % PLANETS.length];
      place(o);
    });
  }, { passive: true });

  // Ahead of main.js's own handlers: only from the cosmos at rest, and only
  // where the waitlist is the page's own (not the orbit view, not mid-load)
  document.addEventListener("click", function (e) {
    if (still || flight || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var btn = e.target.closest && e.target.closest(".cta-orbit");
    if (!btn || !btn.offsetParent) return;
    var b = document.body;
    if (!b.classList.contains("cosmos-only") || b.classList.contains("mode-2d") || b.classList.contains("footer-open")) return;
    var o = orbits.filter(function (x) { return x.btn === btn; })[0];
    if (!o || !o.w) return;
    if (launch(o)) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // ── Wiring ─────────────────────────────────────────────────────────────
  function init() {
    document.querySelectorAll(".hero-cta, .hint-join").forEach(orbit);
    run();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
