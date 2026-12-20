const N = 144;
const LOW = -3.7;
const HIGH = 3.7;
const HARDEST = 2.8;
const GUESS = 0.2;
const DOUBT = 0.7;
const levelOf = (k) => LOW + (HIGH - LOW) * k / (N - 1);
const indexOf = (level) => Math.min(N - 1, Math.max(0, (level - LOW) / (HIGH - LOW) * (N - 1)));
const whole = (p) => {
  const sum = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v * N / sum);
};
const nothing = () => whole(new Float32Array(N).map((_, k) => rarity(levelOf(k))));
const rarity = (level) => Math.exp(-((level / 2) ** 2) / 2);
const chance = (level, difficulty) => GUESS + (1 - GUESS) / (1 + Math.exp(-1.7 * (level - difficulty)));
function learn(p, difficulty, right) {
  let next = p.map((v, k) => {
    const c = chance(levelOf(k), difficulty);
    return v * (right ? c : 1 - c) * rarity(levelOf(k)) ** 0.16;
  });
  for (let i = 0; i < 6; i++) next = next.map((v, k) => (next[Math.max(0, k - 1)] + 2 * v + next[Math.min(N - 1, k + 1)]) / 4);
  return whole(next);
}
function quantile(p, share) {
  let sum = 0;
  for (let k = 0; k < N; k++) {
    const next = sum + p[k] / N;
    if (next >= share) return levelOf(k - 0.5 + (share - sum) / (next - sum));
    sum = next;
  }
  return HIGH;
}
const doubt = (p) => [quantile(p, (1 - DOUBT) / 2), quantile(p, (1 + DOUBT) / 2)];
function hold(level, p) {
  const [lo, hi] = doubt(p);
  return level >= lo && level <= hi ? level : quantile(p, 0.5);
}
const relief = (p) => p.map((v) => v / Math.cbrt(1 + (v / 5.2) ** 3));
function dice(seed) {
  return () => {
    seed = seed + 1831565813 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function story(length, answers = 13, seed = 11, skill = 0.9) {
  const random = dice(seed);
  let p = nothing();
  let level = 0;
  const steps = [];
  const ridge = () => {
    const [lo, hi] = doubt(p);
    return { h: relief(p), lo, hi, level, p };
  };
  steps.push(ridge());
  for (let i = 0; i < answers; i++) {
    const difficulty = level + (random() - 0.5) * 0.9;
    const right = random() < chance(skill, difficulty);
    p = learn(p, difficulty, right);
    level = hold(level, p);
    steps.push({ ...ridge(), ball: { k: indexOf(difficulty), right } });
  }
  const out = [];
  for (let i = steps.length - 1; i > 0; i--) for (const t of [1, 2 / 3, 1 / 3]) out.push({ ...mix(steps[i - 1], steps[i], t), ball: t === 1 ? steps[i].ball : void 0, p: t === 1 ? steps[i].p : void 0 });
  while (out.length < length) out.push({ ...steps[0] });
  return out.slice(0, length);
}
function mix(a, b, t) {
  const at = (x, y) => x + (y - x) * t;
  return { h: a.h.map((v, k) => at(v, b.h[k])), lo: at(a.lo, b.lo), hi: at(a.hi, b.hi), level: at(a.level, b.level) };
}
const any = (r, from, to) => from + Math.floor(r() * (to - from + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
const KINDS = [
  (r) => {
    const a = any(r, 2, 6), b = any(r, 2, 5);
    return [`${a} + ${b}`, a + b, a + b + 1, a + b - 1];
  },
  (r) => {
    const a = any(r, 16, 48), b = any(r, 5, 9);
    return [`${a} + ${b}`, a + b, a + b - 1, a + b + 10];
  },
  (r) => {
    const a = any(r, 61, 93), b = any(r, 17, 38);
    return [`${a} − ${b}`, a - b, a - b + 10, a - b - 1];
  },
  (r) => {
    const a = any(r, 6, 9), b = any(r, 6, 9);
    return [`${a} × ${b}`, a * b, a * b + a, a * b - 2];
  },
  (r) => {
    const a = any(r, 13, 18), b = any(r, 4, 7);
    return [`${a} × ${b}`, a * b, a * b + 10, a * b - b];
  },
  (r) => {
    const b = pick(r, [6, 7, 8, 9]), q = any(r, 13, 19);
    return [`${b * q} ÷ ${b}`, q, q + 1, q - 2];
  },
  (r) => {
    const a = pick(r, [14, 16, 17, 18, 19]);
    return [`√${a * a}`, a, a + 1, a - 2];
  },
  (r) => {
    const a = pick(r, [13, 14, 17, 18]), b = pick(r, [12, 16, 19]);
    return [`${a} × ${b}`, a * b, a * b + 10, a * b - a];
  },
  (r) => {
    const n = pick(r, [7, 8, 9, 10]), a = pick(r, [2, 3]);
    return [`2${"⁰¹²³⁴⁵⁶⁷⁸⁹"[n] ?? "¹⁰"} − ${a}³`, 2 ** n - a ** 3, 2 ** (n - 1) - a ** 3, 2 ** n - a * 3];
  }
];
function ask(level, seen, r = Math.random) {
  const rank = (level / HARDEST + 1) / 2;
  let kind = Math.round(Math.min(1, Math.max(0, rank)) * (KINDS.length - 1));
  let made = KINDS[kind](r);
  for (let i = 0; i < 60 && seen.has(made[0]); i++) {
    if (i % 20 === 19) kind += kind > 0 ? -1 : 1;
    made = KINDS[kind](r);
  }
  seen.add(made[0]);
  const [text, right, ...wrong] = made;
  const choices = [right, ...wrong].map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
  return { text, choices: choices.map(String), answer: choices.indexOf(right), difficulty: HARDEST * (2 * kind / (KINDS.length - 1) - 1) };
}

const screenFor = (canvas) => withGraphicsCard(canvas) ?? plain(canvas);
const VERTEX = `attribute vec2 p; attribute vec4 c; attribute vec2 e; uniform vec2 size; varying vec4 color; varying vec2 edge;
void main() { color = c; edge = e; gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); }`;
const FRAGMENT = `precision mediump float; varying vec4 color; varying vec2 edge; uniform float ratio;
void main() { float a = clamp((edge.y - abs(edge.x)) * ratio + .5, 0., 1.); gl_FragColor = vec4(color.rgb * a, a); }`;
const SIZE = 5;
const SOLID = 99;
function withGraphicsCard(canvas) {
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "low-power" });
  if (!gl) return null;
  let program;
  const prepare = () => {
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    ["p", "c", "e"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const bytes = SIZE * 4;
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, bytes, 0);
    gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, bytes, 8);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, bytes, 12);
    for (const i of [0, 1, 2]) gl.enableVertexAttribArray(i);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  prepare();
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", prepare);
  let numbers = new Float32Array(1 << 18);
  let colors = new Uint32Array(numbers.buffer);
  let used = 0;
  let soft = 0.75;
  const vertex = (x, y, color, side, half) => {
    if (used + SIZE > numbers.length) {
      const more = new Float32Array(numbers.length * 2);
      more.set(numbers);
      numbers = more;
      colors = new Uint32Array(numbers.buffer);
    }
    numbers[used] = x;
    numbers[used + 1] = y;
    colors[used + 2] = 4278190080 | (color & 255) << 16 | color & 65280 | color >> 16;
    numbers[used + 3] = side;
    numbers[used + 4] = half;
    used += SIZE;
  };
  const disc = (x, y, radius, color) => {
    const out = radius + soft;
    const parts = Math.max(10, Math.min(36, Math.round(radius * 3)));
    for (let i = 0; i < parts; i++) {
      vertex(x, y, color, 0, radius);
      for (const a of [i, i + 1]) vertex(x + out * Math.cos(a * 2 * Math.PI / parts), y + out * Math.sin(a * 2 * Math.PI / parts), color, out, radius);
    }
  };
  return {
    begin(width, height, ratio, background) {
      used = 0;
      soft = 0.75 / ratio;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(gl.getUniformLocation(program, "size"), width, height);
      gl.uniform1f(gl.getUniformLocation(program, "ratio"), ratio);
      gl.clearColor((background >> 16) / 255, (background >> 8 & 255) / 255, (background & 255) / 255, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    strip(a, b, color) {
      for (let i = 0; i + 3 < a.length; i += 2) {
        const [j, k, l] = [i + 1, i + 2, i + 3];
        vertex(a[i], a[j], color, 0, SOLID);
        vertex(a[k], a[l], color, 0, SOLID);
        vertex(b[i], b[j], color, 0, SOLID);
        vertex(b[i], b[j], color, 0, SOLID);
        vertex(a[k], a[l], color, 0, SOLID);
        vertex(b[k], b[l], color, 0, SOLID);
      }
    },
    line(points, width, color, round) {
      const half = width / 2;
      const out = half + soft;
      const end = points.length - 2;
      let [oldX, oldY, sideX, sideY, dirX, dirY] = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i <= end; i += 2) {
        const x = points[i];
        const y = points[i + 1];
        let [nextX, nextY] = [dirX, dirY];
        if (i < end) {
          nextX = points[i + 2] - x;
          nextY = points[i + 3] - y;
          const length = Math.sqrt(nextX * nextX + nextY * nextY) || 1;
          nextX /= length;
          nextY /= length;
        }
        const bothX = i ? dirX + nextX : 2 * nextX;
        const bothY = i ? dirY + nextY : 2 * nextY;
        const reach = 2 * out / Math.max(1, bothX * bothX + bothY * bothY);
        const nowX = -bothY * reach;
        const nowY = bothX * reach;
        if (i) {
          vertex(oldX + sideX, oldY + sideY, color, out, half);
          vertex(oldX - sideX, oldY - sideY, color, -out, half);
          vertex(x + nowX, y + nowY, color, out, half);
          vertex(x + nowX, y + nowY, color, out, half);
          vertex(oldX - sideX, oldY - sideY, color, -out, half);
          vertex(x - nowX, y - nowY, color, -out, half);
        }
        [oldX, oldY, sideX, sideY, dirX, dirY] = [x, y, nowX, nowY, nextX, nextY];
      }
      if (round) for (const i of [0, points.length - 2]) disc(points[i], points[i + 1], half, color);
    },
    disc,
    end() {
      gl.bufferData(gl.ARRAY_BUFFER, numbers.subarray(0, used), gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, used / SIZE);
    }
  };
}
function plain(canvas) {
  const ctx = canvas.getContext("2d");
  const css = (color) => `#${color.toString(16).padStart(6, "0")}`;
  const follow = (points) => {
    for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  };
  return {
    begin(width, height, ratio, background) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.fillStyle = css(background);
      ctx.fillRect(0, 0, width, height);
    },
    strip(a, b, color) {
      ctx.beginPath();
      follow(a);
      for (let i = b.length - 2; i >= 0; i -= 2) ctx.lineTo(b[i], b[i + 1]);
      ctx.fillStyle = css(color);
      ctx.fill();
    },
    line(points, width, color, round) {
      ctx.beginPath();
      follow(points);
      ctx.lineCap = round ? "round" : "butt";
      ctx.lineWidth = width;
      ctx.strokeStyle = css(color);
      ctx.stroke();
    },
    disc(x, y, radius, color) {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 7);
      ctx.fillStyle = css(color);
      ctx.fill();
    },
    end() {
    }
  };
}

