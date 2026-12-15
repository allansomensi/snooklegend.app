// The header's behaviour: darker once the page scrolls, the phone menu, the
// language menu, and remembering the language a visitor picks (the boot
// script in src/lib/boot.ts reads it on the English home page).

const header = document.querySelector<HTMLElement>("[data-header]");

if (header) {
  const menuButton = header.querySelector<HTMLButtonElement>("[data-menu-toggle]");
  const mobileNav = header.querySelector<HTMLElement>("#mobile-nav");
  const langMenu = header.querySelector<HTMLElement>("[data-lang-menu]");
  const langButton = header.querySelector<HTMLButtonElement>("[data-lang-toggle]");
  let menuOpen = false;

  const paint = () => {
    header.dataset["state"] = menuOpen ? "open" : window.scrollY > 12 ? "scrolled" : "top";
  };

  const setMenu = (open: boolean) => {
    menuOpen = open;
    menuButton?.setAttribute("aria-expanded", String(open));
    const label = open ? menuButton?.dataset["labelClose"] : menuButton?.dataset["labelOpen"];
    if (label) menuButton?.setAttribute("aria-label", label);
    if (mobileNav) mobileNav.inert = !open;
    // The open menu covers the page: it doesn't scroll behind it.
    document.body.style.overflow = open ? "hidden" : "";
    paint();
  };

  const setLang = (open: boolean) => {
    if (!langMenu || !langButton) return;
    langMenu.toggleAttribute("data-open", open);
    langButton.setAttribute("aria-expanded", String(open));
  };

  paint();
  window.addEventListener("scroll", paint, { passive: true });

  menuButton?.addEventListener("click", () => setMenu(!menuOpen));
  // A link in the phone menu closes it (on the home page the browser only scrolls).
  mobileNav?.addEventListener("click", (e) => {
    if (e.target instanceof Element && e.target.closest("a")) setMenu(false);
  });

  langButton?.addEventListener("click", () => setLang(!langMenu?.hasAttribute("data-open")));
  document.addEventListener("pointerdown", (e) => {
    if (langMenu?.hasAttribute("data-open") && e.target instanceof Node && !langMenu.contains(e.target)) setLang(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (langMenu?.hasAttribute("data-open")) {
      setLang(false);
      langButton?.focus();
    }
    if (menuOpen) {
      setMenu(false);
      menuButton?.focus();
    }
  });
}

// A language picked in the header's menu or in the footer is remembered, and
// on the home page the same section is kept.
document.addEventListener("click", (e) => {
  const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[data-lang]") : null;
  if (!link) return;
  try {
    localStorage.setItem("sl-lang", link.dataset["lang"] ?? "en");
  } catch {
    // Private mode: the choice just isn't remembered.
  }
  if (link.hasAttribute("data-keep-hash") && window.location.hash) {
    e.preventDefault();
    window.location.href = (link.href.split("#")[0] ?? link.href) + window.location.hash;
  }
});
