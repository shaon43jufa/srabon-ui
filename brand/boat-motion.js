/* Synced from whoami/brand/logo/boat-motion.js by make_logo.py. Edit it there, not here. */
/* Studio Srabon · the paper boat in motion.
   Plain Web Animations API, no library. Works on any boat SVG from make_logo.py
   (it looks for .boat .hull .sail .hl .hc .hr .sl .sr .water .w1 .w2; missing parts are skipped).

   BoatMotion.play(svg, name)   -> Promise, name = fold | line | drop | drift | rain | float | hover
                                 loop (the endless loading animation)
   BoatMotion.hover(svg, el)    rock the boat when the pointer enters el (or el gets focus)
   BoatMotion.reset(svg)        stop everything and show the still mark
*/
(function (global) {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const E = {
    out: "cubic-bezier(0.16, 1, 0.3, 1)",      // house ease (srabon-ui --ease)
    inout: "cubic-bezier(0.65, 0, 0.35, 1)",   // --ease-inout
    pop: "cubic-bezier(0.34, 1.56, 0.64, 1)",  // --ease-pop
    in: "cubic-bezier(0.55, 0, 1, 0.45)",      // gravity
    sine: "cubic-bezier(0.37, 0, 0.63, 1)",    // water
  };
  const RAIN = "#7FA6C9";

  function parts(svg) {
    const q = (s) => svg.querySelector(s);
    return {
      boat: q(".boat"), sail: q(".sail"), water: q(".water"),
      hl: q(".hl"), hc: q(".hc"), hr: q(".hr"), sl: q(".sl"), sr: q(".sr"), w1: q(".w1"), w2: q(".w2"),
    };
  }
  const colour = (el) => el && el.getAttribute("fill");
  function origin(el, o) {
    if (el) { el.style.transformBox = "fill-box"; el.style.transformOrigin = o; }
  }
  function A(el, keyframes, opts) {
    return el ? el.animate(keyframes, Object.assign({ fill: "both" }, opts)) : null;
  }
  function make(tag, attrs, parent, before) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    n.classList.add("fx");
    parent.insertBefore(n, before || null);
    return n;
  }
  function waterY(p) {
    if (!p.w1) return 110;
    const b = p.w1.getBBox();
    return b.y + b.height / 2;
  }
  function reset(svg) {
    svg.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    svg.querySelectorAll(".fx").forEach((n) => n.remove());
  }
  const settle = (list) => Promise.all(list.filter(Boolean).map((a) => a.finished.catch(() => {})));
  function seeded(seed) { // same "random" rain on every replay
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  }

  /* An endless keyframe track for one property of one element.
     stops: [time ms, value, easing to the next stop]; composite "add" layers it on another track. */
  function trackFor(T) {
    return (el, prop, stops, composite) => {
      if (!el) return null;
      const kf = stops.map(([t, v, e]) => {
        const k = { offset: t / T, [prop]: v };
        if (e) k.easing = e;
        return k;
      });
      return el.animate(kf, { duration: T, iterations: Infinity, composite: composite || "replace" });
    };
  }

  const motions = {
    /* The paper folds itself: hull face up from the keel, the ends fold in, the peak rises,
       the lit face turns over like a page. */
    fold(svg) {
      const p = parts(svg), L = [];
      const lit = colour(p.sr), paper = colour(p.sl);
      origin(p.hc, "50% 100%");
      L.push(A(p.hc, [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 560, easing: E.out }));
      origin(p.hl, "100% 0%");
      origin(p.hr, "0% 0%");
      for (const h of [p.hl, p.hr])
        L.push(A(h, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 520, delay: 300, easing: E.pop }));
      origin(p.sl, "100% 100%");
      L.push(A(p.sl, [{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 560, delay: 620, easing: E.pop }));
      origin(p.sr, "0% 100%");
      L.push(A(p.sr, [
        { transform: "scaleX(-1)", fill: paper, opacity: 0 },
        { opacity: 1, offset: 0.08 },
        { fill: paper, offset: 0.5 },
        { fill: lit, offset: 0.52 },
        { transform: "scaleX(1)", fill: lit, opacity: 1 },
      ], { duration: 720, delay: 900, easing: E.inout }));
      // the two dashes grow out from the centre line, mirrored
      origin(p.w1, "100% 50%");
      origin(p.w2, "0% 50%");
      for (const w of [p.w1, p.w2])
        L.push(A(w, [{ transform: "scaleX(0)", opacity: 0 }, { transform: "scaleX(1)", opacity: 1 }],
          { duration: 620, delay: 1250, easing: E.out }));
      return settle(L);
    },

    /* The loading loop: unfold, fold, turn. No water; the base paper never leaves.
       0.12-0.64  the two side papers open out to the left and right
       0.64-1.16  the top-left paper unfolds upward
       1.10-1.80  the top-right paper turns over, showing its marigold face
       hold to 2.30
       2.30-2.70  both top papers fold down onto the base, together
       2.70-3.10  both side papers fold in onto the base
       3.15-3.85  the base paper turns a full circle, then it all starts again */
    loop(svg) {
      const p = parts(svg), T = 4000, track = trackFor(T);
      const lit = colour(p.sr), paper = colour(p.sl);
      const sY = (v) => `scaleY(${v})`, sX = (v) => `scaleX(${v})`, sc = (x, y) => `scale(${x}, ${y})`;
      // no water, and the boat drops 7 units so the paper sits in the middle of the frame
      for (const w of [p.w1, p.w2]) track(w, "opacity", [[0, 0], [T, 0]]);
      track(p.boat, "transform", [[0, "translateY(7px)"], [T, "translateY(7px)"]]);
      // the side papers: open out, later fold back in
      origin(p.hl, "100% 0%");
      origin(p.hr, "0% 0%");
      for (const h of [p.hl, p.hr])
        track(h, "transform", [[0, sX(0)], [120, sX(0), E.pop], [640, sX(1)], [2700, sX(1), E.in], [3100, sX(0)], [T, sX(0)]]);
      // top-left paper: unfolds upward, later folds down onto the base
      origin(p.sl, "100% 100%");
      track(p.sl, "transform", [[0, sY(0)], [640, sY(0), E.pop], [1160, sY(1)], [2300, sY(1), E.in], [2700, sY(0)], [T, sY(0)]]);
      // top-right paper: turns over like a page, later folds down onto the base with the top-left
      origin(p.sr, "0% 100%");
      track(p.sr, "transform", [
        [0, sc(-1, 1)], [1100, sc(-1, 1), E.inout], [1800, sc(1, 1)], [2300, sc(1, 1), E.in], [2700, sc(1, 0)],
        [2710, sc(1, 0), "linear"], [2720, sc(-1, 1)], [T, sc(-1, 1)],
      ]);
      track(p.sr, "opacity", [[0, 0], [1100, 0, "linear"], [1160, 1], [2695, 1, "linear"], [2700, 0], [T, 0]]);
      track(p.sr, "fill", [[0, paper], [1440, paper, "linear"], [1460, lit], [2700, lit, "linear"], [2710, paper], [T, paper]]);
      // the base paper: always there; turns a full circle once everything is folded away
      origin(p.hc, "50% 50%");
      track(p.hc, "transform", [[0, "rotate(0deg)"], [3150, "rotate(0deg)", E.inout], [3850, "rotate(360deg)"], [T, "rotate(360deg)"]]);
      return Promise.resolve();
    },

    /* Line-art signature: one line draws each fold, the paper fills in behind it, the line lifts. */
    line(svg) {
      const p = parts(svg), L = [];
      const ink = colour(p.hc);
      [p.hl, p.hc, p.hr, p.sl, p.sr].filter(Boolean).forEach((face, i) => {
        const o = make("path", {
          d: face.getAttribute("d"), fill: "none", stroke: ink, "stroke-width": "1.1",
          "stroke-linejoin": "round", pathLength: "1", "stroke-dasharray": "1",
        }, face.parentNode, face.nextSibling);
        L.push(A(o, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, delay: i * 150, easing: E.inout }));
        L.push(A(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 1750, easing: "linear" }));
        L.push(A(face, [{ opacity: 0 }, { opacity: 1 }], { duration: 520, delay: 950 + i * 110, easing: E.out }));
      });
      [p.w1, p.w2].forEach((w, i) => {
        if (!w) return;
        w.setAttribute("pathLength", "1");
        L.push(A(w, [{ strokeDasharray: "1", strokeDashoffset: 1 }, { strokeDasharray: "1", strokeDashoffset: 0 }],
          { duration: 700, delay: 1450 + i * 120, easing: E.out }));
      });
      return settle(L);
    },

    /* The site loader: a marigold drop falls, the puddle ripples, the boat rises out of it. */
    drop(svg) {
      const p = parts(svg), L = [];
      const ink = colour(p.hc), lit = colour(p.sr), wy = waterY(p);
      const d = make("path", { d: "M0 -9.45L3.96 -2.14A4.5 4.5 0 1 1 -3.96 -2.14Z", fill: lit }, svg);
      L.push(A(d, [{ transform: "translate(60px, -16px)" }, { transform: `translate(60px, ${wy - 4.5}px)` }],
        { duration: 640, easing: E.in }));
      L.push(A(d, [{ opacity: 1 }, { opacity: 0 }], { duration: 60, delay: 640 }));
      [0, 170].forEach((lag) => {
        const r = make("ellipse", { cx: 60, cy: wy, rx: 1, ry: 0.3, fill: "none", stroke: ink, "stroke-width": "1.1", opacity: 0 },
          svg, p.water || p.boat);
        L.push(A(r, [{ rx: "1px", ry: "0.3px", opacity: 0 }, { opacity: 0.9, offset: 0.04 }, { rx: "58px", ry: "8px", opacity: 0 }],
          { duration: 1150, delay: 640 + lag, easing: E.out }));
      });
      origin(p.boat, "50% 100%");
      L.push(A(p.boat, [
        { transform: "translateY(14px) scale(0.35)", opacity: 0 },
        { transform: "translateY(-4px) scale(1.04)", opacity: 1, offset: 0.6 },
        { transform: "translateY(0) scale(1)", opacity: 1 },
      ], { duration: 900, delay: 720, easing: E.out }));
      [p.w1, p.w2].forEach((w, i) => {
        origin(w, "50% 50%");
        L.push(A(w, [{ transform: "scaleX(0)", opacity: 0 }, { transform: "scaleX(1)", opacity: 1 }],
          { duration: 700, delay: 820 + i * 90, easing: E.out }));
      });
      return settle(L);
    },

    /* Sails in from the left and rocks to a stop; the water slides under it the other way. */
    drift(svg) {
      const p = parts(svg), L = [];
      origin(p.boat, "50% 100%");
      L.push(A(p.boat, [
        { transform: "translateX(-112px) rotate(-7deg)", opacity: 0, easing: E.sine },
        { opacity: 1, offset: 0.1 },
        { transform: "translateX(9px) rotate(5deg)", offset: 0.55, easing: E.sine },
        { transform: "translateX(-3px) rotate(-2.5deg)", offset: 0.78, easing: E.sine },
        { transform: "translateX(1px) rotate(1deg)", offset: 0.9, easing: E.sine },
        { transform: "translateX(0) rotate(0deg)", opacity: 1 },
      ], { duration: 2400 }));
      [p.w1, p.w2].forEach((w, i) => L.push(A(w, [
        { transform: "translateX(56px)", opacity: 0 },
        { opacity: 1, offset: 0.3 },
        { transform: "translateX(0)", opacity: 1 },
      ], { duration: 1900, delay: 250 + i * 160, easing: E.out })));
      return settle(L);
    },

    /* The home page story in one mark: rain on an unlit boat, the rain stops, the light comes. */
    rain(svg) {
      const p = parts(svg), L = [];
      const lit = colour(p.sr), unlit = colour(p.hl) || colour(p.sl);
      const T = 3200, wy = waterY(p), rnd = seeded(7);
      for (let i = 0; i < 20; i++) {
        const x = rnd() * 150 - 5, len = 8 + rnd() * 9, dur = 520 + rnd() * 240;
        const s = make("path", { d: `M0 0L${(-len * 0.22).toFixed(2)} ${len.toFixed(2)}`, stroke: RAIN,
          "stroke-width": "0.9", "stroke-linecap": "round", opacity: "0.85" }, svg, svg.firstChild);
        L.push(A(s, [{ transform: `translate(${x}px, -24px)` }, { transform: `translate(${x - 32}px, 126px)` }],
          { duration: dur, delay: rnd() * 320, iterations: Math.floor(2050 / dur), easing: "linear" }));
      }
      [28, 74, 92, 46].forEach((x, i) => {
        const r = make("ellipse", { cx: x, cy: wy, rx: 0.5, ry: 0.2, fill: "none", stroke: RAIN, "stroke-width": "0.7" },
          svg, p.boat);
        L.push(A(r, [{ rx: "0.5px", ry: "0.2px", opacity: 0.9 }, { rx: "8px", ry: "1.8px", opacity: 0 }],
          { duration: 640, delay: 180 + i * 230, iterations: 3, easing: E.out }));
      });
      origin(p.boat, "50% 100%");
      L.push(A(p.boat, [
        { transform: "rotate(0deg)" }, { transform: "rotate(-3deg)", offset: 0.14 },
        { transform: "rotate(2.5deg)", offset: 0.32 }, { transform: "rotate(-2deg)", offset: 0.48 },
        { transform: "rotate(1deg)", offset: 0.6 }, { transform: "rotate(0deg)", offset: 0.7 },
        { transform: "rotate(0deg)" },
      ], { duration: T, easing: E.sine }));
      L.push(A(p.sr, [{ fill: unlit }, { fill: unlit, offset: 0.68 }, { fill: lit, offset: 0.86 }, { fill: lit }],
        { duration: T, easing: "linear" }));
      origin(p.sail, "50% 100%");
      L.push(A(p.sail, [{ transform: "scale(1)" }, { transform: "scale(1)", offset: 0.7 },
        { transform: "scale(1.06)", offset: 0.8 }, { transform: "scale(1)" }], { duration: T, easing: E.out }));
      return settle(L);
    },

    /* Idle: a slow rock on the water, forever. */
    float(svg) {
      const p = parts(svg);
      const o = { duration: 1900, iterations: Infinity, direction: "alternate", easing: E.sine };
      origin(p.boat, "50% 100%");
      A(p.boat, [{ transform: "translateY(0) rotate(-2deg)" }, { transform: "translateY(-1.8px) rotate(2deg)" }], o);
      A(p.w1, [{ transform: "translateX(-2.5px)" }, { transform: "translateX(2.5px)" }], o);
      A(p.w2, [{ transform: "translateX(2px)" }, { transform: "translateX(-2px)" }], o);
      return Promise.resolve();
    },

    /* Hover: the boat dips and rights itself; the lit face flashes. */
    hover(svg) {
      const p = parts(svg), lit = colour(p.sr);
      (svg._hover || []).forEach((a) => a && a.cancel());
      origin(p.boat, "50% 90%");
      svg._hover = [
        A(p.boat, [
          { transform: "rotate(0deg)" }, { transform: "rotate(-10deg) translateY(1px)", offset: 0.22 },
          { transform: "rotate(6deg)", offset: 0.5 }, { transform: "rotate(-2.5deg)", offset: 0.74 },
          { transform: "rotate(0deg)" },
        ], { duration: 900, easing: E.sine, fill: "none" }),
        A(p.sr, [{ fill: lit }, { fill: "#FFC08A", offset: 0.25 }, { fill: lit }], { duration: 700, fill: "none" }),
      ];
      return settle(svg._hover);
    },
  };

  function play(svg, name) {
    if (name !== "hover") reset(svg);
    return motions[name](svg);
  }
  function hover(svg, trigger) {
    const go = () => motions.hover(svg);
    (trigger || svg).addEventListener("pointerenter", go);
    (trigger || svg).addEventListener("focus", go);
  }

  global.BoatMotion = { play, hover, reset, names: Object.keys(motions) };
})(window);

export const BoatMotion = window.BoatMotion;
export default BoatMotion;
