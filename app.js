import { setupCarousel } from './carousel.js?v=2026120903';

const translations = {
  zh: {
    header_language: "English",
    founded_live: "实时计时",
    founded_label: "厂牌成立于",
    founded_time: "2025 年 4 月 21 日 15:53（北京时间）",
    founded_heading: "厂牌已建立",
    founded_days: "天",
    founded_hours: "小时",
    founded_minutes: "分钟",
    founded_seconds: "秒",
    journey_title_first: "四个起点，",
    journey_title_last: "同一个厦门",
    journey_then: "此前，我们的人生轨迹各不相同，",
    journey_now: "现在，正在创造属于我们的羁绊。",
    journey_origins: "乌海 · 包头 · 石家庄 · 沧州 → 厦门",
    journey_study: "我们现在都在厦门读书。",
    journey_motion_toggle: '暂停或继续箭头动效',
    journey_aria: "乌海、包头、石家庄和沧州的路线汇到厦门",
    journey_city_0: "乌海",
    journey_city_1: "包头",
    journey_city_2: "石家庄",
    journey_city_3: "沧州",
    journey_city_4: "厦门",

    site_title: '新时代集团官网',
    brand_name: '新时代集团',
    brand_home: '新时代集团官网首页',
    nav_label: '主导航',
    nav_home: '新时代集团简介',
    nav_about: '厂牌成员',
    nav_edu: '线下活动',
    nav_bonds: 'NEG 的羁绊',
    bond_filter_title: "羁绊组合",

    bond_reset: "全部组合",
    bond_group_2: "两人羁绊",
    bond_group_3: "三人羁绊",
    bond_group_4: "NEG 羁绊",

    bond_graph_label: "四位成员、十一组羁绊的连线图",
    bond_default_status: "全部 11 组",
    bond_motion_label: "暂停波浪",
    bond_pick_3: "李永超 · 李妍",
    bond_chip_3: "超·妍",
    bond_pick_5: "李永超 · 张旭宁",
    bond_chip_5: "超·宁",
    bond_pick_9: "李永超 · 刘一韬",
    bond_chip_9: "超·韬",
    bond_pick_6: "李妍 · 张旭宁",
    bond_chip_6: "妍·宁",
    bond_pick_10: "李妍 · 刘一韬",
    bond_chip_10: "妍·韬",
    bond_pick_12: "张旭宁 · 刘一韬",
    bond_chip_12: "宁·韬",
    bond_pick_7: "李永超 · 李妍 · 张旭宁",
    bond_chip_7: "超·妍·宁",
    bond_pick_11: "李永超 · 李妍 · 刘一韬",
    bond_chip_11: "超·妍·韬",
    bond_pick_13: "李永超 · 张旭宁 · 刘一韬",
    bond_chip_13: "超·宁·韬",
    bond_pick_14: "李妍 · 张旭宁 · 刘一韬",
    bond_chip_14: "妍·宁·韬",
    bond_pick_15: "四人齐聚",
    bond_chip_15: "四人齐聚",
    nav_contact: '联系我们',
    menu_open: '打开导航',
    menu_close: '关闭导航',
    language_switch: 'Switch to English',
    home_title: '新时代集团',
    home_members: '认识我们的成员',
    members_motion: '暂停旋转',
    members_resume: '继续旋转',
    name_yongchao: '李永超',
    name_yitao: '刘一韬',
    name_xuning: '张旭宁',
    name_yan: '李妍',
    events_empty: '暂无公开活动记录。',
    bonds_title_tail: '的羁绊',
    bonds_intro: '四个人，各有各的轨迹。重叠的那一部分，叫 NEG。',
    contact_place: '厦门大学 · 海洋环境生态学研究组',
    contact_address: '厦门市翔安区翔安南路 4221-106 号',
    contact_ceg: '厦门大学 CEG 官网',
    footer_home: '返回首页',
    carousel_pages: '轮播切换',
    carousel_slide: '第 {index} 张',
    carousel_video: '第 {index} 张：视频',
    carousel_play: '播放视频',
    carousel_pause: '暂停视频',
    carousel_sound_on: '开启声音',
    carousel_sound_off: '静音',
    danmaku_label: '弹幕',
    danmaku_input_label: '弹幕内容',
    danmaku_placeholder: '发一条弹幕',
    danmaku_display: '显示弹幕',
    danmaku_send: '发送',
    danmaku_length: '请输入 1 至 80 个字符。',
    danmaku_checking: '正在连接弹幕服务…',
    danmaku_unavailable: '这张轮播的弹幕服务暂不可用。',
    danmaku_sending: '发送中…',
    danmaku_saved: '已发送',
    danmaku_rate: '发送太频繁，请稍后再试。',
    danmaku_error: '暂时无法发送，请稍后再试。'
  },
  en: {
    header_language: "中文",
    founded_live: "Live timer",
    founded_label: "Founded on",
    founded_time: "21 April 2025, 15:53 (Beijing time)",
    founded_heading: "Time since we started",
    founded_days: "days",
    founded_hours: "hours",
    founded_minutes: "min",
    founded_seconds: "sec",
    journey_title_first: "Four starting points,",
    journey_title_last: " one Xiamen",
    journey_then: "Before, we each followed a different path.",
    journey_now: "Now, we’re building a bond of our own.",
    journey_origins: "Wuhai · Baotou · Shijiazhuang · Cangzhou → Xiamen",
    journey_study: "We all study in Xiamen now.",
    journey_motion_toggle: 'Pause or resume route animation',
    journey_aria: "Routes from Wuhai, Baotou, Shijiazhuang and Cangzhou converge in Xiamen",
    journey_city_0: "Wuhai",
    journey_city_1: "Baotou",
    journey_city_2: "Shijiazhuang",
    journey_city_3: "Cangzhou",
    journey_city_4: "Xiamen",

    site_title: 'New Era Group',
    brand_name: 'New Era Group',
    brand_home: 'New Era Group home',
    nav_label: 'Main navigation',
    nav_home: 'About NEG',
    nav_about: 'Members',
    nav_edu: 'Offline Events',
    nav_bonds: 'NEG Bonds',
    bond_filter_title: "Explore the bonds",

    bond_reset: "All combinations",
    bond_group_2: "Two-person bonds",
    bond_group_3: "Three-person bonds",
    bond_group_4: "NEG bond",

    bond_graph_label: "Connection map: four members and eleven combinations",
    bond_default_status: "All 11 combinations",
    bond_motion_label: "Pause waves",
    bond_pick_3: "Li Yongchao · Li Yan",
    bond_chip_3: "Chao·Yan",
    bond_pick_5: "Li Yongchao · Zhang Xuning",
    bond_chip_5: "Chao·Ning",
    bond_pick_9: "Li Yongchao · Liu Yitao",
    bond_chip_9: "Chao·Tao",
    bond_pick_6: "Li Yan · Zhang Xuning",
    bond_chip_6: "Yan·Ning",
    bond_pick_10: "Li Yan · Liu Yitao",
    bond_chip_10: "Yan·Tao",
    bond_pick_12: "Zhang Xuning · Liu Yitao",
    bond_chip_12: "Ning·Tao",
    bond_pick_7: "Li Yongchao · Li Yan · Zhang Xuning",
    bond_chip_7: "Chao·Yan·Ning",
    bond_pick_11: "Li Yongchao · Li Yan · Liu Yitao",
    bond_chip_11: "Chao·Yan·Tao",
    bond_pick_13: "Li Yongchao · Zhang Xuning · Liu Yitao",
    bond_chip_13: "Chao·Ning·Tao",
    bond_pick_14: "Li Yan · Zhang Xuning · Liu Yitao",
    bond_chip_14: "Yan·Ning·Tao",
    bond_pick_15: "All four",
    bond_chip_15: "All four",
    nav_contact: 'Contact',
    menu_open: 'Open navigation',
    menu_close: 'Close navigation',
    language_switch: '切换到中文',
    home_title: 'New Era Group',
    home_members: 'Meet the members',
    members_motion: 'Pause rotation',
    members_resume: 'Resume rotation',
    name_yongchao: 'Li Yongchao',
    name_yitao: 'Liu Yitao',
    name_xuning: 'Zhang Xuning',
    name_yan: 'Li Yan',
    events_empty: 'No public event records yet.',
    bonds_title_tail: 'Bonds',
    bonds_intro: 'Four people, four paths. Where they overlap is NEG.',
    contact_place: 'Coastal Ecology Group, Xiamen University',
    contact_address: '4221-106 Xiang’an South Road, Xiang’an District, Xiamen',
    contact_ceg: 'Xiamen University CEG website',
    footer_home: 'Back to home',
    carousel_pages: 'Carousel slides',
    carousel_slide: 'Slide {index}',
    carousel_video: 'Slide {index}: video',
    carousel_play: 'Play video',
    carousel_pause: 'Pause video',
    carousel_sound_on: 'Unmute',
    carousel_sound_off: 'Mute',
    danmaku_label: 'Live comments',
    danmaku_input_label: 'Comment text',
    danmaku_placeholder: 'Write a comment',
    danmaku_display: 'Show live comments',
    danmaku_send: 'Send',
    danmaku_length: 'Enter 1 to 80 characters.',
    danmaku_checking: 'Connecting to the comment service…',
    danmaku_unavailable: 'Comments are temporarily unavailable for this slide.',
    danmaku_sending: 'Sending…',
    danmaku_saved: 'Sent',
    danmaku_rate: 'Too many comments. Please try again later.',
    danmaku_error: 'The comment couldn’t be sent. Please try again.'
  }
};

