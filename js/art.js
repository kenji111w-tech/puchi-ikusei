/* 竜の巣：竜の 絵（オリジナル・SVG で かく）。角・翼・色・目の 光で 種類を かき分ける */
(function () {
  'use strict';
  var HM = window.HM;
  var OL = '#0b0d10';

  /* 10種。food: none/berry/fish/leaf、style: tap/mix/idle（育て方の 条件）。id は 以前の 記録と 共通 */
  var SPECIES = [
    { id: 'mochi', name: '白磁竜', yomi: 'はくじりゅう', body: '#d9dcd6', belly: '#f2efe6', wing: '#8f978f', eye: '#6fd3ff', horn: 0, food: 'none', style: ['mix'], hint: ['餌を与えない', 'タップも放置もほどほど'], power: 1 },
    { id: 'pyon', name: '疾風竜', yomi: 'しっぷうりゅう', body: '#9fb7c9', belly: '#dfe8ee', wing: '#5d7486', eye: '#ffffff', horn: 3, food: 'none', style: ['tap'], hint: ['餌を与えない', 'とにかくタップ'], power: 2 },
    { id: 'suya', name: '月影竜', yomi: 'げっえいりゅう', body: '#4b4f7a', belly: '#8d90bd', wing: '#2b2d4d', eye: '#f2e27a', horn: 1, food: 'none', style: ['idle'], hint: ['餌を与えない', '放置が多い'], power: 2 },
    { id: 'kotori', name: '紅蓮竜', yomi: 'ぐれんりゅう', body: '#b8392b', belly: '#f0a35c', wing: '#6e1d16', eye: '#ffd25a', horn: 1, food: 'berry', style: ['tap'], hint: ['火竜果を好む', 'とにかくタップ'], power: 3 },
    { id: 'hana', name: '琥珀竜', yomi: 'こはくりゅう', body: '#c98a2e', belly: '#f2d28a', wing: '#7a4d14', eye: '#fff1b8', horn: 2, food: 'berry', style: ['mix', 'idle'], hint: ['火竜果を好む', 'タップは控えめ'], power: 3 },
    { id: 'pen', name: '氷牙竜', yomi: 'ひょうがりゅう', body: '#8fc9e6', belly: '#e6f6fd', wing: '#3d7ea3', eye: '#0b3a66', horn: 0, food: 'fish', style: ['tap'], hint: ['深海魚を好む', 'とにかくタップ'], power: 3 },
    { id: 'kujira', name: '深淵竜', yomi: 'しんえんりゅう', body: '#1f4f6e', belly: '#5fa8c7', wing: '#0f2a3d', eye: '#5ff2d0', horn: 3, food: 'fish', style: ['mix', 'idle'], hint: ['深海魚を好む', 'タップは控えめ'], power: 4 },
    { id: 'ryu', name: '翠嵐竜', yomi: 'すいらんりゅう', body: '#3f9a5f', belly: '#bfe3a0', wing: '#1f5a36', eye: '#ffe35a', horn: 1, food: 'leaf', style: ['tap'], hint: ['霊草を好む', 'とにかくタップ'], power: 4 },
    { id: 'kinoko', name: '苔岩竜', yomi: 'たいがんりゅう', body: '#6b6f52', belly: '#a9b07a', wing: '#3e4130', eye: '#c8ff7a', horn: 2, food: 'leaf', style: ['mix'], hint: ['霊草を好む', 'タップも放置もほどほど'], power: 4 },
    { id: 'kame', name: '古樹竜', yomi: 'こじゅりゅう', body: '#5a4632', belly: '#9c8a5a', wing: '#33271b', eye: '#7af0a0', horn: 2, food: 'leaf', style: ['idle'], hint: ['霊草を好む', '放置が多い'], power: 5 }
  ];
  var FOOD_GLOW = { none: '#8fa3b5', berry: '#ff6a3d', fish: '#3db3ff', leaf: '#5fdc7a' };

  function p(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }

  function eyes(cx, cy, w, mood, col, s) {
    var h = '';
    [-1, 1].forEach(function (k) {
      var x = cx + k * w;
      if (mood === 'sleep') h += '<path d="M' + (x - 7 * s) + ' ' + cy + ' q' + 7 * s + ' ' + 4 * s + ' ' + 14 * s + ' 0" fill="none" stroke="' + OL + '" stroke-width="' + 2.6 * s + '" stroke-linecap="round"/>';
      else {
        var tilt = mood === 'grumpy' ? -k * 3 * s : mood === 'happy' ? k * 1.5 * s : 0;
        h += '<path d="M' + (x - 8 * s) + ' ' + (cy + tilt) + ' L' + (x + 8 * s) + ' ' + (cy - tilt) + ' L' + (x + 4 * s) + ' ' + (cy + 5 * s) + ' L' + (x - 4 * s) + ' ' + (cy + 5 * s) + 'Z" fill="' + col + '"/>' +
          '<rect x="' + (x - 1.2 * s) + '" y="' + (cy - 1 * s) + '" width="' + 2.4 * s + '" height="' + 6 * s + '" fill="' + OL + '"/>';
      }
    });
    if (mood === 'grumpy') h += '<path d="M' + (cx + w + 18 * s) + ' ' + (cy - 22 * s) + ' l4 -8 l4 8 z" fill="#ff6f5e"/><path d="M' + (cx + w + 26 * s) + ' ' + (cy - 14 * s) + ' l4 -6 l4 6 z" fill="#ff6f5e"/>';
    return h;
  }
  function horns(type, cx, cy, s, col) {
    var h = '';
    [-1, 1].forEach(function (k) {
      var x = cx + k * 16 * s;
      if (type === 0) h += p('M' + x + ' ' + cy + ' L' + (x + k * 10 * s) + ' ' + (cy - 34 * s) + ' L' + (x + k * 12 * s) + ' ' + (cy + 2 * s) + 'Z', col);
      if (type === 1) h += p('M' + x + ' ' + cy + ' C' + (x + k * 6 * s) + ' ' + (cy - 30 * s) + ' ' + (x + k * 30 * s) + ' ' + (cy - 36 * s) + ' ' + (x + k * 36 * s) + ' ' + (cy - 22 * s) + ' C' + (x + k * 24 * s) + ' ' + (cy - 26 * s) + ' ' + (x + k * 14 * s) + ' ' + (cy - 14 * s) + ' ' + (x + k * 12 * s) + ' ' + (cy + 2 * s) + 'Z', col);
      if (type === 2) h += '<path d="M' + x + ' ' + cy + ' L' + (x + k * 8 * s) + ' ' + (cy - 30 * s) + ' M' + (x + k * 6 * s) + ' ' + (cy - 18 * s) + ' L' + (x + k * 20 * s) + ' ' + (cy - 28 * s) + ' M' + (x + k * 8 * s) + ' ' + (cy - 30 * s) + ' L' + (x + k * 2 * s) + ' ' + (cy - 40 * s) + '" stroke="' + col + '" stroke-width="' + 5 * s + '" stroke-linecap="round" fill="none"/>';
      if (type === 3) h += p('M' + (x - k * 4 * s) + ' ' + (cy - 4 * s) + ' L' + (x + k * 26 * s) + ' ' + (cy - 14 * s) + ' L' + (x + k * 10 * s) + ' ' + (cy + 6 * s) + 'Z', col);
    });
    return h;
  }
  function wing(k, cx, cy, s, col, big) {
    var w = (big ? 78 : 40) * s, hgt = (big ? 70 : 34) * s;
    var x0 = cx + k * 18 * s;
    return p('M' + x0 + ' ' + cy + ' L' + (x0 + k * w * 0.55) + ' ' + (cy - hgt) + ' L' + (x0 + k * w) + ' ' + (cy - hgt * 0.7) +
      ' L' + (x0 + k * w * 0.82) + ' ' + (cy - hgt * 0.2) + ' L' + (x0 + k * w * 0.62) + ' ' + (cy - hgt * 0.32) + ' L' + (x0 + k * w * 0.5) + ' ' + (cy + 6 * s) +
      ' L' + (x0 + k * w * 0.32) + ' ' + (cy - hgt * 0.1) + 'Z', col, ' opacity=".95"') +
      '<path d="M' + x0 + ' ' + cy + ' L' + (x0 + k * w * 0.55) + ' ' + (cy - hgt) + ' L' + (x0 + k * w) + ' ' + (cy - hgt * 0.7) + '" fill="none" stroke="' + OL + '" stroke-opacity=".5" stroke-width="' + 2.5 * s + '"/>';
  }

  /* 竜の からだ（stage 1 幼竜・2 若竜・3 成竜） */
  function dragon(sp, stage, mood, sil) {
    var s = stage === 1 ? 0.8 : stage === 2 ? 0.92 : 1;
    var body = sil ? '#262b33' : sp.body, belly = sil ? '#262b33' : sp.belly, wingC = sil ? '#1d2128' : sp.wing, eye = sil ? '#1d2128' : sp.eye;
    var cx = 100, base = 182;
    var h = '<ellipse cx="100" cy="186" rx="' + 56 * s + '" ry="8" fill="#000" opacity=".35"/>';
    // しっぽ
    h += p('M' + (cx + 20 * s) + ' ' + (base - 16 * s) + ' C' + (cx + 70 * s) + ' ' + (base - 4) + ' ' + (cx + 80 * s) + ' ' + (base - 40 * s) + ' ' + (cx + 62 * s) + ' ' + (base - 56 * s) +
      ' L' + (cx + 74 * s) + ' ' + (base - 50 * s) + ' C' + (cx + 92 * s) + ' ' + (base - 26 * s) + ' ' + (cx + 70 * s) + ' ' + (base + 2) + ' ' + (cx + 10 * s) + ' ' + (base - 4 * s) + 'Z', body);
    if (stage >= 2) { h += wing(-1, cx, base - 78 * s, s, wingC, stage === 3); h += wing(1, cx, base - 78 * s, s, wingC, stage === 3); }
    // からだ
    var bw = (stage === 1 ? 34 : 40) * s, top = base - (stage === 1 ? 70 : 92) * s;
    h += p('M' + (cx - bw) + ' ' + base + ' C' + (cx - bw - 6 * s) + ' ' + (base - 50 * s) + ' ' + (cx - 18 * s) + ' ' + top + ' ' + cx + ' ' + top + ' C' + (cx + 18 * s) + ' ' + top + ' ' + (cx + bw + 6 * s) + ' ' + (base - 50 * s) + ' ' + (cx + bw) + ' ' + base + 'Z', body);
    // おなかの 板
    for (var i = 0; i < 4; i++) {
      var yy = base - 8 * s - i * 13 * s, ww = (22 - i * 3) * s;
      h += '<rect x="' + (cx - ww) + '" y="' + (yy - 9 * s) + '" width="' + ww * 2 + '" height="' + 10 * s + '" rx="' + 3 * s + '" fill="' + belly + '"/>';
    }
    // うで・あし
    h += p('M' + (cx - bw + 4) + ' ' + base + ' l' + (-10 * s) + ' 0 l' + (4 * s) + ' ' + (-18 * s) + 'z', body) + p('M' + (cx + bw - 4) + ' ' + base + ' l' + (10 * s) + ' 0 l' + (-4 * s) + ' ' + (-18 * s) + 'z', body);
    // あたま
    var hy = top - (stage === 1 ? 20 : 14) * s, hw = (stage === 1 ? 36 : 30) * s;
    h += horns(sil ? 0 : sp.horn, cx, hy - 10 * s, s, sil ? '#1d2128' : wingC);
    h += p('M' + (cx - hw) + ' ' + (hy + 6 * s) + ' C' + (cx - hw) + ' ' + (hy - 26 * s) + ' ' + (cx + hw) + ' ' + (hy - 26 * s) + ' ' + (cx + hw) + ' ' + (hy + 6 * s) +
      ' L' + (cx + hw * 0.55) + ' ' + (hy + 30 * s) + ' L' + (cx - hw * 0.55) + ' ' + (hy + 30 * s) + 'Z', body);
    h += p('M' + (cx - hw * 0.5) + ' ' + (hy + 18 * s) + ' L' + (cx + hw * 0.5) + ' ' + (hy + 18 * s) + ' L' + (cx + hw * 0.4) + ' ' + (hy + 30 * s) + ' L' + (cx - hw * 0.4) + ' ' + (hy + 30 * s) + 'Z', belly);
    if (!sil) {
      h += '<circle cx="' + (cx - 6 * s) + '" cy="' + (hy + 23 * s) + '" r="' + 1.8 * s + '" fill="' + OL + '"/><circle cx="' + (cx + 6 * s) + '" cy="' + (hy + 23 * s) + '" r="' + 1.8 * s + '" fill="' + OL + '"/>';
      h += eyes(cx, hy + 2 * s, 13 * s, mood, eye, s);
      if (mood === 'happy' && stage >= 2) h += '<path d="M' + (cx - 4) + ' ' + (hy + 34 * s) + ' q4 8 0 14 q8 -4 6 -12z" fill="#ffb35c" opacity=".9"/>';
    }
    // 背の とげ
    for (var j = 0; j < 3; j++) {
      var ty = hy - 18 * s + j * 2, tx = cx - 6 * s + j * 6 * s;
      h += p('M' + (tx - 3 * s) + ' ' + (ty + 4) + ' l' + 3 * s + ' ' + (-9 * s) + ' l' + 3 * s + ' ' + 9 * s + 'z', sil ? '#1d2128' : wingC);
    }
    if (stage === 1) h += p('M54 186 l10 -16 l8 10 l10 -12 l8 18z', sil ? '#1d2128' : '#e8e2d2') + p('M118 186 l8 -14 l8 9 l10 -11 l6 16z', sil ? '#1d2128' : '#e8e2d2');
    return h;
  }

  function eggSVG(lean, crack, mood) {
    var g = FOOD_GLOW[lean || 'none'];
    var h = '<defs><radialGradient id="eg" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#4a5361"/><stop offset="1" stop-color="#1a1e25"/></radialGradient></defs>' +
      '<ellipse cx="100" cy="188" rx="48" ry="8" fill="#000" opacity=".35"/>' +
      '<path d="M100 36 C140 36 158 104 158 134 C158 166 132 186 100 186 C68 186 42 166 42 134 C42 104 60 36 100 36Z" fill="url(#eg)"/>';
    for (var r = 0; r < 5; r++) for (var c = 0; c < 4; c++) {
      var x = 62 + c * 22 + (r % 2) * 11, y = 80 + r * 20;
      h += '<path d="M' + (x - 9) + ' ' + y + ' q9 10 18 0" fill="none" stroke="#5a6472" stroke-width="2" opacity=".55"/>';
    }
    h += '<path d="M100 36 C140 36 158 104 158 134" fill="none" stroke="' + g + '" stroke-width="2" opacity=".5"/>';
    if (crack >= 1) h += '<path d="M70 112 l12 8 l8 -10 l12 12 l10 -8" fill="none" stroke="' + g + '" stroke-width="4" stroke-linejoin="round"/>';
    if (crack >= 2) h += '<path d="M92 150 l10 -10 l10 12 l14 -8" fill="none" stroke="' + g + '" stroke-width="4" stroke-linejoin="round"/><circle cx="100" cy="120" r="40" fill="' + g + '" opacity=".12"/>';
    return h;
  }

  /* o = { stage, lean, crack, sp, mood, silhouette } */
  HM.petSVG = function (o) {
    o = o || {};
    var stage = o.stage || 0, mood = o.mood || 'normal';
    var h = '<svg class="pet-svg" viewBox="0 0 200 200" aria-hidden="true">';
    if (stage === 0) h += eggSVG(o.lean, o.crack || 0, mood);
    else {
      var sp = SPECIES_BY[o.sp] || SPECIES[0];
      if (stage < 3 && !o.sp) sp = SPECIES[0];
      h += dragon(sp, stage, mood, !!o.silhouette);
    }
    return h + '</svg>';
  };
  var SPECIES_BY = {};
  SPECIES.forEach(function (s) { SPECIES_BY[s.id] = s; });
  HM.PUCHI_SPECIES = SPECIES;
  HM.PUCHI_SPECIES_BY = SPECIES_BY;
})();
