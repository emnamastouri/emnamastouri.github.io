document.querySelectorAll(".filter").forEach((group) => {
  const list = document.getElementById(group.dataset.filterFor);
  if (!list) return;
  const items = Array.from(list.querySelectorAll("[data-tags]"));
  group.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    const tag = btn.dataset.tag;
    group.querySelectorAll(".filter-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    items.forEach((it) => {
      const has = !tag || (it.dataset.tags || "").split(" ").includes(tag);
      it.hidden = !has;
    });
  });
});
