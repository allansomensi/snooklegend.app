// Fades sections in as they scroll into view (`[data-reveal]` in
// src/styles/global.css; only once scripts run, so nothing hides without them).

const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));

// (Tells the inline script, lib/boot.ts, that this one came.)
document.documentElement.dataset["reveal"] = "on";

if (!("IntersectionObserver" in window)) {
  for (const el of els) el.classList.add("is-visible");
} else {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  for (const el of els) io.observe(el);
}
