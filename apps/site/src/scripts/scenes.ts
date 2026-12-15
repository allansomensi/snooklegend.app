// The rules guide's animated tables: each plays only while on screen, and
// its buttons pause, play and replay it.

for (const figure of document.querySelectorAll<HTMLElement>("figure[data-scene]")) {
  const toggle = figure.querySelector<HTMLButtonElement>("[data-scene-toggle]");
  const replay = figure.querySelector<HTMLButtonElement>("[data-scene-replay]");
  let visible = false;
  let paused = false;

  const animations = () => figure.getAnimations?.({ subtree: true }) ?? [];

  const sync = () => {
    for (const a of animations()) {
      if (visible && !paused) a.play();
      else a.pause();
    }
    figure.toggleAttribute("data-paused", paused);
    const label = paused ? toggle?.dataset["labelPlay"] : toggle?.dataset["labelPause"];
    if (toggle && label) {
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
    }
  };

  toggle?.addEventListener("click", () => {
    paused = !paused;
    sync();
  });

  replay?.addEventListener("click", () => {
    for (const a of animations()) {
      a.currentTime = 0;
      a.play();
    }
    paused = false;
    sync();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible = e.isIntersecting;
        sync();
      },
      { threshold: 0.2 },
    ).observe(figure);
  } else {
    visible = true;
  }
  sync();
}
