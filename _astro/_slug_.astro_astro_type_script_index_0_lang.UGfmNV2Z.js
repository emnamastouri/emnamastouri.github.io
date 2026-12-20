const dialog = document.querySelector(".lightbox");
const img = dialog?.querySelector("img");
const cap = dialog?.querySelector(".lightbox-caption");
document.querySelectorAll(".shot").forEach((b) => {
  b.addEventListener("click", () => {
    if (!dialog || !img || !cap) return;
    img.src = b.dataset.full;
    img.alt = b.dataset.alt || "";
    cap.textContent = b.dataset.caption || "";
    dialog.showModal();
  });
});
dialog?.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
