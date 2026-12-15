// The home page's screenshot viewer: a click on a screenshot opens it large,
// with the arrows (on screen and on the keyboard) and swipes for the others.

const grid = document.querySelector<HTMLElement>("[data-gallery]");
const dialog = document.querySelector<HTMLDialogElement>("dialog[data-viewer]");

if (grid && dialog) {
  const dir = grid.dataset["gallery"] ?? "";
  const buttons = Array.from(grid.querySelectorAll<HTMLButtonElement>("button[data-shot]"));
  const frame = dialog.querySelector<HTMLElement>("[data-viewer-frame]");
  const caption = dialog.querySelector<HTMLElement>("[data-viewer-caption]");
  const count = dialog.querySelector<HTMLElement>("[data-viewer-count]");
  let index = 0;

  const show = (i: number) => {
    index = (i + buttons.length) % buttons.length;
    const button = buttons[index];
    if (!button || !frame) return;
    const name = button.dataset["shot"] ?? "";
    const text = button.dataset["caption"] ?? "";
    const img = document.createElement("img");
    img.src = `${dir}/${name}-1920.webp`;
    img.srcset = `${dir}/${name}-960.webp 960w, ${dir}/${name}-1280.webp 1280w, ${dir}/${name}-1920.webp 1920w`;
    img.sizes = "100vw";
    img.alt = text;
    img.width = 1920;
    img.height = 1080;
    img.decoding = "async";
    img.className = "block h-auto w-full";
    frame.replaceChildren(img);
    if (caption) caption.textContent = text;
    if (count) count.textContent = `${index + 1} / ${buttons.length}`;
    dialog.setAttribute("aria-label", text);
  };

  buttons.forEach((button, i) =>
    button.addEventListener("click", () => {
      show(i);
      dialog.showModal();
    }),
  );

  dialog.querySelector("[data-viewer-close]")?.addEventListener("click", () => dialog.close());
  for (const step of dialog.querySelectorAll<HTMLButtonElement>("[data-viewer-step]")) {
    step.addEventListener("click", () => show(index + Number(step.dataset["viewerStep"] ?? 0)));
  }

  // A click outside the picture closes it.
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || (e.target instanceof HTMLElement && e.target.hasAttribute("data-viewer-backdrop"))) dialog.close();
  });

  document.addEventListener("keydown", (e) => {
    if (!dialog.open) return;
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "ArrowLeft") show(index - 1);
  });

  // Swipes on a touch screen.
  let startX: number | null = null;
  dialog.addEventListener("pointerdown", (e) => {
    startX = e.pointerType === "mouse" ? null : e.clientX;
  });
  dialog.addEventListener("pointerup", (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    startX = null;
  });
}
