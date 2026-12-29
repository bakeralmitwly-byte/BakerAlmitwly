/* سلوك الصفحة. الزجاج بملف glass.js والنصوص بملف i18n.js */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)');
const digits = n => currentLang === 'ar' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
const once = (el, fn, threshold = .3, rootMargin = '0px') => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { threshold, rootMargin }); el && o.observe(el); };
let currentLang = 'ar', heroGlass = null, refreshStep = () => {}, refreshReel = () => {}, refreshSvc = () => {}, trip = 0, moveBead = () => {};

/* الأقسام اللي بتمشي خطوة خطوة (الخدمات، كروت الفيديوهات، الدرج). القاعدة وحدة للكل:
   - لتحت: كل حركة = خطوة وحدة. لفّة ماوس، أو سحبة تاتش باد، أو سحبة إصبع. وإذا ضل يسكرول بتضل الخطوات تمشي.
   - لفوق: ما في خطوات. من النص بيرجع مباشرة لأول خطوة، وبعدها بيطلع من القسم. وإذا القسم صار ورا الزائر بينطوي (.folded) لشاشة وحدة، فالطلوع بيمر عنه سكرول عادي.
   live: هل الحركة من إيد الزائر، ولا بقايا الدفعة؟ التاتش باد بيضل يبعث حركة بتضعف لحالها ثانية كاملة. فأي إشي ما بيضعف هو إيد. */
let lastWheel = 0, lastD = 0, lastV = 0, live = '', menu = false, sliding = 0;      // sliding: لإيمتى في حركة شغالة لنقطة محسوبة، فممنوع طول الصفحة يتغيّر
addEventListener('wheel', e => {
  const now = e.timeStamp, pause = now - lastWheel, d = Math.max(Math.abs(e.deltaX), Math.abs(e.deltaY)) * (e.deltaMode ? 33 : 1), v = d / Math.min(160, Math.max(8, pause)), fade = Math.exp(-pause / 900);
  lastD *= fade; lastV *= fade; lastWheel = now; live = pause > 160 ? 'new' : d > lastD * 1.15 + 2 && v > lastV * 1.15 ? 'more' : ''; if (live) { lastD = d; lastV = v; }
}, { passive: true, capture: true });
addEventListener('click', e => { if (e.target.closest('a[href^="#"]:not([data-line])')) menu = true; }, true); addEventListener('touchstart', () => { menu = false; }, { passive: true, capture: true }); addEventListener('wheel', () => { menu = false; }, { passive: true, capture: true });
/* box: العنصر اللي طوله هو مسافة الخطوات. pinned: القسم ثابت عالشاشة. to(i): روح على خطوة. first(): رجّع أول خطوة بدون حركة. gap: أقل وقت بين خطوتين.
   side: إذا موجودة، السحبة لجنب بتقلّب للجهتين. own: القسم عنده تحريك إصبع خاص فيه. moving: في حركة شغالة */
function steps(section, { box = section, on, pinned, total, at, to, first, gap, side, own, moving = () => false }) {
  const me = { folded: false, entering: false }, END = total - 1, low = () => box.getBoundingClientRect().bottom;
  let mood = '', busy = 0, began = 0, free, late = 0, idle, zone = -1, touching = false, lifted = -1e4, hand = null;
  const step = dir => { began = performance.now(); busy = began + gap; to(dir > 0 ? Math.min(END, at() + 1) : 0); };
  const grip = ms => { root.classList.add('hold'); clearTimeout(free); free = setTimeout(() => root.classList.remove('hold'), ms); };
  function wheel(e) {
    const flat = side && Math.abs(e.deltaX) > Math.abs(e.deltaY), dir = flat ? -Math.sign(e.deltaX) * side() : Math.sign(e.deltaY);
    if (!on() || e.ctrlKey || !dir) return;
    if (!pinned()) { mood = ''; return; }
    const i = at(), now = performance.now(), out = dir > 0 ? i >= END : i <= 0;
    if (flat && out) return e.preventDefault();
    const go = () => { if (!flat) return step(dir); began = now; busy = now + gap; to(i + dir); };
    if (!mood && live !== 'new' && !out) { mood = 'hold'; began = now; busy = now + 380; to(0); }        // داخل بسرعة: وقّف عند أول خطوة
    else if (now > busy && live) { if (out) mood = 'out'; else { mood = 'hold'; go(); } }
    else if (live === 'new' && mood === 'hold' && now > began + 300 && !out) { clearTimeout(late); late = setTimeout(() => { if (pinned() && (dir > 0 ? at() < END : at() > 0)) step(dir); }, busy - now); }      // حركة جديدة والخطوة لسا ماشية: بتستنى دورها وما بتضيع
    if (mood !== 'hold') return;
    if (e.cancelable) e.preventDefault(); else grip(180);          // كروم ما بيسمح نوقف سكرول بلّش قبل القسم إلا هيك
  }
  for (const el of [section, $('.bar')]) el && el.addEventListener('wheel', wheel, { passive: false });
  addEventListener('keydown', e => {
    const d = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key], i = at(); if (!d || !on() || !pinned() || root.matches('.reading,.fulling') || $('dialog[open]') || (d > 0 ? i >= END : i <= 0)) return;
    e.preventDefault(); if (!e.repeat || performance.now() > busy) step(d);
  });
  /* الإصبع: أي سحبة، قوية أو خفيفة، بتنقل خطوة وحدة */
  if (!own) {
    section.addEventListener('touchstart', e => { const t = e.touches[0]; hand = e.touches.length > 1 || !on() || !pinned() ? null : { x: t.clientX, y: t.clientY, dir: 0, done: false }; }, { passive: true });
    section.addEventListener('touchmove', e => {
      if (!hand || e.touches.length > 1) return; const dx = e.touches[0].clientX - hand.x, dy = e.touches[0].clientY - hand.y;
      if (!hand.dir) { if (Math.hypot(dx, dy) < 5) return; const d = -Math.sign(dy); if (Math.abs(dx) > Math.abs(dy) || !e.cancelable || (d > 0 ? at() >= END : at() <= 0)) return hand = null; hand.dir = d; }
      e.preventDefault(); if (!hand.done && -dy * hand.dir > 20) { hand.done = true; step(hand.dir); }
    }, { passive: false });
  }
  /* الداخل من فوق بسحبة قوية بيوقف عند أول خطوة. وكبسات القائمة بتمر عادي */
  function dock() {
    const z = pinned() ? 0 : low() < innerHeight - 1 ? 1 : -1, from = zone; if (z) { zone = z; me.entering = false; return; }
    if (!from || !on() || moving() || menu || mouse.matches || me.folded || performance.now() < trip) return; if (!touching && performance.now() - lifted > 4000) { zone = 0; return; }      // مش سحبة إصبع: تحديث الصفحة مثلا
    if (touching) { me.entering = from < 0; return; }
    zone = 0; me.entering = false; grip(160); to(0);
  }
  function fold(v) {
    if (v === me.folded) return; const was = low(); root.style.overflowAnchor = 'none'; me.folded = v; box.classList.toggle('folded', v);
    if (v) { scrollTo({ top: scrollY + low() - was, behavior: 'instant' }); first(); }        // اللي تحت بيضل مكانه بالزبط
    requestAnimationFrame(() => requestAnimationFrame(() => { root.style.overflowAnchor = ''; }));
  }
  const rest = () => { clearTimeout(idle); if (!me.folded && on() && low() <= 0) idle = setTimeout(() => { if (performance.now() < sliding) return rest(); if (!touching && low() <= 0) fold(true); }, 170); };
  addEventListener('scroll', () => {
    if (me.folded && (!on() || box.getBoundingClientRect().top >= -1)) fold(false);
    if (mood && !pinned()) { mood = ''; clearTimeout(late); root.classList.remove('hold'); } dock(); rest();
  }, { passive: true, capture: true });
  addEventListener('touchstart', () => { touching = true; }, { passive: true }); for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { touching = e.touches.length > 0; lifted = performance.now(); hand = null; dock(); rest(); }, { passive: true });
  return me;
}

