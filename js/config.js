/* Everything you are likely to want to change lives here. */
window.NYE = {};

(() => {
  // Months are zero-based: this is January 1, 2027, 00:00:00 in the visitor's own time zone.
  const midnight = new Date(2027, 0, 1, 0, 0, 0).getTime();

  // Rehearsal: index.html?preview=15 starts 15 seconds before midnight,
  // index.html?preview=celebration opens the celebration straight away.
  const preview = new URLSearchParams(location.search).get("preview");
  const seconds = Number.parseFloat(preview);
  const target =
    preview === "celebration" ? Date.now() :
    Number.isFinite(seconds) ? Date.now() + seconds * 1000 :
    midnight;

  NYE.config = {
    target,
    finalSeconds: 10,         // when the giant last-seconds numerals take over
    overtureMs: 3200,         // how long the "2027" firework has the sky to itself
    yearText: "2027",
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
    maxPixelRatio: 1.5,
  };
})();
