/*!
 * prism.js — hero signature visual for «Призма возможностей» / «Формула успеха»
 * One white beam enters the faceted brand prism and refracts into a fan of
 * brand-coloured rays. Canvas 2D, no dependencies.
 *
 *   var prism = window.initPrism(document.getElementById('prism'));
 *   prism.intro();            // -> Promise, ~1.8s entrance (auto-plays after 6s)
 *   prism.setProgress(p);     // 0..1, how far the hero has scrolled out
 *   prism.destroy();
 */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var DEG = Math.PI / 180;

  /* ------------------------------------------------------------------ data */

  var FALLBACK_SHARDS = [
    { id: 'left',   pts: [[637, 97], [343, 543], [540, 449]], c1: '#2F72F5', c2: '#1B4CC9' },
    { id: 'sliver', pts: [[637, 97], [640, 212], [541, 446]], c1: '#E6EFFD', c2: '#C9DBFA' },
    { id: 'creamT', pts: [[640, 97], [748, 256], [640, 212]], c1: '#F7D6A3', c2: '#F0C584' },
    { id: 'creamL', pts: [[640, 212], [748, 256], [543, 446]], c1: '#FFF6EA', c2: '#FBE7CC' },
    { id: 'pink',   pts: [[546, 444], [907, 113], [893, 263]], c1: '#FF5AAE', c2: '#FF2E93' },
    { id: 'blue',   pts: [[550, 446], [979, 234], [944, 352]], c1: '#3F7BFF', c2: '#1E55E0' },
    { id: 'sand',   pts: [[553, 448], [1036, 345], [975, 450]], c1: '#F8DCAE', c2: '#F2C27E' },
    { id: 'navyR',  pts: [[548, 451], [888, 450], [926, 545]], c1: '#2E2A82', c2: '#1D1F63' },
    { id: 'pinkLo', pts: [[548, 456], [905, 546], [700, 546]], c1: '#FF3D9A', c2: '#E91E7F' },
    { id: 'navyL',  pts: [[540, 452], [352, 546], [700, 546]], c1: '#1D2163', c2: '#2B2D8C' }
  ];
  var HUB = { x: 545, y: 450 };
  var GAP = 2.3; // inset (logo units) of each facet -> thin dark seams

  // light colours (rays / particles / glow) — brighter than the solid facets
  var PALETTE = {
    pink:   '#FF4FA6',
    pinkLo: '#FF2E93',
    blue:   '#3F7BFF',
    cobalt: '#1E5BE6',
    sand:   '#F5CF96',
    violet: '#7B6DF2',
    white:  '#E6EEFF'
  };
  // right-hand facets: fan step (breathing rotation multiplier) + their ray
  var FAN = { pink: -2, blue: -1, sand: 0, navyR: 1, pinkLo: 2 };
  var RAY_OF = {
    pink:   { key: 'pink',   a: 0.44 },
    blue:   { key: 'blue',   a: 0.52 },
    sand:   { key: 'sand',   a: 0.36 },
    navyR:  { key: 'violet', a: 0.50 },
    pinkLo: { key: 'pinkLo', a: 0.40 }
  };
  // pseudo-3D depth for parallax
  var DEPTH = { left: 0.55, sliver: 0.85, creamT: 1.25, creamL: 1.0, pink: 1.55, blue: 1.3, sand: 1.1, navyR: 0.8, pinkLo: 1.0, navyL: 0.45 };
  // halo colour per facet (navy facets get a violet rim so they read on navy)
  var GLOW_OF = { left: '#2F72F5', sliver: '#9DBBFF', creamT: '#F5CF96', creamL: '#FBE7CC', pink: '#FF2E93', blue: '#3F7BFF', sand: '#F2C27E', navyR: '#5B4FE0', pinkLo: '#FF2E93', navyL: '#4A44D0' };

  var INTRO_END = 1.85;

  /* --------------------------------------------------------------- helpers */

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function easeOutExpo(x) { return x >= 1 ? 1 : x <= 0 ? 0 : 1 - Math.pow(2, -10 * x); }
  function easeOutCubic(x) { x = clamp(x, 0, 1); x = 1 - x; return 1 - x * x * x; }
  function easeInOutCubic(x) { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function hexRgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function dist(a, b) { return Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])); }
  function rngFrom(seed) {
    var a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function segIntersect(p, p2, q, q2) {
    var rx = p2[0] - p[0], ry = p2[1] - p[1], sx = q2[0] - q[0], sy = q2[1] - q[1];
    var den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-6) return null;
    var t = ((q[0] - p[0]) * sy - (q[1] - p[1]) * sx) / den;
    var u = ((q[0] - p[0]) * ry - (q[1] - p[1]) * rx) / den;
    if (t < 0 || t > 1 || u < 0 || u > 1) return null;
    return [p[0] + rx * t, p[1] + ry * t];
  }

  /* --------------------------------------------------------------- sprites */

  // Soft cone of light along +x. u: 0..1 along, v: -1..1 across (scaled to cone).
  function coneSprite(rgb, core) {
    var w = 512, h = core ? 32 : 128;
    var c = makeCanvas(w, h), g = c.getContext('2d');
    var img = g.createImageData(w, h), d = img.data;
    var EXT = core ? 1.6 : 1.7;
    var along = new Float32Array(w), wid = new Float32Array(w), hot = new Float32Array(w);
    for (var x = 0; x < w; x++) {
      var u = (x + 0.5) / w;
      wid[x] = 0.02 + 0.98 * u;
      along[x] = smooth(u / 0.035) * Math.pow(1 - u, core ? 1.25 : 0.95) * (0.62 + 0.38 * Math.exp(-u * 2.4));
      hot[x] = Math.exp(-u * (core ? 2.5 : 5));
    }
    for (var y = 0; y < h; y++) {
      var v = Math.abs((y + 0.5) / h * 2 - 1);
      for (x = 0; x < w; x++) {
        var t = v * EXT / wid[x];
        var ac = core ? Math.exp(-t * t * 2.2) : Math.exp(-0.693 * t * t * t * t);
        var hw = hot[x] * ac * (core ? 0.9 : 0.55);
        var i = (y * w + x) * 4;
        d[i] = rgb[0] + (255 - rgb[0]) * hw;
        d[i + 1] = rgb[1] + (255 - rgb[1]) * hw;
        d[i + 2] = rgb[2] + (255 - rgb[2]) * hw;
        d[i + 3] = ac * along[x] * 255;
      }
    }
    g.putImageData(img, 0, 0);
    c.ext = EXT;
    return c;
  }

  // The incoming white beam (along +x, brightening toward the prism).
  function beamSprite() {
    var w = 512, h = 64, c = makeCanvas(w, h), g = c.getContext('2d');
    var img = g.createImageData(w, h), d = img.data;
    for (var y = 0; y < h; y++) {
      var v = Math.abs((y + 0.5) / h * 2 - 1);
      var core = Math.exp(-(v / 0.05) * (v / 0.05));
      var glow = Math.exp(-(v / 0.3) * (v / 0.3)) * 0.22;
      var haze = Math.exp(-(v / 0.75) * (v / 0.75)) * 0.05;
      var tot = core + glow + haze;
      var mixW = core / (tot + 1e-6);
      var r = lerp(160, 255, mixW), gg = lerp(188, 255, mixW), b = 255;
      for (var x = 0; x < w; x++) {
        var u = (x + 0.5) / w;
        var al = 0.06 + 0.94 * Math.pow(u, 1.5);
        var i = (y * w + x) * 4;
        d[i] = r; d[i + 1] = gg; d[i + 2] = b;
        d[i + 3] = clamp(tot, 0, 1) * al * 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  // Thin horizontal anamorphic streak (cinematic lens flare).
  function flareSprite() {
    var w = 512, h = 24, c = makeCanvas(w, h), g = c.getContext('2d');
    var img = g.createImageData(w, h), d = img.data;
    for (var y = 0; y < h; y++) {
      var v = Math.abs((y + 0.5) / h * 2 - 1);
      var ac = Math.exp(-(v / 0.22) * (v / 0.22));
      for (var x = 0; x < w; x++) {
        var u = Math.abs((x + 0.5) / w * 2 - 1);
        var al = Math.exp(-u * 3.2) * (1 - u);
        var hw = Math.exp(-u * 9) * ac;
        var i = (y * w + x) * 4;
        d[i] = lerp(120, 255, hw); d[i + 1] = lerp(150, 255, hw); d[i + 2] = 255;
        d[i + 3] = ac * al * 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function radialSprite(size, stops) {
    var c = makeCanvas(size, size), g = c.getContext('2d');
    var r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function dotSprite(rgb) {
    return radialSprite(32, [
      [0, 'rgba(255,255,255,1)'],
      [0.14, rgba(rgb, 0.95)],
      [0.36, rgba(rgb, 0.3)],
      [0.7, rgba(rgb, 0.06)],
      [1, rgba(rgb, 0)]
    ]);
  }

  function sparkleSprite() {
    var s = 64, c = makeCanvas(s, s), g = c.getContext('2d'), m = s / 2;
    g.globalCompositeOperation = 'lighter';
    var gh = g.createLinearGradient(0, 0, s, 0);
    gh.addColorStop(0, 'rgba(255,255,255,0)');
    gh.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    gh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gh; g.fillRect(0, m - 0.6, s, 1.2);
    var gv = g.createLinearGradient(0, 0, 0, s);
    gv.addColorStop(0, 'rgba(255,255,255,0)');
    gv.addColorStop(0.5, 'rgba(255,255,255,0.9)');
    gv.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gv; g.fillRect(m - 0.6, 0, 1.2, s);
    var gr = g.createRadialGradient(m, m, 0, m, m, m * 0.35);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return c;
  }

  /* ------------------------------------------------------------ geometry */

  function validShards(src) {
    if (!src || !src.length) return false;
    for (var i = 0; i < src.length; i++) {
      var s = src[i];
      if (!s || !s.pts || s.pts.length < 3) return false;
      for (var j = 0; j < 3; j++) if (!s.pts[j] || isNaN(+s.pts[j][0]) || isNaN(+s.pts[j][1])) return false;
    }
    return true;
  }

  function prepShards(src, rng) {
    var out = [];
    var bb = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    for (var i = 0; i < src.length; i++) {
      var p = src[i].pts;
      for (var j = 0; j < 3; j++) {
        bb.x0 = Math.min(bb.x0, p[j][0]); bb.x1 = Math.max(bb.x1, p[j][0]);
        bb.y0 = Math.min(bb.y0, p[j][1]); bb.y1 = Math.max(bb.y1, p[j][1]);
      }
    }
    bb.w = bb.x1 - bb.x0; bb.h = bb.y1 - bb.y0;
    bb.cx = (bb.x0 + bb.x1) / 2; bb.cy = (bb.y0 + bb.y1) / 2;

    for (i = 0; i < src.length; i++) {
      var s = src[i], P = s.pts;
      var A = dist(P[1], P[2]), B = dist(P[0], P[2]), C = dist(P[0], P[1]);
      var per = A + B + C;
      var ix = (A * P[0][0] + B * P[1][0] + C * P[2][0]) / per;
      var iy = (A * P[0][1] + B * P[1][1] + C * P[2][1]) / per;
      var area = Math.abs((P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1])) / 2;
      var rIn = 2 * area / per;
      var k = clamp(1 - GAP / Math.max(rIn, 1e-3), 0.6, 0.995); // inset by constant distance via incenter
      var pts = [];
      for (j = 0; j < 3; j++) pts.push([ix + (P[j][0] - ix) * k, iy + (P[j][1] - iy) * k]);
      var cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;

      // intro scatter (logo units / radians)
      var dirA = Math.atan2(cy - bb.cy, cx - bb.cx) + (rng() - 0.5) * 1.3;
      var dd = 260 + rng() * 300;
      var id = s.id || ('s' + i);
      out.push({
        id: id,
        raw: P,
        pts: pts,
        sp: [[0, 0], [0, 0], [0, 0]],
        cx: cx, cy: cy,
        c1: s.c1 || '#3F7BFF', c2: s.c2 || '#1E55E0',
        glow: hexRgb(GLOW_OF[id] || s.c2 || '#3F7BFF'),
        fan: FAN.hasOwnProperty(id) ? FAN[id] : null,
        depth: DEPTH.hasOwnProperty(id) ? DEPTH[id] : 0.9,
        dark: /navy/i.test(id),
        light: /cream|sliver|sand/i.test(id),
        ox: Math.cos(dirA) * dd, oy: Math.sin(dirA) * dd,
        or: (rng() < 0.5 ? -1 : 1) * (0.6 + rng() * 1.8),
        os: 0.45 + rng() * 0.35,
        delay: rng() * 0.24,
        rot: 0, alpha: 1,
        wob: rng() * TAU
      });
    }
    return { shards: out, bb: bb };
  }

  /* ================================================================ init */

  function noopApi() {
    return {
      intro: function () { return Promise.resolve(); },
      setProgress: function () {},
      destroy: function () {}
    };
  }

  function initPrism(canvas) {
    try {
      return create(canvas);
    } catch (e) {
      if (window.console && console.warn) console.warn('[prism] init failed:', e);
      return noopApi();
    }
  }

  function create(canvas) {
    if (!canvas || !canvas.getContext) return noopApi();
    var ctx = canvas.getContext('2d');
    if (!ctx) return noopApi();

    var mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var mqFine = window.matchMedia ? window.matchMedia('(pointer: fine)') : null;
    var reduced = !!(mqReduce && mqReduce.matches);
    var finePointer = !!(mqFine && mqFine.matches);

    var rng = rngFrom(20251205);
    var src = (window.Brand && validShards(window.Brand.SHARDS)) ? window.Brand.SHARDS : FALLBACK_SHARDS;
    var geo = prepShards(src, rng);
    var shards = geo.shards, BB = geo.bb;

    // rays derived from the right-hand facets (direction + angular width)
    var rays = [];
    var fanMin = 1e9, fanMax = -1e9;
    shards.forEach(function (sh) {
      if (sh.fan === null) return;
      var P = sh.raw;
      // far vertices = the two farthest from hub
      var ds = P.map(function (q) { return dist(q, [HUB.x, HUB.y]); });
      var near = ds.indexOf(Math.min.apply(null, ds));
      var far = P.filter(function (q, j) { return j !== near; });
      var a1 = Math.atan2(far[0][1] - HUB.y, far[0][0] - HUB.x);
      var a2 = Math.atan2(far[1][1] - HUB.y, far[1][0] - HUB.x);
      fanMin = Math.min(fanMin, a1, a2); fanMax = Math.max(fanMax, a1, a2);
      var cfg = RAY_OF[sh.id] || { key: 'blue', a: 0.3 };
      rays.push({
        shard: sh, key: cfg.key, alpha: cfg.a,
        base: (a1 + a2) / 2, half: Math.abs(a2 - a1) / 2,
        ph: rng() * TAU, ph2: rng() * TAU,
        ang: 0, hw: 0, int: 1
      });
    });
    rays.sort(function (a, b) { return a.base - b.base; });
    if (!rays.length) { fanMin = -40 * DEG; fanMax = 30 * DEG; }

    // fine light streaks inside the fan
    var STREAK_KEYS = ['white', 'pink', 'blue', 'sand', 'violet', 'white', 'cobalt', 'pinkLo', 'white', 'sand'];
    var streaks = [];
    for (var si = 0; si < 10; si++) {
      streaks.push({
        q: (si + 0.15 + rng() * 0.7) / 10,
        key: STREAK_KEYS[si],
        a: 0.14 + rng() * 0.2,
        half: (0.12 + rng() * 0.2) * DEG,
        len: 0.75 + rng() * 0.35,
        ph: rng() * TAU, sp: 0.2 + rng() * 0.35
      });
    }

    /* sprites */
    var SPR = { cone: {}, core: {}, dot: {} };
    Object.keys(PALETTE).forEach(function (k) {
      var rgb = hexRgb(PALETTE[k]);
      SPR.cone[k] = coneSprite(rgb, false);
      SPR.core[k] = coneSprite(rgb, true);
      SPR.dot[k] = dotSprite(rgb);
    });
    SPR.fan = coneSprite([70, 80, 220], false);
    SPR.beam = beamSprite();
    SPR.flare = flareSprite();
    SPR.sparkle = sparkleSprite();
    SPR.bloom = radialSprite(256, [
      [0, 'rgba(255,255,255,1)'],
      [0.07, 'rgba(240,244,255,0.85)'],
      [0.2, 'rgba(120,150,255,0.36)'],
      [0.42, 'rgba(100,80,230,0.12)'],
      [0.7, 'rgba(60,40,170,0.03)'],
      [1, 'rgba(40,30,140,0)']
    ]);
    SPR.nebula = radialSprite(256, [
      [0, 'rgba(70,95,235,0.55)'],
      [0.35, 'rgba(70,55,200,0.24)'],
      [0.65, 'rgba(50,35,150,0.07)'],
      [1, 'rgba(30,20,100,0)']
    ]);
    SPR.glint = radialSprite(128, [
      [0, 'rgba(255,255,255,1)'],
      [0.1, 'rgba(255,245,252,0.92)'],
      [0.26, 'rgba(255,130,200,0.28)'],
      [0.55, 'rgba(100,130,255,0.08)'],
      [1, 'rgba(0,0,0,0)']
    ]);
    var glowCv = null, glowK = 1, GLOW_PAD = 150;

    /* state */
    var W = 0, H = 0, dpr = 1, cw = 0, ch = 0;
    var layoutS = 1, size = 100, baseCX = 0, baseCY = 0, narrow = false;
    var time = 0, last = 0, raf = 0, destroyed = false;
    var visible = true;
    var introStarted = false, introTime = 0, introDone = false, introResolve = null, introPromise = null;
    var autoTimer = 0, introFallback = 0;
    var prog = 0, progTarget = 0;
    var mx = 0, my = 0, tx = 0, ty = 0, pointerActive = false;
    var stars = [], particles = [], beamParts = [];
    var staticPending = 0;

    // per-frame derived values
    var F = { hubX: 0, hubY: 0, sEff: 1, mX: 0, mY: 0, L: 100, rayP: 0, beamP: 0, flash: 0, glowA: 0, ga: 1, tilt: 0, breath: 0 };

    /* --------------------------------------------------------- layout */

    function measure() {
      var el = canvas.parentElement || canvas;
      var w = el.clientWidth || canvas.clientWidth || window.innerWidth;
      var h = el.clientHeight || canvas.clientHeight || window.innerHeight;
      return [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
    }

    function resize() {
      if (destroyed) return;
      var m = measure();
      var nd = Math.min(window.devicePixelRatio || 1, 2);
      if (m[0] * m[1] * nd * nd > 9e6) nd = Math.max(1, Math.sqrt(9e6 / (m[0] * m[1]))); // huge screens
      var changed = m[0] !== W || m[1] !== H || nd !== dpr;
      W = m[0]; H = m[1]; dpr = nd;
      cw = Math.round(W * dpr); ch = Math.round(H * dpr);
      if (canvas.width !== cw) canvas.width = cw;
      if (canvas.height !== ch) canvas.height = ch;

      narrow = W < 768;
      var portrait = H > W * 1.05;
      if (narrow) {
        baseCX = 0.55 * W; baseCY = 0.30 * H;
        size = Math.min(0.24 * H, 0.5 * W);
      } else if (portrait) { // tablets in portrait
        baseCX = 0.6 * W; baseCY = 0.32 * H;
        size = Math.min(0.3 * H, 0.52 * W);
      } else {
        baseCX = 0.68 * W; baseCY = 0.40 * H;
        size = Math.min(0.42 * H, 0.5 * W);
      }
      layoutS = size / BB.h;
      if (changed) {
        buildGlow();
        buildStars();
        buildParticles();
      }
      if (reduced) requestStatic();
      else if (!raf) draw(); // keep a fresh frame while paused
    }

    function buildGlow() {
      glowK = clamp(layoutS * dpr * 0.5, 0.12, 1);
      var bw = BB.w + GLOW_PAD * 2, bh = BB.h + GLOW_PAD * 2;
      glowCv = makeCanvas(bw * glowK, bh * glowK);
      var g = glowCv.getContext('2d');
      var OFF = 20000;
      g.setTransform(glowK, 0, 0, glowK, -(BB.x0 - GLOW_PAD) * glowK - OFF, -(BB.y0 - GLOW_PAD) * glowK);
      g.shadowOffsetX = OFF;
      g.shadowOffsetY = 0;
      g.fillStyle = '#000';
      var passes = [{ blur: 80, a: 0.5 }, { blur: 22, a: 0.6 }];
      for (var pi = 0; pi < passes.length; pi++) {
        g.shadowBlur = passes[pi].blur * glowK;
        for (var i = 0; i < shards.length; i++) {
          var sh = shards[i];
          g.shadowColor = rgba(sh.glow, passes[pi].a * (sh.dark ? 1.15 : 1));
          g.beginPath();
          g.moveTo(sh.raw[0][0], sh.raw[0][1]);
          g.lineTo(sh.raw[1][0], sh.raw[1][1]);
          g.lineTo(sh.raw[2][0], sh.raw[2][1]);
          g.closePath();
          g.fill();
        }
      }
    }

    function buildStars() {
      var r = rngFrom(777 + W * 3 + H);
      var count = Math.round(clamp(W * H / 5200, 60, narrow ? 130 : 280));
      var keys = ['white', 'white', 'white', 'pink', 'blue', 'blue', 'sand', 'sand'];
      stars = [];
      for (var i = 0; i < count; i++) {
        var depth = 0.2 + r() * 0.8;
        stars.push({
          x: r() * W, y: r() * H,
          r: (0.35 + Math.pow(r(), 3) * 1.4) * (0.6 + depth * 0.6),
          key: keys[(r() * keys.length) | 0],
          a: 0.18 + r() * 0.6,
          sp: 0.4 + r() * 1.8, ph: r() * TAU,
          depth: depth,
          spark: r() < 0.05
        });
      }
    }

    function spawnParticle(pt, initial) {
      pt.ray = (Math.random() * Math.max(rays.length, 1)) | 0;
      pt.v = (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
      pt.t = initial ? 0.2 + Math.random() * 0.8 : 0.16 + Math.random() * 0.12;
      pt.sp = 0.03 + Math.random() * 0.08;
      pt.size = 0.5 + Math.pow(Math.random(), 2) * 1.6;
      pt.streak = Math.random() < 0.3;
      pt.white = Math.random() < 0.25;
      pt.tw = Math.random() * TAU;
      pt.tws = 1.5 + Math.random() * 3;
    }

    function buildParticles() {
      var n = narrow ? 60 : 140;
      if (particles.length !== n) {
        particles = [];
        for (var i = 0; i < n; i++) { var p = {}; spawnParticle(p, true); particles.push(p); }
      }
      if (!beamParts.length) {
        for (var j = 0; j < 14; j++) {
          beamParts.push({ t: Math.random(), sp: 0.12 + Math.random() * 0.22, v: (Math.random() - 0.5) * 2, s: 0.5 + Math.random() * 1.1 });
        }
      }
    }

    /* --------------------------------------------------------- update */

    function update(dt) {
      // eased scroll progress
      prog += (progTarget - prog) * (1 - Math.exp(-dt * 10));
      if (Math.abs(progTarget - prog) < 1e-4) prog = progTarget;

      // parallax target
      if (!finePointer || !pointerActive) {
        if (!finePointer) {
          tx = Math.sin(time * 0.13) * 0.55 + Math.sin(time * 0.051 + 2) * 0.25;
          ty = Math.sin(time * 0.09 + 1.3) * 0.45;
        } else { tx = 0; ty = 0; }
      }
      var k = 1 - Math.exp(-dt * (finePointer ? 3.2 : 1.2));
      mx += (tx - mx) * k;
      my += (ty - my) * k;

      if (introStarted && !introDone) {
        introTime += dt;
        if (introTime >= INTRO_END) finishIntro();
      }

      if (introStarted) {
        var speedK = 1 + prog * 0.6;
        var rp = F.rayP;
        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];
          p.t += p.sp * dt * speedK;
          if (p.t > 1) spawnParticle(p, false);
          else if (rp < 1 && p.t > rp + 0.05) p.t = 0.16 + Math.random() * 0.1; // keep within burst front
        }
        for (var j = 0; j < beamParts.length; j++) {
          var b = beamParts[j];
          b.t += b.sp * dt;
          if (b.t > 1) { b.t -= 1; b.v = (Math.random() - 0.5) * 2; }
        }
      }
      for (var s = 0; s < stars.length; s++) {
        var st = stars[s];
        st.x += dt * (1.5 + st.depth * 4);
        if (st.x > W + 4) st.x -= W + 8;
      }
    }

    function finishIntro() {
      introDone = true;
      introTime = INTRO_END;
      if (introFallback) { clearTimeout(introFallback); introFallback = 0; }
      if (introResolve) { var r = introResolve; introResolve = null; r(); }
    }

    /* ---------------------------------------------------------- frame */

    function computeFrame() {
      var it = introStarted ? (introDone ? INTRO_END + 10 : introTime) : 0;
      var p = prog;

      F.ga = 1 - 0.75 * p;
      F.glowA = smooth((it - 0.5) / 0.8);
      F.beamP = easeInOutCubic((it - 0.78) / 0.38);
      F.flash = it > 0.9 && it < 2 ? Math.pow(Math.max(0, 1 - Math.abs(it - 1.2) / 0.4), 2) : 0;
      F.rayP = easeOutExpo((it - 1.12) / 0.75);
      var introScale = lerp(0.92, 1, easeOutCubic(it / 1.4));

      F.breath = (Math.sin(time * 0.42) * 1.1 + Math.sin(time * 0.17 + 1) * 0.4 + p * 3.6) * DEG;
      F.tilt = my * 2.4 * DEG;

      F.sEff = layoutS * (1 + 0.12 * p) * introScale;
      F.mX = baseCX + mx * W * 0.012;
      F.mY = baseCY - p * 0.08 * H + my * H * 0.012;
      var par = size * 0.035;

      // facets
      for (var i = 0; i < shards.length; i++) {
        var sh = shards[i];
        var rot = (sh.fan !== null ? sh.fan * F.breath : 0) + (sh.fan !== null ? Math.sin(time * 0.6 + sh.wob) * 0.25 * DEG : 0);
        sh.rot = rot;
        var kk = easeOutExpo((it - sh.delay) / 1.0);
        var inv = 1 - kk;
        sh.alpha = smooth((it - sh.delay) / 0.35);
        var ox = sh.ox * inv, oy = sh.oy * inv, orr = sh.or * inv, sc = 1 - (1 - sh.os) * inv;
        var cr = Math.cos(rot), sr = Math.sin(rot);
        var ccx = HUB.x + cr * (sh.cx - HUB.x) - sr * (sh.cy - HUB.y);
        var ccy = HUB.y + sr * (sh.cx - HUB.x) + cr * (sh.cy - HUB.y);
        var cR = Math.cos(orr), sR = Math.sin(orr);
        var px = mx * sh.depth * par, py = my * sh.depth * par;
        for (var j = 0; j < 3; j++) {
          var P = sh.pts[j];
          var bx = HUB.x + cr * (P[0] - HUB.x) - sr * (P[1] - HUB.y);
          var by = HUB.y + sr * (P[0] - HUB.x) + cr * (P[1] - HUB.y);
          var dx = (bx - ccx) * sc, dy = (by - ccy) * sc;
          var ix = ccx + ox + cR * dx - sR * dy;
          var iy = ccy + oy + sR * dx + cR * dy;
          sh.sp[j][0] = F.mX + F.sEff * (ix - BB.cx) + px;
          sh.sp[j][1] = F.mY + F.sEff * (iy - BB.cy) + py;
        }
      }

      F.hubX = F.mX + F.sEff * (HUB.x - BB.cx) + mx * 1.05 * par;
      F.hubY = F.mY + F.sEff * (HUB.y - BB.cy) + my * 1.05 * par;

      var dxr = Math.max(W - F.hubX, W * 0.3), dyr = Math.max(F.hubY, H - F.hubY);
      F.L = Math.sqrt(dxr * dxr + dyr * dyr) * 1.08 * (1 + 0.25 * p);

      for (var r = 0; r < rays.length; r++) {
        var ry = rays[r];
        ry.ang = ry.base + ry.shard.rot + F.tilt + Math.sin(time * 0.4 + ry.ph) * 0.5 * DEG;
        ry.hw = ry.half * 0.95 * (1 + 0.2 * p);
        ry.int = (0.82 + 0.18 * Math.sin(time * 0.7 + ry.ph2)) * (1 + 0.3 * p) + F.flash * 0.7;
      }
    }

    function drawCone(spr, x, y, ang, len, halfAng, alpha) {
      if (alpha <= 0.002 || len <= 1) return;
      var c = Math.cos(ang), s = Math.sin(ang);
      var hw = len * Math.tan(halfAng) * spr.ext;
      ctx.setTransform(dpr * c, dpr * s, -dpr * s, dpr * c, dpr * x, dpr * y);
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(spr, 0, -hw, len, hw * 2);
    }

    function drawCentered(spr, x, y, w, h, alpha) {
      if (alpha <= 0.002) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = Math.min(1, alpha);
      ctx.drawImage(spr, x - w / 2, y - h / 2, w, h);
    }

    function drawStars(alphaMul) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var ox = -mx * 14, oy = -my * 10;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var tw = 0.5 + 0.5 * Math.sin(time * s.sp + s.ph);
        var a = s.a * (0.35 + 0.65 * tw) * alphaMul;
        if (a < 0.01) continue;
        var x = s.x + ox * s.depth, y = s.y + oy * s.depth;
        var d = s.r * 7;
        ctx.globalAlpha = a;
        ctx.drawImage(SPR.dot[s.key], x - d / 2, y - d / 2, d, d);
        if (s.spark && tw > 0.7) {
          var k = (tw - 0.7) / 0.3;
          var sd = s.r * 16;
          ctx.globalAlpha = a * k * 0.8;
          ctx.drawImage(SPR.sparkle, x - sd / 2, y - sd / 2, sd, sd);
        }
      }
    }

    function shardPath(sh) {
      ctx.beginPath();
      ctx.moveTo(sh.sp[0][0], sh.sp[0][1]);
      ctx.lineTo(sh.sp[1][0], sh.sp[1][1]);
      ctx.lineTo(sh.sp[2][0], sh.sp[2][1]);
      ctx.closePath();
    }

    function draw() {
      if (!cw || !ch) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, cw, ch);

      ctx.globalCompositeOperation = 'lighter';
      drawStars(1);
      if (!introStarted) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; return; }

      computeFrame();
      var ga = F.ga, L = F.L, hx = F.hubX, hy = F.hubY, rp = F.rayP;
      var i, r;

      /* ---- light, under the glass (additive) ---- */
      ctx.globalCompositeOperation = 'lighter';

      // ambient nebula behind the mark
      var mcx = F.mX, mcy = F.mY;
      drawCentered(SPR.nebula, mcx, mcy, size * 3.2, size * 2.6, 0.22 * ga * F.glowA);

      // unified soft fan wash
      if (rays.length && rp > 0) {
        var a0 = rays[0].ang - rays[0].hw, a1 = rays[rays.length - 1].ang + rays[rays.length - 1].hw;
        drawCone(SPR.fan, hx, hy, (a0 + a1) / 2, L * rp, (a1 - a0) / 2, 0.22 * ga * rp);
      }

      // main rays: soft wedge + crisp core
      for (r = 0; r < rays.length; r++) {
        var ry = rays[r];
        var al = ry.alpha * ry.int * ga * rp;
        drawCone(SPR.cone[ry.key], hx, hy, ry.ang, L * rp, ry.hw, al);
      }
      for (r = 0; r < rays.length; r++) {
        var rc = rays[r];
        drawCone(SPR.core[rc.key], hx, hy, rc.ang, L * rp * 1.02, 0.34 * DEG, 0.85 * rc.int * ga * rp);
      }

      // fine streaks across the fan
      if (rays.length && rp > 0) {
        var fa0 = rays[0].ang - rays[0].hw * 1.05, fa1 = rays[rays.length - 1].ang + rays[rays.length - 1].hw * 1.05;
        for (i = 0; i < streaks.length; i++) {
          var sk = streaks[i];
          var sang = lerp(fa0, fa1, sk.q) + Math.sin(time * sk.sp + sk.ph) * 1.2 * DEG;
          var sa = sk.a * (0.6 + 0.4 * Math.sin(time * sk.sp * 1.7 + sk.ph * 2)) * (1 + 0.3 * prog);
          drawCone(SPR.core[sk.key], hx, hy, sang, L * sk.len * rp, sk.half, sa * ga * rp);
        }
      }

      // incoming beam
      var beamAng = (narrow ? 9 : 7) * DEG;
      var bx0 = -8, by0 = hy - (hx - bx0) * Math.tan(beamAng);
      var blen = Math.sqrt((hx - bx0) * (hx - bx0) + (hy - by0) * (hy - by0));
      var bp = F.beamP;
      if (bp > 0) {
        var bc = Math.cos(beamAng), bs = Math.sin(beamAng);
        var bh = narrow ? 13 : 18;
        ctx.setTransform(dpr * bc, dpr * bs, -dpr * bs, dpr * bc, dpr * bx0, dpr * by0);
        ctx.globalAlpha = 0.78 * ga * (0.9 + 0.1 * Math.sin(time * 1.3)) * (1 + F.flash * 0.3);
        var swp = Math.max(1, SPR.beam.width * bp);
        ctx.drawImage(SPR.beam, 0, 0, swp, SPR.beam.height, 0, -bh, blen * bp, bh * 2);
        // shooting head
        if (bp < 1) {
          var hxp = bx0 + bc * blen * bp, hyp = by0 + bs * blen * bp;
          drawCentered(SPR.glint, hxp, hyp, 70, 70, (1 - Math.pow(bp, 6)) * ga);
        }
        // dust travelling in the beam
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (i = 0; i < beamParts.length; i++) {
          var b = beamParts[i];
          if (b.t > bp) continue;
          var bxp = bx0 + bc * blen * b.t - bs * b.v * 5, byp = by0 + bs * blen * b.t + bc * b.v * 5;
          var ba = Math.sin(b.t * Math.PI) * 0.55 * ga;
          var bd = b.s * 6;
          ctx.globalAlpha = ba;
          ctx.drawImage(SPR.dot.white, bxp - bd / 2, byp - bd / 2, bd, bd);
        }
      }

      // hub bloom (under glass)
      var bloomA = (0.5 + 0.25 * Math.sin(time * 0.9)) * 0.75 + F.flash * 0.9;
      drawCentered(SPR.bloom, hx, hy, size * 1.6, size * 1.6, bloomA * ga * Math.max(rp, bp * 0.5));

      // particles streaming out along the rays
      if (rp > 0 && rays.length) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.lineCap = 'round';
        for (i = 0; i < particles.length; i++) {
          var pt = particles[i];
          var ray = rays[pt.ray % rays.length];
          var ang = ray.ang + pt.v * ray.hw;
          var dxp = Math.cos(ang), dyp = Math.sin(ang);
          var dd = pt.t * L;
          var px = hx + dxp * dd, py = hy + dyp * dd;
          var pa = smooth((pt.t - 0.3) / 0.15) * (1 - smooth((pt.t - 0.78) / 0.22)) *
            (0.55 + 0.45 * Math.sin(time * pt.tws + pt.tw)) * ga * rp;
          if (pa < 0.01) continue;
          var key = pt.white ? 'white' : ray.key;
          var psz = pt.size * (0.8 + pt.t * 0.9);
          if (pt.streak) {
            var tl = 6 + psz * 7;
            ctx.globalAlpha = pa * 0.55;
            ctx.strokeStyle = PALETTE[key];
            ctx.lineWidth = Math.max(0.6, psz * 0.7);
            ctx.beginPath();
            ctx.moveTo(px - dxp * tl, py - dyp * tl);
            ctx.lineTo(px, py);
            ctx.stroke();
          }
          var ds = psz * 6;
          ctx.globalAlpha = pa;
          ctx.drawImage(SPR.dot[key], px - ds / 2, py - ds / 2, ds, ds);
        }
      }

      // halo / rim behind the mark
      if (glowCv && F.glowA > 0) {
        var gs = F.sEff;
        ctx.setTransform(dpr * gs, 0, 0, dpr * gs,
          dpr * (F.mX + mx * 0.9 * size * 0.035 - gs * BB.cx),
          dpr * (F.mY + my * 0.9 * size * 0.035 - gs * BB.cy));
        ctx.globalAlpha = 0.62 * F.glowA * ga;
        ctx.drawImage(glowCv, BB.x0 - GLOW_PAD, BB.y0 - GLOW_PAD, BB.w + GLOW_PAD * 2, BB.h + GLOW_PAD * 2);
      }

      /* ---- the glass facets (normal) ---- */
      ctx.globalCompositeOperation = 'source-over';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var edgeW = clamp(F.sEff * 3.2, 1.2, 3.2);
      for (i = 0; i < shards.length; i++) {
        var sh = shards[i];
        if (sh.alpha <= 0.002) continue;
        var p0 = sh.sp[0], p1 = sh.sp[1], p2 = sh.sp[2];
        var g = ctx.createLinearGradient(p0[0], p0[1], (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2);
        g.addColorStop(0, sh.c1);
        g.addColorStop(1, sh.c2);
        ctx.globalAlpha = sh.alpha * ga;
        ctx.fillStyle = g;
        shardPath(sh);
        ctx.fill();

        // inner highlight edge (lit from the upper-left)
        var top = p0, bot = p0;
        for (var j = 1; j < 3; j++) {
          if (sh.sp[j][1] + sh.sp[j][0] * 0.4 < top[1] + top[0] * 0.4) top = sh.sp[j];
          if (sh.sp[j][1] + sh.sp[j][0] * 0.4 > bot[1] + bot[0] * 0.4) bot = sh.sp[j];
        }
        var hg = ctx.createLinearGradient(top[0], top[1], bot[0], bot[1]);
        var ha = sh.dark ? 0.42 : sh.light ? 0.75 : 0.5;
        hg.addColorStop(0, 'rgba(255,255,255,' + ha + ')');
        hg.addColorStop(0.55, 'rgba(255,255,255,' + (ha * 0.25) + ')');
        hg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = hg;
        ctx.lineWidth = edgeW;
        ctx.lineJoin = 'round';
        shardPath(sh);
        ctx.stroke();
        ctx.restore();
      }

      // periodic specular sweep across the glass
      if (introDone || reduced) {
        var period = 8.5, dur = 1.7;
        var ph = ((time - INTRO_END + 2) % period) / dur;
        if (!reduced && ph > 0 && ph < 1) {
          ctx.save();
          ctx.beginPath();
          for (i = 0; i < shards.length; i++) {
            var q = shards[i].sp;
            ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[1][0], q[1][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.closePath();
          }
          ctx.clip();
          var mx0 = F.mX - BB.w * F.sEff * 0.75, mx1 = F.mX + BB.w * F.sEff * 0.75;
          var cxs = lerp(mx0, mx1, easeInOutCubic(ph));
          var band = size * 0.22, th = 22 * DEG;
          var ux = Math.cos(th), uy = Math.sin(th);
          var sg = ctx.createLinearGradient(cxs - ux * band, F.mY - uy * band, cxs + ux * band, F.mY + uy * band);
          var sa2 = 0.32 * Math.sin(ph * Math.PI) * ga;
          sg.addColorStop(0, 'rgba(255,255,255,0)');
          sg.addColorStop(0.5, 'rgba(255,255,255,' + sa2 + ')');
          sg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 1;
          ctx.fillStyle = sg;
          ctx.fillRect(F.mX - size * 1.5, F.mY - size, size * 3, size * 2);
          ctx.restore();
        }
      }

      /* ---- light on top of the glass ---- */
      ctx.globalCompositeOperation = 'lighter';

      // beam entry glint on the left face + faint refracted path inside the glass
      if (bp >= 1 && shards.length) {
        var left = null;
        for (i = 0; i < shards.length; i++) if (shards[i].id === 'left') { left = shards[i]; break; }
        if (left) {
          var hit = segIntersect([bx0, by0], [hx, hy], left.sp[0], left.sp[1]);
          if (hit) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            var lg = ctx.createLinearGradient(hit[0], hit[1], hx, hy);
            lg.addColorStop(0, 'rgba(255,255,255,' + (0.35 * ga) + ')');
            lg.addColorStop(1, 'rgba(200,215,255,' + (0.12 * ga) + ')');
            ctx.globalAlpha = 1;
            ctx.strokeStyle = lg;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(hit[0], hit[1]); ctx.lineTo(hx, hy); ctx.stroke();
            var gsz = size * 0.13;
            drawCentered(SPR.glint, hit[0], hit[1], gsz, gsz, (0.7 + 0.3 * Math.sin(time * 2.1)) * ga);
          }
        }
      }

      // hot hub core + anamorphic streak
      var hubA = Math.max(rp, bp >= 1 ? 0.6 : 0);
      if (hubA > 0) {
        var pulse = 0.85 + 0.15 * Math.sin(time * 1.6);
        var gl = size * (0.26 + F.flash * 0.25);
        drawCentered(SPR.glint, hx, hy, gl, gl, (0.85 * pulse + F.flash) * ga * hubA);
        drawCentered(SPR.flare, hx, hy, size * (1.5 + F.flash), Math.max(6, size * 0.03), (0.38 * pulse + F.flash * 0.6) * ga * hubA);
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    /* ----------------------------------------------------------- loop */

    function shouldRun() {
      return !destroyed && !reduced && visible && !document.hidden && cw > 0;
    }
    function frame(now) {
      raf = 0;
      if (!shouldRun()) return;
      var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      time += dt;
      update(dt);
      draw();
      raf = requestAnimationFrame(frame);
    }
    function ensureLoop() {
      if (shouldRun() && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    }
    function stopLoop() {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }

    // reduced motion: one beautiful still frame
    function renderStatic() {
      staticPending = 0;
      if (destroyed) return;
      time = 3.2; mx = 0; my = 0;
      prog = progTarget;
      if (introStarted) { introDone = true; introTime = INTRO_END; }
      draw();
    }
    function requestStatic() {
      if (staticPending || destroyed) return;
      staticPending = requestAnimationFrame(renderStatic);
    }

    /* ------------------------------------------------------- listeners */

    function onPointer(e) {
      if (!finePointer || (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen')) return;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      tx = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      ty = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      pointerActive = true;
    }
    function onPointerOut(e) {
      if (!e.relatedTarget) { pointerActive = false; }
    }
    function onVisibility() {
      if (document.hidden) stopLoop(); else ensureLoop();
    }
    var orientTimer = 0;
    function onOrientation() {
      clearTimeout(orientTimer);
      orientTimer = setTimeout(resize, 250);
    }
    function onReduceChange() {
      reduced = !!(mqReduce && mqReduce.matches);
      if (reduced) { stopLoop(); if (introStarted) finishIntro(); requestStatic(); }
      else ensureLoop();
    }
    function onFineChange() { finePointer = !!(mqFine && mqFine.matches); pointerActive = false; }

    function addMQ(mq, fn) {
      if (!mq) return;
      if (mq.addEventListener) mq.addEventListener('change', fn);
      else if (mq.addListener) mq.addListener(fn);
    }
    function removeMQ(mq, fn) {
      if (!mq) return;
      if (mq.removeEventListener) mq.removeEventListener('change', fn);
      else if (mq.removeListener) mq.removeListener(fn);
    }

    var ro = null, io = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(canvas.parentElement || canvas);
    }
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('orientationchange', onOrientation, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    addMQ(mqReduce, onReduceChange);
    addMQ(mqFine, onFineChange);
    if (window.IntersectionObserver) {
      io = new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (visible) ensureLoop(); else stopLoop();
      }, { threshold: 0 });
      io.observe(canvas);
    }

    resize();
    ensureLoop();
    autoTimer = setTimeout(function () { api.intro(); }, 6000);

    /* ------------------------------------------------------------- api */

    var api = {
      intro: function () {
        if (destroyed) return Promise.resolve();
        if (introPromise) return introPromise;
        clearTimeout(autoTimer);
        introStarted = true;
        if (reduced) {
          introDone = true; introTime = INTRO_END;
          introPromise = Promise.resolve();
          requestStatic();
          return introPromise;
        }
        introTime = 0; introDone = false;
        for (var i = 0; i < particles.length; i++) spawnParticle(particles[i], false);
        introPromise = new Promise(function (res) { introResolve = res; });
        // safety net: never leave a loader hanging (e.g. hero offscreen / tab hidden)
        introFallback = setTimeout(function () {
          if (introResolve) { var r = introResolve; introResolve = null; r(); }
        }, (INTRO_END + 0.8) * 1000);
        ensureLoop();
        return introPromise;
      },
      setProgress: function (p) {
        p = +p;
        if (isNaN(p)) return;
        progTarget = clamp(p, 0, 1);
        if (reduced) requestStatic();
        else if (!raf) prog = progTarget;
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        stopLoop();
        if (staticPending) cancelAnimationFrame(staticPending);
        clearTimeout(autoTimer); clearTimeout(introFallback); clearTimeout(orientTimer);
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        window.removeEventListener('resize', resize);
        window.removeEventListener('orientationchange', onOrientation);
        window.removeEventListener('pointermove', onPointer);
        document.removeEventListener('pointerout', onPointerOut);
        document.removeEventListener('visibilitychange', onVisibility);
        removeMQ(mqReduce, onReduceChange);
        removeMQ(mqFine, onFineChange);
        if (introResolve) { var r = introResolve; introResolve = null; r(); }
        try { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); } catch (e) {}
      }
    };
    return api;
  }

  window.initPrism = initPrism;
})();