/* ───────── اللغة ───────── */
function setLang(lang) {
  currentLang = lang;
  root.lang = lang; root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = T.title[lang];
  $$('[data-i18n]').forEach(el => { const t = T[el.dataset.i18n]; if (t) el.textContent = t[lang]; });
  $$('[data-i18n-html]').forEach(el => { const t = T[el.dataset.i18nHtml]; if (t) el.innerHTML = t[lang]; });
  $$('[data-i18n-aria]').forEach(el => { const t = T[el.dataset.i18nAria]; if (t) el.setAttribute('aria-label', t[lang]); });
  const b = $('.lang'); b.textContent = lang === 'ar' ? 'EN' : 'عربي'; b.lang = lang === 'ar' ? 'en' : 'ar';
  b.setAttribute('aria-label', lang === 'ar' ? 'Switch to English' : 'التبديل للعربي');
  roles(); refreshStep(); refreshReel(); refreshSvc(); requestAnimationFrame(() => { moveBead(); heroGlass && heroGlass.retitle(); });
  try { localStorage.setItem('lang', lang); } catch (e) {}
}
/* سطر الكتاب الصغير فيه "أ | ب": كل جزء لحاله، عشان عالتلفون ينزلوا تحت بعض بدون الخط */
const roles = () => $$('.spine-role').forEach(r => { const p = r.textContent.split('|').map(t => t.trim()); r.replaceChildren(...p.flatMap((t, i) => { const s = document.createElement('span'); s.textContent = t; const b = document.createElement('i'); b.textContent = ' | '; return i ? [b, s] : [s]; })); });
function toggleLang() { setLang(currentLang === 'ar' ? 'en' : 'ar'); }

/* ───────── جاري طبخ الفن ───────── */
(function () {
  const L = $('#cookLoader'), t0 = performance.now();
  let closed = false;
  const done = () => {
    if (closed) return; closed = true;
    root.classList.add('ready');
    if (L) { L.classList.add('done'); setTimeout(() => L.remove(), 1200); }
    try { sessionStorage.setItem('cooked', '1'); } catch (e) {}
  };
  if (!L) { root.classList.add('ready'); closed = true; return; }
  // الكلام بيظهر وبيوقف لحظة وبس. ما بنستنى الفيديو، البوستر بيغطي لحد ما يجهز
  const go = () => setTimeout(done, Math.max(0, 1900 - (performance.now() - (+L.dataset.t || t0))));
  document.fonts ? document.fonts.ready.then(go) : go();
  setTimeout(done, 3500);
  L.addEventListener('click', done); addEventListener('keydown', done, { once: true });
})();

