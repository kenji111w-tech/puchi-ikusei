/* 竜の巣：竜の 絵（オリジナル・SVG）。KYUPPO WORKS 設定書 v1 の 線（こげ茶 #5A3E2B・#000 なし）と ツヤ（左上の 白い だ円）で 描く。
 * 段階：0 卵（巣の 中）・1 幼竜（卵の から の 中）・2 若竜（巣の 上）・3 成竜（岩の 上・翼を ひろげる）
 * 顔（mood）：normal・happy・hungry（はらぺこ）・sleep（ねむい）・proud（えっへん）・sad（かなしい）・grumpy（夜に 起こされて 不機嫌）
 * 顔の 形は「顔の 座標」（目と目の まん中が 0,0・目は x=±15・下が +y）で 1回だけ 書き、段階ごとに 大きさを 変えて 使う（キュッポの リグと 同じ 考え方）。
 * 種類は 色・角・目の 色で かき分ける（体の 形・遊び・記録の id は 前と 同じ） */
(function () {
  'use strict';
  var HM = window.HM;
  var L = '#5A3E2B', INK = '#3A2630', MOUTH = '#B8404E', TONGUE = '#FF9AAE', CHEEK = '#F7A9B5', TEAR = '#7FD0FF', GOLD = '#E9B949';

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

  /* ---------- 小さな 道具 ---------- */
  function hx(c) { c = c.replace('#', ''); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mix(a, b, t) { var A = hx(a), B = hx(b); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(A[i] + (B[i] - A[i]) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function f(v) { return Math.round(v * 10) / 10; }
  function P(d, fill, o) {   // o: { w, s(stroke), op, cap }
    o = o || {};
    var st = o.s === false ? '' : ' stroke="' + (o.s || L) + '" stroke-width="' + (o.w || 3.4) + '" stroke-linejoin="round" stroke-linecap="round"';
    return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + st + (o.op != null ? ' opacity="' + o.op + '"' : '') + '/>';
  }
  function E(cx, cy, rx, ry) { return 'M' + f(cx - rx) + ',' + f(cy) + 'a' + f(rx) + ',' + f(ry) + ' 0 1,0 ' + f(2 * rx) + ',0a' + f(rx) + ',' + f(ry) + ' 0 1,0 ' + f(-2 * rx) + ',0Z'; }
  function gloss(cx, cy, rx, ry, op) { return '<ellipse cx="' + f(cx) + '" cy="' + f(cy) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="#fff" opacity="' + (op || 0.5) + '" transform="rotate(-36 ' + f(cx) + ' ' + f(cy) + ')"/>'; }
  function star(cx, cy, r, col) { return P('M' + cx + ',' + (cy - r) + 'Q' + (cx + r * 0.18) + ',' + (cy - r * 0.18) + ' ' + (cx + r) + ',' + cy + 'Q' + (cx + r * 0.18) + ',' + (cy + r * 0.18) + ' ' + cx + ',' + (cy + r) + 'Q' + (cx - r * 0.18) + ',' + (cy + r * 0.18) + ' ' + (cx - r) + ',' + cy + 'Q' + (cx - r * 0.18) + ',' + (cy - r * 0.18) + ' ' + cx + ',' + (cy - r) + 'Z', col || '#FFD23F', { w: 1.4 }); }
  // 顔の 座標 → 絵の 座標
  function T(cx, cy, s) { return function (x, y) { return f(cx + x * s) + ',' + f(cy + y * s); }; }

  /* ---------- 顔（竜の リグ）：目・まゆ・口・おまけ ---------- */
  function face(mood, cx, cy, s, eyeCol, sp) {
    var t = T(cx, cy, s), w = function (v) { return f(v * s); }, h = '';
    var ink = function (d, wd) { return P(d, null, { s: INK, w: w(wd || 3) }); };
    function eye(k, o) {   // 目：アイリス（種の 色）＋ たての ひとみ ＋ 光 2つ
      o = o || {};
      var x = k * 15, y = o.dy || 0, rx = (o.r || 7.6), ry = rx * 1.18, out = '';
      out += P(E(cx + x * s, cy + y * s, rx * s, ry * s), eyeCol, { s: INK, w: w(2.2) });
      out += P(E(cx + (x + (o.px || 0)) * s, cy + (y + (o.py || 0) + 0.5) * s, rx * 0.32 * s, ry * 0.78 * s), INK, { s: false });
      out += P(E(cx + (x + rx * 0.34) * s, cy + (y - ry * 0.42) * s, rx * 0.36 * s, rx * 0.36 * s), '#fff', { s: false });
      out += P(E(cx + (x - rx * 0.38) * s, cy + (y + ry * 0.45) * s, rx * 0.16 * s, rx * 0.16 * s), '#fff', { s: false });
      if (o.lid) out += P('M' + t(x - rx - 1.5, y - ry - 1.5) + 'L' + t(x + rx + 1.5, y - ry - 1.5) + 'L' + t(x + rx + 1.5, y + o.lid * k * 0 + o.lidY) + 'L' + t(x - rx - 1.5, y + o.lidY + o.lidTilt * k) + 'Z', o.skin, { s: false }) + ink('M' + t(x - rx - 0.5, y + o.lidY + o.lidTilt * k) + 'L' + t(x + rx + 0.5, y + o.lidY), 2.6);
      return out;
    }
    var both = function (fn) { return fn(-1) + fn(1); };
    var skin = sp ? sp.body : '#888';
    if (mood === 'happy') {
      h += both(function (k) { return ink('M' + t(k * 15 - 8, 2) + 'Q' + t(k * 15, -9) + ' ' + t(k * 15 + 8, 2), 3.6); });
      h += P('M' + t(-8, 19) + 'Q' + t(0, 33) + ' ' + t(8, 19) + 'Z', MOUTH, { s: INK, w: w(2.4) }) + P('M' + t(3, 19.5) + 'L' + t(5.5, 19.5) + 'L' + t(4.2, 23) + 'Z', '#fff', { s: false });
      h += both(function (k) { return P(E(cx + k * 24 * s, cy + 12 * s, 5 * s, 3 * s), CHEEK, { s: false, op: 0.55 }); });
    } else if (mood === 'hungry') {
      h += both(function (k) { return eye(k, { r: 8.4, py: -3 }) + P(E(cx + (k * 15 - 2) * s, cy - 1 * s, 1.6 * s, 1.6 * s), '#fff', { s: false }); });
      h += both(function (k) { return ink('M' + t(k * 9, -15) + 'Q' + t(k * 16, -20) + ' ' + t(k * 23, -15), 2.6); });
      h += P('M' + t(-8, 18) + 'Q' + t(0, 16) + ' ' + t(8, 18) + 'Q' + t(7, 31) + ' ' + t(0, 31) + 'Q' + t(-7, 31) + ' ' + t(-8, 18) + 'Z', MOUTH, { s: INK, w: w(2.4) });
      h += P(E(cx, cy + 27 * s, 4.6 * s, 2.8 * s), TONGUE, { s: false });
      h += P('M' + t(7, 25) + 'Q' + t(12, 33) + ' ' + t(9, 36) + 'Q' + t(5, 34) + ' ' + t(7, 25) + 'Z', TEAR, { s: L, w: w(1.2) });
    } else if (mood === 'sleep' || mood === 'sleepy') {
      h += both(function (k) { return ink('M' + t(k * 15 - 8, 1) + 'Q' + t(k * 15, 7) + ' ' + t(k * 15 + 8, 1), 3.2); });
      h += P(E(cx, cy + 23 * s, 2.6 * s, 3 * s), MOUTH, { s: INK, w: w(2) });
      h += P(E(cx + 10 * s, cy + 15 * s, 4.8 * s, 4.8 * s), '#CFEFFF', { s: '#8FD8FF', w: w(1.2), op: 0.75 }) + P(E(cx + 8.6 * s, cy + 13.4 * s, 1.4 * s, 1.4 * s), '#fff', { s: false });
    } else if (mood === 'proud') {
      h += both(function (k) { return eye(k, { r: 7.4, py: 1, lid: 1, lidY: -1.5, lidTilt: 0, skin: skin }); });
      h += both(function (k) { return ink('M' + t(k * 8, -14) + 'Q' + t(k * 15, -19) + ' ' + t(k * 23, -15), 2.6); });
      h += P('M' + t(-8, 20) + 'Q' + t(1, 27) + ' ' + t(9, 18) + 'Q' + t(2, 23) + ' ' + t(-8, 20) + 'Z', MOUTH, { s: INK, w: w(2.2) });
      h += both(function (k) { return P(E(cx + k * 9 * s, cy + 6 * s, 3.6 * s, 3.6 * s), '#E6E1EA', { s: false, op: 0.0 }); });
      h += P(E(cx - 20 * s, cy + 10 * s, 3.4 * s, 2.8 * s), '#DDD6E6', { s: L, w: w(1), op: 0.8 }) + P(E(cx - 26 * s, cy + 6 * s, 2.4 * s, 2 * s), '#DDD6E6', { s: L, w: w(1), op: 0.6 });
    } else if (mood === 'sad') {
      h += both(function (k) { return eye(k, { r: 6.4, dy: 2.5, py: 1 }); });
      h += both(function (k) { return ink('M' + t(k * 25, -8) + 'L' + t(k * 9, -14), 2.8); });
      h += ink('M' + t(-6, 26) + 'Q' + t(0, 20) + ' ' + t(6, 26), 2.6);
      h += P('M' + t(19, 10) + 'Q' + t(24, 19) + ' ' + t(19, 21) + 'Q' + t(14, 19) + ' ' + t(19, 10) + 'Z', TEAR, { s: L, w: w(1.1) });
    } else if (mood === 'grumpy') {
      h += both(function (k) { return eye(k, { r: 7.2, dy: 1, py: 2, lid: 1, lidY: -2.5, lidTilt: 3, skin: skin }); });
      h += both(function (k) { return ink('M' + t(k * 24, -16) + 'L' + t(k * 8, -10), 3.2); });
      h += ink('M' + t(-8, 25) + 'L' + t(-3, 22) + 'L' + t(0, 25) + 'L' + t(3, 22) + 'L' + t(8, 25), 2.6) + P('M' + t(-5.5, 23.6) + 'L' + t(-3.5, 28) + 'L' + t(-1.8, 24.4) + 'Z', '#fff', { s: INK, w: w(1) });
      h += P(E(cx - 4 * s, cy + 6 * s, 3 * s, 2.4 * s), '#BFB6C8', { s: L, w: w(0.9), op: 0.8 }) + P(E(cx + 4 * s, cy + 5 * s, 2.6 * s, 2 * s), '#BFB6C8', { s: L, w: w(0.9), op: 0.65 });
      var ax = cx + 28 * s, ay = cy - 24 * s, a = 4.4 * s;
      h += '<g stroke="#E8392E" stroke-width="' + w(2.4) + '" stroke-linecap="round" fill="none"><path d="M' + f(ax - a) + ',' + f(ay - a * 0.3) + 'q' + f(a * 0.7) + ',0 ' + f(a * 0.7) + ',' + f(-a * 0.7) + 'M' + f(ax + a) + ',' + f(ay - a * 0.3) + 'q' + f(-a * 0.7) + ',0 ' + f(-a * 0.7) + ',' + f(-a * 0.7) + 'M' + f(ax - a) + ',' + f(ay + a * 0.5) + 'q' + f(a * 0.7) + ',0 ' + f(a * 0.7) + ',' + f(a * 0.7) + 'M' + f(ax + a) + ',' + f(ay + a * 0.5) + 'q' + f(-a * 0.7) + ',0 ' + f(-a * 0.7) + ',' + f(a * 0.7) + '"/></g>';
    } else {
      h += both(function (k) { return eye(k, {}); });
      h += ink('M' + t(-6, 22) + 'Q' + t(-3, 25) + ' ' + t(0, 22) + 'Q' + t(3, 25) + ' ' + t(6, 22), 2.4);
    }
    return h;
  }

  /* ---------- 部品 ---------- */
  function horns(type, cx, cy, s, col, sil) {
    var h = '', o = { w: 3 * Math.max(0.7, s) };
    [-1, 1].forEach(function (k) {
      var x = cx + k * 17 * s, y = cy;
      if (type === 0) h += P('M' + f(x - k * 5 * s) + ',' + f(y) + 'L' + f(x + k * 9 * s) + ',' + f(y - 32 * s) + 'L' + f(x + k * 9 * s) + ',' + f(y + 2 * s) + 'Z', col, o);
      else if (type === 1) h += P('M' + f(x - k * 4 * s) + ',' + f(y) + 'C' + f(x + k * 2 * s) + ',' + f(y - 26 * s) + ' ' + f(x + k * 22 * s) + ',' + f(y - 34 * s) + ' ' + f(x + k * 34 * s) + ',' + f(y - 24 * s) +
        'C' + f(x + k * 22 * s) + ',' + f(y - 24 * s) + ' ' + f(x + k * 12 * s) + ',' + f(y - 14 * s) + ' ' + f(x + k * 10 * s) + ',' + f(y + 3 * s) + 'Z', col, o);
      else if (type === 2) h += P('M' + f(x - k * 3 * s) + ',' + f(y) + 'L' + f(x + k * 4 * s) + ',' + f(y - 22 * s) + 'L' + f(x - k * 2 * s) + ',' + f(y - 34 * s) + 'L' + f(x + k * 9 * s) + ',' + f(y - 24 * s) +
        'L' + f(x + k * 21 * s) + ',' + f(y - 30 * s) + 'L' + f(x + k * 12 * s) + ',' + f(y - 16 * s) + 'L' + f(x + k * 9 * s) + ',' + f(y + 3 * s) + 'Z', col, o);
      else h += P('M' + f(x - k * 2 * s) + ',' + f(y - 4 * s) + 'L' + f(x + k * 28 * s) + ',' + f(y - 16 * s) + 'L' + f(x + k * 20 * s) + ',' + f(y - 6 * s) + 'L' + f(x + k * 30 * s) + ',' + f(y + 2 * s) + 'L' + f(x + k * 8 * s) + ',' + f(y + 8 * s) + 'Z', col, o);
    });
    return h;
  }
  function wing(k, sx, sy, W, H, mem, bone, s) {
    var X = function (v) { return f(sx + k * v); };
    var wx = X(W * 0.42), wy = f(sy - H), t1x = X(W), t1y = f(sy - H * 0.72), t2x = X(W * 0.92), t2y = f(sy - H * 0.08), t3x = X(W * 0.55), t3y = f(sy + H * 0.22);
    var d = 'M' + f(sx) + ',' + f(sy) + 'L' + wx + ',' + wy + 'L' + t1x + ',' + t1y +
      'Q' + X(W * 0.8) + ',' + f(sy - H * 0.4) + ' ' + t2x + ',' + t2y + 'Q' + X(W * 0.66) + ',' + f(sy - H * 0.04) + ' ' + t3x + ',' + t3y +
      'Q' + X(W * 0.3) + ',' + f(sy + H * 0.02) + ' ' + f(sx) + ',' + f(sy + H * 0.3) + 'Z';
    return P(d, mem, { w: 3.2 * s + 0.4 }) +
      P('M' + wx + ',' + wy + 'L' + t2x + ',' + t2y + 'M' + wx + ',' + wy + 'L' + t3x + ',' + t3y, null, { s: bone, w: 2.4 * s + 0.4, op: 0.9 }) +
      P('M' + f(sx) + ',' + f(sy) + 'L' + wx + ',' + wy + 'L' + t1x + ',' + t1y, null, { s: bone, w: 3.6 * s + 0.6 }) +
      P(E(+wx, +wy, 2.2 * s + 0.8, 2.2 * s + 0.8), bone, { w: 1.6 });
  }
  function tail(cx, base, s, body, dark, len) {
    var a = cx + 18 * s, d = 'M' + f(a) + ',' + f(base - 22 * s) + 'C' + f(a + 40 * s * len) + ',' + f(base - 4 * s) + ' ' + f(a + 62 * s * len) + ',' + f(base - 14 * s) + ' ' + f(a + 66 * s * len) + ',' + f(base - 44 * s * len) +
      'C' + f(a + 58 * s * len) + ',' + f(base - 22 * s) + ' ' + f(a + 36 * s * len) + ',' + f(base + 4 * s) + ' ' + f(a - 6 * s) + ',' + f(base - 2 * s) + 'Z';
    var tx = a + 66 * s * len, ty = base - 44 * s * len;
    var spade = 'M' + f(tx) + ',' + f(ty - 12 * s) + 'L' + f(tx + 9 * s) + ',' + f(ty + 4 * s) + 'L' + f(tx) + ',' + f(ty + 1 * s) + 'L' + f(tx - 8 * s) + ',' + f(ty + 5 * s) + 'Z';
    return P(spade, dark, { w: 2.8 }) + P(d, body);
  }
  function nestBack(cy, rx) { return P(E(100, cy, rx, rx * 0.26), '#3A2A1E', { w: 3 }) + P(E(100, cy + 1, rx * 0.8, rx * 0.16), '#21170F', { s: false }); }
  function nestFront(cy, rx) {
    var h = P('M' + (100 - rx) + ',' + cy + 'Q' + (100 - rx) + ',' + f(cy + rx * 0.42) + ' 100,' + f(cy + rx * 0.44) + 'Q' + (100 + rx) + ',' + f(cy + rx * 0.42) + ' ' + (100 + rx) + ',' + cy + 'Q100,' + f(cy + rx * 0.2) + ' ' + (100 - rx) + ',' + cy + 'Z', '#7A5634', { w: 3.2 });
    for (var i = 0; i < 7; i++) {   // 小枝
      var x0 = 100 - rx + 6 + i * (rx * 2 - 12) / 6, y0 = cy + 4 + Math.sin(i * 1.7) * 3;
      h += P('M' + f(x0 - 10) + ',' + f(y0 + 2 + (i % 2) * 5) + 'Q' + f(x0) + ',' + f(y0 + 6 + (i % 3) * 3) + ' ' + f(x0 + 13) + ',' + f(y0 + (i % 2 ? 8 : 3)), null, { s: i % 2 ? '#A97F4E' : '#5C3F25', w: 2.4 });
    }
    h += P('M' + (100 - rx + 8) + ',' + f(cy + 3) + 'Q100,' + f(cy + rx * 0.22) + ' ' + (100 + rx - 8) + ',' + f(cy + 3), null, { s: '#D9B27A', w: 2, op: 0.7 });
    return h;
  }
  function ledge() {
    return P('M30,186Q34,170 62,168L140,166Q168,168 172,184Q170,196 140,197L60,198Q32,197 30,186Z', '#3E3A4A', { w: 3.2 }) +
      P('M40,175Q60,170 100,170Q140,169 162,175', null, { s: GOLD, w: 2, op: 0.55 }) +
      P('M60,186l10,-4M120,190l14,-5M88,192l6,-3', null, { s: '#2A2634', w: 2 }) + gloss(64, 174, 14, 3.2, 0.22);
  }

  /* ---------- 竜（stage 1 幼竜・2 若竜・3 成竜） ---------- */
  function dragon(sp, stage, mood, sil, bare) {
    var body = sil ? '#2B2838' : sp.body, belly = sil ? '#2B2838' : sp.belly, wingC = sil ? '#242130' : sp.wing, eye = sp.eye;
    var dark = sil ? '#242130' : mix(sp.body, '#1A1022', 0.38), bone = sil ? '#3A3550' : mix(sp.wing, '#1A1022', 0.35);
    var horn = sil ? '#2B2838' : mix(sp.belly, '#F3EBDD', 0.55);
    var Ls = sil ? '#3A3550' : L;
    var cx = 100, h = '';
    // 段階ごとの 形（頭の 大きさ・体・翼）
    var G = stage === 1 ? { s: 0.78, head: [100, 96, 40, 34], bodyR: [100, 152, 30, 27], base: 176, wing: [17, 14], tl: 0.55, arms: 1 }
      : stage === 2 ? { s: 0.9, head: [100, 80, 35, 30], bodyR: [100, 140, 33, 36], base: 178, wing: [46, 40], tl: 0.85, arms: 1 }
        : { s: 1, head: [100, 53, 28, 24], bodyR: [100, 132, 36, 42], base: 178, wing: [74, 80], tl: 1.08, arms: 1 };
    var s = G.s, HD = G.head, BR = G.bodyR, base = G.base;
    if (!sil) h += '<ellipse cx="100" cy="' + (base + 6) + '" rx="' + f(stage === 3 ? 70 : 52) + '" ry="' + (stage === 3 ? 14 : 9) + '" fill="' + (stage === 3 ? GOLD : '#F0C060') + '" opacity=".13"/>';
    if (!bare) h += stage === 3 ? ledge() : nestBack(base + 2, stage === 1 ? 56 : 64);
    h += '<ellipse cx="100" cy="' + (base + 2) + '" rx="' + f(46 * s) + '" ry="6" fill="#0E0A14" opacity=".35"/>';
    // しっぽ
    h += tail(cx, base, s, body, dark, G.tl).replace(new RegExp(L, 'g'), Ls);
    // 翼（体の うしろ）
    var wy = BR[1] - BR[3] * 0.55;
    var wm = sil ? wingC : mix(sp.wing, sp.body, 0.25);
    if (stage >= 2) { h += wing(-1, cx - 16, wy, G.wing[0], G.wing[1], wm, bone, s) + wing(1, cx + 16, wy, G.wing[0], G.wing[1], wm, bone, s); }
    else h += P('M' + (cx - 24) + ',' + f(wy + 4) + 'q-14,-12 -16,-4q2,6 12,10Z', wm, { w: 2.6, s: Ls }) + P('M' + (cx + 24) + ',' + f(wy + 4) + 'q14,-12 16,-4q-2,6 -12,10Z', wm, { w: 2.6, s: Ls });
    // あし
    [-1, 1].forEach(function (k) {
      var fx = cx + k * BR[2] * 0.62;
      h += P(E(fx, base - 4, 11 * s + 2, 8 * s + 1), body, { s: Ls }) + P('M' + f(fx - 6 * s) + ',' + f(base + 1) + 'l1.5,4M' + f(fx) + ',' + f(base + 2) + 'l0,4.5M' + f(fx + 6 * s) + ',' + f(base + 1) + 'l-1.5,4', null, { s: horn, w: 2.2 });
    });
    // からだ
    h += P(E(BR[0], BR[1], BR[2], BR[3]), body, { s: Ls });
    h += P('M' + f(BR[0] + BR[2] * 0.15) + ',' + f(BR[1] + BR[3] * 0.98) + 'A' + BR[2] + ',' + BR[3] + ' 0 0,0 ' + f(BR[0] + BR[2]) + ',' + BR[1] + 'L' + f(BR[0] + BR[2] * 0.6) + ',' + BR[1] + 'Z', dark, { s: false, op: 0.35 });
    // おなかの 板
    var pr = BR[2] * 0.58, ph = BR[3] * 0.82;
    h += P(E(BR[0], BR[1] + BR[3] * 0.1, pr, ph), belly, { s: Ls, w: 2.6 });
    for (var i = 1; i < 4; i++) { var yy = BR[1] + BR[3] * 0.1 - ph + i * ph * 2 / 4, ww = pr * Math.sqrt(1 - Math.pow((yy - BR[1] - BR[3] * 0.1) / ph, 2)); h += P('M' + f(BR[0] - ww + 2) + ',' + f(yy) + 'Q' + BR[0] + ',' + f(yy + 3) + ' ' + f(BR[0] + ww - 2) + ',' + f(yy), null, { s: sil ? Ls : mix(sp.belly, sp.body, 0.5), w: 1.8 }); }
    if (!sil) h += gloss(BR[0] - BR[2] * 0.42, BR[1] - BR[3] * 0.42, BR[2] * 0.22, BR[3] * 0.12, 0.4);
    // うで
    [-1, 1].forEach(function (k) {
      var ax = BR[0] + k * BR[2] * 0.72, ay = BR[1] - BR[3] * 0.05;
      h += P('M' + f(ax) + ',' + f(ay - 10 * s) + 'Q' + f(ax + k * 8 * s) + ',' + f(ay + 8 * s) + ' ' + f(ax - k * 4 * s) + ',' + f(ay + 16 * s) + 'Q' + f(ax - k * 10 * s) + ',' + f(ay + 8 * s) + ' ' + f(ax - k * 6 * s) + ',' + f(ay - 6 * s) + 'Z', body, { s: Ls, w: 3 });
    });
    // 首（成竜）：うしろに たてがみの とげ
    if (stage === 3) for (var m = 0; m < 3; m++) h += P('M' + (cx - 16 - m * 4) + ',' + (96 + m * 7) + 'l-12,-6l10,-4Z', dark, { s: Ls, w: 2.2 }) + P('M' + (cx + 16 + m * 4) + ',' + (96 + m * 7) + 'l12,-6l-10,-4Z', dark, { s: Ls, w: 2.2 });
    if (stage === 3) h += P('M' + (cx - 15) + ',' + f(BR[1] - BR[3] + 12) + 'Q' + (cx - 14) + ',' + f(HD[1] + 18) + ' ' + (cx - 12) + ',' + f(HD[1] + 12) + 'L' + (cx + 12) + ',' + f(HD[1] + 12) + 'Q' + (cx + 14) + ',' + f(HD[1] + 18) + ' ' + (cx + 15) + ',' + f(BR[1] - BR[3] + 12) + 'Z', body, { s: Ls }) +
      P('M' + (cx - 7) + ',' + f(BR[1] - BR[3] + 14) + 'L' + (cx - 6) + ',' + f(HD[1] + 18) + 'L' + (cx + 6) + ',' + f(HD[1] + 18) + 'L' + (cx + 7) + ',' + f(BR[1] - BR[3] + 14) + 'Z', belly, { s: false });
    // あたま：角 → 頭 → 背の とげ → 鼻づら → 顔
    var hs = HD[2] / 31;
    h += horns(sil ? 0 : sp.horn, HD[0], HD[1] - HD[3] * 0.55, hs * (stage === 1 ? 0.6 : stage === 2 ? 0.85 : 1.25), horn, sil).replace(new RegExp(L, 'g'), Ls);
    for (var j = -1; j <= 1; j++) h += P('M' + f(HD[0] + j * 8 * hs - 4 * hs) + ',' + f(HD[1] - HD[3] + 3 + Math.abs(j) * 3) + 'l' + f(4 * hs) + ',' + f(-9 * hs + Math.abs(j) * 3) + 'l' + f(4 * hs) + ',' + f(9 * hs - Math.abs(j) * 3) + 'Z', dark, { s: Ls, w: 2.2 });
    var hx0 = HD[0], hy0 = HD[1], rx = HD[2], ry = HD[3];
    // 頭：上は まるく、ほほは ふくらみ、下に 鼻づら
    h += P('M' + f(hx0 - rx) + ',' + f(hy0 + ry * 0.15) + 'C' + f(hx0 - rx) + ',' + f(hy0 - ry * 1.15) + ' ' + f(hx0 + rx) + ',' + f(hy0 - ry * 1.15) + ' ' + f(hx0 + rx) + ',' + f(hy0 + ry * 0.15) +
      'C' + f(hx0 + rx) + ',' + f(hy0 + ry * 0.75) + ' ' + f(hx0 + rx * 0.6) + ',' + f(hy0 + ry * 1.05) + ' ' + f(hx0) + ',' + f(hy0 + ry * 1.05) +
      'C' + f(hx0 - rx * 0.6) + ',' + f(hy0 + ry * 1.05) + ' ' + f(hx0 - rx) + ',' + f(hy0 + ry * 0.75) + ' ' + f(hx0 - rx) + ',' + f(hy0 + ry * 0.15) + 'Z', body, { s: Ls });
    // ほほの とげ（ひれ）
    [-1, 1].forEach(function (k) { h += P('M' + f(hx0 + k * rx * 0.96) + ',' + f(hy0 + ry * 0.05) + 'l' + f(k * 9 * hs) + ',' + f(3 * hs) + 'l' + f(-k * 7 * hs) + ',' + f(6 * hs) + 'Z', dark, { s: Ls, w: 2.2 }); });
    // 鼻づら
    h += P(E(hx0, hy0 + ry * 0.62, rx * 0.56, ry * 0.4), belly, { s: false, op: sil ? 1 : 0.9 });
    if (!sil) {
      h += gloss(hx0 - rx * 0.48, hy0 - ry * 0.5, rx * 0.26, ry * 0.15, 0.5);
      h += P(E(hx0 - 4.5 * hs, hy0 + ry * 0.45, 1.5 * hs, 1.2 * hs), INK, { s: false }) + P(E(hx0 + 4.5 * hs, hy0 + ry * 0.45, 1.5 * hs, 1.2 * hs), INK, { s: false });
      var fs = rx / 31 * 0.95;
      h += face(mood || 'normal', hx0, hy0 - ry * 0.12, fs, eye, sp);
      if (mood === 'proud' && stage >= 2) h += star(hx0 + rx + 12, hy0 - ry - 2, 7) + star(hx0 - rx - 14, hy0 - 6, 4.5);
      if (mood === 'happy' && stage >= 2) h += P('M' + (cx + rx + 6) + ',' + f(hy0 + 4) + 'q5,-9 11,-2q-2,8 -11,2Z', '#FF8A5C', { w: 1.6, op: 0.9 });
    }
    if (stage === 1 && !bare) {   // 卵の から（下半分）
      h += P('M44,166L54,150L64,162L76,146L88,160L100,147L112,160L124,146L136,162L146,150L156,166Q156,192 100,193Q44,192 44,166Z', '#E8E0CF', { s: sil ? Ls : L }) + gloss(64, 172, 8, 4, 0.4);
    }
    if (stage <= 2 && !bare) h += nestFront(base + 2, stage === 1 ? 56 : 64);
    return h;
  }

  function eggSVG(lean, crack) {
    var g = FOOD_GLOW[lean || 'none'];
    var shell = mix('#3D4656', g, 0.12);
    var h = '<ellipse cx="100" cy="186" rx="60" ry="12" fill="' + g + '" opacity=".14"/>' + nestBack(178, 64) +
      '<ellipse cx="100" cy="180" rx="40" ry="6" fill="#0E0A14" opacity=".4"/>';
    var egg = 'M100,40C136,40 150,104 150,132C150,164 128,184 100,184C72,184 50,164 50,132C50,104 64,40 100,40Z';
    h += P(egg, shell, { w: 3.6 });
    h += P('M58,150C66,174 88,183 100,183C122,183 140,172 147,146C138,160 120,170 100,170C82,170 66,162 58,150Z', '#1A1022', { s: false, op: 0.3 });
    for (var r = 0; r < 5; r++) for (var c = 0; c < 4; c++) {   // うろこ
      var x = 67 + c * 22 + (r % 2) * 11 - (r % 2 && c === 3 ? 66 : 0), y = 78 + r * 20;
      if (r === 0 && (c === 0 || c === 3)) continue;
      h += P('M' + (x - 9) + ',' + y + 'q9,10 18,0', null, { s: mix(shell, '#F3EBDD', 0.25), w: 2, op: 0.6 });
    }
    h += P('M100,40C136,40 150,104 150,132', null, { s: g, w: 2.4, op: 0.7 });
    h += P('M84,96l16,-10l16,10l-16,10Z', null, { s: g, w: 2.2, op: 0.55 }) + P(E(100, 96, 2.6, 2.6), g, { s: false, op: 0.8 });
    if (crack >= 1) h += P('M68,118l12,8l8,-10l12,12l10,-8', null, { s: g, w: 4 }) + P('M68,118l12,8l8,-10l12,12l10,-8', null, { s: '#fff', w: 1.4, op: 0.7 });
    if (crack >= 2) h += '<circle cx="100" cy="122" r="44" fill="' + g + '" opacity=".14"/>' + P('M92,150l10,-10l10,12l14,-8', null, { s: g, w: 4 }) + P('M92,150l10,-10l10,12l14,-8', null, { s: '#fff', w: 1.4, op: 0.7 }) + star(132, 64, 6, '#FFF1B8');
    h += gloss(78, 78, 13, 8, 0.5) + gloss(70, 96, 3, 2, 0.4);
    h += nestFront(178, 64);
    return h;
  }

  /* o = { stage, lean, crack, sp, mood, silhouette, bare(地面なし) } */
  HM.petSVG = function (o) {
    o = o || {};
    var stage = o.stage || 0, mood = o.mood || 'normal';
    var h = '<svg class="pet-svg" viewBox="0 0 200 200" aria-hidden="true" data-mood="' + (stage === 0 ? 'egg' : mood) + '">';
    if (stage === 0) h += eggSVG(o.lean, o.crack || 0);
    else {
      var sp = SPECIES_BY[o.sp] || SPECIES[0];
      if (stage < 3 && !o.sp) sp = SPECIES[0];
      var dg = dragon(sp, stage, mood, !!o.silhouette, !!o.bare || !!o.silhouette);
      h += stage === 3 ? '<g transform="translate(8,15) scale(.92)">' + dg + '</g>' : dg;   // 成竜は 角と 翼が 枠に かからないように 少し 小さく
    }
    return h + '</svg>';
  };
  /* 小さな 竜の 顔（今日の試練の 見守り役）：頭だけ */
  HM.petHeadSVG = function (spId, mood) {
    var sp = SPECIES_BY[spId] || SPECIES[0];
    var s = dragon(sp, 1, mood, false, true);
    return '<svg class="pet-head" viewBox="50 44 100 100" aria-hidden="true" data-mood="' + mood + '">' + s + '</svg>';
  };
  /* 竜の 巣の 背景（洞窟・窓の 空・光る 結晶）。昼と 夜は CSS（body.night）で 切りかえ */
  HM.nestBG = function () {
    var cr = function (x, y, s, c) { return P('M' + x + ',' + y + 'l' + 5 * s + ',' + 14 * s + 'l-' + 5 * s + ',' + 10 * s + 'l-' + 5 * s + ',-' + 10 * s + 'Z', c, { s: '#1C2A3A', w: 1.4 }) + P('M' + (x - 2 * s) + ',' + (y + 8 * s) + 'l2,-4', null, { s: '#fff', w: 1.2, op: 0.7 }); };
    return '<svg class="nest-bg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
      '<rect width="400" height="300" fill="#1B1726"/>' +
      '<g class="bg-day"><path d="M120,0L120,90Q200,10 280,90L280,0Z" fill="#6E8FB8" opacity=".0"/></g>' +
      // 洞窟の 口（窓）：昼は 空、夜は 星
      '<path d="M128,170L128,96Q132,30 200,26Q268,30 272,96L272,170Z" class="win"/>' +
      '<g class="bg-day"><circle cx="236" cy="70" r="16" fill="#FFE7A8"/><circle cx="236" cy="70" r="26" fill="#FFE7A8" opacity=".2"/><path d="M150,130Q180,112 210,126Q236,108 262,124L262,170L150,170Z" fill="#7C9A8E" opacity=".7"/></g>' +
      '<g class="bg-night"><path d="M240,58a14,14 0 1,0 10,24a11,11 0 1,1 -10,-24Z" fill="#E9E2C0"/>' +
      [[160, 60], [184, 44], [212, 82], [176, 92], [256, 104], [150, 110], [226, 46]].map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i % 3 ? 1.2 : 1.8) + '" fill="#F3EBDD" class="tw" style="animation-delay:' + (i * 0.37) + 's"/>'; }).join('') + '</g>' +
      P('M128,170L128,96Q132,30 200,26Q268,30 272,96L272,170', null, { s: '#4A3F5C', w: 6 }) +
      // 岩の 壁
      '<path d="M0,0L400,0L400,210L0,210Z M128,170L128,96Q132,30 200,26Q268,30 272,96L272,170Z" fill="#2A2338" fill-rule="evenodd"/>' +
      '<path d="M0,40Q40,30 70,60Q90,90 60,120Q30,140 0,130Z" fill="#332A44"/><path d="M400,30Q350,40 330,80Q320,120 360,140Q390,150 400,140Z" fill="#332A44"/>' +
      // つらら石
      '<path d="M40,0l10,34l10,-34ZM88,0l6,22l6,-22ZM300,0l9,30l9,-30ZM344,0l6,20l6,-20Z" fill="#3A3150"/>' +
      // 光る 結晶（青緑）
      '<g class="crys">' + cr(52, 150, 1.4, '#3FB8A8') + cr(66, 160, 1, '#5FD8C8') + cr(336, 146, 1.5, '#3FB8A8') + cr(352, 158, 1, '#7FE8D8') + '</g>' +
      // 床
      '<path d="M0,196Q100,184 200,186Q300,184 400,196L400,300L0,300Z" fill="#231D2E"/>' +
      '<path d="M0,196Q100,184 200,186Q300,184 400,196" fill="none" stroke="#E9B949" stroke-opacity=".25" stroke-width="2"/>' +
      '<ellipse cx="200" cy="232" rx="150" ry="40" fill="#E9B949" opacity=".08"/>' +
      '</svg>';
  };
  /* 餌の 絵（火竜果・深海魚・霊草）。線と ツヤは 竜と 同じ */
  HM.foodSVG = function (kind) {
    var b = '';
    if (kind === 'berry') b = P('M24,14Q30,6 34,10Q30,12 27,16Z', '#4F9E55', { w: 2 }) + P(E(24, 29, 15, 14), '#E8392E', { w: 2.6 }) + P('M24,18Q20,26 24,30Q28,26 24,18Z', '#FFB347', { s: false, op: 0.9 }) + gloss(17, 23, 4.4, 2.6, 0.55);
    else if (kind === 'fish') b = P('M8,26Q20,12 34,24L42,16L42,36L34,28Q20,40 8,26Z', '#2F8FE0', { w: 2.6 }) + P(E(15, 24, 2.2, 2.2), INK, { s: false }) + P('M14,14Q10,6 6,8', null, { s: '#7FD0FF', w: 1.8 }) + P(E(6, 8, 2.6, 2.6), '#CFF4FF', { s: false }) + gloss(18, 21, 5, 2, 0.5);
    else b = P('M24,42Q22,30 24,20', null, { w: 2.6 }) + P('M24,26Q10,24 10,12Q22,12 24,26Z', '#5FDC7A', { w: 2.4 }) + P('M24,22Q36,20 38,8Q26,8 24,22Z', '#4F9E55', { w: 2.4 }) + P(E(24, 16, 3, 3), '#EFFFC8', { s: false }) + gloss(15, 16, 3, 1.6, 0.5);
    return '<svg viewBox="0 0 48 48" class="food-svg" aria-hidden="true">' + b + '</svg>';
  };
  var SPECIES_BY = {};
  SPECIES.forEach(function (s) { SPECIES_BY[s.id] = s; });
  HM.PUCHI_SPECIES = SPECIES;
  HM.PUCHI_SPECIES_BY = SPECIES_BY;
  HM.PUCHI_MOODS = ['normal', 'happy', 'hungry', 'sleep', 'proud', 'sad', 'grumpy'];
})();
