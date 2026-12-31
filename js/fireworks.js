(() => {
  const { TAU, random, pick, fitCanvas, glow } = NYE.utils;

  const GOLD = "255,190,84";
  const COLORS = [
    GOLD, "255,92,122", "255,96,206", "184,104,255", "104,128,255",
    "70,190,255", "72,240,200", "140,255,120", "255,142,64", "255,240,214",
  ];

  /**
   * Shell recipes. `radius` is how far stars travel, `drag` how quickly they brake,
   * `sparks` how many glitter trails per second each star sheds.
   */
  const SHELLS = {
    peony:         { count: 130, radius: 215, drag: 2.0, gravity: 55, life: [1.3, 2.0], size: 2.0 },
    chrysanthemum: { count: 120, radius: 250, drag: 1.7, gravity: 48, life: [1.7, 2.4], size: 1.8, sparks: 5 },
    willow:        { count: 80,  radius: 225, drag: 1.5, gravity: 80, life: [2.6, 3.6], size: 1.7, sparks: 13, color: GOLD },
    palm:          { count: 18,  radius: 260, drag: 1.6, gravity: 90, life: [1.7, 2.3], size: 3.2, sparks: 34, color: GOLD },
    ring:          { count: 64,  radius: 205, drag: 2.0, gravity: 45, life: [1.4, 1.8], size: 2.3, shape: "ring" },
    crackle:       { count: 100, radius: 205, drag: 2.0, gravity: 50, life: [1.1, 1.7], size: 1.9, crackle: 0.45 },
  };
  const SHOW = ["peony", "peony", "chrysanthemum", "chrysanthemum", "willow", "palm", "ring", "crackle"];

  class Fireworks {
    constructor(canvas, { groundY, onBurst }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.groundY = groundY;
      this.onBurst = onBurst;
      this.rockets = [];
      this.stars = [];
      this.running = false;
      this.quality = 1;
      this.fadeTime = 0;
      this.nextLaunch = 0;
      this.nextVolley = 7;
      this.resize();
    }

    resize() {
      Object.assign(this, fitCanvas(this.canvas));
      this.scale = Math.min(1.35, Math.max(0.55, Math.min(this.width, this.height) / 820));
      this.maxStars = this.width < 700 ? 1500 : 3000;
    }

    start() {
      this.running = true;
      this.nextLaunch = 0;
    }

    /** Sends a rocket up from behind the skyline to burst at (x, y). */
    launch(x, y, type = pick(SHOW)) {
      const ground = this.groundY();
      const gravity = 430 * this.scale;
      const climb = Math.max(60, ground - y);
      const flight = Math.sqrt((2 * climb) / gravity);
      const startX = x + random(-0.08, 0.08) * this.width;
      this.rockets.push({
        x: startX, y: ground, px: startX, py: ground,
        vx: (x - startX) / flight, vy: -gravity * flight,
        gravity, fuse: flight * 0.94, type, sparkDebt: 0,
      });
    }

    burst(x, y, type) {
      const shell = SHELLS[type];
      const color = shell.color || pick(COLORS);
      const second = Math.random() < 0.45 ? pick(COLORS) : color;
      const density = this.quality * (this.width < 700 ? 0.65 : 1);
      const count = Math.max(12, Math.round(shell.count * density));
      const speed = shell.radius * this.scale * shell.drag * random(0.85, 1.15);
      const tilt = random(0, Math.PI), squash = random(0.3, 0.9);

      for (let i = 0; i < count; i++) {
        let dx, dy;
        const angle = shell.shape === "ring" || type === "palm" ? (i / count) * TAU : random(0, TAU);
        if (shell.shape === "ring") {
          const rx = Math.cos(angle), ry = Math.sin(angle) * squash;
          dx = rx * Math.cos(tilt) - ry * Math.sin(tilt);
          dy = rx * Math.sin(tilt) + ry * Math.cos(tilt);
        } else {
          // Points on a sphere seen from the front: that is what gives a real shell its depth.
          const z = random(-1, 1) * (type === "palm" ? 0.5 : 1);
          const r = Math.sqrt(1 - z * z);
          dx = Math.cos(angle) * r;
          dy = Math.sin(angle) * r;
        }
        const push = speed * random(0.92, 1.04);
        this.addStar({
          x, y, vx: dx * push, vy: dy * push, color: i % 3 ? color : second, size: shell.size,
          life: random(...shell.life), drag: shell.drag, gravity: shell.gravity,
          sparks: shell.sparks, crackle: Math.random() < (shell.crackle || 0),
        });
      }
      if (type === "peony" || shell.shape === "ring") this.addCore(x, y, count >> 2, speed * 0.4);
      this.onBurst(x, y, color, 1);
    }

    addCore(x, y, count, speed) {
      const color = pick(COLORS);
      for (let i = 0; i < count; i++) {
        const angle = random(0, TAU), push = speed * Math.sqrt(Math.random());
        this.addStar({ x, y, vx: Math.cos(angle) * push, vy: Math.sin(angle) * push, color, size: 1.8, life: random(0.9, 1.4), drag: 2, gravity: 45 });
      }
    }

    /** One enormous shell whose stars fly out and settle into the shape of `text`. */
    burstText(text) {
      const fontSize = 220;
      const probe = document.createElement("canvas");
      probe.width = fontSize * text.length * 0.75;
      probe.height = fontSize * 1.2;
      const ctx = probe.getContext("2d", { willReadFrequently: true });
      ctx.font = `600 ${fontSize}px "Josefin Sans", "Century Gothic", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, probe.width / 2, probe.height / 2);
      const { data } = ctx.getImageData(0, 0, probe.width, probe.height);

      const points = [];
      for (let y = 0; y < probe.height; y += 7) {
        for (let x = 0; x < probe.width; x += 7) {
          if (data[(y * probe.width + x) * 4 + 3] > 128) points.push([x / probe.width - 0.5, y / probe.width - probe.height / probe.width / 2]);
        }
      }
      const cx = this.width / 2, cy = this.groundY() * 0.45;
      const span = Math.min(this.width * 0.96, this.height * 1.25);
      const drag = 4.5;
      for (const [px, py] of points) {
        this.addStar({
          x: cx, y: cy, vx: px * span * drag, vy: py * span * drag, drag, gravity: 16,
          color: Math.random() < 0.75 ? GOLD : "255,240,214", size: 2.4, life: random(2.6, 3.8), sparks: 0.6,
        }, true);
      }
      this.onBurst(cx, cy, GOLD, 2.2);
    }

    addStar(options, force = false) {
      if (!force && this.stars.length >= this.maxStars) return;
      const star = { sparks: 0, crackle: false, age: 0, sparkDebt: Math.random(), ...options };
      star.px = star.x;
      star.py = star.y;
      star.gravity *= this.scale;
      star.size *= Math.max(0.8, this.scale);
      this.stars.push(star);
    }

    addSpark(x, y, color, life, spread) {
      this.addStar({
        x, y, vx: random(-spread, spread), vy: random(-spread, spread), color,
        size: random(0.7, 1.2), life: random(life * 0.4, life), drag: 2.5, gravity: 40, isSpark: true,
      });
    }

    direct(dt) {
      this.nextLaunch -= dt;
      this.nextVolley -= dt;
      const calm = NYE.config.reducedMotion;
      if (this.nextVolley <= 0 && !calm) {
        // A fan of matching shells across the whole sky.
        const type = pick(["willow", "peony", "chrysanthemum", "palm"]);
        const shots = this.width < 700 ? 3 : 5;
        for (let i = 0; i < shots; i++) {
          this.launch(this.width * (0.1 + (0.8 * i) / (shots - 1)), this.height * (0.16 + 0.12 * Math.abs(i - (shots - 1) / 2)), type);
        }
        this.nextVolley = random(8, 12);
        this.nextLaunch = 1.6;
      } else if (this.nextLaunch <= 0) {
        if (this.stars.length < this.maxStars * 0.75) {
          this.launch(random(0.07, 0.93) * this.width, random(0.08, 0.46) * this.height);
        }
        this.nextLaunch = calm ? random(2.5, 4) : random(0.3, 0.95);
      }
    }

    update(dt) {
      this.adaptQuality(dt);
      if (this.running) this.direct(dt);
      this.fade(dt);
      const { ctx } = this;
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      this.updateRockets(dt);
      this.updateStars(dt);
      ctx.globalAlpha = 1;
    }

    /** Thins out later shells if this device can't hold a smooth frame rate. */
    adaptQuality(dt) {
      if (this.stars.length < 200) return;
      const step = dt > 1 / 40 ? -0.25 : 0.04;
      this.quality = Math.min(1, Math.max(0.35, this.quality + step * dt));
    }

    /** Partly erasing the last frame leaves glowing trails while keeping the canvas see-through. */
    fade(dt) {
      this.fadeTime += dt;
      if (this.fadeTime < 1 / 65) return;
      const { ctx } = this;
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1 - Math.exp(-this.fadeTime * 9);
      ctx.fillRect(0, 0, this.width, this.height);
      this.fadeTime = 0;
    }

    updateRockets(dt) {
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const rocket = this.rockets[i];
        rocket.px = rocket.x;
        rocket.py = rocket.y;
        rocket.vy += rocket.gravity * dt;
        rocket.x += rocket.vx * dt;
        rocket.y += rocket.vy * dt;
        rocket.fuse -= dt;
        rocket.sparkDebt += 45 * dt;
        while (rocket.sparkDebt > 1) {
          rocket.sparkDebt--;
          this.addSpark(rocket.x, rocket.y, GOLD, 0.6, 14);
        }
        this.drawLight(rocket, "255,226,170", 2.2 * this.scale, 0.9);
        if (rocket.fuse <= 0) {
          this.rockets.splice(i, 1);
          this.burst(rocket.x, rocket.y, rocket.type);
        }
      }
    }

    updateStars(dt) {
      const { stars } = this;
      // Backwards, so finished stars can be swapped out and new sparks appended safely.
      for (let i = stars.length - 1; i >= 0; i--) {
        const star = stars[i];
        star.age += dt;
        if (star.age >= star.life) {
          stars[i] = stars[stars.length - 1];
          stars.pop();
          if (star.crackle) for (let n = 0; n < 5; n++) this.addSpark(star.x, star.y, "255,240,214", 0.45, 130);
          continue;
        }
        const brake = Math.exp(-star.drag * dt);
        star.vx *= brake;
        star.vy = star.vy * brake + star.gravity * dt;
        star.px = star.x;
        star.py = star.y;
        star.x += star.vx * dt;
        star.y += star.vy * dt;

        if (star.sparks) {
          star.sparkDebt += star.sparks * this.quality * dt;
          while (star.sparkDebt > 1) {
            star.sparkDebt--;
            this.addSpark(star.x, star.y, star.color, 0.8, 9);
          }
        }
        const left = 1 - star.age / star.life;
        const twinkle = left < 0.4 || star.isSpark ? random(0.45, 1) : 1;
        this.drawLight(star, star.color, star.size, Math.min(1, left * 1.9) * twinkle, star.isSpark);
      }
    }

    drawLight(light, color, size, alpha, small = false) {
      const { ctx } = this;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = `rgb(${color})`;
      ctx.lineWidth = size;
      ctx.beginPath();
      ctx.moveTo(light.px, light.py);
      ctx.lineTo(light.x + 0.01, light.y);
      ctx.stroke();
      if (small) return;
      const radius = size * 4.5;
      ctx.globalAlpha = alpha * 0.55;
      ctx.drawImage(glow(color), light.x - radius, light.y - radius, radius * 2, radius * 2);
    }
  }

  NYE.Fireworks = Fireworks;
})();