/* ───────── فيديو الهيرو + العدسة + دخوله بكبسة الاسم ───────── */
(function () {
  const hero = $('.hero'), v = $('#heroVideo'), title = $('.hero-name'), gap = $('.turn');
  v.muted = v.defaultMuted = true;
  let onScreen = true;
  const play = () => { const p = v.play(); if (p) p.catch(() => ['touchstart', 'click', 'scroll'].forEach(e => addEventListener(e, () => v.play().catch(() => {}), { once: true, passive: true }))); };
  if (!v.src && !v.dataset.skip) v.src = v.dataset.src; if (v.src) play();        // المصدر بينختار بـ index.html عشان التنزيل يبلّش بكير

  const name = $('.topbar-name'), landed = () => { name.classList.remove('gulp'); void name.offsetWidth; name.classList.add('gulp'); };
  const wrap = $('.svc-pin');
  heroGlass = Glass.hero({ hero, video: v, poster: v.poster, title, landed, lost: () => { heroGlass = null; onScroll(); } });
  if (heroGlass) heroGlass.run(true);

  // نفس دخلة الكبسة بس بـ CSS، للي ما عنده WebGL أو فاتح الملف من جهازه
  let at = 0;
  const shrink = p => {
    if (at < .93 && p >= .93) landed(); at = p; root.classList.toggle('turning', p > 0); wrap.style.setProperty('--fx', p);
    if (!p) { hero.style.transform = hero.style.clipPath = hero.style.opacity = ''; return; }
    const W = hero.offsetWidth / 2, H = hero.offsetHeight / 2, b = name.getBoundingClientRect(), bw = b.width / 2, bh = b.height / 2, z = Math.pow(p * p * (3 - 2 * p), 1.15);
    const w = W * Math.pow(bw / W, z), h = H * Math.pow(bh / H, z), k = Math.max(w / W, h / H), x = (b.left + bw - W) * (W - w) / (W - bw), y = (b.top + bh - H) * (H - h) / (H - bh);
    hero.style.transform = `translate(${x}px,${y}px) scale(${k})`; hero.style.clipPath = `inset(${H - h / k}px ${W - w / k}px round ${Math.min(w, h, 46 * Math.min(1, p * 8)) / k}px)`; hero.style.opacity = Math.min(1, (1 - p) / .14);
  };
  const far = () => gap.offsetHeight, inert = on => { $$('a', hero).forEach(a => on ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')); };
  function onScroll() {
    const T = far(), p = T ? Math.min(1, Math.max(0, scrollY / T)) : 0;      // T=0 لما الزائر طالب تقليل الحركة: سكرول عادي
    if (heroGlass) heroGlass.turn(p); else shrink(p);
    hero.classList.toggle('flip', p > .02);
    const on = !document.hidden && (T ? p < 1 : hero.getBoundingClientRect().bottom > 0);
    if (on === onScreen) return; onScreen = on;
    if (on) { hero.classList.remove('covered'); v.play().catch(() => {}); heroGlass && heroGlass.run(true); }
    else (function end() {                                     // بنوقّف الهيرو بس لما الانتقال يخلص فعلا، حتى لو الجهاز بطيء
      if (onScreen) return; if (far() && heroGlass && !document.hidden && heroGlass.shown < 1) return void setTimeout(end, 60);
      v.pause(); heroGlass && heroGlass.run(false); hero.classList.toggle('covered', !document.hidden);
    })();
    inert(on);
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); document.addEventListener('visibilitychange', onScroll); onScroll();

  /* حجم الاسم عالتلفون: المساحة اللي بتضل بين الشريط اللي فوق وبداية النبذة. بينحسب من جديد إذا المتصفح طلّع شريط أو تغيّرت اللغة */
  const copy = title.parentElement, fit = () => {
    const room = hero.offsetHeight - parseFloat(getComputedStyle(copy).bottom) - 68 - (copy.offsetHeight - title.offsetHeight);
    title.style.setProperty('--fit', Math.floor(room / (title.offsetHeight / parseFloat(getComputedStyle(title).fontSize))) + 'px');
  };
  new ResizeObserver(fit).observe(copy); addEventListener('resize', fit); window.visualViewport && visualViewport.addEventListener('resize', fit); fit();

  // الانتقال ما بيضل معلّق بالنص: لما السكرول يوقف بيكمّل، أو بيرجع مكانه
  let touch = false, was = 0, down = true, idle;
  const settle = () => { if (performance.now() < trip) return idle = setTimeout(settle, 200); const T = far(), y = scrollY; if (T && !touch && y > 1 && y < T - 1) scrollTo({ top: (down ? y > 16 : y > T - 16) ? T : 0, behavior: 'smooth' }); };
  addEventListener('touchstart', () => { touch = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(t => addEventListener(t, () => { touch = false; clearTimeout(idle); idle = setTimeout(settle, 140); }, { passive: true }));
  addEventListener('scroll', () => { if (scrollY !== was) down = scrollY > was; was = scrollY; clearTimeout(idle); idle = setTimeout(settle, 120); }, { passive: true });

  // بدون WebGL (مثلا لما تفتح الملف من جهازك): العدسة نفسها بس بـ CSS، وبنفس الجولة
  const lens = $('.hero-lens');
  if (!heroGlass && Glass.refractsInCSS && !root.classList.contains('lite')) {
    root.classList.add('css-lens');        // الفقاعة بتبين بس لما في مين يحركها
    let x = 0, y = 0, tx = 0, ty = 0, held = 0, ph = calm.matches ? 0 : 1, was = 0;
    hero.addEventListener('pointermove', e => { if (e.target.closest('a')) return; tx = e.clientX; ty = e.clientY; held = performance.now() + 900; }, { passive: true });
    (function tick(now) {
      const dt = Math.min(.05, (now - was) / 1000); was = now;
      if (onScreen && scrollY < 2) {
        if (now > held) {
          const b = hero.getBoundingClientRect(), r = title.getBoundingClientRect(), box = { left: r.left, top: r.top - b.top, width: r.width, height: r.height }, go = p => Glass.roam(p, b.width, b.height, box, root.dir === 'rtl', 50);
          if (!calm.matches) ph = ph < 0 ? go(0).at(x) : (ph + dt * 2 * Math.PI / Glass.ROAM) % (2 * Math.PI);
          const q = go(ph); if (!x) { x = q.x; y = q.y; } tx = q.x; ty = q.y;
        } else ph = -1;
        const f = 1 - Math.exp(-dt * (now > held ? 2.4 : 6)); x += (tx - x) * f; y += (ty - y) * f; lens.style.transform = `translate(${x - 50}px,${y - 50}px)`;
      }
      requestAnimationFrame(tick);
    })(0);
  }
})();

/* ───────── الشريط: لون النص بيتأقلم مع اللي وراه + الخرزة ───────── */
(function () {
  const chrome = $$('[data-chrome]'), tones = $$('[data-tone]'), bead = $('.bead'), links = $$('.tabs a');
  const targets = links.map(a => $(a.getAttribute('href'))), rooms = targets.map(t => t.closest('section') || $('.svc'));
  let active = -1, queued = false;
  moveBead = () => { const a = links[active]; bead.style.opacity = a ? 1 : 0; if (a) { bead.style.width = a.offsetWidth + 'px'; bead.style.transform = `translateX(${a.offsetLeft}px)`; } };
  function update() {
    queued = false;
    const rects = tones.map(t => [t.getBoundingClientRect(), t.dataset.tone]);
    chrome.forEach(c => {
      const r = c.getBoundingClientRect(), y = r.top + r.height / 2; let tone = 'dark';
      rects.forEach(([b, t]) => { if (b.top <= y && b.bottom >= y) tone = t; });
      c.classList.toggle('on-light', tone === 'light'); c.classList.toggle('on-photo', tone === 'photo');
    });
    const line = innerHeight * .45; let i = -1;
    targets.forEach((t, k) => { if (t.getBoundingClientRect().top < line && rooms[k].getBoundingClientRect().bottom > line) i = k; });
    if (scrollY + innerHeight > root.scrollHeight - 80) i = links.length - 1;
    if (i !== active) { active = i; moveBead(); links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { ask(); moveBead(); });
  document.fonts && document.fonts.ready.then(moveBead); update();
})();

/* ───────── الكتب ───────── */
roles();
$$('.spine').forEach(btn => btn.addEventListener('click', () => {
  const book = btn.closest('.book'), open = book.classList.toggle('open');
  btn.setAttribute('aria-expanded', open);
  if (open) setTimeout(() => { const top = btn.getBoundingClientRect().top; if (top < 80 || top > innerHeight * .45) scrollTo({ top: scrollY + top - 92, behavior: 'smooth' }); }, 120);
}));

once($('.book:nth-child(2)'), () => $('.stack').classList.add('hint'), .9);

/* شخصيته فوق أول كتاب: فايز، وماسك الشيك وشريط الفيلم. بيكون بيطّلع عالشيك، بيرفع راسه لما الزائر يوصل، بيبتسم وبيرمش، وبيرجع. الجسم صورة وحدة والراس 20 لقطة */
function alive(him, name, X, Y, W, H, wait, stay, more) {
  const cv = $('canvas', him), g = cv.getContext('2d'), UP = 18, SHUT = 19;
  let body, heads, f = 0, goal = 0, raf = 0, was = 0, shut = 0, rest;
  const face = n => g.drawImage(heads, n % 10 * W, (n / 10 | 0) * H, W, H, X, Y, W, H);
  function draw() { g.clearRect(0, 0, cv.width, cv.height); g.drawImage(body, 0, 0); if (more) more.draw(g); if (!heads) return; g.clearRect(X, Y, W, H); face(shut ? SHUT : Math.round(f)); }
  const wake = () => { if (!raf) raf = requestAnimationFrame(t => { was = t - 16; step(t); }); };
  function step(t) { raf = 0; const d = Math.min(50, t - was) / 48; was = t; f = Math.abs(goal - f) <= d ? goal : f + Math.sign(goal - f) * d; draw(); if (f !== goal) raf = requestAnimationFrame(step); }
  const blink = () => { if (goal !== UP) return; if (f < UP) return void setTimeout(blink, 250); shut = 1; draw(); setTimeout(() => { shut = 0; draw(); }, 120); };
  function greet(ms) { if (!heads || calm.matches) return; goal = UP; wake(); clearTimeout(rest); setTimeout(blink, 1500); rest = setTimeout(() => { goal = 0; wake(); }, ms); }
  const get = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
  once(him, () => get(`Images/me/${name}.webp`).then(i => { body = i; draw(); return get(`Images/me/${name}-head.webp`); }).then(i => { heads = i; draw(); once(him, () => { him.classList.add('up'); if (more) more.go(draw); setTimeout(greet, wait, stay); }, .7); }), 0, '900px 0px');
  return greet;
}
{
  const him = $('.winner'), hey = alive(him, 'prize', 232, 41, 197, 259, 900, 5200);
  $('i', him).addEventListener('pointerenter', () => hey(3200)); $('i', him).addEventListener('click', () => hey(3200));
}
/* البيجو: بتدخل على حافة الصورة وعجالها بتلف قد المسافة اللي مشتها، وبتوقف. b: مكان كل عجل، ونصف قطره، وعدد اللقطات بين كل برمقين */
function wheels(him, [R, N, ...b]) {
  const cv = $('canvas', him), sheet = new Image(); let n = 0;
  return {
    draw(g) { if (sheet.naturalWidth) for (let i = 0, y = 0; i < b.length; y += b[i + 3], i += 4) { const [X, Y, W, H] = b.slice(i, i + 4); g.clearRect(X, Y, W, H); g.drawImage(sheet, n * W, y, W, H, X, Y, W, H); } },
    go(draw) {
      if (calm.matches) return;
      const from = cv.clientWidth * .24, turn = 360 / 5 / N, r = R * cv.clientWidth / cv.width; let t0;
      const step = t => { t0 ??= t; const k = Math.min(1, (t - t0) / 1700), x = from * (1 - k) ** 3; n = Math.floor((from - x) / r * 57.3 / turn) % N; cv.style.transform = k < 1 ? `translateX(${x.toFixed(1)}px)` : ''; draw(); if (k < 1) requestAnimationFrame(step); };
      cv.style.transform = `translateX(${from}px)`; sheet.onerror = () => { cv.style.transform = ''; };
      sheet.onload = () => requestAnimationFrame(step); sheet.src = `Images/me/${him.dataset.me}-wheels.webp`;
    }
  };
}
/* وجوا كل كتاب إله مجسّم بلبس الشغل نفسه. صورته ما بتنزل إلا لما الكتاب ينفتح */
$$('.crew').forEach(him => {
  const car = him.dataset.wheels, hey = alive(him, him.dataset.me, ...him.dataset.head.split(',').map(Number), car ? 1900 : 1000, 5200, car && wheels(him, car.split(',').map(Number)));
  $('i', him).addEventListener('pointerenter', () => hey(3200)); $('i', him).addEventListener('click', () => hey(3200));
});

/* ───────── صور الكواليس: بتطلع وهي داخلة، وبتميل مع الماوس، واللمعة بتلحقه ───────── */
(function () {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .12 });
  $$('.shot').forEach(s => {
    seen.observe(s);
    if (s.classList.contains('under')) return;                                  // هاي هو ماسكها، فما بتميل مع الماوس
    s.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || calm.matches) return;
      const r = s.parentElement.getBoundingClientRect(), x = e.clientX - r.left - s.offsetLeft, y = e.clientY - r.top - s.offsetTop, w = s.offsetWidth, h = s.offsetHeight;
      s.classList.add('tilt');
      s.style.setProperty('--ry', ((x / w - .5) * 13).toFixed(2) + 'deg'); s.style.setProperty('--rx', ((.5 - y / h) * 11).toFixed(2) + 'deg');
      s.style.setProperty('--mx', x + 'px'); s.style.setProperty('--my', y + 'px');
    });
    s.addEventListener('pointerleave', () => { s.classList.remove('tilt'); ['--rx', '--ry', '--mx', '--my'].forEach(k => s.style.removeProperty(k)); });
  });
})();