let language = 'zh';
try {
  if (localStorage.getItem('neg-language') === 'en') language = 'en';
} catch {}

const text = key => translations[language][key];
const carousel = setupCarousel(text);
const nav = document.getElementById('main-nav');
const menu = document.getElementById('menu-btn');
const languageButton = document.getElementById('lang-btn');
const pageSections = [...document.querySelectorAll('[data-page]')];
const pageNames = new Set(pageSections.map(section => section.dataset.page));
const legacySections = new Map([
  ['about-intro', 'about'],
  ['about-skills', 'about'],
  ['edu-degree', 'edu'],
  ['edu-course', 'edu']
]);
const bondsPanel = document.querySelector('#page-bonds .bonds-panel');
let activePage;

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', text(open ? 'menu_close' : 'menu_open'));
}

menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
document.addEventListener('pointerdown', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});
window.matchMedia('(max-width: 940px)').addEventListener('change', () => setMenu(false));

function showPageFromHash() {
  const hash = location.hash.slice(1);
  const anchor = document.getElementById(hash);
  const section = anchor?.closest('[data-page]');
  const page = pageNames.has(hash)
    ? hash
    : section?.dataset.page ?? legacySections.get(hash) ?? 'home';

  for (const panel of pageSections) panel.hidden = panel.dataset.page !== page;
  for (const link of nav.querySelectorAll('a')) {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  setMenu(false);
  carousel.setHomeActive(page === 'home');
  if (section && anchor !== section) anchor.scrollIntoView();
  else if (activePage !== page) window.scrollTo(0, 0);
  activePage = page;
}

nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
window.addEventListener('hashchange', showPageFromHash);

const bondMembers = ['yongchao', 'yan', 'xuning', 'yitao'];
const bondStage = bondsPanel.querySelector('[data-bond-network]');
const bondStatus = bondsPanel.querySelector('#neg-bond-status');
const bondHighlight = bondsPanel.querySelector('#neg-bond-highlight');
const bondMotion = bondsPanel.querySelector('.neg-bond-motion');
const bondRoutes = [...bondsPanel.querySelectorAll('[data-route]')];
const bondTags = [...bondsPanel.querySelectorAll('button[data-bond-filter]')];
// Keep the endpoints and meeting points fixed while the middle of each thread undulates.
const reduceBondMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wavePaths = bondRoutes.flatMap(route => [...route.querySelectorAll('path')]).map((path, i) => {
  const rest = path.getAttribute('d');
  const base = rest.match(/-?\d+(?:\.\d+)?/g).map(Number);
  const [x,y,a,b,c,d,endX,endY] = base;
  const length = Math.hypot(endX - x, endY - y);
  const samples = Array.from({length: 19}, (_, k) => {
    const t = k / 18, q = 1-t;
    const bx = q**3*x + 3*q*q*t*a + 3*q*t*t*c + t**3*endX;
    const by = q**3*y + 3*q*q*t*b + 3*q*t*t*d + t**3*endY;
    const dx = q*q*(a-x) + 2*q*t*(c-a) + t*t*(endX-c);
    const dy = q*q*(b-y) + 2*q*t*(d-b) + t*t*(endY-d);
    const tangent = Math.hypot(dx,dy) || 1, strength = Math.sin(Math.PI*t)**1.2;
    return {bx,by,nx:-dy/tangent*strength,ny:dx/tangent*strength,offset:t*Math.PI*(length > 300 ? 3.4 : 2.5)};
  });
  return {path,rest,samples,phase:i*.52,amplitude:path.parentElement.hasAttribute('data-outer-ring') ? 3 : Math.min(7.5,length*.061),rate:1.76+(i%4)*.11};
});
let activeWavePaths = [];
let wavePaused = false;
let waveVisible = !('IntersectionObserver' in window);
let waveFrame = 0, previousWaveStamp = null, waveTime = 0;
function waveTick(now) {
  waveFrame = 0;
  if (wavePaused || reduceBondMotion.matches || !waveVisible || document.hidden) {
    previousWaveStamp = null;
    return;
  }
  if (previousWaveStamp === null || now - previousWaveStamp >= 29) {
    if (previousWaveStamp !== null) waveTime += Math.min(55, now - previousWaveStamp) / 1000;
    previousWaveStamp = now;
    const round = n => Math.round(n*10)/10;
    for (const {path,samples,phase,amplitude,rate} of wavePaths) {
      const points = samples.map(({bx,by,nx,ny,offset}) => {
        const wave = Math.sin(offset-waveTime*rate+phase)*amplitude;
        return [bx+nx*wave,by+ny*wave];
      });
      let d = 'M'+round(points[0][0])+' '+round(points[0][1]);
      for (let k=1;k<points.length-1;k++) {
        const [x,y]=points[k], [u,v]=points[k+1];
        d += ' Q'+round(x)+' '+round(y)+' '+round((x+u)/2)+' '+round((y+v)/2);
      }
      d += ' L'+round(points.at(-1)[0])+' '+round(points.at(-1)[1]);
      path.setAttribute('d',d);
    }
    for (const [original, clone] of activeWavePaths) clone.setAttribute('d', original.getAttribute('d'));
  }
  waveFrame = requestAnimationFrame(waveTick);
}
function syncBondWave() {
  bondMotion.hidden = reduceBondMotion.matches;
  bondMotion.setAttribute('aria-pressed', String(wavePaused));
  if (reduceBondMotion.matches) {
    for (const {path, rest} of wavePaths) path.setAttribute('d', rest);
    for (const [original, clone] of activeWavePaths) clone.setAttribute('d', original.getAttribute('d'));
  }
  if (wavePaused || reduceBondMotion.matches || !waveVisible || document.hidden) {
    if (waveFrame) cancelAnimationFrame(waveFrame);
    waveFrame = 0;
    previousWaveStamp = null;
  } else if (!waveFrame) {
    waveFrame = requestAnimationFrame(waveTick);
  }
}
bondMotion.addEventListener('click', () => { wavePaused = !wavePaused; syncBondWave(); });
reduceBondMotion.addEventListener?.('change', syncBondWave);
document.addEventListener('visibilitychange', syncBondWave);
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => { waveVisible = entry.isIntersecting; syncBondWave(); }).observe(bondStage);
}
syncBondWave();

