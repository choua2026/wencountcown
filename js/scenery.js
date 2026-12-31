(() => {
  const { TAU, random, fitCanvas, glow, seededRandom } = NYE.utils;

  /** Twinkling stars, shooting stars, drifting golden lights and the light cast by fireworks. */
  class Sky {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.time = 0;
      this.flashes = [];
      this.meteor = null;
      this.nextMeteor = 4;
      this.resize();
    }

    resize() {
      Object.assign(this, fitCanvas(this.canvas));
      const area = this.width * this.height;
      const starCount = Math.min(320, Math.round(area / 4200));
      this.stars = Array.from({ length: starCount }, () => ({
        x: random(0, this.width),
        y: this.height * 0.85 * Math.random() ** 1.3,
        size: 0.5 + Math.random() ** 3 * 1.7,
        speed: random(0.6, 2.4),
        phase: random(0, TAU),
      }));
      const lightCount = Math.min(34, Math.max(14, Math.round(area / 36000)));
      this.lights = Array.from({ length: lightCount }, () => this.createLight(random(0, this.height)));
    }

    createLight(y = this.height * 0.95) {
      const depth = Math.random() ** 2;
      return {
        x: random(0, this.width), y, depth,
        size: 5 + depth * 26,
        rise: 6 + depth * 16,
        sway: random(6, 22),
        phase: random(0, TAU),
        color: Math.random() < 0.72 ? "255,186,92" : Math.random() < 0.5 ? "196,130,255" : "110,170,255",
      };
    }

    flash(x, y, color, strength = 1) {
      if (!NYE.config.reducedMotion) this.flashes.push({ x, y, color, strength, life: 1 });
    }

    update(dt) {
      const { ctx, width, height } = this;
      const still = NYE.config.reducedMotion;
      if (!still) this.time += dt;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";

      for (const flash of this.flashes) {
        const radius = Math.max(width, height) * 0.42;
        ctx.globalAlpha = 0.2 * flash.strength * flash.life ** 2;
        ctx.drawImage(glow(flash.color), flash.x - radius, flash.y - radius, radius * 2, radius * 2);
        flash.life -= dt / 0.9;
      }
      this.flashes = this.flashes.filter((flash) => flash.life > 0);

      ctx.fillStyle = "#eef0ff";
      for (const star of this.stars) {
        ctx.globalAlpha = 0.55 + 0.4 * Math.sin(this.time * star.speed + star.phase);
        ctx.fillRect(star.x, star.y, star.size, star.size);
        if (star.size > 1.6) ctx.drawImage(glow("190,200,255"), star.x - 7, star.y - 7, 15, 15);
      }

      for (let i = 0; i < this.lights.length; i++) {
        const light = this.lights[i];
        if (!still) light.y -= light.rise * dt;
        if (light.y < -40) this.lights[i] = this.createLight();
        const x = light.x + Math.sin(this.time * 0.4 + light.phase) * light.sway;
        ctx.globalAlpha = 0.3 + light.depth * 0.3 + 0.12 * Math.sin(this.time * 1.7 + light.phase);
        ctx.drawImage(glow(light.color), x - light.size, light.y - light.size, light.size * 2, light.size * 2);
      }

      if (!still) this.updateMeteor(dt);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    updateMeteor(dt) {
      if (!this.meteor) {
        this.nextMeteor -= dt;
        if (this.nextMeteor <= 0) {
          this.meteor = { x: random(0.2, 1) * this.width, y: random(0.02, 0.25) * this.height, life: 1 };
          this.nextMeteor = random(6, 14);
        }
        return;
      }
      const { ctx, meteor } = this;
      meteor.x -= 620 * dt;
      meteor.y += 230 * dt;
      meteor.life -= dt / 0.9;
      if (meteor.life <= 0) { this.meteor = null; return; }
      const trail = ctx.createLinearGradient(meteor.x, meteor.y, meteor.x + 150, meteor.y - 56);
      trail.addColorStop(0, "#fff");
      trail.addColorStop(1, "rgba(150,170,255,0)");
      ctx.globalAlpha = Math.sin(meteor.life * Math.PI);
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(meteor.x, meteor.y);
      ctx.lineTo(meteor.x + 150, meteor.y - 56);
      ctx.stroke();
    }
  }

  /** The skyline and its water. Static, so it is only painted when the window changes size. */
  class City {
    constructor(canvas, reflection) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.reflection = reflection;
      this.reflectionCtx = reflection.getContext("2d");
      this.resize();
    }

    resize() {
      Object.assign(this, fitCanvas(this.canvas));
      // A quarter-resolution mirror is cheap, and scaling it up gives the soft look of water.
      const mirror = fitCanvas(this.reflection, 0.25);
      this.horizon = this.height - mirror.height;
      this.paint();
    }

    paint() {
      const { ctx, width, height, horizon } = this;
      const rand = seededRandom(2027);
      const scale = Math.min(1, Math.max(0.55, height / 900));
      ctx.clearRect(0, 0, width, height);
      this.paintBuildings(rand, { scale, maxHeight: height * 0.17, fill: ["#2a1650", "#3d1f5c"], lit: 0.16, dim: 0.4 });
      this.paintBuildings(rand, { scale, maxHeight: height * 0.11, fill: ["#0b0824", "#130b30"], lit: 0.34, dim: 0.95 });

      const water = ctx.createLinearGradient(0, horizon, 0, height);
      water.addColorStop(0, "#2b1546");
      water.addColorStop(0.35, "#120b30");
      water.addColorStop(1, "#070618");
      ctx.fillStyle = water;
      ctx.fillRect(0, horizon, width, height - horizon);

      // City lights smeared down the water, then dark ripples across it.
      for (let i = 0; i < width / 9; i++) {
        const x = rand() * width;
        const length = (0.2 + rand() * 0.6) * (height - horizon);
        const streak = ctx.createLinearGradient(0, horizon, 0, horizon + length);
        streak.addColorStop(0, rand() < 0.75 ? "rgba(255,184,96,.42)" : "rgba(180,120,255,.42)");
        streak.addColorStop(1, "rgba(255,184,96,0)");
        ctx.fillStyle = streak;
        ctx.fillRect(x, horizon, 1 + rand() * 3, length);
      }
      ctx.fillStyle = "rgba(7,6,24,.42)";
      for (let y = horizon + 3; y < height; y += 3 + (y - horizon) * 0.05) {
        for (let x = -rand() * 80; x < width; x += 30 + rand() * 120) ctx.fillRect(x, y, 20 + rand() * 90, 1.4);
      }
      ctx.fillStyle = "rgba(255,205,140,.55)";
      ctx.fillRect(0, horizon - 1, width, 1.2);
    }

    paintBuildings(rand, { scale, maxHeight, fill, lit, dim }) {
      const { ctx, width, horizon } = this;
      let x = -10;
      while (x < width) {
        const w = (24 + rand() * 46) * scale;
        // Taller towards two downtown clusters, lower in between.
        const at = x / width;
        const cluster = Math.exp(-(((at - 0.2) / 0.13) ** 2)) + Math.exp(-(((at - 0.8) / 0.15) ** 2));
        const h = maxHeight * (0.22 + 0.2 * rand() + 0.58 * cluster * (0.55 + 0.45 * rand()));
        const top = horizon - h;

        const wall = ctx.createLinearGradient(0, top, 0, horizon);
        wall.addColorStop(0, fill[0]);
        wall.addColorStop(1, fill[1]);
        ctx.fillStyle = wall;
        ctx.fillRect(x, top, w + 1, h);
        const roof = rand();
        if (roof < 0.25) {
          ctx.fillRect(x + w * 0.2, top - 7 * scale, w * 0.6, 8 * scale);
          ctx.fillRect(x + w * 0.48, top - 28 * scale, 1.6, 24 * scale);
        } else if (roof < 0.4) {
          ctx.beginPath();
          ctx.moveTo(x, top + 1);
          ctx.lineTo(x + w / 2, top - w * 0.7);
          ctx.lineTo(x + w, top + 1);
          ctx.fill();
        } else if (roof < 0.5) {
          ctx.beginPath();
          ctx.arc(x + w / 2, top + 1, w * 0.36, Math.PI, 0);
          ctx.fill();
        }

        for (let wy = top + 6; wy < horizon - 5; wy += 6.5) {
          for (let wx = x + 4; wx < x + w - 4; wx += 6) {
            if (rand() > lit) continue;
            ctx.globalAlpha = dim * (0.45 + rand() * 0.55);
            ctx.fillStyle = rand() < 0.85 ? "#ffc873" : "#a9c8ff";
            ctx.fillRect(wx, wy, 2.2, 3);
          }
        }
        ctx.globalAlpha = 1;
        x += w + (rand() < 0.2 ? 5 * scale : 0);
      }
    }

    /** Mirrors the fireworks canvas in the water. */
    reflect(source) {
      const { reflectionCtx: ctx, reflection, height, horizon } = this;
      const w = reflection.width, h = reflection.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.setTransform(1, 0, 0, -1, 0, h);
      ctx.drawImage(source, 0, 0, source.width, source.height * (horizon / height), 0, 0, w, h);
    }
  }

  NYE.Sky = Sky;
  NYE.City = City;
})();
