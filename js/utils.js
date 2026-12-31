(() => {
  const TAU = Math.PI * 2;
  const random = (min, max) => min + Math.random() * (max - min);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  /** Sizes a canvas to its CSS box for the screen's pixel density; returns its CSS size. */
  function fitCanvas(canvas, ratio = Math.min(devicePixelRatio || 1, NYE.config.maxPixelRatio)) {
    const { clientWidth: width, clientHeight: height } = canvas;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    canvas.getContext("2d").setTransform(ratio, 0, 0, ratio, 0, 0);
    return { width, height };
  }

  /** Soft round light, rendered once per colour ("r,g,b") and reused as a sprite. */
  const glowCache = new Map();
  function glow(color) {
    let sprite = glowCache.get(color);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = 64;
      const ctx = sprite.getContext("2d");
      const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, "rgba(255,255,255,1)");
      gradient.addColorStop(0.12, `rgba(${color},.9)`);
      gradient.addColorStop(0.4, `rgba(${color},.22)`);
      gradient.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 64, 64);
      glowCache.set(color, sprite);
    }
    return sprite;
  }

  /** Small seeded generator, so the skyline keeps its shape when the window resizes. */
  function seededRandom(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  NYE.utils = { TAU, random, pick, fitCanvas, glow, seededRandom };
})();
