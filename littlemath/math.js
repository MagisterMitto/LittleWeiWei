(() => {
const $ = id => document.getElementById(id), line = $('line'), choices = $('choices'), msg = $('msg');
const ITEMS = ['apple', 'banana', 'strawberry', 'orange', 'ball'];
const COLORS = [
  { hex: '#FF4D4D', zh: '红色', en: 'Red' },     // Primary: Red
  { hex: '#2E90FA', zh: '蓝色', en: 'Blue' },    // Primary: Blue
  { hex: '#FFD426', zh: '黄色', en: 'Yellow' },  // Primary: Yellow
  { hex: '#2EC46C', zh: '绿色', en: 'Green' },   // Secondary: Green
  { hex: '#FF8A2B', zh: '橙色', en: 'Orange' },  // Secondary: Orange
  { hex: '#9B51E0', zh: '紫色', en: 'Purple' }   // Secondary: Purple
];
const colorDot = i => {
  const c = COLORS[i % COLORS.length];
  return '<svg class="lm-ico" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="' + c.hex + '" stroke="#274662" stroke-width="6"/><path d="M32 34c5-7 12-11 20-12" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none" opacity=".8"/></svg>';
};
const PETS = ['cat', 'bunny', 'bear', 'panda'];
const ANIMALS = [
  { id: 'cat',     zh: '小猫', en: 'Cat',     legs: 4, ears: 2, wings: 0 },
  { id: 'dog',     zh: '小狗', en: 'Dog',     legs: 4, ears: 2, wings: 0 },
  { id: 'chicken', zh: '小鸡', en: 'Chicken', legs: 2, ears: 0, wings: 2 },
  { id: 'duck',    zh: '小鸭', en: 'Duck',    legs: 2, ears: 0, wings: 2 },
  { id: 'cow',     zh: '小牛', en: 'Cow',     legs: 4, ears: 2, wings: 0 },
  { id: 'sheep',   zh: '小羊', en: 'Sheep',   legs: 4, ears: 2, wings: 0 },
  { id: 'pig',     zh: '小猪', en: 'Pig',     legs: 4, ears: 2, wings: 0 },
  { id: 'rabbit',  zh: '兔子', en: 'Rabbit',  legs: 4, ears: 2, wings: 0 },
  { id: 'bird',    zh: '小鸟', en: 'Bird',    legs: 2, ears: 0, wings: 2 },
  { id: 'fish',    zh: '小鱼', en: 'Fish',    legs: 0, ears: 0, wings: 0 }
];
const icon = i => '<img class="lm-ico" src="img/' + ITEMS[i] + '.png" alt="" draggable="false">';
const imgTag = (name, cls = '', w = '') => '<img class="' + cls + '" src="img/' + name + '.png" alt="" draggable="false"' + (w ? ' style="width:' + w + '"' : '') + '>';
const animalImg = (id) => '<img src="img/animals/' + id + '.png" alt="" draggable="false">';
const gridItems = (x, itemIdx) => {
  if (x <= 3) return '<div class="item-grid"><div class="item-row">' + repeat(x, icon(itemIdx)) + '</div></div>';
  const top = Math.ceil(x / 2), bot = x - top;
  return '<div class="item-grid"><div class="item-row">' + repeat(top, icon(itemIdx)) + '</div><div class="item-row">' + repeat(bot, icon(itemIdx)) + '</div></div>';
};

let zh = false, on = true, musicOn = true, voiceMode = 'cute', n = 0, busy = false, roundWon = false, seq, ctx, timers = [], drag, offset = 0;
let curQ = { clip: '', text: '' };
let CLIPS = null, curVoiceAudio = null, voiceTok = 0;
fetch('audio/clips.json').then(r => r.ok ? r.json() : null).then(d => { CLIPS = d; }).catch(() => {});

const tr = (a, b) => zh ? b : a;
const later = (fn, t) => timers.push(setTimeout(fn, t));

/* ---------- background music: gentle music-box tune + soft bass (same style as Little Words) ---------- */
const MUSIC = (() => {
  const BPM = 100, EIGHTH = 60 / BPM / 2, BASE = 0.09, DUCKED = 0.025;
  const MEL = [72,0,76,0,79,0,76,0,  77,0,81,0,79,77,76,0,  74,0,79,0,83,0,79,0,  76,74,72,0,72,0,0,0,
               76,0,72,0,69,0,72,0,  77,0,76,0,74,0,72,0,   74,76,77,79,77,0,74,0, 72,0,79,0,72,0,0,0];
  const ROOT = [48,53,55,48,45,53,55,48];
  const hz = k => 440 * Math.pow(2, (k - 69) / 12);
  let mctx = null, master = null, timer = null, step = 0, next = 0, active = false, ducked = false;
  function mTone(f, t, len, vol, type) {
    const o = mctx.createOscillator(), g = mctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.05);
  }
  function tick() {
    if (!mctx || mctx.state !== 'running') return;
    if (next < mctx.currentTime - 0.5) next = mctx.currentTime + 0.05;
    while (next < mctx.currentTime + 0.25) {
      const m = MEL[step], bar = Math.floor(step / 8);
      if (m) { mTone(hz(m), next, 1.1, 0.5, 'sine'); mTone(hz(m) * 2, next, 0.35, 0.12, 'sine'); }
      if (step % 8 === 0) mTone(hz(ROOT[bar]), next, 1.2, 0.32, 'triangle');
      if (step % 8 === 4) mTone(hz(ROOT[bar] + 7), next, 1.0, 0.22, 'triangle');
      next += EIGHTH; step = (step + 1) % MEL.length;
    }
  }
  function levelGain() {
    if (master && mctx) master.gain.setTargetAtTime(active ? (ducked ? DUCKED : BASE) : 0.0001, mctx.currentTime, 0.12);
  }
  function wake() {
    if (active && mctx && mctx.state !== 'running') {
      mctx.resume().then(() => { if (active) { next = Math.max(next, mctx.currentTime + 0.05); levelGain(); } }).catch(() => {});
    }
  }
  return {
    start() {
      try {
        if (!mctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; mctx = new AC(); master = mctx.createGain(); master.gain.value = 0.0001; master.connect(mctx.destination); }
        active = true;
        if (mctx.state !== 'running') mctx.resume().then(() => { if (active) { next = Math.max(next, mctx.currentTime + 0.05); levelGain(); } }).catch(() => {});
        levelGain();
        if (!timer) { next = mctx.currentTime + 0.1; timer = setInterval(tick, 60); }
      } catch (e) {}
    },
    stop() { active = false; levelGain(); clearInterval(timer); timer = null; },
    duck(d) { ducked = d; levelGain(); },
    pause(p) { try { if (mctx) p ? mctx.suspend() : wake(); } catch (e) {} },
    wake
  };
})();
document.addEventListener('visibilitychange', () => MUSIC.pause(document.hidden));
document.addEventListener('pointerdown', () => { if (on && musicOn) MUSIC.start(); MUSIC.wake(); }, { passive: true });
document.addEventListener('keydown', () => { if (on && musicOn) MUSIC.start(); MUSIC.wake(); });

function ensureCtx() {
  if (!window.AudioContext && !window.webkitAudioContext) return null;
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(f, d = .17) {
  if (!on) return;
  const c = ensureCtx();
  if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine';
  o.frequency.value = f;
  g.gain.value = .1;
  g.gain.exponentialRampToValueAtTime(.001, c.currentTime + d);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + d);
}

function playCorrectSfx() {
  if (!on) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  [783.99, 1046.5, 1318.51].forEach((freq, idx) => {
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = 'sine';
    const t = now + idx * 0.065;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  });
}

function playWrongSfx() {
  if (!on) return;
  const c = ensureCtx();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator(), gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(300, now);
  osc.frequency.exponentialRampToValueAtTime(195, now + 0.18);
  gain.gain.setValueAtTime(0.1, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(gain).connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

function syncMusic() {
  if (on && musicOn) MUSIC.start();
  else MUSIC.stop();
}

function stopVoice() {
  voiceTok++;
  try { if (curVoiceAudio) { curVoiceAudio.pause(); curVoiceAudio = null; } } catch {}
  try { window.speechSynthesis?.cancel(); } catch {}
  MUSIC.duck(false);
}

function speakClipOrTts(clipKey, fallbackText) {
  if (!on) return;
  stopVoice();
  const tok = voiceTok;
  const langKey = zh ? 'zh' : 'en';
  const src = voiceMode === 'cute' && CLIPS && CLIPS[langKey] && CLIPS[langKey][clipKey];
  if (src) {
    try {
      const a = new Audio(src);
      curVoiceAudio = a;
      MUSIC.duck(true);
      a.onended = a.onerror = () => {
        if (tok === voiceTok) { curVoiceAudio = null; MUSIC.duck(false); }
      };
      a.play().catch(() => {
        if (tok === voiceTok) { MUSIC.duck(false); speech(fallbackText); }
      });
      return;
    } catch {}
  }
  speech(fallbackText);
}

function speech(t) {
  if (!on || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = zh ? 'zh-CN' : 'en-US';
  u.rate = .96;
  u.pitch = 1.2;
  MUSIC.duck(true);
  u.onend = u.onerror = () => MUSIC.duck(false);
  speechSynthesis.speak(u);
}

function clear() {
  timers.forEach(clearTimeout);
  timers = [];
  stopVoice();
  document.querySelectorAll('.fly').forEach(e => e.remove());
  drag = null;
  busy = false;
}

function stars(k) { $('stars').textContent = '★'.repeat(k) + '☆'.repeat(4 - k); }

// Preferences & total stars integration
let level = 0, game = -1, step = 0, data;
let totalStars = 0;
try {
  totalStars = +(localStorage.getItem('lm-stars') || 0) || 0;
  const prefs = JSON.parse(localStorage.getItem('littlemath.v1'));
  if (prefs) {
    level = Math.max(0, Math.min(2, +prefs.level || 0));
    zh = !!prefs.zh;
    on = prefs.on !== false;
    musicOn = prefs.musicOn !== false;
    voiceMode = prefs.voiceMode === 'normal' ? 'normal' : 'cute';
  } else {
    const oldDiff = localStorage.getItem('lm-diff');
    if (oldDiff === 'medium') level = 1;
    else if (oldDiff === 'hard') level = 2;
    const oldLang = localStorage.getItem('lm-lang');
    if (oldLang === 'zh') zh = true;
    const oldMute = localStorage.getItem('lm-mute');
    if (oldMute === '1') on = false;
  }
} catch {}

function save() {
  try {
    localStorage.setItem('littlemath.v1', JSON.stringify({ level, zh, on, musicOn, voiceMode }));
    localStorage.setItem('lm-diff', ['easy', 'medium', 'hard'][level] || 'easy');
    localStorage.setItem('lm-lang', zh ? 'zh' : 'en');
    localStorage.setItem('lm-mute', on ? '0' : '1');
  } catch {}
}

function renderTotalStars() {
  const el = $('star-count');
  if (el) el.textContent = String(totalStars);
}

const board = $('board'), menu = $('menu'), main = document.querySelector('main'), foot = document.querySelector('footer');
const art = (s, cls = '') => '<svg class="' + cls + '" viewBox="0 0 160 150" stroke="#273e54" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">' + s + '</svg>';
const scale = art('<path fill="#ffb443" d="M79 80l33 54H47Z"/><path stroke-width="13" d="M14 89h132"/><circle cx="80" cy="92" r="10" fill="#fff"/><rect x="14" y="42" width="46" height="40" rx="9" fill="#ff7767"/><circle cx="122" cy="58" r="24" fill="#49c6b2"/><path d="M30 61h1m12 0h1m70-4h1m14 0h1"/>');
const gift = imgTag('gift-box', 'box');
const locoImg = '<img id="engine" src="img/train-engine.png" alt="" draggable="false">';
const pictures = [imgTag('train-engine', 'tile-img'), scale, imgTag('gift-box', 'tile-img'), imgTag('cat', 'tile-img'), '<img class="tile-img" src="img/animals/cat.png" alt="" draggable="false">'];
const names = () => tr(['Pattern Train', 'Balance It', 'Mystery Box', 'Share Fruit', 'Animal Math'], ['规律小火车', '平衡跷跷板', '神秘礼盒', '分水果', '动物数学']);
const levels = () => tr(['Easy', 'Medium', 'Hard'], ['简单', '中等', '困难']);
const colorNames = () => COLORS.map(c => tr(c.en, c.zh));
const fruitPlural = () => tr(['apples', 'bananas', 'strawberries', 'oranges', 'balls'], ['个苹果', '根香蕉', '颗草莓', '个橙子', '个彩球']);

function setup() {
  const isHome = game < 0;
  document.body.classList.toggle('in-game', !isHome);
  if (!isHome) menu.innerHTML = '';
  main.hidden = foot.hidden = $('home').hidden = $('stars').hidden = isHome;
  menu.hidden = !isHome;
  document.documentElement.lang = tr('en', 'zh-Hans');
  $('lang').textContent = tr('中文', 'EN');
  $('sound').textContent = on ? '🔊' : '🔇';
  $('sound').setAttribute('aria-label', on ? tr('Mute', '静音') : tr('Enable sound', '打开声音'));
  const mBtn = $('music-toggle');
  if (mBtn) {
    mBtn.classList.toggle('muted', !(on && musicOn));
    mBtn.setAttribute('aria-pressed', String(musicOn));
    mBtn.setAttribute('aria-label', musicOn ? tr('Music off', '关闭音乐') : tr('Music on', '打开音乐'));
  }
  $('home').setAttribute('aria-label', tr('Games', '选游戏'));
  const hl = $('home-lbl');
  if (hl) hl.textContent = tr('Games', '选游戏');
  $('top-title').textContent = isHome ? 'Little Maths' : names()[game];
  renderTotalStars();
  syncMusic();
}

function home() {
  clear();
  game = -1;
  setup();
  menu.innerHTML = '<div id="tiles">' + names().map((v, i) => '<button class="tile"><div class="art" style="--bg:' + ['#a6e4ff', '#a7ecd3', '#ffdf80', '#ffcbb6', '#d4c6ff'][i] + '">' + pictures[i] + '</div>' + v + '</button>').join('') + '</div>';
  Array.from($('tiles').children).forEach((b, i) => b.onclick = () => { game = i; offset = Math.floor(Math.random() * 4); start(); });
}

const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const repeat = (k, html) => html.repeat(k);
const picks = k => shuffle([k, ...shuffle([k - 2, k - 1, k + 1, k + 2, k + 3].filter(x => x >= 0 && x !== k)).slice(0, Math.min(3, level + 2))]);

function start() { n = 0; round(); }

function round() {
  step = 0;
  roundWon = false;
  const r = (n + offset) % 4;
  if (game === 0) {
    const pattern = [['01', '10', '02', '21'], ['001', '011', '012', '022'], ['0120', '0012', '0112', '0122']][level][n];
    const count = [4, 6, 8][level] + (level && n % 2 ? 1 : 0);
    seq = Array.from({ length: count + 1 }, (_, i) => (+pattern[i % pattern.length] + n + offset) % COLORS.length);
    data = { key: seq.at(-1), options: shuffle([...new Set(seq)]) };
  } else if (game === 1) {
    if (level === 2) {
      const bigIdx = (n + offset) % 2 === 0 ? 3 : 0; // orange (3) or apple (0) = 2 strawberries (2)
      const leftBig = 2 + (n % 2); // 2 or 3 big fruits (weight = 4 or 6 strawberries)
      const totalSmall = leftBig * 2;
      const haveSmall = 1 + ((n + offset) % 3); // 1, 2, or 3 strawberries
      const key = totalSmall - haveSmall;
      data = { equiv: true, bigItem: bigIdx, smallItem: 2, left: leftBig, have: haveSmall, totalSmall, key, item: 2, options: picks(key) };
    } else {
      const left = [2, 4][level] + r % [2, 3][level], key = 1 + (n + offset) % Math.min(left, 2 + 2 * level);
      data = { equiv: false, left, key, item: (n + offset) % ITEMS.length, options: picks(key) };
    }
  } else if (game === 2) {
    const total = [3, 5, 7][level] + n, key = 1 + r % Math.min(total - 1, 2 + level);
    data = { total, key, item: (n + offset + 2) % ITEMS.length, options: shuffle([key, ...shuffle(Array.from({ length: total - 1 }, (_, i) => i + 1).filter(x => x !== key)).slice(0, level + 1)]) };
  } else if (game === 3) {
    const pets = 2 + level;
    let each = 1 + ((n + offset) % (2 + level));
    if (level === 2 && each < 2) each = 2;
    const petOrder = shuffle(PETS.slice()).slice(0, pets);
    const total = pets * each;
    const f1 = (n + offset + 1) % ITEMS.length;
    if (level === 2) {
      const f2 = (f1 + 1 + (n % 3)) % ITEMS.length;
      const q1 = Math.ceil(each / 2), q2 = Math.floor(each / 2);
      const targetPerPet = { [f1]: q1, [f2]: q2 };
      const tray = shuffle([...Array(pets * q1).fill(f1), ...Array(pets * q2).fill(f2)]);
      data = { pets, each, item: f1, targetPerPet, tray, petOrder, petItems: Array.from({ length: pets }, () => []), counts: Array(pets).fill(0) };
    } else {
      const targetPerPet = { [f1]: each };
      const tray = Array(total).fill(f1);
      data = { pets, each, item: f1, targetPerPet, tray, petOrder, petItems: Array.from({ length: pets }, () => []), counts: Array(pets).fill(0) };
    }
  } else {
    const modes = ['legs', 'ears', 'legs', 'add'];
    const mode = modes[(n + offset) % modes.length];
    let groups = [], key = 0;
    if (mode === 'legs') {
      const pool = shuffle(ANIMALS.slice());
      if (level === 0) {
        const a = pool[0];
        groups = [{ a, count: 1 }];
        key = a.legs;
      } else if (level === 1) {
        const a = pool.find(x => x.legs > 0), b = pool.find(x => x.id !== a.id);
        groups = [{ a, count: 1 }, { a: b, count: 1 }];
        key = a.legs + b.legs;
      } else {
        const a = pool.find(x => x.legs === 4), b = pool.find(x => x.legs === 2);
        const c1 = 1 + (n % 2), c2 = 1 + ((n + 1) % 2);
        groups = [{ a, count: c1 }, { a: b, count: c2 }];
        key = a.legs * c1 + b.legs * c2;
      }
    } else if (mode === 'ears') {
      const useWings = (n + offset) % 2 === 1;
      const pool = shuffle(ANIMALS.filter(x => useWings ? x.wings > 0 : x.ears > 0));
      const a = pool[0], c1 = level === 0 ? 1 : (1 + (n % 2));
      if (level === 2 && pool[1]) {
        groups = [{ a, count: 1 }, { a: pool[1], count: 2 }];
        key = (useWings ? a.wings : a.ears) + (useWings ? pool[1].wings : pool[1].ears) * 2;
      } else {
        groups = [{ a, count: c1 }];
        key = (useWings ? a.wings : a.ears) * c1;
      }
      data = { mode: useWings ? 'wings' : 'ears', groups, key, options: picks(key) };
      draw(); return;
    } else {
      const pool = shuffle(ANIMALS.slice());
      const c1 = 1 + (n % (level + 2)), c2 = 1 + ((n + offset) % 2);
      groups = [{ a: pool[0], count: c1 }, { a: pool[1], count: c2 }];
      key = c1 + c2;
    }
    data = { mode, groups, key, options: picks(key) };
  }
  draw();
}

const shape = (s, color, cls = '') => art(['<circle cx="80" cy="75" r="58"', '<rect x="26" y="21" width="108" height="108" rx="13"', '<path d="M80 12L148 133H12Z"'][s] + ' fill="' + color + '"/>', cls);
const paint = ['#ff695d', '#429be7', '#ffce38'];
function sortItem(i, bin) {
  const s = level === 0 ? (bin ? 0 : (step + n) % 3) : i;
  const color = level === 0 ? paint[i] : bin ? '#fff9dc' : paint[(step + n + offset) % 3];
  return shape(s, color, bin ? '' : 'big');
}
function prompt(t, clipKey = '') {
  $('title').textContent = t;
  if (clipKey) curQ = { clip: clipKey, text: t };
  const rq = $('repeat-q');
  if (rq) rq.hidden = !clipKey;
}
function buttons(items, html, label, act) {
  choices.innerHTML = '';
  items.forEach(i => {
    const b = document.createElement('button');
    b.innerHTML = html(i);
    b.setAttribute('aria-label', label(i));
    b.onclick = () => { if (!busy) act(i, b); };
    choices.append(b);
  });
}

function draw() {
  clear(); setup(); stars(n);
  const sl = $('stage-levels');
  if (sl) {
    sl.innerHTML = levels().map((v, i) => '<button type="button" aria-pressed="' + (i === level) + '" class="' + (i === level ? 'picked' : '') + '">' + v + '</button>').join('');
    Array.from(sl.children).forEach((b, i) => b.onclick = () => {
      if (busy || i === level) return;
      level = i; save(); tone(430 + i * 85); start();
    });
  }
  choices.style.display = '';
  $('stop').textContent = Math.min(4, n + 1) + ' / 4';
  $('reset').textContent = tr('↻ Start over', '↻ 重新开始');
  $('hint').textContent = game === 0 ? tr('▶ Play pattern', '▶ 听规律') : tr('✦ Hint', '✦ 提示');
  $('hint').hidden = n === 4;
  line.hidden = document.querySelector('.track').hidden = game !== 0 || n === 4;
  board.hidden = !line.hidden;
  line.innerHTML = board.innerHTML = choices.innerHTML = '';
  if (n === 4) {
    prompt(tr('Four stars!', '拿到四颗星啦！')); board.innerHTML = imgTag(PETS[offset % PETS.length], '', '180px');
    msg.textContent = tr('Great teamwork!', '合作愉快！');
    speakClipOrTts('win_stars', tr('Yay! You got four stars!', '太厉害了！拿到四颗星啦！'));
    choices.innerHTML = '<button class=next>' + tr('Play again', '再玩一次') + '</button><button class=next>' + tr('Games', '选游戏') + '</button>';
    choices.firstChild.onclick = () => { offset = (offset + 1) % 5; start(); };
    choices.lastChild.onclick = home;
    return;
  }
  const d = data;
  if (game === 0) {
    prompt(tr('What comes next?', '下一个是什么？'), 'q_pattern');
    if (n === 0) speakClipOrTts('q_pattern', tr('What comes next?', '下一个是什么？'));
    line.className = level ? 'in long' : 'in';
    line.innerHTML = locoImg + seq.slice(0, -1).map(i => '<div class=car>' + colorDot(i) + '</div>').join('') + '<div class=car id=hole>?</div>';
    msg.textContent = tr('Tap or drag a colour to the train', '点一点，或把颜色拖上火车');
    buttons(d.options, colorDot, i => colorNames()[i], guess);
    Array.from(choices.children).forEach((b, i) => dragFruit(b, d.options[i]));
  } else if (game === 1) {
    prompt(tr('How many more?', '还差几个？'), 'q_balance');
    if (n === 0) speakClipOrTts('q_balance', tr('How many more to balance?', '右边添几个才能平衡？'));
    const pile = (x, it) => gridItems(x, it);
    if (d.equiv) {
      const eqHtml = '<div class="eq-badge">1 ' + icon(d.bigItem) + ' = 2 ' + icon(d.smallItem) + '</div>';
      board.innerHTML = eqHtml + '<div id=pivot></div><div id=beam><div>' + pile(d.left, d.bigItem) + '</div><div>' + pile(d.have, d.smallItem) + '</div></div><div class="beam-nums"><span>' + d.left + '</span><span id="beam-r-num">' + d.have + '</span></div>';
      msg.textContent = tr('Add strawberries to balance the seesaw', '右边添几颗草莓才能平衡？');
    } else {
      board.innerHTML = '<div id=pivot></div><div id=beam><div>' + pile(d.left, d.item) + '</div><div>' + pile(d.left - d.key, d.item) + '</div></div><div class="beam-nums"><span>' + d.left + '</span><span id="beam-r-num">' + (d.left - d.key) + '</span></div>';
      msg.textContent = tr('Add ' + fruitPlural()[d.item] + ' to balance the seesaw', '右边添几' + fruitPlural()[d.item] + '才能平衡？');
    }
    buttons(d.options, String, String, guess);
  } else if (game === 2) {
    prompt(tr('How many are hiding?', '藏了几个？'), 'q_mystery');
    if (n === 0) speakClipOrTts('q_mystery', tr('How many are hiding?', '盒子里藏了几个？'));
    board.innerHTML = '<strong class=total>' + d.total + '</strong><strong>=</strong><div class=stack><b>' + (d.total - d.key) + '</b><div class=stack-box>' + gridItems(d.total - d.key, d.item) + '</div></div><strong>+</strong>' + gift;
    msg.textContent = tr(d.total + ' ' + fruitPlural()[d.item] + ' in all', '一共有 ' + d.total + ' ' + fruitPlural()[d.item]);
    buttons(d.options, String, String, guess);
  } else if (game === 3) {
    prompt(tr('Share equally', '大家一样多'), 'q_share');
    if (n === 0 && step === 0) speakClipOrTts('q_share', tr('Share equally with friends!', '分给小动物，大家一样多！'));
    const petNames = { cat: tr('Cat', '猫'), bunny: tr('Bunny', '兔子'), bear: tr('Bear', '小熊'), panda: tr('Panda', '熊猫') };
    const leftCount = d.tray.length;
    const countOf = (arr, v) => arr.filter(x => x === v).length;
    const giveTo = (i, trayIdx) => {
      if (busy) return;
      const itemVal = d.tray[trayIdx];
      const maxForItem = (d.targetPerPet && d.targetPerPet[itemVal]) || d.each;
      if (d.counts[i] >= d.each || countOf(d.petItems[i], itemVal) >= maxForItem) {
        tone(260);
        hint();
        return;
      }
      d.tray.splice(trayIdx, 1);
      d.petItems[i].push(itemVal);
      d.counts[i]++; step++; tone(430 + i * 95); draw(); board.children[i].classList.add('pop');
      if (step === d.pets * d.each) win();
    };
    board.innerHTML = d.counts.map((v, i) => '<div class=pet><div class=pet-head>' + imgTag(d.petOrder[i], 'pet-img') + '<em>' + v + '</em></div><div class=pet-items>' + d.petItems[i].map(icon).join('') + '</div></div>').join('');
    msg.textContent = tr('Drag each fruit to a friend', '把水果拖给小动物分一分');
    choices.innerHTML = '<div class="share-tray"><div class="share-count">' + tr('Left: ', '还剩 ') + leftCount + tr('', ' 个') + '</div><div class="apples">' + d.tray.map(it => '<div class="tray-fruit">' + icon(it) + '</div>').join('') + '</div></div>';
    Array.from(board.children).forEach((p, i) => {
      p.setAttribute('aria-label', petNames[d.petOrder[i]] + ' ' + d.counts[i]);
    });
    Array.from(choices.querySelectorAll('.tray-fruit')).forEach((el, trayIdx) => {
      el.ondragstart = () => false;
      el.onpointerdown = e => {
        if (busy || drag) return;
        e.preventDefault();
        const clone = el.firstElementChild.cloneNode(true);
        clone.classList.add('fly');
        clone.style.cssText = 'position:fixed;width:82px;height:82px;pointer-events:none;z-index:50;left:' + (e.clientX - 41) + 'px;top:' + (e.clientY - 41) + 'px';
        document.body.append(clone);
        drag = { el: clone, x: e.clientX, y: e.clientY, b: el, trayIdx };
        const findHit = (cx, cy) => {
          let hit = -1;
          Array.from(board.children).forEach((p, idx) => {
            const r = p.getBoundingClientRect();
            if (cx >= r.left - 18 && cx <= r.right + 18 && cy >= r.top - 18 && cy <= r.bottom + 18) hit = idx;
          });
          return hit;
        };
        const onMove = ev => {
          if (!drag) return;
          drag.el.style.left = (ev.clientX - 41) + 'px';
          drag.el.style.top = (ev.clientY - 41) + 'px';
          const h = findHit(ev.clientX, ev.clientY);
          Array.from(board.children).forEach((p, idx) => p.classList.toggle('drop-hot', idx === h));
        };
        const cleanup = () => {
          document.removeEventListener('pointermove', onMove);
          document.removeEventListener('pointerup', onUp);
          document.removeEventListener('pointercancel', onCancel);
          Array.from(board.children).forEach(p => p.classList.remove('drop-hot'));
          drag?.el.remove();
          drag = null;
        };
        const onCancel = () => cleanup();
        const onUp = ev => {
          if (!drag) return;
          const idxDrop = drag.trayIdx;
          const hit = findHit(ev.clientX, ev.clientY);
          cleanup();
          if (hit >= 0) giveTo(hit, idxDrop);
        };
        document.addEventListener('pointermove', onMove);
        document.addEventListener('pointerup', onUp);
        document.addEventListener('pointercancel', onCancel);
      };
    });
  } else {
    const qMap = {
      legs: tr('How many legs in all?', '一共有几条腿？'),
      ears: tr('How many ears in all?', '一共有几只耳朵？'),
      wings: tr('How many wings in all?', '一共有几只翅膀？'),
      add: tr('How many animals in all?', '一共有几只小动物？')
    };
    const qClipMap = { legs: 'q_legs', ears: 'q_ears', wings: 'q_wings', add: 'q_animals' };
    prompt(qMap[d.mode], qClipMap[d.mode]);
    speakClipOrTts(qClipMap[d.mode], qMap[d.mode]);
    const renderGrp = g => {
      const name = tr(g.a.en, g.a.zh);
      return '<div class="animal-grp"><div class="animal-pics">' + repeat(g.count, animalImg(g.a.id)) + '</div><div class="animal-lbl">' + g.count + ' × ' + name + '</div><div class="animal-dots" data-hint></div></div>';
    };
    board.innerHTML = '<div class="animal-eq">' + d.groups.map(renderGrp).join('<strong>+</strong>') + '</div>';
    msg.textContent = tr('Count carefully and tap the number', '仔细数一数，点出正确的数字');
    buttons(d.options, String, String, guess);
  }
}

function dragFruit(b, i) {
  b.onclick = e => { if (!busy && !e.detail) guess(i, b); };
  b.onpointerdown = e => {
    if (busy || drag) return;
    b.setPointerCapture(e.pointerId);
    const el = b.firstChild.cloneNode(true);
    el.classList.add('fly'); el.style.width = '75px'; el.style.visibility = 'hidden';
    document.body.append(el);
    drag = { el, x: e.clientX, y: e.clientY, b };
  };
  b.onpointermove = e => {
    if (drag?.b !== b) return;
    Object.assign(drag.el.style, { visibility: 'visible', left: e.clientX - 37 + 'px', top: e.clientY - 50 + 'px' });
  };
  b.onpointercancel = () => { drag?.el.remove(); drag = null; };
  b.onpointerup = e => {
    if (drag?.b !== b) return;
    const r = line.getBoundingClientRect(), tap = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 20;
    b.onpointercancel();
    if (tap || e.clientY >= r.top - 40 && e.clientY <= r.bottom + 25) guess(i, b);
  };
}

function replay() {
  if (busy || n === 4) return;
  busy = true;
  msg.textContent = tr('Watch the colours bounce…', '看颜色跳一跳…');
  seq.slice(0, -1).forEach((x, j) => later(() => {
    const c = line.children[j + 1];
    c.classList.add('up');
    tone([440, 523, 587, 659, 750, 880][x]);
    later(() => c.classList.remove('up'), 520);
  }, j * 540));
  later(() => {
    busy = false;
    msg.textContent = tr('Your turn! Which colour is next?', '轮到你啦！下一个是什么颜色？');
  }, (seq.length - 1) * 540 + 40);
}

function hint() {
  if (busy || n === 4) return;
  if (!game) { replay(); return; }
  const t = tr(['', 'Count up from the smaller number', 'Count from the visible ones to the total', 'Give one to the friend with the fewest', 'Count the dots on each animal!'], ['', '从小的数往上数', '从看得见的数到总数', '先给最少的小动物', '数一数每只动物的小脚印！'])[game];
  const hClip = ['', 'h_balance', 'h_mystery', 'h_share', 'h_animal'][game];
  msg.textContent = t; speakClipOrTts(hClip, t);
  if (game === 4) {
    Array.from(board.querySelectorAll('.animal-grp')).forEach((el, idx) => {
      const g = data.groups[idx];
      const per = data.mode === 'legs' ? g.a.legs : data.mode === 'ears' ? g.a.ears : data.mode === 'wings' ? g.a.wings : 1;
      const dot = data.mode === 'legs' ? '🐾' : data.mode === 'ears' ? '👂' : data.mode === 'wings' ? '🪽' : '⭐';
      const hintEl = el.querySelector('[data-hint]');
      if (hintEl) hintEl.textContent = per === 0 ? '0' : (dot.repeat(per) + ' × ' + g.count);
    });
  }
  const b = game === 3 ? board.children[data.counts.indexOf(Math.min(...data.counts))] : choices.children[data.options.indexOf(data.key)];
  b.classList.add('assist'); later(() => b.classList.remove('assist'), 1700);
}

function guess(i, b) {
  if (busy) return;
  if (i !== data.key) { playWrongSfx(); hint(); return; }
  if (game === 0) {
    const h = $('hole'); h.removeAttribute('id'); h.innerHTML = colorDot(i); h.classList.add('up');
  } else if (game === 1) {
    $('beam').classList.add('flat');
    const rn = $('beam-r-num');
    if (data.equiv) {
      $('beam').lastChild.innerHTML = gridItems(data.totalSmall, data.smallItem);
      if (rn) rn.textContent = String(data.totalSmall);
    } else {
      $('beam').lastChild.innerHTML = $('beam').firstChild.innerHTML;
      if (rn) rn.textContent = String(data.left);
    }
  } else if (game === 2) {
    board.lastChild.outerHTML = '<div class="stack pop"><b>' + i + '</b><div class=stack-box>' + gridItems(i, data.item) + '</div></div>';
  }
  win();
}

function win() {
  busy = true;
  stars(n + 1);
  if (!roundWon) {
    roundWon = true;
    totalStars++;
    try { localStorage.setItem('lm-stars', String(totalStars)); } catch {}
    renderTotalStars();
  }
  playCorrectSfx();
  msg.textContent = tr(['All aboard!', 'Perfect balance!', 'You found them!', 'Everyone has the same!', 'Super counter!'], ['出发啦！', '平衡啦！', '找到了！', '大家一样多！', '数得真准！'])[game];
  speakClipOrTts('win_' + game, msg.textContent);
  for (let j = 0; j < 22; j++) {
    const p = document.createElement('span');
    p.className = 'fly'; p.setAttribute('aria-hidden', 'true'); p.textContent = '★';
    p.style.cssText = 'left:50%;top:45%;color:' + ['#ffb631', '#f26959', '#27b39d'][j % 3];
    document.body.append(p);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      p.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + (Math.random() * 90 - 45) + 'vw,' + (Math.random() * 60 - 40) + 'vh) rotate(250deg)', opacity: 0 }], 1050);
    }
    later(() => p.remove(), 1050);
  }
  if (!game) later(() => { line.classList.add('out'); tone(850, .36); }, 950);
  later(() => { n++; if (n === 4) draw(); else round(); }, game ? 1650 : 2250);
}

