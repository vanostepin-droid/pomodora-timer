// Мини-игра «Блоха»: блоха бежит и перепрыгивает зубья гребня, как динозаврик Google.
// Своя обёртка, чтобы не задеть переменные таймера из script.js.
(() => {
  const box = document.getElementById('game');
  const toggle = document.getElementById('game-toggle');
  const canvas = document.getElementById('game-canvas');
  const scoreEl = document.getElementById('game-score');
  const ctx = canvas.getContext('2d');

  const H = 110;            // высота поля в логических единицах
  const GROUND = 98;        // линия земли
  const FLEA_X = 24;        // где бежит блоха
  const GRAVITY = 1600;     // ед/с²
  const JUMP_V = 500;       // начальная скорость прыжка, ед/с
  const SPEED0 = 220;       // начальная скорость бега, ед/с
  const SPEED_MAX = 520;
  const ACCEL = 6;          // прирост скорости в секунду
  const TOOTH_W = 6;        // ширина зубца гребня
  const TOOTH_GAP = 5;      // промежуток между зубцами

  let W = 300;              // ширина поля, считается по размеру элемента
  let scale = 1;
  let raf = 0;
  let last = 0;
  let state = 'ready';      // ready → playing → over
  let overAt = 0;
  let y = 0;                // высота блохи над землёй
  let vy = 0;
  let speed = SPEED0;
  let dist = 0;
  let obstacles = [];
  let nextGap = 0;          // сколько проехать до следующего гребня
  let best = 0;
  let shownScore = '';

  try { best = Number(localStorage.getItem('flea-best')) || 0; } catch {}

  // Цвета берём из CSS-переменных: так игра меняет палитру вместе с фазой.
  function colors() {
    const s = getComputedStyle(document.body);
    const get = name => s.getPropertyValue(name).trim();
    return { neon: get('--neon'), neon2: get('--neon2'), text: get('--text'), bg: get('--bg') };
  }

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    scale = canvas.clientHeight / H;
    W = canvas.clientWidth / scale;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }

  function reset() {
    y = 0;
    vy = 0;
    speed = SPEED0;
    dist = 0;
    obstacles = [];
    nextGap = W * 0.6;
  }

  // Звук только если таймер уже создал AudioContext: новый здесь не заводим.
  function sound(freq) {
    if (typeof audio !== 'undefined' && audio && audio.state === 'running') playClick(freq);
  }

  function press() {
    if (state === 'over' && performance.now() - overAt < 400) return;  // защита от случайного перезапуска
    if (state !== 'playing') {
      reset();
      state = 'playing';
    }
    if (y === 0) {
      vy = JUMP_V;
      sound(900);
    }
  }

  // Гребень: 1–3 зубца разной высоты.
  function spawn() {
    const n = 1 + Math.floor(Math.random() * 3);
    const teeth = Array.from({ length: n }, () => 16 + Math.random() * 20);
    const w = n * TOOTH_W + (n - 1) * TOOTH_GAP;
    obstacles.push({ x: W + 10, w, teeth });
    // Зазор не меньше дальности прыжка, чтобы всегда можно было успеть.
    nextGap = w + speed * 0.7 + 30 + Math.random() * speed * 0.9;
  }

  function hit() {
    const left = FLEA_X + 4, right = FLEA_X + 24;
    const bottom = GROUND - y - 1;
    return obstacles.some(o => o.teeth.some((h, i) => {
      const tx = o.x + i * (TOOTH_W + TOOTH_GAP);
      return right > tx + 1 && left < tx + TOOTH_W - 1 && bottom > GROUND - h + 2;
    }));
  }

  function update(dt) {
    if (state !== 'playing') return;
    speed = Math.min(SPEED_MAX, speed + ACCEL * dt);
    const step = speed * dt;
    dist += step;

    if (y > 0 || vy > 0) {
      vy -= GRAVITY * dt;
      y = Math.max(0, y + vy * dt);
      if (y === 0) vy = 0;
    }

    obstacles.forEach(o => { o.x -= step; });
    obstacles = obstacles.filter(o => o.x + o.w > -10);
    nextGap -= step;
    if (nextGap <= 0) spawn();

    if (hit()) {
      state = 'over';
      overAt = performance.now();
      sound(200);
      const score = Math.floor(dist / 10);
      if (score > best) {
        best = score;
        try { localStorage.setItem('flea-best', String(best)); } catch {}
      }
    }
  }

  function drawFlea(c, t) {
    const base = GROUND - y;
    const cx = FLEA_X + 13, cy = base - 10;
    const running = state === 'playing' && y === 0;
    const swing = running ? Math.sin(t * 30) * 3 : 0;
    const air = y > 0;

    ctx.save();
    ctx.shadowColor = c.neon;
    ctx.shadowBlur = 8;
    ctx.strokeStyle = c.neon;
    ctx.fillStyle = c.neon;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const leg = (width, pts) => {
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.stroke();
    };

    // Мощная задняя лапа: бедро вверх-назад, голень к земле.
    leg(2.6, air
      ? [cx - 5, cy + 4, cx - 12, cy + 2, cx - 18, base + 1]
      : [cx - 5, cy + 4, cx - 11, cy - 2, cx - 14 + swing, base]);
    // Средняя и передняя лапки.
    leg(1.6, air
      ? [cx, cy + 7, cx - 3, base - 1]
      : [cx, cy + 7, cx + 1 - swing, base]);
    leg(1.6, air
      ? [cx + 6, cy + 5, cx + 10, cy + 8, cx + 12, base - 2]
      : [cx + 6, cy + 5, cx + 9, cy + 8, cx + 8 + swing, base]);

    // Тельце и голова.
    ctx.beginPath();
    ctx.ellipse(cx, cy, 11, 8, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 11, cy + 1, 4, 0, Math.PI * 2);
    ctx.fill();

    // Усик и хоботок.
    leg(1, [cx + 13, cy - 2, cx + 18, cy - 7]);
    leg(1, [cx + 14, cy + 3, cx + 16, cy + 7]);

    // Сегменты на спинке и глаз цветом фона.
    ctx.shadowBlur = 0;
    ctx.strokeStyle = c.bg;
    ctx.fillStyle = c.bg;
    ctx.lineWidth = 1;
    for (const dx of [-4, 1]) {
      ctx.beginPath();
      ctx.arc(cx + dx - 6, cy, 8, -0.7, 0.5);
      ctx.stroke();
    }
    if (state === 'over') {
      leg(1, [cx + 11, cy - 1, cx + 13, cy + 1]);
      leg(1, [cx + 13, cy - 1, cx + 11, cy + 1]);
    } else {
      ctx.beginPath();
      ctx.arc(cx + 12.5, cy, 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawComb(o, c) {
    ctx.save();
    ctx.fillStyle = c.neon2;
    ctx.shadowColor = c.neon2;
    ctx.shadowBlur = 6;
    o.teeth.forEach((h, i) => {
      const tx = o.x + i * (TOOTH_W + TOOTH_GAP);
      const r = TOOTH_W / 2;
      ctx.beginPath();
      ctx.moveTo(tx, GROUND);
      ctx.lineTo(tx, GROUND - h + r);
      ctx.arc(tx + r, GROUND - h + r, r, Math.PI, 0);
      ctx.lineTo(tx + TOOTH_W, GROUND);
      ctx.fill();
    });
    ctx.restore();
  }

  function draw(t) {
    const c = colors();
    ctx.clearRect(0, 0, W, H);

    // Земля и бегущие под ногами камешки.
    ctx.fillStyle = c.neon2;
    ctx.fillRect(0, GROUND, W, 1);
    const step = 31;
    for (let x = -(dist % step), i = Math.floor(dist / step); x < W; x += step, i++) {
      ctx.fillRect(x, GROUND + 3 + (i * 13) % 7, 3 + (i * 7) % 5, 1);
    }

    obstacles.forEach(o => drawComb(o, c));
    drawFlea(c, t);

    if (state !== 'playing') {
      ctx.fillStyle = c.text;
      ctx.textAlign = 'center';
      ctx.font = '600 9px Bahnschrift, "Segoe UI", system-ui, sans-serif';
      const msg = state === 'over' ? 'КОНЕЦ ИГРЫ · ПРОБЕЛ ИЛИ КЛИК — ЕЩЁ РАЗ' : 'ПРОБЕЛ ИЛИ КЛИК — ПРЫЖОК';
      ctx.fillText(msg, W / 2, 40);
    }

    const pad = n => String(n).padStart(5, '0');
    const text = 'Счёт ' + pad(Math.floor(dist / 10)) + ' · Рекорд ' + pad(best);
    if (text !== shownScore) scoreEl.textContent = shownScore = text;
  }

  function frame(now) {
    // dt ограничен: после свёрнутой вкладки блоха не «телепортируется».
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    update(dt);
    draw(now / 1000);
    raf = requestAnimationFrame(frame);
  }

  toggle.onclick = () => {
    box.hidden = !box.hidden;
    toggle.setAttribute('aria-expanded', String(!box.hidden));
    cancelAnimationFrame(raf);
    if (box.hidden) {
      state = 'ready';
      return;
    }
    resize();
    reset();
    canvas.focus();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  // Клавиши ловим только на поле: пробел на кнопках таймера работает как раньше.
  canvas.addEventListener('keydown', e => {
    if (e.code !== 'Space' && e.code !== 'ArrowUp') return;
    e.preventDefault();
    if (!e.repeat) press();
  });
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    canvas.focus();
    press();
  });
  window.addEventListener('resize', () => { if (!box.hidden) resize(); });
})();