const tone = (ink, c, t) => {
  const mix = (bit) => Math.round((ink.stage >> bit & 255) * (1 - t) + (c >> bit & 255) * t) << bit;
  return mix(16) | mix(8) | mix(0);
};
const DEPTH = 46;
function viewFor(w, h, text) {
  if (!text) return { w, h, vx: w * 0.5, left: w * -0.06, right: w * 1.06, horizon: h * 0.15, front: h * 0.87, up: h * 0.105 };
  const vx = w * 0.68;
  const horizon = h * 0.31;
  const front = h * 0.89;
  const there = Math.min(1, Math.max(0.3, (text.bottom - horizon) / (front - horizon)));
  return { w, h, vx, left: Math.max(text.right - w * 0.06, vx - (vx - text.right) / there), right: w * 1.02, horizon, front, up: h * 0.112 };
}
const FAR = 0.052;
const scaleAt = (depth) => 1 / (1 + Math.max(-0.9, depth) * FAR);
const xAt = (v, k, s) => v.vx + (v.left + k / (N - 1) * (v.right - v.left) - v.vx) * s;
const yAt = (v, s, height = 0) => v.horizon + (v.front - v.horizon) * s - height * v.up * s;
const clarity = (depth) => Math.max(0, 1 - Math.max(0, depth) / DEPTH) ** 1.25;
function heightAt(h, k) {
  const i = Math.min(N - 2, Math.max(0, Math.floor(k)));
  return h[i] + (h[i + 1] - h[i]) * (Math.min(N - 1, Math.max(0, k)) - i);
}
function paint(b, v, { ridges, grown = () => 1, ball }, ink) {
  const last = N - 1;
  const point = ([r, d], k) => {
    const s = scaleAt(d);
    return [xAt(v, k, s), yAt(v, s, heightAt(r.h, k) * grown(d))];
  };
  const crest = ([r, d], from, to, parts) => {
    const s = scaleAt(d);
    const up = grown(d) * v.up * s;
    const ground = yAt(v, s);
    const start = xAt(v, 0, s);
    const wide = (v.right - v.left) * s / last;
    const out = new Array(parts * 2 + 2);
    for (let i = 0; i <= parts; i++) {
      const k = from + (to - from) * i / parts;
      const low = k >= last ? last - 1 : k | 0;
      out[i * 2] = start + k * wide;
      out[i * 2 + 1] = ground - (r.h[low] + (r.h[low + 1] - r.h[low]) * (k - low)) * up;
    }
    return out;
  };
  for (let j = ridges.length - 1; j >= 0; j--) {
    const here = ridges[j];
    const [r, d] = here;
    if (d > DEPTH) continue;
    const s = scaleAt(d);
    const clear = clarity(d);
    const [lo, hi] = [indexOf(r.lo), indexOf(r.hi)];
    const behind = ridges[j + 1];
    const back = behind && behind[1] <= DEPTH ? behind : null;
    const parts = (from, to) => Math.max(2, Math.ceil(Math.min(N, (v.right - v.left) * s / 8) * (to - from) / last));
    if (back) {
      const all = parts(0, last);
      b.strip(crest(back, 0, last, all), crest(here, 0, last, all), ink.stage);
      const some = parts(lo, hi);
      b.strip(crest(back, indexOf(back[0].lo), indexOf(back[0].hi), some), crest(here, lo, hi, some), tone(ink, ink.zone, clear));
    }
    const road = () => {
      if (!back) return;
      const line = [...point(back, indexOf(back[0].level)), ...point(here, indexOf(r.level))];
      b.line(line, 13 * s + 1, ink.stage);
      b.line(line, 8 * s, tone(ink, ink.course, clear), true);
    };
    if (j === 0) {
      road();
      const top = crest(here, 0, last, parts(0, last));
      b.strip(top, top.map((value, i) => i % 2 ? v.h + 4 : value), ink.stage);
      const gap = (v.right - v.left) / N * 3;
      for (let k = 1; k < N; k += 3) {
        const inside = k >= lo && k <= hi;
        const [x2, y2] = point(here, k);
        b.line([x2, y2, x2, v.h + 4], inside ? gap * 0.5 : 1, tone(ink, inside ? ink.zone : ink.line, inside ? 1 : 0.34));
      }
    }
    const width = 0.7 + 1.5 * s;
    if (lo > 0.5) b.line(crest(here, 0, lo, parts(0, lo)), width, tone(ink, ink.line, clear));
    if (hi < last - 0.5) b.line(crest(here, hi, last, parts(hi, last)), width, tone(ink, ink.line, clear));
    b.line(crest(here, lo, hi, parts(lo, hi)), j === 0 ? 4 : width, j === 0 ? ink.zone : ink.stage);
    if (j > 0) road();
    if (r.ball) {
      const [x2, y2] = point(here, r.ball.k);
      dot(x2, y2 - 8 * s, 8 * s, r.ball.right, clear);
    }
  }
  const front = ridges[0];
  const [x, y] = point(front, indexOf(front[0].level));
  b.disc(x, y, 10.5, ink.stage);
  b.disc(x, y, 7.5, ink.course);
  if (ball) dot(xAt(v, ball.k, 1), ball.y, 10, ball.right, Math.min(1, Math.max(0, (ball.y + 5) / 70)));
  function dot(x2, y2, radius, right, clear) {
    const color = tone(ink, ink.line, clear);
    const rings = right ? [1.42, 1.27, 1.1, 0.85] : [1.26, 1.1, 0.74];
    rings.forEach((size, i) => b.disc(x2, y2, size * radius, i % 2 ? color : ink.stage));
  }
}

