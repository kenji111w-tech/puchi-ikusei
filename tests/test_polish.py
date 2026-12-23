"""磨き（KYUPPO WORKS 設定書 v1・大人＝ダーク）のテスト：竜の 絵（段階・顔）・巣の 背景・キュッポ（リグ）・曲・効果音・進化の ファンファーレ・iOS の 音の もどし。
育ちの 計算・ルール・今日の試練・記録は 変えていない（それは test_puchi / test_daily / test_kyuppo_kit が 見る）。
使い方:  python3 tests/test_polish.py [--no-shots]"""
import json
import os
import sys
import time

from playwright.sync_api import sync_playwright
from helpers import check, new_page, start_server
import helpers
helpers.KEY = "puchi-ikusei.v2"

R = "puchi-ikusei/"
BRAND_RIG = "/home/claude/brand/bible/kyuppo-rig.js"
DAY = "window.__PUCHI_HOUR = 12;"
NIGHT = "window.__PUCHI_HOUR = 22;"
SPY = """window.__snd = []; (function wrap(){ if (!window.HM || !HM.sound) return setTimeout(wrap, 5);
  var p = HM.sound.play; HM.sound.play = function (n, a) { window.__snd.push([n, a]); return p.apply(this, arguments); }; })();"""


def seed(state=None, se=False, bgm=False):
    d = {"settings": {"se": se, "bgm": bgm}, "tutorial": {"puchi": True}}
    if state is not None:
        d["games"] = {"puchi": {"extra": {"state": json.dumps(state)}}}
    return json.dumps(d)


def st(stage, exp, sp="", food=None, tap=0, idle=0):
    return {"v": 1, "wallet": 5000, "lastSeen": int(time.time() * 1000), "up": {"tap": 0, "idle": 0, "luck": 0},
            "pet": {"stage": stage, "exp": exp, "tapExp": tap, "idleExp": idle, "food": food or {"berry": 0, "fish": 0, "leaf": 0}, "name": "", "sp": sp, "born": 0},
            "dex": {sp: {"n": 1, "name": "", "d": "2026-12-20"}} if sp else {}, "raised": 1 if sp else 0, "fed": {}, "taps": 0}


