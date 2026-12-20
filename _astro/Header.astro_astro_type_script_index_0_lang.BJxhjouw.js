const root = document.documentElement;
const toggle = document.querySelector(".theme-toggle");
const current = () => root.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const syncLabel = () => {
  if (!toggle) return;
  toggle.setAttribute("aria-label", current() === "dark" ? toggle.dataset.labelToLight : toggle.dataset.labelToDark);
};
syncLabel();
toggle?.addEventListener("click", () => {
  const next = current() === "dark" ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try {
    localStorage.setItem("theme", next);
  } catch (e) {
  }
  syncLabel();
});
document.querySelectorAll("[data-set-lang]").forEach((a) => {
  a.addEventListener("click", () => {
    try {
      localStorage.setItem("lang", a.dataset.setLang);
    } catch (e) {
    }
  });
});
const btn = document.querySelector(".menu-btn");
const header = document.querySelector(".site-header");
const setOpen = (open) => {
  header?.classList.toggle("menu-open", open);
  btn?.setAttribute("aria-expanded", String(open));
};
btn?.addEventListener("click", () => setOpen(btn.getAttribute("aria-expanded") !== "true"));
document.querySelectorAll("#site-nav a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && btn?.getAttribute("aria-expanded") === "true") {
    setOpen(false);
    btn.focus();
  }
});
