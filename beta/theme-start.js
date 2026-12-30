// Pose le mode jour ou nuit avant le premier affichage, pour éviter un éclair clair la nuit.
// Même règle que src/theme.ts : le choix de la personne, sinon le réglage de l'appareil.
(() => {
  let theme = null;
  try {
    theme = window.localStorage.getItem("pmersion.theme");
  } catch {
    // Sans stockage, le réglage de l'appareil décide.
  }
  if (theme !== "day" && theme !== "night")
    theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day";
  document.documentElement.dataset.theme = theme;
})();
