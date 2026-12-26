/* ════════════════════════════════════════════════════════════════
   الزجاج
   الضوء بينكسر عند حافة الزجاج وبضل مستقيم بالنص. هون بنحسب الانكسار
   بقانون سنيل على حافة محدبة، وبنطبقه بطريقتين:

   1) GlassCSS  → أي عنصر عليه class="glass". على Chrome / Edge / Android
      بنولّد خريطة إزاحة SVG على قياس العنصر فبينكسر أي إشي وراه.
      على Safari / Firefox (ما بيدعموها) بيضل blur مع لمعة الحافة.
   2) GlassHero → فيديو الهيرو بينرسم WebGL، فالانكسار شغال على كل
      المتصفحات بما فيها الآيفون، والعدسة بتندمج مع الأزرار لما تقرب.

   للتعديل السريع: IOR (قوة الانكسار)، و data-bezel / data-depth على العنصر.
   ════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const root = document.documentElement;
  const IOR = 1.5;
  const UA = navigator.userAgent;
  const refractsInCSS = /Chrome\//.test(UA) && CSS.supports('backdrop-filter', 'blur(1px)');
  if (refractsInCSS) root.classList.add('can-refract');

  /* انزياح الشعاع عند مسافة t من الحافة (0 = الحافة، 1 = نهاية الانحناء) */
  function bend(t, bezel, depth) {
    if (t >= 1) return 0;
    const u = 1 - Math.max(t, 0.015);
    const u4 = u * u * u * u;
    const h = Math.pow(1 - u4, 0.25);
    const slope = (u * u * u) / Math.pow(1 - u4, 0.75) * (depth / bezel);
    const nz = 1 / Math.hypot(slope, 1), nx = slope * nz, e = 1 / IOR;
    const k = e * nz - Math.sqrt(1 - e * e * (1 - nz * nz));
    return (k * nx) / (e - k * nz) * (h * depth + depth * 0.6);   // سالب: باتجاه المركز
  }

  /* ───────────── 1) زجاج الواجهة ───────────── */
  const GlassCSS = (function () {
    const NS = 'http://www.w3.org/2000/svg', cache = new Map();
    let defs, seq = 0;

    function map(w, h, r, bezel, depth) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
      const lut = new Float32Array(256); let max = 0.001;
      for (let i = 0; i < 256; i++) { lut[i] = bend(i / 255, bezel, depth); max = Math.max(max, Math.abs(lut[i])); }
      const hw = w / 2, hh = h / 2;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const px = i + .5 - hw, py = j + .5 - hh, sx = Math.sign(px) || 1, sy = Math.sign(py) || 1;
        const qx = Math.abs(px) - hw + r, qy = Math.abs(py) - hh + r;
        let dist, gx, gy;
        if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); dist = r - l; gx = sx * qx / l; gy = sy * qy / l; }
        else if (qx > qy) { dist = r - qx; gx = sx; gy = 0; } else { dist = r - qy; gx = 0; gy = sy; }
        const v = dist <= 0 ? lut[0] : dist >= bezel ? 0 : lut[(dist / bezel * 255) | 0];
        const k = (j * w + i) * 4;
        d[k] = 128 + gx * v / max * 127; d[k + 1] = 128 + gy * v / max * 127; d[k + 2] = 128; d[k + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      return { url: c.toDataURL(), max };
    }

    const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };

    function filterFor(w, h, r, bezel, depth, frost) {
      const key = [w, h, r, bezel, depth, frost].join('_');
      if (cache.has(key)) return cache.get(key);
      if (!defs) {
        const svg = el('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;width:0;height:0;pointer-events:none' });
        defs = el('defs', {}, svg); document.body.appendChild(svg);
      }
      const m = map(w, h, r, bezel, depth), id = 'lg' + (++seq);
      const f = el('filter', { id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' }, defs);
      el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: frost, result: 'soft' }, f);
      el('feImage', { href: m.url, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'map' }, f);
      /* كل لون بينكسر بقدر مختلف شوي: هاد هو الطيف الخفيف على الحافة */
      [['1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', .92, 'r'], ['0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 1, 'g'], ['0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 1.08, 'b']].forEach(([mx, s, n]) => {
        el('feDisplacementMap', { in: 'soft', in2: 'map', scale: (m.max * 2 * s).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + n }, f);
        el('feColorMatrix', { in: 'd' + n, type: 'matrix', values: mx, result: n }, f);
      });
      el('feBlend', { in: 'r', in2: 'g', mode: 'screen', result: 'rg' }, f);
      el('feBlend', { in: 'rg', in2: 'b', mode: 'screen', result: 'rgb' }, f);
      el('feColorMatrix', { in: 'rgb', type: 'saturate', values: 1.35 }, f);
      const val = `url(#${id})`; cache.set(key, val); return val;
    }

    function fit(node) {
      const w = Math.round(node.offsetWidth), h = Math.round(node.offsetHeight);
      if (!w || !h) return;
      const r = Math.min(parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0, w / 2, h / 2);
      const bezel = Math.min(+(node.dataset.bezel || 16), Math.min(w, h) / 2);
      const val = filterFor(w, h, Math.round(r), bezel, +(node.dataset.depth || 26), +(node.dataset.frost || 2.2));
      node.style.setProperty('--refract', val);
    }

    const ro = refractsInCSS && 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => fit(e.target))) : null;
    return { add(node) { if (ro) ro.observe(node); }, scan(scope) { (scope || document).querySelectorAll('.glass').forEach(n => this.add(n)); } };
  })();

  /* اتجاه الضوء بيلحق الماوس، وعالموبايل بيلحق السكرول */
  const light = { x: -.6, y: -.8 };
  function setLight(x, y) {
    const l = Math.hypot(x, y) || 1; light.x = x / l; light.y = y / l;
    root.style.setProperty('--la', (Math.atan2(light.x, -light.y) * 180 / Math.PI + 180).toFixed(1) + 'deg');
  }
  setLight(-.6, -.8);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') setLight(e.clientX / innerWidth - .5, e.clientY / innerHeight - .9); }, { passive: true });
  if (matchMedia('(hover: none)').matches) addEventListener('scroll', () => { const a = scrollY / 420; setLight(Math.sin(a) * .8 - .2, -.8); }, { passive: true });

  /* ───────────── فلتر زجاج سميك ─────────────
     بيرسم قطعة زجاج ملونة قدام جزء من الصورة: كل بكسل بينحسب وين بيوصل شعاعه بعد الانكسار،
     والأحمر والأزرق بينكسروا بقدر مختلف، واللون بيغمق عند الحواف لأن الضو بيمشي جوا الزجاج مسافة أطول. */
  function GlassSlab(canvas, photo, tint) {
    const w = canvas.width = 260, h = canvas.height = 390, r = 42, bezel = 54, depth = 92;
    const x = canvas.getContext('2d', { willReadFrequently: true }), nw = photo.naturalWidth, nh = photo.naturalHeight;
    const cw = nw * .58, ch = cw * h / w; x.drawImage(photo, nw * .38, nh * .17, cw, ch, 0, 0, w, h);
    const hex = tint ? [1, 3, 5].map(i => parseInt(tint.slice(i, i + 2), 16) / 255) : null;
    let src;
    try { src = x.getImageData(0, 0, w, h).data; } catch (e) {          // ملف محلي: المتصفح بيمنع قراءة البكسلات
      if (hex) { x.globalCompositeOperation = 'color'; x.globalAlpha = .7; x.fillStyle = tint; x.fillRect(0, 0, w, h); } return;
    }
    const out = x.createImageData(w, h), o = out.data, lut = new Float32Array(257);
    for (let i = 0; i < 257; i++) lut[i] = bend(i / 256, bezel, depth);
    const Y = (a, b, c) => .299 * a + .587 * b + .114 * c, lt = hex && Y(...hex), top = hex && Math.max(...hex), glass = hex && hex.map(v => .25 + .75 * v / top);
    const at = (px, py, k) => {                                          // قراءة ناعمة بين البكسلات
      px = Math.max(0, Math.min(w - 1.01, px)); py = Math.max(0, Math.min(h - 1.01, py));
      const ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, p = (iy * w + ix) * 4 + k;
      return ((src[p] * (1 - fx) + src[p + 4] * fx) * (1 - fy) + (src[p + w * 4] * (1 - fx) + src[p + w * 4 + 4] * fx) * fy) / 255;
    };
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = i + .5 - w / 2, py = j + .5 - h / 2, sx = Math.sign(px), sy = Math.sign(py), qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r;
      let d, gx, gy;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); d = r - l; gx = sx * qx / l; gy = sy * qy / l; }
      else if (qx > qy) { d = r - qx; gx = sx; gy = 0; } else { d = r - qy; gx = 0; gy = sy; }
      const t = Math.max(0, Math.min(1, d / bezel)), v = lut[(t * 256) | 0], u = 1 - t, li = -(gx * .55 + gy * .835);
      const c = [at(i + gx * v * .9, j + gy * v * .9, 0), at(i + gx * v, j + gy * v, 1), at(i + gx * v * 1.1, j + gy * v * 1.1, 2)];
      if (hex) {
        const l = Y(...c), thick = .4 + 1.3 * u * u;
        for (let k = 0; k < 3; k++) c[k] = (c[k] * .3 + Math.max(0, Math.min(1, hex[k] + l - lt)) * .7) * Math.pow(glass[k], thick) * 1.12 + glass[k] * .03;
      }
      const rim = Math.max(0, 1 - Math.abs(d - 2.4) / 2.4), band = Math.max(0, 1 - Math.abs((i * .82 + j * .57) - 120) / 46), band2 = Math.max(0, 1 - Math.abs((i * .82 + j * .57) - 186) / 12);
      const add = rim * (.2 + .8 * Math.pow(Math.max(li, 0), 2) + .55 * Math.pow(Math.max(-li, 0), 3)) + Math.pow(u, 1.6) * (.34 * Math.max(li, 0) + .16 * Math.max(-li, 0)) + Math.max(0, 1 - Math.abs(d - bezel * .52) / 2.2) * .16 * Math.abs(li) + (band * band * .1 + band2 * .07) * (1 - u * u);
      const p = (j * w + i) * 4; for (let k = 0; k < 3; k++) o[p + k] = (c[k] * (1 - .25 * Math.pow(u, 5)) + add) * 255;
      o[p + 3] = Math.max(0, Math.min(1, d + .5)) * 255;
    }
    x.putImageData(out, 0, 0);
  }

  /* ───────────── 2) زجاج الهيرو ───────────── */
  const VERT = `#version 300 es
  in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;

  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 R, VS, LD; uniform float D, WIPE, WDIR, LAB, SM;
  uniform sampler2D V, X;
  uniform vec4 S[8]; uniform float SR[8]; uniform int N;
  uniform vec3 L;
  out vec4 o;

  vec2 cover(vec2 p){ float s = max(R.x/VS.x, R.y/VS.y); vec2 z = VS*s; return (p-(R-z)*.5)/z; }

  /* المشهد: الفيديو زي ما هو + طبقة التعتيم نفسها اللي كانت بالموقع القديم + الاسم */
  vec3 scene(vec2 p, float lod){
    vec3 c = textureLod(V, cover(p), lod).rgb;
    float up = 1.-p.y/R.y; vec3 base = vec3(30.,30.,34.)/255.;
    if(SM < .5){ c *= .74*(1.-mix(.55, .14, clamp((1.-p.x/R.x)/.7, 0., 1.))); c = mix(base, c, clamp(up/.28, 0., 1.)); }
    else { float a = up < .26 ? mix(1., .9, up/.26) : up < .52 ? mix(.9, .45, (up-.26)/.26) : mix(.45, 0., clamp((up-.52)/.22, 0., 1.)); c = mix(c*.86, base, a)*(1.-.55*clamp(1.-(1.-up)/.22, 0., 1.)); }
    float a = textureLod(X, p/R, lod*.9).r * smoothstep(-60.*D, 60.*D, (p.x-WIPE)*WDIR);
    return mix(c, vec3(1.,.985,.955), a);
  }
  /* وقت الانتقال للرف، النص والأزرار بيصيروا جزء من الصورة */
  vec4 ink(vec3 c, vec2 p){ return vec4(mix(c, vec3(1.,.985,.955), LAB*texture(X, p/R).g), 1.); }
  vec3 frosted(vec2 p){
    float k = 5.*D;
    return (scene(p,2.6)*2. + scene(p+vec2(k,k*.4),2.6) + scene(p+vec2(-k*.4,k),2.6) + scene(p+vec2(-k,-k*.4),2.6) + scene(p+vec2(k*.4,-k),2.6))/6.;
  }

  float box(vec2 p, vec4 s, float r){ vec2 q = abs(p-s.xy)-s.zw+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
  float pills(vec2 p){ float d = 1e5; for(int i=0;i<N;i++) d = min(d, box(p,S[i],SR[i])); return d; }
  float drop(vec2 p){ return length(p-L.xy)-L.z; }
  float K(){ return 34.*D; }
  /* دمج سائل: العدسة بتلزق بالزر لما تقرب منه */
  float field(vec2 p){ float a = pills(p), b = drop(p), k = K(), h = max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }

  void main(){
    vec2 p = vec2(gl_FragCoord.x, R.y-gl_FragCoord.y);
    float d = field(p);
    vec3 outer = scene(p, 0.);
    if(d > -1.) outer *= 1. - .34*exp(-max(field(p-vec2(0.,7.*D)),0.)/(15.*D));
    if(d > 1.){ o = ink(outer, p); return; }

    float e = 1.*D;
    vec2 g = vec2(field(p+vec2(e,0.))-field(p-vec2(e,0.)), field(p+vec2(0.,e))-field(p-vec2(0.,e)));
    g /= max(length(g), 1e-4);

    float w = clamp(.5+.5*(pills(p)-drop(p))/K(), 0., 1.);        // 1 = جوا العدسة، 0 = جوا الزر
    float bezel = mix(15.*D, L.z*.46, w), depth = mix(24.*D, L.z*.62, w);
    float t = clamp(-d/bezel, .015, 1.), u = 1.-t, u4 = u*u*u*u;
    float h = pow(1.-u4, .25), slope = u*u*u/pow(max(1.-u4,1e-4), .75)*depth/bezel;
    vec3 n = normalize(vec3(g*slope, 1.)), r = refract(vec3(0.,0.,-1.), n, 1./${IOR.toFixed(2)});
    vec2 off = r.xy/max(-r.z,.2)*(h*depth+depth*.6);
    vec2 q = mix(p, L.xy+(p-L.xy)*.66, w*h);                      // العدسة بتكبّر

    vec3 clear = vec3(scene(q+off*.94,1.).r, scene(q+off,1.).g, scene(q+off*1.06,1.).b);
    vec3 frost = frosted(p+off);
    float lum = dot(frost, vec3(.299,.587,.114));
    frost = mix(vec3(lum), frost, 1.35)*mix(.78,.5,smoothstep(.35,.9,lum))+.045;
    vec3 c = mix(frost, clear*1.06+.015, smoothstep(.35,.75,w));

    float li = dot(g, normalize(LD));
    float rim = smoothstep(2.3*D, .3*D, abs(d+1.4*D));
    c += rim*(.14 + .85*pow(max(li,0.),3.) + .5*pow(max(-li,0.),4.));
    c += pow(u,5.)*(.05+.13*max(li,0.));
    o = ink(mix(c, outer, smoothstep(-.8*D, .8*D, d)), p);
  }`;

  /* بنكتب نص عنصر من الصفحة على canvas: سطر سطر، بنفس خطه ومكانه */
  function pen(x, el) { const cs = getComputedStyle(el); x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.direction = cs.direction; if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; return cs; }
  function write(x, el, base) {
    const rtl = pen(x, el).direction === 'rtl', node = el.firstChild, lines = []; if (!node || node.nodeType !== 3) return;
    const rg = document.createRange(), re = /\S+/g; let m;
    while ((m = re.exec(node.data))) { rg.setStart(node, m.index); rg.setEnd(node, m.index + m[0].length); const r = rg.getBoundingClientRect(), l = lines[lines.length - 1]; if (!r.width) continue;
      if (l && Math.abs(l.top - r.top) < 4) { l.text += ' ' + m[0]; l.left = Math.min(l.left, r.left); l.right = Math.max(l.right, r.right); } else lines.push({ text: m[0], top: r.top, left: r.left, right: r.right, h: r.height }); }
    x.textAlign = rtl ? 'right' : 'left';
    lines.forEach(l => { const f = x.measureText(l.text); x.fillText(l.text, (rtl ? l.right : l.left) - base.left, l.top - base.top + (l.h - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent); });
  }

  /* من الهيرو للرف: زي ما بتسكّر تطبيق عالآيفون. الهيرو (P) بيصغر وبيدخل بكبسة الاسم فوق (B)، والشفاف بيبين تحته الرف الحقيقي. T = وين واصلين (0 → 1) */
  const PILL = `#version 300 es
  precision highp float;
  uniform sampler2D P; uniform vec2 R; uniform float T, D; uniform vec4 B;
  out vec4 o;
  vec3 face(vec2 q, float l){ q = clamp(q, vec2(1.), R-1.); return textureLod(P, vec2(q.x/R.x, 1.-q.y/R.y), l).rgb; }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, R.y-gl_FragCoord.y);
    if(T < .0005){ o = vec4(face(p, 0.), 1.); return; }
    float e = T*T*(3.-2.*T), z = pow(e, 1.15); vec2 hs = R*.5*pow(B.zw/(R*.5), vec2(z)), q = (R*.5-hs)/(R*.5-B.zw), c = mix(R*.5, B.xy, q);
    float rd = min(min(hs.x,hs.y), mix(0., 46.*D, smoothstep(0.,.12,T))); vec2 g = abs(p-c)-hs+rd; float d = min(max(g.x,g.y),0.)+length(max(g,0.))-rd;
    float dim = .5*(1.-e), end = 1.-smoothstep(.86, 1., T);
    vec2 g2 = abs(p-c-vec2(0.,16.*D))-hs+rd; float sh = max(min(max(g2.x,g2.y),0.)+length(max(g2,0.))-rd, 0.);
    float back = 1.-(1.-dim)*(1.-.55*exp(-sh/(34.*D))*end);
    float k = max(hs.x/(R.x*.5), hs.y/(R.y*.5));
    vec3 f = face((p-c)/k+R*.5, max(0., log2(1./k)));
    f += smoothstep(2.4*D, .4*D, abs(d+1.2*D))*.35*smoothstep(0.,.1,T);
    float m = smoothstep(.8*D, -.8*D, d)*end;
    o = vec4(f*m, m+back*(1.-m));
  }`;

  function GlassHero(opts) {
    const { hero, video, poster, title } = opts;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    // المتصفح بيمنع قراءة الفيديو كـ texture لما تفتح الملف من جهازك مباشرة
    if (location.protocol === 'file:') return null;
    const cv = document.createElement('canvas'); cv.className = 'hero-gl'; cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram(), px = gl.createProgram();
    const link = (g, frag) => { gl.attachShader(g, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(g, sh(gl.FRAGMENT_SHADER, frag)); gl.bindAttribLocation(g, 0, 'a'); gl.linkProgram(g); if (!gl.getProgramParameter(g, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(g)); };
    try { link(pr, FRAG); link(px, PILL); } catch (err) { console.warn('glass:', err.message); return null; }
    const F = {}; ['P', 'R', 'T', 'D', 'B'].forEach(k => F[k] = gl.getUniformLocation(px, k)); gl.useProgram(px); gl.uniform1i(F.P, 2);
    const brand = document.querySelector('.topbar-name');
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const U = {}; ['R', 'VS', 'LD', 'D', 'WIPE', 'WDIR', 'LAB', 'SM', 'V', 'X', 'S', 'SR', 'N', 'L'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
    const tex = unit => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; };
    tex(0); tex(1); gl.uniform1i(U.V, 0); gl.uniform1i(U.X, 1);
    const sheet = tex(2), fbo = gl.createFramebuffer(); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
   gl.useProgram(pr);
    video.after(cv);

    let W = 0, H = 0, D = 1, src = [16, 9], dead = false, running = false, raf = 0, shapes = [], fresh = false, last = 0;
    const lens = { x: 0, y: 0, r: 0, tx: 0, ty: 0, tr: 0, base: 90, held: 0, ph: -1 };
    let intro = 0;    // 0 مخفي → 1 ظاهر
    let turn = 0, shown = 0;    // الانتقال للرف: وين السكرول، ووين واصل فعليا

    function upload(s, w, h) {
      gl.activeTexture(gl.TEXTURE0);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s); gl.generateMipmap(gl.TEXTURE_2D); src = [w, h]; }
      catch (err) { fail(); }
    }
    function fail() { dead = true; running = false; cv.remove(); root.classList.remove('gl'); }

    /* الاسم بينرسم جوا المشهد عشان العدسة تقدر تكسره، والـ h1 بيضل موجود للقراءة والبحث */
    function drawTitle() {
      const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
      const x = c.getContext('2d'), base = hero.getBoundingClientRect();
      x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.scale(D, D); x.globalCompositeOperation = 'lighter';
      x.fillStyle = '#f00'; pen(x, title); x.textAlign = 'center';
      title.querySelectorAll('span').forEach(s => {
        const r = s.getBoundingClientRect(), m = x.measureText(s.textContent), up = m.fontBoundingBoxAscent, dn = m.fontBoundingBoxDescent;
        x.fillText(s.textContent, r.left - base.left + r.width / 2, r.top - base.top + (r.height - up - dn) / 2 + up);
      });
      // النبذة وكلام الأزرار: سطر سطر، بنفس مكانهم بالصفحة
      x.fillStyle = x.strokeStyle = '#0f0';
      hero.querySelectorAll('.hero-bio,.hero-cta span').forEach(el => {
write(x, el, base);
      });
      hero.querySelectorAll('.hero-cta svg').forEach(v => {
        const r = v.getBoundingClientRect(), k = r.width / v.viewBox.baseVal.width; x.save(); x.translate(r.left - base.left, r.top - base.top); if (getComputedStyle(v).scale.startsWith('-1')) { x.translate(r.width, 0); x.scale(-1, 1); } x.scale(k, k); x.lineWidth = 1.8; x.lineCap = x.lineJoin = 'round';
        v.querySelectorAll('path').forEach(q => { const d = new Path2D(q.getAttribute('d')); v.classList.contains('fill') ? x.fill(d) : x.stroke(d); }); x.restore();
      });
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    }

    function resize() {
      const r = hero.getBoundingClientRect(); W = r.width; H = r.height;
      D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H)));
      cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height);
      gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width, cv.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      lens.base = Math.max(30, Math.min(W * .036, H * .06, 50));
      if (!lens.x) { lens.x = lens.tx = W * .5; lens.y = lens.ty = H * .4; }
      drawTitle(); wake();
    }

    function collect() {
      const b = hero.getBoundingClientRect(), flat = shown < .0005; shapes = [];
      document.querySelectorAll('[data-gl]').forEach(n => {
        const r = n.getBoundingClientRect();
        const on = r.width > 0 && shapes.length < 8 && (flat || hero.contains(n));
        n.classList.toggle('in-gl', on);
        if (on) shapes.push([r.left - b.left + r.width / 2, r.top - b.top + r.height / 2, r.width / 2, r.height / 2, Math.min(parseFloat(getComputedStyle(n).borderTopLeftRadius) || 0, r.height / 2, r.width / 2)]);
      });
    }

    function frame(now) {
      raf = 0; if (dead || !running) return;
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      if (video.readyState >= 2 && video.videoWidth && (fresh || !video.requestVideoFrameCallback)) { fresh = false; upload(video, video.videoWidth, video.videoHeight); if (dead) return; }

      const rtl = getComputedStyle(title).direction === 'rtl', tb = title.getBoundingClientRect(), hb = hero.getBoundingClientRect();
      const left = tb.left - hb.left, mid = tb.top - hb.top + tb.height * .5;
      let wipe = rtl ? -1e4 : 1e4;
      if (intro < 1) {
        if (root.classList.contains('ready')) intro = still.matches ? 1 : Math.min(1, intro + dt / 2.1);
        const k = 1 - Math.pow(1 - intro, 3), a = rtl ? left + tb.width + 120 : left - 120, z = rtl ? left - 140 : left + tb.width + 140;
        wipe = a + (z - a) * k;
        lens.x = lens.tx = wipe; lens.y = lens.ty = mid; lens.tr = lens.base * Math.min(1, intro * 6);
        if (intro >= 1) lens.held = 0;
      } else if (now > lens.held) {
        // ما حدا ماسكها: بتكمّل جولتها من أقرب نقطة إلها
        const box = { left, top: tb.top - hb.top, width: tb.width, height: tb.height }, go = ph => roam(ph, W, H, box, rtl, lens.base);
        if (still.matches) lens.ph = 0; else if (lens.ph < 0) lens.ph = go(0).at(lens.x); else lens.ph = (lens.ph + dt * 2 * Math.PI / ROAM) % (2 * Math.PI);
        const q = go(lens.ph); lens.tx = q.x; lens.ty = q.y; lens.tr = lens.base;
      } else lens.ph = -1;
      const f = 1 - Math.exp(-dt * (now > lens.held ? 2.4 : 6));
      if (intro >= 1) { lens.x += (lens.tx - lens.x) * f; lens.y += (lens.ty - lens.y) * f; }
      lens.r += (lens.tr - lens.r) * (1 - Math.exp(-dt * 8));

      const goal = turn, was = shown; shown += (goal - shown) * (still.matches ? 1 : 1 - Math.exp(-dt * 13)); if (Math.abs(goal - shown) < .0006) shown = goal;
      if ((shown > .0005) !== (was > .0005) || !cv.dataset.ok) { cv.dataset.ok = 1; root.classList.toggle('turning', shown > .0005); }
      collect();
      const live = shown > .0005; root.style.setProperty('--fx', live ? shown.toFixed(4) : 0);
      if (was < .93 && shown >= .93) opts.landed && opts.landed();
      gl.useProgram(pr); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      const S = new Float32Array(32), SR = new Float32Array(8);
      shapes.forEach((s, i) => { for (let j = 0; j < 4; j++) S[i * 4 + j] = s[j] * D; SR[i] = s[4] * D; });
      gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.VS, src[0], src[1]); gl.uniform2f(U.LD, light.x, light.y); gl.uniform1f(U.D, D);
      gl.uniform1f(U.WIPE, wipe * D); gl.uniform1f(U.WDIR, rtl ? 1 : -1); gl.uniform1f(U.LAB, shown > .0005 ? 1 : 0); gl.uniform1f(U.SM, W > 900 ? 0 : 1);
      gl.uniform4fv(U.S, S); gl.uniform1fv(U.SR, SR); gl.uniform1i(U.N, shapes.length);
      gl.uniform3f(U.L, lens.x * D, lens.y * D, lens.r * D);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(gl.TEXTURE_2D, sheet);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, live ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (live) gl.generateMipmap(gl.TEXTURE_2D);
      const n = brand.getBoundingClientRect();
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(px); gl.uniform2f(F.R, cv.width, cv.height); gl.uniform1f(F.T, live ? shown : 0); gl.uniform1f(F.D, D);
      gl.uniform4f(F.B, (n.left - hb.left + n.width / 2) * D, (n.top - hb.top + n.height / 2) * D, n.width / 2 * D, n.height / 2 * D);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      raf = requestAnimationFrame(frame);
    }
    function wake() { if (!dead && running && !raf) raf = requestAnimationFrame(frame); }

    hero.addEventListener('pointermove', e => {
      if (intro < 1 || (e.pointerType !== 'mouse' && !lens.touch)) return;
      if (e.target.closest('a')) return;                     // فوق الكبسات بتضل بحالها
      const b = hero.getBoundingClientRect();
      lens.tx = e.clientX - b.left; lens.ty = e.clientY - b.top; lens.held = performance.now() + 900;
    }, { passive: true });
    hero.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      const b = hero.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (Math.hypot(x - lens.x, y - lens.y) < lens.base * 1.5) lens.touch = true;
    }, { passive: true });
    ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { lens.touch = false; }, { passive: true }));
    // لما الإصبع يكون ماسك العدسة ما بنخلي الصفحة تنزل معه
    hero.addEventListener('touchmove', e => { if (lens.touch) { const t = e.touches[0], b = hero.getBoundingClientRect(); e.preventDefault(); lens.tx = t.clientX - b.left; lens.ty = t.clientY - b.top - lens.base * .5; lens.held = performance.now() + 2600; } }, { passive: false });
    cv.addEventListener('webglcontextlost', fail);

    if (video.requestVideoFrameCallback) { const tick = () => { fresh = true; if (!dead) video.requestVideoFrameCallback(tick); }; video.requestVideoFrameCallback(tick); }
    const im = new Image(); im.onload = () => { if (video.readyState < 2) upload(im, im.naturalWidth, im.naturalHeight); }; im.src = poster;
    new ResizeObserver(resize).observe(hero);
    const redraw = () => { if (!dead) requestAnimationFrame(drawTitle); };
    document.fonts && document.fonts.load(`600 100px ${getComputedStyle(title).fontFamily}`, title.textContent).then(redraw, redraw);

    root.classList.add('gl');
    return {
      run(on) { if (dead) return; running = on; if (on) { last = performance.now(); wake(); } else { document.querySelectorAll('.in-gl').forEach(n => n.classList.remove('in-gl')); } },
      retitle: redraw,
      turn(v) { turn = v; wake(); }, get shown() { return shown; }
    };
  }

  /* مسار الفقاعة لما ما حدا ماسكها: جولة واسعة على شكل ∞، من آخر الاسم لأبعد طرف بالفيديو وبترجع.
     ph = مكانها بالجولة. ROAM = ثواني الجولة الكاملة: كبّر الرقم بتبطّئ */
  const ROAM = 20;
  function roam(ph, W, H, t, rtl, r) {                       // t = مستطيل الاسم بالنسبة للهيرو
    const m = r * 1.7, near = rtl ? Math.min(W - m, t.left + t.width - r * .4) : Math.max(m, t.left + r * .4), far = rtl ? Math.max(m, W * .09) : Math.min(W - m, W * .91);
    const c = Math.cos(ph), k = (1 + c) / 2, tall = Math.min(H * .27, W * .5), wide = W > 820;
    const mid = t.top + t.height * .5, cy = wide ? mid + (H * .47 - mid) * (1 - k) : mid - tall * .55 * (1 - k), ay = wide ? tall + (t.height * .3 - tall) * Math.pow(k, .6) : t.height * .3 + tall * .5 * (1 - k);
    return { x: (near + far) / 2 + (near - far) / 2 * c, y: Math.max(m + 60, cy + ay * Math.sin(2 * ph)), at: x => Math.acos(Math.max(-1, Math.min(1, (x - (near + far) / 2) / ((near - far) / 2)))) };
  }

  /* ───────────── 3) العدسة بين "خلف الكاميرا" والدرج ─────────────
     دائرة قبل/بعد اللي على الصورة بتكبر لحد ما تصير هي الشاشة، والدرج الحقيقي جواها (clip-path).
     هون بنرسم الزجاج بس: الحافة بتكسر صورة القسم اللي طالعين منه، والباقي شفاف. C = الدائرة، E = قديش كبرت */
  const RIM = `#version 300 es
  precision highp float;
  uniform sampler2D P; uniform vec2 R, LD; uniform vec3 C; uniform float T, E, D;
  out vec4 o;
  vec3 face(vec2 q, float l){ q = clamp(q, vec2(1.), R-1.); return textureLod(P, q/R, l).rgb; }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, R.y-gl_FragCoord.y), c = C.xy; float r = C.z, d = length(p-c)-r;
    vec4 dim = vec4(0., 0., 0., 1.-(1.-.45*E)*(1.-.4*exp(-max(length(p-c-vec2(0.,8.*D))-r,0.)/(20.*D))*smoothstep(0.,.05,T)));
    if(d > 1.){ o = dim; return; }
    vec2 g = (p-c)/max(length(p-c), 1e-3);
    float bz = min(r*.46, 30.*D+r*.13), dp = bz*1.45, t = clamp(-d/bz, .012, 1.), u = 1.-t, u4 = u*u*u*u;
    float h = pow(1.-u4, .25), sl = u*u*u/pow(max(1.-u4,1e-4), .75)*dp/bz;
    vec3 n = normalize(vec3(g*sl, 1.)), v = refract(vec3(0.,0.,-1.), n, 1./1.5);
    vec2 off = v.xy/max(-v.z,.2)*(h*dp+dp*.6), q = c+(p-c)*mix(1., .66, h), ca = g*3.*D*u;
    vec3 a = vec3(face(q+off+ca,.8).r, face(q+off,.8).g, face(q+off-ca,.8).b)*1.08+.015;
    float solid = mix(1., 1.-smoothstep(.18, .8, t), smoothstep(.02, .2, T));
    float li = dot(g, LD), rim = smoothstep(2.6*D, .3*D, abs(d+1.6*D));
    vec3 s = vec3(rim*(.18+.85*pow(max(li,0.),3.)+.55*pow(max(-li,0.),4.)) + pow(u,5.)*(.06+.16*max(li,0.)));
    o = mix(vec4(a*solid+s, max(solid, clamp(dot(s, vec3(.333)),0.,1.))), dim, smoothstep(-.8*D, .8*D, d));
  }`;

  function GlassPass({ from, into, knob, paint, tick }) {
    const still = matchMedia('(prefers-reduced-motion: reduce)'), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
    const cv = document.createElement('canvas'); cv.className = 'pass-gl'; cv.setAttribute('aria-hidden', 'true'); into.after(cv);
    let gl = null, U, dead = false, raf = 0, last = 0, goal = 0, shown = 0, hold = null, D = 1, W = 0, H = 0, ring = [0, 0, 0];

    function start() {                                          // الـ WebGL بيبلّش أول مرة الزائر يوصل هون، مش قبل
      if (gl || dead) return;
      try {
        gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) throw new Error('no webgl2');
        const pr = gl.createProgram();
        [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, RIM]].forEach(([t, c]) => { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); });
        gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        U = {}; ['R', 'LD', 'C', 'T', 'E', 'D'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        cv.addEventListener('webglcontextlost', fail);
      } catch (err) { console.warn('glass:', err.message); fail(); }
    }
    function fail() { dead = true; gl = null; cv.remove(); }

    function grab() {                                           // صورة عن الشاشة قبل ما العدسة تتحرك
      W = innerWidth; H = cv.offsetHeight || innerHeight; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H)));
      const k = knob.getBoundingClientRect(), r = k.width / 2, x = k.left + r, y = k.top + r;
      const on = x > r && x < W - r && y > r * .6 && y < innerHeight - r * .6; hold = on ? [x, y, r, 1] : [W / 2, innerHeight * .62, 40, 0];
      if (!gl) return; cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height);
      const c = document.createElement('canvas'), q = Math.min(D, 1.5); c.width = Math.round(W * q); c.height = Math.round(H * q); const g = c.getContext('2d'); g.scale(q, q);
      try { paint(g, W, H, write); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); } catch (err) { fail(); }
    }

    function frame(now) {
      raf = 0; const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      shown += (goal - shown) * (still.matches ? 1 : 1 - Math.exp(-dt * 13)); if (Math.abs(goal - shown) < .0006) shown = goal;
      const live = shown > .0005 && shown < 1;
      if (live && !hold) { start(); grab(); } else if (!live) hold = null;
      root.classList.toggle('passing', live); into.classList.toggle('waiting', shown <= .0005); into.style.setProperty('--fx', live ? shown.toFixed(4) : 1);
      if (live) {
        const T = shown, e = T * T * (3 - 2 * T), k = sm(0, .75, T), dy = into.getBoundingClientRect().top, [x, y, r0, on] = hold;
        ring = [mix(x, W / 2, k), mix(y, H / 2, k) + dy, r0 * Math.pow((Math.hypot(W, H) / 2 + 90) / r0, Math.pow(e, .8)) * (on || sm(0, .08, T))];
        into.style.clipPath = `circle(${ring[2].toFixed(1)}px at ${ring[0].toFixed(1)}px ${(ring[1] - dy).toFixed(1)}px)`;
        if (gl) {
          gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.LD, light.x, light.y); gl.uniform3f(U.C, ring[0] * D, ring[1] * D, ring[2] * D); gl.uniform1f(U.T, T); gl.uniform1f(U.E, e); gl.uniform1f(U.D, D);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        }
      } else into.style.clipPath = shown >= 1 ? '' : 'circle(0)';
      tick && tick(shown);
      if (shown !== goal) raf = requestAnimationFrame(frame);
    }
    addEventListener('resize', () => { hold = null; if (shown > 0 && shown < 1) wake(); });
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    wake();
    // gone: الزائر صار بعيد (نط لقسم ثاني)، فما في داعي نكمّل الحركة
    return { turn(v, gone) { if (gone && shown !== v) shown = v; else if (v === goal && (v <= 0 || v >= 1)) return; goal = v; wake(); }, get shown() { return shown; }, covers: (x, y) => shown >= 1 || (shown > .0005 && Math.hypot(x - ring[0], y - ring[1]) < ring[2]) };
  }

  window.Glass = { css: GlassCSS, hero: GlassHero, pass: GlassPass, slab: GlassSlab, roam, ROAM, refractsInCSS };
})();
