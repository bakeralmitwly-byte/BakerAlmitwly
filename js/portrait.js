/* صورة بكر بآخر الصفحة: صورة وحدة بس إلها عمق (Images/baker-depth.webp، الأفتح أقرب).
   لما توصلها بيطلع من تحت والكاميرا بتقرّب عليك، والفوكس بينتقل من عدسة الكاميرا لوجهه.
   بعدها الكاميرا بتتحرك بإيده حركة خفيفة، وبتلحق الماوس، والضو بيمشي على العدسة.
   وجهه وجسمه على عمق واحد، فما بينشدّوا ولا بيتغيروا. بدون WebGL بتضل الصورة العادية وبتطلع نفس الطلعة. */
(function () {
  const box = $('.end-photo'), img = $('img', box); if (!box) return;
  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D P, Z; uniform vec2 R, O, L; uniform float ZOOM, F, A, RISE, NS;
  in vec2 v; out vec4 o; const float K = 1300./1440.;
  float dz(vec2 s){ return max(texture(Z, clamp(s, vec2(0.), vec2(1.))).r-.2, 0.)/.8; }
  vec4 pic(vec2 s, float l){ return textureLod(P, vec2(s.x, min(s.y, .997)), l)*step(abs(s.x-.5), .5)*step(0., s.y); }
  void main(){
    vec2 uv = vec2(gl_FragCoord.x/R.x*1.16-.08, (1.-gl_FragCoord.y/R.y)*1.08-.08-RISE), s = uv, c = vec2(.4, 1.);
    for(int i=0;i<5;i++){ float d = dz(s); s = c+(uv-c-O*d)/(1.+ZOOM*d); }
    if(textureLod(P, clamp(s, vec2(0.), vec2(1.)), 5.).a < .002){ o = vec4(0.); return; }        // فراغ حوالين الصورة: ما في إشي ينحسب
    float d = dz(s), px = 1300./(R.x/1.16), l0 = max(0., log2(px)-.25), coc = A*abs(d-F);
    vec4 q;
    if(coc < .0012) q = pic(s, l0);
    else { q = vec4(0.); float w = 0., l = max(l0, log2(coc*1300.*.34));
      for(int i=0;i<30;i++){ float f = float(i); if(f >= NS) break; float an = f*2.39996, r = sqrt((f+.5)/NS)*coc; vec4 e = pic(s+vec2(cos(an), sin(an)*K)*r, l); float k = 1.+3.*pow(dot(e.rgb, vec3(.333)), 3.); q += e*k; w += k; } q /= w; }
    /* انعكاس الضو على زجاج عدسته */
    vec2 g = (s-vec2(.327,.861))*vec2(1.,1./K)/.077; float in_ = smoothstep(1., .82, length(g));
    vec2 h = abs(g-L*.46)-vec2(.2,.13)+.08; float bx = length(max(h, 0.))-.08;
    q.rgb += q.a*in_*(vec3(1.,.96,.9)*.34*smoothstep(.09+A*3., -.05, bx)+vec3(.55,.42,.85)*.16*smoothstep(.34, 0., length(g+L*.34))+vec3(.9,.7,.45)*.10*smoothstep(.2, 0., length(g+L*.62)));
    o = q;
  }`;
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  let gl, U, cv, raf = 0, last = 0, on = false, q = 0, pull = -1, mx = 0, my = 0, ox = 0, oy = 0, t = 0, pace;

  const rise = () => { const r = box.getBoundingClientRect(); return calm.matches ? 1 : ease((innerHeight - r.top) / (r.height * .92)); };
  function plain() { const f = () => box.style.setProperty('--rise', ((1 - rise()) * .16).toFixed(4)); addEventListener('scroll', f, { passive: true }); f(); }

  function setup(pic, depth) {
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: true }); if (!gl || Glass.weak(gl)) throw new Error('no graphics card');
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, FRAG]].forEach(([k, c]) => { const x = gl.createShader(k); gl.shaderSource(x, c); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); });
    gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    U = {}; ['P', 'Z', 'R', 'O', 'L', 'ZOOM', 'F', 'A', 'RISE', 'NS'].forEach(k => U[k] = gl.getUniformLocation(pr, k)); gl.uniform1i(U.P, 0); gl.uniform1i(U.Z, 1); gl.uniform1f(U.NS, mouse.matches ? 30 : 16);
    [pic, depth].forEach((im, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); if (!i) gl.generateMipmap(gl.TEXTURE_2D);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, i ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    });
    cv.addEventListener('webglcontextlost', () => { on = false; cv.remove(); box.classList.remove('live'); gl = null; });
    box.append(cv);
    const size = () => { const d = Math.min(devicePixelRatio || 1, pace.level); cv.width = Math.round(cv.offsetWidth * d); cv.height = Math.round(cv.offsetHeight * d); gl && gl.viewport(0, 0, cv.width, cv.height); wake(); };
    pace = Glass.Pace('portrait', mouse.matches ? [2, 1.4, 1] : [1.5, 1.1, .8], box.dataset.quality, () => { size(); draw(0); }, () => { on = false; cv.remove(); box.classList.remove('live'); gl = null; plain(); });
    new ResizeObserver(size).observe(cv);
    if (mouse.matches) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
    new IntersectionObserver(es => { on = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '10% 0px' }).observe(box);
    q = rise(); draw(0); box.classList.add('live');
  }
  function draw(dt, real = dt) {
    t += dt; q += (rise() - q) * (1 - Math.exp(-dt * 9));
    if (pull < 0 && q > .62) pull = 0; if (pull >= 0) pull = Math.min(1, pull + Math.min(real, .3) / 2.2);
    ox += (mx - ox) * (1 - Math.exp(-dt * 4)); oy += (my - oy) * (1 - Math.exp(-dt * 4));
    const still = calm.matches, k = Math.max(0, pull), hand = still ? 0 : 1;
    // حركة الإيد: موجات بطيئة ما بتتكرر، والماوس فوقها
    const sx = hand * (.010 * Math.sin(t * .83) + .006 * Math.sin(t * 1.37 + 1.1)) + ox * .024, sy = hand * (.008 * Math.sin(t * .71 + .6) + .005 * Math.sin(t * 1.61)) + oy * .014;
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.O, sx, sy); gl.uniform1f(U.RISE, still ? 0 : (1 - q) * .16);
    gl.uniform1f(U.ZOOM, still ? 0 : -.2 * (1 - ease(q)) + .045 * q + .012 * Math.sin(t * .53));      // الكاميرا بتقرّب عليك وهو طالع
    gl.uniform1f(U.F, 1 - ease((k - .22) / .42)); gl.uniform1f(U.A, still ? 0 : .021 * (1 - ease((k - .66) / .34)));
    const a = still ? -2.2 : -2.2 + ox * .9 + .55 * Math.sin(t * .6) + (1 - ease(k)) * 2.6; gl.uniform2f(U.L, Math.cos(a), Math.sin(a));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) { raf = 0; if (!on || !gl) return; pace.tick(now); if (!gl) return;
    if (!mouse.matches && now - last < 30) { if (!raf) raf = requestAnimationFrame(frame); return; }      // 30 رسمة بالثانية بتكفي التلفون
    const real = (now - last) / 1000 || .016; last = now; draw(Math.min(.05, real), real);     // real: نقلة الفوكس بتاخذ نفس الوقت حتى لو الجهاز بطيء
    if (!calm.matches && !raf) raf = requestAnimationFrame(frame); }
  function wake() { if (gl && on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  if (location.protocol === 'file:') return plain();            // من الجهاز مباشرة المتصفح بيمنع قراءة الصور
  once(box, () => {
    const get = src => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
    Promise.all([get(img.getAttribute('src')), get('Images/baker-depth.webp')]).then(([a, b]) => setup(a, b)).catch(err => { console.warn('portrait:', err.message); if (cv) cv.remove(); box.classList.remove('live'); gl = null; plain(); });
  }, 0, '120% 0px');
})();
