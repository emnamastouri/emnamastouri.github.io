const path = document.querySelector("[data-path]");
if (path) setup(path);
function setup(path2) {
  const steps = Array.from(path2.querySelectorAll(".step"));
  const markers = steps.map((s) => s.querySelector(".step-marker"));
  const svg = path2.querySelector(".road");
  const part = (name) => svg.querySelector(`[data-road="${name}"]`);
  const track = part("track");
  const ahead = part("ahead");
  const walked = [part("walked"), part("mask")];
  const footsteps = part("steps");
  const walker = part("walker");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let stops = [];
  let total = 0;
  let walkedSoFar = 0;
  let frame = 0;
  let last = 0;
  const bend = (a, b) => {
    const middle = (a.y + b.y) / 2;
    return `C${a.x} ${middle} ${b.x} ${middle} ${b.x} ${b.y}`;
  };
  function draw() {
    path2.classList.add("has-road");
    const box = path2.getBoundingClientRect();
    const points = markers.map((m) => {
      let x = m.offsetWidth / 2;
      let y = m.offsetHeight / 2;
      for (let e = m; e && e !== path2; e = e.offsetParent) {
        x += e.offsetLeft;
        y += e.offsetTop;
      }
      return { x: Math.round(x), y: Math.round(y) };
    });
    const first = points[0];
    const end = points[points.length - 1];
    svg.setAttribute("viewBox", `0 0 ${Math.round(box.width)} ${Math.round(box.height)}`);
    let d = `M${first.x} ${first.y}`;
    stops = [{ y: first.y, at: 0 }];
    for (let i = 1; i < points.length; i++) {
      d += bend(points[i - 1], points[i]);
      track.setAttribute("d", d);
      stops.push({ y: points[i].y, at: track.getTotalLength() });
    }
    total = stops[stops.length - 1].at;
    for (const p of [...walked, footsteps]) p.setAttribute("d", d);
    for (const p of walked) p.style.strokeDasharray = `${total} ${total}`;
    const side = points.length > 1 ? points[points.length - 2].x : end.x;
    ahead.setAttribute("d", `M${end.x} ${end.y + 46}${bend({ x: end.x, y: end.y + 46 }, { x: side, y: end.y + 190 })}`);
    show();
  }
  function target() {
    const line = window.innerHeight * 0.62 - path2.getBoundingClientRect().top;
    if (line <= stops[0].y) return 0;
    for (let i = 1; i < stops.length; i++) {
      const [a, b] = [stops[i - 1], stops[i]];
      if (line < b.y) return a.at + (line - a.y) / (b.y - a.y) * (b.at - a.at);
    }
    return total;
  }
  function show() {
    const p = track.getPointAtLength(walkedSoFar);
    walker.setAttribute("cx", p.x.toFixed(1));
    walker.setAttribute("cy", p.y.toFixed(1));
    for (const w of walked) w.style.strokeDashoffset = String(total - walkedSoFar);
    let now = -1;
    stops.forEach((s, i) => {
      if (walkedSoFar >= s.at - 14) now = i;
    });
    if (now === 0 && !still.matches && window.innerHeight * 0.78 < path2.getBoundingClientRect().top + stops[0].y) now = -1;
    steps.forEach((s, i) => {
      const ongoing = s.hasAttribute("data-ongoing");
      s.classList.toggle("is-now", i <= now && (i === now || ongoing));
      s.classList.toggle("is-done", i < now && !ongoing);
    });
  }
  function walk(time) {
    const elapsed = Math.min(0.05, (time - last) / 1e3 || 0.016);
    last = time;
    const left = target() - walkedSoFar;
    if (Math.abs(left) < 0.5) {
      walkedSoFar += left;
      frame = 0;
      show();
      return;
    }
    const speed = Math.min(Math.abs(left) * 6, 1100);
    walkedSoFar += Math.sign(left) * Math.min(Math.abs(left), speed * elapsed);
    show();
    frame = requestAnimationFrame(walk);
  }
  const start = () => {
    if (frame || still.matches) return;
    last = performance.now();
    frame = requestAnimationFrame(walk);
  };
  function mode() {
    cancelAnimationFrame(frame);
    frame = 0;
    path2.classList.toggle("is-live", !still.matches);
    if (still.matches) walkedSoFar = total;
    show();
    start();
  }
  draw();
  mode();
  addEventListener("scroll", start, { passive: true });
  still.addEventListener("change", mode);
  new ResizeObserver(() => {
    draw();
    if (still.matches) mode();
    else start();
  }).observe(path2);
}