/* ───────── مشغّل اليوتيوب: الفيلم والريلز بيشتغلوا مكانهم، ومعهم ملء الشاشة ───────── */
(function () {
  // يوتيوب بيرفض يشتغل جوا ملف مفتوح من الجهاز. الزوار ما بيشوفوا هالملاحظة، بس إنت وإنت بتجرّب
  const EMBED = location.protocol !== 'file:' && root.dataset.embed !== 'off';
  const film = $('.film'), YT = 'https://www.youtube.com';
  const stop = p => { const f = $('iframe', p); if (f) f.remove(); p.classList.remove('playing'); };
  const tell = (f, func, args = []) => f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), YT);
  function mount(p, id, more) {
    stop(p); const f = document.createElement('iframe');
    f.src = `${YT}/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}${more || ''}`;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.title = ($('img', p) || {}).alt || 'YouTube'; p.append(f); p.classList.add('playing'); return f;
  }
  const play = p => { hush(); mount(p, p.dataset.yt); };
  function note(p, href) {
    if ($('.soon', p)) return; const d = document.createElement('p'), a = document.createElement('a'); d.className = 'glass soon'; d.append(T['yt-note'][currentLang] + ' ', a);
    a.href = href || $('.poster', p).href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T['yt-open'][currentLang]; p.append(d);
  }
  function full(p) {
    if (!p.classList.contains('playing')) play(p);
    const el = $('iframe', p), ask = el.requestFullscreen || el.webkitRequestFullscreen;
    // الآيفون ما بيسمح بملء الشاشة لغير فيديوهاته، فبنكبّر المشغّل نفسه على كل الشاشة
    const fake = () => {
      p.classList.add('full'); root.classList.add('fulling');
      const x = document.createElement('button'); x.type = 'button'; x.className = 'glass round unfull'; x.setAttribute('aria-label', T['book-close'][currentLang]);
      x.innerHTML = '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg>';
      const off = () => { p.classList.remove('full'); root.classList.remove('fulling'); x.remove(); removeEventListener('keydown', key); p.dispatchEvent(new Event('unfull')); };
      const key = e => { if (e.key === 'Escape') off(); }; addEventListener('keydown', key); x.onclick = off; p.append(x);
    };
    if (!ask) return fake();
    try { const r = ask.call(el); if (r && r.catch) r.catch(fake); } catch (e) { fake(); }
  }
  $('.poster', film).addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); EMBED ? play(film) : note(film); });
  if (EMBED) $('.fs', film).onclick = () => full(film); else $('.fs', film).hidden = true;

  /* ───── كروت الفيديوهات: السكرول هو رقم الكرت اللي فوق، واللي بعده بيبين من تحته ───── */
  const section = $('.reels'), head = $('.reels-head', section), lane = $('.reel-run', section), view = $('.deck', lane), cards = $$('.reel', view), screen = $('.screen', view), glyph = $('.deck>.play'), skip = $('.skip', view), snd = $('.snd', view), num = $('.reel-num', view);
  const N = cards.length, WIDE = matchMedia('(min-width:901px),(orientation:landscape)'), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), side = () => root.dir === 'rtl' ? 1 : -1;      // بالعربي الجاي عاليسار، وبالإنجليزي عاليمين
  view.insertAdjacentHTML('beforeend', '<i class="svh"></i>');
  cards.forEach(c => {                                              // صورتين زيادة من نفس الفيديو بيتبدلوا لحد ما يوصل يوتيوب
    const s = document.createElement('span'); s.className = 'shots'; s.append($('img', c)); for (let k = 1; k <= +c.dataset.cuts; k++) { const m = new Image(); m.className = 'cut'; m.alt = ''; m.dataset.src = `Images/yt/${c.dataset.yt}-${k}.webp`; s.append(m); }
    c.append(s, Object.assign(document.createElement('span'), { className: 'far' }));
  });
  let W = 0, H = 0, wide = false, step = 1, cw = 0, pos = 0, cur = -1, run = {};

  const home = () => lane.getBoundingClientRect().top, len = () => step * (N - 1), pinned = () => home() <= 1 && lane.getBoundingClientRect().bottom >= innerHeight - 1;
  function fit() {
    const keep = pos, inside = pinned(), small = $('.svh', view).offsetHeight, low = small < 500; W = view.clientWidth; H = small; wide = WIDE.matches; view.classList.toggle('low', low);
    const top = low ? 76 : wide ? 100 : 72, bot = low ? 24 : wide ? 104 : 136, h = Math.min(H - top - bot, wide ? Math.min(760, W * .42 * 16 / 9) : W * .74 * 16 / 9), cy = top + (H - top - bot) / 2, box = `width:${cw = h * 9 / 16}px;height:${h}px;left:${(W - cw) / 2}px;top:${cy - h / 2}px`;
    cards.forEach((c, i) => c.style.cssText = `${box};z-index:${N - i}`); screen.style.cssText = `${box};border-radius:30px`; glyph.style.cssText = `left:50%;top:${cy}px`;
    step = H * (wide ? .7 : .62); lane.style.height = len() + view.offsetHeight + 'px';
    if (inside && keep) jump(scrollY + home() + keep * step); draw();
  }
  function draw() {
    const top = home(); if (top > innerHeight * 1.2 || top < -len() - innerHeight * 1.2) return away();
    pos = run.folded ? 0 : clamp(-top / step, 0, N - 1); if (pos > .5) view.classList.add('moved');
    head.style.opacity = wide ? clamp(1 - pos * 2.5) : '';      // العنوان جنب الكروت بيفضّي مكانه للكرت اللي بيمر
    const s = side(), A = cw * (wide ? 1.75 : .62), q = wide ? .42 : .6;
    cards.forEach((c, i) => {
      const d = i - pos, off = d > (wide ? 5 : 3.4) || -d * cw * 1.07 > (W + cw) / 2 + 40; c.style.visibility = off ? 'hidden' : ''; if (off) return;
      // جاي: ورا الكرت اللي فوق وبيطل من جنبه. رايح: بينسحب لجنب
      const x = d >= 0 ? -A * (1 - Math.exp(-d * q)) : -d * cw * 1.07;
      c.style.transform = `translateX(${x * s}px) scale(${d > 0 ? 1 - .15 * (1 - Math.exp(-d * .7)) : 1})`; c.lastChild.style.opacity = d > 0 ? Math.min(.8, d * .26) : 0;
    });
    const i = Math.round(pos); if (i !== cur) { cur = i; refreshReel(); [i, i + 1].forEach(k => cards[k] && $$('[data-src]', cards[k]).forEach(m => { m.src = m.dataset.src; m.removeAttribute('data-src'); })); }
    Math.abs(pos - i) < .06 && pinned() ? stay(i) : away();
  }
  refreshReel = () => { const i = Math.max(0, cur), b = document.createElement('b'), s = document.createElement('span'); b.textContent = digits(i + 1); s.textContent = (currentLang === 'ar' ? 'من ' : 'of ') + digits(N); num.replaceChildren(b, s); if (W) draw(); };

  /* المشغّل: iframe واحد بس لكل الفيديوهات، وبينزل أول مرة الكاميرا توقف. هيك الموقع بيضل خفيف والصوت ما بيقطع بين فيديو وفيديو */
  const net = navigator.connection || {}, AUTO = EMBED && !calm.matches && !net.saveData && !/2g|3g/.test(net.effectiveType || '');
  let here = -1, loaded = -1, ready = false, state = -1, loud = false, paused = false, asked = false, clock = 0, total = 0, beat = 0, wait = 0;
  const ask = (fn, a) => { const f = $('iframe', screen); f && ready && tell(f, fn, a); }, idle = on => view.classList.toggle('idle', on);
  function hush() { loud = false; snd.setAttribute('aria-pressed', false); ask('mute'); }
  function stay(i) {
    if (i === here) return; away(); here = i; const c = cards[i], cuts = $$('.cut', c); c.classList.add('here'); paused = false; idle(EMBED && !AUTO && !asked);
    let k = 0; if (cuts.length && !calm.matches) beat = setInterval(() => { k = (k + 1) % (cuts.length + 1); cuts.forEach((m, j) => m.classList.toggle('now', j === k - 1)); }, 1300);
    if (AUTO || asked) wait = setTimeout(sync, 320);
  }
  function away() {
    if (here < 0) return; const c = cards[here]; here = -1; clearInterval(beat); clearTimeout(wait); c.classList.remove('here'); $$('.now', c).forEach(m => m.classList.remove('now'));
    screen.classList.remove('on'); idle(false); ask('pauseVideo'); const n = $('.soon', view); if (n) n.remove(); if (screen.classList.contains('hand')) drop();
  }
  const drop = () => { stop(screen); screen.classList.remove('hand', 'on'); loaded = -1; ready = false; state = -1; };
  function sync() {
    if (here < 0 || paused) return;
    if (!$('iframe', screen)) return start(`&controls=0&disablekb=1&fs=0&iv_load_policy=3${loud ? '' : '&mute=1'}`);
    if (!ready) return; if (loaded !== here) { loaded = here; state = -1; screen.style.setProperty('--p', 0); ask('loadVideoById', [cards[here].dataset.yt]); } else ask('playVideo');
  }
  function start(more) { loaded = here; ready = false; state = -1; const f = mount(screen, cards[here].dataset.yt, more); f.tabIndex = -1; f.addEventListener('load', () => f.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}', YT)); }
  addEventListener('message', e => {
    const f = $('iframe', screen); if (e.origin !== YT || !f || e.source !== f.contentWindow) return;
    let m; try { m = JSON.parse(e.data); } catch (_) { return; } const v = m.info && typeof m.info === 'object' ? m.info : {};
    if (!ready && (m.event === 'onReady' || m.event === 'initialDelivery')) { ready = true; if (loaded !== here) sync(); if (loud) ask('unMute'); }
    if (v.currentTime >= 0) clock = v.currentTime; if (v.duration) total = v.duration; if (total) screen.style.setProperty('--p', clamp(clock / total));
    const s = m.event === 'onStateChange' ? m.info : v.playerState; if (typeof s !== 'number') return; const old = state; state = s;
    if (s === 1 && loaded === here && !paused) { screen.classList.add('on'); clearInterval(beat); }
    if (s === 1 && here < 0) ask('pauseVideo');
    if (s === 0 && old === 1 && here >= 0 && loaded === here && !document.fullscreenElement && !root.classList.contains('fulling')) here < N - 1 && !calm.matches ? to(here + 1) : ask('playVideo');      // خلص الفيديو: اللي بعده
  });
  snd.onclick = () => {
    if (!EMBED) return note(view, cards[cur].href); loud = !loud; snd.setAttribute('aria-pressed', loud); if (loud) { stop(film); asked = true; paused = false; idle(false); }
    if (!$('iframe', screen)) return sync(); ask(loud ? 'unMute' : 'mute'); if (!loud) return; ask('setVolume', [100]); ask('playVideo');
    // الآيفون أحيانا بيوقف الفيديو لما الصوت ينفتح من برا المشغّل. ساعتها بنعطي الزائر كبسات يوتيوب نفسها
    const i = here; setTimeout(() => { if (i === here && loud && ready && !paused && state === 2) byHand(); }, 1200);
  };
  function byHand() { screen.classList.add('hand'); start(`&start=${Math.floor(clock)}`); }
  $('.big', view).onclick = () => { if (!EMBED) return note(view, cards[cur].href); if (here < 0) return; stop(film); if (loaded !== here) clock = 0; asked = true; byHand(); full(screen); };
  const small = () => { if (!screen.classList.contains('hand')) return; drop(); loud = true; snd.setAttribute('aria-pressed', true); paused = false; sync(); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) small(); }); screen.addEventListener('unfull', small);
  cards.forEach((c, i) => c.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (i !== here) return to(i); if (!EMBED) return note(view, c.href);
    if (!AUTO && !asked) { asked = true; idle(false); return sync(); }
    paused = !paused; idle(paused); paused ? ask('pauseVideo') : sync();
  }));

  /* الحركة: عالكمبيوتر حركة سكرول = فيديو. عالتلفون الإصبع بيحرّك الكاميرا، وأي سحبة حتى لو قصيرة بتودّي للي بعده */
  let tw = 0, aim = 0, raf = 0, rest = 0, down = false, running = false, hand = null;
  const jump = y => scrollTo({ top: y, behavior: 'instant' }), halt = () => { cancelAnimationFrame(tw); tw = 0; running = false; sliding = 0; };
  function glide(y, ms, curve = k => 1 - Math.pow(1 - k, 4)) {
    halt(); if (calm.matches) return jump(y); const a = scrollY, t0 = performance.now(); sliding = t0 + ms + 80;
    const f = n => { const k = clamp((n - t0) / ms); jump(a + (y - a) * curve(k)); if (k < 1) tw = requestAnimationFrame(f); else halt(); }; tw = requestAnimationFrame(f);
  }
  const to = (i, ms = 640) => { aim = clamp(i, 0, N - 1); glide(scrollY + home() + aim * step, ms); }, at = () => tw && !running ? aim : Math.round(pos);
  // تخطّى: الكروت الباقية بتتقلّب بسرعة ورا بعض، وبتطلع عالقسم اللي بعده
  skip.onclick = () => { glide(scrollY + section.nextElementSibling.getBoundingClientRect().top, 900 + 85 * (N - 1 - pos), k => k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2); running = true; };
  const back = () => to(0, Math.min(900, 420 + 50 * pos));          // لفوق: كل الكروت بترجع مرة وحدة لأول فيديو
  const settle = () => { clearTimeout(rest); rest = setTimeout(() => { if (tw || down || !pinned()) return; const i = Math.round(pos); if (Math.abs(home() + i * step) > 2) to(i, 420); }, 170); };
  addEventListener('scroll', () => { raf = raf || requestAnimationFrame(() => { raf = 0; draw(); }); settle(); }, { passive: true });
  run = steps(section, { box: lane, on: () => true, pinned, total: N, at, to: i => i ? to(i) : back(), first: draw, gap: 420, side, own: true, moving: () => tw });
  addEventListener('wheel', () => { if (running && !pinned()) halt(); }, { passive: true });
  addEventListener('touchstart', () => { down = true; halt(); }, { passive: true }); for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { down = e.touches.length > 0; settle(); }, { passive: true });
  view.addEventListener('touchstart', e => { const t = e.touches[0]; hand = e.touches.length > 1 || !pinned() ? null : { x: t.clientX, y: t.clientY, at: scrollY, i: Math.round(pos), go: 0, on: false }; }, { passive: true });
  view.addEventListener('touchmove', e => {
    if (!hand || e.touches.length > 1) return; const dx = e.touches[0].clientX - hand.x, dy = e.touches[0].clientY - hand.y;
    if (!hand.on) { if (Math.hypot(dx, dy) < 5) return; hand.flat = Math.abs(dx) > Math.abs(dy); const n = hand.i + (hand.flat ? Math.sign(dx) * side() : -Math.sign(dy)); if (!e.cancelable || n < 0 || n >= N) return hand = null; hand.on = true; hand.up = !hand.flat && dy > 0; }
    e.preventDefault(); if (hand.up) { if (!hand.gone && dy > 20) { hand.gone = true; back(); } return; } hand.go = hand.flat ? dx * side() / cw * step : -dy; jump(hand.at + clamp(hand.go, -step, step));
  }, { passive: false });
  for (const t of ['touchend', 'touchcancel']) view.addEventListener(t, () => { if (hand && hand.on && !hand.up) to(hand.i + (Math.abs(hand.go) > 26 ? Math.sign(hand.go) : 0), 460); hand = null; }, { passive: true });
  let rw = 0; addEventListener('resize', () => { if (innerWidth !== rw || mouse.matches) { rw = innerWidth; fit(); } }); rw = innerWidth; fit(); refreshReel();
})();

