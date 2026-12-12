"""竜の巣：育つ速さの シミュレーション: python3 tools/sim_growth.py
本物の ゲーム（js/puchi.js の C と 計算）を ブラウザで 動かし、時間は 手で 進める（__puchi の 窓口を つかう）。
- 1頭目：触って遊ぶ（1秒に 4タップ／3タップ・強化は 安い順に 買う）→ 成竜まで 何分
- 1頭目：放置だけ（何も 買わない）→ 成竜まで 何時間
- 続けて 育てた ときの 1頭ごとの 時間（ずっと 触って 遊んだ 場合）
- 図鑑10種：1日に 何回か 開いて 遊ぶ 人（ねらいの 種類に あわせて 餌・タップ・放置を えらぶ）→ 何日で そろうか
  閉じている あいだは 放置（8時間分まで）。ねらいが タップ型・ほどほど型で 会の 残りで 育ちきらない ときは 次の会の はじめに 卵を かえす。"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "tests"))
from playwright.sync_api import sync_playwright  # noqa: E402
import helpers  # noqa: E402

helpers.KEY = "puchi-ikusei.v2"
SEED = json.dumps({"settings": {"se": False, "bgm": False}, "tutorial": {"puchi": True}})

BOT = r"""
(function(O){
  var P = __puchi, C = P.C;
  P.stopTimers();
  var st = function(){ return P.state(); };
  function cheapest(kinds){ for(;;){ var k = kinds.slice().sort(function(a,b){ return P.price(a) - P.price(b); })[0]; if (!P.buy(k)) return; } }
  function tapSec(n){ if (n > 0) P.tapExp(P.view().tapGain * n); }
  function idleSec(sec){ P.idleExp(Math.floor(sec * P.view().idleRate * 10) / 10); }
  function newEgg(){ document.querySelector('#new-egg').click(); }
  if (O.mode === 'first') {            // 1頭目を 触って 遊ぶ
    var t = 0;
    while (st().pet.stage < 3 && t < 36000) { t++; tapSec(O.tps); idleSec(1); cheapest(['tap', 'idle']); }
    return { sec: t, sp: st().pet.sp };
  }
  if (O.mode === 'idle') {             // 1頭目を 放置だけ（1分ずつ）
    var m = 0;
    while (st().pet.stage < 3 && m < 60 * 48) { m++; idleSec(60); }
    return { hours: m / 60, sp: st().pet.sp };
  }
  if (O.mode === 'chain') {            // ずっと 触って 遊んで 続けて 育てる
    var out = [], t0 = 0, t2 = 0;
    while (out.length < O.n && t2 < 200000) { t2++; tapSec(O.tps); idleSec(1); cheapest(['tap', 'idle']);
      if (st().pet.stage >= 3) { out.push(t2 - t0); t0 = t2; newEgg(); } }
    return out;
  }
  // 図鑑：1日の 会（[時, 分]）。ねらいの 順：タップ型 → ほどほど型 → 放置型
  var TG = [['pyon','none','tap'],['kotori','berry','tap'],['pen','fish','tap'],['ryu','leaf','tap'],['mochi','none','mix'],['kinoko','leaf','mix'],
            ['suya','none','idle'],['hana','berry','idle'],['kujira','fish','idle'],['kame','leaf','idle']];
  function pick(){ var d = st().dex; for (var i = 0; i < TG.length; i++) if (!d[TG[i][0]]) return TG[i]; return null; }
  var tgt = pick(), lastClose = null, hist = [], EXTRA = 600;
  for (var day = 0; day < O.maxDays; day++) {
    for (var k = 0; k < O.sessions.length; k++) {
      var start = day * 86400 + O.sessions[k][0] * 3600, len = O.sessions[k][1] * 60;
      if (lastClose !== null) P.away(Math.min(start - lastClose, C.AWAY_MAX));
      for (var sec = 0; ; sec++) {
        var s = st();
        if (sec >= len && !(tgt && tgt[2] === 'tap' && s.pet.stage < 3 && sec < len + EXTRA)) break;
        if (s.pet.stage >= 3) {
          if (!hist.length || hist[hist.length - 1].n !== s.raised) hist.push({ day: Math.round((start + sec) / 864) / 100, sp: s.pet.sp, n: s.raised });
          var nt = pick();
          if (!nt) return { days: (start + sec) / 86400, hist: hist, up: s.up };
          if (nt[2] !== 'idle') {
            var v = P.view(), rest = len - sec + (nt[2] === 'tap' ? EXTRA : 0);
            var rate = nt[2] === 'tap' ? O.tps * v.tapGain + v.idleRate : 2 * v.idleRate;
            if (P.need(3) / rate > rest) {
              cheapest(nt[2] === 'tap' ? ['tap'] : ['idle']); idleSec(1); continue;   // 次の会の はじめに 卵を かえす
            }
          }
          newEgg(); tgt = nt; s = st();
        }
        if (tgt[1] !== 'none' && !s.pet.food[tgt[1]]) P.buy(tgt[1]);
        var n = 0;
        if (tgt[2] === 'tap') n = O.tps;
        else if (tgt[2] === 'mix') { var tot = s.pet.tapExp + s.pet.idleExp; n = !tot || s.pet.tapExp / tot < 0.5 ? O.tps : 0; }
        tapSec(n); idleSec(1);
        cheapest(tgt[2] === 'tap' ? ['tap'] : tgt[2] === 'idle' ? ['idle'] : ['tap', 'idle']);
      }
      lastClose = start + len;
    }
  }
  return { days: null, hist: hist, up: st().up };
})
"""

PLANS = [("1日3回（朝5分・昼5分・夜10分）", [[7.5, 5], [12.5, 5], [21, 10]]),
         ("1日2回（朝5分・夜5分）", [[8, 5], [21, 5]]),
         ("1日1回（夜10分）", [[21, 10]])]


def one(pg, base, opt):
    pg.goto(base + "puchi-ikusei/")
    return pg.evaluate(BOT + "(%s)" % json.dumps(opt))


def run(out=print, browser=None, base=None, plans=PLANS):
    def body(br, base):
        ctx = br.new_context(viewport={"width": 390, "height": 844})
        ctx.add_init_script("try{ if(!sessionStorage.getItem('s')){ localStorage.clear(); localStorage.setItem(%s,%s); sessionStorage.setItem('s','1'); } }catch(e){}"
                            % (json.dumps(helpers.KEY), json.dumps(SEED)))
        ctx.add_init_script("window.__PUCHI_HOUR = 12;")
        pg = ctx.new_page()
        r = {}

        def fresh():
            pg.evaluate("sessionStorage.clear()")
        r["first4"] = one(pg, base, {"mode": "first", "tps": 4}); fresh()
        r["first3"] = one(pg, base, {"mode": "first", "tps": 3}); fresh()
        r["idle"] = one(pg, base, {"mode": "idle"}); fresh()
        r["chain"] = one(pg, base, {"mode": "chain", "tps": 4, "n": 10}); fresh()
        r["dex"] = []
        for name, ses in plans:
            r["dex"].append((name, one(pg, base, {"mode": "dex", "tps": 4, "sessions": ses, "maxDays": 14}))); fresh()
        ctx.close()
        return r
    if browser is not None:
        r = body(browser, base)
    else:
        srv, base = helpers.start_server()
        with sync_playwright() as p:
            br = p.chromium.launch()
            r = body(br, base)
            br.close()
        srv.shutdown()
    out("1頭目・触って遊ぶ：1秒4タップ %.1f分（%s）／1秒3タップ %.1f分" % (r["first4"]["sec"] / 60, r["first4"]["sp"], r["first3"]["sec"] / 60))
    out("1頭目・放置だけ：%.1f時間（%s）" % (r["idle"]["hours"], r["idle"]["sp"]))
    out("続けて育てる（ずっと触る）1頭ごとの分：" + " / ".join("%.1f" % (x / 60) for x in r["chain"]))
    for name, d in r["dex"]:
        out("図鑑10種・%s：%s日 （%s）" % (name, "%.1f" % d["days"] if d["days"] else "14日以上", "・".join("%s %s" % (h["day"], h["sp"]) for h in d["hist"])))
    return r


if __name__ == "__main__":
    run()