let bondSelection = 0;
function updateBondsCaption() {
  if (!bondSelection) {
    bondStatus.textContent = text('bond_default_status');
    return;
  }
  const names = bondMembers.filter((_, i) => bondSelection & (1 << i)).map(key => text('name_' + key));
  const sizeLabel = text('bond_group_' + names.length);
  bondStatus.textContent = sizeLabel + ' · ' + names.join(language === 'en' ? ', ' : '、');
}

function selectBond(mask) {
  const route = bondRoutes.find(el => Number(el.dataset.route) === mask);
  if (mask !== 0 && !route) return;
  bondSelection = mask;
  bondStage.dataset.filtered = String(mask !== 0);
  bondStage.dataset.neg = String(mask === 15);
  bondTags.forEach(el => el.setAttribute('aria-pressed', String(Number(el.dataset.bondFilter) === mask)));
  bondHighlight.replaceChildren();
  activeWavePaths = [];
  if (route) {
    for (const item of route.children) {
      const copy = item.cloneNode(true);
      bondHighlight.append(copy);
      if (item.tagName.toLowerCase() === 'path') activeWavePaths.push([item, copy]);
    }
  }
  updateBondsCaption();
}

bondsPanel.addEventListener('click', event => {
  const option = event.target.closest('button[data-bond-filter]');
  if (option) selectBond(Number(option.dataset.bondFilter));
});