def files():
    print("[1] ファイル（リグの 写し・曲の 大きさ・曲の 作り方）")
    rig = os.path.join(helpers.REPO, "js", "kyuppo-rig.js")
    if os.path.exists(BRAND_RIG):
        check("js/kyuppo-rig.js は 設定書の リグと 同じ", open(rig, "rb").read() == open(BRAND_RIG, "rb").read())
    for n, lo, hi in (("care", 300000, 520000), ("nest", 300000, 520000), ("evolve", 10000, 80000)):
        sz = os.path.getsize(os.path.join(helpers.REPO, "audio", n + ".m4a"))
        check("audio/%s.m4a は 小さい（%d KB）" % (n, sz // 1024), lo < sz < hi, sz)
    check("曲の 作り方（tools/music/puchi_tracks.py）が ある", os.path.exists(os.path.join(helpers.REPO, "tools", "music", "puchi_tracks.py")))


def art(browser, base):
    print("[2] 絵：竜 10種 × 段階・顔 7つ・線と ツヤの 決まり・巣の 背景・キュッポ")
    ctx, pg = new_page(browser, base, storage=seed(), init=DAY)
    pg.goto(base + R)
    pg.evaluate("__puchi.stopTimers()")
    res = pg.evaluate("""(() => { const out = {}, MO = HM.PUCHI_MOODS;
      out.moods = MO;
      out.faces = [1, 2, 3].map(s => MO.map(m => HM.petSVG({ stage: s, sp: 'kotori', mood: m })));
      out.sp = HM.PUCHI_SPECIES.map(sp => [1, 2, 3].map(s => HM.petSVG({ stage: s, sp: sp.id })));
      out.egg = [0, 1, 2].map(c => HM.petSVG({ stage: 0, lean: 'fish', crack: c }));
      out.food = ['berry', 'fish', 'leaf'].map(k => HM.foodSVG(k));
      return out; })()""")
    check("顔は 7つ（normal・happy・hungry・sleep・proud・sad・grumpy）", res["moods"] == ["normal", "happy", "hungry", "sleep", "proud", "sad", "grumpy"])
    check("幼竜・若竜・成竜 それぞれで 7つの 顔が ちがう", all(len(set(r)) == 7 for r in res["faces"]))
    check("段階ごとに 形が ちがう（10種 × 3段）", all(len(set(r)) == 3 for r in res["sp"]) and len({r[2] for r in res["sp"]}) == 10)
    allsvg = sum(res["faces"], []) + sum(res["sp"], []) + res["egg"] + res["food"]
    check("黒（#000）を 使わない・輪郭は こげ茶 #5A3E2B", all("#000\"" not in s and "#000;" not in s and "#5A3E2B" in s for s in allsvg))
    check("ツヤ（左上の 白い だ円・-36°）が 竜・卵・餌に ある", all('fill="#fff"' in s and "rotate(-36" in s for s in sum(res["sp"], []) + res["egg"] + res["food"]))
    check("卵は 3段階で ひびが 進む・深海魚なら 青い光", len(set(res["egg"])) == 3 and all("#3db3ff" in s for s in res["egg"]))
    check("巣の 背景（洞窟の SVG）が 舞台に ある", pg.locator("#sky svg.nest-bg").count() == 1)
    check("タイトルに 金の しるし", pg.locator(".title-logo .title-mark svg").count() == 1 and "竜の巣" in pg.inner_text(".title-logo"))
    pg.click("#open-food")
    check("餌の 絵は SVG（記号の 文字なし）", pg.locator("#shop-body .food-ico svg.food-svg").count() == 3 and not any(c in pg.inner_text("#shop-body") for c in "▲〜♣"))
    ctx.close()
    # 幼竜：はらぺこの 顔（餌の 画面）・タップで うれしい
    ctx, pg = new_page(browser, base, storage=seed(st(1, 500, tap=400)), init=DAY)
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    pg.click("#open-food")
    check("餌の 画面で 竜が はらぺこの 顔", pg.get_attribute("#shop-body .shop-pet svg", "data-mood") == "hungry")
    pg.click("#shop [data-close]")
    pg.evaluate("__puchi.tap(1)")
    check("タップで うれしい 顔", pg.get_attribute("#pet svg", "data-mood") == "happy")
    ctx.close()
    # 成竜：えっへん・キュッポ（img）・カードの 色
    ctx, pg = new_page(browser, base, storage=seed(st(3, 54000, sp="kotori", food={"berry": 3, "fish": 0, "leaf": 0}, tap=50000)), init=DAY)
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    check("成竜は ふだん えっへんの 顔", pg.get_attribute("#pet svg", "data-mood") == "proud")
    check("成竜の 舞台に キュッポ（リグ・img なので 文字に まざらない）", pg.is_visible("#adult-kyu img.kyu-helper") and "1" not in pg.inner_text("#stage").replace("12", ""))
    ctx.close()
    # 夜：ねむい 顔・起こすと 不機嫌
    ctx, pg = new_page(browser, base, storage=seed(st(2, 5000, tap=4000)), init=NIGHT)
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    check("夜は ねむい 顔・背景は 夜（星）", pg.get_attribute("#pet svg", "data-mood") == "sleep" and pg.is_visible(".nest-bg .bg-night"))
    pg.evaluate("__puchi.tap(1)")
    check("夜に 起こすと 不機嫌な 顔", pg.get_attribute("#pet svg", "data-mood") == "grumpy")
    ctx.close()
    # 動きを減らす
    ctx, pg = new_page(browser, base, storage=seed(st(2, 5000, tap=4000)), init=DAY)
    pg.emulate_media(reduced_motion="reduce")
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    check("動きを減らす：竜の ふわふわ・結晶の 光が 止まる", pg.evaluate("getComputedStyle(document.querySelector('#pet .pet-svg')).animationName") == "none" and pg.evaluate("getComputedStyle(document.querySelector('.nest-bg .crys')).animationName") == "none")
    pg.evaluate("__puchi.idleExp(60000)")
    check("動きを減らす：進化の 光は フェードだけ", pg.evaluate("getComputedStyle(document.querySelector('#stage'), '::after').animationName") == "pu-evo-fade")
    ctx.close()


def trial(browser, base):
    print("[3] 今日の試練：見守る 竜の 顔・魔晶の 音・結果の キュッポ")
    ctx, pg = new_page(browser, base, storage=seed(st(2, 5000, tap=4000), se=True), init=DAY + SPY)
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    pg.click("#open-trial"); pg.click("#tr-start")
    check("試練に 見守る 竜の 顔", pg.locator("#tr-pet svg").count() == 1)
    t = pg.evaluate("__puchi.trial()")
    pg.click('#tr-grid .tr-cell[data-i="%d"]' % t["step"][0])
    check("光る 魔晶に 触れると 竜が うれしい・キンの 音（gem）", pg.get_attribute("#tr-pet svg", "data-mood") == "happy" and "gem" in [s[0] for s in pg.evaluate("window.__snd")])
    t = pg.evaluate("__puchi.trial()")
    wrong = [i for i in range(9) if i != t["step"][0]][0]
    pg.click('#tr-grid .tr-cell[data-i="%d"]' % wrong)
    check("しびれると 竜が かなしい・低い 音（numb）", pg.get_attribute("#tr-pet svg", "data-mood") == "sad" and "numb" in [s[0] for s in pg.evaluate("window.__snd")])
    pg.evaluate("__puchi.trialEnd()")
    pg.wait_for_selector("#tr-score", timeout=3000)
    check("結果に キュッポ（img）・おしまいの 音", pg.locator("#tr-res .tr-kyu img.kyu-helper").count() == 1 and "end" in [s[0] for s in pg.evaluate("window.__snd")])
    ctx.close()


def sound(browser, base):
    print("[4] 曲・進化の ファンファーレ・BGM の スイッチ・iOS の もどし")
    ctx, pg = new_page(browser, base, storage=seed(st(0, 0), se=True, bgm=True), init=DAY + SPY)
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    pg.wait_for_timeout(300)
    i = pg.evaluate("HM.sound.music()")
    check("タップの 前は 鳴らない（昼は「巣の ひだまり」を 待つ）", i["want"] == "care" and not i["unlocked"] and i["playing"] is None, i)
    pg.click("#stage")
    pg.wait_for_function("HM.sound.music().playing === 'care'", timeout=20000)
    i = pg.evaluate("HM.sound.music()")
    rg = i["regions"]["care"]
    check("昼の 曲（62.6 秒・切れ目なし ループ）・BGM は 0.16", abs(rg["end"] - rg["start"] - 62.609) < 0.03 and i["loop"]["loop"] and abs(i["target"] - 0.16) < 1e-6, (rg, i["target"]))
    check("ふれると しずくの 音（touch）・BGM が 鳴る", "touch" in [s[0] for s in pg.evaluate("window.__snd")] and pg.evaluate("HM.sound.isBgmPlaying()"))
    pg.wait_for_function("HM.sound.stingerReady()", timeout=10000)
    pg.evaluate("window.__snd = []; __puchi.tapExp(200)")
    names = [s[0] for s in pg.evaluate("window.__snd")]
    check("孵化で 進化の ファンファーレ（曲の ファイル）・その 間 BGM を 小さく・金の 光", "evolve" in names and pg.evaluate("HM.sound.music().ducked") and "evo" in pg.get_attribute("#stage", "class"), names)
    check("効果音は ぜんぶ 鳴らせる（エラーなし）", pg.evaluate("""(() => { try { ['touch','lucky','gem','numb','evolve','end','badge','yum','coin','tap','hatch'].forEach(n => HM.sound.play(n, 3)); return true; } catch (e) { return String(e); } })()""") is True)
    pg.wait_for_timeout(1000)
    if pg.is_visible("#namebox"):
        pg.click("#namebox [data-close]")
    # 夜の 曲
    pg.evaluate("__puchi.setHour(22)")
    pg.wait_for_function("HM.sound.music().playing === 'nest'", timeout=20000)
    rg = pg.evaluate("HM.sound.music().regions.nest")
    check("夜は「竜の 眠る 洞窟」（58.2 秒ループ）", abs(rg["end"] - rg["start"] - 58.182) < 0.03, rg)
    pg.click("#open-trial")
    check("試練の 間は 昼の 曲（少し 明るい）", pg.evaluate("HM.sound.music().want") == "care")
    pg.click("#tr-close")
    pg.wait_for_timeout(200)
    check("試練を 閉じると 夜の 曲に もどる", pg.evaluate("HM.sound.music().want") == "nest")
    # BGM の スイッチ
    pg.click("#open-settings"); pg.click('[data-setting="bgm"]')
    i = pg.evaluate("HM.sound.music()")
    check("BGM OFF で 曲が 止まる（効果音の 設定は そのまま）", not i["enabled"] and i["target"] == 0 and pg.evaluate("HM.store.settings().se") is True, i)
    pg.click('[data-setting="bgm"]'); pg.click("#settings [data-close]")
    check("BGM ON で もどる", pg.evaluate("HM.sound.music().enabled") is True)
    # iOS：止まった（interrupted）あとの タップで 戻す（ここでは suspend で ためす）
    pg.evaluate("(function(){ var o = AudioContext.prototype.resume; AudioContext.prototype.resume = function(){ window.__resumed = (window.__resumed||0) + 1; return o.apply(this, arguments); }; })(); window.__resumed = 0")
    pg.evaluate("(()=>{ const ac = HM.sound.ctx && HM.sound.ctx(); if (ac) return ac.suspend(); })()")
    pg.wait_for_timeout(200)
    state0 = pg.evaluate("HM.sound.ctx().state")
    pg.click("#stage")
    pg.wait_for_timeout(300)
    check("止まった 音は つぎの タップで もどる（suspended / interrupted）", state0 != "running" and pg.evaluate("window.__resumed") >= 1 and pg.evaluate("HM.sound.ctx().state") == "running", (state0, pg.evaluate("window.__resumed")))
    ctx.close()
    # 音 OFF・BGM OFF
    ctx, pg = new_page(browser, base, storage=seed(st(0, 0), se=False, bgm=False), init=DAY)
    pg.goto(base + R); pg.evaluate("__puchi.stopTimers()")
    pg.click("#stage"); pg.wait_for_timeout(800)
    i = pg.evaluate("HM.sound.music()")
    check("BGM OFF の 設定なら 曲は 鳴らない", i["playing"] is None and not pg.evaluate("HM.sound.isBgmPlaying()"), i)
    ctx.close()


def main():
    t0 = time.time()
    srv, base = start_server()
    files()
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        art(browser, base)
        trial(browser, base)
        sound(browser, base)
        browser.close()
    srv.shutdown()
    check("ページの エラー 0", not helpers.page_errors, helpers.page_errors[:3])
    sys.exit(helpers.summary(t0))


if __name__ == "__main__":
    main()
