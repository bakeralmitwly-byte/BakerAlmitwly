/* سلوك الصفحة. الزجاج بملف glass.js والنصوص بملف i18n.js */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');
const calm = matchMedia('(prefers-reduced-motion: reduce)'), mouse = matchMedia('(hover: hover) and (pointer: fine)');
const digits = n => currentLang === 'ar' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n);
const once = (el, fn, threshold = .3, rootMargin = '0px') => { const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); fn(); } }, { threshold, rootMargin }); el && o.observe(el); };
let currentLang = 'ar', heroGlass = null, refreshStep = () => {}, moveBead = () => {}, retone = () => {}, pass = { shown: 1, covers: () => true };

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
  roles(); refreshStep(); requestAnimationFrame(() => { moveBead(); heroGlass && heroGlass.retitle(); });
  try { localStorage.setItem('lang', lang); } catch (e) {}
}
/* سطر الكتاب الصغير فيه "أ | ب": كل جزء لحاله، عشان عالتلفون ينزلوا تحت بعض بدون الخط */
const roles = () => $$('.spine-role').forEach(r => { const p = r.textContent.split('|').map(t => t.trim()); r.replaceChildren(...p.flatMap((t, i) => { const s = document.createElement('span'); s.textContent = t; const b = document.createElement('i'); b.textContent = ' | '; return i ? [b, s] : [s]; })); });
function toggleLang() { setLang(currentLang === 'ar' ? 'en' : 'ar'); }

/* ───────── جاري طبخ الفن ───────── */
(function () {
  const L = $('#cookLoader'), t0 = Date.now();
  let closed = false;
  const done = () => {
    if (closed) return; closed = true;
    root.classList.add('ready');
    if (L) { L.classList.add('done'); setTimeout(() => L.remove(), 700); }
    try { sessionStorage.setItem('cooked', '1'); } catch (e) {}
  };
  if (!L) { root.classList.add('ready'); closed = true; return; }
  // قلبة وحدة كاملة وبس. ما بنستنى الفيديو، البوستر بيغطي لحد ما يجهز
  const go = () => setTimeout(done, Math.max(0, 2150 - (Date.now() - t0)));
  document.fonts ? document.fonts.ready.then(go) : go();
  setTimeout(done, 3500);
  L.addEventListener('click', done); addEventListener('keydown', done, { once: true });
})();

/* ───────── الانتقالات (الهيرو للرف، وخلف الكاميرا للدرج): ما بتضل معلّقة بالنص. لما السكرول يوقف بتكمّل، أو بترجع مكانها ───────── */
const spans = [];                                             // كل وحدة بترجّع [من وين بتبلّش, قديش طولها]
(function () {
  let touch = false, was = 0, down = true, idle;
  const settle = () => {
    if (touch) return;
    for (const f of spans) { const [a, T] = f(), y = scrollY - a; if (T && y > 1 && y < T - 1) return scrollTo({ top: a + ((down ? y > T * .1 : y > T * .9) ? T : 0), behavior: 'smooth' }); }
  };
  addEventListener('touchstart', () => { touch = true; }, { passive: true });
  ['touchend', 'touchcancel'].forEach(t => addEventListener(t, () => { touch = false; clearTimeout(idle); idle = setTimeout(settle, 260); }, { passive: true }));
  addEventListener('scroll', () => { if (scrollY !== was) down = scrollY > was; was = scrollY; clearTimeout(idle); idle = setTimeout(settle, 200); }, { passive: true });
})();