function applyLanguage() {
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  document.title = text('site_title');
  for (const element of document.querySelectorAll('[data-i18n]')) {
    element.textContent = text(element.dataset.i18n);
  }
  for (const [attribute, key] of [['aria-label', 'label'], ['title', 'title'], ['placeholder', 'placeholder']]) {
    for (const element of document.querySelectorAll('[data-i18n-' + key + ']')) {
      element.setAttribute(attribute, text(element.getAttribute('data-i18n-' + key)));
    }
  }
  const languageLabel = text('language_switch');
  languageButton.setAttribute('aria-label', languageLabel);
  languageButton.title = languageLabel;
  setMenu(menu.getAttribute('aria-expanded') === 'true');
  updateBondsCaption();
  carousel.updateLanguage();
}

languageButton.addEventListener('click', () => {
  language = language === 'zh' ? 'en' : 'zh';
  try { localStorage.setItem('neg-language', language); } catch {}
  applyLanguage();
});

applyLanguage();
showPageFromHash();



const journeySvg = document.querySelector('#journey figure > svg');
const journeyToggle = document.querySelector('.journey-motion-toggle');
const journeyPrefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
if (journeyToggle && typeof journeySvg?.pauseAnimations === 'function') {
  let pausedByReader = false;
  let inView = !('IntersectionObserver' in window);
  function syncJourneyMotion() {
    journeyToggle.hidden = journeyPrefersReduced.matches;
    journeyToggle.setAttribute('aria-pressed', String(pausedByReader));
    const shouldPause = pausedByReader || journeyPrefersReduced.matches || !inView || document.hidden;
    if (shouldPause) journeySvg.pauseAnimations();
    else journeySvg.unpauseAnimations();
  }
  journeyToggle.addEventListener('click', () => { pausedByReader = !pausedByReader; syncJourneyMotion(); });
  journeyPrefersReduced.addEventListener?.('change', syncJourneyMotion);
  document.addEventListener('visibilitychange', syncJourneyMotion);
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncJourneyMotion();
  }).observe(journeySvg);
  syncJourneyMotion();
}

