// Chalk dust that redraws itself, one chapter at a time.
// Every shape is drawn in a 100 x 80 box, sampled into points, and the dust flies to them.
(() => {
  const canvas = document.getElementById('chalk'), ctx = canvas.getContext('2d');
  const caption = document.getElementById('caption'), list = document.getElementById('scenes'), toggle = document.getElementById('toggle');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const CHALK = '#f3f7f1', YELLOW = '#ffd35c', HOLD = 6500, FLY = 1500;

  const L = document.documentElement.lang === 'en' ? 1 : 0; // texts are [French, English]

  const line = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };
  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const text = (c, s, x, y, size) => { c.font = `700 ${size}px "Bricolage Grotesque","Trebuchet MS",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
  const yellow = c => { c.fillStyle = c.strokeStyle = YELLOW; };
  const along = (pts, t) => { // point at fraction t of a polyline
    const seg = []; let total = 0;
    for (let i = 2; i < pts.length; i += 2) { const d = Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]); seg.push(d); total += d; }
    let d = t * total, i = 0;
    while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
    const k = d / seg[i], a = i * 2;
    return [pts[a] + (pts[a + 2] - pts[a]) * k, pts[a + 1] + (pts[a + 3] - pts[a + 1]) * k];
  };
  const orbit = (a, tilt) => { const x = 38 * Math.cos(a), y = 13 * Math.sin(a); return [50 + x * Math.cos(tilt) - y * Math.sin(tilt), 40 + x * Math.sin(tilt) + y * Math.cos(tilt)]; };
  const FLOW = [22, 40, 78, 40], BRANCH = [10, 56, 28, 56, 42, 28, 62, 28, 76, 56, 92, 56], TILTS = [0, Math.PI / 3, -Math.PI / 3];

  const scenes = [
    { label: ['Bonjour', 'Hello'],
      say: ['Je suis Abdelhak. Voici mon histoire, à la craie.', "I'm Abdelhak. Here is my story in chalk."],
      draw(c) { text(c, 'Abdelhak', 50, 36, 22); yellow(c); c.lineWidth = 1.6; line(c, 6, 53, 30, 51, 60, 53, 94, 50); } },
    { label: ['2022', '2022'],
      say: ['2022. J’ai créé une plateforme web où étudiants et encadrants gèrent les projets de fin d’études.', '2022. I built a web platform where students and supervisors manage final-year projects.'],
      draw(c) { c.strokeRect(12, 12, 76, 56); line(c, 12, 23, 88, 23); [18, 24, 30].forEach(x => dot(c, x, 17.5, 1.5)); yellow(c); c.lineWidth = 2.6; line(c, 36, 35, 25, 45.5, 36, 56); line(c, 64, 35, 75, 45.5, 64, 56); line(c, 54, 33, 46, 58); } },
    { label: ['Professeur', 'Teacher'],
      say: ['2022 à 2023. J’ai enseigné la physique et l’informatique à des lycéens.', '2022 to 2023. I taught physics and computer science to high-school students.'],
      draw(c) { c.lineWidth = 1; TILTS.forEach(t => { c.beginPath(); c.ellipse(50, 40, 38, 13, t, 0, 7); c.stroke(); }); yellow(c); dot(c, 50, 40, 5); },
      run: t => TILTS.map((k, i) => orbit(t * 1.7 + i * 2.1, k)) },
    { label: ['Master', "Master's"],
      say: ['2023 à 2025. J’ai obtenu un master en génie logiciel et business intelligence à Rabat.', "2023 to 2025. I earned a Master's degree in software engineering and business intelligence in Rabat."],
      draw(c) { c.beginPath(); c.moveTo(50, 14); c.lineTo(92, 32); c.lineTo(50, 50); c.lineTo(8, 32); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(27, 41); c.lineTo(27, 56); c.quadraticCurveTo(50, 70, 73, 56); c.lineTo(73, 41); c.stroke(); yellow(c); line(c, 50, 32, 84, 38, 84, 58); dot(c, 84, 61, 3.4); } },
    { label: ['Backend', 'Backend'],
      say: ['2025. J’ai développé un service Java qui lit des documents, avec Spring Boot, Kafka, OCR et un LLM.', '2025. I built a Java service that reads documents, using Spring Boot, Kafka, OCR and an LLM.'],
      draw(c) { c.beginPath(); c.moveTo(3, 24); c.lineTo(15, 24); c.lineTo(21, 30); c.lineTo(21, 56); c.lineTo(3, 56); c.closePath(); c.stroke(); [36, 42, 48].forEach(y => line(c, 7, y, 17, y)); c.strokeRect(35, 28, 30, 24); text(c, 'Kafka', 50, 40.5, 9); c.lineWidth = .8; line(c, 22, 40, 34, 40); line(c, 66, 40, 78, 40); yellow(c); text(c, '{ }', 88, 39, 17); },
      run: t => [0, .25, .5, .75].map(o => along(FLOW, (t * .28 + o) % 1)).filter(p => p[0] < 34 || p[0] > 66) },
    { label: ['Aujourd’hui', 'Now'],
      say: ['Aujourd’hui. Je participe à l’open source et je cherche un poste backend ou full-stack.', 'Now. I take part in open source, and I am looking for a backend or full-stack role.'],
      draw(c) { line(c, 6, 56, 94, 56); [10, 28, 52, 76, 92].forEach(x => dot(c, x, 56, 3.4)); yellow(c); line(c, 28, 56, 42, 28, 62, 28, 76, 56); dot(c, 42, 28, 3.4); dot(c, 62, 28, 3.4); },
      run: t => [0, .5].map(o => along(BRANCH, (t * .16 + o) % 1)) }
  ];

  let W, H, box, dust = [], now = 0, began = -1e9, clock = 0, last = 0, playing = !still.matches, visible = true, frame = 0;
  const mouse = { x: -999, y: -999 };

  function points(scene) {
    const k = 5, off = document.createElement('canvas'); off.width = 100 * k; off.height = 80 * k;
    const c = off.getContext('2d', { willReadFrequently: true });
    c.scale(k, k); c.lineWidth = 1.5; c.lineJoin = c.lineCap = 'round'; c.fillStyle = c.strokeStyle = CHALK;
    scene.draw(c);
    const px = c.getImageData(0, 0, off.width, off.height).data, out = [];
    for (let y = 0; y < off.height; y++) for (let x = 0; x < off.width; x++) { const i = (y * off.width + x) * 4; if (px[i + 3] > 120) out.push([x / k, y / k, px[i + 2] < 160]); }
    return out;
  }
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const place = (x, y) => [box.x + x * box.s, box.y + y * box.s];

  function where(p, t) {
    const k = Math.min(1, Math.max(0, (t - began - p.wait) / FLY)), e = ease(k), lift = Math.sin(Math.PI * k);
    return [p.fx + (p.tx - p.fx) * e + p.sx * lift, p.fy + (p.ty - p.fy) * e + p.sy * lift];
  }
  function aim(scene, instant) {
    const pts = points(scene), spread = Math.min(W, H) * .22;
    for (const p of dust) {
      const from = p.tx === undefined ? [Math.random() * W, Math.random() * H] : where(p, clock);
      const q = pts[Math.random() * pts.length | 0], to = place(q[0] + (Math.random() - .5) * .25, q[1] + (Math.random() - .5) * .25);
      const a = Math.random() * 6.283, r = Math.random() * spread;
      [p.fx, p.fy] = from; [p.tx, p.ty] = to; p.hot = q[2]; p.sx = Math.cos(a) * r; p.sy = Math.sin(a) * r; p.wait = q[0] * 5;
    }
    began = instant ? -1e9 : clock;
  }
  function show(i, instant) {
    now = i; caption.textContent = scenes[i].say[L];
    [...list.querySelectorAll('button')].forEach((b, n) => n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    aim(scenes[i], instant || still.matches);
    if (!frame) paint();
  }
  function paint() {
    ctx.clearRect(0, 0, W, H);
    for (const hot of [false, true]) {
      ctx.fillStyle = hot ? YELLOW : CHALK;
      for (const p of dust) {
        if (p.hot !== hot) continue;
        let [x, y] = where(p, clock);
        const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 70 && d > 0) { const f = (70 - d) * .45 / d; x += dx * f; y += dy * f; }
        ctx.globalAlpha = p.a; ctx.fillRect(x, y, p.r, p.r);
      }
    }
    const s = scenes[now], fade = Math.min(1, Math.max(0, (clock - began - FLY) / 600));
    if (s.run && fade) { ctx.globalAlpha = fade; ctx.fillStyle = YELLOW; for (const q of s.run(clock / 1000)) { const [x, y] = place(q[0], q[1]); dot(ctx, x, y, Math.max(4, box.s * 1.3)); } }
    ctx.globalAlpha = 1;
  }
  function tick(t) {
    clock += Math.min(200, t - last); last = t;
    if (playing && clock - began > HOLD) show((now + 1) % scenes.length);
    paint(); frame = requestAnimationFrame(tick);
  }
  function wake() {
    const go = visible && !document.hidden && !still.matches && (playing || clock - began < FLY + 1200);
    if (go && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
  }
  function setPlaying(on) { playing = on; toggle.textContent = on ? 'Pause' : ['Lecture', 'Play'][L]; wake(); if (!on) setTimeout(wake, FLY + 1300); }
  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const small = innerWidth <= 820, story = document.querySelector('.story').offsetHeight;
    const a = small ? { x: 16, y: 70, w: W - 32, h: document.querySelector('h1').offsetTop + document.querySelector('.intro').offsetTop - 80 } : { x: W * .46, y: 80, w: document.querySelector('nav').getBoundingClientRect().right - W * .46, h: H - story - 100 };
    const s = Math.min(a.w / 100, a.h / 80); box = { s, x: a.x + (a.w - 100 * s) / 2, y: a.y + (a.h - 80 * s) / 2 };
    const n = small ? 2600 : 6000;
    if (dust.length !== n) dust = Array.from({ length: n }, () => ({ r: 1.1 + Math.random() * 1.5, a: .45 + Math.random() * .55 }));
  }

  scenes.forEach((s, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.textContent = s.label[L]; b.onclick = () => { setPlaying(false); show(i); wake(); }; li.append(b); list.append(li); });
  toggle.onclick = () => setPlaying(!playing);
  if (still.matches) toggle.hidden = true;
  still.addEventListener('change', () => { toggle.hidden = still.matches; setPlaying(!still.matches); show(now, true); });
  canvas.parentElement.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; if (!frame) paint(); });
  canvas.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; if (!frame) paint(); });
  document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; wake(); }).observe(canvas);
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth <= 820 && innerWidth === width) return; width = innerWidth; size(); show(now, true); });
  const start = () => { size(); show(0); wake(); };
  Promise.race([document.fonts ? document.fonts.load('700 20px "Bricolage Grotesque"') : 0, new Promise(r => setTimeout(r, 1500))]).then(start, start);
})();
