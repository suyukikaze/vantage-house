/* =========================================================================
   景澜台 VANTAGE HOUSE — 主逻辑
   核心：一个叫 D 的变量（0 → 1）。页面往下的每一像素都在把它推高，
   而它同时控制着整站的颜色、噪点、楼层表、亮灯数、电梯和走廊里的东西。
   ========================================================================= */
(() => {
'use strict';

/* ---------------------------------------------------------------- utils */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

const hex2rgb = h => {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
};
const rgb2hex = a => '#' + a.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, t) => {
  const A = hex2rgb(a), B = hex2rgb(b);
  return rgb2hex(A.map((v, i) => v + (B[i] - v) * t));
};

/* ---------------------------------------------------------------- 状态 */
let LANG = 'zh';
let D = 0;            // 0 地面 → 1 底层
let inside = false;   // 已经"到家"
let T = null;         // 当前语言词典

/* ---------------------------------------------------------------- i18n */
const EN = {
  'nav.unit': 'Units', 'nav.amenity': 'Facilities', 'nav.floors': 'Floors', 'nav.rent': 'Rent', 'nav.cta': 'Book a tour',
  'sound.off': '♪ Sound on', 'sound.on': '♪ Sound off',

  'hero.badge': 'Ready',
  'hero.pill': 'Autumn 2026 · Three units left',
  'hero.h1': 'Above the city,<br><em>quietly.</em>',
  'hero.lead': 'Vantage House sits on the high ground south of the old town. Twenty-four floors, four hundred and twelve homes, eleven minutes on foot to the metro. We do not advertise. We simply leave the door open.',
  'hero.cta1': 'Book a tour →', 'hero.cta2': 'See the units',
  'hero.tiny1': 'Weekdays 10:00–18:00. No appointment needed. ',
  'hero.tiny2': 'Someone will meet you downstairs',
  'hero.tiny3': '.',
  'hero.facade': 'SOUTH ELEVATION · NIGHT', 'hero.lit': 'windows lit', 'hero.f1': 'floors', 'hero.f2': 'homes',
  'hero.f3': 'completed', 'hero.f4': 'to the metro', 'hero.scroll': 'DOWN',

  'unit.kick': 'Units',
  'unit.h2': 'We only do three things.<br>Light, quiet, and not disturbing you.',
  'unit.lead': 'Every home faces south. The walls are forty centimetres thick. You will not hear your neighbours, and they will not hear you.',
  'unit.c1t': 'Light', 'unit.c1p': 'Full-height south windows. Five hours forty minutes of direct sun at the winter solstice. Curtain tracks already fitted.',
  'unit.c2t': 'Quiet', 'unit.c2p': 'Forty-centimetre shear walls, double-glazed. Close the window and the street cannot hear you.',
  'unit.c3t': 'Access', 'unit.c3p': 'Three doors: lobby, lift, front door. Only you can open the third one.',
  'unit.s1': 'Ceiling height', 'unit.s2': 'Efficiency', 'unit.s3': 'Parking ratio', 'unit.s4': 'Service charge',

  'amenity.kick': 'Shared space', 'amenity.h2': 'Everything you need<br>is downstairs.',
  'amenity.lead': 'Pool, gym, screening room, shared kitchen. Open 6:00–23:00, all year. No booking required.',
  'amenity.a1t': 'Heated pool', 'amenity.a1p': '25 metres, 1.2 metres deep, 28°C. Drained and refilled daily.',
  'amenity.a2t': 'Gym', 'amenity.a2p': '6:00–23:00. Fully equipped, camera covered — for your safety.',
  'amenity.a3t': 'Screening room', 'amenity.a3p': 'Twelve seats. Screenings every Wednesday. The duty manager chooses the film.',
  'amenity.a4t': 'Shared kitchen', 'amenity.a4p': 'Hob, oven, one long table. The neighbours will come.',

  'security.kick': 'Security', 'security.h2': 'Every corner<br>is being watched.',
  'security.lead': 'Lobby, lifts, garage, basement corridors. Recorded twenty-four hours a day, kept for thirty.',
  'security.label': 'B1 · BASEMENT CORRIDOR', 'security.motion': 'MOTION DETECTED',
  'security.cap': 'Sample footage · not this building',
  'security.aside': 'We do not call it surveillance. We call it looking after you.',

  'day.kick': 'A day here', 'day.h2': 'Your day begins<br>with the lift.',
  'day.lead': 'At 7:10 the lift is already waiting. It knows you are leaving before you do.',
  'day.t1': 'The lift returns to the ground floor by itself. Nobody called it.',
  'day.t2': 'You go down. The doors are already open.',
  'day.t3': 'The concierge says good morning. He said it yesterday too.',
  'day.t4': 'You come back. The corridor light is already on.',
  'day.t5': 'The lift goes up. Nobody pressed anything.',
  'day.t6': 'The lift stops on the fourth floor. This building has no fourth floor.',
  'day.week': 'This week', 'day.b1': 'Lift journeys', 'day.b2': 'With nobody inside',
  'day.b3': 'Hours you spent here', 'day.b4': 'Someone pressed your floor',

  'res.kick': 'Residents', 'res.h2': 'Hear from the people who live here.',
  'res.lead': 'We charge no agency fee. Nobody wants to leave.',
  'res.q1': '“The management is excellent. I came back from two weeks away and the flat was clean.”',
  'res.q2': '“The soundproofing is unreal. I practise drums at home and no neighbour has ever complained. They have never said anything at all.”',
  'res.q3': '“I have lived here for five years. I have never once gone downstairs.”',
  'res.n1': 'Ms Zhang', 'res.m1': '12F · since 2019',
  'res.n2': 'Mr Chen', 'res.m2': '08F · since 2021',
  'res.n3': 'A resident', 'res.m3': 'Floor unknown',
  'res.fine': 'Reviews written by the management office',

  'num.kick': 'Vantage House', 'num.h2': 'Some numbers.',  'num.s1': 'homes', 'num.s1m': 'currently occupied',
  'num.s2': 'floors', 'num.s2m': 'above ground, plus three below',
  'num.s3': 'lifts', 'num.s3m': 'rated to 1050 kg',
  'num.s4': 'move-outs', 'num.s4m': 'since 2016',
  'num.l1': 'Now', 'num.l2': 'You have been in this building for',

  'fl.kick': 'Floor guide', 'fl.h2': 'Pick a floor.',
  'fl.lead': 'Tap a floor to see what it is used for now.',

  'rent.kick': 'Rent', 'rent.h2': 'Three kinds of lease', 'rent.aside': '.',
  'rent.p1': 'Standard', 'rent.p1d': 'One year, two months deposit.', 'rent.mo': '/ month',
  'rent.p1l1': 'Furnished', 'rent.p1l2': 'You may leave', 'rent.p1l3': 'Parcel collection', 'rent.p1c': 'Book a viewing',
  'rent.p2': 'Long lease', 'rent.p2d': 'Three years, one month deposit.',
  'rent.p2l1': 'Service charge and parking included', 'rent.p2l2': 'You may leave', 'rent.p2l3': 'Priority viewings', 'rent.p2c': 'Book a viewing',
  'rent.p3': 'Indefinite', 'rent.p3amt': 'Ask us', 'rent.p3d': 'No contract required.',
  'rent.p3l1': 'You may not leave', 'rent.p3l2': 'You may not move', 'rent.p3l3': 'We will always keep a room for you', 'rent.p3c': 'I will stay',
  'rent.note1': '* Notice of termination must be given thirty days in writing.',
  'rent.note2': ' The application window is closed.',

  'desk.kick': 'Front desk', 'desk.h2': 'Meet the man on duty.',
  'desk.lead': 'Wang Jianguo. He has worked here a long time. He does not remember which year he started.',
  'desk.r1': 'Day shift 06:00–14:00', 'desk.r2': 'Night shift 14:00–06:00',
  'desk.r3': 'Never a day off', 'desk.r4': 'Just outside',
  'desk.aside': 'He arranges the rota himself.',

  'faq.kick': 'Questions', 'faq.h2': 'Frequently asked.',
  'faq.q1': 'Why does the lift go up to the fourth floor at night?', 'faq.a1': 'Because there is a button for the fourth floor.',
  'faq.q2': 'May I keep a pet?', 'faq.a2': 'Yes. They adapt to this place faster than you do.',
  'faq.q3': 'Why are the corridor lights only ever half on?', 'faq.a3': 'So that you see the half you are supposed to see.',
  'faq.q4': 'What if I lose my key card?', 'faq.a4': 'You will not need a new one. It remembers you.',
  'faq.q5': 'How do I end my lease?', 'faq.a5': 'You do not end it. You simply stop coming out.',

  'tour.kick': 'Visit', 'tour.h2': 'Come and see.<br>We will be waiting downstairs.',
  'tour.name': 'Name', 'tour.phone': 'Phone', 'tour.known': 'We already know',
  'tour.time': 'When', 'tour.o1': 'Tonight', 'tour.o2': 'Now', 'tour.o3': 'I am already here',
  'tour.submit': 'I have arrived',

  'deep.1': 'You have arrived.', 'deep.2': 'There is no floor plan for this.', 'deep.3': 'But someone has been living here.',
  'deep.4': 'He never ended his lease.', 'deep.5': 'He has kept a light on for you.', 'deep.inside': 'You are home.',

  'foot.copy': '© 2026 Vantage House Estates Ltd. Company, persons and events are fictional.',
  'foot.disclaimer': 'All images and footage are illustrative and do not represent the actual building.',
  'foot.top': '↑ Back to the surface'
};

/* JS 里动态生成的文案 */
const TXT = {
  zh: {
    titleA: '景澜台 VANTAGE HOUSE — 在城市之上',
    titleB: '景澜台 — 楼层导览',
    titleC: '景澜台 — 正在下行',
    titleD: '景澜台 — 你在 B2',
    titleE: '别往下滚',
    titleF: '你已经到了',
    titleHidden: '别走。',
    'nav.unit': '你那间', 'nav.amenity': '不必出去', 'nav.floors': '继续往下', 'nav.rent': '已经付清', 'nav.cta': '不用预约',
    whisper: ['别停。', '上面在下雨。', '你还没到。', '有人在等你。', '电梯在动了。'],
    lift: [
      [0.00, '', '门已关闭。'],
      [0.11, '', '正在下行。'],
      [0.22, '', '你按的是一层。'],
      [0.33, 'warn', '电梯没有停。'],
      [0.45, 'warn', '有人在里面按了 B4。'],
      [0.57, 'red', '这栋楼没有 B4。'],
      [0.69, 'red', '门缝里有风。'],
      [0.80, 'red', '楼层显示坏了。'],
      [0.90, 'red', '到了。']
    ],
    toastBack: '你离开了 {s} 秒。我们一直在等。',
    formOk: '门开了。请进。',
    formEmpty: '您什么都不必写。我们知道。',
    forever: '留下我',
    oneFloor: '电梯一次只走一层。',
    floorNone: '该层暂无房源。',
    floorGone: '该层不对外。',
    floorB4: '该楼层不存在。',
    end: '电梯坏了。',
    lit: '窗亮着'
  },
  en: {
    titleA: 'Vantage House — Above the city',
    titleB: 'Vantage House — Floor guide',
    titleC: 'Vantage House — Descending',
    titleD: 'Vantage House — You are on B2',
    titleE: 'Stop scrolling',
    titleF: 'You have arrived',
    titleHidden: 'Do not go.',
    'nav.unit': 'Your room', 'nav.amenity': 'Stay in', 'nav.floors': 'Go down', 'nav.rent': 'Already paid', 'nav.cta': 'No need to book',
    whisper: ['Do not stop.', 'It is raining up there.', 'You are not there yet.', 'Someone is waiting.', 'The lift is moving.'],
    lift: [
      [0.00, '', 'Doors closing.'],
      [0.11, '', 'Descending.'],
      [0.22, '', 'You pressed the ground floor.'],
      [0.33, 'warn', 'The lift does not stop.'],
      [0.45, 'warn', 'Someone inside pressed B4.'],
      [0.57, 'red', 'This building has no B4.'],
      [0.69, 'red', 'There is wind in the door gap.'],
      [0.80, 'red', 'The floor display has failed.'],
      [0.90, 'red', 'You are here.']
    ],
    toastBack: 'You were gone {s} seconds. We waited.',
    formOk: 'The door is open. Come in.',
    formEmpty: 'You do not need to write anything. We know.',
    forever: 'Keep me',
    oneFloor: 'The lift goes one floor at a time.',
    floorNone: 'Nothing available on this floor.',
    floorGone: 'Not open to residents.',
    floorB4: 'That floor does not exist.',
    end: 'The lift is broken.',
    lit: 'lit'
  }
};

/* 静态文案：中文写在 HTML 里（断网也能看），英文走 EN 表 */
const zhSource = new Map();
function captureZh() {
  $$('[data-t]').forEach(el => zhSource.set(el, el.textContent));
  $$('[data-th]').forEach(el => zhSource.set(el, el.innerHTML));
  $$('[data-tv]').forEach(el => zhSource.set(el, el.value));
}
function applyStatic() {
  if (LANG === 'zh') {
    zhSource.forEach((v, el) => {
      if (el.hasAttribute('data-tv')) el.value = v; else el.innerHTML = v;
    });
  } else {
    $$('[data-t]').forEach(el => { const k = el.dataset.t; if (EN[k]) el.textContent = EN[k]; });
    $$('[data-th]').forEach(el => { const k = el.dataset.th; if (EN[k]) el.innerHTML = EN[k]; });
    $$('[data-tv]').forEach(el => { const k = el.dataset.tv; if (EN[k]) el.value = EN[k]; });
  }
  root.lang = LANG === 'zh' ? 'zh-CN' : 'en';
  document.title = TXT[LANG].titleA;
  jitterFAQ();
}

function jitterFAQ() {
  $$('.jit').forEach(el => {
    const s = el.textContent;
    if (!s) return;
    el.innerHTML = [...s].map((c, i) => {
      const k = i / s.length;
      return `<span style="transform:translateY(${(Math.random() - .5) * 3.4 * k}px) rotate(${(Math.random() - .5) * 5 * (k + .2)}deg)">${c}</span>`;
    }).join('');
  });
}

/* ---------------------------------------------------------------- 元素 */
const secs = $$('[data-b]');
const nav = $('#nav'), rail = $('#rail'), railList = $('#railList');
const railFloor = $('#railFloor'), railDepth = $('#railDepth');
const grain = $('#grain'), vig = $('#vig'), scan = $('#scan');
const whisperEl = $('#whisper'), toastEl = $('#toast');
const liftFloorEl = $('#liftFloor'), liftArrow = $('#liftArrow'), liftDoors = $('#liftDoors');
const doorGlow = $('#doorGlow'), liftLogEl = $('#liftlog'), liftBtnsEl = $('#liftButtons');
const deepStage = $('#deepStage'), deepTexts = $$('#deepText p'), insideEl = $('#inside');
const camStatic = $('#camStatic'), motionEl = $('#motion'), camLabel = $('#camlabel');
const camSmudge = $('#camSmudge');
const camCap = $('#camcap'), camTime = $('#camtime');

/* ---------------------------------------------------------------- 立面 */
let windows = [], litCount = 0;
function buildElevation() {
  const W = 300, H = 520;
  const ground = 470, by = 30, floors = 24, fh = (ground - by) / floors;
  const bx = 86, bw = 128;
  let s = `<svg viewBox="0 0 ${W} ${H}" id="elev" role="img" aria-label="building elevation">`;

  s += `<defs>
    <linearGradient id="bldg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#332c26"/><stop offset=".55" stop-color="#1e1a17"/><stop offset="1" stop-color="#121010"/>
    </linearGradient>
    <linearGradient id="near" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a2948a" stop-opacity=".42"/><stop offset="1" stop-color="#a2948a" stop-opacity=".16"/>
    </linearGradient>
    <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity=".07"/>
      <stop offset=".4" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".22"/>
    </linearGradient>
  </defs>`;

  // 邻楼剪影：给高度一个参照
  s += `<rect x="12" y="424" width="62" height="${ground - 424}" fill="url(#near)" opacity=".75"/>`;
  s += `<rect x="226" y="442" width="62" height="${ground - 442}" fill="url(#near)" opacity=".75"/>`;
  for (let i = 0; i < 4; i++) {
    s += `<rect x="${22 + i * 13}" y="434" width="5" height="7" fill="#E8C295" opacity=".22"/>`;
    s += `<rect x="${236 + i * 13}" y="452" width="5" height="7" fill="#E8C295" opacity=".22"/>`;
  }

  // 楼体
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${ground - by}" fill="url(#bldg)" stroke="#3b332c" stroke-width=".7"/>`;
  // 屋顶
  s += `<rect x="${bx + 16}" y="${by - 7}" width="${bw - 32}" height="7" fill="#191512" stroke="#332c25" stroke-width=".5"/>`;

  // 窗户：五列，中间一列让给电梯核心筒
  const cols = 5, pad = 13, gap = 5;
  const winW = (bw - pad * 2 - gap * (cols - 1)) / cols;
  const winH = fh * .38;
  const tones = ['#EBC699', '#DCB183', '#C99A6C'];
  windows = [];
  for (let f = 0; f < floors; f++) {
    for (let c = 0; c < cols; c++) {
      if (c === 2) continue;
      const x = bx + pad + c * (winW + gap);
      const y = by + fh * .34 + f * fh;
      const thr = 0.02 + Math.pow(Math.random(), .7) * 0.95;
      const col = tones[Math.floor(Math.random() * tones.length)];
      windows.push({ x, y, w: winW, h: winH, thr, lit: true, col, litFill: col, flick: Math.random() < .05, phase: Math.random() * 9 });
      s += `<rect class="w" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${winW.toFixed(1)}" height="${winH.toFixed(1)}" fill="${col}"/>`;
    }
  }

  // 楼层线：让立面读起来是楼，不是条形码
  for (let f = 1; f < floors; f++) {
    const y = by + f * fh;
    s += `<line x1="${bx}" y1="${y.toFixed(1)}" x2="${bx + bw}" y2="${y.toFixed(1)}" stroke="#0b0908" stroke-width=".5" opacity=".55"/>`;
  }

  // 电梯核心筒：从屋顶一直落到地面
  const shaftX = bx + pad + 2 * (winW + gap) - gap / 2;
  const shaftW = winW + gap;
  s += `<rect x="${shaftX.toFixed(1)}" y="${by - 7}" width="${shaftW.toFixed(1)}" height="${ground - by + 7}" fill="#080706" opacity=".95"/>`;
  s += `<line x1="${shaftX.toFixed(1)}" y1="${by - 7}" x2="${shaftX.toFixed(1)}" y2="${ground}" stroke="#2a241f" stroke-width=".6"/>`;
  s += `<line x1="${(shaftX + shaftW).toFixed(1)}" y1="${by - 7}" x2="${(shaftX + shaftW).toFixed(1)}" y2="${ground}" stroke="#2a241f" stroke-width=".6"/>`;

  // 一点侧光，别让立面死平
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${ground - by}" fill="url(#sheen)"/>`;

  // 地面 / 街面
  s += `<rect x="0" y="${ground}" width="${W}" height="6" fill="#2a2520" opacity=".55"/>`;
  s += `<line x1="0" y1="${ground}" x2="${W}" y2="${ground}" stroke="#4a4136" stroke-width=".8"/>`;
  for (let x = 8; x < W; x += 10) {
    s += `<line x1="${x}" y1="${ground + 6}" x2="${x - 4}" y2="${ground + 11}" stroke="#3a3229" stroke-width=".45" opacity=".8"/>`;
  }

  s += `</svg>`;
  const holder = document.createElement('div');
  holder.innerHTML = s;
  const svg = holder.firstElementChild;
  $('#elev').replaceWith(svg);
  windows.forEach((w, i) => { w.el = svg.querySelectorAll('rect.w')[i]; });
}

function updateElevation() {
  litCount = 0;
  const t = performance.now() / 1000;
  for (const w of windows) {
    let lit = D < w.thr;
    if (lit && w.flick && D < .25) lit = Math.sin(t * 7 + w.phase) > -.7;
    if (lit) litCount++;
    if (lit !== w.lit) {
      w.lit = lit;
      w.el.setAttribute('fill', lit ? w.litFill : '#191512');
    }
  }
  const el = $('#litcount');
  if (el) el.textContent = `${litCount}`;
}

/* ---------------------------------------------------------------- 值班员
   同一个人，四张照片。第四张是在黑暗里拍的那张。
*/
let portraitSeq = 0;
function portraitSVG(dark) {
  const u = 'p' + (++portraitSeq);
  const g = (n) => `url(#${u}${n})`;
  return `<svg viewBox="0 0 240 300" aria-hidden="true">
  <defs>
    <radialGradient id="${u}bg" cx="50%" cy="24%" r="78%">
      <stop offset="0" stop-color="#5a4c40"/><stop offset=".55" stop-color="#2a2420"/><stop offset="1" stop-color="#0d0b0a"/>
    </radialGradient>
    <radialGradient id="${u}skin" cx="40%" cy="32%" r="72%">
      <stop offset="0" stop-color="#d6c2aa"/><stop offset=".5" stop-color="#b39c81"/><stop offset="1" stop-color="#6b5644"/>
    </radialGradient>
    <linearGradient id="${u}coat" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#333d35"/><stop offset="1" stop-color="#121614"/>
    </linearGradient>
    <linearGradient id="${u}shirt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#d3cabb"/><stop offset="1" stop-color="#968c7d"/>
    </linearGradient>
    <radialGradient id="${u}vig" cx="50%" cy="42%" r="62%">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/>
    </radialGradient>
    <filter id="${u}b"><feGaussianBlur stdDeviation="2.8"/></filter>
  </defs>

  <rect width="240" height="300" fill="${g('bg')}"/>

  <!-- 制服肩线 -->
  <path d="M14,300 C18,244 58,220 120,220 C182,220 222,244 226,300 Z" fill="${g('coat')}"/>
  <path d="M120,222 L100,240 L120,272 L140,240 Z" fill="${g('shirt')}" opacity=".92"/>
  <path d="M94,222 L120,250 L107,264 L86,238 Z" fill="#3d483f"/>
  <path d="M146,222 L120,250 L133,264 L154,238 Z" fill="#353f38"/>
  <circle cx="120" cy="268" r="2.6" fill="#b08a45" opacity=".85"/>

  <!-- 脖子 -->
  <path d="M103,184 L137,184 L141,224 L99,224 Z" fill="#9c8166"/>
  <ellipse cx="120" cy="196" rx="27" ry="13" fill="#5b4635" opacity=".6" filter="${g('b')}"/>

  <!-- 头 -->
  <path d="M120,50 C155,50 174,76 174,110 C174,137 165,161 151,178
           C142,190 131,196 120,196 C109,196 98,190 89,178
           C75,161 66,137 66,110 C66,76 85,50 120,50 Z" fill="${g('skin')}"/>
  <!-- 头发（有额角，有分缝） -->
  <path d="M66,110 C63,68 88,45 120,45 C152,45 177,68 174,110
           C173,97 171,87 166,80 C159,87 151,89 143,85
           C134,80 127,78 120,80 C111,83 100,85 92,82
           C83,80 74,87 70,97 C68,101 67,105 66,110 Z" fill="#1a1512"/>
  <path d="M120,80 C126,71 133,63 141,57" stroke="#0e0a08" stroke-width="1.6" fill="none" opacity=".8"/>
  <path d="M67,112 C67,124 68,130 69,134" stroke="#1a1512" stroke-width="5" fill="none" opacity=".9"/>
  <path d="M173,112 C173,124 172,130 171,134" stroke="#1a1512" stroke-width="5" fill="none" opacity=".9"/>
  <!-- 耳 -->
  <ellipse cx="67" cy="119" rx="7" ry="13.5" fill="#a68c72"/>
  <ellipse cx="173" cy="119" rx="7" ry="13.5" fill="#a68c72"/>

  <!-- 眉 -->
  <path d="M87,103 Q100,96.5 113,101" stroke="#241d18" stroke-width="4.6" fill="none" stroke-linecap="round"/>
  <path d="M127,101 Q140,96 153,103" stroke="#241d18" stroke-width="4.6" fill="none" stroke-linecap="round"/>
  <!-- 眼窝 -->
  <ellipse cx="100" cy="116" rx="16" ry="9.5" fill="#4a392c" opacity=".38" filter="${g('b')}"/>
  <ellipse cx="141" cy="116" rx="16" ry="9.5" fill="#4a392c" opacity=".38" filter="${g('b')}"/>
  <!-- 眼睛 -->
  <ellipse cx="100" cy="116" rx="10.6" ry="6" fill="#e8dfd2"/>
  <ellipse cx="141" cy="116.4" rx="10.3" ry="5.8" fill="#e8dfd2"/>
  <circle cx="100" cy="116.2" r="4.7" fill="#3b2b1d"/>
  <circle cx="141" cy="116.6" r="4.6" fill="#3b2b1d"/>
  <circle cx="100" cy="116.2" r="2.1" fill="#090605"/>
  <circle cx="141" cy="116.6" r="2" fill="#090605"/>
  <circle cx="101.4" cy="114.8" r="1.1" fill="#fff" opacity=".8"/>
  <circle cx="142.3" cy="115.2" r="1" fill="#fff" opacity=".75"/>
  <path d="M89,114 Q100,107.4 111,114" stroke="#4b3a2c" stroke-width="1.6" fill="none"/>
  <path d="M131,114.4 Q141,107.8 152,114.4" stroke="#4b3a2c" stroke-width="1.6" fill="none"/>
  <!-- 眼袋 -->
  <path d="M91,123 Q100,126 109,123" stroke="#7a6149" stroke-width="1.2" fill="none" opacity=".45"/>
  <path d="M132,123 Q141,126 150,123" stroke="#7a6149" stroke-width="1.2" fill="none" opacity=".45"/>

  <!-- 鼻 -->
  <path d="M120,119 L120,141" stroke="#8a735c" stroke-width="2.2" opacity=".45"/>
  <path d="M112.5,145 Q120,149.5 127.5,145" stroke="#7d6650" stroke-width="2" fill="none" opacity=".55"/>
  <ellipse cx="120" cy="147" rx="5" ry="2.4" fill="#6f5844" opacity=".35" filter="${g('b')}"/>

  <!-- 嘴：微笑得很客气 -->
  <path d="M107,160 Q120,167.5 134,159" stroke="#7a5344" stroke-width="2.8" fill="none" stroke-linecap="round"/>
  <path d="M108,159.4 Q120,161.5 133,158.8" stroke="#a97f68" stroke-width="1.1" fill="none" opacity=".5"/>

  <!-- 颧骨 / 下巴 -->
  <ellipse cx="88" cy="140" rx="12" ry="9" fill="#6b5541" opacity=".16" filter="${g('b')}"/>
  <ellipse cx="152" cy="140" rx="12" ry="9" fill="#6b5541" opacity=".2" filter="${g('b')}"/>
  <ellipse cx="120" cy="182" rx="17" ry="7" fill="#6b5541" opacity=".28" filter="${g('b')}"/>

  <rect width="240" height="300" fill="${g('vig')}"/>
  ${dark ? `<rect width="240" height="300" fill="#000" opacity=".88"/>
  <circle cx="100" cy="116.4" r="1.9" fill="#d8cbb6" opacity=".55"/>
  <circle cx="141" cy="116.4" r="1.8" fill="#d8cbb6" opacity=".5"/>` : ''}
  </svg>`;
}

function buildPortraits() {
  $$('.face').forEach(el => {
    el.innerHTML = portraitSVG(el.classList.contains('empty'));
  });
}

/* ---------------------------------------------------------------- 公共空间
   四个夜景室内，一点透视，和走廊共用同一套画法。
*/
function amenityArt(kind) {
  const open = `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`;
  const box = (ceil, floor, left, right, back) => `
    <polygon points="0,0 400,0 270,80 130,80" fill="${ceil}"/>
    <polygon points="0,300 400,300 270,210 130,210" fill="${floor}"/>
    <polygon points="0,0 130,80 130,210 0,300" fill="${left}"/>
    <polygon points="400,0 270,80 270,210 400,300" fill="${right}"/>
    <rect x="130" y="80" width="140" height="130" fill="${back}"/>`;

  if (kind === 'pool') {
    let s = open + `<defs>
      <linearGradient id="pw" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stop-color="#0a2b2f"/><stop offset=".5" stop-color="#12545a"/>
        <stop offset="1" stop-color="#1d7077"/>
      </linearGradient>
      <radialGradient id="pl"><stop offset="0" stop-color="#9fe4d8" stop-opacity=".8"/>
        <stop offset="1" stop-color="#9fe4d8" stop-opacity="0"/></radialGradient>
      <filter id="pb"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>`;
    s += box('#050606', 'url(#pw)', '#0a1011', '#08100f', '#0c2224');
    // 池壁瓷砖网格
    for (let i = 0; i < 3; i++) {
      s += `<line x1="${130 + 40 + i * 20}" y1="80" x2="${130 + 40 + i * 20}" y2="210" stroke="#153437" stroke-width="1.2" opacity=".7"/>`;
    }
    for (let i = 0; i < 3; i++) {
      s += `<line x1="130" y1="${104 + i * 36}" x2="270" y2="${104 + i * 36}" stroke="#153437" stroke-width="1.2" opacity=".7"/>`;
    }
    // 水面line
    s += `<rect x="130" y="206" width="140" height="3" fill="#9fe4d8" opacity=".45"/>`;
    s += `<ellipse cx="200" cy="207" rx="78" ry="7" fill="#9fe4d8" opacity=".2" filter="url(#pb)"/>`;
    // 水下灯
    s += `<ellipse cx="165" cy="196" rx="26" ry="6" fill="url(#pl)" filter="url(#pb)"/>`;
    s += `<ellipse cx="235" cy="196" rx="26" ry="6" fill="url(#pl)" filter="url(#pb)"/>`;
    // 焦散
    const caustics = [
      [70, 268, 46, 5], [150, 250, 38, 4], [240, 256, 44, 5], [320, 272, 40, 5],
      [110, 232, 30, 3.4], [200, 226, 34, 3.6], [285, 234, 30, 3.4],
      [165, 218, 22, 2.6], [232, 214, 20, 2.4]
    ];
    caustics.forEach(([cx, cy, rx, ry], i) => {
      s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#8fe0d4" opacity="${(.1 + (i % 3) * .05).toFixed(2)}" filter="url(#pb)"/>`;
    });
    // 水面反光
    s += `<ellipse cx="200" cy="236" rx="92" ry="18" fill="#a8ece0" opacity=".07" filter="url(#pb)"/>`;
    // 泳道绳
    for (let i = 0; i < 9; i++) {
      const x = 60 + i * 35;
      const y = 246 - i * 3.4;
      s += `<circle cx="${x}" cy="${y}" r="${5.4 - i * .28}" fill="#cfd8d2" opacity=".22"/>`;
    }
    s += `<rect width="400" height="300" fill="#000" opacity=".22"/>`;
    return s + `</svg>`;
  }

  if (kind === 'gym') {
    let s = open + `<defs>
      <linearGradient id="gm" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#41464a"/><stop offset="1" stop-color="#1c1f20"/>
      </linearGradient>
      <linearGradient id="spot" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffe6bd" stop-opacity=".3"/><stop offset="1" stop-color="#ffe6bd" stop-opacity="0"/>
      </linearGradient>
      <filter id="gb"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>`;
    s += box('#08090a', '#0b0c0c', '#0a0b0c', '#090a0b', 'url(#gm)');
    // 背墙镜面接缝
    for (let i = 0; i < 4; i++) {
      s += `<line x1="${158 + i * 28}" y1="80" x2="${158 + i * 28}" y2="210" stroke="#050606" stroke-width="2"/>`;
    }
    s += `<rect x="130" y="80" width="140" height="130" fill="#0b0d0e" opacity=".35"/>`;
    // 顶灯
    [[80, 0], [200, 0], [320, 0]].forEach(([x]) => {
      s += `<ellipse cx="${x}" cy="8" rx="26" ry="7" fill="#ffe0b0" opacity=".55"/>`;
      s += `<polygon points="${x - 26},8 ${x + 26},8 ${x + 58},170 ${x - 58},170" fill="url(#spot)" filter="url(#gb)"/>`;
    });
    // 器械剪影
    s += `<g fill="#040404" stroke="#e8d6b0" stroke-opacity=".14" stroke-width="1">
      <rect x="46" y="196" width="9" height="86"/>
      <rect x="118" y="196" width="9" height="86"/>
      <rect x="40" y="196" width="93" height="7"/>
      <rect x="52" y="228" width="72" height="6"/>
      <rect x="286" y="214" width="86" height="10" rx="5"/>
      <rect x="296" y="224" width="9" height="58"/>
      <rect x="352" y="224" width="9" height="58"/>
      <rect x="284" y="200" width="14" height="30" rx="5"/>
    </g>`;
    // 地面反光
    s += `<ellipse cx="120" cy="286" rx="80" ry="12" fill="#d8c9a8" opacity=".05" filter="url(#gb)"/>`;
    s += `<rect width="400" height="300" fill="#000" opacity=".22"/>`;
    s += `<ellipse cx="200" cy="150" rx="150" ry="90" fill="#000" opacity=".18" filter="url(#gb)"/>`;
    return s + `</svg>`;
  }

  if (kind === 'cine') {
    let s = open + `<defs>
      <radialGradient id="scr" cx="50%" cy="50%" r="60%">
        <stop offset="0" stop-color="#fff6e2"/><stop offset=".7" stop-color="#e8d8b8"/><stop offset="1" stop-color="#a8987c"/>
      </radialGradient>
      <radialGradient id="sglow" cx="50%" cy="50%" r="50%">
        <stop offset="0" stop-color="#ffeccd" stop-opacity=".55"/><stop offset="1" stop-color="#ffeccd" stop-opacity="0"/>
      </radialGradient>
      <filter id="cb"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>`;
    s += box('#040404', '#080706', '#060605', '#050504', '#030303');
    s += `<ellipse cx="200" cy="145" rx="150" ry="105" fill="url(#sglow)" filter="url(#cb)"/>`;
    s += `<rect x="150" y="102" width="100" height="62" fill="url(#scr)" opacity=".95"/>`;
    s += `<rect x="150" y="102" width="100" height="62" fill="none" stroke="#191512" stroke-width="2"/>`;
    // 座椅：三排，越近越大
    const seatRow = (y, w, h, n) => {
      let out = `<g fill="#080706">`;
      for (let i = 0; i < n; i++) {
        const x = 200 + (i - (n - 1) / 2) * (w + 8);
        out += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${w * .22}"/>`;
        out += `<ellipse cx="${x}" cy="${y - h * .1}" rx="${w * .3}" ry="${h * .26}"/>`;
      }
      return out + `</g>`;
    };
    s += seatRow(196, 20, 26, 6);
    s += seatRow(232, 32, 42, 4);
    s += seatRow(282, 54, 66, 3);
    // 过道的地灯
    s += `<line x1="176" y1="196" x2="60" y2="300" stroke="#3a3226" stroke-width="1" opacity=".4"/>`;
    s += `<line x1="224" y1="196" x2="340" y2="300" stroke="#3a3226" stroke-width="1" opacity=".4"/>`;
    s += `<rect width="400" height="300" fill="#000" opacity=".2"/>`;
    return s + `</svg>`;
  }

  // kitchen
  let s = open + `<defs>
    <linearGradient id="kw" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4a3a2a"/><stop offset="1" stop-color="#1b1510"/>
    </linearGradient>
    <linearGradient id="kl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd9a0" stop-opacity=".42"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="kt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#6b563f"/><stop offset="1" stop-color="#241c14"/>
    </linearGradient>
    <filter id="kb"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>`;
  s += box('#100c08', '#120e0a', '#1a130d', '#160f0a', 'url(#kw)');
  // 背墙橱柜
  for (let i = 0; i < 5; i++) {
    s += `<rect x="${136 + i * 26}" y="88" width="22" height="40" fill="#2a2016" opacity=".9"/>`;
    s += `<rect x="${136 + i * 26}" y="140" width="22" height="34" fill="#241b13" opacity=".9"/>`;
  }
  s += `<rect x="130" y="132" width="140" height="5" fill="#7a6248" opacity=".8"/>`;
  // 吊灯 + 光锥
  [168, 200, 232].forEach(x => {
    s += `<line x1="${x}" y1="60" x2="${x}" y2="96" stroke="#2a2018" stroke-width="1.2"/>`;
    s += `<ellipse cx="${x}" cy="98" rx="9" ry="4" fill="#ffdca8" opacity=".9"/>`;
    s += `<polygon points="${x - 9},100 ${x + 9},100 ${x + 52},206 ${x - 52},206" fill="url(#kl)" filter="url(#kb)"/>`;
  });
  // 中岛
  s += `<polygon points="96,214 304,214 344,300 56,300" fill="url(#kt)"/>`;
  s += `<polygon points="96,214 304,214 310,226 90,226" fill="#8a7152" opacity=".55"/>`;
  s += `<polygon points="118,226 282,226 300,254 100,254" fill="#c9a878" opacity=".13"/>`;
  // 高脚凳
  s += `<g fill="#0b0907">
    <rect x="128" y="246" width="7" height="54"/>
    <ellipse cx="131" cy="244" rx="15" ry="5"/>
    <rect x="262" y="252" width="7" height="48"/>
    <ellipse cx="265" cy="250" rx="14" ry="5"/>
  </g>`;
  s += `<rect width="400" height="300" fill="#100a06" opacity=".18"/>`;
  return s + `</svg>`;
}

function buildAmenityArt() {
  $$('.ph').forEach(el => { el.innerHTML = amenityArt(el.dataset.art); });
}

/* ---------------------------------------------------------------- 走廊 */
const VP = { x: 800, half: 100, top: 340, bottom: 560 };
const frameAt = t => ({
  l: lerp(0, VP.x - VP.half, t),
  r: lerp(1600, VP.x + VP.half, t),
  t: lerp(0, VP.top, t),
  b: lerp(900, VP.bottom, t)
});
const P = (t, u, v) => {
  const f = frameAt(t);
  return [lerp(f.l, f.r, u), lerp(f.t, f.b, v)];
};
const pts = arr => arr.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');

function buildCorridor() {
  const doors = [[.03, .17], [.23, .35], [.41, .515], [.575, .665], [.715, .79], [.83, .885]];
  let s = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="wl" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0a0908"/><stop offset=".65" stop-color="#26221e"/><stop offset="1" stop-color="#3a342c"/>
    </linearGradient>
    <linearGradient id="wr" x1="1" y1="0" x2="0" y2="0">
      <stop offset="0" stop-color="#0a0908"/><stop offset=".65" stop-color="#221f1b"/><stop offset="1" stop-color="#332e27"/>
    </linearGradient>
    <linearGradient id="fl" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#080706"/><stop offset=".7" stop-color="#2a2621"/><stop offset="1" stop-color="#443c32"/>
    </linearGradient>
    <linearGradient id="cl" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#050404"/><stop offset=".6" stop-color="#1c1916"/><stop offset="1" stop-color="#2e2822"/>
    </linearGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#ffeccd" stop-opacity=".85"/><stop offset=".45" stop-color="#e8c295" stop-opacity=".28"/><stop offset="1" stop-color="#e8c295" stop-opacity="0"/></radialGradient>
    <radialGradient id="figGlow"><stop offset="0" stop-color="#e8c295" stop-opacity=".5"/><stop offset=".55" stop-color="#e8c295" stop-opacity=".18"/><stop offset="1" stop-color="#e8c295" stop-opacity="0"/></radialGradient>
    <radialGradient id="smudge">
      <stop offset="0" stop-color="#070605" stop-opacity=".92"/>
      <stop offset=".5" stop-color="#070605" stop-opacity=".5"/>
      <stop offset="1" stop-color="#070605" stop-opacity="0"/>
    </radialGradient>
    <filter id="figblur" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="haze"><feGaussianBlur stdDeviation="26"/></filter>
  </defs>
  <rect width="1600" height="900" fill="#050404"/>`;

  s += `<polygon points="${pts([P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), P(1, 0, 0)])}" fill="url(#cl)"/>`;
  s += `<polygon points="${pts([P(0, 0, 1), P(0, 1, 1), P(1, 1, 1), P(1, 0, 1)])}" fill="url(#fl)"/>`;
  s += `<polygon points="${pts([P(0, 0, 0), P(0, 0, 1), P(1, 0, 1), P(1, 0, 0)])}" fill="url(#wl)"/>`;
  s += `<polygon points="${pts([P(0, 1, 0), P(0, 1, 1), P(1, 1, 1), P(1, 1, 0)])}" fill="url(#wr)"/>`;

  // 两侧的门
  for (const [t1, t2] of doors) {
    for (const u of [0, 1]) {
      s += `<polygon points="${pts([P(t1, u, .06), P(t2, u, .06), P(t2, u, 1), P(t1, u, 1)])}" fill="#0d0b0a" opacity=".82"/>`;
      s += `<polygon points="${pts([P(t1, u, .06), P(t2, u, .06), P(t2, u, 1), P(t1, u, 1)])}" fill="none" stroke="#4a4238" stroke-width="${(1.2 - t1).toFixed(2)}" opacity=".5"/>`;
      // 门把手
      const hp = P(t2, u, .52);
      s += `<circle cx="${hp[0].toFixed(1)}" cy="${hp[1].toFixed(1)}" r="${(2.4 * (1 - t2) + .6).toFixed(1)}" fill="#7d7264" opacity=".45"/>`;
    }
  }

  // 尽头的那扇门 + 门缝底下的光
  s += `<rect x="700" y="340" width="200" height="220" fill="#080706"/>`;
  s += `<rect x="742" y="392" width="116" height="168" fill="#030202"/>`;
  s += `<rect x="742" y="392" width="116" height="168" fill="none" stroke="#3a332b" stroke-width="1.4" opacity=".7"/>`;
  s += `<rect x="742" y="552" width="116" height="8" fill="#ffdca8" opacity=".85" filter="url(#haze)"/>`;
  s += `<rect x="742" y="554" width="116" height="3" fill="#fff0d2" opacity=".9"/>`;

  // 顶灯
  for (const t of [.24, .44, .62, .78, .9]) {
    const a = P(t, .38, 0), b = P(t, .62, 0), c = P(t, .62, .018), d = P(t, .38, .018);
    s += `<polygon points="${pts([a, b, c, d])}" fill="#ffe6bc" opacity=".9"/>`;
    const cp = P(t, .5, .02), f = frameAt(t), w = (f.r - f.l) * .85;
    s += `<ellipse cx="${cp[0].toFixed(1)}" cy="${cp[1].toFixed(1)}" rx="${(w * .5).toFixed(1)}" ry="${(w * .28).toFixed(1)}" fill="url(#lamp)" opacity="${(.55 - t * .3).toFixed(2)}"/>`;
    const fp = P(t, .5, .95);
    s += `<ellipse cx="${fp[0].toFixed(1)}" cy="${fp[1].toFixed(1)}" rx="${(w * .42).toFixed(1)}" ry="${(w * .14).toFixed(1)}" fill="url(#lamp)" opacity="${(.3 - t * .16).toFixed(2)}"/>`;
  }

  // 说不清是什么的那一片：只用径向渐变叠，没有硬边
  s += `<g class="fig" opacity="0">
    <ellipse cx="0" cy="-.55" rx=".34" ry=".60" fill="url(#smudge)" opacity=".52"/>
    <ellipse cx="0" cy="-.58" rx=".15" ry=".41" fill="url(#smudge)" opacity=".92"/>
    <ellipse cx="0" cy="-.92" rx=".09" ry=".115" fill="url(#smudge)" opacity=".95"/>
    <ellipse cx="0" cy="-.18" rx=".10" ry=".22" fill="url(#smudge)" opacity=".8"/>
  </g>`;

  s += `<rect width="1600" height="900" fill="url(#lamp)" opacity=".06" filter="url(#haze)"/>`;
  s += `</svg>`;
  return s;
}

/** 把走廊里的那个影子放到某处：t 越大越远，xOff 可以把他挪到灯下 */
function placeFigure(svg, t, opacity, blur, xOff = 0) {
  const fig = svg.querySelector('.fig');
  if (!fig) return;
  const h = lerp(660, 74, Math.pow(t, .92));
  const x = 800 + xOff, y = lerp(900, 560, t);
  fig.setAttribute('opacity', opacity.toFixed(2));
  fig.setAttribute('transform', `translate(${x} ${y}) scale(${h.toFixed(1)})`);
  // 注意：不要给这个组加任何 filter（CSS 的 blur 或 SVG 滤镜都会让它整个不渲染）
  fig.removeAttribute('filter');
}

/* ---------------------------------------------------------------- 平面 */
const FLOORS = [
  { f: '24F', zh: '天台 · 不对住户开放', en: 'Roof terrace · residents only', tz: '—', te: '—', cls: 'gone',
    nz: '门是锁着的。钥匙在值班员那里。', ne: 'The door is locked. The concierge has the key.' },
  { f: '14F', zh: '南向三居 · 92 ㎡', en: 'South three-bed · 92 m²', tz: '在售', te: 'For rent', cls: '',
    nz: '92 ㎡，南向三居。三套在售，可以约看房。', ne: '92 m², three bedrooms facing south. Three available; viewings by appointment.' },
  { f: '12F', zh: '南向两居 · 74 ㎡', en: 'South two-bed · 74 m²', tz: '在售', te: 'For rent', cls: '',
    nz: '74 ㎡，南向两居。只剩一套。', ne: '74 m², two bedrooms facing south. Only one left.' },
  { f: '10F', zh: '南向两居 · 74 ㎡', en: 'South two-bed · 74 m²', tz: '满租', te: 'Let', cls: 'gone',
    nz: '满租。上一户 2023 年搬走，没有办退租手续。', ne: 'Fully let. The last tenant left in 2023 without checking out.' },
  { f: '08F', zh: '东南三居 · 88 ㎡', en: 'South-east three-bed · 88 m²', tz: '满租', te: 'Let', cls: 'gone',
    nz: '满租。陈先生在这一层练鼓。', ne: 'Fully let. Mr Chen practises his drums on this floor.' },
  { f: '06F', zh: '东南两居 · 76 ㎡', en: 'South-east two-bed · 76 m²', tz: '满租', te: 'Let', cls: 'gone',
    nz: '满租。', ne: 'Fully let.' },
  { f: '03F', zh: '物业管理处', en: 'Management office', tz: '办公', te: 'Staff', cls: 'gone',
    nz: '物业管理处。办公时间 09:00–17:00，其余时间也有人在。', ne: 'Management office. Open 09:00–17:00. Someone is here the rest of the time too.' },
  { f: '01F', zh: '大堂 · 前台 · 信箱', en: 'Lobby · front desk · post', tz: '公共', te: 'Public', cls: 'gone',
    nz: '大堂、前台、信箱。前台永远有人。', ne: 'Lobby, front desk, post. The desk is always staffed.' },
  { f: 'B1', zh: '储藏室 · 车库入口', en: 'Storage · garage entrance', tz: '不对外', te: 'Private', cls: 'gone',
    nz: '储藏室与车库入口。走廊有录像，保存三十天。', ne: 'Storage and the garage entrance. The corridor is recorded and kept for thirty days.' },
  { f: 'B2', zh: '设备层 · 水泵 · 配电', en: 'Plant · pumps · power', tz: '不对外', te: 'Private', cls: 'gone',
    nz: '设备层：水泵、配电。非工作人员请勿进入。', ne: 'Plant floor: pumps, power. Staff only.' },
  { f: 'B3', zh: '设备层 · 空置', en: 'Plant · vacant', tz: '不对外', te: 'Private', cls: 'gone',
    nz: '设备层，空置。这一层不在图纸上。', ne: 'Plant floor, vacant. This floor is not on the drawings.' },
  { f: 'B4', zh: '——', en: '——', tz: '——', te: '——', cls: 'b4',
    nz: '该楼层不存在。', ne: 'That floor does not exist.' }
];

function buildFloorsList() {
  const ul = $('#floorList');
  const open = ul.querySelector('li.open');
  const keep = open ? open.dataset.i : null;
  ul.innerHTML = FLOORS.map((o, i) =>
    `<li class="${o.cls}" data-i="${i}">
       <b>${o.f}</b>
       <span>${LANG === 'zh' ? o.zh : o.en}</span>
       <em>${LANG === 'zh' ? o.tz : o.te}</em>
       <div class="fnote">${LANG === 'zh' ? o.nz : o.ne}</div>
     </li>`
  ).join('');
  if (keep !== null) {
    const li = ul.querySelector(`li[data-i="${keep}"]`);
    if (li) li.classList.add('open');
  }
}

/* 就地展开这一层的档案，不跳转 */
function toggleFloor(i) {
  const ul = $('#floorList');
  const li = ul.querySelector(`li[data-i="${i}"]`);
  if (!li) return;
  const wasOpen = li.classList.contains('open');
  $$('li', ul).forEach(x => x.classList.remove('open'));
  if (!wasOpen) li.classList.add('open');
  $$('#plan .fl').forEach(g => g.classList.toggle('sel', g.dataset.fl === FLOORS[i].f));
}

function buildPlan() {
  const W = 360, H = 760;
  const bx = 92, bw = 176, top = 50, ground = 620;
  const floors = 24, fh = (ground - top) / floors;
  let s = `<svg viewBox="0 0 ${W} ${H}" id="plan" role="img" aria-label="building section and floors">`;
  // 楼体轮廓
  s += `<rect x="${bx - 8}" y="${top - 12}" width="${bw + 16}" height="${ground - top + 12}" fill="none" stroke="currentColor" stroke-width=".9" opacity=".3"/>`;
  s += `<line x1="${bx - 14}" y1="${ground}" x2="${bx + bw + 14}" y2="${ground}" stroke="currentColor" stroke-width=".8" opacity=".35"/>`;

  // 电梯竖井：一路穿出画面
  s += `<rect x="${bx + bw / 2 - 4.5}" y="${top - 14}" width="9" height="${H - top + 14}" fill="#000" opacity=".62"/>`;

  for (let i = 0; i < floors; i++) {
    const y = top + i * fh;
    const label = 24 - i;
    s += `<g class="fl" data-fl="${label}F">
      <rect class="fl-hit" x="${bx - 20}" y="${y}" width="${bw + 24}" height="${fh}" fill="transparent"/>
      <rect class="fl-bar" x="${bx}" y="${y + fh * .22}" width="${bw}" height="${fh * .56}" rx=".6"/>
      <text x="${bx - 8}" y="${y + fh * .68}" text-anchor="end">${label}</text>
    </g>`;
  }

  // 地下
  const ug = [['B1', 620, 26], ['B2', 646, 26], ['B3', 672, 26], ['B4', 698, 26]];
  for (const [lab, y, h] of ug) {
    const dead = lab === 'B4';
    s += `<g class="fl" data-fl="${lab}">
      <rect class="fl-hit" x="${bx - 20}" y="${y}" width="${bw + 24}" height="${h}" fill="transparent"/>
      <rect class="fl-bar" x="${bx}" y="${y + 5}" width="${bw}" height="${h - 10}" rx=".6" ${dead ? 'style="fill:#a3140b;opacity:.5"' : ''}/>
      <text x="${bx - 8}" y="${y + h * .68}" text-anchor="end">${lab}</text>
    </g>`;
  }
  s += `</svg>`;
  const holder = document.createElement('div');
  holder.innerHTML = s;
  $('#plan').replaceWith(holder.firstElementChild);

  // 剖面只做视觉对应，不响应点击（避免点了个没反应的楼层）
}

/* ---------------------------------------------------------------- 楼层导览 */
const RAIL = [
  ['R', 'top'], ['14F', 'unit'], ['12F', 'amenity'], ['10F', 'security'], ['08F', 'day'],
  ['06F', 'residents'], ['03F', 'numbers'], ['01F', 'floors'], ['B1', 'rent'],
  ['B2', 'desk'], ['B3', 'faq'], ['B4', 'deep']
];
let railTicks = [];
function buildRail() {
  railList.innerHTML = RAIL.map(([f, id], i) =>
    `<button class="tick${f === 'B4' ? ' b4' : ''}" data-id="${id}" data-f="${f}"><span>${f}</span><i></i></button>`
  ).join('');
  railTicks = $$('.tick', railList);
  railTicks.forEach(t => t.addEventListener('click', () => {
    goTo(document.getElementById(t.dataset.id));
  }));
}

/* ---------------------------------------------------------------- 电梯 */
function buildLift() {
  const nums = [];
  for (let i = 24; i >= 1; i--) if (i !== 4) nums.push(String(i));
  ['B1', 'B2', 'B3', 'B4'].forEach(b => nums.push(b));
  liftBtnsEl.innerHTML = nums.map(n => `<b data-n="${n}">${n}</b>`).join('');

  liftLogEl.innerHTML = TXT[LANG].lift
    .map(([, cls]) => `<p class="${cls}"></p>`).join('');
  paintLiftLog();
  updateLift(0);
}
function paintLiftLog() {
  $$('p', liftLogEl).forEach((p, i) => { p.textContent = TXT[LANG].lift[i][2]; });
}
let lastLiftFloor = '';
function updateLift(p) {
  const steps = [[0, '01'], [.13, 'B1'], [.30, 'B2'], [.47, 'B3'], [.64, 'B4'], [.82, '--']];
  let cur = '01';
  for (const [th, lab] of steps) if (p >= th) cur = lab;
  liftFloorEl.textContent = cur;
  liftArrow.style.opacity = p > .08 && p < .9 ? 1 : .25;

  if (cur !== lastLiftFloor && lastLiftFloor && audio) ding();
  lastLiftFloor = cur;

  const open = p > .9;
  liftDoors.classList.toggle('open', open);
  doorGlow.style.opacity = clamp((p - .86) * 8).toFixed(2);

  $$('p', liftLogEl).forEach((el, i) => el.classList.toggle('on', p >= TXT[LANG].lift[i][0] - .02));

  const lit = cur === 'B4' ? 'B4' : cur === 'B3' ? 'B3' : '';
  $$('b', liftBtnsEl).forEach(b => {
    b.classList.toggle('on', b.dataset.n === lit);
    if (b.dataset.n === 'B4' && p > .9) b.classList.add('on');
  });
}

/* ---------------------------------------------------------------- 音频
   五个层叠在一起，按深度 D 交叉淡入淡出：
   楼上：Fmaj9 暖垫 + 音乐盒（慢、大调、有回响）
   往下：暖垫先退、低音簇进来
   楼下：电流嗡鸣 + 滋滋声，音乐完全消失，只剩电气噪音
*/
let AC = null, audio = false, soundChosen = false;
let master, warmG, warmF, bellBus, darkG, humG, staticG, nbuf, melodyTimer, melodyStep = 0;

const MEL = [523.25, 587.33, 493.88, 440, 392, 349.23, 392, 440, 523.25, 659.25, 587.33, 440];

function startAudio() {
  if (audio || AC) return;
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = .62; master.connect(AC.destination);

    nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const ch = nbuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;

    /* 1 · 暖垫：Fmaj9，很慢的呼吸 */
    warmG = AC.createGain(); warmG.gain.value = 0;
    warmF = AC.createBiquadFilter(); warmF.type = 'lowpass'; warmF.frequency.value = 1600; warmF.Q.value = .3;
    warmG.connect(warmF); warmF.connect(master);
    [174.61, 220, 261.63, 329.63, 392].forEach((f, i) => {
      const o = AC.createOscillator();
      o.type = i % 2 ? 'sine' : 'triangle';
      o.frequency.value = f;
      o.detune.value = (Math.random() - .5) * 5;
      const g = AC.createGain(); g.gain.value = .2 / (1 + i * .14);
      const lfo = AC.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = .05 + i * .012;
      const lg = AC.createGain(); lg.gain.value = .05;
      lfo.connect(lg); lg.connect(g.gain); lfo.start();
      o.connect(g); g.connect(warmG); o.start();
    });

    /* 2 · 音乐盒：三角波 + 泛音 + 反馈延迟 */
    bellBus = AC.createGain(); bellBus.gain.value = .5;
    const bellLp = AC.createBiquadFilter(); bellLp.type = 'lowpass'; bellLp.frequency.value = 3000;
    const dly = AC.createDelay(1); dly.delayTime.value = .32;
    const fb = AC.createGain(); fb.gain.value = .3;
    const wet = AC.createGain(); wet.gain.value = .45;
    bellBus.connect(bellLp); bellLp.connect(master);
    bellLp.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(master);

    /* 3 · 张力：低音簇 + 小二度拍频 */
    darkG = AC.createGain(); darkG.gain.value = 0;
    const darkF = AC.createBiquadFilter(); darkF.type = 'lowpass'; darkF.frequency.value = 240; darkF.Q.value = 1.1;
    [55, 58.27, 82.41, 110.3].forEach(f => {
      const o = AC.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      o.detune.value = (Math.random() - .5) * 16;
      const g = AC.createGain(); g.gain.value = .2;
      o.connect(g); g.connect(darkF); o.start();
    });
    darkF.connect(darkG); darkG.connect(master);

    /* 4 · 电流嗡鸣：50Hz 及谐波 */
    humG = AC.createGain(); humG.gain.value = 0;
    [[50, .5], [100, .2], [150, .1], [250, .04]].forEach(([f, a], i) => {
      const o = AC.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f;
      const g = AC.createGain(); g.gain.value = a;
      o.connect(g); g.connect(humG); o.start();
    });
    humG.connect(master);

    /* 5 · 滋滋声：高通噪声 */
    staticG = AC.createGain(); staticG.gain.value = 0;
    const ns = AC.createBufferSource(); ns.buffer = nbuf; ns.loop = true;
    const hp = AC.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2400;
    const bp = AC.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3800; bp.Q.value = .6;
    ns.connect(hp); hp.connect(bp); bp.connect(staticG); staticG.connect(master); ns.start();

    audio = true;
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    scheduleMelody();
  } catch (e) { audio = false; AC = null; }
  syncSound();
  updateAudio();
}

function stopAudio() {
  clearTimeout(melodyTimer);
  if (!AC) return;
  try { AC.close(); } catch (e) {}
  AC = null; audio = false; syncSound();
}

/* 音乐盒：越往下越慢、越低、越轻，最后消失 */
function scheduleMelody() {
  clearTimeout(melodyTimer);
  if (!audio) return;
  // 被浏览器挂起时不要排音符，否则恢复瞬间会全糊在一起
  if (AC.state !== 'running') { melodyTimer = setTimeout(scheduleMelody, 420); return; }
  const p = D;
  if (p < .46) {
    const note = MEL[melodyStep % MEL.length] * Math.pow(2, -p * .045);
    playBell(note, .15 * (1 - clamp(p / .46)));
  }
  melodyStep++;
  const gap = lerp(680, 1500, clamp(p / .46));
  melodyTimer = setTimeout(scheduleMelody, gap * (.92 + Math.random() * .26));
}

function playBell(freq, amp) {
  if (!audio || amp <= .001) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'triangle'; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(amp, t + .015);
  g.gain.exponentialRampToValueAtTime(.0001, t + 2.6);
  o.connect(g); g.connect(bellBus); o.start(t); o.stop(t + 2.8);

  const o2 = AC.createOscillator(), g2 = AC.createGain();
  o2.type = 'sine'; o2.frequency.value = freq * 2.005;
  g2.gain.setValueAtTime(0, t);
  g2.gain.linearRampToValueAtTime(amp * .22, t + .01);
  g2.gain.exponentialRampToValueAtTime(.0001, t + 1.3);
  o2.connect(g2); g2.connect(bellBus); o2.start(t); o2.stop(t + 1.5);
}

function updateAudio() {
  if (!audio) return;
  const now = AC.currentTime, p = D;
  warmG.gain.setTargetAtTime(.105 * (1 - clamp(p / .30)), now, 1.4);
  warmF.frequency.setTargetAtTime(1600 - p * 950, now, 2);
  darkG.gain.setTargetAtTime(
    .2 * clamp((p - .18) / .45) * (1 - clamp((p - .70) / .10)), now, 1.2);
  humG.gain.setTargetAtTime(.11 * clamp((p - .50) / .30), now, 1.0);
  staticG.gain.setTargetAtTime(.1 * clamp((p - .58) / .24), now, .8);
}

/* 电流的噼啪 */
function staticCrackle() {
  if (!audio) return;
  const t = AC.currentTime;
  const n = AC.createBufferSource(); n.buffer = nbuf;
  const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3200;
  const g = AC.createGain();
  const v = .05 + Math.random() * .12;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + .004);
  g.gain.exponentialRampToValueAtTime(.0005, t + .05 + Math.random() * .1);
  n.connect(f); f.connect(g); g.connect(master);
  n.start(t, Math.random() * 1.5); n.stop(t + .2);
}
function ding() {
  if (!audio) return;
  const t = AC.currentTime;
  [880, 1760].forEach((f, i) => {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(i ? .04 : .09, t + .01);
    g.gain.exponentialRampToValueAtTime(.0001, t + (i ? .5 : 1.1));
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.2);
  });
}
function thump(v = .15) {
  if (!audio) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(72, t);
  o.frequency.exponentialRampToValueAtTime(34, t + .2);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + .3);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + .32);
}
function whisperSound() {
  if (!audio) return;
  const t = AC.currentTime;
  const src = AC.createBufferSource(); src.buffer = nbuf;
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 4;
  const g = AC.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.1, t + .35);
  g.gain.linearRampToValueAtTime(0, t + 1.7);
  src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + 1.8);
}
function scream() {
  if (!audio) return;
  const t = AC.currentTime;
  const ws = AC.createWaveShaper();
  const curve = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) curve[i] = Math.tanh((i / 1024 - 1) * 14);
  ws.curve = curve;
  const g = AC.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(.5, t + .02);
  g.gain.exponentialRampToValueAtTime(.0005, t + 1.5);
  ws.connect(g); g.connect(master);
  [392, 466, 622, 933].forEach(f => {
    const o = AC.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * .42, t + 1.4);
    o.connect(ws); o.start(t); o.stop(t + 1.5);
  });
  const n = AC.createBufferSource(); n.buffer = nbuf;
  const ng = AC.createGain();
  ng.gain.setValueAtTime(.5, t);
  ng.gain.exponentialRampToValueAtTime(.0005, t + 1.1);
  n.connect(ng); ng.connect(master); n.start(t); n.stop(t + 1.2);
}

/* ---------------------------------------------------------------- 顶部按钮 */
function syncSound() {
  const b = $('#sound');
  b.textContent = LANG === 'zh'
    ? (audio ? '♪ 关闭声音' : '♪ 打开声音')
    : (audio ? '♪ Sound off' : '♪ Sound on');
}
/* 用户第一次碰页面就把声音打开（浏览器要求一次手势） */
function bindFirstGesture() {
  const kick = e => {
    if (e.target && e.target.closest && e.target.closest('#sound')) return;
    if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
    if (audio || soundChosen) return;
    startAudio();
  };
  addEventListener('pointerdown', kick, true);
  addEventListener('keydown', kick, true);
}

/* ---------------------------------------------------------------- 滚动引擎 */
let heights = [], tops = [], ticking = false;
let camVisits = 0, camSeen = false, scareDone = false, camPerm = false, camAt = 0;
const liftEl = $('#lift'), deepEl = $('#deep'), camBox = $('.cam');

function measure() {
  heights = secs.map(s => s.offsetHeight);
  tops = secs.map(s => s.getBoundingClientRect().top + scrollY);
}
const stickyP = el => clamp((scrollY - (el.getBoundingClientRect().top + scrollY)) / (el.offsetHeight - innerHeight));

/* 站内导航：往下永远只走一层，往上随便。
   一是保住叙事，二来也符合这栋楼的规矩。 */
let steppedHint = false;
function stepDown() {
  const max = document.documentElement.scrollHeight - innerHeight;
  const next = tops.find(t => t > scrollY + 80);
  const y = Math.min(next !== undefined ? next : scrollY + innerHeight * .9, max);
  window.scrollTo({ top: y, behavior: 'smooth' });
  if (!steppedHint) { steppedHint = true; toast(TXT[LANG].oneFloor); }
}
function goTo(el) {
  if (!el) return;
  const y = el.getBoundingClientRect().top + scrollY;
  if (y > scrollY + 40) stepDown();
  else window.scrollTo({ top: Math.max(0, y - 8), behavior: 'smooth' });
}

function frame() {
  ticking = false;
  if (!tops.length) measure();
  const vh = innerHeight, mid = scrollY + vh * .5;

  let i = 0;
  while (i < secs.length - 1 && tops[i] + heights[i] <= mid) i++;
  const s = secs[i], n = secs[Math.min(i + 1, secs.length - 1)];
  const p = clamp(((mid - tops[i]) / heights[i] - .6) / .4);

  const bg = mixHex(s.dataset.b, n.dataset.b, p);
  const fg = mixHex(s.dataset.f, n.dataset.f, p);
  const ac = mixHex(s.dataset.a, n.dataset.a, p);
  D = lerp(+s.dataset.d, +n.dataset.d, p);

  root.style.setProperty('--bg', bg);
  root.style.setProperty('--fg', fg);
  root.style.setProperty('--ac', ac);
  root.style.setProperty('--d', D.toFixed(3));

  // 噪点 / 暗角 / 扫描线
  const floor = inside ? .1 : 0;
  grain.style.opacity = Math.max(floor, clamp((D - .42) * .34, 0, .15)).toFixed(3);
  vig.style.opacity = Math.max(floor * 1.6, clamp((D - .28) * 1.15, 0, .82)).toFixed(3);
  scan.style.opacity = clamp((D - .68) * 1.4, 0, .42).toFixed(3);

  // 导航词句变坏
  swaps.forEach(o => {
    const w = D > o.th ? o.key() : o.orig;
    if (o.el.textContent !== w) o.el.textContent = w;
  });

  // 楼层与标高
  const inLift = scrollY + vh * .5 > tops[secs.indexOf(liftEl)] &&
                 scrollY + vh * .5 < tops[secs.indexOf(liftEl)] + liftEl.offsetHeight;
  let floorLabel, depth;
  if (inLift) {
    const lp = stickyP(liftEl);
    const st = [[0, '01', 0], [.13, 'B1', -4], [.30, 'B2', -8], [.47, 'B3', -12], [.64, 'B4', -16], [.82, '——', -16]];
    let cur = st[0], nxt = st[1];
    for (let k = 0; k < st.length - 1; k++) if (lp >= st[k][0]) { cur = st[k]; nxt = st[k + 1]; }
    const q = clamp((lp - cur[0]) / (nxt[0] - cur[0]));
    floorLabel = cur[1];
    depth = lerp(cur[2], nxt[2], q);
    updateLift(lp);
  } else {
    floorLabel = s.dataset.floor || 'R';
    depth = +s.dataset.depth || 0;
  }
  railFloor.textContent = floorLabel;
  railDepth.textContent = (depth > 0 ? '+' : '') + depth.toFixed(1).replace('-', '−') + ' m';
  railTicks.forEach(t => t.classList.toggle('on', t.dataset.f === floorLabel));

  const b4 = railTicks.find(t => t.dataset.f === 'B4');
  if (b4) b4.classList.toggle('show', D > .80 || floorLabel === 'B4');
  rail.classList.toggle('on', D > .012 || scrollY > innerHeight * .6);

  // 标题
  let title = TXT[LANG].titleA;
  if (D > .86) title = TXT[LANG].titleF;
  else if (D > .72) title = TXT[LANG].titleE;
  else if (D > .58) title = TXT[LANG].titleD;
  else if (D > .44) title = TXT[LANG].titleC;
  else if (D > .26) title = TXT[LANG].titleB;
  if (!document.hidden && document.title !== title) document.title = title;

  // 立面 / 平面
  updateElevation();
  $('#rentAside').style.opacity = D > .5 ? 1 : 0;
  if (D > .66) { const h = $('#faq h2'); if (h && !h.dataset.gl) { h.dataset.gl = 1; h.classList.add('glitch'); h.dataset.text = h.textContent; } }

  updateCam();
  updateDeep();
  updateAudio();
}

/* 安防画面 */
function updateCam() {
  if (!camBox) return;
  const r = camBox.getBoundingClientRect(), vh = innerHeight;
  const prog = clamp((vh - r.top) / (vh + r.height));

  // 第一次划过这一屏一半：报警。之后不再撤销，往回滚也没用。
  if (!camPerm && prog > .52) {
    camPerm = true;
    camAt = performance.now();
    camSmudge.classList.add('on');
    camStatic.style.opacity = .85;
    setTimeout(() => { camStatic.style.opacity = 0; }, 140);
    if (audio) staticCrackle();
  }

  const svg = camBox.querySelector('svg');
  if (svg) {
    const creep = camPerm ? Math.min(.07, (performance.now() - camAt) / 90000) : 0;
    // 偏到左边墙根，不站正中
    const t = (camVisits > 1 ? .62 : .72) - creep;
    placeFigure(svg, t, camPerm ? .95 : 0, 0, camPerm ? -170 : 0);
  }
  motionEl.style.opacity = camPerm ? 1 : 0;

  const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  if (camVisits > 1) {
    setText(camLabel, LANG === 'zh' ? 'B1 · 你住的这栋' : 'B1 · THIS BUILDING');
    setText(camCap, LANG === 'zh' ? '实时画面 · 本楼' : 'LIVE · this building');
  } else {
    setText(camLabel, LANG === 'zh' ? 'B1 · 地下走廊' : 'B1 · BASEMENT CORRIDOR');
    setText(camCap, LANG === 'zh'
      ? (camPerm ? '画面里好像有东西。' : '示例画面 · 非本楼')
      : (camPerm ? 'There appears to be something in frame.' : 'Sample footage · not this building'));
  }
}

/* 底层 */
function updateDeep() {
  if (!deepEl || inside) return;
  const p = stickyP(deepEl);
  deepTexts.forEach((el, k) => el.classList.toggle('on', p > .06 + k * .155));
  deepStage.style.transform = `scale(${(1 + p * .42).toFixed(3)})`;
  if (deepStage) {
    const svg = deepStage.querySelector('svg');
    if (svg) placeFigure(svg, lerp(.9, .3, Math.pow(p, 1.5)), clamp((p - .05) * 1.6) * .9, clamp((1 - p) * 2.2));
  }
  if (p > .78 && !scareDone && !inside) jumpscare();
}

/* ---------------------------------------------------------------- 惊吓 */
function jumpscare() {
  scareDone = true;
  inside = true;
  const sc = $('#scare');
  sc.classList.add('on');
  if (!reduceMotion) document.body.classList.add('shake');
  scream();
  document.title = LANG === 'zh' ? '你到家了。' : 'You are home.';
  setTimeout(() => {
    sc.classList.remove('on');
    document.body.classList.remove('shake');
    insideEl.style.opacity = 1;
    deepTexts.forEach(p => p.classList.remove('on'));
    $('#backTop').textContent = TXT[LANG].end;
    toast(LANG === 'zh' ? '别按了。' : 'Do not bother.');
    frame();
  }, reduceMotion ? 400 : 1050);
}

/* ---------------------------------------------------------------- 杂项 */
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.remove('on'), 3600);
}

let idleT, wi = 0;
function poke() {
  whisperEl.classList.remove('on');
  clearTimeout(idleT);
  idleT = setTimeout(() => {
    if (D > .55 && !$('#scare').classList.contains('on')) {
      whisperEl.textContent = TXT[LANG].whisper[wi++ % TXT[LANG].whisper.length];
      whisperEl.classList.add('on');
      if (audio) whisperSound();
    }
  }, 7000);
}

let swaps = [];
function buildSwaps() {
  swaps = $$('[data-swap]').map(el => {
    const [th, key] = el.dataset.swap.split(':');
    return { el, th: +th, orig: el.textContent, key: () => TXT[LANG][key] || el.textContent };
  });
}

let counted = false;
function bindCounters() {
  const el = $('[data-count]');
  if (!el) return;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || counted) return;
    counted = true;
    $$('[data-count]').forEach(node => {
      const goal = +node.dataset.count, t0 = performance.now();
      (function step(now) {
        const k = clamp((now - t0) / 1500);
        node.textContent = Math.floor(goal * (1 - Math.pow(1 - k, 3))).toLocaleString(LANG === 'zh' ? 'zh-CN' : 'en-GB');
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: .4 }).observe(el);
}

function bindCam() {
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      camVisits++;
      camStatic.style.opacity = .55;
      setTimeout(() => camStatic.style.opacity = 0, 110);
    }
  }, { threshold: .35 }).observe(camBox);
}

function tick() {
  const now = new Date();
  const loc = LANG === 'zh' ? 'zh-CN' : 'en-GB';
  $('#clock').textContent = now.toLocaleTimeString(loc, { hour12: false });
  camTime.textContent = now.toISOString().slice(0, 10) + '  ' + now.toLocaleTimeString(loc, { hour12: false });
  const el = Math.floor((Date.now() - startedAt) / 1000);
  $('#dwell').textContent = String(Math.floor(el / 60)).padStart(2, '0') + ':' + String(el % 60).padStart(2, '0');
}
const startedAt = Date.now();

/* ---------------------------------------------------------------- 初始化 */
function initScareFace() {
  $('#scareface').innerHTML = `<svg viewBox="0 0 400 500" aria-hidden="true">
  <defs>
    <radialGradient id="sface" cx="50%" cy="40%" r="62%">
      <stop offset="0" stop-color="#241d19"/><stop offset="52%" stop-color="#0e0b09"/>
      <stop offset="100%" stop-color="#000"/>
    </radialGradient>
    <radialGradient id="sglow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#efe4ce" stop-opacity=".85"/>
      <stop offset="55%" stop-color="#cbb693" stop-opacity=".3"/>
      <stop offset="100%" stop-color="#cbb693" stop-opacity="0"/>
    </radialGradient>
    <filter id="sblur"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="swarp">
      <feTurbulence type="fractalNoise" baseFrequency="0.016 0.022" numOctaves="2" seed="11" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="12" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
  <rect width="400" height="500" fill="#000"/>
  <g filter="url(#swarp)">
    <ellipse cx="200" cy="252" rx="168" ry="244" fill="url(#sface)"/>
    <ellipse cx="200" cy="196" rx="160" ry="118" fill="#070605" opacity=".9" filter="url(#sblur)"/>
    <ellipse cx="146" cy="212" rx="23" ry="9" fill="url(#sglow)" filter="url(#sblur)"/>
    <ellipse cx="254" cy="212" rx="23" ry="9" fill="url(#sglow)" filter="url(#sblur)"/>
    <ellipse cx="146" cy="212" rx="6.5" ry="7" fill="#030202"/>
    <ellipse cx="254" cy="212" rx="6.5" ry="7" fill="#030202"/>
    <path d="M172 336 Q200 348 228 336" stroke="#150f0c" stroke-width="7" fill="none" opacity=".8" filter="url(#sblur)"/>
  </g>
  </svg>`;
}

function boot() {
  const q = new URLSearchParams(location.search);
  if (q.get('lang') === 'en') LANG = 'en';

  captureZh();
  buildElevation();
  buildPortraits();
  buildAmenityArt();
  buildCorridorTo($('#camStage'));
  buildCorridorTo(deepStage);
  buildPlan();
  buildFloorsList();
  buildRail();
  initScareFace();

  // 电梯日志与按钮依赖语言，先建一次
  buildLift();

  applyStatic();
  buildSwaps();
  $('#lang').textContent = LANG === 'zh' ? 'EN' : '中文';
  syncSound();
  bindCounters();
  bindCam();

  measure();
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } poke(); }, { passive: true });
  addEventListener('resize', () => { measure(); frame(); });
  addEventListener('load', () => { measure(); frame(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); frame(); });

  $('#floorList').addEventListener('click', e => {
    const li = e.target.closest('li'); if (!li) return;
    toggleFloor(+li.dataset.i);
  });

  $('#sound').addEventListener('click', () => {
    soundChosen = true;
    audio ? stopAudio() : startAudio();
  });
  $('#heroSound').addEventListener('click', () => {
    soundChosen = true;
    startAudio();
    toast(LANG === 'zh' ? '楼下有人接你了。' : 'Someone is coming to meet you.');
  });
  bindFirstGesture();

  // 站内链接：往下不许跳楼
  addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (!id || id === 'top') return;
    const t = document.getElementById(id);
    if (!t) return;
    if (t.getBoundingClientRect().top + scrollY > scrollY + 40) {
      e.preventDefault();
      stepDown();
    }
  });
  $('#lang').addEventListener('click', () => {
    LANG = LANG === 'zh' ? 'en' : 'zh';
    $('#lang').textContent = LANG === 'zh' ? 'EN' : '中文';
    applyStatic(); buildSwaps();
    buildLift(); buildFloorsList(); syncSound(); tick(); frame();
  });

  $('#foreverBtn').addEventListener('mouseenter', e => e.currentTarget.textContent = TXT[LANG].forever);
  $('#foreverBtn').addEventListener('mouseleave', e => e.currentTarget.textContent = LANG === 'zh' ? '我住下来' : 'I will stay');

  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    $('#formmsg').textContent = TXT[LANG].formOk;
    startAudio();
  });

  $('#backTop').addEventListener('click', e => {
    if (inside) { e.preventDefault(); toast(TXT[LANG].end); return; }
    poke();
  });

  let leftAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      leftAt = Date.now();
      if (D > .4 || inside) document.title = TXT[LANG].titleHidden;
    } else {
      frame();
      if ((D > .4 || inside) && leftAt && Date.now() - leftAt > 1500) {
        toast(TXT[LANG].toastBack.replace('{s}', Math.round((Date.now() - leftAt) / 1000)));
      }
    }
  });

  // 越往下，东西越容易抖
  setInterval(() => {
    if (D < .3 || reduceMotion) return;
    const all = $$('.twitch'); if (!all.length) return;
    const el = all[Math.floor(Math.random() * all.length)];
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    if (Math.random() < D * .7) {
      const k = D * D * 9;
      const base = el.style.transform;
      el.style.transform = `translate(${(Math.random() - .5) * k}px,${(Math.random() - .5) * k}px)`;
      setTimeout(() => el.style.transform = base, 70 + Math.random() * 110);
    }
  }, 130);

  // 噪点画布
  const nctx = grain.getContext('2d');
  const img = nctx.createImageData(480, 270);
  setInterval(() => {
    if (+grain.style.opacity < .01) return;
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (Math.random() - .5) * 96;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    nctx.putImageData(img, 0, 0);
  }, 70);

  setInterval(() => {
    tick();
    if (audio && D > .8) { thump(inside ? .3 : .12 + D * .12); setTimeout(() => thump(.07), 220); }
    if (D > .3) updateElevation();
  }, 1000);

  // 越接近底层，电流噼啪越密
  setInterval(() => {
    if (audio && D > .56 && Math.random() < (D - .52) * 2.4) staticCrackle();
  }, 240);

  tick();
  frame();
  poke();

  // 调试参数：?scare=1 预览惊吓帧，?liftp=0.6 预览电梯中段，?cam=1 预览报警后的监控
  if (q.has('scare')) { $('#scare').classList.add('on'); }
  if (q.has('liftp')) updateLift(+q.get('liftp'));
  if (q.has('cam')) { camPerm = true; camAt = performance.now(); camSmudge.classList.add('on'); }

  // 调试：?at=0.6 直接跳到文档 60% 处（截图验收用）
  const at = new URLSearchParams(location.search).get('at');
  if (at) {
    const go = () => {
      const y = (document.documentElement.scrollHeight - innerHeight) * +at;
      root.style.scrollBehavior = 'auto';
      window.scrollTo(0, y);
      measure();
      frame();
      root.style.scrollBehavior = '';
    };
    go();
    requestAnimationFrame(go);
    setTimeout(go, 120);
  }
}

function buildCorridorTo(host) {
  if (!host) return;
  host.innerHTML = buildCorridor();
}

/* 页面加载后的一点点"预谋" */
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
else boot();

})();







