const frame = document.querySelector(".photo-frame");
["contextmenu", "dragstart", "selectstart", "copy"].forEach(
  (type) => frame?.addEventListener(type, (e) => e.preventDefault())
);
