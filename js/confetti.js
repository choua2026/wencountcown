(() => {
  const { TAU, random, pick, fitCanvas } = NYE.utils;
  // Each piece has a lit and a shaded side, so it glints as it tumbles.
  const FOILS = [["#ffe9a8", "#c98a24"], ["#ffd277", "#b06f14"], ["#fff6da", "#d9a441"], ["#f3b9ff", "#8a4bd0"], ["#a9d8ff", "#3c74d8"]];

  class Confetti {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.pieces = [];
      this.running = false;
      this.resize();
    }

    resize() {
      Object.assign(this, fitCanvas(this.canvas));
      this.steady = this.width < 700 ? 26 : 60;
    }

    start() {
      if (NYE.config.reducedMotion) return;
      this.running = true;
      for (let i = 0; i < this.steady * 3; i++) this.add(random(-1.1, 0) * this.height);
    }

    add(y) {
      this.pieces.push({
        x: random(0, this.width), y,
        w: random(5, 9), h: random(8, 15),
        fall: random(65, 150), sway: random(12, 40),
        phase: random(0, TAU), spin: random(2, 6), tilt: random(0, TAU),
        foil: Math.random() < 0.8 ? FOILS[Math.floor(random(0, 3))] : pick(FOILS),
      });
    }

    update(dt) {
      if (!this.running) return;
      const { ctx, height } = this;
      ctx.clearRect(0, 0, this.width, height);
      this.pieces = this.pieces.filter((piece) => piece.y < height + 20);
      while (this.pieces.length < this.steady) this.add(random(-0.6, -0.02) * height);

      for (const piece of this.pieces) {
        piece.y += piece.fall * dt;
        piece.phase += dt * piece.spin;
        piece.tilt += dt * 0.7;
        const flip = Math.cos(piece.phase);
        ctx.save();
        ctx.translate(piece.x + Math.sin(piece.phase * 0.35) * piece.sway, piece.y);
        ctx.rotate(piece.tilt);
        ctx.scale(1, flip);
        ctx.fillStyle = piece.foil[flip > 0 ? 0 : 1];
        ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        ctx.restore();
      }
    }
  }

  NYE.Confetti = Confetti;
})();
