/**
 * Shared motion: Lenis smooth scroll + GSAP ScrollTrigger, word reveals.
 *   import { initMotion, revealAll } from "srabon-ui/js/motion.js";
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export { gsap, ScrollTrigger };
export const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
export const coarse = typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches;

let lenis = null;
export function initMotion() {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });
  if (reduce || lenis) return { gsap, ScrollTrigger, lenis };
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.addEventListener("srabon:menu", (e) => (e.detail ? lenis.stop() : lenis.start()));
  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (target) { e.preventDefault(); lenis.scrollTo(target, { duration: 1.6 }); }
    }));
  return { gsap, ScrollTrigger, lenis };
}
export const getLenis = () => lenis;

/** Wrap every word of el in .w > span (keeps <em>, <br>, spans). Idempotent. */
export function splitWords(el) {
  if (el.dataset.split) return el.querySelectorAll(".w > span");
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const parts = child.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const w = document.createElement("span"); w.className = "w";
          const s = document.createElement("span"); s.textContent = p;
          w.appendChild(s); frag.appendChild(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && child.tagName !== "BR" && !child.classList.contains("w")) {
        walk(child);
      }
    });
  };
  walk(el);
  el.dataset.split = "1";
  return el.querySelectorAll(".w > span");
}

/** Rise words of an element (now or on scroll). */
export function revealWords(el, { trigger = el, delay = 0, stagger = 0.045, start = "top 85%", immediate = false } = {}) {
  const words = splitWords(el);
  if (reduce) return null;
  gsap.set(words, { yPercent: 115, rotate: 3 });
  const vars = { yPercent: 0, rotate: 0, duration: 1.2, ease: "expo.out", stagger, delay };
  return immediate ? gsap.to(words, vars) : gsap.to(words, { ...vars, scrollTrigger: { trigger, start, once: true } });
}

/** [data-reveal] → words rise; [data-fade] → fade up. */
export function revealAll(root = document) {
  root.querySelectorAll("[data-reveal]").forEach((el) => revealWords(el));
  if (reduce) return;
  root.querySelectorAll("[data-fade]").forEach((el) => {
    gsap.from(el, { opacity: 0, y: 28, duration: 1.2, ease: "expo.out", delay: +(el.dataset.fade || 0),
      scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });
}

/** Magnetic pull on [data-magnetic] (fine pointers only). */
export function magnetic(root = document) {
  if (reduce || coarse) return;
  root.querySelectorAll("[data-magnetic]").forEach((b) => {
    const s = +(b.dataset.magnetic || 0.3);
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * s, y: (e.clientY - r.top - r.height / 2) * s, duration: 0.5, ease: "expo.out" });
    });
    b.addEventListener("pointerleave", () => gsap.to(b, { x: 0, y: 0, duration: 0.9, ease: "elastic.out(1, 0.4)" }));
  });
}