/* ───────── صالة العرض ───────── */
(function () {
  const box = $('#cinema'), screen = $('.screen', box); let list = [], at = 0, from = null;
  function show(i) {
    at = (i + list.length) % list.length; const n = list[at]; screen.textContent = '';
    const im = new Image(); im.src = n.dataset.full; im.alt = $('img', n).alt; screen.append(im);
  }
  function open(node, group) { from = node; list = group; box.classList.toggle('solo', group.length < 2); box.showModal(); show(group.indexOf(node)); }
  $$('.shots').forEach(g => { const all = $$('.shot', g); all.forEach(n => n.addEventListener('click', () => open(n, all))); });
  $('.c-close', box).onclick = () => box.close();
  $('.c-prev', box).onclick = () => show(at - 1); $('.c-next', box).onclick = () => show(at + 1);
  box.addEventListener('click', e => { if (e.target === screen) box.close(); });
  box.addEventListener('keydown', e => { if (list.length < 2) return; const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) show(at + (root.dir === 'rtl' ? d : -d)); });
  box.addEventListener('close', () => { screen.textContent = ''; from && from.focus({ preventScroll: true }); });
})();

/* ───────── السيرة الذاتية: لوحة بتطلع من تحت ───────── */
(function () {
  const box = $('#cvBox'), body = $('.cv-body', box), from = $('[data-cv]');
  from.addEventListener('click', e => { if (e.ctrlKey || e.metaKey) return; e.preventDefault(); body.classList.remove('zoom'); box.showModal(); body.scrollTo(0, 0); root.classList.add('reading'); requestAnimationFrame(() => box.classList.add('in')); });
  const shut = () => { if (!box.classList.contains('in')) return; box.classList.remove('in'); setTimeout(() => box.close(), calm.matches ? 0 : 420); };
  box.addEventListener('cancel', e => { e.preventDefault(); shut(); });
  box.addEventListener('close', () => { box.classList.remove('in'); root.classList.remove('reading'); from.focus({ preventScroll: true }); });
  box.addEventListener('click', e => { if (e.target === box) shut(); });
  $('.cv-close', box).onclick = shut;
  // عالتلفون: كبسة على الصفحة بتكبرها من نفس المكان، وكبسة ثانية بترجعها
  $$('.cv-page', box).forEach(p => p.addEventListener('click', e => {
    if (e.target.closest('a') || innerWidth > 820) return;
    const a = p.getBoundingClientRect(), fx = (e.clientX - a.left) / a.width, fy = (e.clientY - a.top) / a.height; body.classList.toggle('zoom');
    const b = p.getBoundingClientRect(), v = body.getBoundingClientRect(); body.scrollBy(b.left + fx * b.width - v.left - v.width / 2, b.top + fy * b.height - v.top - v.height / 2);
  }));
})();

