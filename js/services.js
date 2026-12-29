/* ───────── الخدمات ─────────
   المشهد صور مرسومة ببلندر (Images/svc) وبينرسموا على canvas واحد: السكرول بس بيقول وين إحنا، والكاميرا بتمشي لحالها.
   المشهد (scene) بيعرف ثلاث شغلات: وين الكاميرا بكل محطة (view)، كيف بينرسم (draw)، ووين أسماء الغرف (doors).
   كل الحسابات من اليمين لليسار، وبالإنجليزي الـ canvas بينقلب مراية. ما في كتابة جوا الصور، فالقلبة ما بتبين. */
(function () {
  const sec = $('.svc'), pin = $('.svc-pin', sec), cv = $('.svc-cv', sec), g = cv.getContext('2d'), doors = $('.svc-doors', sec), plan = $('.svc-map', sec), skip = $('.svc-skip', sec), gap = $('.turn');
  const BG = '#0d0706', DIR = 'Images/svc/', TAU = Math.PI * 2;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  let W = 0, H = 0, safe = 0, tall = false, active = 0, raf = 0, landed = false, lit = false, panels = $$('.svc-say', sec), cam, move, line = 0, words = 0, drop = 0;      // line: عرض المشهد جنب الكلام، words: ارتفاع أطول نص، drop: مراحل القمع كلامها أقصر، فالقمع بياخذ هالمساحة

  const pics = {}, pic = n => { if (!pics[n]) { const im = pics[n] = new Image(), on = () => { im.ok = im.naturalWidth > 0; wake(); }; im.src = DIR + n + '.webp'; im.decode().then(on, on); } return pics[n]; };      // decode: الصورة بتنفك قبل ما ترتسم، فما بتعلّق السكرول
  const put = (n, x, y, w, h, a = 1) => { const im = pic(n); if (a < .004 || !im.ok || x > W || y > H || x + w < 0 || y + h < 0) return; g.globalAlpha = a; g.drawImage(im, x, y, w, h); };

  /* ضو بيشعل زي لمبة حقيقية: رجفة صغيرة وبعدها بيثبت */
  const flick = p => p < .1 ? p * 5 : p < .2 ? .5 - (p - .1) * 3.2 : p < .32 ? .18 + (p - .2) * 5 : p < .4 ? .78 - (p - .32) * 2.5 : .58 + .42 * soft(.4, 1, p);
  function lamps(n) {
    const L = Array.from({ length: n }, () => ({ from: 0, to: 0, at: 0, ms: 1, v: 0 }));
    return {
      set(k, to, wait = 0) { const l = L[k], t = performance.now() + wait; if (l.to === to) { if (t < l.at) l.at = t; return; } l.from = l.v; l.to = to; l.at = t; l.ms = to > l.v ? 620 : 420; wake(); },
      read(now) { let on = false; for (const l of L) { const p = calm.matches ? 1 : clamp((now - l.at) / l.ms); l.v = mix(l.from, l.to, l.to > l.from ? flick(p) : p); if (p < 1) on = true; } return on; },
      v: k => L[k].v,
    };
  }

  /* القمع: الناس كرات بتلف على حافة الزجاج وبتنزل. كثير بيدخلوا، ناس بتطلع بالنص، واللي بيوصل لتحت بيصير ذهب.
     P: مراكز الكرات من فوق لتحت، نِسب من الصورة [س، ص، نصف العرض، نصف العمق] */
  function marbles(P, ball, N, secs, exits) {
    const K = P.length - 1, T = [0], A = [0];
    for (let k = 1; k <= K; k++) { const r = P[k][2]; T[k] = T[k - 1] + r + .022; A[k] = A[k - 1] + .021 / (r + .035); }
    const all = T[K], list = Array.from({ length: N }, (_, i) => { const h = (i * .618034 + .13) % 1; return { off: i / N, a: i * 2.39996, out: h < .36 ? exits[0] : h < .62 ? exits[1] : 9, z: 0 }; });
    return (now, bx, by, bw, bh, alpha) => {
      const im = pic('dots'), s = im.naturalHeight; if (!im.ok || alpha < .01) return;
      const t = now / 1000 / secs, r = ball * bw, pile = P[K];
      const dot = (x, y, r, gold, a) => { g.globalAlpha = a; if (gold < 1) g.drawImage(im, 0, 0, s, s, x - r, y - r, 2 * r, 2 * r); if (gold > 0) { g.globalAlpha = a * gold; g.drawImage(im, s, 0, s, s, x - r, y - r, 2 * r, 2 * r); } };
      for (const [dx, dy] of [[-1.7, -.5], [1.6, -.6], [-.9, .5], [1, .55]]) dot(bx + pile[0] * bw + dx * r, by + pile[1] * bh + dy * r, r, 1, alpha);
      for (const m of list) {
        const at = ((t + m.off) % 1) * all; let k = 1; while (k < K && T[k] < at) k++;
        const f = clamp((at - T[k - 1]) / (T[k] - T[k - 1])), p = P[k - 1], q = P[k], v = (k - 1 + f) / K, a = m.a + mix(A[k - 1], A[k], f), gone = soft(m.out, m.out + .07, v);
        m.z = Math.sin(a); m.r = r * (1 + .07 * m.z) * (1 - .55 * gone); m.x = bx + (mix(p[0], q[0], f) + mix(p[2], q[2], f) * Math.cos(a) * (1 + gone * .2)) * bw; m.y = by + (mix(p[1], q[1], f) + mix(p[3], q[3], f) * m.z) * bh - gone * r * 2.4;
        m.c = soft(.12, .8, v); m.o = alpha * (1 - gone) * Math.min(1, v * 26);
      }
      list.sort((a, b) => a.z - b.z); for (const m of list) if (m.o > .01) dot(m.x, m.y, m.r, m.c, m.o);
    };
  }

  /* صاحب الموقع بيتحرّك بمشاهده: لكل مشهد لقطة صغيرة (w-m1..m3 و w-me) بتنرسم فوق مكانه بالصورة الثابتة، وحوافها بتذوب فما بيبين وين بتبلّش.
     كل لقطة بتنزل بس لما الزائر يوصل للمشهد اللي قبلها، وبتبلّش من نفس وقفة الصورة. وحدة بس بتشتغل بالمرة. إذا الجهاز ما شغّلها بتضل الصورة */
  const actor = name => {
    let v, of, want = false, tried = 0; const cut = document.createElement('canvas'), c = cut.getContext('2d'), edge = document.createElement('canvas'), can = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
    const start = () => { if (!v.paused || performance.now() < tried) return; tried = performance.now() + 800; v.play().catch(() => {}); };
    function frame() {                                             // قياس اللقطة، والقناع اللي بيذوّب حوافها
      const w = cut.width = edge.width = v.videoWidth, h = cut.height = edge.height = v.videoHeight, e = edge.getContext('2d');
      [[w, 0, 16 / w, 16 / w], [0, h, 6 / h, 8 / h]].forEach(([x, y, a, b], k) => { const q = e.createLinearGradient(0, 0, x, y); [[0, 0], [a, 1], [1 - b, 1], [1, 0]].forEach(([t, o]) => q.addColorStop(t, `rgba(0,0,0,${o})`)); e.globalCompositeOperation = k ? 'destination-in' : 'copy'; e.fillStyle = q; e.fillRect(0, 0, w, h); });
    }
    return {
      load(k) {
        if (of === k || calm.matches || (navigator.connection || {}).saveData) return; if (v) v.pause(); of = k; const n = v = document.createElement('video'); n.muted = n.loop = n.playsInline = true; n.preload = 'auto';
        n.addEventListener('loadeddata', () => { if (n === v) { frame(); wake(); } }); n.src = DIR + k + '-' + name + '.mp4';
        if (can) n.requestVideoFrameCallback(function next() { if (n !== v) return; if (!want || !seen()) n.pause(); else wake(); n.requestVideoFrameCallback(next); });
      },
      on(yes) { want = yes; if (!yes && v) v.pause(); },
      draw(x, y, w, h, a) {
        if (!v || !cut.width || v.readyState < 2 || a < .004 || x > W || x + w < 0) return false; if (want && seen()) start();
        c.globalCompositeOperation = 'copy'; c.drawImage(v, 0, 0, cut.width, cut.height); c.globalCompositeOperation = 'destination-in'; c.drawImage(edge, 0, 0);
        g.globalAlpha = a; g.drawImage(cut, x, y, w, h); return !can && !v.paused;
      },
    };
  };
  const cast = { 1: actor('m1'), 2: actor('m2'), 3: actor('m3'), 4: actor('me') };

  /* المحطات بالترتيب. room: غرفة بالعمارة، ring: مرحلة جوا القمع الكبير، وأول وآخر محطة العمارة كلها */
  const STOPS = [{}, { room: 0 }, { room: 0, ring: 0 }, { room: 0, ring: 1 }, { room: 0, ring: 2 }, { room: 0, ring: 3 }, { room: 1 }, { room: 2 }, { room: 3 }, { room: 4 }, { room: 5 }, {}];
  const END = STOPS.length - 1, all = i => i < 1 || i >= END, inside = i => STOPS[i].ring !== undefined, stop = (k, v) => STOPS.findIndex(s => s[k] === v);
  const ROOMS = ['s1', 's2', 's3', 's4', 's5', 's6'], RINGS = ['f1', 'f2', 'f3', 'f4'];

  /* الصور: amb (كل العمارة عالعتمة) و 0..5 (كل غرفة وضوّها شاعل)، w للشاشة العريضة و p للتلفون، و f القمع.
     القمع واحد: غرفته مرسومة فاضية، وهو بينرسم فوقها بمكانه (fun). فلما الكاميرا بتقرّب ما في أي تبديل، بس الغرفة بتعتم حواليه */
  const scene = (function () {
    const GEO = /*GEO:rooms*/{"w":{"size":[3509,1870],"rooms":[[0.65695,0.09757,0.94844,0.4891],[0.3544,0.09757,0.6456,0.4891],[0.05156,0.09757,0.34305,0.4891],[0.65663,0.5109,0.94754,0.90087],[0.35469,0.5109,0.64531,0.90087],[0.05246,0.5109,0.34337,0.90087]],"crops":[[0.64531,0.07567,0.96013,0.5109],[0.34274,0.07567,0.65726,0.5109],[0.03987,0.07567,0.35469,0.5109],[0.64502,0.4891,0.95922,0.92259],[0.34305,0.4891,0.65695,0.92259],[0.04078,0.4891,0.35498,0.92259]],"fun":[0.69473,0.08752,0.18459,0.44085],"film":{"4":[0.41683,0.52598,0.14242,0.28543],"1":[0.41197,0.18902,0.17606,0.19142],"2":[0.17207,0.11042,0.11339,0.25237],"3":[0.76448,0.51102,0.10036,0.22022]}},"p":{"size":[2088,2253],"rooms":[[0.50834,0.06844,0.92609,0.34612],[0.07391,0.06844,0.49166,0.34612],[0.50832,0.36158,0.92524,0.63816],[0.07476,0.36158,0.49168,0.63816],[0.50831,0.65356,0.92439,0.92903],[0.07561,0.65356,0.49169,0.92903]],"crops":[[0.49164,0.05291,0.94285,0.36158],[0.05715,0.05291,0.50836,0.36158],[0.49166,0.34612,0.94197,0.65356],[0.05803,0.34612,0.50834,0.65356],[0.49168,0.63816,0.94108,0.94438],[0.05892,0.63816,0.50832,0.94438]],"fun":[0.57334,0.06882,0.26505,0.31264],"film":{"4":[0.5974,0.6639,0.20409,0.20213],"1":[0.15638,0.1331,0.25235,0.13542],"2":[0.62679,0.36467,0.18862,0.18401],"3":[0.24705,0.36467,0.16167,0.15372]}}}/*:GEO*/;
    const FUN = /*GEO:funnel*/{"size":[1276,1624],"path":[[0.5,0.1568,0.2646,-0.0056],[0.5,0.1685,0.2632,-0.0051],[0.5,0.1801,0.2609,-0.0046],[0.5,0.1918,0.2579,-0.004],[0.5,0.2034,0.2546,-0.0035],[0.5,0.2151,0.251,-0.003],[0.5,0.2267,0.2471,-0.0026],[0.5,0.2384,0.243,-0.0021],[0.5,0.25,0.2387,-0.0016],[0.5,0.2617,0.2342,-0.0012],[0.5,0.2733,0.2293,-0.0007],[0.5,0.285,0.224,-0.0003],[0.5,0.2966,0.2182,0.0001],[0.5,0.3082,0.212,0.0004],[0.5,0.3199,0.2054,0.0008],[0.5,0.3315,0.1984,0.0011],[0.5,0.3431,0.1912,0.0014],[0.5,0.3548,0.1838,0.0017],[0.5,0.3664,0.1762,0.0019],[0.5,0.378,0.1684,0.0021],[0.5,0.3897,0.1602,0.0023],[0.5,0.4013,0.1517,0.0024],[0.5,0.4129,0.1429,0.0025],[0.5,0.4245,0.1342,0.0026],[0.5,0.4361,0.1255,0.0027],[0.5,0.4478,0.1171,0.0027],[0.5,0.4594,0.1088,0.0027],[0.5,0.471,0.1004,0.0026],[0.5,0.4826,0.0921,0.0026],[0.5,0.4942,0.084,0.0025],[0.5,0.5058,0.0761,0.0024],[0.5,0.5174,0.0686,0.0023],[0.5,0.529,0.0614,0.0021],[0.5,0.5406,0.0544,0.002],[0.5,0.5522,0.0478,0.0018],[0.5,0.5638,0.0415,0.0016],[0.5,0.5754,0.0357,0.0015],[0.5,0.587,0.0303,0.0013],[0.5,0.5986,0.0254,0.0011],[0.5,0.6102,0.021,0.001],[0.5,0.6217,0.0173,0.0008],[0.5,0.6333,0.0143,0.0007],[0.5,0.6449,0.012,0.0006],[0.5,0.6565,0.0105,0.0006],[0.5,0.6681,0.0096,0.0005],[0.5,0.6796,0.0089,0.0005],[0.5,0.6912,0.0084,0.0005],[0.5,0.7028,0.0078,0.0005],[0.5,0.7144,0.0023,0.0001],[0.5,0.7259,0.0023,0.0001],[0.5,0.7375,0.0023,0.0001],[0.5,0.7491,0.0023,0.0002],[0.5,0.7606,0.0023,0.0002],[0.5,0.7722,0.0023,0.0002],[0.5,0.7837,0.0023,0.0002],[0.5,0.7953,0.0023,0.0002],[0.5,0.8068,0.0023,0.0002],[0.5,0.8184,0.0023,0.0002],[0.5,0.83,0.0023,0.0002],[0.5,0.8415,0.0023,0.0002],[0.5,0.8531,0.0023,0.0002]],"ball":0.0193,"rings":[[0.5,0.1245,0.296,-0.0077],[0.5,0.3036,0.244,0.0003],[0.5,0.475,0.1268,0.0034],[0.5,0.6354,0.0431,0.0022]],"dish":[0.5,0.8531],"glow":[0.5,0.4098,0.624]}/*:GEO*/;
    const lamp = lamps(6), glow = lamps(4), DIM = .13, balls = marbles(FUN.path, FUN.ball, 104, 19, [.17, .38]);
    const key = () => tall ? 'p' : 'w', geo = () => GEO[key()], ratio = () => geo().size[1] / geo().size[0];
    const funnel = v => { const [a, b, c, d] = geo().fun, h = v.w * ratio(); return { x: v.x + a * v.w, y: v.y + b * h, w: c * v.w, h: d * h }; };
    /* العتمة الدافية ورا القمع لما نقرّب. الضو بينرسم مرة وحدة عالصغير، وبعدها بس بينحط مكانه */
    let ember;
    function warm(f, a) {
      if (!ember) { ember = document.createElement('canvas'); ember.width = ember.height = 256; const e = ember.getContext('2d'), c = e.createRadialGradient(128, 128, 0, 128, 128, 128); for (let k = 0; k <= 8; k++) { const t = 1 - soft(0, 1, k / 8); c.addColorStop(k / 8, `rgb(${94 * t},${40 * t},${12 * t})`); } e.fillStyle = c; e.fillRect(0, 0, 256, 256); }
      const R = FUN.glow[2] * f.w; g.globalAlpha = a; if (a < 1) { g.fillStyle = BG; g.fillRect(0, 0, W, H); }
      g.globalCompositeOperation = 'lighter'; g.drawImage(ember, f.x + FUN.glow[0] * f.w - R, f.y + FUN.glow[1] * f.h - R, 2 * R, 2 * R); g.globalCompositeOperation = 'source-over';
    }
    return {
      load() { const k = key(); [4, 'amb', 0, 1, 2, 3, 5].forEach(n => pic(k + '-' + n)); ['f-body', 'f-front', 'f-dark', 'dots', ...landed ? ['f-1', 'f-2', 'f-3', 'f-4'] : []].forEach(pic); },
      view(i) {                                                    // وين العمارة عالشاشة، و q: قديش إحنا جوا القمع
        const G = geo(), R = ratio(), { room, ring } = STOPS[i], mid = (tall ? W : line) / 2;
        if (tall && i >= END) {                                    // آخر محطة: الصورة وتحتها الكلام قطعة وحدة، بنص المساحة اللي باينة فعلا. foot: وين ببلّش الكلام
          const say = panels[END].offsetHeight + 44, room = Math.min(H, innerHeight) - 154, w = Math.min(W * 1.09, (room - say) * 1.07 / R), deep = w * R / 1.07, y = 64 + Math.max(0, room - say - deep) * .42;
          return { x: mid - w / 2, y: y + deep / 2 - w * R / 2, w, q: 0, foot: y + deep + 44 };
        }
        if (all(i)) {
          const top = tall ? panels[0].offsetTop + panels[0].offsetHeight + 4 : 70, low = tall ? safe - 78 : H - 24;
          const w = Math.min(2 * mid * (tall ? 1.09 : 1.03), (low - top) * (tall ? 1.07 : 1.09) / R); return { x: mid - w / 2, y: (top + low) / 2 - w * R / 2, w, q: 0 };
        }
        const [a, b, c, d] = G.rooms[room], tallest = (tall ? safe - 162 - words : H - 150) / R * (c - a) / (d - b), full = Math.min(tall ? W * 1.1 : line * .94, tallest), w = full / (c - a), h = w * R, deep = (d - b) * h, cy = tall ? 66 + deep / 2 + clamp((safe - 162 - words - deep) * .4, 0, 84) : H / 2 + 22, floor = cy + deep / 2;
        if (ring === undefined) return { x: mid - (a + c) / 2 * w, y: cy - (b + d) / 2 * h, w, q: 0, floor };
        const o = FUN.rings[ring], deepFloor = floor + drop, fw = tall ? Math.min(W * [1.46, 1.62, 1.95, 2.15][ring], safe * .9) : Math.min(line * 1.02, H * 1.18) * [1, 1.12, 1.3, 1.4][ring], at = tall ? deepFloor * [.36, .48, .52, .46][ring] + 26 : H * [.34, .42, .46, .42][ring], z = fw / G.fun[2]; return { x: mid - o[0] * fw - G.fun[0] * z, y: at - o[1] * G.fun[3] * z * R - G.fun[1] * z * R, w: z, q: 1, floor };
      },
      state(i, first) {
        const { room, ring } = STOPS[i]; for (const r in cast) { if (room === +r || room === r - 1) cast[r].load(key()); cast[r].on(room === +r || (+r === 4 && all(i))); } for (let k = 0; k < 4; k++) glow.set(k, k === ring ? 1 : 0, k === ring ? 420 : 0);
        if (room !== undefined) { for (let k = 0; k < 6; k++) lamp.set(k, k === room ? 1 : DIM, k === room ? 240 : 0); return; }
        if (!landed) return lamp.set(4, 1);                        // أول إشي بس غرفة الكاميرا شاعلة: "مصوّر"
        [4, 3, 5, 2, 1, 0].forEach((k, n) => lamp.set(k, 1, first ? 700 + n * 190 : 0));      // وبعدها الباقي، وآخر وحدة القمع، لأنها أول غرفة بندخلها
      },
      draw(v, now) {
        const k = key(), G = geo(), h = v.w * ratio(), a = lamp.read(now), b = glow.read(now), on = lamp.v(0), f = funnel(v), veil = soft(0, .85, v.q); let act = false; const near = f.x < W && f.x + f.w > 0 && f.y < H && f.y + f.h > 0;
        if (veil < 1) {
          put(k + '-amb', v.x, v.y, v.w, h);
          for (let i = 0; i < 6; i++) { const [l, t, r, u] = G.crops[i]; put(k + '-' + i, v.x + l * v.w, v.y + t * h, (r - l) * v.w, (u - t) * h, lamp.v(i)); const me = G.film[i]; if (me && cast[i].draw(v.x + me[0] * v.w, v.y + me[1] * h, me[2] * v.w, me[3] * h, lamp.v(i))) act = true; }
        }
        if (veil > 0) warm(f, veil);
        if (near) {
          g.imageSmoothingQuality = f.w < 560 ? 'medium' : 'low';      // القمع صورته كبيرة، فلما يكون صغير لازم تصغير نظيف
          put('f-body', f.x, f.y, f.w, f.h);
          g.globalCompositeOperation = 'lighter'; for (let n = 0; n < 4; n++) put('f-' + (n + 1), f.x, f.y, f.w, f.h, glow.v(n)); g.globalCompositeOperation = 'source-over';
          balls(now, f.x, f.y, f.w, f.h, clamp(on * 1.15)); put('f-front', f.x, f.y, f.w, f.h); put('f-dark', f.x, f.y, f.w, f.h, .9 * (1 - on)); g.imageSmoothingQuality = 'low';
        }
        const live = near && on > .3;
        return a || b || live || act;
      },
      doors(v) { const h = v.w * ratio(); return geo().rooms.map(([a, b, c, d]) => ({ x: v.x + a * v.w, y: v.y + b * h, w: (c - a) * v.w, h: (d - b) * h })); },
    };
  })();

  /* الكاميرا: بين أي محطتين بتقرّب على نقطة وحدة ثابتة، وإذا المسافة جنب بعض بترجع خطوة لورا وبتكمل */
  function lens(now) {
    const p = calm.matches ? 1 : clamp((now - move.at) / move.ms), e = p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2, a = move.from, b = move.to, w = a.w * (b.w / a.w) ** e;
    const f = Math.abs(b.w - a.w) > b.w * .02 ? (w - a.w) / (b.w - a.w) : e, far = clamp(Math.hypot(b.x - a.x, b.y - a.y) / b.w * 1.6), dip = Math.abs(b.w - a.w) > b.w * .1 ? 1 : 1 - .1 * far * Math.sin(Math.PI * e), fx = (tall ? W : line) / 2, fy = H * (tall ? .3 : .5);
    cam = { x: fx - (fx - mix(a.x, b.x, f)) * dip, y: fy - (fy - mix(a.y, b.y, f)) * dip, w: w * dip, q: mix(a.q, b.q, e) };
    return p < 1;
  }
  const covered = () => gap.offsetHeight && scrollY < gap.offsetHeight - 2, seen = () => !document.hidden && sec.getBoundingClientRect().bottom > 0 && sec.getBoundingClientRect().top < innerHeight;
  function frame(now) {
    raf = 0; if (!W || !lit) return; const moving = lens(now);
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.globalAlpha = 1; g.fillStyle = BG; g.fillRect(0, 0, W, H);
    const alive = scene.draw(cam, now); if ((moving || alive) && seen() && !(covered() && !moving)) wake();
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }

  /* الأسماء اللي فوق المشهد لما يكون كله باين */
  const label = k => T[k][currentLang];
  function signs() {
    const s = scene.doors(scene.view(active >= END ? END : 0));
    [...doors.children].forEach((b, k) => { const q = s[k]; b.style.cssText = `left:${root.dir === 'rtl' ? q.x : W - q.x - q.w}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--fs:${clamp((q.w - 14) / 7.6, 10.5, 15.5)}px`; b.firstChild.textContent = label(ROOMS[k] + '-short'); });
    $$('button', plan).forEach((b, k) => b.setAttribute('aria-label', label(k < 6 ? ROOMS[k] + '-title' : RINGS[k - 6] + '-title')));
  }
  function go(i, quiet) {
    const first = landed && !sec.dataset.played; if (first) sec.dataset.played = 1; active = i;
    sec.classList.toggle('all', all(i)); sec.classList.toggle('last', i >= END); sec.classList.toggle('deep', inside(i));
    panels.forEach((p, k) => { p.classList.toggle('on', k === i); $$('a,button', p).forEach(a => k === i ? a.removeAttribute('tabindex') : a.setAttribute('tabindex', '-1')); });
    $$('button', plan).forEach((b, k) => { const s = STOPS[i], on = k < 6 ? s.room === k : s.ring === k - 6; b.classList.toggle('on', on); b.tabIndex = !all(i) && (k > 5) === inside(i) ? 0 : -1; }); $$('button', doors).forEach(b => { b.tabIndex = all(i) ? 0 : -1; });
    const to = scene.view(i); if (to.foot) sec.style.setProperty('--foot', Math.round(to.foot) + 'px'); move = { from: quiet || !cam ? to : cam, to, at: performance.now(), ms: quiet ? 1 : cam && Math.abs(cam.q - to.q) > .5 ? 1500 : 1150 }; if (all(i)) signs();
    scene.state(i, first); wake();
  }

  /* السكرول: كل محطة إلها حصتها من المسافة. وعالكمبيوتر حركة وحدة = محطة، زي الدرج */
  const TOP = () => sec.getBoundingClientRect().top, span = () => sec.offsetHeight - pin.offsetHeight;
  const pinned = () => !covered() && TOP() <= 1 && sec.getBoundingClientRect().bottom >= innerHeight - 1;
  let run = {};
  /* المشهد ثابت بمكانه، فالمسافة بتنقطع فورا والكاميرا هي اللي بتتحرّك */
  function to(i) { i = clamp(i, 0, END); const still = pinned(); scrollTo({ top: scrollY + TOP() + (i ? (i + (i === END ? .8 : .5)) / STOPS.length : 0) * span(), behavior: still ? 'instant' : 'smooth' }); if (still) track(); }
  function track() {
    if (!landed && !covered() && TOP() <= 1) { landed = true; sec.classList.add('landed'); if (lit) scene.load(); go(active); }
    const i = run.folded || run.entering ? 0 : Math.min(END, Math.floor(clamp(-TOP() / span()) * STOPS.length)); if (i !== active) go(i); else if (!raf && seen()) wake();
  }
  addEventListener('resize', () => { if (tall && active >= END) go(active); });      // شريط المتصفح طلع أو نزل
  addEventListener('scroll', track, { passive: true }); document.addEventListener('visibilitychange', wake);
  run = steps(sec, { on: () => true, pinned, total: STOPS.length, at: () => active, to, first: () => go(0, true), gap: 520 });
  /* تخطّي: بننط لآخر المشهد من غير ما يبين، والكاميرا بترجع عالعمارة كلها والصفحة بتكمّل */
  skip.onclick = () => { trip = performance.now() + 1600;           // trip: الهيرو ما بيتدخل لحد ما نوصل
    scrollTo({ top: scrollY + TOP() + span(), behavior: 'instant' }); track(); requestAnimationFrame(() => requestAnimationFrame(() => scrollTo({ top: scrollY + $('#projects').getBoundingClientRect().top, behavior: 'smooth' }))); };

  function size() {
    const b = pin.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, root.classList.contains('lite') ? 1 : 2, Math.sqrt(4.6e6 / Math.max(1, b.width * b.height))); W = b.width; H = b.height; safe = Math.min(H, $('.svc-svh', sec).offsetHeight);
    tall = W / H < 1.05; sec.classList.toggle('tall', tall); sec.classList.toggle('wide', !tall);
    const c = $('.svc-copy', sec).getBoundingClientRect(); line = tall ? W : (root.dir === 'rtl' ? c.left - b.left : b.right - c.right) - 26;
    words = Math.max(...panels.slice(1, -1).map(p => p.offsetHeight)); drop = tall ? clamp(words - Math.max(...panels.filter((_, i) => inside(i)).map(p => p.offsetHeight)), 0, 96) : 0; sec.style.setProperty('--drop', drop + 'px'); if (tall) sec.style.setProperty('--floor', Math.round(Math.max(...STOPS.slice(1, -1).map((_, i) => scene.view(i + 1).floor))) + 'px');
    const w = Math.round(W * d), h = Math.round(H * d); if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; }
    if (lit) scene.load(); go(active, true); if (lit) frame(performance.now());
  }
  const btn = i => { const b = document.createElement('button'); b.type = 'button'; b.append(document.createElement('span')); b.onclick = () => to(i); return b; }, group = (...b) => { const d = document.createElement('div'); d.append(...b); return d; };
  doors.append(...ROOMS.map((_, k) => btn(stop('room', k)))); plan.append(group(...ROOMS.map((_, k) => btn(stop('room', k)))), group(...RINGS.map((_, k) => btn(stop('ring', k))))); sec.style.setProperty('--n', STOPS.length);
  function build() {
    active = 0; cam = null; delete sec.dataset.played; landed = false; size(); track();
  }
  new ResizeObserver(() => size()).observe(pin); document.fonts && document.fonts.ready.then(() => size());
  refreshSvc = () => { size(); signs(); };
  /* الصور بتنزل بعد ما الهيرو يخلص تنزيل، أو أول ما الزائر يبلّش ينزل */
  const load = () => { if (lit) return; lit = true; scene.load(); wake(); };
  addEventListener('scroll', load, { once: true, passive: true }); document.readyState === 'complete' ? setTimeout(load, 600) : addEventListener('load', () => setTimeout(load, 600));
  build();
})();
