/* ==========================================================================
   brand.js — «Формула успеха» / «Призма возможностей»
   Plain script (no modules). Defines window.Brand:
     Brand.SHARDS, Brand.HUB, Brand.VIEWBOX
     Brand.markSVG(prefix, opts)   -> <svg> string of the prism mark
     Brand.avatarSVG(kind)         -> <svg> string of a flat avatar
   Auto-fills [data-mark] and [data-avatar] elements on execution.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------- 1. Mark data (original logo space 1280x853) ---------- */
  var SHARDS = [
    { id: 'left',   pts: [[637, 97], [343, 543], [540, 449]],  c1: '#2F72F5', c2: '#1B4CC9' },
    { id: 'sliver', pts: [[637, 97], [640, 212], [541, 446]],  c1: '#E6EFFD', c2: '#C9DBFA' },
    { id: 'creamT', pts: [[640, 97], [748, 256], [640, 212]],  c1: '#F7D6A3', c2: '#F0C584' },
    { id: 'creamL', pts: [[640, 212], [748, 256], [543, 446]], c1: '#FFF6EA', c2: '#FBE7CC' },
    { id: 'pink',   pts: [[546, 444], [907, 113], [893, 263]], c1: '#FF5AAE', c2: '#FF2E93' },
    { id: 'blue',   pts: [[550, 446], [979, 234], [944, 352]], c1: '#3F7BFF', c2: '#1E55E0' },
    { id: 'sand',   pts: [[553, 448], [1036, 345], [975, 450]], c1: '#F8DCAE', c2: '#F2C27E' },
    { id: 'navyR',  pts: [[548, 451], [888, 450], [926, 545]], c1: '#2E2A82', c2: '#1D1F63' },
    { id: 'pinkLo', pts: [[548, 456], [905, 546], [700, 546]], c1: '#FF3D9A', c2: '#E91E7F' },
    { id: 'navyL',  pts: [[540, 452], [352, 546], [700, 546]], c1: '#1D2163', c2: '#2B2D8C' }
  ];
  var HUB = [545, 450];
  var VIEWBOX = '330 85 720 475';

  var SHRINK = 0.015; // shrink each shard toward its centroid -> natural thin gaps

  function r1(n) { return Math.round(n * 10) / 10; }

  function shrunkPoints(pts, k) {
    var cx = 0, cy = 0, i;
    for (i = 0; i < pts.length; i++) { cx += pts[i][0]; cy += pts[i][1]; }
    cx /= pts.length; cy /= pts.length;
    var out = [];
    for (i = 0; i < pts.length; i++) {
      out.push(r1(pts[i][0] + (cx - pts[i][0]) * k) + ',' + r1(pts[i][1] + (cy - pts[i][1]) * k));
    }
    return out.join(' ');
  }

  function safeId(s) { return String(s == null ? 'mark' : s).replace(/[^A-Za-z0-9_-]/g, '_'); }

  /* ---------- 2. Mark SVG ---------- */
  function markSVG(prefix, opts) {
    opts = opts || {};
    var p = safeId(prefix);
    var defs = '';
    var polys = '';
    for (var i = 0; i < SHARDS.length; i++) {
      var s = SHARDS[i];
      var gid = p + '-g' + i;
      defs += '<linearGradient id="' + gid + '" x1="0.2" y1="0" x2="0.55" y2="1">' +
                '<stop offset="0" stop-color="' + s.c1 + '"/>' +
                '<stop offset="1" stop-color="' + s.c2 + '"/>' +
              '</linearGradient>';
      polys += '<polygon class="shard" data-i="' + i + '" data-id="' + s.id + '" points="' +
               shrunkPoints(s.pts, SHRINK) + '" fill="url(#' + gid + ')" ' +
               'style="transform-box: fill-box; transform-origin: center"/>';
    }
    var groupAttr = '';
    if (opts.glow) {
      var fid = p + '-glow';
      // Soft blurred copy of the shards rendered behind them (follows shard animations).
      defs += '<filter id="' + fid + '" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">' +
                '<feGaussianBlur in="SourceGraphic" stdDeviation="18" result="b"/>' +
                '<feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.6 0" result="g"/>' +
                '<feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge>' +
              '</filter>';
      groupAttr = ' filter="url(#' + fid + ')"';
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" class="mark-svg" viewBox="' + VIEWBOX + '" ' +
           'width="100%" height="100%" role="img" aria-label="Формула успеха" ' +
           'preserveAspectRatio="xMidYMid meet" style="overflow:visible">' +
           '<defs>' + defs + '</defs>' +
           '<g class="mark-shards"' + groupAttr + '>' + polys + '</g>' +
           '</svg>';
  }

  /* ---------- 3. Avatars (viewBox 0 0 120 140) ---------- */
  var SKIN = {
    light:  { base: '#F6D3B3', shade: '#E8B993' },
    medium: { base: '#EFC39E', shade: '#DCA67E' },
    warm:   { base: '#E8B48C', shade: '#D29A70' }
  };
  var INK = '#26203A';
  var CHEEK = '#FF7FAE';

  var HAIR = {
    dark:   { base: '#3A2622', hi: '#563A32' },
    brown:  { base: '#4A2E25', hi: '#6A463A' },
    black:  { base: '#241C24', hi: '#3A2F3C' },
    silver: { base: '#D5D9E3', hi: '#EEF1F6' },
    grey:   { base: '#B9BFCC', hi: '#D9DDE6' }
  };

  // Hair shapes: back (behind the face, over the shoulders) and front (fringe/cap)
  var HAIR_SHAPES = {
    long: {
      back: 'M60 22 C39 22 29 36 30.5 57 C31.5 73 29 87 25 100 C22.5 109 29 117 39 115 C44.5 114 46.5 108 46.5 100 C46.5 96 48.5 93.2 52 92.6 L52 80 L68 80 L68 92.6 C71.5 93.2 73.5 96 73.5 100 C73.5 108 75.5 114 81 115 C91 117 97.5 109 95 100 C91 87 88.5 73 89.5 57 C91 36 81 22 60 22 Z',
      front: 'M34.5 56 C32.5 34 45 23.5 61 23.5 C77.5 23.5 88.5 34 85.5 56 C84.5 50.5 82.5 46.5 79.5 43.5 C71.5 42 63.5 37.5 58.5 31.5 C54.5 39 46 45.5 37.5 47.5 C36 50 35 53 34.5 56 Z',
      shine: 'M44 34 C49 29 55 27 59 27'
    },
    short: {
      back: '',
      front: 'M35.5 55 C33 33 45 22.5 61 22.5 C77 22.5 88 32 84.5 55 C83 49 81 45 78 42 C70 43 57 40.5 49 35.5 C44 39.5 39.5 45 37.5 51 Z',
      shine: 'M47 29 C52 26 58 25.5 63 26'
    },
    bun: {
      back: '',
      bun: { cx: 60, cy: 25, r: 10.5 },
      front: 'M35 56 C33 35 45 27 60 27 C75 27 87 35 85 56 C83 47 77 39.5 60 38.5 C46 39 38.5 46 35 56 Z',
      shine: 'M46 33 C51 30 56 29 61 29'
    },
    highBun: {
      back: '',
      bun: { cx: 60, cy: 17, r: 11.5 },
      tie: true,
      front: 'M35 56 C33 35 45 27 60 27 C75 27 87 35 85 56 C83 47 77 39.5 60 38.5 C46 39 38.5 46 35 56 Z',
      shine: 'M46 33 C51 30 56 29 61 29'
    },
    bob: {
      back: 'M60 22 C38 22 29.5 38 30.5 58 C31 68 29.5 76 33 81 C36.5 84.5 42 83 44.5 78 L75.5 78 C78 83 83.5 84.5 87 81 C90.5 76 89 68 89.5 58 C90.5 38 82 22 60 22 Z',
      front: 'M34.5 57 C32.5 34 45.5 24.5 60 24.5 C76 24.5 88 35 85.5 57 C83 49 79 43 73 38.5 C63 44.5 48.5 45 40.5 42.5 C37 46.5 35.5 51 34.5 57 Z',
      shine: 'M44 32 C50 28 56 27 62 27.5'
    },
    shortGrey: {
      back: '',
      front: 'M36 55 C34.5 36 45 27 60 27 C75 27 85.5 36 84 55 C82.5 50 81 46.5 78.5 44 C73 41 67 40 60 40 C53 40 47 41 41.5 44 C39 46.5 37.5 50 36 55 Z',
      shine: 'M48 32 C53 30 57 29.5 61 29.6'
    }
  };

  var AVATARS = {
    student:      { skin: 'light',  hair: 'long',      hairColor: 'brown',  shirt: '#FF2E93', collar: '#FFFFFF', laptop: true, brows: true },
    young1:       { skin: 'medium', hair: 'long',      hairColor: 'dark',   shirt: '#1E5BE6', collar: '#FFFFFF', brows: true },
    young2:       { skin: 'warm',   hair: 'short',     hairColor: 'black',  shirt: '#8FB2F2', collar: '#FFFFFF', brows: true, male: true },
    young3:       { skin: 'light',  hair: 'bun',       hairColor: 'dark',   shirt: '#FF2E93', collar: '#FDF1E2', brows: true },
    senior1:      { skin: 'light',  hair: 'bob',       hairColor: 'silver', shirt: '#1B1F5E', collar: '#FF2E93', glasses: true, senior: true },
    senior2:      { skin: 'medium', hair: 'shortGrey', hairColor: 'grey',   shirt: '#5A4A3A', jacket: true, glasses: true, senior: true, male: true, moustache: true },
    mentorYoung:  { skin: 'medium', hair: 'highBun',   hairColor: 'black',  shirt: '#1E5BE6', collar: '#FFFFFF', brows: true, earrings: '#F5CF96' },
    mentorSenior: { skin: 'warm',   hair: 'bob',       hairColor: 'silver', shirt: '#1B1F5E', collar: '#FF2E93', glasses: true, senior: true, earrings: '#FF2E93' }
  };

  function shade(hex, amt) {
    // amt < 0 darkens, > 0 lightens (0..1)
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    function f(c) {
      var v = amt < 0 ? c * (1 + amt) : c + (255 - c) * amt;
      v = Math.max(0, Math.min(255, Math.round(v)));
      return (v < 16 ? '0' : '') + v.toString(16);
    }
    return '#' + f(r) + f(g) + f(b);
  }

  var BODY_PATH = 'M8 140 C8 117 18 101 39 95.5 C46 93.5 52 92.5 60 92.5 C68 92.5 74 93.5 81 95.5 C102 101 112 117 112 140 Z';

  function avatarSVG(kind) {
    var a = AVATARS[kind] || AVATARS.young1;
    var skin = SKIN[a.skin] || SKIN.light;
    var hc = HAIR[a.hairColor] || HAIR.dark;
    var hs = HAIR_SHAPES[a.hair] || HAIR_SHAPES.short;
    var out = [];

    out.push('<svg xmlns="http://www.w3.org/2000/svg" class="avatar-svg avatar-' + (AVATARS[kind] ? kind : 'young1') +
             '" viewBox="0 0 120 140" width="100%" height="100%" aria-hidden="true" focusable="false">');

    /* --- body --- */
    out.push('<g class="av-body">');
    out.push('<path d="' + BODY_PATH + '" fill="' + a.shirt + '"/>');
    // soft side shading for depth
    out.push('<path d="M86 97.5 C103 104 112 119 112 140 L94 140 C95 124 92 108 86 97.5 Z" fill="' + shade(a.shirt, -0.18) + '" opacity="0.55"/>');
    // skin V under the collar
    out.push('<path d="M50 92.8 L60 107 L70 92.8 Z" fill="' + skin.shade + '"/>');
    if (a.jacket) {
      // light shirt + lapels
      out.push('<path d="M47 93.5 L60 121 L73 93.5 L67 92.8 L60 104 L53 92.8 Z" fill="#EEF2F8"/>');
      out.push('<path d="M44 94.5 L60 124 L52.5 104.5 L55 100.5 L49.5 93.4 Z" fill="' + shade(a.shirt, -0.25) + '"/>');
      out.push('<path d="M76 94.5 L60 124 L67.5 104.5 L65 100.5 L70.5 93.4 Z" fill="' + shade(a.shirt, -0.25) + '"/>');
      out.push('<circle cx="60" cy="131" r="1.6" fill="' + shade(a.shirt, -0.4) + '"/>');
    } else {
      out.push('<path d="M46.5 93.4 L60 115 L73.5 93.4 L68.5 92.8 L60 106 L51.5 92.8 Z" fill="' + a.collar + '"/>');
    }
    out.push('</g>');

    /* --- head --- */
    out.push('<g class="av-head" style="transform-box: fill-box; transform-origin: 50% 100%">');
    if (hs.bun) {
      out.push('<circle cx="' + hs.bun.cx + '" cy="' + hs.bun.cy + '" r="' + hs.bun.r + '" fill="' + hc.base + '"/>');
      out.push('<path d="M' + (hs.bun.cx - hs.bun.r * 0.55) + ' ' + (hs.bun.cy - hs.bun.r * 0.35) +
               ' a' + (hs.bun.r * 0.6) + ' ' + (hs.bun.r * 0.6) + ' 0 0 1 ' + (hs.bun.r * 0.75) + ' ' + (-hs.bun.r * 0.4) +
               '" fill="none" stroke="' + hc.hi + '" stroke-width="2" stroke-linecap="round"/>');
      if (hs.tie) {
        out.push('<rect x="53" y="' + (hs.bun.cy + hs.bun.r - 3.5) + '" width="14" height="4.5" rx="2.2" fill="#FF2E93"/>');
      }
    }
    if (hs.back) out.push('<path d="' + hs.back + '" fill="' + hc.base + '"/>');
    // neck
    out.push('<path d="M51.5 72 L68.5 72 L68.5 89 C68.5 94 51.5 94 51.5 89 Z" fill="' + skin.base + '"/>');
    out.push('<path d="M51.5 76 C56 80.5 64 80.5 68.5 76 L68.5 72 L51.5 72 Z" fill="' + skin.shade + '"/>');
    // ears
    out.push('<ellipse cx="37" cy="58" rx="4.6" ry="5.6" fill="' + skin.base + '"/>');
    out.push('<ellipse cx="83" cy="58" rx="4.6" ry="5.6" fill="' + skin.base + '"/>');
    out.push('<ellipse cx="37.4" cy="58" rx="2" ry="3" fill="' + skin.shade + '"/>');
    out.push('<ellipse cx="82.6" cy="58" rx="2" ry="3" fill="' + skin.shade + '"/>');
    if (a.earrings) {
      out.push('<circle cx="36.5" cy="65" r="2" fill="' + a.earrings + '"/>');
      out.push('<circle cx="83.5" cy="65" r="2" fill="' + a.earrings + '"/>');
    }
    // face
    out.push('<ellipse cx="60" cy="54.5" rx="23" ry="24.5" fill="' + skin.base + '"/>');
    // hair front
    out.push('<path d="' + hs.front + '" fill="' + hc.base + '"/>');
    if (hs.shine) out.push('<path d="' + hs.shine + '" fill="none" stroke="' + hc.hi + '" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>');

    // brows
    var browC = a.senior ? shade(hc.base, -0.3) : hc.base;
    if (a.brows || a.senior) {
      out.push('<path d="M46.5 49.5 Q51 47 55.5 49" fill="none" stroke="' + browC + '" stroke-width="2" stroke-linecap="round"/>');
      out.push('<path d="M64.5 49 Q69 47 73.5 49.5" fill="none" stroke="' + browC + '" stroke-width="2" stroke-linecap="round"/>');
    }
    // eyes
    out.push('<g class="av-eyes" style="transform-box: fill-box; transform-origin: center">');
    out.push('<circle cx="51" cy="57" r="2.7" fill="' + INK + '"/>');
    out.push('<circle cx="69" cy="57" r="2.7" fill="' + INK + '"/>');
    out.push('<circle cx="51.9" cy="56.1" r="0.85" fill="#FFFFFF"/>');
    out.push('<circle cx="69.9" cy="56.1" r="0.85" fill="#FFFFFF"/>');
    out.push('</g>');
    // nose
    out.push('<path d="M60 59.5 Q58.6 63.2 60.8 63.6" fill="none" stroke="' + skin.shade + '" stroke-width="1.6" stroke-linecap="round"/>');
    // cheeks
    out.push('<ellipse cx="45" cy="65" rx="4.2" ry="2.6" fill="' + CHEEK + '" opacity="0.5"/>');
    out.push('<ellipse cx="75" cy="65" rx="4.2" ry="2.6" fill="' + CHEEK + '" opacity="0.5"/>');
    // moustache
    if (a.moustache) {
      out.push('<path d="M53.5 66.3 C56 63.8 59 64.3 60 65.4 C61 64.3 64 63.8 66.5 66.3 C63.5 67.2 61.5 66.8 60 66.3 C58.5 66.8 56.5 67.2 53.5 66.3 Z" fill="' + hc.base + '"/>');
    }
    // mouth (small friendly smile)
    out.push('<path d="M55 ' + (a.moustache ? 68.6 : 67) + ' Q60 ' + (a.moustache ? 72.4 : 71.4) + ' 65 ' + (a.moustache ? 68.6 : 67) +
             '" fill="none" stroke="' + INK + '" stroke-width="2" stroke-linecap="round"/>');
    // glasses
    if (a.glasses) {
      var gc = '#2B2747';
      out.push('<g class="av-glasses" fill="none" stroke="' + gc + '" stroke-width="1.7">');
      out.push('<circle cx="51" cy="57" r="6.4" fill="#FFFFFF" fill-opacity="0.18"/>');
      out.push('<circle cx="69" cy="57" r="6.4" fill="#FFFFFF" fill-opacity="0.18"/>');
      out.push('<path d="M57.4 56.6 Q60 54.8 62.6 56.6" stroke-linecap="round"/>');
      out.push('<path d="M44.6 56 L39.5 54.5 M75.4 56 L80.5 54.5" stroke-linecap="round"/>');
      out.push('</g>');
    }
    out.push('</g>');

    /* --- laptop prop (student) --- */
    if (a.laptop) {
      out.push('<g class="av-prop">');
      // hands
      out.push('<ellipse cx="30.5" cy="121" rx="5.6" ry="6.4" fill="' + skin.base + '"/>');
      out.push('<ellipse cx="89.5" cy="121" rx="5.6" ry="6.4" fill="' + skin.base + '"/>');
      // lid (back side facing viewer)
      out.push('<rect x="31" y="102" width="58" height="35" rx="4.5" fill="#C9CEDB"/>');
      out.push('<path d="M35.5 102 L58 102 L41 137 L35.5 137 C33 137 31 135 31 132.5 L31 106.5 C31 104 33 102 35.5 102 Z" fill="#FFFFFF" opacity="0.28"/>');
      out.push('<rect x="31" y="102" width="58" height="35" rx="4.5" fill="none" stroke="#B3B9C9" stroke-width="1"/>');
      // tiny prism on the lid
      out.push('<path d="M60 112.5 L53 125.5 L60 122.6 Z" fill="#1E5BE6"/>');
      out.push('<path d="M60.6 122.4 L68.5 114 L68 118 Z" fill="#FF2E93"/>');
      out.push('<path d="M60.8 123.2 L69.8 120.4 L68.6 123.6 Z" fill="#F5CF96"/>');
      out.push('<path d="M53.3 126.3 L60.4 123.4 L68.7 126.3 Z" fill="#1B1F5E"/>');
      // base
      out.push('<path d="M25 136.5 L95 136.5 C95 138.8 93.5 140 91 140 L29 140 C26.5 140 25 138.8 25 136.5 Z" fill="#8F97AB"/>');
      // fingers over the lid edge
      out.push('<path d="M33 116.5 C35.5 116.5 36.5 118 36.5 119.5 L36.5 124.5 C36.5 126 35.5 127 33.5 127" fill="' + skin.base + '"/>');
      out.push('<path d="M87 116.5 C84.5 116.5 83.5 118 83.5 119.5 L83.5 124.5 C83.5 126 84.5 127 86.5 127" fill="' + skin.base + '"/>');
      out.push('</g>');
    }

    out.push('</svg>');
    return out.join('');
  }

  /* ---------- 4. Public API ---------- */
  var Brand = global.Brand || {};
  Brand.SHARDS = SHARDS;
  Brand.HUB = HUB;
  Brand.VIEWBOX = VIEWBOX;
  Brand.markSVG = markSVG;
  Brand.avatarSVG = avatarSVG;
  Brand.AVATAR_KINDS = Object.keys(AVATARS);
  global.Brand = Brand;

  /* ---------- 5. Auto-fill (script sits at the end of <body>) ---------- */
  try {
    if (typeof document !== 'undefined' && document.querySelectorAll) {
      var marks = document.querySelectorAll('[data-mark]');
      for (var i = 0; i < marks.length; i++) {
        var v = marks[i].getAttribute('data-mark') || '';
        marks[i].innerHTML = markSVG('m-' + v + '-' + i, { glow: v === 'final' || v === 'loader' || v === 'eco' });
      }
      var avs = document.querySelectorAll('[data-avatar]');
      for (var j = 0; j < avs.length; j++) {
        avs[j].innerHTML = avatarSVG(avs[j].getAttribute('data-avatar'));
      }
    }
  } catch (e) {
    if (global.console && console.warn) console.warn('[Brand] auto-fill failed:', e);
  }
})(typeof window !== 'undefined' ? window : this);
