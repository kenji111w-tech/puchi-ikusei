/* ④ ぷちぷち育成 */
(function () {
  'use strict';
  var HM = window.HM, $ = HM.$;
  var SP = HM.PUCHI_SPECIES, SPB = HM.PUCHI_SPECIES_BY;

  /* ---------- 仮決めの数字（ここだけ変えれば 調整できる） ---------- */
  var C = {
    EXP: [0, 50, 300, 1000],          // たまご→あかちゃん 50、→こども 300、→おとな 1000（そだちポイント）
    STAGES: ['たまご', 'あかちゃん', 'こども', 'おとな'],
    TAP: 1,                           // 1タップ = 1ぷち（＋つよいタップの レベル）
    IDLE: 0.1,                        // ほうち 1びょう 0.1ぷち（＝1じかん 360ぷち）＋ のんびりパワー 1レベルごと 0.1
    IDLE_STEP: 0.1,
    AWAY_MAX: 8 * 3600,               // とじている あいだは 8じかんぶん まで
    AWAY_SHOW: 60,                    // 60びょう いじょう はなれていたら「おかえり！」
    LUCK_STEP: 0.04, LUCK_X: 5,       // ラッキー：1レベルごとに 4% で 5ばい
    UPS: {
      tap: { name: 'つよいタップ', desc: '1タップで もらえる ぷちが +1', base: 30, rate: 1.6, max: 10 },
      idle: { name: 'のんびりパワー', desc: 'ほうち中の ぷちが +0.1/びょう', base: 40, rate: 1.6, max: 10 },
      luck: { name: 'ラッキー', desc: 'ときどき 5ばいの ぷち（+4%）', base: 60, rate: 1.7, max: 5 }
    },
    FOODS: {
      berry: { name: 'いちご', mark: '●', color: '#e2566b' },
      fish: { name: 'さかな', mark: '〜', color: '#3aa0d8' },
      leaf: { name: 'はっぱ', mark: '♣', color: '#3f9a4f' }
    },
    FOOD_BASE: 10, FOOD_STEP: 6,      // エサの ねだん = 10 + 6 × この子に あげた かず
    FOOD_EXP: 15,                     // エサ 1こで そだちポイント +15（タップ/ほうちの わりあいには 入らない）
    TAP_STYLE: 0.65, IDLE_STYLE: 0.3, // タップの わりあい 65% いじょう＝タップ型、30% いか＝のんびり型、あいだ＝ほどほど
    NIGHT: [20, 6],                   // よる 20じ〜6じは ねている
    NAME_MAX: 8,
    HINT1: 1, HINT2: 3                // 図鑑：そだてた かずが 1で ヒント1、3で ヒント2
  };

  /* ---------- 保存（hima.v1 の games.puchi.extra に JSON 文字列で） ---------- */
  function newPet() { return { stage: 0, exp: 0, tapExp: 0, idleExp: 0, food: { berry: 0, fish: 0, leaf: 0 }, name: '', sp: '', born: Date.now() }; }
  function fresh() { return { v: 1, wallet: 0, lastSeen: Date.now(), up: { tap: 0, idle: 0, luck: 0 }, pet: newPet(), dex: {}, raised: 0, fed: {}, taps: 0, lastFood: '' }; }
  function n(v, d, min, max) { v = typeof v === 'number' && isFinite(v) ? v : d; return Math.max(min, Math.min(max, v)); }
  function load() {
    var raw = HM.store.getExtra('puchi', 'state', '');
    var d = null;
    try { d = typeof raw === 'string' && raw ? JSON.parse(raw) : null; } catch (e) { d = null; }
    var s = fresh();
    if (!d || typeof d !== 'object') return s;
    s.wallet = n(d.wallet, 0, 0, 1e12);
    s.lastSeen = n(d.lastSeen, Date.now(), 0, 1e15);
    if (d.up && typeof d.up === 'object') for (var k in C.UPS) s.up[k] = Math.floor(n(d.up[k], 0, 0, C.UPS[k].max));
    var p = d.pet && typeof d.pet === 'object' ? d.pet : {};
    s.pet.stage = Math.floor(n(p.stage, 0, 0, 3));
    s.pet.exp = n(p.exp, 0, 0, 1e9);
    s.pet.tapExp = n(p.tapExp, 0, 0, 1e9);
    s.pet.idleExp = n(p.idleExp, 0, 0, 1e9);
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

  /* ---------- けいさん ---------- */
  function idleRate() { return C.IDLE + C.IDLE_STEP * S.up.idle; }
  function tapGain() { return C.TAP + S.up.tap; }
  function price(kind) {
    if (C.FOODS[kind]) return C.FOOD_BASE + C.FOOD_STEP * foodCount();
    var u = C.UPS[kind];
    return Math.round(u.base * Math.pow(u.rate, S.up[kind]) / 5) * 5;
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
    if (S.pet.stage >= 3) return;
    S.pet.exp += v;
    if (kind === 'tap') S.pet.tapExp += v;
    else if (kind === 'idle') S.pet.idleExp += v;
    checkGrow();
  }
  var pendingGrow = [];
  function checkGrow() {
    while (S.pet.stage < 3 && S.pet.exp >= C.EXP[S.pet.stage + 1]) {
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
    sheet('shop', 'ショップ', '<div id="shop-body"></div>') +
    sheet('dex', 'ずかん', '<div id="dex-body"></div><div class="panel"><h3>ずかんを おくる</h3><div id="dex-share"></div></div>') +
    sheet('namebox', 'なまえを つける', '<p class="name-note">ひらがな・カタカナ・かんじ など ' + C.NAME_MAX + '文字まで</p><input id="name-in" maxlength="' + C.NAME_MAX + '" autocomplete="off" lang="ja"><div class="name-btns"><button class="btn" data-close>やめる</button><button class="btn primary" id="name-ok">これに する</button></div>', true) +
    sheet('okaeri', 'おかえり！', '<div class="okaeri"><div id="okaeri-pet"></div><p id="okaeri-text"></p><small id="okaeri-note"></small></div>', false, 'うけとる');
  function sheet(id, title, body, noClose, closeText) {
    return '<div class="modal" id="' + id + '" hidden role="dialog" aria-modal="true" aria-labelledby="' + id + '-title"><div class="sheet">' +
      '<h2 id="' + id + '-title">' + title + '</h2>' + body + (noClose ? '' : '<button class="btn wide' + (closeText ? ' primary' : '') + '" data-close>' + (closeText || 'とじる') + '</button>') + '</div></div>';
  }
  HM.bindSettings();
  var paintCal = HM.bindStampCard();
  $('#home-btn').innerHTML = HM.icon.back;
  $('#home-btn').href = HM.homeURL();
  $('#open-settings').innerHTML = HM.icon.gear;
  $('#ico-food').innerHTML = '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 30h48c0 14-10 24-24 24S8 44 8 30z" fill="#fff" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/><circle cx="22" cy="24" r="7" fill="#e2566b"/><circle cx="36" cy="20" r="7" fill="#5fb46e"/><circle cx="46" cy="26" r="6" fill="#3aa0d8"/></svg>';
  $('#ico-up').innerHTML = '<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6L56 32H42V58H22V32H8z" fill="#fff" stroke="currentColor" stroke-width="5" stroke-linejoin="round"/></svg>';
  $('#ico-dex').innerHTML = HM.icon.book;

  function stepsHTML() {
    return C.STAGES.map(function (t, i) {
      var cls = i < S.pet.stage ? 'done' : i === S.pet.stage ? 'now' : '';
      return '<li class="' + cls + '"><i>' + (i < S.pet.stage ? '✓' : i + 1) + '</i>' + t + '</li>';
    }).join('');
  }
  var moodUntil = 0, moodNow = 'normal';
  function paintPet(force) {
    var p = S.pet, night = isNight();
    var mood = Date.now() < moodUntil ? moodNow : (night && p.stage > 0 ? 'sleep' : 'normal');
    var crack = p.stage === 0 ? (p.exp >= 40 ? 2 : p.exp >= 25 ? 1 : 0) : 0;
    var key = [p.stage, lean(), crack, mood, p.stage >= 2 ? curSpecies() : ''].join('|');
    if (force || key !== paintPet.key) {
      $('#pet').innerHTML = HM.petSVG({ stage: p.stage, lean: lean(), crack: crack, sp: curSpecies(), mood: mood });
      $('#pet').setAttribute('data-key', key);
      paintPet.key = key;
    }
    document.body.classList.toggle('night', night);
    $('#zzz').hidden = !(night && p.stage > 0 && mood === 'sleep');
    $('#clock').textContent = night ? 'よる（' + hour() + 'じ）' : 'ひる（' + hour() + 'じ）';
  }
  function paint() {
    var p = S.pet;
    $('#wallet').textContent = Math.floor(S.wallet).toLocaleString('ja-JP');
    $('#pet-name').textContent = p.name || (p.stage >= 3 ? SPB[p.sp].name : p.stage === 0 ? 'たまご' : 'なまえ なし');
    $('#pet-stage').textContent = C.STAGES[p.stage] + (p.stage >= 3 ? '・' + SPB[p.sp].name : '');
    $('#open-name').hidden = p.stage === 0;
    $('#steps').innerHTML = stepsHTML();
    if (p.stage < 3) {
      var a = C.EXP[p.stage], b = C.EXP[p.stage + 1];
      var r = Math.max(0, Math.min(1, (p.exp - a) / (b - a)));
      $('#gfill').style.transform = 'scaleX(' + r + ')';
      $('#gtext').textContent = C.STAGES[p.stage + 1] + 'まで あと ' + Math.ceil(b - p.exp);
    } else {
      $('#gfill').style.transform = 'scaleX(1)';
      $('#gtext').textContent = 'おとなに なった！';
    }
    $('#adult-box').hidden = p.stage < 3;
    if (p.stage >= 3) {
      $('#adult-text').innerHTML = '<b>' + HM.esc(p.name || SPB[p.sp].name) + '</b> は「' + HM.esc(SPB[p.sp].name) + '」に なったよ。ずかんに のりました！';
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
    setTimeout(function () { HM.sound.play('badge'); HM.toast('バッジ！「' + (b ? b.name : id) + '」'); }, 400);
  }
  function checkBadges() {
    var nDex = Object.keys(S.dex).length;
    if (S.pet.stage >= 1 || S.raised > 0) badge('hatch');
    if (S.raised >= 1) badge('adult1');
    if (S.fed.berry && S.fed.fish && S.fed.leaf) badge('food3');
    if (nDex >= 3) badge('dex3');
    if (nDex >= 5) badge('dex5');
    if (nDex >= SP.length) badge('dex10');
  }

  /* ---------- そだつ ---------- */
  function afterGain() {
    while (pendingGrow.length) {
      var g = pendingGrow.shift();
      if (g.stage === 1) {
        HM.sound.play('hatch'); HM.vibrate([20, 30, 20]);
        say('うまれた！', 2000);
        setTimeout(function () { if (!S.pet.name && !$('#okaeri').classList.contains('open')) openName(true); }, 900);
      } else if (g.stage === 2) {
        HM.sound.play('grow'); say('こどもに なった！', 2000);
      } else if (g.stage === 3) {
        HM.sound.play('best'); HM.vibrate([30, 40, 30]);
        say((g.first ? 'はじめての しゅるい！ ' : '') + SPB[g.sp].name + 'に なった！', 2600);
      }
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
    S.taps++;
    var v = tapGain(), lucky = false;
    if (S.up.luck && Math.random() < S.up.luck * C.LUCK_STEP) { v *= C.LUCK_X; lucky = true; }
    gain(v, 'tap');
    stampOnce();
    HM.sound.play('puni', tapN);
    if (tapN === 1) HM.sound.bgmStart();
    var night = isNight() && S.pet.stage > 0;
    if (night) {
      moodNow = 'grumpy'; moodUntil = Date.now() + 1500;
      if (tapN % 4 === 1) say(['むにゃ…', 'ねむいよ…', 'まだ よるだよ…'][tapN % 3]);
      setTimeout(function () { paintPet(); }, 1600);
    } else if (S.pet.stage > 0 && S.pet.stage < 3) {
      moodNow = 'happy'; moodUntil = Date.now() + 500;
      setTimeout(function () { paintPet(); }, 600);
    }
    var pet = $('#pet');
    pet.classList.remove('puni'); void pet.offsetWidth; pet.classList.add('puni');
    floatNum(x, y, '+' + v + (lucky ? ' きらきら！' : ''), lucky ? 'lucky' : '');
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
    $('#okaeri-text').innerHTML = 'おかえり！ <b id="okaeri-num">' + Math.floor(v).toLocaleString('ja-JP') + '</b>ぷち たまったよ';
    $('#okaeri-note').textContent = (h >= 48 ? Math.floor(h / 24) + 'にち ' : h ? h + 'じかん ' : '') + (h >= 48 ? '' : m + 'ふん ') + 'はなれていたよ' + (sec > C.AWAY_MAX ? '（ためられるのは 8じかんぶん まで）' : '');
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
    var h = '<div class="tabs"><button class="seg-btn' + (tab === 'food' ? ' on' : '') + '" data-tab="food">エサ</button><button class="seg-btn' + (tab === 'up' ? ' on' : '') + '" data-tab="up">つよく</button></div>';
    h += '<p class="wallet-line">もっている ぷち：<b id="shop-wallet">' + Math.floor(S.wallet).toLocaleString('ja-JP') + '</b></p>';
    if (tab === 'food') {
      h += '<p class="shop-note">エサで そだちかたが かわるよ（' + (S.pet.stage >= 3 ? 'おとなには あげられません' : 'いま：' + (lean() === 'none' ? 'エサなし' : C.FOODS[lean()].name + 'が おおい')) + '）</p>';
      for (var k in C.FOODS) {
        var f = C.FOODS[k], pr = price(k), dis = S.wallet < pr || S.pet.stage >= 3;
        h += '<div class="shop-item" data-kind="' + k + '"><span class="food-ico" style="--fc:' + f.color + '"><b>' + f.mark + '</b></span>' +
          '<span class="si-text"><b>' + f.name + 'の エサ</b><small>あげた かず ' + S.pet.food[k] + '・そだち +' + C.FOOD_EXP + '</small></span>' +
          '<button class="btn small buy" data-buy="' + k + '"' + (dis ? ' disabled' : '') + '>' + pr + 'ぷち</button></div>';
      }
    } else {
      for (var u in C.UPS) {
        var U = C.UPS[u], max = S.up[u] >= U.max, p2 = price(u);
        h += '<div class="shop-item" data-kind="' + u + '"><span class="food-ico up"><b>Lv' + S.up[u] + '</b></span>' +
          '<span class="si-text"><b>' + U.name + '</b><small>' + U.desc + '</small></span>' +
          '<button class="btn small buy" data-buy="' + u + '"' + (max || S.wallet < p2 ? ' disabled' : '') + '>' + (max ? 'さいだい' : p2 + 'ぷち') + '</button></div>';
      }
      h += '<p class="shop-note">いま：1タップ ' + tapGain() + 'ぷち・ほうち 1じかん ' + Math.round(idleRate() * 3600) + 'ぷち' + (S.up.luck ? '・ラッキー ' + Math.round(S.up.luck * C.LUCK_STEP * 100) + '%' : '') + '</p>';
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
      gain(C.FOOD_EXP, 'food');
      moodNow = 'happy'; moodUntil = Date.now() + 1200;
      say(C.FOODS[kind].name + ' おいしい！');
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
    var h = '<p class="dex-sum">みつけた <b id="dex-count">' + got + '</b> / ' + SP.length + 'しゅ・そだてた <b>' + S.raised + '</b>ひき</p><ul class="dex">';
    SP.forEach(function (sp, i) {
      var d = S.dex[sp.id];
      var hints = d ? sp.hint : S.raised >= C.HINT2 ? sp.hint : S.raised >= C.HINT1 ? [sp.hint[0]] : [];
      h += '<li class="dex-item' + (d ? ' got' : '') + '" data-sp="' + sp.id + '">' +
        '<span class="dex-pic">' + HM.petSVG({ stage: 3, sp: sp.id, silhouette: !d }) + '</span>' +
        '<span class="dex-text"><b>' + (i + 1) + '. ' + (d ? HM.esc(sp.name) : '？？？') + '</b>' +
        (d ? '<small>そだてた ' + d.n + 'ひき' + (d.name ? '・「' + HM.esc(d.name) + '」' : '') + '</small>' : '') +
        '<small class="hint">' + (hints.length ? 'ヒント：' + hints.map(HM.esc).join('／') : 'ヒント：？？？（そだてると わかる）') + '</small></span></li>';
    });
    h += '</ul>';
    $('#dex-body').innerHTML = h;
    var lines = [HM.TITLE + ' ④ ぷちぷち育成', '📖 ずかん ' + got + '/' + SP.length + 'しゅ・🐣 そだてた ' + S.raised + 'ひき', '🥚 いまは「' + petLabel() + '」を そだて中'];
    var u = HM.selfURL(); if (u) lines.push(u);
    var text = lines.join('\n');
    $('#dex-share').innerHTML = HM.shareBlockHTML(text);
    HM.bindShare(text);
  }
  $('#open-dex').addEventListener('click', function () { HM.sound.play('tap'); paintDex(); HM.openModal('dex'); });

  /* ---------- なまえ ---------- */
  function openName(auto) {
    $('#name-in').value = S.pet.name || '';
    $('#namebox-title').textContent = auto ? 'うまれた！ なまえを つけよう' : 'なまえを つける';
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
    if (setName($('#name-in').value)) { HM.closeModal('namebox'); say('よろしくね！'); HM.sound.play('chime', 2); }
    else HM.toast('なまえを 入れてね');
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
    say('あたらしい たまご！');
  });

  /* ---------- そのほか ---------- */
  $('#open-settings').addEventListener('click', function () { HM.sound.play('tap'); HM.openModal('settings'); });
  $('#open-stamps').addEventListener('click', function () { HM.sound.play('tap'); paintCal(); HM.openModal('stampcard'); });
  $('#open-badges').addEventListener('click', function () { HM.sound.play('tap'); HM.paintBadges(['puchi']); HM.openModal('badges'); });

  /* お手本（はじめての ときだけ 自動で） */
  var tut = document.createElement('div');
  tut.className = 'tut'; tut.id = 'tut'; tut.hidden = true;
  tut.setAttribute('role', 'dialog'); tut.setAttribute('aria-modal', 'true');
  tut.innerHTML = '<div class="tut-box"><div class="tut-head"><h2>あそびかた</h2><button class="btn small" id="tut-skip">とばす</button></div>' +
    '<p class="tut-cap" id="tut-cap"></p><div class="tut-stage" id="tut-stage"></div>' +
    '<div class="tut-actions" id="tut-actions" hidden><button class="btn" id="tut-again">もう一度 見る</button><button class="btn primary" id="tut-start">はじめる</button></div></div>';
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
    cap('たまごを <em>タップ</em>すると「ぷち」が たまる');
    tp(800); tp(1300); tp(1800);
    at(2600, function () { cap('ぷちが たまると たまご → あかちゃん → こども → <em>おとな</em>'); $('#tp-pet').innerHTML = HM.petSVG({ stage: 1, lean: 'berry', mood: 'happy' }); HM.sound.play('hatch'); });
    at(4600, function () { cap('<em>エサ</em>や タップの おおさ・ほうちで、なにに そだつかが かわる'); $('#tp-row').innerHTML = '<span class="food-ico" style="--fc:#e2566b"><b>●</b></span><span class="food-ico" style="--fc:#3aa0d8"><b>〜</b></span><span class="food-ico" style="--fc:#3f9a4f"><b>♣</b></span>'; $('#tp-pet').innerHTML = HM.petSVG({ stage: 2, sp: 'kotori' }); });
    at(7000, function () { cap('とじていても <em>8じかん</em>まで ぷちが たまる。よる（20じ〜6じ）は ねているよ'); $('#tp-pet').innerHTML = HM.petSVG({ stage: 3, sp: 'kotori', mood: 'sleep' }); $('#tp-row').innerHTML = ''; });
    at(9200, function () { cap('おとなに なると <em>ずかん</em>に のる。10しゅ あつめよう！'); $('#tut-actions').hidden = false; });
  }
  function closeTut() { tutT.forEach(clearTimeout); tutT = []; tut.hidden = true; HM.store.setTutorialSeen('puchi', true); }
  $('#tut-again').addEventListener('click', runTut);
  $('#tut-skip').addEventListener('click', closeTut);
  $('#tut-start').addEventListener('click', closeTut);
  $('#show-tut').addEventListener('click', function () { HM.sound.play('tap'); tut.hidden = false; runTut(); });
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
  if (!HM.store.tutorialSeen('puchi') && !$('#okaeri').classList.contains('open')) { tut.hidden = false; runTut(); }

  /* ---------- テスト用の窓口（遊びには つかわない） ---------- */
  window.__puchi = {
    C: C,
    state: function () { return JSON.parse(JSON.stringify(S)); },
    view: function () { return { lean: lean(), style: style(), sp: curSpecies(), night: isNight(), idleRate: idleRate(), tapGain: tapGain(), awayGain: awayGain, awaySec: awaySec }; },
    tap: function (k) { for (var i = 0; i < (k || 1); i++) tap(100, 100); },
    away: function (sec) { var v = away(sec, true); afterGain(); return v; },
    idleExp: function (v) { gain(v, 'idle'); afterGain(); },
    give: function (v) { S.wallet += v; paint(); },
    buy: buy, price: price, speciesFor: speciesFor, setName: setName,
    setHour: function (h) { fakeHour = h; paintPet(true); },
    stopTimers: function () { clearInterval(tickT); clearInterval(saveT); },
    save: save
  };
})();
