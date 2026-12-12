/* ④ ぷちぷち育成：いきものの 絵（オリジナル・SVG で かく） */
(function () {
  'use strict';
  var HM = window.HM;
  var OL = '#3a2a2a';

  /* 10しゅ。food: none/berry/fish/leaf、style: tap/mix/idle（育て方の じょうけん） */
  var SPECIES = [
    { id: 'mochi', name: 'まるもち', body: '#fff3ee', belly: '#ffe1d6', food: 'none', style: ['mix'], hint: ['エサは あげない', 'タップも ほうちも ほどほど'] },
    { id: 'pyon', name: 'ぴょんた', body: '#f6e2bf', belly: '#fff6e6', food: 'none', style: ['tap'], hint: ['エサは あげない', 'たくさん タップする'] },
    { id: 'suya', name: 'すやねこ', body: '#cbc4ea', belly: '#ecE8fb', food: 'none', style: ['idle'], hint: ['エサは あげない', 'のんびり ほうちが おおい'] },
    { id: 'kotori', name: 'ことりん', body: '#ffa8ba', belly: '#ffe0e7', food: 'berry', style: ['tap'], hint: ['いちごの エサが すき', 'たくさん タップする'] },
    { id: 'hana', name: 'はなりん', body: '#ffe08a', belly: '#fff3c9', food: 'berry', style: ['mix', 'idle'], hint: ['いちごの エサが すき', 'タップは ひかえめ'] },
    { id: 'pen', name: 'ぺんすけ', body: '#4a6a9c', belly: '#ffffff', food: 'fish', style: ['tap'], hint: ['さかなの エサが すき', 'たくさん タップする'] },
    { id: 'kujira', name: 'くじらん', body: '#93d3f2', belly: '#e3f5fd', food: 'fish', style: ['mix', 'idle'], hint: ['さかなの エサが すき', 'タップは ひかえめ'] },
    { id: 'ryu', name: 'つのりゅう', body: '#82cf8f', belly: '#e2f6d6', food: 'leaf', style: ['tap'], hint: ['はっぱの エサが すき', 'たくさん タップする'] },
    { id: 'kinoko', name: 'きのこっこ', body: '#fbe9cf', belly: '#fff6ea', food: 'leaf', style: ['mix'], hint: ['はっぱの エサが すき', 'タップも ほうちも ほどほど'] },
    { id: 'kame', name: 'のんがめ', body: '#cfe6a0', belly: '#eef6d8', food: 'leaf', style: ['idle'], hint: ['はっぱの エサが すき', 'のんびり ほうちが おおい'] }
  ];
  var FOOD_TINT = { none: '#fff3ee', berry: '#ffb8c6', fish: '#a9dcf5', leaf: '#b5e3a6' };

  function face(cx, cy, mood, s) {
    s = s || 1;
    var ex = 20 * s, ey = cy, h = '';
    if (mood === 'sleep') {
      h += '<path d="M' + (cx - ex - 8 * s) + ' ' + ey + ' q' + 8 * s + ' ' + 7 * s + ' ' + 16 * s + ' 0 M' + (cx + ex - 8 * s) + ' ' + ey + ' q' + 8 * s + ' ' + 7 * s + ' ' + 16 * s + ' 0" fill="none" stroke="' + OL + '" stroke-width="4" stroke-linecap="round"/>';
      h += '<ellipse cx="' + cx + '" cy="' + (ey + 16 * s) + '" rx="' + 4 * s + '" ry="' + 3 * s + '" fill="' + OL + '"/>';
    } else if (mood === 'grumpy') {
      h += '<path d="M' + (cx - ex - 8 * s) + ' ' + (ey - 4) + ' l' + 16 * s + ' 6 M' + (cx + ex + 8 * s) + ' ' + (ey - 4) + ' l' + (-16 * s) + ' 6" stroke="' + OL + '" stroke-width="4" stroke-linecap="round"/>';
      h += '<circle cx="' + (cx - ex) + '" cy="' + (ey + 6) + '" r="' + 4 * s + '" fill="' + OL + '"/><circle cx="' + (cx + ex) + '" cy="' + (ey + 6) + '" r="' + 4 * s + '" fill="' + OL + '"/>';
      h += '<path d="M' + (cx - 8 * s) + ' ' + (ey + 22 * s) + ' q' + 8 * s + ' ' + (-7 * s) + ' ' + 16 * s + ' 0" fill="none" stroke="' + OL + '" stroke-width="4" stroke-linecap="round"/>';
      h += '<path d="M' + (cx + 46 * s) + ' ' + (ey - 30 * s) + ' q6 10 0 14 q-6 -4 0 -14z" fill="#7cc6f0" stroke="' + OL + '" stroke-width="2"/>';
    } else {
      [-1, 1].forEach(function (k) {
        h += '<ellipse cx="' + (cx + k * ex) + '" cy="' + ey + '" rx="' + 6 * s + '" ry="' + 8 * s + '" fill="' + OL + '"/>' +
          '<circle cx="' + (cx + k * ex + 2 * s) + '" cy="' + (ey - 3 * s) + '" r="' + 2.4 * s + '" fill="#fff"/>';
      });
      h += mood === 'happy'
        ? '<path d="M' + (cx - 9 * s) + ' ' + (ey + 13 * s) + ' q' + 9 * s + ' ' + 12 * s + ' ' + 18 * s + ' 0z" fill="#e2566b" stroke="' + OL + '" stroke-width="3" stroke-linejoin="round"/>'
        : '<path d="M' + (cx - 7 * s) + ' ' + (ey + 14 * s) + ' q' + 7 * s + ' ' + 7 * s + ' ' + 14 * s + ' 0" fill="none" stroke="' + OL + '" stroke-width="4" stroke-linecap="round"/>';
    }
    h += '<ellipse cx="' + (cx - ex - 14 * s) + '" cy="' + (ey + 12 * s) + '" rx="' + 8 * s + '" ry="' + 5 * s + '" fill="#ff8fa3" opacity=".55"/>' +
      '<ellipse cx="' + (cx + ex + 14 * s) + '" cy="' + (ey + 12 * s) + '" rx="' + 8 * s + '" ry="' + 5 * s + '" fill="#ff8fa3" opacity=".55"/>';
    return h;
  }
  function st(fill) { return ' fill="' + fill + '" stroke="' + OL + '" stroke-width="5" stroke-linejoin="round"'; }

  /* おとなの かざり（からだの 前に かくもの・うしろに かくもの） */
  function extras(sp, full) {
    var b = '', f = '', c = sp.body;
    switch (sp.id) {
      case 'mochi':
        if (full) f += '<path d="M100 52 q-4 -14 8 -20 q2 12 -8 20z"' + st('#8fd18a') + '/>';
        break;
      case 'pyon':
        b += '<path d="M72 70 C60 ' + (full ? 10 : 34) + ' 88 ' + (full ? 4 : 30) + ' 90 64z"' + st(c) + '/><path d="M128 64 C130 ' + (full ? 4 : 30) + ' 158 ' + (full ? 10 : 34) + ' 140 70z"' + st(c) + '/>';
        if (full) b += '<path d="M76 62 C70 28 84 22 86 60z M124 60 C126 22 140 28 136 62z" fill="#ffc8d2"/>';
        if (full) b += '<circle cx="162" cy="150" r="14"' + st('#fff') + '/>';
        break;
      case 'suya':
        b += '<path d="M58 84 L66 ' + (full ? 36 : 54) + ' L96 64z M142 64 L134 ' + (full ? 36 : 54) + ' L104 84z"' + st(c) + '/>';
        if (full) {
          b += '<path d="M150 160 q40 0 34 -40 q-2 -12 -10 -6 q4 26 -26 30z"' + st(c) + '/>';
          f += '<path d="M40 112 h26 M40 124 h26 M134 112 h26 M134 124 h26" stroke="' + OL + '" stroke-width="3" stroke-linecap="round"/>';
          f += '<path d="M70 72 l8 -6 l8 6 M114 72 l8 -6 l8 6" fill="none" stroke="#9d93cc" stroke-width="4"/>';
        }
        break;
      case 'kotori':
        f += '<path d="M92 122 l8 ' + (full ? 14 : 9) + ' l8 -14z"' + st('#f2b632') + '/>';
        if (full) {
          b += '<path d="M92 54 q-6 -26 4 -30 q2 16 4 28 q4 -20 14 -22 q0 16 -8 26z"' + st('#e2566b') + '/>';
          f += '<path d="M40 120 q-18 20 6 34 q12 -10 14 -26z M160 120 q18 20 -6 34 q-12 -10 -14 -26z"' + st('#ff8fa3') + '/>';
        }
        break;
      case 'hana':
        var n = full ? 6 : 3;
        for (var i = 0; i < n; i++) {
          var a = (-90 + (i - (n - 1) / 2) * (full ? 34 : 40)) * Math.PI / 180;
          var x = 100 + Math.cos(a) * 64, y = 112 + Math.sin(a) * 64;
          b += '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="16" ry="22" transform="rotate(' + ((a * 180 / Math.PI) + 90).toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"' + st(i % 2 ? '#ff8fb1' : '#ffb3c9') + '/>';
        }
        if (full) f += '<circle cx="100" cy="52" r="10"' + st('#f2b632') + '/>';
        break;
      case 'pen':
        f += '<path d="M90 118 l10 ' + (full ? 14 : 8) + ' l10 -14z"' + st('#f29a32') + '/>';
        if (full) {
          b += '<path d="M42 110 q-22 30 -4 46 q10 -16 12 -34z M158 110 q22 30 4 46 q-10 -16 -12 -34z"' + st(c) + '/>';
          f += '<path d="M78 178 h18 M104 178 h18" stroke="#f29a32" stroke-width="9" stroke-linecap="round"/>';
        }
        break;
      case 'kujira':
        b += '<path d="M168 136 q24 -6 26 -30 q-14 8 -20 4 q-2 14 -14 18z"' + st(c) + '/>';
        if (full) {
          b += '<path d="M100 58 q-2 -14 0 -20 M100 40 q-14 -10 -22 -2 M100 40 q14 -10 22 -2" fill="none" stroke="#3aa0d8" stroke-width="5" stroke-linecap="round"/>';
          f += '<path d="M60 150 q40 14 80 0" fill="none" stroke="' + OL + '" stroke-width="3" opacity=".5"/>';
        }
        break;
      case 'ryu':
        b += '<path d="M76 66 l-6 ' + (full ? -28 : -14) + ' l18 18z M124 66 l6 ' + (full ? -28 : -14) + ' l-18 18z"' + st('#f2d27a') + '/>';
        if (full) {
          b += '<path d="M36 100 q-26 -18 -24 14 q12 -4 18 8 q4 -14 14 -10z M164 100 q26 -18 24 14 q-12 -4 -18 8 q-4 -14 -14 -10z"' + st('#5fb46e') + '/>';
          f += '<path d="M84 162 l8 -8 l8 8 l8 -8 l8 8" fill="none" stroke="#5fb46e" stroke-width="4"/>';
        }
        break;
      case 'kinoko':
        b += '<path d="M28 ' + (full ? 96 : 100) + ' Q100 ' + (full ? 10 : 34) + ' 172 ' + (full ? 96 : 100) + ' Q100 112 28 ' + (full ? 96 : 100) + 'z"' + st('#e0533d') + '/>';
        if (full) b += '<circle cx="72" cy="62" r="10" fill="#fff"/><circle cx="118" cy="50" r="13" fill="#fff"/><circle cx="148" cy="80" r="8" fill="#fff"/><circle cx="50" cy="86" r="6" fill="#fff"/>';
        break;
      case 'kame':
        b += '<path d="M30 140 Q36 ' + (full ? 60 : 80) + ' 100 ' + (full ? 58 : 76) + ' Q164 ' + (full ? 60 : 80) + ' 170 140z"' + st('#6fae5b') + '/>';
        if (full) {
          b += '<path d="M70 110 l14 -18 h32 l14 18 l-14 18 h-32z" fill="none" stroke="#3f7a35" stroke-width="4"/><path d="M42 124 l20 -10 M158 124 l-20 -10" stroke="#3f7a35" stroke-width="4"/>';
          f += '<ellipse cx="50" cy="176" rx="16" ry="10"' + st(c) + '/><ellipse cx="150" cy="176" rx="16" ry="10"' + st(c) + '/>';
        }
        break;
    }
    return { back: b, front: f };
  }

  /* たまご：もようで 育ちかたの ヒント（いちご＝てんてん、さかな＝なみ、はっぱ＝は、なし＝ほし） */
  function eggSVG(lean, crack, mood) {
    var tint = FOOD_TINT[lean] || '#fff3ee';
    var s = '<ellipse cx="100" cy="112" rx="62" ry="76"' + st(tint) + '/>';
    var p = '';
    if (lean === 'berry') for (var i = 0; i < 9; i++) p += '<circle cx="' + (66 + (i % 3) * 34 + (Math.floor(i / 3) % 2) * 14) + '" cy="' + (78 + Math.floor(i / 3) * 34) + '" r="6" fill="#e2566b"/>';
    else if (lean === 'fish') p += '<path d="M44 100 q14 -12 28 0 t28 0 t28 0 t28 0 M44 140 q14 -12 28 0 t28 0 t28 0 t28 0" fill="none" stroke="#3aa0d8" stroke-width="6" stroke-linecap="round"/>';
    else if (lean === 'leaf') p += '<path d="M70 96 q14 -18 28 0 q-14 10 -28 0z M110 140 q14 -18 28 0 q-14 10 -28 0z M64 150 q10 -14 22 0 q-10 8 -22 0z" fill="#5fb46e"/>';
    else p += '<path d="M100 70 l5 10 11 2 -8 8 2 11 -10 -5 -10 5 2 -11 -8 -8 11 -2z" fill="#f2b632"/><path d="M70 130 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z M128 120 l3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1z" fill="#f2b632"/>';
    s += '<g clip-path="url(#eggclip)">' + p + '</g>';
    if (crack > 0) s += '<path d="M62 92 l14 10 l10 -12 l12 14 l10 -10" fill="none" stroke="' + OL + '" stroke-width="4" stroke-linejoin="round"/>';
    if (crack > 1) s += '<path d="M120 150 l10 -8 l8 10 l10 -6" fill="none" stroke="' + OL + '" stroke-width="4" stroke-linejoin="round"/>';
    return '<defs><clipPath id="eggclip"><ellipse cx="100" cy="112" rx="58" ry="72"/></clipPath></defs>' + s +
      '<ellipse cx="76" cy="74" rx="10" ry="16" fill="#fff" opacity=".7"/>';
  }

  /* 絵：stage 0=たまご 1=あかちゃん 2=こども 3=おとな。spId は こども・おとなで つかう（あかちゃんは lean の色） */
  HM.petSVG = function (o) {
    o = o || {};
    var stage = o.stage || 0, mood = o.mood || 'normal';
    var inner = '';
    if (stage === 0) inner = eggSVG(o.lean || 'none', o.crack || 0);
    else if (stage === 1) {
      var tint = FOOD_TINT[o.lean] || '#fff3ee';
      inner = '<g transform="translate(100 128) scale(.8) translate(-100 -112)">' +
        '<ellipse cx="100" cy="120" rx="66" ry="58"' + st(tint) + '/><ellipse cx="100" cy="140" rx="34" ry="22" fill="#fff" opacity=".6"/>' +
        face(100, 112, mood, 1) + '<path d="M86 172 h10 M104 172 h10" stroke="' + OL + '" stroke-width="7" stroke-linecap="round"/></g>' +
        '<path d="M96 70 q4 -12 12 -8" fill="none" stroke="' + OL + '" stroke-width="4" stroke-linecap="round"/>';
    } else {
      var sp = SPECIES_BY[o.sp] || SPECIES[0], full = stage === 3;
      var ex = extras(sp, full);
      var sc = full ? 1 : 0.85;
      var bodyH = sp.id === 'kujira' ? '<ellipse cx="100" cy="128" rx="76" ry="52"' + st(sp.body) + '/>' :
        sp.id === 'pen' ? '<ellipse cx="100" cy="116" rx="58" ry="68"' + st(sp.body) + '/>' :
        '<ellipse cx="100" cy="120" rx="68" ry="62"' + st(sp.body) + '/>';
      inner = '<g transform="translate(100 120) scale(' + sc + ') translate(-100 -120)">' + ex.back + bodyH +
        (sp.id === 'pen' ? '<ellipse cx="100" cy="130" rx="44" ry="50" fill="' + sp.belly + '"/>' : '<ellipse cx="100" cy="146" rx="40" ry="26" fill="' + sp.belly + '"/>') +
        face(100, sp.id === 'kujira' ? 116 : 108, mood, 1) + ex.front + '</g>';
    }
    return '<svg class="pet-svg" viewBox="0 0 200 200" aria-hidden="true"' + (o.silhouette ? ' style="filter:brightness(0) opacity(.75)"' : '') + '>' + inner + '</svg>';
  };
  var SPECIES_BY = {};
  SPECIES.forEach(function (s) { SPECIES_BY[s.id] = s; });
  HM.PUCHI_SPECIES = SPECIES;
  HM.PUCHI_SPECIES_BY = SPECIES_BY;
})();
