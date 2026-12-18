const PHASES = {
  work: { title: 'Работа', ms: 25 * 60 * 1000, notes: [880, 660] },  // конец работы: сигнал вниз
  rest: { title: 'Отдых',  ms:  5 * 60 * 1000, notes: [660, 880] },  // конец отдыха: сигнал вверх
};

const $ = id => document.getElementById(id);

let phase = 'work';
let left = PHASES.work.ms;  // остаток, пока таймер стоит
let endAt = 0;              // момент окончания отрезка, пока таймер идёт
let timer = null;
let audio = null;
let beeps = [];             // запланированный сигнал, чтобы его можно было отменить

// Сигнал планируется заранее по часам аудиосистемы: так он звучит вовремя,
// даже если вкладка свёрнута и браузер замедляет таймеры.
function scheduleBeep(delayMs) {
  if (!audio) return;
  const at = audio.currentTime + Math.max(0, delayMs) / 1000;
  beeps = PHASES[phase].notes.map((freq, i) => {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const t = at + i * 0.25;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.23);
    return osc;
  });
}

// Короткий щелчок при нажатии кнопки, отличается от сигнала конца отрезка.
function playClick(freq) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const t = audio.currentTime;
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + 0.09);
}

function cancelBeep() {
  beeps.forEach(osc => osc.disconnect());
  beeps = [];
}

// Случайный цвет цифр. Оттенок сдвигается минимум на 60°, чтобы смена была заметна.
let hue = Math.random() * 360;
$('color').onclick = () => {
  hue = (hue + 60 + Math.random() * 240) % 360;
  $('time').style.setProperty('--time-color', `hsl(${Math.round(hue)} 100% 65%)`);
};

function render() {
  const ms = timer ? Math.max(0, endAt - Date.now()) : left;
  const sec = Math.ceil(ms / 1000);
  const text = String(Math.floor(sec / 60)).padStart(2, '0') + ':' +
               String(sec % 60).padStart(2, '0');
  $('time').textContent = text;
  $('phase').textContent = PHASES[phase].title;
  document.title = text + ' · ' + PHASES[phase].title;
  document.body.classList.toggle('rest', phase === 'rest');
  $('start').disabled = timer !== null;
  $('pause').disabled = timer === null;
}

function tick() {
  if (Date.now() >= endAt) {
    // Отрезок кончился: переходим к следующему. Цикл нужен на случай,
    // если компьютер спал и прошло несколько отрезков.
    while (Date.now() >= endAt) {
      phase = phase === 'work' ? 'rest' : 'work';
      endAt += PHASES[phase].ms;
    }
    scheduleBeep(endAt - Date.now());
  }
  render();
}

$('start').onclick = () => {
  // Браузер разрешает звук только после действия пользователя.
  audio ??= new AudioContext();
  audio.resume();
  playClick(1200);  // старт: высокий щелчок
  endAt = Date.now() + left;
  timer = setInterval(tick, 200);
  scheduleBeep(left);
  render();
};

$('pause').onclick = () => {
  left = Math.max(0, endAt - Date.now());
  clearInterval(timer);
  timer = null;
  cancelBeep();
  playClick(300);   // стоп: низкий щелчок
  render();
};

$('reset').onclick = () => {
  clearInterval(timer);
  timer = null;
  cancelBeep();
  phase = 'work';
  left = PHASES.work.ms;
  render();
};

render();