/* ───────── فيديو الهيرو + العدسة + دخوله بكبسة الاسم ───────── */
(function () {
  const hero = $('.hero'), v = $('#heroVideo'), title = $('.hero-name'), gap = $('.turn');
  v.muted = v.defaultMuted = true;
  let onScreen = true;
  const play = () => { const p = v.play(); if (p) p.catch(() => ['touchstart', 'click', 'scroll'].forEach(e => addEventListener(e, () => v.play().catch(() => {}), { once: true, passive: true }))); };
  v.src = v.dataset.src; play();

  const name = $('.topbar-name'), landed = () => { name.classList.remove('gulp'); void name.offsetWidth; name.classList.add('gulp'); };
  heroGlass = Glass.hero({ hero, video: v, poster: v.poster, title, landed });
  if (heroGlass) heroGlass.run(true);

  // نفس دخلة الكبسة بس بـ CSS، للي ما عنده WebGL أو فاتح الملف من جهازه
  let at = 0;
  const shrink = p => {
    if (at < .93 && p >= .93) landed(); at = p; root.classList.toggle('turning', p > 0); root.style.setProperty('--fx', p);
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
      if (onScreen) return; if (heroGlass && !document.hidden && heroGlass.shown < 1) return void setTimeout(end, 60);
      v.pause(); heroGlass && heroGlass.run(false); hero.classList.toggle('covered', !document.hidden);
    })();
    inert(on);
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); document.addEventListener('visibilitychange', onScroll); onScroll();
  spans.push(() => [0, far()]);

  // بدون WebGL (مثلا لما تفتح الملف من جهازك): العدسة نفسها بس بـ CSS، وبنفس الجولة
  const lens = $('.hero-lens');
  if (!heroGlass && Glass.refractsInCSS) {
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

/* ───────── العدسة: من خلف الكاميرا للدرج ───────── */
(function () {
  const box = $('.pass'), from = $('.lens'), into = $('.stairs'), track = $('.pass-in'), gap = $('.pass-gap', track), ba = $('#baPortrait'), tint = $('#baTint');
  new ResizeObserver(() => box.style.setProperty('--lh', from.offsetHeight + 'px')).observe(from);
  // صورة عن "خلف الكاميرا" زي ما هو على الشاشة، عشان حافة العدسة تكسرها
  const paint = (x, W, H, write) => {
    const r = ba.getBoundingClientRect(), img = $('img', ba), here = location.protocol === 'file:', cut = r.width * (parseFloat(ba.style.getPropertyValue('--x')) || 50) / 100;
    x.fillStyle = '#16223d'; x.fillRect(0, 0, W, H); x.save(); x.beginPath(); x.roundRect ? x.roundRect(r.left, r.top, r.width, r.height, 26) : x.rect(r.left, r.top, r.width, r.height); x.clip();
    if (here || !img.naturalWidth) { x.fillStyle = '#31588f'; x.fillRect(r.left, r.top, r.width, r.height); }
    else {
      x.drawImage(img, r.left, r.top, r.width, r.height);
      if (tint.classList.contains('is-active')) { x.globalCompositeOperation = 'color'; x.globalAlpha = .4; x.fillStyle = tint.style.backgroundColor; x.fillRect(r.left, r.top, cut, r.height); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
    }
    x.beginPath(); x.rect(r.left + cut, r.top, r.width - cut, r.height); x.clip();
    if ('filter' in x && !here && img.naturalWidth) { x.filter = getComputedStyle($('.ba-log', ba)).filter; x.drawImage(img, r.left, r.top, r.width, r.height); x.filter = 'none'; } else { x.fillStyle = 'rgba(172,180,170,.5)'; x.fillRect(r.left, r.top, r.width, r.height); }
    x.fillStyle = '#fff'; x.fillRect(r.left + cut, r.top, 1, r.height); x.restore();
    if (!here) $$('.slab canvas', from).forEach(c => { const q = c.getBoundingClientRect(); if (c.width) x.drawImage(c, q.left, q.top, q.width, q.height); });
    x.fillStyle = 'rgba(255,246,228,.9)'; $$('h2,p,.slab span', from).forEach(el => write(x, el, { left: 0, top: 0 }));
  };
  pass = Glass.pass({ from, into, knob: $('#baKnob'), paint, tick: () => retone() });
  const start = () => track.getBoundingClientRect().top + scrollY, far = () => gap.offsetHeight;
  const onScroll = () => { const T = far(), y = scrollY - start(); pass.turn(!T || y > T - 1 ? 1 : y < 1 ? 0 : y / T, y < -innerHeight * .3 || y > T + innerHeight * .3); };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); addEventListener('load', onScroll); onScroll();
  spans.push(() => [start(), far()]);
})();

/* ───────── الشريط: لون النص بيتأقلم مع اللي وراه + الخرزة ───────── */
(function () {
  const chrome = $$('[data-chrome]'), tones = $$('[data-tone]'), bead = $('.bead'), links = $$('.tabs a');
  const targets = links.map(a => $(a.getAttribute('href'))), rooms = targets.map(t => t.closest('section') || $('.shelf'));
  let active = -1, queued = false;
  moveBead = () => { const a = links[active]; bead.style.opacity = a ? 1 : 0; if (a) { bead.style.width = a.offsetWidth + 'px'; bead.style.transform = `translateX(${a.offsetLeft}px)`; } };
  function update() {
    queued = false;
    const rects = tones.map(t => [t.getBoundingClientRect(), t.dataset.tone, t.matches('.stairs')]);
    chrome.forEach(c => {
      const r = c.getBoundingClientRect(), y = r.top + r.height / 2; let tone = 'dark';
      rects.forEach(([b, t, stairs]) => { if (b.top <= y && b.bottom >= y && (!stairs || pass.covers(r.left + r.width / 2, y))) tone = t; });
      c.classList.toggle('on-light', tone === 'light'); c.classList.toggle('on-photo', tone === 'photo');
    });
    const line = innerHeight * .45; let i = -1;
    targets.forEach((t, k) => { if (t.getBoundingClientRect().top < line && rooms[k].getBoundingClientRect().bottom > line) i = k; });
    if (scrollY + innerHeight > root.scrollHeight - 80) i = links.length - 1;
    if (i !== active) { active = i; moveBead(); links.forEach((a, k) => k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  retone = ask; addEventListener('scroll', ask, { passive: true }); addEventListener('resize', () => { ask(); moveBead(); });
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

/* ───────── صور الكواليس: بتطلع وهي داخلة، وبتميل مع الماوس، واللمعة بتلحقه ───────── */
(function () {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { threshold: .12 });
  $$('.shot').forEach(s => {
    seen.observe(s);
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
  const players = $$('.player'), stage = $('.stage'), room = $('.theatre'), YT = 'https://www.youtube.com';
  const stop = p => { const f = $('iframe', p); if (f) f.remove(); p.classList.remove('playing'); if (p === stage) room.classList.remove('live'); };
  const tell = (f, func, args = []) => f.contentWindow.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), YT);
  function play(p) {
    players.forEach(stop);
    const f = document.createElement('iframe');
    f.src = `${YT}/embed/${p.dataset.yt}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture; web-share'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.title = $('img', p).alt || 'YouTube'; p.append(f); p.classList.add('playing');
    if (p === stage) { room.classList.add('live'); f.addEventListener('load', () => f.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}', YT)); }
  }
  function note(p) {
    if ($('.soon', p)) return; const d = document.createElement('p'), a = document.createElement('a'); d.className = 'glass soon'; d.append(T['yt-note'][currentLang] + ' ', a);
    a.href = $('.poster', p).href; a.target = '_blank'; a.rel = 'noopener'; a.textContent = T['yt-open'][currentLang]; p.append(d);
  }
  function full(p) {
    if (!p.classList.contains('playing')) play(p);
    const el = $('iframe', p), ask = el.requestFullscreen || el.webkitRequestFullscreen;
    // الآيفون ما بيسمح بملء الشاشة لغير فيديوهاته، فبنكبّر المشغّل نفسه على كل الشاشة
    const fake = () => {
      p.classList.add('full'); root.classList.add('fulling');
      const x = document.createElement('button'); x.type = 'button'; x.className = 'glass round unfull'; x.setAttribute('aria-label', T['book-close'][currentLang]);
      x.innerHTML = '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg>';
      const off = () => { p.classList.remove('full'); root.classList.remove('fulling'); x.remove(); removeEventListener('keydown', key); };
      const key = e => { if (e.key === 'Escape') off(); }; addEventListener('keydown', key); x.onclick = off; p.append(x);
    };
    if (!ask) return fake();
    try { const r = ask.call(el); if (r && r.catch) r.catch(fake); } catch (e) { fake(); }
  }
  players.forEach(p => {
    $('.poster', p).addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); EMBED ? play(p) : note(p); });
    const b = $('.fs', p); if (EMBED) b.onclick = () => full(p); else b.hidden = true;
  });

  /* الريلز: الصورة نفسها بتطير من مكانها للشاشة، واللي كانت عالشاشة بترجع لمكانها. وبس يخلص الريل بييجي اللي بعده لحاله */
  const thumbs = $$('.thumb'), img = $('img', stage), link = $('.poster', stage), src = i => `Images/yt/${thumbs[i].dataset.yt}.webp`;
  let at = 0, trip = 0;
  thumbs.forEach(t => { const b = document.createElement('span'); b.className = 'bars'; b.innerHTML = '<i></i><i></i><i></i>'; t.append(b); });
  const spot = el => { const a = el.getBoundingClientRect(), b = room.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, r: parseFloat(getComputedStyle(el).borderRadius) }; };
  function fly(url, from, to, lift) {
    const d = document.createElement('div'), big = Math.max(from.w, to.w), bh = Math.max(from.h, to.h), k = s => s.w / big; d.className = 'flyer';
    d.style.cssText = `width:${big}px;height:${bh}px`; d.innerHTML = `<img src="${url}" alt="">`; room.append(d);
    const f = (s, dx = 0, dy = 0, z = 0) => ({ transform: `translate(${s.x + dx}px,${s.y + dy}px) scale(${k(s)}) rotate(${z}deg)`, borderRadius: s.r / k(s) + 'px' });
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, w: (from.w + to.w) / 2, h: 0, r: (from.r + to.r) / 2 }, tilt = (to.x > from.x ? 1 : -1) * (lift ? 5 : -3);
    const a = d.animate([{ ...f(from), easing: 'cubic-bezier(.45,0,.75,.6)' }, { ...f(mid, 0, lift ? -26 : 18, tilt), easing: 'cubic-bezier(.2,.5,.15,1)' }, f(to)], { duration: calm.matches ? 1 : lift ? 620 : 520 });
    return a.finished.catch(() => {}).then(() => d);
  }
  function pick(i, go) {
    if (i === at) { if (EMBED && !stage.classList.contains('playing')) play(stage); return; }
    const old = at, now = thumbs[i], live = $('iframe', stage), run = ++trip, a = spot(now), b = spot(stage), c = spot(thumbs[old]);
    at = i; const n = $('.soon', stage); if (n) n.remove(); stage.dataset.yt = now.dataset.yt; link.href = `${YT}/shorts/${now.dataset.yt}`;
    now.classList.add('away'); thumbs[old].classList.add('away'); stage.classList.add('swap');
    thumbs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-pressed', k === i); });
    // المشغّل نفسه بيضل، وبنطلب منه الفيديو الجديد. هيك المتصفح ما بيوقف الصوت بين ريل وريل
    const reuse = go && EMBED && live && live.dataset.ready; if (reuse) tell(live, 'loadVideoById', [now.dataset.yt]); else stop(stage);
    fly(src(old), b, c).then(d => { thumbs[old].classList.remove('away'); d.remove(); });
    fly(src(i), a, b, true).then(d => {
      now.classList.remove('away'); if (run !== trip) return d.remove();
      img.src = src(i); stage.classList.remove('swap'); if (go && EMBED && !reuse) play(stage);
      (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => setTimeout(() => d.remove(), reuse ? 260 : 40));
    });
    const r = stage.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 40) stage.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  }
  thumbs.forEach((t, i) => { t.setAttribute('aria-pressed', i === 0); t.onclick = () => pick(i, true); });
  addEventListener('message', e => {
    const f = $('iframe', stage); if (e.origin !== YT || !f || e.source !== f.contentWindow) return;
    let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m.event === 'onReady' || m.event === 'initialDelivery') f.dataset.ready = 1;
    const state = m.event === 'onStateChange' ? m.info : m.event === 'infoDelivery' && m.info ? m.info.playerState : null;
    if (state === 1) { f.dataset.ready = 1; f.dataset.ran = 1; room.classList.add('live'); }
    if (state === 2) room.classList.remove('live');
    if (state === 0 && f.dataset.ran) { delete f.dataset.ran; pick((at + 1) % thumbs.length, true); }
  });
  // عالتلفون: سحبة لفوق أو لجنب عالشاشة بتجيب اللي بعده
  let sx = 0; stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 46) pick((at + (d > 0 === (root.dir === 'rtl') ? 1 : -1) + thumbs.length) % thumbs.length, stage.classList.contains('playing')); }, { passive: true });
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

/* ───────── لمبة الفكرة ───────── */
once($('.bulb'), () => $('.bulb').classList.add('on'), 1);

/* ───────── الدرج: كل درجة عليها الإشي اللي بتطلع فيه. عالكمبيوتر كل حركة سكرول = خطوة، وعلى عرض التلفون الأسهم وبس ───────── */
(function () {
  const section = $('.stairs'), cv = $('#stairs-cv'), ctx = cv.getContext('2d'), text = $('.step'), mini = $('.mini');
  const num = $('#side-num'), title = $('#side-title'), desc = $('#side-desc'), take = $('#side-take'), cta = $('#side-cta'), up = $('#sideStepUp'), down = $('#sideStepDown');
  // INTRO لقطات بتنزل فيها القعدة على أول درجة، وبعدها PER لقطة بين كل درجة ودرجة
  const TOTAL = 6, INTRO = 14, PER = 24, LAST = INTRO + PER * (TOTAL - 1), SPEED = PER / 1150, FOCUS = .357;
  const film = [], sharp = [], name = (d, n) => `Images/stairs/${d}${String(n).padStart(3, '0')}.webp`;
  let active = 0, swap, pos = 0, goal = 0, was = 0, raf = 0, clear = 0, seen = false;

  const scrolly = () => section.classList.contains('scrolly');
  const ease = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mix = (a, b, k) => a + (b - a) * k;

  /* اللقطات بتنزل بس يقرب الزائر من القسم: أول إشي الحركة، وبعدها نسخة أوضح لكل درجة لما يوقف عليها */
  // كل اللقطات بملف واحد (js/stairs.js)، وبينزل بس لما الزائر يقرّب من القسم
  let packed; const pack = () => packed = packed || new Promise(ok => { const k = document.createElement('script'); k.src = 'js/stairs.js'; k.onload = ok; document.head.append(k); });
  const load = (list, d, n, then) => { if (list[n]) return then && then(); const i = new Image(); i.onload = () => { list[n] = i; wake(); then && then(); }; i.onerror = () => then && then(); pack().then(() => { i.src = 'data:image/webp;base64,' + STAIRS[d + String(n).padStart(3, '0')]; }); };
  const at = i => INTRO + i * PER, still = i => { for (const k of [i, i + 1, i - 1]) if (k >= 0 && k < TOTAL) load(sharp, 'r', k); };
  once(section, () => { let n = 0; const next = () => { if (n <= LAST) load(film, '', n++, next); }; for (let k = 0; k < 6; k++) next(); }, 0, '160% 0px');
  const near = f => { for (let k = 0; k <= LAST; k++) { if (film[f - k]) return film[f - k]; if (film[f + k]) return film[f + k]; } };

  /* الدرجة بتوقف بمكانها على أي شاشة، وعند آخر درجة الكاميرا بترجع لورا لحد ما يبين الدرج كله */
  function put(im, a) {
    const W = cv.width, H = cv.height, wide = section.classList.contains('wide'), end = ease(at(4) + 12, at(5), pos), r = im.width / im.height;
    const all = Math.min(W / r, H) * .95, h = mix(Math.max(W / r, H), wide ? all : W / r * 1.04, end), w = h * r;
    const x = wide ? mix(Math.max(W - w, Math.min(0, W * .335 - w * FOCUS)), W * .01, end) : mix(Math.max(W - w, Math.min(0, W * .5 - w * FOCUS)), (W - w) * .35, end), y = (H - h) * mix(.72, wide ? 1 : .5, end);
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
    draw(); if (pos !== goal || (rest && clear < 1)) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(t => { if (t - was > 60) was = t - 16; tick(t); }); }

  for (let i = 0; i < TOTAL; i++) { const b = document.createElement('button'); b.type = 'button'; b.style.setProperty('--k', i); b.innerHTML = '<i></i>'; b.onclick = () => to(i); mini.append(b); }
  const bars = $$('button', mini);

  const words = () => {
    section.classList.toggle('begin', active === 0);
    num.textContent = currentLang === 'ar' ? `الخطوة ${digits(active + 1)} من ${digits(TOTAL)}` : `Step ${active + 1} of ${TOTAL}`;
    title.dataset.i18n = `step${active + 1}-title`; desc.dataset.i18n = `step${active + 1}-desc`; take.dataset.i18n = `step${active + 1}-take`;
    bars.forEach((b, k) => b.setAttribute('aria-label', currentLang === 'ar' ? `الخطوة ${digits(k + 1)}` : `Step ${k + 1}`));
    title.textContent = T[title.dataset.i18n][currentLang]; desc.textContent = T[desc.dataset.i18n][currentLang]; take.textContent = T[take.dataset.i18n][currentLang];
  };
  refreshStep = words;
  function go(i, quiet) {
    active = i; clear = 0; if (!quiet) seen = true;
    if (seen) { goal = at(i); still(i); }
    bars.forEach((b, k) => { b.classList.toggle('on', k <= i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    up.disabled = i >= TOTAL - 1; down.disabled = i <= 0;
    cta.classList.toggle('visible', i === TOTAL - 1 || !scrolly());
    wake(); if (quiet) return words();
    text.classList.add('swap'); clearTimeout(swap); swap = setTimeout(() => { words(); text.classList.remove('swap'); }, 260);
  }
  const sit = () => { if (pass.shown < .6) return void setTimeout(sit, 120); seen = true; go(active, true); };
  once(cv, sit, .45);                                             // القعدة بتنزل لما الزائر يوصل وتفتح العدسة، مش قبل
  const gap = $('.pass-gap', section.parentNode), home = () => section.parentNode.getBoundingClientRect().top + gap.offsetHeight;     // بداية الدرج بعد ما العدسة تخلص
  const pinned = () => pass.shown >= 1 && home() <= 1 && section.getBoundingClientRect().bottom >= innerHeight - 1;
  addEventListener('scroll', () => {
    if (!scrolly()) return;
    const p = Math.max(0, Math.min(1, -home() / (section.offsetHeight - innerHeight))), i = Math.min(TOTAL - 1, Math.floor(p * TOTAL));
    if (i !== active) go(i);
  }, { passive: true });
  function to(i) {
    i = Math.max(0, Math.min(TOTAL - 1, i));
    if (!scrolly()) return go(i);
    scrollTo({ top: scrollY + home() + (i + .5) / TOTAL * (section.offsetHeight - innerHeight), behavior: 'smooth' });
  }
  /* حركة وحدة = خطوة وحدة. تاتش باد الماك بيضل يبعث سكرول ثانية كاملة بعد ما ترفع إيدك،
     فالحركة الجديدة بنعرفها يا إما بعد سكون، يا إما لما الدفعة تقوى فجأة. */
  let mood = '', busy = 0, last = 0, force = 0, fresh = true, free;
  addEventListener('wheel', e => {
    const now = performance.now(), d = Math.abs(e.deltaY); fresh = now - last > 160 ? 'quiet' : d > force * 1.5 + 12 ? 'push' : ''; last = now; force = d;
  }, { passive: true, capture: true });
  section.addEventListener('wheel', e => {
    if (!scrolly() || e.ctrlKey || !e.deltaY) return;
    if (!pinned()) { mood = ''; return; }
    const now = performance.now(), dir = Math.sign(e.deltaY);
    if (!mood && fresh !== 'quiet') { mood = 'hold'; busy = now + 450; to(dir > 0 ? 0 : TOTAL - 1); }       // داخل بسرعة: وقّف عند أول درجة
    else if (!mood || (now > busy && fresh)) {
      const n = active + dir;
      if (n < 0 || n >= TOTAL) mood = 'pass'; else { mood = 'hold'; busy = now + 600; to(n); }
    }
    if (mood !== 'hold') return;
    if (e.cancelable) e.preventDefault(); else root.classList.add('hold');     // كروم ما بيسمح نوقف سكرول بلّش قبل القسم إلا هيك
    clearTimeout(free); free = setTimeout(() => root.classList.remove('hold'), 180);
  }, { passive: false });
  addEventListener('scroll', () => { if (mood && !pinned()) { mood = ''; root.classList.remove('hold'); } }, { passive: true });
  up.onclick = () => to(active + 1); down.onclick = () => to(active - 1);
  const mode = () => {
    const wide = innerWidth > 820 && innerHeight >= 460 && innerWidth / innerHeight > 1.15; section.classList.toggle('wide', wide); section.classList.toggle('scrolly', wide && mouse.matches);
    go(active, true);
  };
  mouse.addEventListener('change', mode); addEventListener('resize', mode); mode();
  new ResizeObserver(() => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, 2560 / Math.max(1, r.width)), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; draw(); }
  }).observe(cv);
})();

Glass.css.scan();
{ let saved; try { saved = localStorage.getItem('lang'); } catch (e) {} if (saved === 'en') setLang('en'); }

/* خط Cairo لازم لأداة العقد بس، فبينزل لما تنفتح */
new MutationObserver((_, o) => {
  if (!$('#chOverlay').classList.contains('open')) return; o.disconnect();
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap'; document.head.append(l);
}).observe($('#chOverlay'), { attributes: true, attributeFilter: ['class'] });
