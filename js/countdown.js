(() => {
  /**
   * Calls onTick(secondsLeft) on every whole second and onDone(wasLate) once at zero.
   * Time is always re-read from the clock, so throttled tabs and sleeping laptops can't drift.
   */
  class Countdown {
    constructor({ target, onTick, onDone }) {
      Object.assign(this, { target, onTick, onDone });
      this.timer = 0;
      this.done = false;
      this.tick = this.tick.bind(this);
    }

    start() {
      document.addEventListener("visibilitychange", this.tick);
      this.tick(true);
    }

    tick(isFirst) {
      if (this.done) return;
      clearTimeout(this.timer);
      const remaining = this.target - Date.now();

      if (remaining <= 0) {
        this.done = true;
        document.removeEventListener("visibilitychange", this.tick);
        this.onDone(isFirst === true);
        return;
      }
      this.onTick(Math.ceil(remaining / 1000));
      this.timer = setTimeout(this.tick, remaining % 1000 || 1000);
    }

    static split(totalSeconds) {
      return {
        days: Math.floor(totalSeconds / 86400),
        hours: Math.floor(totalSeconds / 3600) % 24,
        minutes: Math.floor(totalSeconds / 60) % 60,
        seconds: totalSeconds % 60,
      };
    }
  }

  /** Renders the four units, touching and animating only the digits that changed. */
  class ClockView {
    constructor(root) {
      this.units = [...root.querySelectorAll("[data-unit]")].map((el) => ({
        name: el.dataset.unit,
        digits: el.querySelector(".digits"),
      }));
    }

    render(totalSeconds) {
      const parts = Countdown.split(totalSeconds);
      for (const { name, digits } of this.units) {
        const text = String(parts[name]).padStart(2, "0");
        while (digits.children.length < text.length) {
          digits.append(Object.assign(document.createElement("span"), { className: "digit" }));
        }
        while (digits.children.length > text.length) digits.firstChild.remove();
        [...text].forEach((char, i) => this.setDigit(digits.children[i], char));
      }
    }

    setDigit(el, char) {
      if (el.textContent === char) return;
      el.textContent = char;
      if (NYE.config.reducedMotion) return;
      el.animate(
        [{ opacity: 0.15, transform: "translateY(-.1em)" }, { opacity: 1, transform: "none" }],
        { duration: 380, easing: "cubic-bezier(.2,.8,.2,1)" }
      );
    }
  }

  NYE.Countdown = Countdown;
  NYE.ClockView = ClockView;
})();
