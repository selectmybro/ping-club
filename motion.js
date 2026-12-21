// Presentation only. Prices, quantities and the WhatsApp message stay in app.js.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");

  function countUp(node) {
    const text = node.textContent;
    const value = Number(text);
    const start = performance.now() + (node.closest(".hero") ? 270 : 100);
    // Reserve the final width so the words after the number never jump.
    node.style.minWidth = `${text.length}ch`;
    function step(now) {
      const t = Math.max(0, (now - start) / 850);
      if (t >= 1 || reduced.matches) {
        node.textContent = text;
        return;
      }
      const digits = String(Math.round(value * (1 - (1 - t) ** 2)));
      if (digits !== node.textContent) node.textContent = digits;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Only animate at the point of entry. The page is never hidden waiting for JS.
  if ("IntersectionObserver" in window) {
    const reveal = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        reveal.unobserve(target);
        if (reduced.matches) continue;
        if (target.hasAttribute("data-stat")) countUp(target);
        else target.classList.add("reveal");
      }
    });
    const targets = `[data-stat], .block > h2, .note, .cards article, .perks > span,
      #list > *, #book, .details, #contacts iframe, footer`;
    document.querySelectorAll(targets).forEach((node) => reveal.observe(node));
  }

  for (const card of document.querySelectorAll(
    ".cards article, #list button",
  )) {
    card.addEventListener("pointermove", (event) => {
      if (!pointer.matches || reduced.matches || event.pointerType === "touch")
        return;
      const box = card.getBoundingClientRect();
      card.style.setProperty("--x", `${event.clientX - box.left}px`);
      card.style.setProperty("--y", `${event.clientY - box.top}px`);
    });
  }

  const canvas = document.getElementById("atmosphere");
  const ctx = canvas.getContext("2d");
  if (!ctx || !("IntersectionObserver" in window)) return;
  const scene = document.querySelector(".scene");
  const hero = document.getElementById("club");
  let width, height, particles, gridFade, ratio;
  let visible = false,
    frame = 0,
    last = 0,
    time = 0;
  const aim = { x: 0, y: 0, glow: 0 };
  const eye = { ...aim };

  // Stamp the same soft point of light at different sizes, instead of blurring
  // each particle or computing a radial gradient per particle on every frame.
  const spark = document.createElement("canvas");
  spark.width = spark.height = 48;
  const light = spark.getContext("2d");
  const halo = light.createRadialGradient(24, 24, 0, 24, 24, 24);
  halo.addColorStop(0, "#f3ffcc");
  halo.addColorStop(0.1, "#bdff50");
  halo.addColorStop(0.24, "#acff2959");
  halo.addColorStop(1, "#90ff0000");
  light.fillStyle = halo;
  light.fillRect(0, 0, 48, 48);

  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(2200000 / (w * h)));
    if (width === w && height === h && ratio === scale) return;
    width = w;
    height = h;
    ratio = scale;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    gridFade = ctx.createLinearGradient(0, height * 0.57, 0, height);
    gridFade.addColorStop(0, "#a4ff4200");
    gridFade.addColorStop(0.25, "#a4ff4210");
    gridFade.addColorStop(0.72, "#afff293b");
    gridFade.addColorStop(1, "#afff2900");
    const count = Math.min(
      82,
      Math.max(18, Math.round((width * height) / 12300)),
    );
    particles = Array.from({ length: count }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      depth: Math.random(),
      phase: Math.random() * 2 * Math.PI,
      cross: i % 11 === 0,
    }));
  }

  // Project the lines from a vanishing point. Quadratic spacing makes the
  // moving rows and the brighter, short signals accelerate towards the viewer.
  function floor() {
    const cx = width * (0.61 + eye.x * 0.025);
    const horizon = height * (0.56 + eye.y * 0.018);
    const depth = height - horizon;
    const pitch = Math.max(90, width / 8);
    ctx.strokeStyle = gridFade;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -21; i <= 14; i++) {
      ctx.moveTo(cx, horizon);
      ctx.lineTo(cx + pitch * i, height);
    }
    for (let i = 0; i < 12; i++) {
      const y = horizon + depth * (((i + time * 0.54) % 12) / 12) ** 2;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.lineWidth = 1.6;
    for (const [index, ray] of [-6, 1, 4].entries()) {
      const p = (time * 0.19 + index / 3) % 1;
      const z = 0.18 + 0.8 * p * p;
      const x = cx + ray * pitch * z,
        y = horizon + depth * z;
      const tail = ctx.createLinearGradient(
        x - ray * pitch * 0.14,
        y - depth * 0.14,
        x,
        y,
      );
      tail.addColorStop(0, "#afff2900");
      tail.addColorStop(1, "#ccff70");
      ctx.globalAlpha = 0.72 * Math.sin(p * Math.PI);
      ctx.strokeStyle = tail;
      ctx.beginPath();
      ctx.moveTo(x - ray * pitch * 0.14, y - depth * 0.14);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.drawImage(spark, x - 7, y - 7, 14, 14);
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    floor();
    const mx = ((eye.x + 1) * width) / 2,
      my = ((eye.y + 1) * height) / 2;
    if (eye.glow > 0.005) {
      const r = Math.min(390, width * 0.3);
      const glow = ctx.createRadialGradient(mx, my, 0, mx, my, r);
      glow.addColorStop(0, "#bdff4b35");
      glow.addColorStop(0.35, "#aeff2918");
      glow.addColorStop(1, "#afff2900");
      ctx.fillStyle = glow;
      ctx.globalAlpha = eye.glow;
      ctx.fillRect(mx - r, my - r, r * 2, r * 2);
    }
    ctx.fillStyle = "#cbff7b";
    for (const { x, y, depth, phase, cross } of particles) {
      const px =
        x * width + Math.sin(phase + time * 0.5) * 14 + eye.x * depth * 26;
      const py =
        height +
        14 -
        ((y * height + time * (7 + depth * 16)) % (height + 28)) +
        eye.y * depth * 13;
      const size = 7 + depth * 11;
      const fade = Math.max(0, Math.min(1, py / 24, (height - py) / 42));
      ctx.globalAlpha =
        (0.48 + 0.35 * depth + Math.sin(phase + time * 1.8) * 0.16) *
        fade *
        (px < width * 0.36 ? 0.52 : 1);
      ctx.drawImage(spark, px - size / 2, py - size / 2, size, size);
      if (cross) {
        ctx.fillRect(px - 3.5, py - 0.5, 7, 1);
        ctx.fillRect(px - 0.5, py - 3.5, 1, 7);
      }
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const moving =
      Math.max(
        Math.abs(aim.x - eye.x),
        Math.abs(aim.y - eye.y),
        Math.abs(aim.glow - eye.glow),
      ) > 0.001;
    // Ambient motion at 30 fps; track the pointer at up to 60 fps.
    if (now - last < (moving ? 16 : 32)) return;
    const dt = Math.min((now - last) / 1000, 0.06);
    last = now;
    time += dt;
    if (moving) {
      const ease = 1 - Math.exp(-dt * 9);
      for (const key of ["x", "y", "glow"])
        eye[key] += (aim[key] - eye[key]) * ease;
      scene.style.setProperty("--pan-x", `${eye.x * -0.72}%`);
      scene.style.setProperty("--pan-y", `${eye.y * -0.96}%`);
      scene.style.setProperty("--pitch", `${eye.y * 0.65}deg`);
      scene.style.setProperty("--yaw", `${eye.x * -0.7}deg`);
    }
    draw();
  }

  function center() {
    aim.x = aim.y = aim.glow = 0;
  }
  hero.addEventListener("pointermove", (event) => {
    if (!frame || !pointer.matches || event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    if (event.clientY > box.bottom) return center();
    aim.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    aim.y = ((event.clientY - box.top) / box.height) * 2 - 1;
    aim.glow = 1;
  });
  hero.addEventListener("pointerleave", center);
  window.addEventListener("blur", center);

  function sync() {
    if (visible && !document.hidden && !reduced.matches) {
      if (frame) return;
      resize();
      frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      center();
    }
  }
  // An anchor such as #zones can leave a fraction of a pixel of the hero visible.
  const threshold = 0.01;
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= threshold;
      sync();
    },
    { threshold },
  ).observe(canvas);
  if ("ResizeObserver" in window) {
    new ResizeObserver(() => {
      if (frame) resize();
    }).observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
})();
