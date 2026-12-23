/* 竜の巣（ぷちぷち育成）：タップと放置で 魔素を ため、竜を 卵から 成竜まで 育てる。図鑑 10種 */
(function () {
  'use strict';
  var HM = window.HM, $ = HM.$;
  var SP = HM.PUCHI_SPECIES, SPB = HM.PUCHI_SPECIES_BY;

  /* ---------- 育つ速さの 数字（ここだけ変えれば 調整できる。tools/sim_growth.py で 確かめる） ----------
     見込み（1秒4タップ・強化は安い順に買う）：1頭目は 触って遊べば 約6分、放置だけなら 7.5時間（毎秒2×27,000秒）で 成竜。
     2〜4頭目は 加護と強化で 1頭目より速い（約3〜5分）。卵は 育てた数ごとに 大きくなり（×2.3、9頭ぶんまで）、
     図鑑10種は 1日3回（計20分）遊んで 約2.5日、1日2回（計10分）で 約5日、1日1回10分なら 約7日。 */
  var C = {
    EXP: [0, 100, 3000, 54000],       // 1頭目：卵→幼竜 100、→若竜 3,000、→成竜 54,000（育ちポイント＝ためた 魔素）
    EGG_GROW: 2.3, EGG_GROW_MAX: 9,   // 次の卵は 必要な育ちが ×2.3（育てた数 9頭ぶん まで。10頭目 以降は 同じ）
    STAGES: ['竜の卵', '幼竜', '若竜', '成竜'],
    TAP: 1,                           // 1タップ = (1 + 爪Lv) × 1.08^爪Lv × 加護
    TAP_GROW: 1.08,
    IDLE: 2,                          // 放置 1秒 = (2 + 2 × 巣Lv) × 1.1^巣Lv × 加護
    IDLE_STEP: 2, IDLE_GROW: 1.1,
    BLESS_DEX: 0.2, BLESS_RAISED: 0.05, // 竜の加護：図鑑 1種ごと +20%、育てた 1頭ごと +5%（ずっと 続く 倍率）
    AWAY_MAX: 8 * 3600,               // とじている あいだは 8じかんぶん まで
    AWAY_SHOW: 60,                    // 60びょう いじょう はなれていたら「おかえり！」
    LUCK_STEP: 0.03, LUCK_X: 10,      // 会心：1レベルごとに 3% で 10倍
    UPS: {
      tap: { name: '爪を研ぐ', desc: 'タップの魔素 ×(1+Lv)×1.08^Lv', base: 100, rate: 1.3, max: 60 },
      idle: { name: '巣を広げる', desc: '放置の魔素 ×(1+Lv)×1.1^Lv', base: 200, rate: 1.3, max: 60 },
      luck: { name: '宝物庫', desc: '会心（10倍）の確率 +3%', base: 300, rate: 1.9, max: 10 }
    },
    FOODS: {
      berry: { name: '火竜果', mark: '▲', color: '#ff6a3d' },
      fish: { name: '深海魚', mark: '〜', color: '#3db3ff' },
      leaf: { name: '霊草', mark: '♣', color: '#5fdc7a' }
    },
    FOOD_BASE: 30, FOOD_RATE: 1.25,   // 餌の値段 = 30 × 1.25^この竜に与えた数
    FOOD_EXP: 15, FOOD_EXP_RATE: 0.04, // 餌 1つで 育ち +（次の段階までの 4%・最低 15）。タップ／放置の 割合には 入らない
    TAP_STYLE: 0.65, IDLE_STYLE: 0.3, // タップの わりあい 65% いじょう＝タップ型、30% いか＝のんびり型、あいだ＝ほどほど
    NIGHT: [20, 6],                   // よる 20じ〜6じは ねている
    NAME_MAX: 8,
    HINT1: 1, HINT2: 3                // 図鑑：そだてた かずが 1で ヒント1、3で ヒント2
  };

  /* ---------- 保存（hima.v1 の games.puchi.extra に JSON 文字列で） ---------- */
  function newPet() { return { stage: 0, exp: 0, tapExp: 0, idleExp: 0, food: { berry: 0, fish: 0, leaf: 0 }, name: '', sp: '', born: Date.now() }; }
  function fresh() { return { v: 2, wallet: 0, total: 0, lastSeen: Date.now(), up: { tap: 0, idle: 0, luck: 0 }, pet: newPet(), dex: {}, raised: 0, fed: {}, taps: 0, lastFood: '', bestTap: 0, crits: 0 }; }
  function n(v, d, min, max) { v = typeof v === 'number' && isFinite(v) ? v : d; return Math.max(min, Math.min(max, v)); }
  function load() {
    var raw = HM.store.getExtra('puchi', 'state', '');
    var d = null;
    try { d = typeof raw === 'string' && raw ? JSON.parse(raw) : null; } catch (e) { d = null; }
    var s = fresh();
    if (!d || typeof d !== 'object') return s;
    s.wallet = n(d.wallet, 0, 0, 1e18);
    s.total = n(d.total, s.wallet, 0, 1e18);
    s.bestTap = n(d.bestTap, 0, 0, 1e18);
    s.crits = Math.floor(n(d.crits, 0, 0, 1e12));
    s.lastSeen = n(d.lastSeen, Date.now(), 0, 1e15);
    if (d.up && typeof d.up === 'object') for (var k in C.UPS) s.up[k] = Math.floor(n(d.up[k], 0, 0, C.UPS[k].max));
    var p = d.pet && typeof d.pet === 'object' ? d.pet : {};
    s.pet.stage = Math.floor(n(p.stage, 0, 0, 3));
    s.pet.exp = n(p.exp, 0, 0, 1e18);
    s.pet.tapExp = n(p.tapExp, 0, 0, 1e18);
    s.pet.idleExp = n(p.idleExp, 0, 0, 1e18);
    if (p.food && typeof p.food === 'object') for (var f in C.FOODS) s.pet.food[f] = Math.floor(n(p.food[f], 0, 0, 1e6));
    s.pet.name = typeof p.name === 'string' ? p.name.slice(0, C.NAME_MAX) : '';
    s.pet.sp = typeof p.sp === 'string' && SPB[p.sp] ? p.sp : '';
    s.pet.born = n(p.born, Date.now(), 0, 1e15);
    if (s.pet.stage === 3 && !s.pet.sp) s.pet.stage = 2;
    if (d.dex && typeof d.dex === 'object') {
      for (var id in d.dex) if (SPB[id] && d.dex[id] && typeof d.dex[id] === 'object') {
        s.dex[id] = { n: Math.floor(n(d.dex[id].n, 1, 1, 1e6)), name: typeof d.dex[id].name === 'string' ? d.dex[id].name.slice(0, C.NAME_MAX) : '', d: HM.isDate(d.dex[id].d) ? d.dex[id].d : HM.today() };
      }
    }
    s.raised = Math.floor(n(d.raised, 0, 0, 1e6));
    if (d.fed && typeof d.fed === 'object') for (var g in C.FOODS) if (d.fed[g] === true) s.fed[g] = true;
    s.taps = Math.floor(n(d.taps, 0, 0, 1e12));
    s.lastFood = C.FOODS[d.lastFood] ? d.lastFood : '';
    return s;
  }
  var S = load();
  function save() {
    S.lastSeen = Date.now();
    HM.store.setExtra('puchi', 'state', JSON.stringify(S));
  }
  var shared = '';
  function shareExtras() {
    var k = Object.keys(S.dex).length + '|' + S.raised + '|' + petLabel();
    if (k === shared) return;
    shared = k;
    HM.store.setExtra('puchi', 'dex', Object.keys(S.dex).length);
    HM.store.setExtra('puchi', 'raised', S.raised);
    HM.store.setExtra('puchi', 'now', petLabel());
  }

  /* ---------- 計算（指数で 伸びる） ---------- */
  function bless() { return 1 + C.BLESS_DEX * Object.keys(S.dex).length + C.BLESS_RAISED * S.raised; }
  function idleRate() { return (C.IDLE + C.IDLE_STEP * S.up.idle) * Math.pow(C.IDLE_GROW, S.up.idle) * bless(); }
  function tapGain() { return Math.max(1, Math.round((C.TAP + S.up.tap) * Math.pow(C.TAP_GROW, S.up.tap) * bless())); }
  function price(kind) {
    if (C.FOODS[kind]) return Math.round(C.FOOD_BASE * Math.pow(C.FOOD_RATE, foodCount()));
    var u = C.UPS[kind];
    var v = u.base * Math.pow(u.rate, S.up[kind]);
    return v < 1000 ? Math.round(v) : v < 1e6 ? Math.round(v / 10) * 10 : Math.round(v / 1000) * 1000;
  }
  /* 段階 i に なるのに 必要な 育ち（育てた数で 大きくなる） */
  function need(i) { return Math.round(C.EXP[i] * Math.pow(C.EGG_GROW, Math.min(S.raised, C.EGG_GROW_MAX))); }
  function foodExp() { var a = need(Math.min(3, S.pet.stage + 1)) - need(S.pet.stage); return Math.max(C.FOOD_EXP, Math.round(a * C.FOOD_EXP_RATE)); }
  function rateTxt() { var r = idleRate(); return r < 100 ? (Math.round(r * 10) / 10).toFixed(1) : big(r); }
  /* 大きな 数：1万 以上は 万・億・兆 */
  function big(v) {
    v = Math.floor(v);
    if (v < 10000) return v.toLocaleString('ja-JP');
    var U = [['京', 1e16], ['兆', 1e12], ['億', 1e8], ['万', 1e4]];
    for (var i = 0; i < U.length; i++) if (v >= U[i][1]) { var x = v / U[i][1]; return (x < 10 ? x.toFixed(2) : x < 100 ? x.toFixed(1) : Math.floor(x).toLocaleString('ja-JP')) + U[i][0]; }
    return String(v);
  }
  function foodCount() { var f = S.pet.food; return f.berry + f.fish + f.leaf; }
  /* いちばん 多く あげた エサ（同じなら さいごに あげた ほう）。1こも なければ none */
  function lean(p) {
    p = p || S.pet;
    var best = 'none', bn = 0;
    ['berry', 'fish', 'leaf'].forEach(function (k) {
      var c = p.food[k];
      if (c > bn || (c === bn && c > 0 && k === S.lastFood)) { best = k; bn = c; }
    });
    return best;
  }
  function style(p) {
    p = p || S.pet;
    var t = p.tapExp + p.idleExp;
    if (t <= 0) return 'mix';
    var r = p.tapExp / t;
    return r >= C.TAP_STYLE ? 'tap' : r <= C.IDLE_STYLE ? 'idle' : 'mix';
  }
  function speciesFor(food, sty) {
    for (var i = 0; i < SP.length; i++) if (SP[i].food === food && SP[i].style.indexOf(sty) >= 0) return SP[i].id;
    return 'mochi';
  }
  /* こども からは いまの 育ちかたで 見た目が きまる（おとなに なったとき 決定） */
  function curSpecies() { return S.pet.sp || speciesFor(lean(), style()); }
  function petLabel() {
    var p = S.pet;
    var nm = p.name || (p.stage >= 3 ? SPB[p.sp].name : C.STAGES[p.stage]);
    return nm + (p.stage > 0 && p.stage < 3 ? '（' + C.STAGES[p.stage] + '）' : '');
  }
  var fakeHour = typeof window.__PUCHI_HOUR === 'number' ? window.__PUCHI_HOUR : null; // テスト用
  function hour() { return fakeHour !== null ? fakeHour : new Date().getHours(); }
  function isNight() { var h = hour(); return h >= C.NIGHT[0] || h < C.NIGHT[1]; }

  /* ぷちを ふやす。kind: tap / idle / food */
  function gain(v, kind) {
    S.wallet += v;
    S.total += v;
    if (S.pet.stage >= 3) return;
    S.pet.exp += v;
    if (kind === 'tap') S.pet.tapExp += v;
    else if (kind === 'idle') S.pet.idleExp += v;
    checkGrow();
  }
  var pendingGrow = [];
  function checkGrow() {
    while (S.pet.stage < 3 && S.pet.exp >= need(S.pet.stage + 1)) {
      S.pet.stage++;
      if (S.pet.stage === 3) {
        S.pet.sp = speciesFor(lean(), style());
        var first = !S.dex[S.pet.sp];
        if (first) S.dex[S.pet.sp] = { n: 0, name: '', d: HM.today() };
        S.dex[S.pet.sp].n++;
        if (S.pet.name) S.dex[S.pet.sp].name = S.pet.name;
        S.raised++;
        pendingGrow.push({ stage: 3, sp: S.pet.sp, first: first });
      } else pendingGrow.push({ stage: S.pet.stage });
    }
  }

  /* ---------- 画面 ---------- */
  $('#modals').innerHTML = HM.settingsHTML() + HM.stampCardHTML() + HM.badgesHTML() +
    sheet('shop', '強化', '<div id="shop-body"></div>') +
    sheet('dex', '図鑑', '<div id="dex-body"></div><div class="panel"><h3>図鑑を共有</h3><div id="dex-share"></div></div>') +
    sheet('stats', '記録', '<div id="stats-body"></div>') +
    sheet('namebox', '名前をつける', '<p class="name-note">' + C.NAME_MAX + '文字まで</p><input id="name-in" maxlength="' + C.NAME_MAX + '" autocomplete="off" lang="ja"><div class="name-btns"><button class="btn" data-close>やめる</button><button class="btn primary" id="name-ok">決定</button></div>', true) +
    sheet('okaeri', 'おかえりなさい', '<div class="okaeri"><div class="okaeri-art"><div id="okaeri-pet"></div><span id="okaeri-kyu"></span></div><p id="okaeri-text"></p><small id="okaeri-note"></small></div>', false, '受け取る');
  function sheet(id, title, body, noClose, closeText) {
    return '<div class="modal" id="' + id + '" hidden role="dialog" aria-modal="true" aria-labelledby="' + id + '-title"><div class="sheet">' +
      '<h2 id="' + id + '-title">' + title + '</h2>' + body + (noClose ? '' : '<button class="btn wide' + (closeText ? ' primary' : '') + '" data-close>' + (closeText || '閉じる') + '</button>') + '</div></div>';
  }
  HM.bindSettings();
  var paintCal = HM.bindStampCard();
  $('#open-settings').innerHTML = HM.icon.gear;
  $('#ico-food').innerHTML = '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6 L44 30 L32 58 L20 30Z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><path d="M20 30 H44" stroke="currentColor" stroke-width="4"/></svg>';
  $('#ico-up').innerHTML = '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6L56 32H42V58H22V32H8z" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>';
  /* 竜の巣の 背景（洞窟・窓の 空・光る 結晶）と タイトルの しるし */
  $('#sky').innerHTML = HM.nestBG ? HM.nestBG() : '';
  $('.title-logo').insertAdjacentHTML('afterbegin', '<span class="title-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M20 4l5 8l9-3l-3 9l7 4l-8 4l2 9l-9-3l-3 8l-3-8l-9 3l2-9l-8-4l7-4l-3-9l9 3Z" fill="#E9B949" stroke="#5A3E2B" stroke-width="1.6" stroke-linejoin="round"/><circle cx="20" cy="21" r="6.5" fill="#1F1B2E" stroke="#5A3E2B" stroke-width="1.4"/><path d="M20 16.5c1.6 2.5 1.6 6.5 0 9c-1.6-2.5-1.6-6.5 0-9Z" fill="#E9B949"/></svg></span>');
  /* キュッポ（共通リグ）：おかえり・試練の 結果・成竜の 箱で そっと 一言の 顔。<img> で 入れる（リグの 番号「1」が 文字に まざらないように） */
  function kyuImg(faceName, cls) {
    if (!window.KyuppoRig) return '';
    return '<img class="' + (cls || 'kyu-helper') + '" alt="" src="data:image/svg+xml;charset=utf-8,' + encodeURIComponent(window.KyuppoRig.svg(faceName || 'normal', { size: 120 })) + '">';
  }
  $('#ico-dex').innerHTML = '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="6" width="44" height="52" rx="4" fill="none" stroke="currentColor" stroke-width="5"/><path d="M20 20h24M20 30h24M20 40h14" stroke="currentColor" stroke-width="4"/></svg>';

  function stepsHTML() {
    return C.STAGES.map(function (t, i) {
      var cls = i < S.pet.stage ? 'done' : i === S.pet.stage ? 'now' : '';
      return '<li class="' + cls + '"><i>' + (i < S.pet.stage ? '✓' : i + 1) + '</i>' + t.replace('竜の', '') + '</li>';
    }).join('');
  }
  var moodUntil = 0, moodNow = 'normal';
  function paintPet(force) {
    var p = S.pet, night = isNight();
    var mood = Date.now() < moodUntil ? moodNow : (night && p.stage > 0 ? 'sleep' : p.stage >= 3 ? 'proud' : 'normal');
    var crack = p.stage === 0 ? (p.exp >= need(1) * 0.4 ? 2 : p.exp >= need(1) * 0.25 ? 1 : 0) : 0;
    var key = [p.stage, lean(), crack, mood, p.stage >= 2 ? curSpecies() : ''].join('|');
    if (force || key !== paintPet.key) {
      $('#pet').innerHTML = HM.petSVG({ stage: p.stage, lean: lean(), crack: crack, sp: curSpecies(), mood: mood });
      $('#pet').setAttribute('data-key', key);
      paintPet.key = key;
    }
    document.body.classList.toggle('night', night);
    $('#zzz').hidden = !(night && p.stage > 0 && mood === 'sleep');
    $('#clock').textContent = (night ? '夜 ' : '昼 ') + hour() + '時';
    var trEl = document.getElementById('trial');
    if (!T && (!trEl || trEl.hidden)) HM.sound.scene(night ? 'nest' : 'care');   // 昼は「巣の ひだまり」、夜は「竜の 眠る 洞窟」
  }
  function paint() {
    var p = S.pet;
    $('#wallet').textContent = big(S.wallet);
    $('#rate').textContent = '毎秒 ' + rateTxt() + '・1タップ ' + big(tapGain()) + '・加護 ×' + bless().toFixed(2);
    $('#pet-name').textContent = p.name || (p.stage >= 3 ? SPB[p.sp].name : p.stage === 0 ? '竜の卵' : '名前なし');
    $('#pet-stage').textContent = C.STAGES[p.stage] + (p.stage >= 3 ? '・' + SPB[p.sp].name : '');
    $('#open-name').hidden = p.stage === 0;
    $('#steps').innerHTML = stepsHTML();
    if (p.stage < 3) {
      var a = need(p.stage), b = need(p.stage + 1);
      var r = Math.max(0, Math.min(1, (p.exp - a) / (b - a)));
      $('#gfill').style.transform = 'scaleX(' + r + ')';
      $('#gtext').textContent = C.STAGES[p.stage + 1] + 'まで あと ' + big(Math.ceil(b - p.exp));
    } else {
      $('#gfill').style.transform = 'scaleX(1)';
      $('#gtext').textContent = '成竜';
    }
    $('#adult-box').hidden = p.stage < 3;
    $('#adult-kyu').hidden = p.stage < 3;
    if (p.stage >= 3) {
      $('#adult-kyu').innerHTML = kyuImg('proud');
      $('#adult-text').innerHTML = '<b>' + HM.esc(p.name || SPB[p.sp].name) + '</b> は「' + HM.esc(SPB[p.sp].name) + '」になった。図鑑に登録。<br><small>次の卵を育てると、竜の加護（倍率）が上がる</small>';
    }
    $('#dex-mini').textContent = Object.keys(S.dex).length + '/' + SP.length;
    $('#badge-mini').textContent = HM.badgeGot('puchi') + '/' + HM.badgeTotal('puchi');
    paintPet();
  }

  function say(t, ms) {
    var el = $('#say');
    el.textContent = t;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    clearTimeout(say.t);
    say.t = setTimeout(function () { el.classList.remove('show'); }, ms || 1600);
  }
  function floatNum(x, y, text, cls) {
    var st = $('#stage'), f = document.createElement('div');
    f.className = 'pnum' + (cls ? ' ' + cls : '');
    f.textContent = text;
    f.style.left = x + 'px'; f.style.top = y + 'px';
    st.appendChild(f);
    setTimeout(function () { f.remove(); }, 900);
  }

  /* ---------- バッジ ---------- */
  function badge(id) {
    if (!HM.store.giveBadge('puchi', id)) return;
    var b = (HM.BADGES.puchi || []).filter(function (x) { return x.id === id; })[0];
    setTimeout(function () { HM.sound.play('badge'); HM.toast('実績解除「' + (b ? b.name : id) + '」'); }, 400);
  }
  function checkBadges() {
    var nDex = Object.keys(S.dex).length;
    if (S.pet.stage >= 1 || S.raised > 0) badge('hatch');
    if (S.raised >= 1) badge('adult1');
    if (S.fed.berry && S.fed.fish && S.fed.leaf) badge('food3');
    if (nDex >= 3) badge('dex3');
    if (nDex >= 5) badge('dex5');
    if (nDex >= SP.length) badge('dex10');
    if (S.total >= 1e6) badge('m1');
    if (S.total >= 1e9) badge('m2');
    if (S.up.tap >= 30 || S.up.idle >= 30) badge('lv30');
    if (S.raised >= 10) badge('raised10');
  }

  /* キュッポ工房キット（https://kenji111w-tech.github.io/kit/）。読めなくても何もしないだけ */
  function kyuSay(t, o) { try { var k = window.KyuppoBrand; if (k && k.say && t) k.say(t, o); } catch (e) {} }
  /* 右下の刻印を隠すとき：タップしている間（と その2秒あと）と、低い画面（この画面が そのまま遊ぶ画面で、刻印が いちばん下のボタンの文字に かかるため） */
  var kyuTapping = false, kyuPlayT = 0, kyuLow = window.matchMedia ? window.matchMedia('(max-height: 640px)') : null;
  function kyuSync() { try { var k = window.KyuppoBrand; if (k && k.setPlaying) k.setPlaying(kyuTapping || !!(kyuLow && kyuLow.matches)); } catch (e) {} }
  function kyuPlaying() { kyuTapping = true; kyuSync(); clearTimeout(kyuPlayT); kyuPlayT = setTimeout(function () { kyuTapping = false; kyuSync(); }, 2000); }
  window.addEventListener('load', kyuSync);
  if (kyuLow) { if (kyuLow.addEventListener) kyuLow.addEventListener('change', kyuSync); else if (kyuLow.addListener) kyuLow.addListener(kyuSync); }

  /* ---------- そだつ ---------- */
  function afterGain() {
    while (pendingGrow.length) {
      var g = pendingGrow.shift();
      HM.sound.play('evolve');   // 進化の ファンファーレ（孵化・若竜・成竜）
      var st = $('#stage'); st.classList.remove('evo'); void st.offsetWidth; st.classList.add('evo');
      clearTimeout(afterGain.evoT); afterGain.evoT = setTimeout(function () { st.classList.remove('evo'); }, 2200);
      if (g.stage === 1) {
        HM.vibrate([20, 30, 20]);
        say('孵化した', 2000);
        setTimeout(function () { if (!S.pet.name && !$('#okaeri').classList.contains('open')) openName(true); }, 900);
      } else if (g.stage === 2) {
        say('若竜に成長', 2000);
      } else if (g.stage === 3) {
        HM.vibrate([30, 40, 30]);
        say((g.first ? '新種！ ' : '') + SPB[g.sp].name + 'に成長', 2600);
        kyuSay(g.first ? '新しい竜が図鑑に加わりました。立派に育ちましたね' : '成竜になりました。立派に育ちましたね', { pos: 'top' });  // 下の「次の卵を育てる」に かからないように 上に
      }
      moodNow = g.stage >= 2 ? 'proud' : 'happy'; moodUntil = Date.now() + 2400; setTimeout(function () { paintPet(); }, 2500);
      $('#pet').classList.remove('grown'); void $('#pet').offsetWidth; $('#pet').classList.add('grown');
    }
    checkBadges();
    shareExtras();
    paint();
  }

  var tapN = 0, stampedToday = '';
  function stampOnce() {
    var t = HM.today();
    if (stampedToday === t) return;
    stampedToday = t;
    HM.store.stamp('puchi');
  }
  function tap(x, y) {
    tapN++;
    kyuPlaying();
    S.taps++;
    var v = tapGain(), lucky = false;
    if (S.up.luck && Math.random() < S.up.luck * C.LUCK_STEP) { v *= C.LUCK_X; lucky = true; S.crits++; }
    if (v > S.bestTap) S.bestTap = v;
    gain(v, 'tap');
    stampOnce();
    HM.sound.play(lucky ? 'lucky' : 'touch', tapN);
    if (tapN === 1) HM.sound.bgmStart();
    var night = isNight() && S.pet.stage > 0;
    if (night) {
      moodNow = 'grumpy'; moodUntil = Date.now() + 1500;
      if (tapN % 4 === 1) say(['……グルル', '（眠っている）', '低くうなった'][tapN % 3]);
      setTimeout(function () { paintPet(); }, 1600);
    } else if (S.pet.stage > 0 && S.pet.stage < 3) {
      moodNow = 'happy'; moodUntil = Date.now() + 500;
      setTimeout(function () { paintPet(); }, 600);
    }
    var pet = $('#pet');
    pet.classList.remove('puni'); void pet.offsetWidth; pet.classList.add('puni');
    floatNum(x, y, '+' + big(v) + (lucky ? ' 会心' : ''), lucky ? 'lucky' : '');
    afterGain();
    if (S.taps % 10 === 0) save();
  }
  $('#stage').addEventListener('pointerdown', function (e) {
    if (e.button && e.button !== 0) return;
    var r = $('#stage').getBoundingClientRect();
    tap(e.clientX - r.left, e.clientY - r.top);
  });
  $('#stage').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var r = $('#stage').getBoundingClientRect(); tap(r.width / 2, r.height / 2); }
  });

  /* ほうち：ひらいている あいだも 1びょうごと、とじていた ぶんは 8じかんまで */
  var lastTick = Date.now();
  function away(raw, show) {
    raw = Math.max(0, raw);
    var sec = Math.min(C.AWAY_MAX, raw);
    var v = Math.floor(sec * idleRate() * 10) / 10;
    if (v <= 0) return 0;
    gain(v, 'idle');
    if (show && sec >= C.AWAY_SHOW) okaeri(v, raw);
    return v;
  }
  function okaeri(v, sec) {
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    $('#okaeri-pet').innerHTML = HM.petSVG({ stage: S.pet.stage, lean: lean(), sp: curSpecies(), mood: isNight() && S.pet.stage > 0 ? 'sleep' : 'happy' });
    $('#okaeri-kyu').innerHTML = kyuImg(isNight() ? 'sleepy' : 'happy');
    $('#okaeri-text').innerHTML = '留守の間に 魔素 <b id="okaeri-num">' + big(v) + '</b> がたまった';
    $('#okaeri-note').textContent = (h >= 48 ? Math.floor(h / 24) + '日' : h ? h + '時間' : '') + (h >= 48 ? '' : m + '分') + '離れていた' + (sec > C.AWAY_MAX ? '（ためられるのは8時間分まで）' : '');
    HM.openModal('okaeri');
    HM.sound.play('coin');
  }
  function onTick() {
    var now = Date.now();
    var sec = (now - lastTick) / 1000;
    lastTick = now;
    if (sec <= 0) return;
    away(sec, sec >= C.AWAY_SHOW && !document.hidden); // 画面を けして もどってきたときも おかえり
    afterGain();
  }
  var tickT = setInterval(onTick, 1000);
  var saveT = setInterval(save, 5000);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) save();
    else onTick();
  });
  window.addEventListener('pagehide', save);

  /* ---------- ショップ（エサ・つよく） ---------- */
  function paintShop(tab) {
    var h = '<div class="tabs"><button class="seg-btn' + (tab === 'food' ? ' on' : '') + '" data-tab="food">餌</button><button class="seg-btn' + (tab === 'up' ? ' on' : '') + '" data-tab="up">強化</button></div>';
    h += '<p class="wallet-line">魔素 <b id="shop-wallet">' + big(S.wallet) + '</b></p>';
    if (tab === 'food') {
      if (S.pet.stage > 0 && S.pet.stage < 3) h += '<div class="shop-pet">' + HM.petHeadSVG(curSpecies(), 'hungry') + '</div>';
      h += '<p class="shop-note">餌で育つ竜の系統が変わる（' + (S.pet.stage >= 3 ? '成竜には与えられない' : '現在：' + (lean() === 'none' ? '餌なし' : C.FOODS[lean()].name + 'が多い')) + '）</p>';
      for (var k in C.FOODS) {
        var f = C.FOODS[k], pr = price(k), dis = S.wallet < pr || S.pet.stage >= 3;
        h += '<div class="shop-item" data-kind="' + k + '"><span class="food-ico" style="--fc:' + f.color + '">' + HM.foodSVG(k) + '</span>' +
          '<span class="si-text"><b>' + f.name + '</b><small>与えた数 ' + S.pet.food[k] + '・育ち +' + big(foodExp()) + '</small></span>' +
          '<button class="btn small buy" data-buy="' + k + '"' + (dis ? ' disabled' : '') + '>' + big(pr) + '</button></div>';
      }
    } else {
      for (var u in C.UPS) {
        var U = C.UPS[u], max = S.up[u] >= U.max, p2 = price(u);
        h += '<div class="shop-item" data-kind="' + u + '"><span class="food-ico up"><b>Lv' + S.up[u] + '</b></span>' +
          '<span class="si-text"><b>' + U.name + '</b><small>' + U.desc + '</small></span>' +
          '<button class="btn small buy" data-buy="' + u + '"' + (max || S.wallet < p2 ? ' disabled' : '') + '>' + (max ? '最大' : big(p2)) + '</button></div>';
      }
      h += '<p class="shop-note">現在：1タップ ' + big(tapGain()) + '・放置 1時間 ' + big(idleRate() * 3600) + '・竜の加護 ×' + bless().toFixed(2) + (S.up.luck ? '・会心 ' + Math.round(S.up.luck * C.LUCK_STEP * 100) + '%' : '') + '</p>';
    }
    $('#shop-body').innerHTML = h;
    $('#shop-body').setAttribute('data-cur', tab);
  }
  function buy(kind) {
    var pr = price(kind);
    if (S.wallet < pr) return false;
    if (C.FOODS[kind]) {
      if (S.pet.stage >= 3) return false;
      S.wallet -= pr;
      S.pet.food[kind]++;
      S.fed[kind] = true;
      S.lastFood = kind;
      HM.sound.play('yum');
      var fe = foodExp(); S.pet.exp += fe; checkGrow();
      moodNow = 'happy'; moodUntil = Date.now() + 1200;
      say(C.FOODS[kind].name + 'を平らげた');
    } else {
      if (S.up[kind] >= C.UPS[kind].max) return false;
      S.wallet -= pr;
      S.up[kind]++;
      HM.sound.play('coin');
    }
    stampOnce();
    afterGain();
    save();
    return true;
  }
  $('#shop-body').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab]');
    if (t) { HM.sound.play('tap'); paintShop(t.getAttribute('data-tab')); return; }
    var b = e.target.closest('[data-buy]');
    if (b && !b.disabled) { buy(b.getAttribute('data-buy')); paintShop($('#shop-body').getAttribute('data-cur')); }
  });
  $('#open-food').addEventListener('click', function () { HM.sound.play('tap'); paintShop('food'); HM.openModal('shop'); });
  $('#open-up').addEventListener('click', function () { HM.sound.play('tap'); paintShop('up'); HM.openModal('shop'); });

  /* ---------- 図鑑 ---------- */
  function paintDex() {
    var got = Object.keys(S.dex).length;
    var h = '<p class="dex-sum">発見 <b id="dex-count">' + got + '</b> / ' + SP.length + '種・育てた竜 <b>' + S.raised + '</b>頭・加護 ×' + bless().toFixed(2) + '</p><ul class="dex">';
    SP.forEach(function (sp, i) {
      var d = S.dex[sp.id];
      var hints = d ? sp.hint : S.raised >= C.HINT2 ? sp.hint : S.raised >= C.HINT1 ? [sp.hint[0]] : [];
      h += '<li class="dex-item' + (d ? ' got' : '') + '" data-sp="' + sp.id + '">' +
        '<span class="dex-pic">' + HM.petSVG({ stage: 3, sp: sp.id, silhouette: !d, bare: true, mood: d ? 'proud' : 'normal' }) + '</span>' +
        '<span class="dex-text"><b>No.' + (i + 1) + ' ' + (d ? HM.esc(sp.name) + '<small class="yomi">' + HM.esc(sp.yomi) + '</small>' : '？？？') + '</b>' +
        (d ? '<small>育てた ' + d.n + '頭' + (d.name ? '・「' + HM.esc(d.name) + '」' : '') + '・' + HM.esc(d.d) + ' 初登録</small>' : '') +
        '<small class="hint">' + (hints.length ? '手がかり：' + hints.map(HM.esc).join('／') : '手がかり：？？？（竜を育てると判明）') + '</small></span></li>';
    });
    h += '</ul>';
    $('#dex-body').innerHTML = h;
    var lines = [HM.TITLE, '図鑑 ' + got + '/' + SP.length + '種・育てた竜 ' + S.raised + '頭・加護 ×' + bless().toFixed(2), '累計魔素 ' + big(S.total) + '・いまは「' + petLabel() + '」を育成中'];
    var u = HM.selfURL(); if (u) lines.push(u);
    var text = lines.join('\n');
    $('#dex-share').innerHTML = HM.shareBlockHTML(text);
    HM.bindShare(text);
  }
  $('#open-dex').addEventListener('click', function () { HM.sound.play('tap'); paintDex(); HM.openModal('dex'); });

  /* ---------- なまえ ---------- */
  function openName(auto) {
    $('#name-in').value = S.pet.name || '';
    $('#namebox-title').textContent = auto ? '孵化した。名前をつける' : '名前をつける';
    HM.openModal('namebox');
    try { $('#name-in').focus({ preventScroll: true }); } catch (e) { /* noop */ }
  }
  function setName(v) {
    v = String(v || '').replace(/[\s　<>]/g, '').slice(0, C.NAME_MAX);
    if (!v) return false;
    S.pet.name = v;
    if (S.pet.stage >= 3 && S.dex[S.pet.sp]) S.dex[S.pet.sp].name = v;
    badge('name');
    save(); shareExtras(); paint();
    return true;
  }
  $('#open-name').addEventListener('click', function () { HM.sound.play('tap'); openName(false); });
  $('#name-ok').addEventListener('click', function () {
    if (setName($('#name-in').value)) { HM.closeModal('namebox'); say('名を得た'); HM.sound.play('chime', 2); }
    else HM.toast('名前を入力してください');
  });
  $('#name-in').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) $('#name-ok').click(); });

  /* ---------- あたらしい たまご ---------- */
  $('#new-egg').addEventListener('click', function () {
    HM.sound.play('tap');
    S.pet = newPet();
    S.lastFood = '';
    save(); shareExtras();
    paintPet.key = '';
    paint();
    say('新しい卵');
  });

  /* ---------- そのほか ---------- */
  $('#open-settings').addEventListener('click', function () { HM.sound.play('tap'); HM.openModal('settings'); });
  $('#open-stamps').addEventListener('click', function () { HM.sound.play('tap'); paintCal(); HM.openModal('stampcard'); });
  $('#open-badges').addEventListener('click', function () { HM.sound.play('tap'); HM.paintBadges(['puchi']); HM.openModal('badges'); });
  function paintStats() {
    var row = function (a, b, u) { return '<tr><th>' + a + '</th><td>' + b + (u ? '<small>' + u + '</small>' : '') + '</td></tr>'; };
    $('#stats-body').innerHTML = '<div class="panel" id="puchi-stats"><table class="stat-table">' +
      row('累計魔素', big(S.total), '') + row('いまの魔素', big(S.wallet), '') +
      row('毎秒の魔素（放置）', rateTxt(), '/秒') + row('1タップ', big(tapGain()), '') +
      row('最大の1タップ', big(S.bestTap), '') + row('会心の回数', big(S.crits), '回') +
      row('通算タップ', big(S.taps), '回') + row('竜の加護', '×' + bless().toFixed(2), '') +
      row('育てた竜', S.raised, '頭') + row('図鑑', Object.keys(S.dex).length + ' / ' + SP.length, '種') +
      row('爪を研ぐ・巣を広げる・宝物庫', 'Lv' + S.up.tap + '・' + S.up.idle + '・' + S.up.luck, '') +
      '</table></div><p class="shop-note">竜の加護：図鑑1種ごとに +' + Math.round(C.BLESS_DEX * 100) + '%、育てた竜1頭ごとに +' + Math.round(C.BLESS_RAISED * 100) + '%。タップと放置の両方に掛かる。</p>';
  }
  $('#open-stats').addEventListener('click', function () { HM.sound.play('tap'); paintStats(); HM.openModal('stats'); });

  /* お手本（はじめての ときだけ 自動で） */
  var tut = document.createElement('div');
  tut.className = 'tut'; tut.id = 'tut'; tut.hidden = true;
  tut.setAttribute('role', 'dialog'); tut.setAttribute('aria-modal', 'true');
  tut.innerHTML = '<div class="tut-box"><div class="tut-head"><h2>遊び方</h2><button class="btn small" id="tut-skip">閉じる</button></div>' +
    '<p class="tut-cap" id="tut-cap"></p><div class="tut-stage" id="tut-stage"></div>' +
    '<div class="tut-actions" id="tut-actions" hidden><button class="btn" id="tut-again">もう一度見る</button><button class="btn primary" id="tut-start">始める</button></div></div>';
  document.body.appendChild(tut);
  var tutT = [];
  function runTut() {
    tutT.forEach(clearTimeout); tutT = [];
    $('#tut-actions').hidden = true;
    var stg = $('#tut-stage');
    stg.innerHTML = '<div class="tut-pc"><div class="tp-pet" id="tp-pet">' + HM.petSVG({ stage: 0, lean: 'none' }) + '</div><div class="tp-num" id="tp-num"></div><div class="tp-row" id="tp-row"></div></div>';
    var hand = document.createElement('div'); hand.className = 'tut-hand'; hand.innerHTML = HM.icon.hand; stg.appendChild(hand);
    function at(ms, fn) { tutT.push(setTimeout(fn, ms)); }
    function cap(t) { $('#tut-cap').innerHTML = t; }
    function tp(k) {
      hand.style.left = '45%'; hand.style.top = '40%';
      at(k, function () { hand.classList.add('tap'); HM.sound.play('puni', k); var pp = $('#tp-pet'); pp.classList.remove('puni'); void pp.offsetWidth; pp.classList.add('puni'); $('#tp-num').textContent = '+1'; });
      at(k + 180, function () { hand.classList.remove('tap'); });
    }
    cap('卵を<em>タップ</em>すると「魔素」がたまる');
    tp(800); tp(1300); tp(1800);
    at(2600, function () { cap('魔素がたまると 卵→幼竜→若竜→<em>成竜</em>'); $('#tp-pet').innerHTML = HM.petSVG({ stage: 1, sp: 'kotori', mood: 'happy' }); HM.sound.play('hatch'); });
    at(4600, function () { cap('<em>餌</em>の種類と、タップか放置かの比率で、育つ竜が変わる'); $('#tp-row').innerHTML = ['berry', 'fish', 'leaf'].map(function (k) { return '<span class="food-ico" style="--fc:' + C.FOODS[k].color + '">' + HM.foodSVG(k) + '</span>'; }).join(''); $('#tp-pet').innerHTML = HM.petSVG({ stage: 2, sp: 'kotori' }); });
    at(7000, function () { cap('強化は<em>指数</em>で伸びる。閉じていても8時間分たまる。夜（20〜6時）は眠っている'); $('#tp-pet').innerHTML = HM.petSVG({ stage: 3, sp: 'kotori', mood: 'sleep' }); $('#tp-row').innerHTML = ''; });
    at(9200, function () { cap('成竜は<em>図鑑</em>に登録され、加護（倍率）が上がる。全10種を集める'); $('#tut-actions').hidden = false; });
  }
  function openTut() { tut.hidden = false; runTut(); kyuSay('卵に触れて魔素をためます。急がず、のんびりどうぞ'); }
  function closeTut() { tutT.forEach(clearTimeout); tutT = []; tut.hidden = true; HM.store.setTutorialSeen('puchi', true); }
  $('#tut-again').addEventListener('click', runTut);
  $('#tut-skip').addEventListener('click', closeTut);
  $('#tut-start').addEventListener('click', closeTut);
  $('#show-tut').addEventListener('click', function () { HM.sound.play('tap'); openTut(); });
  /* 一覧の「▶ チュートリアル」（?tutorial=1）から来たら、最初に 遊び方 */
  var KB = window.KyuppoBrand = window.KyuppoBrand || {};
  KB.onTutorial = function () { if (tut.hidden) openTut(); };
  if (/[?&]tutorial=1(&|$)/.test(location.search)) window.addEventListener('load', function () { if (!KB.ready && tut.hidden) openTut(); });
  HM.sound.setBgm({ bpm: 88, vol: 0.018, chords: [[261.63, 329.63, 392.0], [293.66, 349.23, 440.0], [246.94, 293.66, 392.0], [261.63, 329.63, 392.0]], pattern: [0, 1, 2, 1, 0, 2, 1, 2] });

  /* ---------- はじまり：とじていた あいだの ぶん ---------- */
  var awaySec = (Date.now() - S.lastSeen) / 1000;
  var awayGain = awaySec > 0 ? away(awaySec, true) : 0;
  lastTick = Date.now();
  checkBadges();
  shareExtras();
  paint();
  afterGain();
  save();
  if (!HM.store.tutorialSeen('puchi') && !$('#okaeri').classList.contains('open')) openTut();

  /* ---------- 今日の試練（1日1回）・結果を画像で保存 ----------
   * 竜の巣は 遊ぶ回数の決まった「1回」が無いので、本編とは別の 小さな挑戦を 1日1回だけ 用意した。
   *  - 20秒、3×3 の魔晶のうち 光ったものに触れる（黒い晶・光っていない晶に触れると 0.6秒しびれる）。
   *  - 光る順番と黒い晶は 日本時間の日付で決まる（KyuDaily.rng）＝どの端末でも 同じ日は 同じ並び。
   *  - 始めた時点で その日の1回は使ったことになる（とちゅうで閉じても）。
   *  - 結果は 記録と「証」（金・銀・銅：見た目の称号）だけ。魔素・育ち・強化・図鑑・加護には いっさい 触れない
   *    （本編の保存 puchi-ikusei.v2 は変えない。今日の分は puchi-ikusei.daily、ベストは puchi-ikusei.trial）。 */
  var KD = window.KyuDaily;
  var TR = { SEC: 20, NUMB: 600, DARK: 0.3, RANKS: [[35, 3, '金の証'], [25, 2, '銀の証'], [15, 1, '銅の証'], [0, 0, '見習い']], KEY: 'puchi-ikusei.daily', BEST: 'puchi-ikusei.trial' };
  var trSlot = KD ? KD.slot(TR.KEY) : null;
  function trBest() { try { var v = JSON.parse(localStorage.getItem(TR.BEST) || 'null'); return v && typeof v === 'object' ? { best: Math.max(0, +v.best || 0), days: Math.max(0, +v.days || 0), gold: Math.max(0, +v.gold || 0) } : { best: 0, days: 0, gold: 0 }; } catch (e) { return { best: 0, days: 0, gold: 0 }; } }
  function trRank(h) { for (var i = 0; i < TR.RANKS.length; i++) if (h >= TR.RANKS[i][0]) return TR.RANKS[i]; return TR.RANKS[TR.RANKS.length - 1]; }
  function trSeed(date) { return KD.hash('puchi-trial-daily-' + date); }
  /* その日の 並び：[光る晶, 黒い晶(-1=なし)] を n 個 */
  function trSeq(date, n) {
    var r = KD.rng(trSeed(date)), out = [], prev = -1;
    for (var i = 0; i < n; i++) {
      var t; do { t = Math.floor(r() * 9); } while (t === prev);
      var d = -1;
      if (r() < TR.DARK) { do { d = Math.floor(r() * 9); } while (d === t); }
      out.push([t, d]); prev = t;
    }
    return out;
  }
  $('#modals').insertAdjacentHTML('beforeend', '<div class="modal" id="trial" hidden role="dialog" aria-modal="true" aria-labelledby="trial-title"><div class="sheet">' +
    '<h2 id="trial-title">今日の試練</h2>' +
    '<p class="tr-note" id="tr-note">20秒、<b>光る魔晶</b>に触れる。黒い晶や光っていない晶に触れると 少ししびれる。1日1回・竜の育ちや魔素には影響しない（記録と証だけ）</p>' +
    '<div class="tr-hud" id="tr-hud"><span>残り <b id="tr-time">20.0</b>秒</span><span class="tr-pet" id="tr-pet"></span><span>魔晶 <b id="tr-hits">0</b></span></div>' +
    '<div class="tr-grid off" id="tr-grid">' + [0, 1, 2, 3, 4, 5, 6, 7, 8].map(function (i) { return '<button class="tr-cell" data-i="' + i + '" aria-label="魔晶 ' + (i + 1) + '"><i></i></button>'; }).join('') + '</div>' +
    '<div class="tr-res" id="tr-res" hidden></div>' +
    '<div class="tr-btns"><button class="btn" id="tr-close">閉じる</button><button class="btn primary" id="tr-start">はじめる</button></div>' +
    '</div></div>');
  var T = null; // 試練の あいだだけ
  function trPaintBtn() {
    var b = $('#open-trial');
    if (!KD) { b.hidden = true; return; }
    var r = trSlot.today();
    b.classList.toggle('done', !!(r && r.started));
    $('#trial-sub').textContent = r && r.done ? '魔晶 ' + r.score : r && r.started ? '済' : '';
  }
  /* 結果のときは 盤を隠して 結果と ボタンを 1画面に */
  function trBoard(on) { $('#tr-grid').hidden = !on; $('#tr-hud').hidden = !on; $('#tr-note').hidden = !on; }
  function trCells() { return document.querySelectorAll('#tr-grid .tr-cell'); }
  function trShowStep() {
    var s = T.seq[T.k];
    [].forEach.call(trCells(), function (c, i) { c.classList.toggle('lit', i === s[0]); c.classList.toggle('dark', i === s[1]); });
  }
  /* 試練を 見守る 竜の 顔：触れた＝うれしい・しびれた＝かなしい */
  var trFaceT = 0;
  function trFace(m, ms) {
    var el = $('#tr-pet'); if (!el) return;
    el.innerHTML = HM.petHeadSVG(S.pet.stage > 0 ? curSpecies() : 'mochi', m);
    clearTimeout(trFaceT); if (ms) trFaceT = setTimeout(function () { trFace('normal'); }, ms);
  }
  function trSetPlaying(on) { try { var k = window.KyuppoBrand; if (k && k.setPlaying) k.setPlaying(on || !!(kyuLow && kyuLow.matches)); } catch (e) {} }
  function trOpen() {
    HM.sound.play('tap');
    if (T) return;
    var r = trSlot.today();
    $('#tr-res').hidden = true; trBoard(true);
    $('#tr-time').textContent = TR.SEC.toFixed(1); $('#tr-hits').textContent = '0';
    [].forEach.call(trCells(), function (c) { c.classList.remove('lit', 'dark'); });
    if (r && r.done) trResult(r, false);
    else if (r && r.started) { trBoard(false); $('#tr-res').hidden = false; $('#tr-res').innerHTML = '<p>今日の試練は もう挑みました（とちゅうで閉じた）。また あした</p>'; }
    $('#tr-start').hidden = !!(r && r.started);
    trFace('normal'); HM.sound.scene('care');
    HM.openModal('trial');
  }
  function trStart() {
    var r = trSlot.today();
    if (r && r.started) { trOpen(); return; }
    var date = KD.jstDate();
    trSlot.start({ seed: trSeed(date) });
    T = { date: date, seq: trSeq(date, 400), k: 0, hits: 0, miss: 0, combo: 0, maxCombo: 0, t0: performance.now(), numbUntil: 0 };
    $('#tr-start').hidden = true; $('#tr-res').hidden = true;
    $('#tr-grid').classList.remove('off');
    trShowStep(); trPaintBtn();
    HM.sound.play('hatch');
    T.timer = setInterval(trTick, 100);
  }
  function trTick() {
    if (!T) return;
    var left = TR.SEC - (performance.now() - T.t0) / 1000;
    if ($('#trial').hidden) left = 0; // とちゅうで 閉じた：そこまでで おしまい
    $('#tr-time').textContent = Math.max(0, left).toFixed(1);
    $('#tr-grid').classList.toggle('numb', performance.now() < T.numbUntil);
    if (left <= 0) trEnd();
  }
  function trTap(i) {
    if (!T || performance.now() < T.numbUntil) return;
    var s = T.seq[T.k];
    if (i === s[0]) {
      T.hits++; T.combo++; if (T.combo > T.maxCombo) T.maxCombo = T.combo;
      T.k = Math.min(T.k + 1, T.seq.length - 1);
      HM.sound.play('gem', T.combo); trFace('happy', 450);
      $('#tr-hits').textContent = T.hits;
      trShowStep();
    } else {
      T.miss++; T.combo = 0; T.numbUntil = performance.now() + TR.NUMB;
      HM.vibrate && HM.vibrate(30);
      HM.sound.play('numb'); trFace('sad', TR.NUMB);
      $('#tr-grid').classList.add('numb');
    }
  }
  $('#tr-grid').addEventListener('pointerdown', function (e) {
    var c = e.target.closest('.tr-cell'); if (!c) return;
    e.preventDefault(); trTap(+c.getAttribute('data-i'));
  });
  $('#tr-grid').addEventListener('click', function (e) {
    if (e.detail !== 0) return; // キーボード
    var c = e.target.closest('.tr-cell'); if (c) trTap(+c.getAttribute('data-i'));
  });
  function trEnd() {
    var my = T; T = null;
    clearInterval(my.timer);
    if ($('#trial').hidden) { trSetPlaying(false); kyuSync(); }
    $('#tr-grid').classList.add('off'); $('#tr-grid').classList.remove('numb');
    [].forEach.call(trCells(), function (c) { c.classList.remove('lit', 'dark'); });
    var rk = trRank(my.hits);
    var b = trBest(), first = !trSlot.today() || !trSlot.today().done;
    var rec = trSlot.finish({ score: my.hits, miss: my.miss, combo: my.maxCombo, rank: rk[1] });
    var isBest = false;
    if (first) {
      isBest = b.days > 0 && my.hits > b.best;
      b.best = Math.max(b.best, my.hits); b.days++; if (rk[1] === 3) b.gold++;
      try { localStorage.setItem(TR.BEST, JSON.stringify(b)); } catch (e) {}
    }
    HM.sound.play('end');
    trPaintBtn();
    if (!$('#trial').hidden) trResult(rec, isBest);
  }
  function trResult(r, isBest) {
    var rk = trRank(r.score), b = trBest();
    trBoard(false);
    $('#tr-res').hidden = false;
    trFace(rk[1] >= 2 ? 'proud' : rk[1] === 1 ? 'happy' : 'sad');
    $('#tr-res').innerHTML = '<div class="tr-kyu">' + kyuImg(rk[1] === 3 ? 'excited' : rk[1] === 2 ? 'proud' : rk[1] === 1 ? 'happy' : 'wink') + '</div><div class="tr-big" id="tr-score">' + r.score + '<small style="font-size:18px">晶</small></div>' +
      '<p class="tr-rank">' + rk[2] + (isBest ? '・自己ベスト更新' : '') + '</p>' +
      '<p class="muted">しびれ ' + (r.miss || 0) + '回・最大連続 ' + (r.combo || 0) + '・ベスト ' + b.best + '・挑んだ日 ' + b.days + '日</p>' +
      '<p class="muted">また あした。竜の育ちには 影響しません</p>' +
      '<button class="btn wide card-btn" id="tr-card" style="margin-top:8px">結果を画像で保存</button>';
    $('#tr-start').hidden = true;
    var info = { date: r.date || KD.jstDate(), r: r, rk: rk, isBest: isBest };
    trCardInfo = info;
    prepPetImg();
    $('#tr-card').addEventListener('click', function () {
      HM.sound.play('tap');
      var c = makeTrialCard(); if (c) KD.save(c, 'puchi-ikusei-' + info.date + '-trial-' + r.score + '.png', '竜の巣 今日の試練', '竜の巣 今日の試練 ' + r.score + '晶（' + rk[2] + '）');
    });
  }
  /* 試練の画面が 出ている間は 右下の刻印を隠す（下の「はじめる」「画像で保存」に かからないように）。閉じたら もどす（遊んでいる途中なら そこで おしまい） */
  if (window.MutationObserver) new MutationObserver(function () {
    if ($('#trial').hidden) { if (T) trEnd(); trSetPlaying(false); kyuSync(); paintPet(true); } else trSetPlaying(true);
  }).observe($('#trial'), { attributes: true, attributeFilter: ['hidden'] });
  $('#open-trial').addEventListener('click', trOpen);
  $('#tr-start').addEventListener('click', trStart);
  $('#tr-close').addEventListener('click', function () { HM.sound.play('tap'); HM.closeModal('trial'); if (T) trEnd(); });

  /* 結果の画像：竜の絵（SVG → 画像）を 前もって 用意しておく（押したときに すぐ保存できるように） */
  var CARD_THEME = { bg: '#14121C', line: '#2A2438', ink: '#F3EBDD', sub: '#A99FB5', panel: '#1F1B2E', accent: '#E9B949' };   // 大人の 家族（夜・金）
  var petImg = null, trCardInfo = null;
  function prepPetImg() {
    var p = S.pet, svg = HM.petSVG({ stage: p.stage, lean: lean(), sp: curSpecies(), mood: p.stage >= 3 ? 'proud' : 'happy' }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" ');
    var img = new Image();
    img.onload = function () { img.ok = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    petImg = img;
    return img;
  }
  function artPet(x, y, size) {
    return function (g) {
      g.save();
      var gr = g.createRadialGradient(x + size / 2, y + size / 2, 10, x + size / 2, y + size / 2, size * 0.6);
      gr.addColorStop(0, 'rgba(233,185,73,0.26)'); gr.addColorStop(1, 'rgba(233,185,73,0)');
      g.fillStyle = gr; g.fillRect(x - 40, y - 40, size + 80, size + 80);
      if (petImg && petImg.ok) g.drawImage(petImg, x, y, size, size);
      g.restore();
    };
  }
  function petName() { var p = S.pet; return p.name || (p.stage >= 3 ? SPB[p.sp].name : C.STAGES[p.stage]); }
  function makeTrialCard() {
    if (!KD || !trCardInfo) return null;
    var i = trCardInfo, r = i.r;
    return KD.card({ game: '竜の巣', mode: '今日の試練', date: i.date, score: r.score, unit: '晶', stars: i.rk[1], starMax: 3, newBest: i.isBest, theme: CARD_THEME, lineMax: 370,
      lines: [i.rk[2], 'しびれ ' + (r.miss || 0) + '回・最大連続 ' + (r.combo || 0), '見守った竜：' + petName()], art: artPet(420, 400, 260) });
  }
  function makeAdultCard() {
    if (!KD || S.pet.stage < 3) return null;
    var p = S.pet, sp = SPB[p.sp];
    return KD.card({ game: '竜の巣', mode: '成竜', date: HM.today(), score: S.raised, unit: '頭目', theme: CARD_THEME, lineMax: 360,
      lines: ['「' + (p.name || sp.name) + '」は ' + sp.name + ' に', '図鑑 ' + Object.keys(S.dex).length + '/' + SP.length + '・加護 ×' + bless().toFixed(2), '累計魔素 ' + big(S.total)], art: artPet(380, 380, 320) });
  }
  $('#adult-card').hidden = !KD;
  $('#adult-card').addEventListener('pointerdown', function () { if (S.pet.stage >= 3) prepPetImg(); });
  $('#adult-card').addEventListener('click', function () {
    if (S.pet.stage < 3) return;
    HM.sound.play('tap');
    function go() { var c = makeAdultCard(); if (c) KD.save(c, 'puchi-ikusei-' + HM.today() + '-adult-' + S.pet.sp + '.png', '竜の巣', '竜の巣 ' + SPB[S.pet.sp].name + 'に育った'); }
    if (petImg && petImg.ok) go(); else { prepPetImg().onload = function () { this.ok = true; go(); }; }
  });
  trPaintBtn();
  if (S.pet.stage >= 3) prepPetImg();

  /* ---------- テスト用の窓口（遊びには つかわない） ---------- */
  window.__puchi = {
    C: C,
    state: function () { return JSON.parse(JSON.stringify(S)); },
    view: function () { return { lean: lean(), style: style(), sp: curSpecies(), night: isNight(), idleRate: idleRate(), tapGain: tapGain(), awayGain: awayGain, awaySec: awaySec, bless: bless(), foodExp: foodExp() }; },
    big: big,
    tap: function (k) { for (var i = 0; i < (k || 1); i++) tap(100, 100); },
    away: function (sec) { var v = away(sec, true); afterGain(); return v; },
    idleExp: function (v) { gain(v, 'idle'); afterGain(); },
    tapExp: function (v) { gain(v, 'tap'); afterGain(); },
    give: function (v) { S.wallet += v; paint(); },
    buy: buy, price: price, need: need, speciesFor: speciesFor, setName: setName,
    setHour: function (h) { fakeHour = h; paintPet(true); },
    stopTimers: function () { clearInterval(tickT); clearInterval(saveT); },
    save: save,
    trSeq: function (date, n) { return trSeq(date, n || 20); },
    trial: function () { return T ? { k: T.k, hits: T.hits, miss: T.miss, step: T.seq[T.k], numb: performance.now() < T.numbUntil } : null; },
    trialEnd: function () { if (T) { T.t0 = performance.now() - TR.SEC * 1000; trTick(); } },
    trialCard: function () { return makeTrialCard(); },
    adultCard: function () { return makeAdultCard(); },
    petImgReady: function () { return !!(petImg && petImg.ok); }
  };
})();
