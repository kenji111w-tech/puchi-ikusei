/* このゲームの情報・実績（バッジ）の一覧。このゲームだけで完結する。 */
(function () {
  'use strict';
  var HM = (window.HM = window.HM || {});

  HM.TITLE = '竜の巣';
  HM.GAMES = [{ id: 'puchi', no: '', title: '竜の巣', repo: 'puchi-ikusei', unit: '種', idle: true }];

  /* 実績。mark は色にたよらない しるし（文字） */
  HM.BADGES = {
    puchi: [
      { id: 'hatch', mark: '卵', name: '孵化', desc: '竜の卵をかえす' },
      { id: 'name', mark: '名', name: '名付け親', desc: '竜に名前をつける' },
      { id: 'adult1', mark: '成', name: '成竜', desc: '1頭を成竜まで育てる' },
      { id: 'food3', mark: '餌', name: '三系統の餌', desc: '3種類の餌をすべて与える' },
      { id: 'dex3', mark: '3', name: '図鑑 3種', desc: '図鑑に3種を登録' },
      { id: 'dex5', mark: '5', name: '図鑑 5種', desc: '図鑑に5種を登録' },
      { id: 'dex10', mark: '全', name: '図鑑完成', desc: '図鑑の10種をすべて登録' },
      { id: 'm1', mark: '万', name: '魔素100万', desc: '累計の魔素が100万に到達' },
      { id: 'm2', mark: '億', name: '魔素10億', desc: '累計の魔素が10億に到達' },
      { id: 'lv30', mark: '30', name: '鍛錬', desc: '強化のどれかを Lv30 に' },
      { id: 'raised10', mark: '10', name: '竜舎の主', desc: '竜を10頭育てる' }
    ]
  };
  HM.badgeTotal = function (id) {
    var n = 0;
    for (var g in HM.BADGES) if (!id || g === id) n += HM.BADGES[g].length;
    return n;
  };
  /* 定義にある実績だけ数える（古い・壊れた記録があっても数がずれない） */
  HM.badgeGot = function (id) {
    var n = 0;
    for (var g in HM.BADGES) {
      if (id && g !== id) continue;
      var got = HM.store.badges(g);
      HM.BADGES[g].forEach(function (b) { if (got[b.id]) n++; });
    }
    return n;
  };
  HM.modesOf = function (g) { return g.modes || [{ id: 'normal', label: '' }]; };
  HM.gameById = function (id) {
    for (var i = 0; i < HM.GAMES.length; i++) if (HM.GAMES[i].id === id) return HM.GAMES[i];
    return null;
  };
})();
