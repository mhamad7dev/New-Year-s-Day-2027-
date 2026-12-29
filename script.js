(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  let target = new Date(2027, 0, 1).getTime();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let celebrated = false, soundOn = false, lastSec = -1;

  let ac, master, echo, noise;
  const files = {};
  ["launch", "boom", "crackle"].forEach(n => {
    const a = new Audio(`sounds/${n}.mp3`);
    a.addEventListener("canplaythrough", () => files[n] = a, { once: true });
  });
  function initAudio() {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    if (!ac) {
      ac = new C();
      master = ac.createDynamicsCompressor();
      master.connect(ac.destination);
      // صدى بعيد متل صدى المدينة
      echo = ac.createDelay(1); echo.delayTime.value = .28;
      const fb = ac.createGain(), lp = ac.createBiquadFilter();
      fb.gain.value = .32; lp.frequency.value = 900;
      echo.connect(lp).connect(fb).connect(echo);
      lp.connect(master);
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ac.resume();
  }
  function hiss(type, from, to, dur, vol, delay = 0, pan = 0, wet = false) {
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noise; src.loop = true; f.type = type;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    let out = g;
    if (ac.createStereoPanner) { out = ac.createStereoPanner(); out.pan.value = pan; g.connect(out); }
    src.connect(f).connect(g);
    out.connect(master);
    if (wet) out.connect(echo);
    src.start(t, Math.random()); src.stop(t + dur);
  }
  function tone(from, to, dur, vol, delay = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(.001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + .01);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur);
  }
  function sound(name, x, crackles) {
    if (!soundOn || !ac || (name === "crackle" && !crackles)) return;
    if (files[name]) {
      const a = files[name].cloneNode(); a.volume = .7; a.play().catch(() => {}); return;
    }
    const pan = x / innerWidth * 1.6 - .8;
    if (name === "launch") {
      hiss("bandpass", 500, 2600, .9, .12, 0, pan);
      tone(600, 1500, .8, .015);
    } else if (name === "boom") {
      tone(110 + Math.random() * 30, 32, .7, .8, .05);
      hiss("highpass", 3000, 800, .08, .5, .05, pan);
      hiss("lowpass", 1800, 90, 1.5, .8, .05, pan, true);
    } else if (crackles) {
      for (let i = 0; i < 45; i++)
        hiss("highpass", 2500 + Math.random() * 4000, 2000, .025, .08 + Math.random() * .2, .5 + Math.random() * 1.1, pan);
    }
  }

  /* ---------- السماء والمدينة ---------- */
  const sky = document.createElement("canvas"); sky.id = "sky";
  document.body.prepend(sky);
  const canvas = $("fireworks"), ctx = canvas.getContext("2d"), s = sky.getContext("2d");
  let W, H;
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2, 2200 / Math.max(innerWidth, innerHeight));
    W = innerWidth; H = innerHeight;
    for (const c of [canvas, sky]) {
      c.width = W * dpr; c.height = H * dpr;
      c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    for (let i = 0; i < 170; i++) {
      s.fillStyle = `rgba(255,240,210,${Math.random() * .6})`;
      s.fillRect(Math.random() * W, Math.random() * H * .75, 1.3, 1.3);
    }
    for (let x = 0; x < W;) {
      const w = 22 + Math.random() * 44, h = H * (.04 + Math.random() * .12);
      s.fillStyle = "#030303"; s.fillRect(x, H - h, w, h);
      s.fillStyle = "rgba(245,200,110,.45)";
      for (let y = H - h + 7; y < H - 5; y += 9)
        for (let k = x + 5; k < x + w - 4; k += 8)
          if (Math.random() < .13) s.fillRect(k, y, 2, 3);
      x += w + 2;
    }
  }
  addEventListener("resize", resize); resize();

  /* ---------- المفرقعات ---------- */
  let rockets = [], sparks = [], nextLaunch = 0, started = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const colors = [45, 38, 0, 210, 130, 285, 330, 185];

  function launch() {
    const x = rnd(W * .1, W * .9), top = rnd(H * .1, H * .45), g = .12;
    rockets.push({ x, y: H, vx: rnd(-.7, .7), vy: -Math.sqrt(2 * g * (H - top)), g });
    sound("launch", x);
  }
  function explode(x, y) {
    const hue = colors[Math.floor(Math.random() * colors.length)];
    const type = ["peony", "ring", "willow", "crackle"][Math.floor(Math.random() * 4)];
    const n = calm ? 60 : W < 600 ? 110 : 190;
    const power = Math.min(W, H) / 95;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = type === "ring" ? power : power * Math.sqrt(Math.random()) * 1.15;
      sparks.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1,
        hue: type === "willow" ? 42 : hue + rnd(-10, 10),
        decay: type === "willow" ? rnd(.005, .009) : rnd(.01, .018),
        drag: type === "willow" ? .955 : .965,
        twinkle: type === "crackle"
      });
    }
    // وميض السماء
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 260);
    glow.addColorStop(0, `hsla(${hue},90%,65%,.35)`);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow; ctx.fillRect(x - 260, y - 260, 520, 520);
    sound("boom", x); sound("crackle", x, type === "crackle");
  }
  function line(p, color, width) {
    ctx.strokeStyle = color; ctx.lineWidth = width * Math.max(1, H / 800);
    ctx.beginPath(); ctx.moveTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); ctx.lineTo(p.x, p.y); ctx.stroke();
  }
  function frame(now) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
    if (now > nextLaunch && !document.hidden) {
      launch();
      // أول ١٢ ثانية كثيفة وبعدها أهدى
      const busy = now - started < 12000 && !calm;
      if (busy && Math.random() < .5) launch();
      nextLaunch = now + (busy ? rnd(250, 550) : rnd(900, 1800));
    }
    rockets = rockets.filter(r => {
      r.x += r.vx; r.y += r.vy; r.vy += r.g;
      line(r, "#ffd58a", 2.5);
      sparks.push({ x: r.x, y: r.y, vx: rnd(-.4, .4), vy: rnd(.3, 1.2), life: .5, decay: .03, drag: .98, hue: 38 });
      if (r.vy >= -.8) { explode(r.x, r.y); return false; }
      return true;
    });
    sparks = sparks.filter(p => {
      p.vx *= p.drag; p.vy = p.vy * p.drag + .045;
      p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) return false;
      if (!p.twinkle || p.life > .5 || Math.random() > .5)
        line(p, `hsla(${p.hue},100%,${55 + p.life * 30}%,${p.life})`, 1 + p.life * 1.4);
      return true;
    });
    requestAnimationFrame(frame);
  }

  /* ---------- العد التنازلي ---------- */
  const title = document.querySelector(".celebration-view h2");
  title.setAttribute("aria-label", "HAPPY NEW YEAR");
  title.innerHTML = "HAPPY NEW YEAR".split(" ").map((w, i) =>
    `<span class="word" aria-hidden="true">${[...w].map((c, j) =>
      `<span style="--d:${(i * 5 + j) * .09 + .5}s">${c}</span>`).join("")}</span>`).join(" ");

  function celebrate() {
    celebrated = true;
    $("countdownView").classList.add("hide");
    $("celebrationView").classList.add("show");
    document.body.classList.remove("final");
    started = performance.now();
    requestAnimationFrame(frame);
  }
  function update() {
    if (celebrated) return;
    const left = target - Date.now();
    if (left <= 0) return celebrate();
    const t = Math.ceil(left / 1000);
    $("days").textContent = String(Math.floor(t / 86400)).padStart(3, "0");
    for (const [id, v] of [["hours", t / 3600 % 24], ["minutes", t / 60 % 60], ["seconds", t % 60]])
      $(id).textContent = String(Math.floor(v)).padStart(2, "0");
    const final = t <= 10;
    document.body.classList.toggle("final", final);
    if (t !== lastSec) {
      lastSec = t;
      if (final) document.querySelector(".year-count").textContent = t;
      if (soundOn && ac) tone(final ? 880 : 660, final ? 880 : 660, final ? .25 : .04, final ? .2 : .02);
    }
  }

  function setSound(on) {
    soundOn = on;
    if (on) initAudio(); else if (ac) ac.suspend();
    $("soundToggle").setAttribute("aria-pressed", on);
    $("soundLabel").textContent = on ? "SOUND ON" : "SOUND OFF";
  }
  $("soundToggle").onclick = () => setSound(!soundOn);
  // المتصفح ما بيشغّل صوت بدون لمسة من المستخدم
  function enter(test) {
    setSound(true);
    if (test) target = Date.now() + 10000;
    $("gate").remove();
    update();
  }
  $("enter").onclick = () => enter(false);
  $("test").onclick = () => enter(true);
  update();
  setInterval(update, 100);
})();