/* ───────── S-Log3 قبل / بعد + فلاتر الزجاج ───────── */
(function () {
  const ba = $('#baPortrait'), knob = $('#baKnob'), tint = $('#baTint'); let x = 50, drag = false;
  const set = p => { x = Math.max(4, Math.min(96, p)); ba.style.setProperty('--x', x + '%'); knob.setAttribute('aria-valuenow', Math.round(x)); };
  const at = e => { const r = ba.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  const used = () => ba.classList.add('used');
  ba.addEventListener('pointerdown', e => { drag = true; used(); ba.setPointerCapture(e.pointerId); at(e); });
  ba.addEventListener('pointermove', e => { if (drag) at(e); });
  ['pointerup', 'pointercancel'].forEach(t => ba.addEventListener(t, () => { drag = false; }));
  knob.addEventListener('keydown', e => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { e.preventDefault(); used(); set(x + d); } });
  // أول ما تبين الصورة الدائرة بتتحرك يمين وشمال لحالها مرة وحدة
  once(ba, () => {
    if (calm.matches) return; const t0 = performance.now();
    (function f(t) { const k = Math.min(1, (t - t0) / 2400); if (ba.classList.contains('used')) return; set(50 + Math.sin(k * Math.PI * 2) * 17 * (1 - k * .35)); if (k < 1) requestAnimationFrame(f); else set(50); })(t0);
  }, .6);

  const slabs = $$('.slab'), photo = $('img', ba);
  // اللون بيغيّر الصورة وبس، خلفية القسم ثابتة
  slabs.forEach(g => g.addEventListener('click', () => {
    slabs.forEach(o => { o.classList.toggle('on', o === g); o.setAttribute('aria-pressed', o === g); });
    if ('reset' in g.dataset) { tint.classList.remove('is-active'); return; }
    tint.style.background = g.dataset.tint; tint.classList.add('is-active');
  }));
  const draw = () => slabs.forEach(g => Glass.slab($('canvas', g), photo, g.dataset.tint));
  once($('.slabs'), () => photo.complete && photo.naturalWidth ? draw() : photo.addEventListener('load', draw, { once: true }), 0);
})();

