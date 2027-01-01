(() => {
const $ = id => document.getElementById(id), line = $('line'), choices = $('choices'), msg = $('msg');
const fruit = [
  '<path fill="#ff5346" d="M50 31C0 7 2 77 32 90Q42 94 50 89Q66 98 78 81C100 46 81 15 50 31Z"/><path d="M49 31Q49 17 41 10"/><path fill="#79c83c" d="M50 24Q51 3 77 8Q74 26 50 24"/>',
  '<path fill="#ffda37" d="M68 10L80 8L83 26Q105 94 14 85L7 74Q79 63 68 10Z"/><path fill="none" stroke="#e8a12c" d="M30 77Q76 68 77 38"/>',
  '<path fill="#ff5561" d="M50 92Q-20 28 50 24Q120 28 50 92Z"/><path fill="#78c549" d="M47 20L55 7L59 21L81 17L67 30L73 42L52 33L30 43L34 29L22 18Z"/><path stroke="#fff5ae" d="M35 52v4m15-9v4m14 1v4M49 65v4"/>',
  '<circle cx="50" cy="56" r="36" fill="#ffa82c"/><path fill="#62bf52" d="M49 22Q57 0 81 10Q71 28 49 22"/>'
];
const icon = i => '<svg viewBox="0 0 100 100" stroke="#3c3540" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">' + fruit[i] + '<path stroke="white" opacity=".7" stroke-width="6" d="' + ['M24 49l3-6', 'M57 63l5-5', 'M29 44l1-1', 'M26 48l4-6'][i] + '"/></svg>';

let zh = false, on = true, musicOn = true, n = 0, busy = false, roundWon = false, seq, ctx, timers = [], drag, offset = 0;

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
  window.speechSynthesis?.cancel();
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
    localStorage.setItem('littlemath.v1', JSON.stringify({ level, zh, on, musicOn }));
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
const gift = art('<rect x="21" y="61" width="118" height="78" rx="12" fill="#ff6b62"/><path fill="#ffce4a" d="M80 52Q10 40 37 13Q62 -3 80 52Q98 -3 123 13Q150 40 80 52Z"/><rect x="12" y="47" width="136" height="31" rx="9" fill="#ff9480"/><path d="M68 47h24v92H68Z" fill="#ffdb54"/><path d="M73 94q0-8 8-8t7 9q0 4-8 9v4m0 10v1" fill="none"/>', 'box');
const scale = art('<path fill="#ffb443" d="M79 80l33 54H47Z"/><path stroke-width="13" d="M14 89h132"/><circle cx="80" cy="92" r="10" fill="#fff"/><rect x="14" y="42" width="46" height="40" rx="9" fill="#ff7767"/><circle cx="122" cy="58" r="24" fill="#49c6b2"/><path d="M30 61h1m12 0h1m70-4h1m14 0h1"/>');
const cat = art('<path fill="#ffb940" d="M22 68L23 11L58 32Q80 26 102 32L137 11L138 68Q145 118 80 118Q15 118 22 68Z"/><path d="M50 59v6m60-6v6M69 72q11 17 22 0" fill="none"/><path stroke="#ff8065" stroke-width="9" d="M32 75h11m74 0h11"/><path fill="#ff6055" d="M80 91C24 67 43 151 80 138C117 151 136 67 80 91Z"/><path fill="#74bf58" d="M80 91Q84 68 106 76Q100 91 80 91Z"/><circle cx="40" cy="111" r="16" fill="#fff2cf"/><circle cx="120" cy="111" r="16" fill="#fff2cf"/>');
const basket = art('<circle cx="43" cy="53" r="27" fill="#f76655"/><path d="M65 55L86 9L113 55Z" fill="#ffcd3a"/><rect x="94" y="31" width="48" height="46" rx="8" fill="#54c6bb"/><path fill="#e99948" d="M19 67H141L125 134H35Z"/><rect x="9" y="59" width="142" height="22" rx="9" fill="#ffcc70"/><path d="M57 97v19m23-19v19m23-19v19"/>');
const pictures = [$('loco').innerHTML, scale, gift, cat, basket];
const names = () => tr(['Pattern Train', 'Balance It', 'Mystery Box', 'Share Fruit', 'Sort It'], ['规律小火车', '平衡跷跷板', '神秘礼盒', '分水果', '分类小篮子']);
const levels = () => tr(['Easy', 'Medium', 'Hard'], ['简单', '中等', '困难']);
const fruits = () => tr(['Apple', 'Banana', 'Strawberry', 'Orange'], ['苹果', '香蕉', '草莓', '橙子']);

function setup() {
  const isHome = game < 0;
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
  $('home').setAttribute('aria-label', tr('Home', '首页'));
  $('top-title').textContent = isHome ? 'Little Math' : names()[game];
  renderTotalStars();
  syncMusic();
}

function home() {
  clear();
  game = -1;
  setup();
  menu.innerHTML = '<div id="brand"><img id="logo" src="kitten.png" alt=""><h1>Little Math<span>小小数学</span></h1></div><div id="levels">' + levels().map((v, i) => '<button aria-pressed="' + (i === level) + '" class="' + (i === level ? 'picked' : '') + '">' + v + '</button>').join('') + '</div><div id="tiles">' + names().map((v, i) => '<button class="tile"><div class="art" style="--bg:' + ['#a6e4ff', '#a7ecd3', '#ffdf80', '#ffcbb6', '#d4c6ff'][i] + '">' + pictures[i] + '</div>' + v + '</button>').join('') + '</div>';
  Array.from($('levels').children).forEach((b, i) => b.onclick = () => { level = i; save(); tone(430 + i * 85); home(); });
  Array.from($('tiles').children).forEach((b, i) => b.onclick = () => { game = i; offset = Math.floor(Math.random() * 4); start(); });
}

const shuffle = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const repeat = (k, html) => html.repeat(k);
const picks = k => shuffle([k, ...shuffle([k - 1, k + 1, k + 2, k - 2].filter(x => x > 0)).slice(0, level + 1)]);

function start() { n = 0; round(); }

function round() {
  step = 0;
  roundWon = false;
  const r = (n + offset) % 4;
  if (game === 0) {
    const pattern = [['01', '10', '02', '21'], ['001', '011', '012', '022'], ['0120', '0012', '0112', '0122']][level][n];
    const count = [4, 6, 8][level] + (level && n % 2 ? 1 : 0);
    seq = Array.from({ length: count + 1 }, (_, i) => (+pattern[i % pattern.length] + r) % 4);
    data = { key: seq.at(-1), options: shuffle([...new Set(seq)]) };
  } else if (game === 1) {
    const left = [2, 4, 7][level] + r % [2, 3, 4][level], key = 1 + (n + offset) % Math.min(left, 2 + 2 * level);
    data = { left, key, options: picks(key) };
  } else if (game === 2) {
    const total = [3, 5, 7][level] + n, key = 1 + r % Math.min(total - 1, 2 + level);
    data = { total, key, options: shuffle([key, ...shuffle(Array.from({ length: total - 1 }, (_, i) => i + 1).filter(x => x !== key)).slice(0, level + 1)]) };
  } else if (game === 3) {
    const pets = 2 + level, each = 1 + ((n + offset) % (2 + level));
    data = { pets, each, counts: Array(pets).fill(0) };
  } else {
    const size = level === 2 ? 3 : 2;
    data = { options: shuffle(Array.from({ length: size }, (_, i) => i)), items: shuffle(Array.from({ length: 3 + level }, (_, i) => i % size)) };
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
function prompt(t) { $('title').textContent = t; }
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
  choices.style.display = '';
  $('stop').textContent = levels()[level] + '  •  ' + Math.min(4, n + 1) + ' / 4';
  $('reset').textContent = tr('↻ Start over', '↻ 重新开始');
  $('hint').textContent = game === 0 ? tr('▶ Play pattern', '▶ 听规律') : tr('✦ Hint', '✦ 提示');
  $('hint').hidden = n === 4;
  line.hidden = document.querySelector('.track').hidden = game !== 0 || n === 4;
  board.hidden = !line.hidden;
  line.innerHTML = board.innerHTML = choices.innerHTML = '';
  if (n === 4) {
    prompt(tr('Four stars!', '拿到四颗星啦！')); board.innerHTML = cat; board.firstChild.style.width = '180px';
    msg.textContent = tr('Great teamwork!', '合作愉快！');
    choices.innerHTML = '<button class=next>' + tr('Play again', '再玩一次') + '</button><button class=next>' + tr('Games', '选游戏') + '</button>';
    choices.firstChild.onclick = () => { offset = (offset + 1) % 4; start(); };
    choices.lastChild.onclick = home;
    return;
  }
  const d = data;
  if (game === 0) {
    prompt(tr('What comes next?', '下一个是什么？'));
    line.className = level ? 'in long' : 'in';
    line.innerHTML = $('loco').innerHTML + seq.slice(0, -1).map(i => '<div class=car>' + icon(i) + '</div>').join('') + '<div class=car id=hole>?</div>';
    msg.textContent = tr('Tap or drag a fruit to the train', '点一点，或把水果拖上火车');
    buttons(d.options, icon, i => fruits()[i], guess);
    Array.from(choices.children).forEach((b, i) => dragFruit(b, d.options[i]));
  } else if (game === 1) {
    prompt(tr('How many more?', '还差几个？'));
    const pile = x => repeat(x, icon(0)) + '<div>' + x + '</div>';
    board.innerHTML = '<div id=pivot></div><div id=beam><div>' + pile(d.left) + '</div><div>' + pile(d.left - d.key) + '</div></div>';
    msg.textContent = tr('Add apples to balance the seesaw', '右边添几个苹果才能平衡？');
    buttons(d.options, String, String, guess);
  } else if (game === 2) {
    prompt(tr('How many are hiding?', '藏了几个？'));
    board.innerHTML = '<strong class=total>' + d.total + '</strong><strong>=</strong><div class=stack>' + repeat(d.total - d.key, icon(2)) + '<b>' + (d.total - d.key) + '</b></div><strong>+</strong>' + gift;
    msg.textContent = tr(d.total + ' strawberries in all', '一共有 ' + d.total + ' 颗草莓');
    buttons(d.options, String, String, guess);
  } else if (game === 3) {
    prompt(tr('Share equally', '大家一样多'));
    board.innerHTML = d.counts.map((v, i) => '<div class=pet><span>' + ['🐱', '🐰', '🐻', '🐼'][i] + '</span><em>' + v + '</em>' + repeat(v, icon(0)) + '</div>').join('');
    msg.textContent = tr('Tap a friend to give an apple', '点小动物分苹果') + ' · ' + (d.pets * d.each - step) + tr(' left', ' 个待分');
    choices.innerHTML = '<div class="apples">' + repeat(d.pets * d.each - step, icon(0)) + '</div>';
    Array.from(board.children).forEach((p, i) => {
      p.tabIndex = 0; p.role = 'button'; p.style.cursor = 'pointer';
      p.setAttribute('aria-label', tr(['Cat', 'Bunny', 'Bear', 'Panda'], ['猫', '兔子', '小熊', '熊猫'])[i] + ' ' + d.counts[i]);
      p.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); p.click(); } };
      p.onclick = () => {
        if (busy) return;
        if (d.counts[i] >= d.each) { hint(); return; }
        d.counts[i]++; step++; tone(430 + i * 95); draw(); board.children[i].classList.add('pop');
        if (step === d.pets * d.each) win();
      };
    });
  } else {
    prompt(level ? tr('Match the shape', '找相同的形状') : tr('Match the colour', '找相同的颜色'));
    d.key = d.items[step]; board.innerHTML = sortItem(d.key, false);
    msg.textContent = tr('Tap the matching basket', '点对应的篮子') + ' · ' + (step + 1) + ' / ' + d.items.length;
    buttons(d.options, i => sortItem(i, true), i => (level ? tr(['Circle', 'Square', 'Triangle'], ['圆形', '正方形', '三角形']) : tr(['Red', 'Blue'], ['红色', '蓝色']))[i], guess);
    Array.from(choices.children).forEach(b => b.className = 'bin');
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
  msg.textContent = tr('Watch the fruit bounce…', '看水果跳一跳…');
  seq.slice(0, -1).forEach((x, j) => later(() => {
    const c = line.children[j + 1];
    c.classList.add('up');
    tone([440, 620, 540, 750][x]);
    later(() => c.classList.remove('up'), 520);
  }, j * 540));
  later(() => {
    busy = false;
    msg.textContent = tr('Your turn! Which fruit is next?', '轮到你啦！下一个是什么？');
  }, (seq.length - 1) * 540 + 40);
}

function hint() {
  if (busy || n === 4) return;
  if (!game) { replay(); return; }
  const t = tr(['', 'Count up from the smaller number', 'Count from the visible berries to the total', 'Give one to the friend with the fewest apples', level ? 'Look at the outline' : 'Look at the colour'], ['', '从小的数往上数', '从看得见的草莓数到总数', '先给苹果最少的小动物', level ? '看看轮廓' : '看看颜色'])[game];
  msg.textContent = t; speech(t);
  const b = game === 3 ? board.children[data.counts.indexOf(Math.min(...data.counts))] : choices.children[data.options.indexOf(data.key)];
  b.classList.add('assist'); later(() => b.classList.remove('assist'), 1700);
}

function guess(i, b) {
  if (busy) return;
  if (i !== data.key) { playWrongSfx(); hint(); return; }
  if (game === 0) {
    const h = $('hole'); h.removeAttribute('id'); h.innerHTML = icon(i); h.classList.add('up');
  } else if (game === 1) {
    $('beam').classList.add('flat'); $('beam').lastChild.innerHTML = $('beam').firstChild.innerHTML;
  } else if (game === 2) {
    board.lastChild.outerHTML = '<div class="stack pop">' + repeat(i, icon(2)) + '<b>' + i + '</b></div>';
  } else if (game === 4) {
    b.classList.add('pop'); tone(570); step++;
    if (step < data.items.length) { busy = true; later(draw, 430); return; }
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
  msg.textContent = tr(['All aboard!', 'Perfect balance!', 'You found them!', 'Everyone has the same!', 'All sorted!'], ['出发啦！', '平衡啦！', '找到了！', '大家一样多！', '分好啦！'])[game];
  speech(msg.textContent);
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

home();
})();
