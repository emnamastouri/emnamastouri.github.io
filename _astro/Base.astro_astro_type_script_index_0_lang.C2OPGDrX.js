const REVEAL = [
  ".tl-item",
  ".skill-card",
  ".language",
  ".card",
  ".item",
  ".quote-card",
  ".invite",
  ".detail-text",
  ".detail-shots",
  "[data-reveal]"
  // any other site can opt in with this attribute
].join(",");
function initUi(options = {}) {
  const root = document.documentElement;
  const header = document.querySelector(".site-header");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const spy = Array.from(document.querySelectorAll("#site-nav a")).map((a) => {
    const u = new URL(a.href, location.href);
    const el = u.hash ? document.getElementById(decodeURIComponent(u.hash.slice(1))) : null;
    return { a, el, samePage: u.pathname === location.pathname };
  }).filter((x) => !!x.el && x.samePage);
  let frame = 0;
  function update() {
    frame = 0;
    const y = window.scrollY;
    const max = root.scrollHeight - window.innerHeight;
    header?.classList.toggle("is-scrolled", y > 8);
    header?.style.setProperty("--progress", max > 0 ? String(Math.min(1, Math.max(0, y / max))) : "0");
    if (spy.length) {
      const line = (header?.offsetHeight ?? 64) + window.innerHeight * 0.25;
      const atEnd = max > 0 && y >= max - 4;
      let current;
      if (y > 8) {
        for (const s of spy) if (s.el.getBoundingClientRect().top <= line) current = s;
      }
      if (atEnd) current = spy[spy.length - 1];
      for (const s of spy) {
        if (s === current) s.a.setAttribute("aria-current", "location");
        else s.a.removeAttribute("aria-current");
      }
    }
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  update();
  let io;
  if (options.reveal !== false && !reduceMotion && "IntersectionObserver" in window) {
    const found = new Set(Array.from(document.querySelectorAll(REVEAL)));
    const targets = Array.from(found).filter((el) => {
      for (let p = el.parentElement; p; p = p.parentElement) if (found.has(p)) return false;
      return el.getBoundingClientRect().top > window.innerHeight * 0.92;
    });
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target;
          observer.unobserve(el);
          el.classList.add("is-in");
          setTimeout(() => el.classList.remove("reveal", "is-in"), 1e3);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    io = observer;
    targets.forEach((el) => {
      const siblings = el.parentElement ? Array.from(el.parentElement.children).filter((c) => c.matches(REVEAL)) : [];
      const i = Math.max(0, siblings.indexOf(el));
      el.style.setProperty("--d", `${Math.min(i, 4) * 70}ms`);
      el.classList.add("reveal");
      observer.observe(el);
    });
  }
  return () => {
    removeEventListener("scroll", schedule);
    removeEventListener("resize", schedule);
    if (frame) cancelAnimationFrame(frame);
    io?.disconnect();
  };
}

initUi();