/* ───────── الرقم ─────────
   ما بينكتب ولا بمكان بالصفحة: بيتركّب لحظة الكبسة وبس. لتغييره: أجزاء الرقم من الآخر للأول */
const LINE = ['2787', '9911', '9627'];
$$('[data-line]').forEach(a => ['click', 'auxclick'].forEach(t => a.addEventListener(t, () => {
  const home = a.getAttribute('href'), n = [...LINE].reverse().join(''); a.href = a.dataset.line === 'tel' ? 'tel:+' + n : 'https://wa.me/' + n; setTimeout(() => a.setAttribute('href', home), 0);
})));

/* ───────── لمبة الفكرة ───────── */
once($('.bulb'), () => $('.bulb').classList.add('on'), 1);

/* ───────── الدرج: كل درجة عليها الإشي اللي بتطلع فيه. عالكمبيوتر كل حركة سكرول = خطوة، وعلى عرض التلفون الأسهم وبس ───────── */
(function () {
  const section = $('.stairs'), cv = $('#stairs-cv'), ctx = cv.getContext('2d'), text = $('.step'), lift = $('.lift'), floor = $('output', lift);
  const num = $('#side-num'), title = $('#side-title'), desc = $('#side-desc'), take = $('#side-take'), cta = $('#side-cta'), up = $('#sideStepUp'), down = $('#sideStepDown');
  // INTRO لقطات بتنزل فيها القعدة على أول درجة، وبعدها PER لقطة بين كل درجة ودرجة
  const TOTAL = 6, INTRO = 14, PER = 24, LAST = INTRO + PER * (TOTAL - 1), SPEED = PER / 1150, FOCUS = .357;
  const film = [], sharp = [];
  let active = 0, swap, pos = 0, goal = 0, was = 0, raf = 0, clear = 0, seen = false;

  const scrolly = () => section.classList.contains('scrolly');
  const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;

  /* اللقطات بتنزل بس يقرب الزائر من القسم: أول إشي الحركة، وبعدها نسخة أوضح لكل درجة لما يوقف عليها */
  // كل اللقطات بملف واحد، وبينزل بس لما الزائر يقرّب من القسم. الشاشات اللمس بتاخذ نسخة أصغر (js/stairs-phone.js) عشان ذاكرة التلفون
  const FILM = mouse.matches ? 'js/stairs.js' : 'js/stairs-phone.js'; let packed; const pack = () => packed = packed || new Promise(ok => { const k = document.createElement('script'); k.src = FILM; k.onload = ok; document.head.append(k); });
  const load = (list, d, n, then) => { if (list[n]) return then && then(); const i = new Image(); i.onload = () => { list[n] = i; wake(); then && then(); }; i.onerror = () => then && then(); pack().then(() => { i.src = 'data:image/webp;base64,' + STAIRS[d + String(n).padStart(3, '0')]; }); };
  const at = i => INTRO + i * PER, still = i => { for (const k of [i, i + 1, i - 1]) if (k >= 0 && k < TOTAL) load(sharp, 'r', k); };
  once(section, () => { let n = 0; const next = () => { if (n <= LAST) load(film, '', n++, next); }; for (let k = 0; k < 6; k++) next(); }, 0, '160% 0px');
  const near = f => { for (let k = 0; k <= LAST; k++) { if (film[f - k]) return film[f - k]; if (film[f + k]) return film[f + k]; } };

  /* الدرجة بتوقف بمكانها على أي شاشة، وعند آخر درجة الكاميرا بترجع لورا لحد ما يبين الدرج كله */
  function put(im, a) {
    const W = cv.width, H = cv.height, wide = section.classList.contains('wide'), end = ease(at(4) + 12, at(5), pos), r = im.width / im.height;
    const all = Math.min(W / r, H) * .95, h = mix(Math.max(W / r, H), wide ? all : W / r * 1.04, end), w = h * r;
    const x = wide ? mix(Math.max(W - w, Math.min(0, W * .335 - w * FOCUS)), W * .01, end) : mix(Math.max(W - w, Math.min(0, W * .425 - w * FOCUS)), (W - w) * .35, end), y = (H - h) * mix(.72, wide ? 1 : .97, end);
    ctx.globalAlpha = a; ctx.drawImage(im, x, y, w, h);
  }
  const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, srgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
  /* خلفية اللقطات الأخيرة بتفتّح للأبيض. بنضربها باللون اللي بيرجّعها #f3eee6، فالدرج وصفحة "عني" لون واحد */
  const PAPER = [243, 238, 230], sky = k => PAPER.map(c => srgb(mix(lin(c / 255), 1, k)));
  function draw() {
    const f = Math.floor(pos), k = pos - f, a = near(f); if (!a) return;
    const c = sky(ease(at(4) + PER * .15, at(5), pos)), css = v => `rgb(${v})`;
    ctx.globalAlpha = 1; ctx.fillStyle = css(c); ctx.fillRect(0, 0, cv.width, cv.height); put(a, 1);
    if (k > .02 && film[f + 1] && a === film[f]) put(film[f + 1], k);
    const s = sharp[active]; if (s && pos === at(active)) put(s, clear);
    if (c[2] > PAPER[2]) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = css(c.map((v, i) => Math.round(255 * PAPER[i] / v))); ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalCompositeOperation = 'source-over'; }
  }
  function tick(now) {
    raf = 0; const dt = Math.min(40, now - was); was = now;
    const far = Math.abs(goal - pos), v = SPEED * dt * Math.max(1, far / PER);
    pos = far <= v || calm.matches ? goal : pos + Math.sign(goal - pos) * v;
    const rest = pos === at(active) && sharp[active]; clear = rest ? Math.min(1, clear + dt / 220) : 0;
    draw(); if (pos === goal) lamp(0, 160); if (pos !== goal || (rest && clear < 1)) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(t => { if (t - was > 60) was = t - 16; tick(t); }); }

  /* ضو الكبسة بيضل شاعل لحد ما توصل الدرجة */
  let off; function lamp(d, ms) { if (d) lift.dataset.lit = d; else if (!lift.dataset.lit) return; clearTimeout(off); off = setTimeout(() => delete lift.dataset.lit, ms); }

  const words = () => {
    section.classList.toggle('begin', active === 0);
    num.textContent = currentLang === 'ar' ? `الخطوة ${digits(active + 1)} من ${digits(TOTAL)}` : `Step ${active + 1} of ${TOTAL}`;
    title.dataset.i18n = `step${active + 1}-title`; desc.dataset.i18n = `step${active + 1}-desc`; take.dataset.i18n = `step${active + 1}-take`;
    floor.textContent = digits(active + 1);
    up.setAttribute('aria-label', currentLang === 'ar' ? 'اطلع خطوة' : 'Up one step'); down.setAttribute('aria-label', currentLang === 'ar' ? 'انزل خطوة' : 'Down one step');
    title.textContent = T[title.dataset.i18n][currentLang]; desc.textContent = T[desc.dataset.i18n][currentLang]; take.textContent = T[take.dataset.i18n][currentLang];
  };
  refreshStep = words;
  function go(i, quiet) {
    active = i; clear = 0; if (!quiet) seen = true;
    if (seen) { goal = at(i); still(i); }
    floor.textContent = digits(i + 1); up.setAttribute('aria-disabled', i >= TOTAL - 1); down.setAttribute('aria-disabled', i <= 0);
    cta.classList.toggle('visible', i === TOTAL - 1 || !scrolly());
    wake(); if (quiet) return words();
    text.classList.add('swap'); clearTimeout(swap); swap = setTimeout(() => { words(); text.classList.remove('swap'); }, 260);
  }
  once(cv, () => { seen = true; go(active, true); }, .45);         // القعدة بتنزل لما الزائر يوصل، مش قبل
  let climb = {}; const home = () => section.getBoundingClientRect().top;
  const pinned = () => home() <= 1 && section.getBoundingClientRect().bottom >= innerHeight - 1;
  addEventListener('scroll', () => {
    if (!scrolly() || climb.folded) return;
    const p = Math.max(0, Math.min(1, -home() / (section.offsetHeight - innerHeight))), i = Math.min(TOTAL - 1, Math.floor(p * TOTAL));
    if (i !== active) go(i);
  }, { passive: true });
  function to(i) {
    i = Math.max(0, Math.min(TOTAL - 1, i));
    if (!scrolly()) return go(i);
    scrollTo({ top: scrollY + home() + (i + .5) / TOTAL * (i ? 1 : 0) * (section.offsetHeight - innerHeight), behavior: pinned() ? 'instant' : 'smooth' }); if (pinned() && i !== active) go(i);
  }
  climb = steps(section, { on: scrolly, pinned, total: TOTAL, at: () => active, to, first: () => go(0, true), gap: 520 });
  let aim = null, tired;                                          // كبستين ورا بعض بسرعة = خطوتين
  const by = d => { const n = (aim === null ? active : aim) + d; if (n < 0 || n >= TOTAL) return lamp(d, 260); lamp(d, 3000); aim = n; clearTimeout(tired); tired = setTimeout(() => { aim = null; }, 900); to(n); };
  up.onclick = () => by(1); down.onclick = () => by(-1);
  // عالتلفون: سحبة على الدرج نفسه = خطوة. الدرج طالع لليسار، فلما تسحبه لليمين بتيجي الدرجة الجاية
  let tx = 0, ty = 0;
  cv.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  cv.addEventListener('touchend', e => { const x = e.changedTouches[0].clientX - tx, y = e.changedTouches[0].clientY - ty; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y) * 1.4) by(Math.sign(x)); }, { passive: true });
  function seat() {                                              // حجم الكبسة ومكانها حسب المشهد
    const W = cv.offsetWidth, H = cv.offsetHeight, wide = section.classList.contains('wide'), h = Math.max(W * 9 / 16, H), w = h * 16 / 9;
    const edge = W * .335 - w * (FOCUS - .14), top = wide ? (H - h) * .72 + h * .43 : 6, room = wide ? H - top - 14 : H * .7;       // edge = وين بتبلّش الدرجة من الشمال
    const tall = Math.min(room, wide ? Math.max(205, Math.min(250, (edge - 18) / .409)) : 214), half = tall * .2045, x = wide ? half + Math.max(12, edge / 2 - half) : W - half - 6;
    lift.style.setProperty('--tall', tall + 'px'); lift.style.left = cv.offsetLeft + x + 'px'; lift.style.top = cv.offsetTop + top + (wide ? room : tall) / 2 + 'px';
  }
  const mode = () => {
    const wide = innerWidth > 820 && innerHeight >= 460 && innerWidth / innerHeight > 1.15; section.classList.toggle('wide', wide); section.classList.toggle('scrolly', wide && mouse.matches);
    go(active, true); seat();
  };
  mouse.addEventListener('change', mode); addEventListener('resize', mode); mode();
  new ResizeObserver(() => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, 2560 / Math.max(1, r.width)), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; draw(); }
    seat();
  }).observe(cv);
})();

Glass.css.scan();
{ let saved; try { saved = localStorage.getItem('lang'); } catch (e) {} if (saved === 'en') setLang('en'); }

/* خط Cairo لازم لأداة العقد بس، فبينزل لما تنفتح */
new MutationObserver((_, o) => {
  if (!$('#chOverlay').classList.contains('open')) return; o.disconnect();
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap'; document.head.append(l);
}).observe($('#chOverlay'), { attributes: true, attributeFilter: ['class'] });
