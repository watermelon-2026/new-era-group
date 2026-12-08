import { setupCarousel } from './carousel.js?v=20261208';

const translations = {
  zh: {
    header_language: "English",
    header_search: "搜索…",
    header_search_label: "站内搜索",
    header_college: "学院主页",
    header_no_result: "未找到相符内容",
    founded_label: "厂牌成立于",
    founded_time: "2025 年 4 月 21 日 15:53（北京时间）",
    founded_heading: "厂牌已建立",
    founded_days: "天",
    founded_hours: "小时",
    founded_minutes: "分钟",
    founded_seconds: "秒",
    journey_title: "四个起点，同一个厦门",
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
    nav_contact: '联系我们',
    menu_open: '打开导航',
    menu_close: '关闭导航',
    language_switch: 'Switch to English',
    home_title: '新时代集团',
    home_members: '认识我们的成员',
    members_org: '厦门大学海洋环境生态学研究组（CEG）',
    members_cohort: '2024 级硕士生',
    members_source: '资料与三位成员的照片来源 · 厦门大学 CEG 在读研究生名单',
    name_yongchao: '李永超',
    name_yitao: '刘一韬',
    name_xuning: '张旭宁',
    name_yan: '李妍',
    topic_plankton: '浮游生物研究',
    topic_model: '生态模型预测与分析',
    topic_imaging: '偏振图像处理',
    events_empty: '暂无公开活动记录。',
    bonds_title_tail: '的羁绊',
    bonds_intro: '四个人，各有各的轨迹。重叠的那一部分，叫 NEG。',
    bonds_center_label: 'NEG，四人的共同交集',
    bonds_default: '点选头像，单独看每个人的圆。',
    bonds_selected: '正在看{member}的圆。点中央的 NEG，回到四人视图。',
    contact_place: '厦门大学 · 海洋环境生态学研究组',
    contact_address: '厦门市翔安区翔安南路 4221-106 号',
    contact_ceg: '厦门大学 CEG 官网',
    footer_home: '返回首页',
    carousel_pages: '轮播切换',
    carousel_slide: '第 {index} 张',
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
    header_search: "Search…",
    header_search_label: "Search site",
    header_college: "School website",
    header_no_result: "No matching page",
    founded_label: "Founded on",
    founded_time: "21 April 2025, 15:53 (Beijing time)",
    founded_heading: "Time since we started",
    founded_days: "days",
    founded_hours: "hours",
    founded_minutes: "min",
    founded_seconds: "sec",
    journey_title: "Four starting points, one Xiamen",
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
    nav_contact: 'Contact',
    menu_open: 'Open navigation',
    menu_close: 'Close navigation',
    language_switch: '切换到中文',
    home_title: 'New Era Group',
    home_members: 'Meet the members',
    members_org: 'Coastal Ecology Group, Xiamen University',
    members_cohort: '2024 master’s cohort',
    members_source: 'Profiles and three portraits from the Xiamen University CEG graduate roster',
    name_yongchao: 'Li Yongchao',
    name_yitao: 'Liu Yitao',
    name_xuning: 'Zhang Xuning',
    name_yan: 'Li Yan',
    topic_plankton: 'Plankton research',
    topic_model: 'Ecological model prediction and analysis',
    topic_imaging: 'Polarization image processing',
    events_empty: 'No public event records yet.',
    bonds_title_tail: 'Bonds',
    bonds_intro: 'Four people, four paths. Where they overlap is NEG.',
    bonds_center_label: 'NEG, the intersection of all four members',
    bonds_default: 'Select an avatar to highlight that member’s circle.',
    bonds_selected: 'Highlighting {member}’s circle. Select NEG to show all four.',
    contact_place: 'Coastal Ecology Group, Xiamen University',
    contact_address: '4221-106 Xiang’an South Road, Xiang’an District, Xiamen',
    contact_ceg: 'Xiamen University CEG website',
    footer_home: 'Back to home',
    carousel_pages: 'Carousel slides',
    carousel_slide: 'Slide {index}',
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
const bondsMap = document.getElementById('bonds-map');
const bondsCaption = document.getElementById('bonds-caption');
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

function updateBondsCaption() {
  const selection = bondsMap.dataset.selection;
  bondsCaption.textContent = selection === 'all'
    ? text('bonds_default')
    : text('bonds_selected').replace('{member}', text('name_' + selection));
}

bondsMap.addEventListener('click', event => {
  const button = event.target.closest('button[data-bond]');
  if (!button) return;

  const selection = button.dataset.bond;
  bondsMap.dataset.selection = selection;
  for (const option of bondsMap.querySelectorAll('button[data-bond]')) {
    option.setAttribute('aria-pressed', String(option === button));
  }
  for (const circle of bondsMap.querySelectorAll('[data-circle]')) {
    circle.classList.toggle('is-selected', circle.dataset.circle === selection);
  }
  updateBondsCaption();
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
const originalSearch = document.querySelector('.original-search');
originalSearch.addEventListener('submit', event => {
  event.preventDefault();
  const q = originalSearch.querySelector('input').value.trim().toLocaleLowerCase();
  if (!q) return;
  const target = pageSections.find(section => section.dataset.page !== 'home' && section.textContent.toLocaleLowerCase().includes(q)) ??
    Array.from(nav.querySelectorAll('a')).find(link => link.textContent.toLocaleLowerCase().includes(q));
  if (target) {
    originalSearch.querySelector('[role=status]').textContent = '';
    location.hash = target.hash ?? '#' + target.dataset.page;
  } else originalSearch.querySelector('[role=status]').textContent = text('header_no_result');
});
