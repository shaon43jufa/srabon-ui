/**
 * Monsoon rain on a 2D canvas.
 *   const rain = createRain(canvas, { intensity: 0.3, beat: 92 });
 *   rain.set(0.8)   // 0 = dry … 1 = downpour (eases toward it)
 *   rain.stop() / rain.start()
 * Thin cream streaks at three depths; on each beat a small gust of extra drops.
 * Pauses when the tab is hidden; draws nothing with prefers-reduced-motion.
 */
export function createRain(canvas, { intensity = 0.3, beat = 0, wind = 0.13, color = "237,230,216" } = {}) {
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w = 0, h = 0, dpr = 1, running = false, last = 0, raf = 0, beatClock = 0;
  let level = reduce ? 0 : intensity, target = level;
  const drops = [];

  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(y) {
    const z = Math.random();                       // 0 far … 1 near
    drops.push({
      x: Math.random() * (w + h * wind) - h * wind * 0.5,
      y: y ?? -40 - Math.random() * h * 0.2,
      z,
      len: 8 + z * 26,
      v: 700 + z * 1100 + Math.random() * 200,
      a: 0.05 + z * 0.26,
    });
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    level += (target - level) * Math.min(1, dt * 1.6);
    const capacity = Math.round(((w * h) / 5200) * level);
    let born = Math.max(0, capacity - drops.length);
    born = Math.min(born, Math.ceil(capacity * dt * 2.2) + 1);
    for (let i = 0; i < born; i++) spawn();
    if (beat && level > 0.02) {
      beatClock += dt;
      const period = 60 / beat;
      if (beatClock >= period) {
        beatClock -= period;
        for (let i = 0; i < capacity * 0.18; i++) spawn(-Math.random() * 120);
      }
    }
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = "round";
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.y += d.v * dt;
      d.x += d.v * wind * dt;
      if (d.y - d.len > h) { drops.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(${color},${d.a})`;
      ctx.lineWidth = 0.6 + d.z * 0.9;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.len * wind, d.y - d.len);
      ctx.stroke();
    }
  }

  function start() { if (running || reduce) return; running = true; last = 0; raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  start();
  return { set: (v) => (target = reduce ? 0 : Math.max(0, Math.min(1, v))), get: () => target, start, stop };
}