const stage = document.querySelector("[data-landscape]");
if (stage) start(stage);
function start(stage2) {
  const canvas = stage2.querySelector("canvas");
  const screen = screenFor(canvas);
  const part = (name) => stage2.querySelector(`[data-part="${name}"]`);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const QUESTIONS = 8;
  let belief = nothing();
  let land = relief(belief);
  let level = 0;
  let ridges = [];
  let shift = 0;
  const height = land.slice();
  const speed = new Float32Array(N);
  const live = { lo: 0, hi: 0, level: 0 };
  let fresh;
  let ball = null;
  let rush = 0;
  const settle = () => {
    height.set(land);
    speed.fill(0);
    [live.lo, live.hi] = doubt(belief);
    live.level = level;
  };
  const snapshot = () => ({ h: height.slice(), ...live, ball: fresh });
  function receive(difficulty, right) {
    belief = learn(belief, difficulty, right);
    land = relief(belief);
    level = hold(level, belief);
    fresh = { k: indexOf(difficulty), right };
  }
  function forget() {
    belief = nothing();
    land = relief(belief);
    level = 0;
  }
  let ink;
  const readColors = () => {
    const css = getComputedStyle(stage2);
    const get = (name) => parseInt(css.getPropertyValue(`--land-${name}`).trim().slice(1), 16);
    ink = { stage: get("stage"), line: get("line"), zone: get("zone"), course: get("course") };
  };
  let view = viewFor(1, 1);
  let corner;
  let rise = 1;
  let pointer = { x: 0, y: 0 };
  const camera = { x: 0, y: 0 };
  let sharp = 2;
  let ratio = 1;
  function resize() {
    ratio = Math.min(sharp, devicePixelRatio || 1);
    const { clientWidth: w, clientHeight: h } = canvas;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    const card = part("intro");
    if (innerWidth <= 980) corner = void 0;
    else if (!card.hidden) {
      const [a, b] = [card.getBoundingClientRect(), canvas.getBoundingClientRect()];
      corner = { right: a.right - b.left + 24, bottom: a.bottom - b.top + 10 };
    }
    view = viewFor(w, h, corner);
  }
  function draw() {
    const { w, h } = view;
    const grown = (depth) => {
      const t = Math.min(1, Math.max(0, rise * 2.2 - 1.2 * (1 - depth / DEPTH)));
      return 1 - (1 - t) ** 3;
    };
    const now = { h: height, ...live, ball: fresh };
    screen.begin(w, h, ratio, ink.stage);
    paint(
      screen,
      { ...view, vx: view.vx + camera.x, horizon: view.horizon + camera.y },
      { ridges: [[now, 0], ...ridges.map((r, j) => [r, j + shift])], grown, ball: ball ?? void 0 },
      ink
    );
    screen.end();
  }
  const GRAVITY = 2600;
  function drop(difficulty, right) {
    ball = { k: indexOf(difficulty), y: -20, v: 260, right, difficulty };
  }
  const groundAt = (k) => yAt(view, 1, heightAt(height, k)) - 10;
  function move(dt) {
    rise = Math.min(1, rise + dt / 1.9);
    camera.x += (pointer.x * -46 - camera.x) * Math.min(1, dt * 3);
    camera.y += (pointer.y * 22 - camera.y) * Math.min(1, dt * 3);
    if (ball) {
      ball.v += GRAVITY * dt;
      ball.y += ball.v * dt;
      if (ball.y >= groundAt(ball.k)) {
        for (let k = 0; k < N; k++) speed[k] -= 34 * Math.exp(-(((k - ball.k) / 4.5) ** 2));
        receive(ball.difficulty, ball.right);
        ball = null;
        landed();
      }
    }
    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    const off = new Float32Array(N);
    for (let i = 0; i < steps; i++) {
      for (let k = 0; k < N; k++) off[k] = height[k] - land[k];
      for (let k = 0; k < N; k++) {
        const pull = off[Math.max(0, k - 1)] + off[Math.min(N - 1, k + 1)] - 2 * off[k];
        speed[k] += (3600 * pull - 46 * off[k] - 4.6 * speed[k]) * h;
      }
      for (let k = 0; k < N; k++) height[k] = Math.max(0, height[k] + speed[k] * h);
    }
    const [lo, hi] = doubt(belief);
    const ease = Math.min(1, dt * 5);
    live.lo += (lo - live.lo) * ease;
    live.hi += (hi - live.hi) * ease;
    live.level += (level - live.level) * Math.min(1, dt * 7);
    rush = Math.max(0, rush - dt * 16);
    shift += dt * (quiz ? 1.1 : 2.4) + dt * rush;
    while (shift >= 1) {
      shift -= 1;
      ridges.unshift(snapshot());
      fresh = void 0;
      if (ridges.length > DEPTH + 2) ridges.length = DEPTH + 2;
    }
  }
  let skill = 0.9;
  let given = 13;
  let wait = 1.6;
  function film(dt) {
    if (ball) return;
    wait -= dt;
    if (wait > 0) return;
    if (given >= 15) {
      forget();
      given = 0;
      skill = -1.1 + Math.random() * 3;
      rush = 9;
      wait = 2.2;
      return;
    }
    const difficulty = level + (Math.random() - 0.5) * 0.9;
    drop(difficulty, Math.random() < chance(skill, difficulty));
    given++;
    wait = 0.75;
  }
  let quiz = null;
  const buttons = Array.from(stage2.querySelectorAll("[data-choice]"));
  const show = (name) => ["intro", "quiz", "end"].forEach((n) => part(n).hidden = n !== name);
  const count = part("count");
  function next() {
    if (!quiz) return;
    if (quiz.asked >= QUESTIONS) {
      quiz.question = null;
      const had = stage2.contains(document.activeElement);
      show("end");
      if (had) part("end-title").focus({ preventScroll: true });
      return;
    }
    quiz.asked++;
    quiz.question = ask(level + (Math.random() - 0.5) * 1.8, quiz.seen);
    count.textContent = count.dataset.text.replace("{n}", String(quiz.asked));
    part("question").textContent = quiz.question.text;
    buttons.forEach((b, i) => {
      const choice = quiz.question.choices[i];
      if (choice !== void 0) b.textContent = choice;
      b.removeAttribute("aria-disabled");
    });
  }
  function landed() {
    const now = quiz;
    if (now) setTimeout(() => now === quiz && next(), 350);
  }
  function play() {
    quiz = { seen: /* @__PURE__ */ new Set(), asked: 0, question: null };
    ball = null;
    forget();
    rush = 26;
    setPaused(false);
    if (still.matches) {
      ridges = story(DEPTH, 0);
      fresh = void 0;
      settle();
      draw();
    }
    show("quiz");
    next();
    part("question").focus({ preventScroll: true });
    if (stage2.getBoundingClientRect().top < 0 || canvas.getBoundingClientRect().bottom > innerHeight) stage2.scrollIntoView();
  }
  function leave() {
    quiz = null;
    given = 99;
    wait = 0.4;
    show("intro");
    part("play").focus({ preventScroll: true });
  }
  stage2.addEventListener("click", (e) => {
    const target = e.target.closest("button");
    if (!target) return;
    const action = target.dataset.part;
    if (action === "play" || action === "again") play();
    else if (action === "stop" || action === "leave") leave();
    else if (action === "pause") setPaused(!paused);
    else if (target.dataset.choice && quiz?.question && target.getAttribute("aria-disabled") !== "true") {
      const { question } = quiz;
      const right = Number(target.dataset.choice) === question.answer;
      buttons.forEach((b) => b.setAttribute("aria-disabled", "true"));
      part("verdict").textContent = `${right ? part("verdict").dataset.right : part("verdict").dataset.wrong} ${question.text} = ${question.choices[question.answer]}`;
      part("verdict").classList.toggle("is-wrong", !right);
      if (!frame) {
        const before = { h: height.slice(), ...live };
        receive(question.difficulty, right);
        settle();
        const now = snapshot();
        fresh = void 0;
        ridges = [now, ...[2 / 3, 1 / 3].map((t) => blend(before, now, t)), ...ridges].slice(0, DEPTH);
        draw();
        landed();
      } else drop(question.difficulty, right);
    }
  });
  const blend = (a, b, t) => ({
    h: a.h.map((v, k) => v + (b.h[k] - v) * t),
    lo: a.lo + (b.lo - a.lo) * t,
    hi: a.hi + (b.hi - a.hi) * t,
    level: a.level + (b.level - a.level) * t
  });
  let visible = false;
  let paused = false;
  let frame = 0;
  let last = 0;
  let slow = 0;
  function tick(now) {
    const real = (now - last) / 1e3;
    const dt = Math.min(0.05, real);
    last = now;
    if (real < 0.2) slow = slow * 0.95 + (real > 0.028 ? 0.05 : 0);
    if (slow > 0.6 && sharp > 1) {
      sharp = 1;
      slow = 0;
      resize();
    }
    if (!quiz) film(dt);
    move(dt);
    draw();
    frame = requestAnimationFrame(tick);
  }
  function run() {
    const should = visible && !paused && !still.matches;
    if (should && !frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    } else if (!should && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (ball && quiz) {
        receive(ball.difficulty, ball.right);
        ball = null;
        settle();
        landed();
      }
    }
  }
  function setPaused(value) {
    paused = value;
    const button = part("pause");
    button.setAttribute("aria-pressed", String(value));
    run();
  }
  const reset = () => {
    const past = story(DEPTH + 1);
    const now = past.shift();
    belief = now.p ?? nothing();
    land = relief(belief);
    level = now.level;
    ridges = past;
    settle();
  };
  readColors();
  resize();
  reset();
  if (!still.matches) rise = 0;
  draw();
  stage2.classList.add("is-live");
  canvas.addEventListener("webglcontextrestored", draw);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  }).observe(canvas);
  new ResizeObserver(() => {
    resize();
    draw();
  }).observe(canvas);
  stage2.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const box = stage2.getBoundingClientRect();
    pointer = { x: (e.clientX - box.left) / box.width - 0.5, y: (e.clientY - box.top) / box.height - 0.5 };
  });
  stage2.addEventListener("pointerleave", () => pointer = { x: 0, y: 0 });
  still.addEventListener("change", () => {
    ball = null;
    rise = 1;
    camera.x = camera.y = 0;
    if (!quiz) reset();
    settle();
    draw();
    run();
  });
  const recolor = () => {
    readColors();
    draw();
  };
  new MutationObserver(recolor).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", recolor);
}