const negFounding = document.querySelector('#neg-founding-time');
const negClock = document.querySelector('.neg-live-clock');
if (negFounding && negClock) {
  const startTime = Date.parse(negFounding.dateTime);
  const cells = Array.from(negClock.querySelectorAll('.neg-clock-number'));
  let nextTick;
  function updateNegClock() {
    clearTimeout(nextTick);
    const now = Date.now();
    const t = Math.max(0, Math.floor((now - startTime) / 1000));
    const values = [Math.floor(t / 86400), Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, t % 60];
    cells.forEach((el, i) => {
      const value = i === 0 ? String(values[i]) : String(values[i]).padStart(2, '0');
      if (el.textContent !== value) el.textContent = value;
    });
    if (!document.hidden) nextTick = setTimeout(updateNegClock, 1000 - now % 1000);
  }
  if (Number.isFinite(startTime) && cells.length === 4) {
    document.addEventListener('visibilitychange', updateNegClock);
    updateNegClock();
  }
}

const originalHeader = document.querySelector('.original-header');
const desktopCover = matchMedia('(min-width: 1151px)');
const logo = document.getElementById('neg-header-logo');
function syncOriginalHeader() {
  const over = desktopCover.matches && activePage === 'home' && scrollY <= 50;
  originalHeader.classList.toggle('is-over-cover', over);
  const src = 'assets/cover/logo-' + (over ? 'white' : 'red') + '.webp';
  if (logo.getAttribute('src') !== src) logo.src = src;
}
window.addEventListener('scroll', syncOriginalHeader, { passive: true });
window.addEventListener('hashchange', syncOriginalHeader);
desktopCover.addEventListener?.('change', syncOriginalHeader);
syncOriginalHeader();

const orbit = document.querySelector('.member-orbit');
const orbitToggle = document.querySelector('.member-motion-toggle');
if (orbit && orbitToggle) {
  const reduceOrbitMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const updateOrbitControl = () => { orbitToggle.hidden = reduceOrbitMotion.matches; };
  orbitToggle.addEventListener('click', () => {
    const paused = orbit.classList.toggle('is-paused');
    orbitToggle.toggleAttribute('data-paused', paused);
  });
  reduceOrbitMotion.addEventListener?.('change', updateOrbitControl);
  updateOrbitControl();
}