$('home').onclick = home;
$('reset').onclick = start;
$('hint').onclick = hint;
$('lang').onclick = () => { if (!busy) { zh = !zh; save(); game < 0 ? home() : draw(); } };
$('sound').onclick = () => { on = !on; save(); setup(); window.speechSynthesis?.cancel(); tone(620); };
if ($('music-toggle')) $('music-toggle').onclick = () => { musicOn = !musicOn; save(); setup(); };
if ($('repeat-q')) $('repeat-q').onclick = () => {
  if (!curQ.clip) return;
  const rq = $('repeat-q');
  rq.classList.remove('pop'); void rq.offsetWidth; rq.classList.add('pop');
  speakClipOrTts(curQ.clip, curQ.text);
};

const settingsModal = $('settings-modal');
if ($('settings-btn') && settingsModal) {
  const syncVoiceBtns = () => {
    document.querySelectorAll('.voice-opt').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.voice === voiceMode));
    });
    const tEl = $('settings-title'), vEl = $('voice-sec-lbl');
    if (tEl) tEl.textContent = tr('⚙️ Settings', '⚙️ 设置');
    if (vEl) vEl.textContent = tr('VOICE', '语音声音');
  };
  $('settings-btn').onclick = () => { syncVoiceBtns(); settingsModal.hidden = false; };
  $('settings-close').onclick = () => { settingsModal.hidden = true; };
  document.querySelectorAll('.voice-opt').forEach(b => {
    b.onclick = () => {
      voiceMode = b.dataset.voice;
      save();
      syncVoiceBtns();
      speakClipOrTts('win_0', tr('Great job!', '真棒！'));
    };
  });
}
const starModal = $('star-modal');
if ($('star-pill') && starModal) {
  $('star-pill').onclick = () => {
    $('star-modal-count').textContent = String(totalStars);
    $('star-modal-title').innerHTML = '⭐ <span id="star-modal-count">' + totalStars + '</span> ' + tr('Stars', '颗星星');
    $('star-modal-sub').textContent = tr('Reset all collected stars on this device?', '要清零这台设备上的星星记录吗？');
    $('star-modal-confirm').hidden = true;
    starModal.hidden = false;
  };
  $('star-modal-close').onclick = () => { starModal.hidden = true; };
  $('star-reset-ask').onclick = () => { $('star-modal-confirm').hidden = false; };
  $('star-reset-no').onclick = () => { $('star-modal-confirm').hidden = true; };
  $('star-reset-yes').onclick = () => {
    totalStars = 0;
    try { localStorage.setItem('lm-stars', '0'); } catch {}
    renderTotalStars();
    $('star-modal-confirm').hidden = true;
    starModal.hidden = true;
  };
}

home();
})();
