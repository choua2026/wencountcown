(() => {
  const { config, Countdown, ClockView, Sky, City, Fireworks, Confetti, Music } = NYE;
  const $ = (id) => document.getElementById(id);

  const sky = new Sky($("stars"));
  const city = new City($("city"), $("reflection"));
  const fireworks = new Fireworks($("fireworks"), {
    groundY: () => city.horizon,
    onBurst: (...burst) => sky.flash(...burst),
  });
  const confetti = new Confetti($("confetti"));
  const music = new Music();
  const clock = new ClockView($("clock"));

  // Modes: countdown -> final (last seconds) -> overture ("2027" firework) -> celebration
  const setMode = (mode) => { document.documentElement.dataset.mode = mode; };

  const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });
  const timeFormat = new Intl.DateTimeFormat("en-US", { timeStyle: "medium" });

  /** Today's date and time, on both screens; re-runs itself at the start of every second. */
  function showNow() {
    const now = new Date();
    for (const el of document.querySelectorAll(".now-date")) el.textContent = dateFormat.format(now);
    for (const el of document.querySelectorAll(".now-time")) el.textContent = timeFormat.format(now);
    setTimeout(showNow, 1000 - now.getMilliseconds());
  }

  function showSecondsLeft(seconds) {
    clock.render(seconds);
    if (seconds > config.finalSeconds) {
      setMode("countdown");
      return;
    }
    setMode("final");
    $("final").textContent = seconds;
    if (!config.reducedMotion) {
      $("final").animate(
        [{ transform: "scale(1.25)", opacity: 0 }, { transform: "scale(1)", opacity: 1, offset: 0.25 }, { transform: "scale(.94)", opacity: 0.75 }],
        { duration: 1000, easing: "ease-out" }
      );
    }
  }

  function celebrate(arrivedLate) {
    document.title = "Happy New Year 2027!";
    music.setStyle("celebration");
    confetti.start();
    if (arrivedLate) {
      showGreeting();
      return;
    }
    setMode("overture");
    fireworks.burstText(config.yearText);
    setTimeout(showGreeting, config.overtureMs);
  }

  function showGreeting() {
    setMode("celebration");
    fireworks.start();
    $("announcer").textContent = "Happy New Year 2027!";
  }

  function animate() {
    let last = performance.now();
    const frame = (now) => {
      // Clamped so returning to a background tab doesn't fast-forward the show.
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      sky.update(dt);
      fireworks.update(dt);
      confetti.update(dt);
      city.reflect(fireworks.canvas);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  $("music").addEventListener("click", async () => {
    const playing = await music.toggle();
    $("music").setAttribute("aria-pressed", String(playing));
    $("music-label").textContent = playing ? "Mute music" : "Play music";
  });

  addEventListener("pointerdown", (event) => {
    if (document.documentElement.dataset.mode !== "celebration" || event.target.closest("button")) return;
    fireworks.launch(event.clientX, Math.min(event.clientY, city.horizon - 80));
  });

  addEventListener("resize", () => {
    for (const layer of [sky, city, fireworks, confetti]) layer.resize();
  });

  // Only the "2027" firework uses this weight, so fetch it now rather than at midnight.
  document.fonts.load('600 1em "Josefin Sans"');
  showNow();
  new Countdown({ target: config.target, onTick: showSecondsLeft, onDone: celebrate }).start();
  animate();
})();
